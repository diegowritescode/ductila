/*
 * The event loop (ADR-003, ADR-004, ADR-005, ADR-008).
 *
 * - Simulated time is an integer number of microseconds.
 * - Every random draw is keyed by (seed, purpose, entity, counter): no sequential state.
 * - One simulated entity per request. Ties are broken by insertion sequence.
 * - Control logic (autoscaling, faults, breakers, rate limits) runs on simulated time only.
 *
 * What a node does with a call:
 *   wait for a free server (bounded queue, reject when full) -> own service time ->
 *   call each downstream sync edge in order, holding the server -> fire async edges -> reply.
 * A caller that times out stops waiting, but the callee keeps working (orphaned work).
 * Since 0.10.0: an optional call that fails lets the caller go on without it (a degraded answer); a component with
 * a side effect counts the times it does it again for the same request, unless the call carries an idempotency key;
 * a balancer with health checks stops sending to a target that is down or out of reach; and a call can take
 * network time each way, its own and the time between groups.
 */
import { exponential, lognormal, uniform, Stream, Fingerprint } from "@strukt/detmath";
import {
  DIST_CONST, DIST_EXP, LB_LEAST_CONNECTIONS, LB_ROUND_ROBIN, ROUTE_ONE, ROUTE_QUEUE,
  type Compiled, type CompiledEdge, type CompiledNode,
} from "./compile.ts";
import { EventHeap } from "./heap.ts";

/** Bump on any change that alters results. Replays store it (ADR-008). */
export const ENGINE_VERSION = "0.10.0";

export interface Fault {
  /** Node id. A fault names a node or a group, not both. */
  node?: string;
  /** Group id: the fault hits every component of the group, as when a zone is lost. */
  group?: string;
  /**
   * down: the node loses its in-flight work and refuses calls. slow: service times are multiplied by `factor`.
   * partition (groups only): nothing gets in or out of the group. Calls across its border are lost, so
   * the caller waits for its timeout. Calls inside the group and replies already on their way are not affected.
   */
  kind: "down" | "slow" | "partition";
  atUs: number;
  untilUs: number;
  factor?: number;
}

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
  faults?: Fault[];
}

/** `degraded`: successful requests that went without an optional call. Since 0.10.0; older runs do not have it. */
export interface WindowStats { arrivals: number; ok: number; failed: number; degraded?: number }

export interface NodeTotals {
  id: string;
  /** Calls or messages that reached the node, including retries. */
  received: number;
  /** Turned away: queue full, node down, rate limit, or (queues) message dropped. */
  rejected: number;
  /** Calls the node finished working on, whether or not anyone was still waiting. For queues: messages delivered. */
  completed: number;
  /** Finished calls whose caller had already given up. */
  orphaned: number;
  /** Calls made by this node that timed out. */
  callTimeouts: number;
  /** Retries issued by this node. */
  retries: number;
  /** Calls this node did not send because a circuit breaker was open. */
  shortCircuited: number;
  /** Calls this node did not send because a bulkhead was full. */
  bulkheadRejected: number;
  /** Calls answered from the cache without going downstream. */
  cacheHits: number;
  /** Queues: messages handed out again after a consumer failed on them. */
  redelivered: number;
  /** Queues: messages given up after their last delivery failed. */
  deadLettered: number;
  /**
   * Queues: messages thrown away, kept nowhere: their only delivery failed (at most once), or the queue was down
   * when a failed one came back. Unlike a dead letter, nobody can look at it or send it again. Since 0.9.2.
   */
  lost: number;
  /** Optional calls this node went on without, after they failed. Since 0.10.0. */
  fallbacks?: number;
  /** A side effect done again for a request it had already done it for: a double charge. Since 0.10.0. */
  duplicates?: number;
  /** Calls answered at once from their idempotency key, because the effect was already done. Since 0.10.0. */
  deduplicated?: number;
}

/**
 * One component at one sample. `received`, `rejected`, `timeouts`, `retries` and `redelivered` count what happened
 * since the previous sample; the rest is the state at the sample. `timeouts` and `retries` are this component's own
 * calls (as caller), and appeared in 0.9.1; `redelivered`, a queue's messages handed out again after a consumer
 * failed on them, in 0.9.2. Runs of older engines do not have them.
 */
export interface NodeSample { busy: number; queued: number; servers: number; received: number; rejected: number; timeouts: number; retries: number; redelivered: number }

export interface RunResult {
  engineVersion: string;
  fingerprint: string;
  events: number;
  truncated: boolean;
  endUs: number;
  requests: number;
  ok: number;
  failed: number;
  /** Successful requests that went without at least one optional call. Since 0.10.0. */
  degraded?: number;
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
const EV_FAULT_ON = 4;
const EV_FAULT_OFF = 5;
const EV_AUTOSCALE = 6;
const EV_SCALE_UP = 7;
const EV_DELIVER = 8;
const EV_REPLY = 9;
const EV_HEALTH = 10;

const BUDGET_CAP = 20;
const MAX_ORDINAL = 0xffff;
const AUTOSCALE_PERIOD_US = 1_000_000;

interface Req {
  id: number;
  startUs: number;
  /** How many times this request has reached each node; keys per-node draws. */
  ordinal: Uint16Array;
  done: boolean;
  /** One of its attempts went on without an optional call. */
  degraded: boolean;
}

interface Attempt {
  req: Req;
  node: number;
  /** The upstream attempt waiting for this one. Null for the client attempt and for detached work. */
  parent: Attempt | null;
  /** The edge this call travelled. Null for the client attempt. */
  edge: CompiledEdge | null;
  /** Position of `edge` in the caller's `out` list. */
  outIdx: number;
  attemptNo: number;
  /** Which of the node's own downstream calls comes next. */
  nextEdge: number;
  /** The node's restart count when this attempt started; a mismatch means the node crashed meanwhile. */
  epoch: number;
  /** The node is done with it. */
  finished: boolean;
  /** The caller has its answer (a reply or a timeout), or nobody is waiting. */
  replied: boolean;
  /** Fire-and-forget work: async calls and queue deliveries. */
  detached: boolean;
  /** This call is the single trial a half-open breaker let through. */
  trial: boolean;
  /** This call holds one of its connection's bulkhead slots until the caller has its answer. */
  held: boolean;
  /** A read served by the replica pool of a database. */
  replica: boolean;
  /** The queue that handed this message to its consumer, or -1. `attemptNo` is then the delivery number, from 0. */
  queue: number;
  /** Lost at the border of an isolated group: the caller still counts it as in flight until its timeout. */
  lost: boolean;
  /** Its answer is on its way back over the network. */
  inTransit: boolean;
}

export function run(model: Compiled, opts: RunOptions): RunResult {
  const seed = opts.seed | 0;
  const endUs = opts.endUs;
  const windowUs = opts.windowUs ?? 1_000_000;
  const sampleUs = opts.sampleUs ?? 0;
  const maxEvents = opts.maxEvents ?? 50_000_000;
  const nodes = model.nodes;
  const nNodes = nodes.length;

  interface ActiveFault { node: number; group: number; down: boolean; atUs: number; untilUs: number; factor: number }
  const faults: ActiveFault[] = [];
  for (const f of opts.faults ?? []) {
    const rest = { atUs: f.atUs, untilUs: f.untilUs, factor: f.factor ?? 1 };
    if (f.group !== undefined) {
      const group = model.groupIndexOf.get(f.group);
      if (group === undefined) throw new Error(`fault refers to unknown group "${f.group}"`);
      if (f.kind === "partition") faults.push({ node: -1, group, down: false, ...rest });
      // A lost or slow zone is the same fault on each of its components. Clients are not part of the system.
      else for (const n of nodes) if (n.group === group && !n.isSource) faults.push({ node: n.index, group: -1, down: f.kind === "down", ...rest });
      continue;
    }
    if (f.kind === "partition") throw new Error("a partition needs a group");
    const node = f.node === undefined ? undefined : model.indexOf.get(f.node);
    if (node === undefined) throw new Error(`fault refers to unknown node "${f.node}"`);
    faults.push({ node, group: -1, down: f.kind === "down", ...rest });
  }
  /** Partitions in force on each group. */
  const isolated = new Int32Array(model.groupIndexOf.size);
  /** A call from one node to the other crosses the border of an isolated group. */
  const cut = (from: number, to: number): boolean => {
    const a = nodes[from]!.group;
    const b = nodes[to]!.group;
    return a !== b && ((a >= 0 && isolated[a]! > 0) || (b >= 0 && isolated[b]! > 0));
  };

  const nWindows = Math.max(1, Math.ceil(endUs / windowUs));
  const windows: WindowStats[] = [];
  for (let i = 0; i < nWindows; i++) windows.push({ arrivals: 0, ok: 0, failed: 0, degraded: 0 });
  const windowAt = (t: number): WindowStats => windows[Math.min(nWindows - 1, Math.floor(t / windowUs))]!;

  // Per-node state, as parallel arrays indexed by node.
  const cap = new Float64Array(nNodes);
  for (let i = 0; i < nNodes; i++) {
    const as = nodes[i]!.autoscale;
    // An autoscaled service starts inside its own bounds, whatever instance count the design states.
    cap[i] = as ? Math.max(as.minServers, Math.min(nodes[i]!.servers, as.maxServers)) : nodes[i]!.servers;
  }
  const busy = new Float64Array(nNodes);
  const queues: Attempt[][] = nodes.map(() => []);
  const qHead = new Int32Array(nNodes);
  // The replica pool of a database: its own servers and its own waiting line.
  const rBusy = new Float64Array(nNodes);
  const rQueues: Attempt[][] = nodes.map(() => []);
  const rHead = new Int32Array(nNodes);
  const messages: Req[][] = nodes.map(() => []); // queue nodes only
  const mHead = new Int32Array(nNodes);
  /** Deliveries each buffered message has already had, in step with `messages`. */
  const mTries: number[][] = nodes.map(() => []);
  const epoch = new Int32Array(nNodes);
  const down = new Uint8Array(nNodes);
  const slow = new Float64Array(nNodes).fill(1);
  const coldSince = new Float64Array(nNodes);
  const rrNext = new Int32Array(nNodes);
  const lbCounter = new Float64Array(nNodes);
  const rlTokens = new Float64Array(nNodes);
  const rlLast = new Float64Array(nNodes);
  const pendingServers = new Float64Array(nNodes);
  for (let i = 0; i < nNodes; i++) rlTokens[i] = Math.max(1, nodes[i]!.rateLimitRps);
  const totals: NodeTotals[] = nodes.map((n) => ({ id: n.id, received: 0, rejected: 0, completed: 0, orphaned: 0, callTimeouts: 0, retries: 0, shortCircuited: 0, bulkheadRejected: 0, cacheHits: 0, redelivered: 0, deadLettered: 0, lost: 0, fallbacks: 0, duplicates: 0, deduplicated: 0 }));
  /** Requests whose side effect each component has done: only for components that have one. */
  const effectsDone: (Set<number> | null)[] = nodes.map((n) => (n.sideEffect ? new Set<number>() : null));
  const tickReceived = new Float64Array(nNodes);
  const tickRejected = new Float64Array(nNodes);
  const tickTimeouts = new Float64Array(nNodes);
  const tickRetries = new Float64Array(nNodes);
  const tickRedelivered = new Float64Array(nNodes);

  // Per-edge state.
  const tokens = new Float64Array(model.edgeCount).fill(BUDGET_CAP);
  const brFails = new Int32Array(model.edgeCount);
  const brOpenUntil = new Float64Array(model.edgeCount);
  const brTrial = new Uint8Array(model.edgeCount);
  const inFlight = new Int32Array(model.edgeCount);
  /** Calls lost in a partition that their caller is still waiting for, by edge. */
  const lostPending = new Int32Array(model.edgeCount);
  /** What the last health check of its balancer found: 0 means the target is out of rotation. */
  const healthy = new Uint8Array(model.edgeCount).fill(1);
  /** The caller has its answer: its bulkhead slot is free again, even if the callee is still working. */
  const release = (a: Attempt): void => {
    if (!a.held) return;
    a.held = false;
    inFlight[a.edge!.index] = inFlight[a.edge!.index]! - 1;
  };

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
  let degraded = 0;

  const queuedAt = (i: number): number => (nodes[i]!.route === ROUTE_QUEUE ? messages[i]!.length - mHead[i]! : queues[i]!.length - qHead[i]! + rQueues[i]!.length - rHead[i]!);

  const samples: NodeSample[][] = [];
  let nextSample = sampleUs > 0 ? sampleUs : Infinity;
  const takeSample = (): void => {
    const row: NodeSample[] = [];
    for (let i = 0; i < nNodes; i++) row.push({ busy: busy[i]! + rBusy[i]!, queued: queuedAt(i), servers: cap[i]! + nodes[i]!.replicaServers, received: tickReceived[i]!, rejected: tickRejected[i]!, timeouts: tickTimeouts[i]!, retries: tickRetries[i]!, redelivered: tickRedelivered[i]! });
    samples.push(row);
    tickReceived.fill(0);
    tickRejected.fill(0);
    tickTimeouts.fill(0);
    tickRetries.fill(0);
    tickRedelivered.fill(0);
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

  /** Key for per-node draws of one visit of a request. */
  const visitKey = (node: CompiledNode, req: Req): number => node.index * 65536 + Math.min(req.ordinal[node.index]!, MAX_ORDINAL);

  const serviceUs = (node: CompiledNode, a: Attempt): number => {
    if (node.meanUs === 0) return 0;
    let x: number;
    if (node.dist === DIST_CONST) x = node.meanUs;
    else {
      const u = uniform(seed, Stream.Service, visitKey(node, a.req), a.req.id);
      x = node.dist === DIST_EXP ? exponential(u, node.meanUs) : lognormal(u, node.mu, node.sigma);
    }
    const f = slow[node.index]!;
    if (f !== 1) x *= f;
    // Contention: the requests already in progress slow this one down. `busy` counts this request too.
    // On the replicas the reads in progress are spread over the copies.
    if (node.contention > 0 || node.coherency > 0) {
      // Universal Scalability Law: n requests in progress on a copy, this one included.
      const n = a.replica ? 1 + (rBusy[node.index]! - 1) / node.replicas : busy[node.index]!;
      x *= 1 + node.contention * (n - 1) + node.coherency * n * (n - 1);
    }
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
      if (req.degraded) {
        degraded++;
        w.degraded = w.degraded! + 1;
      }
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

  const newAttempt = (req: Req, node: number, parent: Attempt | null, edge: CompiledEdge | null, outIdx: number, attemptNo: number, detached: boolean): Attempt => ({
    req, node, parent, edge, outIdx, attemptNo, nextEdge: 0, epoch: epoch[node]!, finished: false, replied: detached, detached, trial: false, held: false, replica: false, queue: -1, lost: false, inTransit: false,
  });

  const countReject = (i: number): void => {
    totals[i]!.rejected++;
    tickRejected[i] = tickRejected[i]! + 1;
  };

  /** Hands queued messages to consumers that have a free slot. */
  const dispatchQueue = (qi: number): void => {
    if (down[qi]) return;
    const q = nodes[qi]!;
    const msgs = messages[qi]!;
    while (mHead[qi]! < msgs.length) {
      let target: CompiledEdge | null = null;
      for (const e of q.out) {
        if (!down[e.to] && busy[e.to]! < cap[e.to]! && !cut(qi, e.to)) {
          target = e;
          break;
        }
      }
      if (target === null) break;
      const req = msgs[mHead[qi]!]!;
      const tries = mTries[qi]![mHead[qi]!]!;
      mHead[qi] = mHead[qi]! + 1;
      totals[qi]!.completed++;
      const consumer = nodes[target.to]!;
      if (req.ordinal[consumer.index]! < MAX_ORDINAL) req.ordinal[consumer.index] = req.ordinal[consumer.index]! + 1;
      totals[consumer.index]!.received++;
      tickReceived[consumer.index] = tickReceived[consumer.index]! + 1;
      const a = newAttempt(req, consumer.index, null, target, 0, tries, true);
      a.queue = qi;
      start(consumer, a);
    }
    if (mHead[qi]! > 1024 && mHead[qi]! * 2 > msgs.length) {
      messages[qi] = msgs.slice(mHead[qi]!);
      mTries[qi] = mTries[qi]!.slice(mHead[qi]!);
      mHead[qi] = 0;
    }
  };

  /** A consumer failed on a message: the queue hands it out again, or gives it up after its last delivery. */
  const redeliver = (a: Attempt): void => {
    const qi = a.queue;
    if (down[qi]) {
      totals[qi]!.lost++; // the queue lost its messages, this one too
      return;
    }
    if (a.attemptNo + 1 >= nodes[qi]!.maxDeliveries) {
      if (nodes[qi]!.maxDeliveries > 1) totals[qi]!.deadLettered++;
      else totals[qi]!.lost++; // at most once: nobody keeps it
      return;
    }
    totals[qi]!.redelivered++;
    tickRedelivered[qi] = tickRedelivered[qi]! + 1;
    messages[qi]!.push(a.req);
    mTries[qi]!.push(a.attemptNo + 1);
  };

  /** Starts queued calls while there is free capacity, then lets feeding queues deliver. */
  const drain = (node: CompiledNode): void => {
    const i = node.index;
    while (busy[i]! < cap[i]! && qHead[i]! < queues[i]!.length) {
      const next = queues[i]![qHead[i]!]!;
      qHead[i] = qHead[i]! + 1;
      start(node, next); // still served even if its caller gave up: nobody told the node to stop
    }
    if (qHead[i]! > 1024 && qHead[i]! * 2 > queues[i]!.length) {
      queues[i] = queues[i]!.slice(qHead[i]!);
      qHead[i] = 0;
    }
    if (node.replicaServers > 0) {
      while (rBusy[i]! < node.replicaServers && rHead[i]! < rQueues[i]!.length) {
        const next = rQueues[i]![rHead[i]!]!;
        rHead[i] = rHead[i]! + 1;
        start(node, next);
      }
      if (rHead[i]! > 1024 && rHead[i]! * 2 > rQueues[i]!.length) {
        rQueues[i] = rQueues[i]!.slice(rHead[i]!);
        rHead[i] = 0;
      }
    }
    for (const f of node.feeders) dispatchQueue(f);
  };

  /** A call or message arrives at a node. */
  const deliver = (node: CompiledNode, a: Attempt): void => {
    const i = node.index;
    if (a.req.ordinal[i]! < MAX_ORDINAL) a.req.ordinal[i] = a.req.ordinal[i]! + 1;
    totals[i]!.received++;
    tickReceived[i] = tickReceived[i]! + 1;
    if (down[i]) {
      countReject(i);
      a.finished = true;
      reply(a, false);
      return;
    }
    if (node.rateLimitRps > 0) {
      const burst = Math.max(1, node.rateLimitRps);
      rlTokens[i] = Math.min(burst, rlTokens[i]! + ((now - rlLast[i]!) * node.rateLimitRps) / 1_000_000);
      rlLast[i] = now;
      if (rlTokens[i]! < 1) {
        countReject(i);
        a.finished = true;
        reply(a, false);
        return;
      }
      rlTokens[i] = rlTokens[i]! - 1;
    }
    // A repeat whose effect is already done is answered from its key, without doing the work again.
    if (a.edge !== null && a.edge.key && effectsDone[i]?.has(a.req.id)) {
      totals[i]!.deduplicated!++;
      a.finished = true;
      reply(a, true);
      return;
    }
    if (node.route === ROUTE_QUEUE) {
      a.finished = true;
      if (messages[i]!.length - mHead[i]! >= node.queueLimit) {
        countReject(i); // message dropped
        reply(a, false);
        return;
      }
      messages[i]!.push(a.req);
      mTries[i]!.push(0);
      reply(a, true); // a queue acknowledges as soon as it has the message
      dispatchQueue(i);
      return;
    }
    if (node.connectionLimit > 0 && busy[i]! + rBusy[i]! + queuedAt(i) >= node.connectionLimit) {
      countReject(i); // no connection left
      a.finished = true;
      reply(a, false);
      return;
    }
    // One draw per request, not per visit: a retry is the same query, so it is a read again.
    if (node.replicaServers > 0 && uniform(seed, Stream.Read, node.index * 65536, a.req.id) < node.readRatio) {
      a.replica = true;
      if (rBusy[i]! < node.replicaServers) start(node, a);
      else if (rQueues[i]!.length - rHead[i]! < node.queueLimit * node.replicas) rQueues[i]!.push(a);
      else {
        countReject(i);
        a.finished = true;
        reply(a, false);
      }
      return;
    }
    if (busy[i]! < cap[i]!) start(node, a);
    else if (queues[i]!.length - qHead[i]! < node.queueLimit) queues[i]!.push(a);
    else {
      countReject(i);
      a.finished = true;
      reply(a, false);
    }
  };

  /**
   * Time the pauses of its instance add to work of `workUs` that starts now. The request lands on one
   * instance, drawn per visit. Each instance pauses on its own clock: same interval, its own offset.
   * Work only advances between pauses, so the answer is exact and needs no extra events.
   */
  const pausedUs = (node: CompiledNode, a: Attempt, workUs: number): number => {
    const every = node.pauseEveryUs;
    const stop = node.pauseForUs;
    const instances = Math.max(1, Math.round(cap[node.index]! / node.perInstance));
    const k = Math.min(instances - 1, Math.floor(uniform(seed, Stream.Pause, visitKey(node, a.req), a.req.id) * instances));
    const offset = Math.floor(uniform(seed, Stream.Pause, node.index * 65536 + Math.min(k, MAX_ORDINAL), -1) * every);
    // Position inside the instance's cycle: it is paused for the first `stop` of every cycle.
    let pos = (now - offset) % every;
    if (pos < 0) pos += every;
    let added = 0;
    if (pos < stop) {
      added = stop - pos;
      pos = stop;
    }
    const first = every - pos;
    if (workUs > first) added += Math.ceil((workUs - first) / (every - stop)) * stop;
    return added;
  };

  const start = (node: CompiledNode, a: Attempt): void => {
    if (a.replica) rBusy[node.index] = rBusy[node.index]! + 1;
    else busy[node.index] = busy[node.index]! + 1;
    a.epoch = epoch[node.index]!;
    let work = serviceUs(node, a);
    if (node.pauseEveryUs > 0 && work > 0) work += pausedUs(node, a, work);
    push(now + work, EV_SERVICE_DONE, a);
  };

  /** Sends a sync call across an edge, unless its circuit breaker is open. */
  const issue = (req: Req, edge: CompiledEdge, outIdx: number, parent: Attempt, attemptNo: number): void => {
    const a = newAttempt(req, edge.to, parent, edge, outIdx, attemptNo, false);
    const pol = edge.policy;
    // Bulkhead first: a call that is not sent says nothing to the breaker and uses no trial.
    if (pol.maxConcurrent > 0 && inFlight[edge.index]! >= pol.maxConcurrent) {
      totals[parent.node]!.bulkheadRejected++;
      a.finished = true;
      a.replied = true;
      callerSawFailure(a);
      return;
    }
    if (pol.breakerThreshold > 0 && brOpenUntil[edge.index]! > 0) {
      // Open: fail fast. Half-open (the open period has passed): let one trial call through.
      if (now < brOpenUntil[edge.index]! || brTrial[edge.index]) {
        totals[parent.node]!.shortCircuited++;
        a.finished = true;
        a.replied = true;
        callerSawFailure(a);
        return;
      }
      brTrial[edge.index] = 1;
      a.trial = true;
    }
    if (pol.maxConcurrent > 0) {
      a.held = true;
      inFlight[edge.index] = inFlight[edge.index]! + 1;
    }
    push(now + pol.timeoutUs, EV_TIMEOUT, a);
    if (cut(parent.node, edge.to)) {
      a.finished = true; // lost on the way: the caller finds out when its timeout fires
      a.lost = true;
      lostPending[edge.index] = lostPending[edge.index]! + 1;
      return;
    }
    if (edge.latencyUs > 0) push(now + edge.latencyUs, EV_DELIVER, a);
    else deliver(nodes[edge.to]!, a);
  };

  const pickTarget = (node: CompiledNode): number => {
    const out = node.out;
    const i = node.index;
    if (out.length === 1) return 0;
    // Without health checks every target is in rotation; with them, only the ones the last check found up.
    // When none is, the balancer sends as if it had no checks.
    const checked = node.healthCheckUs > 0 && out.some((e) => healthy[e.index]) && out.some((e) => !healthy[e.index]);
    const inRotation = (k: number): boolean => !checked || healthy[out[k]!.index] === 1;
    if (node.lbAlgorithm === LB_ROUND_ROBIN) {
      for (;;) {
        const k = rrNext[i]!;
        rrNext[i] = (k + 1) % out.length;
        if (inRotation(k)) return k;
      }
    }
    if (node.lbAlgorithm === LB_LEAST_CONNECTIONS) {
      let best = 0;
      let bestLoad = Infinity;
      for (let k = 0; k < out.length; k++) {
        const t = out[k]!.to;
        // A balancer cannot see inside a target it cannot reach: the calls it is still waiting for count as load there.
        const load = down[t] || !inRotation(k) ? Infinity : busy[t]! + rBusy[t]! + queuedAt(t) + lostPending[out[k]!.index]!;
        if (load < bestLoad) {
          bestLoad = load;
          best = k;
        }
      }
      return best;
    }
    let total = 0;
    for (let k = 0; k < out.length; k++) if (inRotation(k)) total += out[k]!.weight;
    const c = lbCounter[i]!;
    lbCounter[i] = c + 1;
    let x = uniform(seed, Stream.Routing, i, c) * total;
    let last = 0;
    for (let k = 0; k < out.length; k++) {
      if (!inRotation(k)) continue;
      last = k;
      x -= out[k]!.weight;
      if (x < 0) return k;
    }
    return last;
  };

  /** Makes the node's next downstream call, or finishes when there are none left. */
  const proceed = (a: Attempt): void => {
    const node = nodes[a.node]!;
    if (a.epoch !== epoch[a.node]!) {
      complete(a, false); // the node crashed while this was in flight
      return;
    }
    let k = a.nextEdge;
    if (node.route === ROUTE_ONE) {
      if (k > 0) {
        complete(a, true);
        return;
      }
      k = pickTarget(node);
    } else {
      // Skip calls this request does not make. The draw is keyed by request, visit and edge, so it never shifts other draws.
      while (k < node.out.length && node.out[k]!.probability < 1 && uniform(seed, Stream.Routing, node.out[k]!.index * 65536 + Math.min(a.req.ordinal[a.node]!, MAX_ORDINAL), a.req.id) >= node.out[k]!.probability) k++;
      a.nextEdge = k;
      if (k >= node.out.length) {
        complete(a, true);
        return;
      }
    }
    const edge = node.out[k]!;
    if (edge.policy.budgetRatio > 0) tokens[edge.index] = Math.min(BUDGET_CAP, tokens[edge.index]! + edge.policy.budgetRatio);
    issue(a.req, edge, k, a, 0);
  };

  /** The node is done with this attempt: free the server, start queued work, fire async calls, tell the caller. */
  const complete = (a: Attempt, success: boolean): void => {
    const node = nodes[a.node]!;
    const i = node.index;
    a.finished = true;
    const stale = a.epoch !== epoch[i]!;
    if (stale) success = false;
    if (success) {
      for (const e of node.asyncOut) {
        if (e.probability < 1 && uniform(seed, Stream.Routing, e.index * 65536 + Math.min(a.req.ordinal[i]!, MAX_ORDINAL), a.req.id) >= e.probability) continue;
        if (cut(i, e.to)) continue; // lost on the way: nobody waits for it
        const sent = newAttempt(a.req, e.to, null, e, 0, 0, true);
        if (e.latencyUs > 0) push(now + e.latencyUs, EV_DELIVER, sent);
        else deliver(nodes[e.to]!, sent);
      }
    }
    if (node.isSource) {
      finishRequest(a.req, success);
      return;
    }
    totals[i]!.completed++;
    if (a.replied && !a.detached) totals[i]!.orphaned++;
    // The side effect is done when the work succeeds. Again for the same request, it is a duplicate, unless the call
    // carries a key: then the component knows it already did it.
    const done = effectsDone[i];
    if (done && success) {
      if (!done.has(a.req.id)) done.add(a.req.id);
      else if (a.edge === null || !a.edge.key) totals[i]!.duplicates!++;
    }
    if (a.queue >= 0 && !success) redeliver(a);
    if (stale && a.queue >= 0) dispatchQueue(a.queue); // another consumer may be free
    if (!stale) {
      if (a.replica) rBusy[i] = rBusy[i]! - 1;
      else busy[i] = busy[i]! - 1;
      drain(node);
    }
    reply(a, success);
  };

  const reply = (a: Attempt, success: boolean): void => {
    if (a.replied) return; // the caller already timed out, or nobody is waiting
    if (a.edge!.latencyUs > 0 && !a.inTransit) {
      a.inTransit = true; // the answer travels back; the caller may time out before it arrives
      push(now + a.edge!.latencyUs, EV_REPLY, a, success ? 1 : 0);
      return;
    }
    a.replied = true;
    release(a);
    noteBreaker(a, success);
    const parent = a.parent!;
    if (success) {
      parent.nextEdge++;
      proceed(parent);
    } else callerSawFailure(a);
  };

  /** Updates the breaker of the edge this call travelled. */
  const noteBreaker = (a: Attempt, success: boolean): void => {
    const edge = a.edge!;
    const pol = edge.policy;
    if (pol.breakerThreshold === 0) return;
    const e = edge.index;
    if (a.trial) brTrial[e] = 0;
    if (success) {
      brFails[e] = 0;
      brOpenUntil[e] = 0; // closed
    } else {
      brFails[e] = brFails[e]! + 1;
      if (a.trial || brFails[e]! >= pol.breakerThreshold) brOpenUntil[e] = now + pol.breakerOpenUs;
    }
  };

  const callerSawFailure = (a: Attempt): void => {
    const edge = a.edge!;
    const pol = edge.policy;
    const parent = a.parent!;
    if (a.attemptNo < pol.maxRetries && parent.epoch === epoch[parent.node]!) {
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
        tickRetries[parent.node] = tickRetries[parent.node]! + 1;
        push(now + backoff, EV_RETRY, parent, a.attemptNo + 1, a.outIdx);
        return;
      }
    }
    // An optional call that failed for good: the caller goes on without it, and the request is served degraded.
    if (edge.optional && parent.epoch === epoch[parent.node]!) {
      totals[parent.node]!.fallbacks!++;
      parent.req.degraded = true;
      parent.nextEdge++;
      proceed(parent);
      return;
    }
    complete(parent, false);
  };

  const setDown = (i: number): void => {
    const node = nodes[i]!;
    down[i] = 1;
    epoch[i] = epoch[i]! + 1; // everything in flight on this node is lost
    busy[i] = 0;
    pendingServers[i] = 0;
    const q = queues[i]!;
    const waiting = q.slice(qHead[i]!).concat(rQueues[i]!.slice(rHead[i]!));
    queues[i] = [];
    qHead[i] = 0;
    rBusy[i] = 0;
    rQueues[i] = [];
    rHead[i] = 0;
    if (node.route === ROUTE_QUEUE) {
      totals[i]!.rejected += messages[i]!.length - mHead[i]!; // buffered messages are lost
      messages[i] = [];
      mTries[i] = [];
      mHead[i] = 0;
    }
    for (const a of waiting) {
      a.finished = true;
      countReject(i);
      reply(a, false);
    }
  };

  const setUp = (i: number): void => {
    const node = nodes[i]!;
    down[i] = 0;
    coldSince[i] = now; // a cache comes back empty
    if (node.autoscale) cap[i] = Math.max(node.autoscale.minServers, Math.min(cap[i]!, node.autoscale.maxServers));
    if (node.route === ROUTE_QUEUE) dispatchQueue(i);
    else drain(node);
  };

  const cacheHit = (node: CompiledNode, a: Attempt): boolean => {
    let ratio = node.hitRatio;
    if (node.warmupUs > 0) {
      const warm = (now - coldSince[node.index]!) / node.warmupUs;
      if (warm < 1) ratio *= warm;
    }
    // One draw per request, not per visit: a retry asks for the same item, so it misses again
    // unless the cache has warmed up in the meantime. Retrying must not turn a miss into a hit.
    return uniform(seed, Stream.Cache, node.index * 65536, a.req.id) < ratio;
  };

  // --- main loop ------------------------------------------------------------------------------
  for (const s of model.sources) scheduleArrival(nodes[s]!, 0);
  faults.forEach((f, k) => {
    if (f.atUs <= endUs) push(f.atUs, EV_FAULT_ON, null, k);
    if (f.untilUs <= endUs) push(f.untilUs, EV_FAULT_OFF, null, k);
  });
  for (const n of nodes) if (n.autoscale) push(AUTOSCALE_PERIOD_US, EV_AUTOSCALE, null, n.index);
  for (const n of nodes) if (n.healthCheckUs > 0 && n.healthCheckUs <= endUs) push(n.healthCheckUs, EV_HEALTH, null, n.index);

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
        const req: Req = { id: requests, startUs: now, ordinal: new Uint16Array(nNodes), done: false, degraded: false };
        requests++;
        windowAt(now).arrivals++;
        totals[src.index]!.received++;
        tickReceived[src.index] = tickReceived[src.index]! + 1;
        // The client is an attempt at the source node: no server, no service time, just its calls.
        proceed(newAttempt(req, src.index, null, null, 0, 0, false));
        scheduleArrival(src, now);
        break;
      }
      case EV_SERVICE_DONE: {
        const a = ev.a!;
        const node = nodes[a.node]!;
        if (a.epoch !== epoch[a.node]!) {
          complete(a, false); // the node crashed while serving this
          break;
        }
        if (node.errorRate > 0 && uniform(seed, Stream.Fault, visitKey(node, a.req), a.req.id) < node.errorRate) {
          complete(a, false);
          break;
        }
        // A poison message fails on every delivery: one draw per message, not per delivery.
        if (a.queue >= 0 && nodes[a.queue]!.poisonRatio > 0 && uniform(seed, Stream.Poison, a.queue * 65536, a.req.id) < nodes[a.queue]!.poisonRatio) {
          complete(a, false);
          break;
        }
        if (node.hitRatio >= 0 && cacheHit(node, a)) {
          totals[node.index]!.cacheHits++;
          complete(a, true);
          break;
        }
        proceed(a);
        break;
      }
      case EV_TIMEOUT: {
        const a = ev.a!;
        if (a.replied) break;
        if (a.lost) lostPending[a.edge!.index] = lostPending[a.edge!.index]! - 1;
        a.replied = true; // the caller stops waiting; the node keeps working
        release(a);
        totals[a.parent!.node]!.callTimeouts++;
        tickTimeouts[a.parent!.node] = tickTimeouts[a.parent!.node]! + 1;
        noteBreaker(a, false);
        callerSawFailure(a);
        break;
      }
      case EV_RETRY: {
        const parent = ev.a!;
        if (parent.finished) break;
        if (parent.epoch !== epoch[parent.node]!) {
          complete(parent, false);
          break;
        }
        issue(parent.req, nodes[parent.node]!.out[ev.e]!, ev.e, parent, ev.n);
        break;
      }
      case EV_FAULT_ON: {
        const f = faults[ev.n]!;
        if (f.group >= 0) isolated[f.group] = isolated[f.group]! + 1;
        else if (f.down) setDown(f.node);
        else slow[f.node] = f.factor;
        break;
      }
      case EV_FAULT_OFF: {
        const f = faults[ev.n]!;
        if (f.group >= 0) {
          isolated[f.group] = isolated[f.group]! - 1;
          // Queues deliver again to consumers that were out of reach.
          if (isolated[f.group] === 0) for (const n of nodes) if (n.route === ROUTE_QUEUE) dispatchQueue(n.index);
        } else if (f.down) setUp(f.node);
        else slow[f.node] = 1;
        break;
      }
      case EV_AUTOSCALE: {
        const i = ev.n;
        const node = nodes[i]!;
        const as = node.autoscale!;
        if (!down[i]) {
          const load = (busy[i]! + queuedAt(i)) / cap[i]!;
          const planned = cap[i]! + pendingServers[i]!;
          if (load > as.target) {
            const desired = Math.min(as.maxServers, Math.ceil((cap[i]! * load) / as.target / as.concurrency) * as.concurrency);
            const add = desired - planned;
            if (add > 0) {
              pendingServers[i] = pendingServers[i]! + add;
              push(now + as.provisionUs, EV_SCALE_UP, null, i, add);
            }
          } else if (load < as.target / 2 && pendingServers[i] === 0 && cap[i]! - as.concurrency >= as.minServers) {
            cap[i] = cap[i]! - as.concurrency; // work in flight above the new capacity finishes normally
          }
        }
        if (now + AUTOSCALE_PERIOD_US <= endUs) push(now + AUTOSCALE_PERIOD_US, EV_AUTOSCALE, null, i);
        break;
      }
      case EV_DELIVER: {
        const a = ev.a!;
        deliver(nodes[a.node]!, a);
        break;
      }
      case EV_REPLY: {
        reply(ev.a!, ev.n === 1);
        break;
      }
      case EV_HEALTH: {
        // The balancer checks every target: one that is down or out of reach leaves the rotation until a check finds it back.
        const lb = nodes[ev.n]!;
        for (const e of lb.out) healthy[e.index] = down[e.to] || cut(lb.index, e.to) ? 0 : 1;
        if (now + lb.healthCheckUs <= endUs) push(now + lb.healthCheckUs, EV_HEALTH, null, ev.n);
        break;
      }
      case EV_SCALE_UP: {
        const i = ev.n;
        if (down[i] || pendingServers[i]! < ev.e) break; // the order was cancelled by a crash
        pendingServers[i] = pendingServers[i]! - ev.e;
        cap[i] = cap[i]! + ev.e;
        drain(nodes[i]!);
        break;
      }
    }
  }
  if (!truncated) {
    while (nextSample <= endUs) {
      takeSample();
      nextSample += sampleUs;
    }
  }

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
    degraded,
    latency: { meanUs: nLat ? sumLat / nLat : 0, p50Us: pct(0.5), p95Us: pct(0.95), p99Us: pct(0.99) },
    windowUs,
    windows,
    nodes: totals,
    sampleUs,
    samples,
  };
}
