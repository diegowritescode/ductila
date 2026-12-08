/*
 * Static findings: what can be said about a design by reading it, without running it.
 *
 * Each rule is arithmetic over the model: rates that follow the connections, capacities,
 * timeouts and retry limits. A finding is a code with numbers, never prose (ADR-012).
 * These are warnings, not verdicts: a rule can fire on a design that holds, and a design
 * can fail for a reason no rule covers. The simulation decides; the findings say where to look.
 */
import type { CallPolicy, Edge, Model, Node } from "@strukt/model";

export type FindingCode =
  | "overloadAtPeak"            // more first attempts arrive at the peak than the node can serve
  | "littleHeadroom"            // the peak uses more than 80 % of the node's capacity
  | "retriesExceedCapacity"     // at normal load, the retries alone can exceed the node's capacity
  | "retryWithoutBackoff"       // a caller retries at once
  | "retryWithoutBudget"        // a caller retries with a wait but with no limit on the share of retries
  | "timeoutShorterThanWork"    // the caller waits less than the call normally takes
  | "callerGivesUpFirst"        // the callee can keep working after its caller has left
  | "queueOutlastsTimeout"      // a request at the back of a full queue waits longer than its caller does
  | "pauseOutlastsTimeout"      // an instance pauses for longer than its caller waits
  | "connectionsPastPeak"       // a database with more connections than the number that serves the most
  | "syncCallToWorker"          // a caller holds a slot while background work finishes
  | "backlogGrows"              // a queue receives more than its consumers can take, at normal load
  | "surgeBeforeScaleUp"        // the peak needs servers that autoscaling has not started yet
  | "coldCacheOverload"         // with an empty cache, what is behind it cannot take the load
  | "randomRoutingToSmallServers" // random routing to servers that take one or two requests at a time
  | "singlePointOfFailure"      // every request waits for this one component, and nothing takes its place
  | "longSyncChain"             // a request waits through four or more components in a row
  | "retryWithoutJitter"        // a caller waits before retrying, the same wait for every caller
  | "externalWithoutGuard"      // a caller waits on an outside service with neither a bulkhead nor a breaker
  | "singleZoneDatabase"        // the design spreads over zones, and the database lives in one of them
  | "singleDeliveryLoses"       // a queue delivers each message once, to a consumer that depends on a failing service
  | "retryWithoutKey"           // a call is repeated to a component with a side effect, with no idempotency key (0.10.0)
  | "balancerWithoutHealthChecks" // a balancer sends to targets in different zones or regions without checking them (0.10.0)
  // Measured on a run (surplus.ts), not read from the design:
  | "noTraffic"                 // no request reached the component during the run
  | "idleAtPeak";               // the component's busiest moment used less than 10 % of its slots

export type FindingSeverity = "risk" | "note";

export interface Finding {
  code: FindingCode;
  severity: FindingSeverity;
  /** The node or the connection the finding is about. */
  node?: string;
  edge?: string;
  /** The numbers behind it, by name. Rates are per second, times in microseconds. */
  values: Record<string, number>;
}

const SEC = 1_000_000;
/** A request that waits through this many components in a row is a long chain. */
const LONG_CHAIN = 4;
const round1 = (x: number): number => Math.round(x * 10) / 10;

type Capacity = { instances: number; concurrency: number; queueLimit: number; service: { meanUs: number } };
export const hasCapacity = (n: Node): n is Node & Capacity => "instances" in n && "service" in n;

/** Mean service time with every slot busy: in a database with contention, queries that run together slow each other down. */
export function fullMeanUs(n: Node & Capacity, instances = n.instances): number {
  if (n.kind !== "database") return n.service.meanUs;
  const busy = instances * n.concurrency;
  return n.service.meanUs * (1 + n.contention * (busy - 1) + n.coherency * busy * (busy - 1));
}
/** Requests per second the node can serve with the given number of instances. Infinite for nodes with no limit. */
function capacityRps(n: Node, instances?: number): number {
  if (!hasCapacity(n)) return Infinity;
  // An instance that pauses works only the rest of the time.
  const working = (n.kind === "service" || n.kind === "worker") && n.pause ? 1 - n.pause.forUs / n.pause.everyUs : 1;
  const one = (((instances ?? n.instances) * n.concurrency * SEC) / fullMeanUs(n, instances)) * working;
  if (n.kind !== "database" || n.readReplicas === 0) return one;
  // Writes stay on the primary and reads go to the replicas: the side that fills first sets the limit.
  const writes = n.readRatio < 1 ? one / (1 - n.readRatio) : Infinity;
  const reads = n.readRatio > 0 ? (one * n.readReplicas) / n.readRatio : Infinity;
  return Math.min(writes, reads);
}
const meanUs = (n: Node): number => ("service" in n ? n.service.meanUs : 0);

interface Graph {
  ids: string[];
  /** Outgoing connections by node id, sorted by id. */
  out: Map<string, Edge[]>;
  inn: Map<string, Edge[]>;
  /** Node ids in an order where every caller comes before what it calls. Nodes on a cycle are left out. */
  order: string[];
}

function graphOf(model: Model): Graph {
  const ids = Object.keys(model.nodes).sort();
  const out = new Map<string, Edge[]>(), inn = new Map<string, Edge[]>();
  for (const id of ids) { out.set(id, []); inn.set(id, []); }
  for (const id of Object.keys(model.edges).sort()) {
    const e = model.edges[id]!;
    if (!out.has(e.from) || !inn.has(e.to)) continue;
    out.get(e.from)!.push(e);
    inn.get(e.to)!.push(e);
  }
  const waiting = new Map(ids.map((id) => [id, inn.get(id)!.length]));
  const ready = ids.filter((id) => waiting.get(id) === 0);
  const order: string[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    order.push(id);
    for (const e of out.get(id)!) {
      const left = waiting.get(e.to)! - 1;
      waiting.set(e.to, left);
      if (left === 0) ready.push(e.to);
    }
  }
  return { ids, out, inn, order };
}

/** A connection where the caller waits: it carries a call policy. Deliveries from a queue and async hand-offs do not. */
export const waits = (model: Model, e: Edge): boolean => e.mode === "sync" && model.nodes[e.from]!.kind !== "queue";

export function policyOf(model: Model, e: Edge): CallPolicy | null {
  if (!waits(model, e)) return null;
  const from = model.nodes[e.from]!;
  return e.policy ?? (from.kind === "source" ? from.policy : null);
}

/** How many attempts one call can become on this connection, in the worst case. A budget caps the extra share. */
function attempts(p: CallPolicy | null): number {
  if (!p || p.maxRetries === 0) return 1;
  return 1 + (p.budgetRatio > 0 ? Math.min(p.maxRetries, p.budgetRatio) : p.maxRetries);
}

/**
 * Requests per second reaching every node, following the connections from the sources.
 * `rate` gives each source's rate. With `amplify`, every waiting connection multiplies by its worst-case attempts.
 * With `coldCaches`, a cache passes everything on, as it does when it is empty.
 */
function flows(model: Model, g: Graph, rate: (source: Node & { kind: "source" }) => number, opts: { amplify?: boolean; coldCaches?: boolean; waitingOnly?: boolean } = {}): Map<string, number> {
  const at = new Map<string, number>(g.ids.map((id) => [id, 0]));
  for (const id of g.order) {
    const n = model.nodes[id]!;
    if (n.kind === "source") at.set(id, rate(n));
    let through = at.get(id)!;
    if (n.kind === "gateway" && n.rateLimitRps !== undefined) through = Math.min(through, n.rateLimitRps);
    if (n.kind === "cache" && !opts.coldCaches) through *= 1 - n.steadyHitRatio;
    if (n.kind === "cdn") through *= 1 - n.hitRatio;
    // A poison message is handed out every time the queue allows: that is work for the consumers too.
    if (n.kind === "queue") through *= 1 + n.poisonRatio * (n.maxDeliveries - 1);
    const edges = g.out.get(id)!;
    // A balancer sends each call to one target, by weight. A queue's consumers share by what they can take.
    const one = n.kind === "loadBalancer" || n.kind === "queue";
    const share = (e: Edge): number => {
      if (!one) return e.probability;
      const size = (x: Edge) => (n.kind === "queue" ? Math.min(capacityRps(model.nodes[x.to]!), 1e12) : x.weight);
      const total = edges.reduce((s, x) => s + size(x), 0);
      return total > 0 ? size(e) / total : 0;
    };
    for (const e of edges) {
      if (opts.waitingOnly && !waits(model, e)) continue;
      const factor = opts.amplify ? attempts(policyOf(model, e)) : 1;
      at.set(e.to, at.get(e.to)! + through * share(e) * factor);
    }
  }
  return at;
}

const peakOf = (s: { phases: { rps: number }[] }): number => s.phases.reduce((m, p) => Math.max(m, p.rps), 0);
/** The rate the system has to sustain: the one of the last phase. */
const baseOf = (s: { phases: { fromUs: number; rps: number }[] }): number => [...s.phases].sort((a, b) => a.fromUs - b.fromUs).at(-1)?.rps ?? 0;

/**
 * What the shape of the design says, whatever the load: where every request depends on one component,
 * and where a request waits through a long row of them. Almost every small design has some of these,
 * so they are kept apart from the warnings about load: they are things to know, not things that are wrong.
 */
export function structure(model: Model): Finding[] {
  const g = graphOf(model);
  const out: Finding[] = [];
  // The share of all requests that wait for each node, and how many components a request has waited through to get there.
  const waited = flows(model, g, baseOf, { waitingOnly: true });
  const total = g.ids.reduce((s, id) => { const n = model.nodes[id]!; return n.kind === "source" ? s + baseOf(n) : s; }, 0);
  const depth = new Map<string, number>();
  for (const id of g.order) {
    const d = depth.get(id) ?? 0;
    for (const e of g.out.get(id)!) if (waits(model, e)) depth.set(e.to, Math.max(depth.get(e.to) ?? 0, d + 1));
  }
  for (const id of g.ids) {
    const n = model.nodes[id]!;
    // In this model a fault takes the whole component, whatever its instances: redundancy is a second component behind a balancer.
    if (n.kind !== "source" && total > 0 && waited.get(id)! >= 0.999 * total) out.push({ code: "singlePointOfFailure", severity: "note", node: id, values: {} });
    const hops = depth.get(id) ?? 0;
    if (hops >= LONG_CHAIN && !g.out.get(id)!.some((e) => waits(model, e))) out.push({ code: "longSyncChain", severity: "note", node: id, values: { hops } });
  }
  return out;
}

export function findings(model: Model): Finding[] {
  const g = graphOf(model);
  const out: Finding[] = [];
  const peak = flows(model, g, peakOf);
  const base = flows(model, g, baseOf);
  const worst = flows(model, g, baseOf, { amplify: true });
  const cold = flows(model, g, peakOf, { coldCaches: true });

  // How long a call to this node normally takes: its own work plus the calls it waits for.
  const typical = new Map<string, number>();
  for (const id of [...g.order].reverse()) {
    const n = model.nodes[id]!;
    const edges = g.out.get(id)!.filter((e) => waits(model, e));
    let below = 0;
    if (n.kind === "loadBalancer") {
      const total = edges.reduce((s, e) => s + e.weight, 0);
      for (const e of edges) below += (total > 0 ? e.weight / total : 0) * (typical.get(e.to) ?? 0);
    } else {
      for (const e of edges) below += e.probability * (typical.get(e.to) ?? 0);
      if (n.kind === "cache") below *= 1 - n.steadyHitRatio;
      if (n.kind === "cdn") below *= 1 - n.hitRatio;
    }
    typical.set(id, meanUs(n) + below);
  }
  // The longest the node can stay busy with one call: its own work plus every timeout and retry below it.
  const longest = (id: string): number => {
    const n = model.nodes[id]!;
    const each = g.out.get(id)!.map((e) => policyOf(model, e)).filter((p): p is CallPolicy => p !== null).map((p) => (1 + p.maxRetries) * p.timeoutUs + p.maxRetries * p.backoffBaseUs);
    // A balancer makes one of its calls; every other node makes all of them, one after another.
    const below = n.kind === "loadBalancer" ? Math.max(0, ...each) : each.reduce((s, x) => s + x, 0);
    return meanUs(n) + below;
  };

  const zones = Object.values(model.groups).filter((z) => z.kind === "zone").length;
  // The zones databases live in. A database in a second zone is a way to survive losing the first.
  const dbZones = new Set(Object.values(model.nodes).flatMap((n) => (n.kind === "database" && n.group !== undefined && model.groups[n.group]?.kind === "zone" ? [n.group] : [])));
  for (const id of g.ids) {
    const n = model.nodes[id]!;
    const cap = capacityRps(n, n.kind === "service" && n.autoscale ? Math.max(n.instances, n.autoscale.max) : undefined);
    const atPeak = peak.get(id)!, atBase = base.get(id)!;

    // Behind a queue a peak is not a problem by itself: the queue holds it. Only the sustained rate matters there.
    const inbound = g.inn.get(id)!;
    const buffered = inbound.length > 0 && inbound.every((e) => model.nodes[e.from]!.kind === "queue");
    if (Number.isFinite(cap) && atPeak > 0 && !buffered) {
      if (atPeak > cap) out.push({ code: "overloadAtPeak", severity: "risk", node: id, values: { peakRps: round1(atPeak), capacityRps: round1(cap) } });
      else if (atPeak > 0.8 * cap) out.push({ code: "littleHeadroom", severity: "note", node: id, values: { peakRps: round1(atPeak), capacityRps: round1(cap) } });
      // If the load at a normal moment, with every retry, still fits, a retry storm cannot keep itself going.
      const withRetries = worst.get(id)!;
      if (atBase <= cap && withRetries > cap && withRetries >= 2 * atBase) {
        out.push({ code: "retriesExceedCapacity", severity: "risk", node: id, values: { normalRps: round1(atBase), withRetriesRps: round1(withRetries), capacityRps: round1(cap) } });
      }
    }

    if (n.kind === "service" && n.autoscale) {
      const now = capacityRps(n);
      if (atPeak > now && atPeak <= cap && n.autoscale.provisionUs > 0) {
        out.push({ code: "surgeBeforeScaleUp", severity: atPeak > 2 * now ? "risk" : "note", node: id, values: { startRps: round1(now), peakRps: round1(atPeak), provisionUs: n.autoscale.provisionUs } });
      }
    }

    if (n.kind === "cache") {
      for (const e of g.out.get(id)!) {
        const behind = capacityRps(model.nodes[e.to]!);
        const warm = peak.get(e.to)!, empty = cold.get(e.to)!;
        if (Number.isFinite(behind) && warm <= behind && empty > behind) {
          out.push({ code: "coldCacheOverload", severity: "note", node: e.to, values: { coldRps: round1(empty), warmRps: round1(warm), capacityRps: round1(behind), warmupUs: n.warmupUs } });
        }
      }
    }

    if (n.kind === "queue") {
      const takes = g.out.get(id)!.reduce((s, e) => s + capacityRps(model.nodes[e.to]!), 0);
      // Every delivery of a poison message is work the consumers have to take, like a new message.
      const toDeliver = atBase * (1 + n.poisonRatio * (n.maxDeliveries - 1));
      if (Number.isFinite(takes) && toDeliver > takes) out.push({ code: "backlogGrows", severity: "risk", node: id, values: { arrivesRps: round1(toDeliver), consumedRps: round1(takes) } });
    }

    if (n.kind === "loadBalancer" && n.algorithm === "random") {
      const small = g.out.get(id)!.map((e) => model.nodes[e.to]!).filter((t) => hasCapacity(t) && t.instances * t.concurrency <= 2);
      if (small.length >= 2) out.push({ code: "randomRoutingToSmallServers", severity: "risk", node: id, values: { targets: small.length } });
    }

    if (hasCapacity(n) && n.queueLimit > 0) {
      // A connection limit below the waiting line is what really bounds the wait.
      const line = n.kind === "database" && n.connectionLimit !== undefined && n.readReplicas === 0 ? Math.min(n.queueLimit, Math.max(0, n.connectionLimit - n.instances * n.concurrency)) : n.queueLimit;
      const drainUs = (line * fullMeanUs(n)) / (n.instances * n.concurrency);
      const patience = g.inn.get(id)!.map((e) => policyOf(model, e)?.timeoutUs).filter((x): x is number => x !== undefined);
      const shortest = patience.length ? Math.min(...patience) : Infinity;
      if (drainUs > shortest) out.push({ code: "queueOutlastsTimeout", severity: "note", node: id, values: { queueWaitUs: Math.round(drainUs), timeoutUs: shortest, queueLimit: n.queueLimit } });
    }

    if (n.kind === "database" && n.coherency > 0) {
      // Universal Scalability Law: throughput is highest at sqrt((1 - contention) / coherency) requests in progress.
      const best = Math.max(1, Math.floor(Math.sqrt((1 - n.contention) / n.coherency)));
      const now = n.instances * n.concurrency;
      const at = (k: number) => (k * SEC) / (n.service.meanUs * (1 + n.contention * (k - 1) + n.coherency * k * (k - 1)));
      if (now > best && at(now) < 0.9 * at(best)) out.push({ code: "connectionsPastPeak", severity: "note", node: id, values: { connections: now, bestConnections: best, capacityRps: round1(at(now)), bestRps: round1(at(best)) } });
    }

    // Copies of a database are not placed in zones: the zone it lives in takes all of them with it. Said only when
    // every database lives in that zone; with one in another zone, the design has somewhere to go.
    if (n.kind === "database" && zones >= 2 && n.group !== undefined && dbZones.size === 1 && dbZones.has(n.group)) {
      out.push({ code: "singleZoneDatabase", severity: "note", node: id, values: { zones } });
    }

    if (n.kind === "queue" && n.maxDeliveries === 1) {
      // A consumer whose call to an outside service fails loses the message, which no one hands out again.
      const failing = g.out.get(id)!.flatMap((c) => [model.nodes[c.to]!, ...g.out.get(c.to)!.filter((x) => waits(model, x)).map((x) => model.nodes[x.to]!)])
        .flatMap((t) => (t.kind === "external" && t.errorRate > 0 ? [t.errorRate] : []));
      if (failing.length) out.push({ code: "singleDeliveryLoses", severity: "risk", node: id, values: { errorPct: round1(Math.max(...failing) * 100) } });
    }

    // A balancer that never checks its targets keeps sending a lost zone its share of the calls.
    if (n.kind === "loadBalancer" && n.healthCheckUs === undefined) {
      const groups = new Set(g.out.get(id)!.map((e) => model.nodes[e.to]!.group).filter((x): x is string => x !== undefined && model.groups[x]?.kind !== "domain"));
      if (groups.size >= 2) out.push({ code: "balancerWithoutHealthChecks", severity: "note", node: id, values: { groups: groups.size } });
    }

    if ((n.kind === "service" || n.kind === "worker") && n.pause) {
      const patience = g.inn.get(id)!.filter((e) => waits(model, e)).map((e) => policyOf(model, e)?.timeoutUs).filter((x): x is number => x !== undefined);
      const shortest = patience.length ? Math.min(...patience) : Infinity;
      if (n.pause.forUs > shortest) out.push({ code: "pauseOutlastsTimeout", severity: "note", node: id, values: { pauseUs: n.pause.forUs, timeoutUs: shortest, everyUs: n.pause.everyUs } });
    }
  }

  // The most times a component's work can be asked for again by the calls on the way to it: a retry or a queue's
  // redelivery anywhere before it repeats everything after it. Each path counts its own repeats; the largest wins.
  const before = new Map<string, number>();
  const repeatedBefore = (id: string, seen = new Set<string>()): number => {
    if (before.has(id)) return before.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    let most = 0;
    for (const x of g.inn.get(id) ?? []) {
      const caller = model.nodes[x.from]!;
      const own = caller.kind === "queue" ? caller.maxDeliveries - 1 : policyOf(model, x)?.maxRetries ?? 0;
      most = Math.max(most, own + repeatedBefore(x.from, seen));
    }
    seen.delete(id);
    before.set(id, most);
    return most;
  };

  for (const id of Object.keys(model.edges).sort()) {
    const e = model.edges[id]!;
    if (!(e.from in model.nodes) || !(e.to in model.nodes)) continue;
    const to = model.nodes[e.to]!;
    // Whatever the timeout, a slow outside service keeps the caller's slots busy unless something caps or cuts the calls.
    if (to.kind === "external" && waits(model, e) && !e.policy?.breaker && e.policy?.maxConcurrent === undefined) {
      out.push({ code: "externalWithoutGuard", severity: "note", edge: id, values: { serviceUs: to.service.meanUs } });
    }
    const p = policyOf(model, e);
    // A repeat of a call whose first try got through does the side effect again, unless the call carries a key. A queue
    // repeats too: it hands a message out again after its consumer failed on it. So does a retry further up: a client
    // that tries a request again makes every call after it again.
    const from = model.nodes[e.from]!;
    const repeats = (from.kind === "queue" ? from.maxDeliveries - 1 : p?.maxRetries ?? 0) + repeatedBefore(e.from);
    if (repeats > 0 && "sideEffect" in to && to.sideEffect && !e.idempotencyKey) out.push({ code: "retryWithoutKey", severity: "risk", edge: id, values: { maxRetries: repeats } });
    if (!p) continue;
    if (p.maxRetries > 0 && p.backoffBaseUs === 0) out.push({ code: "retryWithoutBackoff", severity: "risk", edge: id, values: { maxRetries: p.maxRetries } });
    else {
      if (p.maxRetries > 0 && p.budgetRatio === 0 && !p.breaker) out.push({ code: "retryWithoutBudget", severity: "note", edge: id, values: { maxRetries: p.maxRetries } });
      // Callers that failed together retry together: the same wait sends their retries back at the same moment.
      if (p.maxRetries > 0 && !p.jitter) out.push({ code: "retryWithoutJitter", severity: "note", edge: id, values: { backoffUs: p.backoffBaseUs } });
    }

    const normal = typical.get(e.to) ?? 0;
    if (normal > 0 && p.timeoutUs < normal) out.push({ code: "timeoutShorterThanWork", severity: "risk", edge: id, values: { timeoutUs: p.timeoutUs, typicalUs: Math.round(normal) } });
    else {
      const busy = longest(e.to);
      if (g.out.get(e.to)!.some((x) => policyOf(model, x)) && busy > p.timeoutUs) out.push({ code: "callerGivesUpFirst", severity: "note", edge: id, values: { timeoutUs: p.timeoutUs, calleeBusyUs: Math.round(busy) } });
    }
    if (to.kind === "worker") out.push({ code: "syncCallToWorker", severity: "note", edge: id, values: { workUs: to.service.meanUs } });
  }

  const rank = (f: Finding): string => `${f.severity === "risk" ? 0 : 1}|${f.node ?? f.edge ?? ""}|${f.code}`;
  return out.sort((a, b) => (rank(a) < rank(b) ? -1 : rank(a) > rank(b) ? 1 : 0));
}

/**
 * The findings about one component and the connections to and from it: what the review says where a run gave way
 * (10, idea 2). A consumer's also include the queues that feed it. The shape of the design (`structure`) is left
 * out: it says the same of most components.
 */
export function findingsAt(model: Model, node: string): Finding[] {
  // A consumer takes its work from the queues that feed it: what is said about them is about its work too.
  const feeding = new Set(Object.values(model.edges).filter((e) => e.to === node && model.nodes[e.from]?.kind === "queue").map((e) => e.from));
  return findings(model).filter((f) => {
    if (f.node !== undefined) return f.node === node || feeding.has(f.node);
    const e = f.edge !== undefined ? model.edges[f.edge] : undefined;
    return e !== undefined && (e.from === node || e.to === node);
  });
}
