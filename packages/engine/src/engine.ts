/*
 * The event loop (ADR-003, ADR-004, ADR-005, ADR-008).
 *
 * - Simulated time is an integer number of microseconds.
 * - Every random draw is keyed by (seed, purpose, entity, counter): no sequential state.
 * - One simulated entity per request. Ties are broken by insertion sequence.
 * - Control logic never depends on wall-clock time or on how the run is chunked.
 *
 * What a node does with a request:
 *   wait for a free server (bounded queue, reject when full) -> own service time ->
 *   call each downstream edge in order, holding the server -> reply to the caller.
 * A caller that times out stops waiting, but the callee keeps working (orphaned work).
 */
import { exponential, lognormal, uniform, Stream, Fingerprint } from "@strukt/detmath";
import { DIST_CONST, DIST_EXP, type Compiled, type CompiledEdge, type CompiledNode } from "./compile.ts";
import { EventHeap } from "./heap.ts";

/** Bump on any change that alters results. Replays store it (ADR-008). */
export const ENGINE_VERSION = "0.1.0";

export interface RunOptions {
  seed: number;
  /** Simulated duration in microseconds. */
  endUs: number;
  /** Width of the request-outcome windows. Default: one second. */
  windowUs?: number;
  /** When set, node state is sampled at this interval for the views. Sampling never changes the run. */
  sampleUs?: number;
  /** Safety cap. The run stops at the last processed event and reports `truncated`. */
  maxEvents?: number;
}

export interface WindowStats { arrivals: number; ok: number; failed: number }

export interface NodeTotals {
  id: string;
  /** Calls that reached the node, including retries. */
  received: number;
  /** Calls turned away because the queue was full. */
  rejected: number;
  /** Calls the node finished working on, whether or not anyone was still waiting. */
  completed: number;
  /** Finished calls whose caller had already given up. */
  orphaned: number;
  /** Calls made by this node that timed out. */
  callTimeouts: number;
  /** Retries issued by this node. */
  retries: number;
}

export interface NodeSample { busy: number; queued: number; received: number; rejected: number }

export interface RunResult {
  engineVersion: string;
  fingerprint: string;
  events: number;
  truncated: boolean;
  endUs: number;
  requests: number;
  ok: number;
  failed: number;
  /** End-to-end latency of successful requests, in microseconds. */
  latency: { meanUs: number; p50Us: number; p95Us: number; p99Us: number };
  windowUs: number;
  windows: WindowStats[];
  nodes: NodeTotals[];
  sampleUs: number;
  /** samples[tick][nodeIndex]; empty unless `sampleUs` was set. */
  samples: NodeSample[][];
}

const EV_ARRIVAL = 0;
const EV_SERVICE_DONE = 1;
const EV_TIMEOUT = 2;
const EV_RETRY = 3;

const BUDGET_CAP = 20;
const MAX_ORDINAL = 0xffff;

interface Req {
  id: number;
  startUs: number;
  /** How many times this request has reached each node; keys service-time draws. */
  ordinal: Uint16Array;
  done: boolean;
}

interface Attempt {
  req: Req;
  node: number;
  /** The upstream attempt waiting for this one. Null only for the attempt that represents the client. */
  parent: Attempt | null;
  /** The edge this call travelled. Null only for the client attempt. */
  edge: CompiledEdge | null;
  attemptNo: number;
  /** Which of the node's own downstream calls comes next. */
  nextEdge: number;
  /** The node is done with it. */
  finished: boolean;
  /** The caller has its answer (a reply or a timeout). */
  replied: boolean;
}

export function run(model: Compiled, opts: RunOptions): RunResult {
  const seed = opts.seed | 0;
  const endUs = opts.endUs;
  const windowUs = opts.windowUs ?? 1_000_000;
  const sampleUs = opts.sampleUs ?? 0;
  const maxEvents = opts.maxEvents ?? 50_000_000;
  const nodes = model.nodes;
  const nNodes = nodes.length;

  const nWindows = Math.max(1, Math.ceil(endUs / windowUs));
  const windows: WindowStats[] = [];
  for (let i = 0; i < nWindows; i++) windows.push({ arrivals: 0, ok: 0, failed: 0 });
  const windowAt = (t: number): WindowStats => windows[Math.min(nWindows - 1, Math.floor(t / windowUs))]!;

  // Per-node state, as parallel arrays indexed by node.
  const busy = new Float64Array(nNodes);
  const queues: Attempt[][] = nodes.map(() => []);
  const qHead = new Int32Array(nNodes);
  const totals: NodeTotals[] = nodes.map((n) => ({ id: n.id, received: 0, rejected: 0, completed: 0, orphaned: 0, callTimeouts: 0, retries: 0 }));
  const tickReceived = new Float64Array(nNodes);
  const tickRejected = new Float64Array(nNodes);
  const tokens = new Float64Array(model.edgeCount).fill(BUDGET_CAP);

  const heap = new EventHeap<Attempt>();
  let seq = 0;
  let now = 0;
  let events = 0;
  const push = (t: number, type: number, a: Attempt | null, n = 0, e = 0): void => {
    heap.push({ t, seq: seq++, type, a, n, e });
  };

  const fp = new Fingerprint();
  let latencies = new Float64Array(1 << 14);
  let nLat = 0;
  let sumLat = 0;
  let requests = 0;
  let ok = 0;
  let failed = 0;

  const samples: NodeSample[][] = [];
  let nextSample = sampleUs > 0 ? sampleUs : Infinity;
  const takeSample = (): void => {
    const row: NodeSample[] = [];
    for (let i = 0; i < nNodes; i++) {
      row.push({ busy: busy[i]!, queued: queues[i]!.length - qHead[i]!, received: tickReceived[i]!, rejected: tickRejected[i]! });
    }
    samples.push(row);
    tickReceived.fill(0);
    tickRejected.fill(0);
  };

  // --- arrivals: one Poisson process per source, with piecewise-constant rate ---------------
  const arrivalCounter = new Float64Array(nNodes);
  const phaseIdx = new Int32Array(nNodes);
  const scheduleArrival = (src: CompiledNode, from: number): void => {
    const phases = src.phases;
    let t = from;
    let pi = phaseIdx[src.index]!;
    for (;;) {
      if (t >= endUs) break;
      if (phases[0]!.fromUs > t) {
        t = phases[0]!.fromUs;
        continue;
      }
      while (pi + 1 < phases.length && phases[pi + 1]!.fromUs <= t) pi++;
      const rate = phases[pi]!.rps;
      const boundary = pi + 1 < phases.length ? Math.min(phases[pi + 1]!.fromUs, endUs) : endUs;
      if (rate <= 0) {
        t = boundary;
        continue;
      }
      const counter = arrivalCounter[src.index]!;
      arrivalCounter[src.index] = counter + 1;
      const gap = Math.max(1, Math.round(exponential(uniform(seed, Stream.Arrival, src.index, counter), 1_000_000 / rate)));
      // Memoryless: a gap that crosses a phase boundary restarts from the boundary at the new rate.
      if (t + gap >= boundary) {
        t = boundary;
        continue;
      }
      push(t + gap, EV_ARRIVAL, null, src.index);
      break;
    }
    phaseIdx[src.index] = pi;
  };

  const serviceUs = (node: CompiledNode, a: Attempt): number => {
    if (node.dist === DIST_CONST) return node.meanUs;
    const u = uniform(seed, Stream.Service, node.index * 65536 + Math.min(a.req.ordinal[node.index]!, MAX_ORDINAL), a.req.id);
    const x = node.dist === DIST_EXP ? exponential(u, node.meanUs) : lognormal(u, node.mu, node.sigma);
    return Math.max(1, Math.round(x));
  };

  const finishRequest = (req: Req, success: boolean): void => {
    if (req.done) return;
    req.done = true;
    const w = windowAt(now);
    fp.addInt(req.id);
    fp.addInt(now);
    fp.addU32(success ? 1 : 0);
    if (success) {
      ok++;
      w.ok++;
      const lat = now - req.startUs;
      if (nLat === latencies.length) {
        const grown = new Float64Array(nLat * 2);
        grown.set(latencies);
        latencies = grown;
      }
      latencies[nLat++] = lat;
      sumLat += lat;
    } else {
      failed++;
      w.failed++;
    }
  };

  /** Sends a call across an edge. */
  const issue = (req: Req, edge: CompiledEdge, parent: Attempt, attemptNo: number): void => {
    const node = nodes[edge.to]!;
    const i = node.index;
    if (req.ordinal[i]! < MAX_ORDINAL) req.ordinal[i] = req.ordinal[i]! + 1;
    totals[i]!.received++;
    tickReceived[i] = tickReceived[i]! + 1;
    const a: Attempt = { req, node: i, parent, edge, attemptNo, nextEdge: 0, finished: false, replied: false };
    push(now + edge.policy.timeoutUs, EV_TIMEOUT, a);
    if (busy[i]! < node.servers) start(node, a);
    else if (queues[i]!.length - qHead[i]! < node.queueLimit) queues[i]!.push(a);
    else {
      totals[i]!.rejected++;
      tickRejected[i] = tickRejected[i]! + 1;
      a.finished = true;
      reply(a, false);
    }
  };

  const start = (node: CompiledNode, a: Attempt): void => {
    busy[node.index] = busy[node.index]! + 1;
    push(now + serviceUs(node, a), EV_SERVICE_DONE, a);
  };

  /** Makes the node's next downstream call, or finishes when there are none left. */
  const proceed = (a: Attempt): void => {
    const node = nodes[a.node]!;
    if (a.nextEdge >= node.out.length) {
      complete(a, true);
      return;
    }
    const edge = node.out[a.nextEdge]!;
    if (edge.policy.budgetRatio > 0) tokens[edge.index] = Math.min(BUDGET_CAP, tokens[edge.index]! + edge.policy.budgetRatio);
    issue(a.req, edge, a, 0);
  };

  /** The node is done with this attempt: free the server, start the next queued call, tell the caller. */
  const complete = (a: Attempt, success: boolean): void => {
    const node = nodes[a.node]!;
    a.finished = true;
    if (node.isSource) {
      finishRequest(a.req, success);
      return;
    }
    const i = node.index;
    totals[i]!.completed++;
    if (a.replied) totals[i]!.orphaned++;
    busy[i] = busy[i]! - 1;
    const q = queues[i]!;
    if (qHead[i]! < q.length) {
      const next = q[qHead[i]!]!;
      qHead[i] = qHead[i]! + 1;
      if (qHead[i]! > 1024 && qHead[i]! * 2 > q.length) {
        queues[i] = q.slice(qHead[i]!);
        qHead[i] = 0;
      }
      start(node, next); // still served even if its caller gave up: nobody told the node to stop
    }
    reply(a, success);
  };

  const reply = (a: Attempt, success: boolean): void => {
    if (a.replied) return; // the caller already timed out: this was orphaned work
    a.replied = true;
    const parent = a.parent!;
    if (success) {
      parent.nextEdge++;
      proceed(parent);
    } else callerSawFailure(a);
  };

  const callerSawFailure = (a: Attempt): void => {
    const edge = a.edge!;
    const pol = edge.policy;
    const parent = a.parent!;
    if (a.attemptNo < pol.maxRetries) {
      let allowed = true;
      if (pol.budgetRatio > 0) {
        if (tokens[edge.index]! >= 1) tokens[edge.index] = tokens[edge.index]! - 1;
        else allowed = false;
      }
      if (allowed) {
        let backoff = pol.backoffBaseUs;
        for (let i = 0; i < a.attemptNo; i++) backoff *= 2;
        if (pol.jitter && backoff > 0) {
          backoff = Math.round(backoff * uniform(seed, Stream.Retry, edge.index * 65536 + a.attemptNo, a.req.id));
        }
        totals[parent.node]!.retries++;
        push(now + backoff, EV_RETRY, parent, a.attemptNo + 1, a.parent!.nextEdge);
        return;
      }
    }
    complete(parent, false);
  };

  // --- main loop ------------------------------------------------------------------------------
  for (const s of model.sources) scheduleArrival(nodes[s]!, 0);
  let truncated = false;
  let lastT = 0;
  while (heap.size > 0) {
    const ev = heap.pop();
    if (ev.t > endUs) break;
    if (events >= maxEvents) {
      truncated = true;
      break;
    }
    while (nextSample <= ev.t) {
      takeSample();
      nextSample += sampleUs;
    }
    now = ev.t;
    lastT = now;
    events++;
    switch (ev.type) {
      case EV_ARRIVAL: {
        const src = nodes[ev.n]!;
        const req: Req = { id: requests, startUs: now, ordinal: new Uint16Array(nNodes), done: false };
        requests++;
        windowAt(now).arrivals++;
        totals[src.index]!.received++;
        // The client is an attempt at the source node: no server, no service time, just its calls.
        proceed({ req, node: src.index, parent: null, edge: null, attemptNo: 0, nextEdge: 0, finished: false, replied: false });
        scheduleArrival(src, now);
        break;
      }
      case EV_SERVICE_DONE: {
        const a = ev.a!;
        const node = nodes[a.node]!;
        if (node.errorRate > 0 && uniform(seed, Stream.Fault, node.index * 65536 + Math.min(a.req.ordinal[node.index]!, MAX_ORDINAL), a.req.id) < node.errorRate) complete(a, false);
        else proceed(a);
        break;
      }
      case EV_TIMEOUT: {
        const a = ev.a!;
        if (a.replied) break;
        a.replied = true; // the caller stops waiting; the node keeps working
        totals[a.parent!.node]!.callTimeouts++;
        callerSawFailure(a);
        break;
      }
      case EV_RETRY: {
        const parent = ev.a!;
        if (parent.finished) break;
        issue(parent.req, nodes[parent.node]!.out[ev.e]!, parent, ev.n);
        break;
      }
    }
  }
  if (!truncated) while (nextSample <= endUs) { takeSample(); nextSample += sampleUs; }

  const sorted = latencies.slice(0, nLat).sort();
  const pct = (p: number): number => (nLat === 0 ? 0 : sorted[Math.min(nLat - 1, Math.floor(p * nLat))]!);
  fp.addInt(events);
  fp.addInt(ok);
  fp.addInt(failed);
  return {
    engineVersion: ENGINE_VERSION,
    fingerprint: fp.hex(),
    events,
    truncated,
    endUs: truncated ? lastT : endUs,
    requests,
    ok,
    failed,
    latency: { meanUs: nLat ? sumLat / nLat : 0, p50Us: pct(0.5), p95Us: pct(0.95), p99Us: pct(0.99) },
    windowUs,
    windows,
    nodes: totals,
    sampleUs,
    samples,
  };
}
