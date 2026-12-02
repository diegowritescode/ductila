/*
 * Prototype A: discrete-event simulation, one entity per request (or per k
 * requests). Integer microsecond clock, counter-based random numbers,
 * deterministic tie-breaking by (time, sequence).
 */
import { exp, log, invNorm } from "./detmath.ts";
import { uniform, STREAM_ARRIVAL, STREAM_SERVICE, STREAM_RETRY } from "./rng.ts";
import { Fingerprint } from "./hash.ts";
import type { Model, NodeSpec, CallPolicy, RunResult, WindowStats } from "./model.ts";

const EV_ARRIVAL = 0;
const EV_SERVICE_DONE = 1;
const EV_TIMEOUT = 2;
const EV_RETRY = 3;

interface Req {
  id: number;
  startUs: number;
  /** How many attempts this request has made at each node (keys service draws). */
  attemptsAt: Uint16Array;
  done: boolean;
}

interface Attempt {
  req: Req;
  node: number;
  /** The upstream attempt waiting for this one, or null when the client is the caller. */
  parent: Attempt | null;
  attemptNo: number;
  enqueuedUs: number;
  finished: boolean; // the node finished working on it
  abandoned: boolean; // the caller stopped waiting
  firstAtEntry: boolean;
}

interface Ev { t: number; seq: number; type: number; a: Attempt | null; retryNo: number; parent: Attempt | null; req: Req | null }

class Heap {
  private items: Ev[] = [];
  get size(): number { return this.items.length; }
  push(e: Ev): void {
    const a = this.items;
    a.push(e);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].t < e.t || (a[p].t === e.t && a[p].seq < e.seq)) break;
      a[i] = a[p];
      i = p;
    }
    a[i] = e;
  }
  pop(): Ev {
    const a = this.items;
    const top = a[0];
    const last = a.pop()!;
    const n = a.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && (a[c + 1].t < a[c].t || (a[c + 1].t === a[c].t && a[c + 1].seq < a[c].seq))) c++;
        if (last.t < a[c].t || (last.t === a[c].t && last.seq < a[c].seq)) break;
        a[i] = a[c];
        i = c;
      }
      a[i] = last;
    }
    return top;
  }
}

interface NodeState { spec: NodeSpec; servers: number; queueLimit: number; busy: number; queue: Attempt[]; qHead: number; tokens: number; sigma: number; mu: number }

export interface DesOptions {
  seed: number;
  /** Representative factor: each simulated request stands for k real ones. */
  k?: number;
  windowUs?: number;
  /**
   * Optional time series for the views. Sampling reads state between events and
   * schedules nothing, so it cannot change the run or its fingerprint.
   * Row: [tUs, arrivals, ok, failed, then per node: busy, queued, callsReceived].
   */
  sample?: { everyUs: number; rows: number[][] };
}

const BUDGET_CAP = 20;

export function runDes(model: Model, opts: DesOptions): RunResult {
  const seed = opts.seed;
  const k = opts.k ?? 1;
  const windowUs = opts.windowUs ?? 1_000_000;
  const nWindows = Math.ceil(model.endUs / windowUs);
  const windows: WindowStats[] = [];
  for (let i = 0; i < nWindows; i++) windows.push({ arrivals: 0, ok: 0, failed: 0 });

  const nodes: NodeState[] = model.nodes.map((spec) => {
    const cv2 = spec.serviceCv * spec.serviceCv;
    const sigma2 = log(1 + cv2);
    return {
      spec,
      servers: Math.max(1, Math.round(spec.servers / k)),
      queueLimit: Math.max(1, Math.round(spec.queueLimit / k)),
      busy: 0,
      queue: [],
      qHead: 0,
      tokens: BUDGET_CAP,
      sigma: Math.sqrt(sigma2),
      mu: log(spec.serviceMeanUs) - sigma2 / 2,
    };
  });
  let clientTokens = BUDGET_CAP;

  const heap = new Heap();
  let seq = 0;
  let now = 0;
  let events = 0;
  const fp = new Fingerprint();
  const push = (t: number, type: number, a: Attempt | null, retryNo = 0, parent: Attempt | null = null, req: Req | null = null) => {
    heap.push({ t, seq: seq++, type, a, retryNo, parent, req });
  };

  let latencies = new Float64Array(1 << 16);
  let nLat = 0;
  let sumLat = 0;
  let requests = 0;
  let ok = 0;
  let failed = 0;
  let sumWait = 0;
  let nWait = 0;
  const sample = opts.sample;
  let nextSample = sample ? sample.everyUs : Infinity;
  let arrTick = 0, okTick = 0, failTick = 0;
  const callsTick = new Float64Array(model.nodes.length);
  const takeSample = (t: number) => {
    const row = [t, arrTick, okTick, failTick];
    for (let i = 0; i < nodes.length; i++) row.push(nodes[i].busy * k, (nodes[i].queue.length - nodes[i].qHead) * k, callsTick[i]);
    sample!.rows.push(row);
    arrTick = 0; okTick = 0; failTick = 0; callsTick.fill(0);
  };

  // --- arrivals -----------------------------------------------------------
  let arrivalCounter = 0;
  let phaseIdx = 0;
  const scheduleNextArrival = (from: number) => {
    let t = from;
    for (;;) {
      while (phaseIdx + 1 < model.phases.length && model.phases[phaseIdx + 1].fromUs <= t) phaseIdx++;
      const rate = model.phases[phaseIdx].rps / k; // per second
      const boundary = phaseIdx + 1 < model.phases.length ? model.phases[phaseIdx + 1].fromUs : model.endUs;
      if (rate <= 0) { if (boundary >= model.endUs) return; t = boundary; continue; }
      const u = uniform(seed, STREAM_ARRIVAL, 0, arrivalCounter++);
      const gap = Math.max(1, Math.round((-log(u) / rate) * 1_000_000));
      // Memoryless: if the gap crosses a phase boundary, restart from the boundary.
      if (t + gap >= boundary) { if (boundary >= model.endUs) return; t = boundary; continue; }
      push(t + gap, EV_ARRIVAL, null);
      return;
    }
  };

  // --- service times ------------------------------------------------------
  const serviceUs = (ns: NodeState, a: Attempt): number => {
    const spec = ns.spec;
    if (spec.dist === "const") return spec.serviceMeanUs;
    const u = uniform(seed, STREAM_SERVICE, a.node, a.req.id * 16 + (a.req.attemptsAt[a.node] & 15));
    const x = spec.dist === "exp" ? -log(u) * spec.serviceMeanUs : exp(ns.mu + ns.sigma * invNorm(u));
    return Math.max(1, Math.round(x));
  };

  // --- request outcome ----------------------------------------------------
  const finishRequest = (req: Req, success: boolean) => {
    if (req.done) return;
    req.done = true;
    const w = windows[Math.min(nWindows - 1, Math.floor(now / windowUs))];
    fp.addInt(req.id); fp.addInt(now); fp.addU32(success ? 1 : 0);
    if (success) {
      ok += k; w.ok += k; okTick += k;
      const lat = now - req.startUs;
      if (nLat === latencies.length) { const g = new Float64Array(nLat * 2); g.set(latencies); latencies = g; }
      latencies[nLat++] = lat;
      sumLat += lat;
    } else { failed += k; w.failed += k; failTick += k; }
  };

  // --- calls --------------------------------------------------------------
  const policyFor = (parent: Attempt | null): CallPolicy => parent === null ? model.client : nodes[parent.node].spec.call!;

  const issue = (req: Req, node: number, parent: Attempt | null, attemptNo: number) => {
    const ns = nodes[node];
    req.attemptsAt[node]++;
    callsTick[node] += k;
    const a: Attempt = { req, node, parent, attemptNo, enqueuedUs: now, finished: false, abandoned: false, firstAtEntry: parent === null && attemptNo === 0 };
    push(now + policyFor(parent).timeoutUs, EV_TIMEOUT, a);
    if (ns.busy < ns.servers) start(ns, a);
    else if (ns.queue.length - ns.qHead < ns.queueLimit) ns.queue.push(a);
    else { a.finished = true; replyToCaller(a, false); } // rejected: fail fast
  };

  const start = (ns: NodeState, a: Attempt) => {
    ns.busy++;
    if (a.firstAtEntry) { sumWait += now - a.enqueuedUs; nWait++; }
    push(now + serviceUs(ns, a), EV_SERVICE_DONE, a);
  };

  /** The node is done with this attempt (success or failure): free the server, tell the caller. */
  const complete = (a: Attempt, success: boolean) => {
    const ns = nodes[a.node];
    a.finished = true;
    ns.busy--;
    if (ns.qHead < ns.queue.length) {
      const next = ns.queue[ns.qHead++];
      if (ns.qHead > 1024 && ns.qHead * 2 > ns.queue.length) { ns.queue = ns.queue.slice(ns.qHead); ns.qHead = 0; }
      start(ns, next); // orphaned work is still served: nobody told the node to stop
    }
    replyToCaller(a, success);
  };

  const replyToCaller = (a: Attempt, success: boolean) => {
    if (a.abandoned) return; // the caller already gave up; this was orphaned work
    a.abandoned = true; // one reply per attempt
    if (success) {
      if (a.parent === null) finishRequest(a.req, true);
      else complete(a.parent, true);
    } else callerSawFailure(a);
  };

  const callerSawFailure = (a: Attempt) => {
    const pol = policyFor(a.parent);
    if (a.attemptNo < pol.maxRetries) {
      let allowed = true;
      if (pol.budgetRatio > 0) {
        if (a.parent === null) { if (clientTokens >= 1) clientTokens -= 1; else allowed = false; }
        else { const ps = nodes[a.parent.node]; if (ps.tokens >= 1) ps.tokens -= 1; else allowed = false; }
      }
      if (allowed) {
        let backoff = pol.backoffBaseUs;
        for (let i = 0; i < a.attemptNo; i++) backoff *= 2;
        if (pol.jitter && backoff > 0) {
          backoff = Math.round(backoff * uniform(seed, STREAM_RETRY, a.node, a.req.id * 16 + a.attemptNo));
        }
        push(now + backoff, EV_RETRY, null, a.attemptNo + 1, a.parent, a.req);
        return;
      }
    }
    if (a.parent === null) finishRequest(a.req, false);
    else complete(a.parent, false);
  };

  // --- main loop ----------------------------------------------------------
  scheduleNextArrival(0);
  const nNodes = nodes.length;
  while (heap.size > 0) {
    const ev = heap.pop();
    if (ev.t > model.endUs) break;
    while (nextSample <= ev.t) { takeSample(nextSample); nextSample += sample!.everyUs; }
    now = ev.t;
    events++;
    switch (ev.type) {
      case EV_ARRIVAL: {
        const req: Req = { id: requests / k, startUs: now, attemptsAt: new Uint16Array(nNodes), done: false };
        requests += k; arrTick += k;
        windows[Math.min(nWindows - 1, Math.floor(now / windowUs))].arrivals += k;
        if (model.client.budgetRatio > 0) clientTokens = Math.min(BUDGET_CAP, clientTokens + model.client.budgetRatio);
        issue(req, model.entry, null, 0);
        scheduleNextArrival(now);
        break;
      }
      case EV_SERVICE_DONE: {
        const a = ev.a!;
        const ns = nodes[a.node];
        if (ns.spec.downstream >= 0) {
          const pol = ns.spec.call!;
          if (pol.budgetRatio > 0) ns.tokens = Math.min(BUDGET_CAP, ns.tokens + pol.budgetRatio);
          issue(a.req, ns.spec.downstream, a, 0); // keeps holding its server while it waits
        } else complete(a, true);
        break;
      }
      case EV_TIMEOUT: {
        const a = ev.a!;
        if (a.abandoned) break;
        a.abandoned = true; // caller stops waiting; the node keeps working
        callerSawFailure(a);
        break;
      }
      case EV_RETRY: {
        const parent = ev.parent;
        const req = ev.req!;
        if (parent === null) { if (!req.done) issue(req, model.entry, null, ev.retryNo); }
        else if (!parent.finished) issue(req, nodes[parent.node].spec.downstream, parent, ev.retryNo);
        break;
      }
    }
  }

  const sorted = latencies.slice(0, nLat).sort();
  const pct = (p: number) => nLat === 0 ? 0 : sorted[Math.min(nLat - 1, Math.floor(p * nLat))];
  fp.addInt(events); fp.addInt(ok); fp.addInt(failed);
  return {
    hash: fp.hex(), events, requests, ok, failed,
    meanLatencyUs: nLat ? sumLat / nLat : 0, p50Us: pct(0.5), p99Us: pct(0.99),
    meanWaitUs: nWait ? sumWait / nWait : 0, windows, windowUs,
  };
}
