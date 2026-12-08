import { describe, expect, it } from "vitest";
import { compile, CompileError, simulate, type RunResult } from "./index.ts";
import { MS, SEC, mustLoad } from "./testkit.ts";

type Doc = { nodes: Record<string, Record<string, unknown>>; edges: Record<string, Record<string, unknown>> };

/** Builds a model from short node and edge lists. Edge ids follow list order. */
function build(nodes: Record<string, Record<string, unknown>>, edges: [string, string, Record<string, unknown>?][], groups: string[] = []) {
  const doc: Doc = { nodes: {}, edges: {} };
  for (const [id, n] of Object.entries(nodes)) doc.nodes[id] = { id, name: id, ...n };
  edges.forEach(([from, to, extra], i) => {
    const id = `e${String(i).padStart(2, "0")}`;
    doc.edges[id] = { id, from, to, mode: "sync", ...extra };
  });
  return mustLoad({ schemaVersion: 1, id: "t", name: "t", ...doc, groups: Object.fromEntries(groups.map((g) => [g, { id: g, name: g, kind: "zone" }])) });
}

const client = (rps: number, timeoutMs = 2000, phases?: { fromUs: number; rps: number }[]) => ({ kind: "source", phases: phases ?? [{ fromUs: 0, rps }], policy: { timeoutUs: timeoutMs * MS } });
const svc = (concurrency: number, meanMs: number, extra: Record<string, unknown> = {}) => ({ kind: "service", instances: 1, concurrency, queueLimit: 1000, service: { dist: "const", meanUs: meanMs * MS }, ...extra });
const db = (concurrency: number, meanMs: number, queueLimit = 1000) => ({ kind: "database", instances: 1, concurrency, queueLimit, service: { dist: "const", meanUs: meanMs * MS } });
const call = (timeoutMs = 1000, extra: Record<string, unknown> = {}) => ({ policy: { timeoutUs: timeoutMs * MS, ...extra } });
const node = (r: RunResult, id: string) => r.nodes.find((n) => n.id === id)!;
const okIn = (r: RunResult, from: number, to: number) => r.windows.slice(from, to).reduce((s, w) => s + w.ok, 0);
const arrIn = (r: RunResult, from: number, to: number) => r.windows.slice(from, to).reduce((s, w) => s + w.arrivals, 0);

describe("load balancer", () => {
  const model = (algorithm: string, slowMs = 5) => build(
    { client: client(200), lb: { kind: "loadBalancer", algorithm }, a: svc(50, 5), b: svc(50, slowMs) },
    [["client", "lb"], ["lb", "a", call()], ["lb", "b", call()]],
  );

  it("round robin splits calls evenly", () => {
    const r = simulate(model("roundRobin"), { seed: 1, endUs: 30 * SEC });
    expect(r.failed).toBe(0);
    expect(Math.abs(node(r, "a").received - node(r, "b").received)).toBeLessThanOrEqual(1);
  });

  it("random splits by weight", () => {
    const m = build(
      { client: client(200), lb: { kind: "loadBalancer", algorithm: "random" }, a: svc(50, 5), b: svc(50, 5) },
      [["client", "lb"], ["lb", "a", { ...call(), weight: 3 }], ["lb", "b", { ...call(), weight: 1 }]],
    );
    const r = simulate(m, { seed: 1, endUs: 60 * SEC });
    expect(node(r, "a").received / r.requests).toBeCloseTo(0.75, 1);
  });

  it("least connections sends less to the slower backend", () => {
    const r = simulate(model("leastConnections", 50), { seed: 1, endUs: 30 * SEC });
    expect(node(r, "b").received).toBeLessThan(node(r, "a").received);
  });
});

describe("cache and CDN", () => {
  const cached = (warmupUs: number) => build(
    { client: client(200), api: svc(200, 1), cache: { kind: "cache", instances: 1, concurrency: 500, queueLimit: 100, service: { dist: "const", meanUs: 1 * MS }, steadyHitRatio: 0.8, warmupUs }, db: db(50, 10) },
    [["client", "api"], ["api", "cache", call()], ["cache", "db", call()]],
  );

  it("answers the hit ratio without going downstream", () => {
    const r = simulate(cached(0), { seed: 1, endUs: 60 * SEC });
    expect(node(r, "db").received / r.requests).toBeCloseTo(0.2, 1);
    expect(node(r, "cache").cacheHits / r.requests).toBeCloseTo(0.8, 1);
  });

  it("starts cold and warms up", () => {
    const r = simulate(cached(20 * SEC), { seed: 1, endUs: 60 * SEC, sampleUs: SEC });
    const dbIdx = r.nodes.findIndex((n) => n.id === "db");
    const early = r.samples.slice(0, 5).reduce((s, row) => s + row[dbIdx]!.received, 0);
    const late = r.samples.slice(40, 45).reduce((s, row) => s + row[dbIdx]!.received, 0);
    expect(early).toBeGreaterThan(late * 3);
  });

  it("comes back empty after going down, and the database feels it", () => {
    const r = simulate(cached(20 * SEC), { seed: 1, endUs: 90 * SEC, sampleUs: SEC, faults: [{ node: "cache", kind: "down", atUs: 40 * SEC, untilUs: 45 * SEC }] });
    const dbIdx = r.nodes.findIndex((n) => n.id === "db");
    const before = r.samples.slice(34, 39).reduce((s, row) => s + row[dbIdx]!.received, 0);
    const after = r.samples.slice(45, 50).reduce((s, row) => s + row[dbIdx]!.received, 0);
    expect(after).toBeGreaterThan(before * 3);
    expect(okIn(r, 41, 44)).toBe(0);
  });

  it("CDN serves hits at the edge", () => {
    const m = build(
      { client: client(300), cdn: { kind: "cdn", hitRatio: 0.9, service: { dist: "const", meanUs: 1 * MS } }, origin: svc(100, 20) },
      [["client", "cdn"], ["cdn", "origin", call()]],
    );
    const r = simulate(m, { seed: 1, endUs: 60 * SEC });
    expect(node(r, "origin").received / r.requests).toBeCloseTo(0.1, 1);
    expect(r.latency.p50Us).toBe(1 * MS);
  });
});

describe("queues and async calls", () => {
  const model = (capacityMessages: number) => build(
    { client: client(0, 2000, [{ fromUs: 0, rps: 50 }, { fromUs: 10 * SEC, rps: 400 }, { fromUs: 20 * SEC, rps: 50 }]), api: svc(500, 2), q: { kind: "queue", capacityMessages }, worker: { kind: "worker", instances: 1, concurrency: 10, queueLimit: 0, service: { dist: "const", meanUs: 100 * MS } } },
    [["client", "api"], ["api", "q", { mode: "async" }], ["q", "worker"]],
  );

  it("absorbs a spike: clients stay fast while the backlog grows and then drains", () => {
    const r = simulate(model(100_000), { seed: 1, endUs: 100 * SEC, sampleUs: SEC });
    const qi = r.nodes.findIndex((n) => n.id === "q");
    expect(r.failed).toBe(0);
    expect(r.latency.p99Us).toBe(2 * MS); // the client never waits for the worker
    expect(r.samples[19]![qi]!.queued).toBeGreaterThan(2000);
    expect(r.samples[99]![qi]!.queued).toBeLessThan(20);
    expect(node(r, "q").rejected).toBe(0);
  });

  it("drops messages when the queue is full", () => {
    const r = simulate(model(500), { seed: 1, endUs: 80 * SEC });
    expect(r.failed).toBe(0); // the request itself already succeeded
    expect(node(r, "q").rejected).toBeGreaterThan(1000);
    expect(node(r, "worker").received + node(r, "q").rejected).toBeLessThanOrEqual(r.requests);
  });

  it("a synchronous call to a queue is acknowledged on enqueue", () => {
    const m = build(
      { client: client(50), q: { kind: "queue", capacityMessages: 1000 }, worker: { kind: "worker", instances: 1, concurrency: 10, queueLimit: 0, service: { dist: "const", meanUs: 100 * MS } } },
      [["client", "q"], ["q", "worker"]],
    );
    const r = simulate(m, { seed: 1, endUs: 30 * SEC });
    expect(r.failed).toBe(0);
    expect(r.latency.p99Us).toBe(0);
    expect(node(r, "worker").completed).toBeGreaterThan(r.requests * 0.95);
  });
});

describe("faults", () => {
  const model = (policy: Record<string, unknown> = {}) => build({ client: client(100), api: svc(200, 2), db: db(50, 10) }, [["client", "api"], ["api", "db", call(500, policy)]]);

  it("a node that is down fails calls, and service returns when it is back", () => {
    const r = simulate(model(), { seed: 1, endUs: 60 * SEC, faults: [{ node: "db", kind: "down", atUs: 20 * SEC, untilUs: 30 * SEC }] });
    expect(okIn(r, 21, 29)).toBe(0);
    expect(okIn(r, 0, 19) / arrIn(r, 0, 19)).toBeGreaterThan(0.99);
    expect(okIn(r, 32, 60) / arrIn(r, 32, 60)).toBeGreaterThan(0.99);
  });

  it("work in flight is lost when a node goes down", () => {
    const m = build({ client: client(20, 5000), slowdb: db(100, 2000) }, [["client", "slowdb"]]);
    const r = simulate(m, { seed: 1, endUs: 20 * SEC, faults: [{ node: "slowdb", kind: "down", atUs: 5 * SEC, untilUs: 6 * SEC }] });
    // Requests that started between 3 s and 5 s were in service at the crash: none of them succeed.
    expect(okIn(r, 5, 7)).toBe(0);
    expect(r.failed).toBeGreaterThan(30);
  });

  it("a slow node raises latency for the duration", () => {
    const base = simulate(model(), { seed: 1, endUs: 30 * SEC });
    const slowed = simulate(model(), { seed: 1, endUs: 30 * SEC, faults: [{ node: "db", kind: "slow", atUs: 0, untilUs: 30 * SEC, factor: 3 }] });
    expect(base.latency.p50Us).toBe(12 * MS);
    expect(slowed.latency.p50Us).toBe(32 * MS);
  });

  it("rejects a fault on an unknown node", () => {
    expect(() => simulate(model(), { seed: 1, endUs: SEC, faults: [{ node: "ghost", kind: "down", atUs: 0, untilUs: 1 }] })).toThrow();
  });
});

describe("circuit breaker", () => {
  const model = (breaker: boolean) => build(
    { client: client(100), api: svc(200, 2), db: db(50, 10) },
    [["client", "api"], ["api", "db", call(500, { maxRetries: 2, ...(breaker ? { breaker: { failureThreshold: 5, openUs: 2 * SEC } } : {}) })]],
  );
  const fault = [{ node: "db", kind: "down" as const, atUs: 10 * SEC, untilUs: 30 * SEC }];

  it("stops calling a failing dependency and closes again when it recovers", () => {
    const plain = simulate(model(false), { seed: 1, endUs: 60 * SEC, faults: fault });
    const guarded = simulate(model(true), { seed: 1, endUs: 60 * SEC, faults: fault });
    expect(node(guarded, "db").rejected).toBeLessThan(node(plain, "db").rejected / 20);
    expect(node(guarded, "api").shortCircuited).toBeGreaterThan(1000);
    expect(okIn(guarded, 34, 60) / arrIn(guarded, 34, 60)).toBeGreaterThan(0.99);
  });
});

describe("bulkhead", () => {
  const model = (limit: number | undefined, payMs = 100, timeoutMs = 1000, apiQueue = 1000) => build(
    { client: client(100), api: svc(20, 2, { queueLimit: apiQueue }), pay: svc(500, payMs) },
    [["client", "api"], ["api", "pay", call(timeoutMs, limit === undefined ? {} : { maxConcurrent: limit })]],
  );

  it("never has more calls in flight than its limit", () => {
    // 5 slots of 100 ms each carry at most 50 calls a second. Arrivals are random, so a slot is
    // sometimes idle; about half the calls are not sent.
    const r = simulate(model(5), { seed: 1, endUs: 30 * SEC });
    expect(node(r, "pay").received).toBeLessThanOrEqual(50 * 30 + 5);
    expect(node(r, "pay").received).toBeGreaterThan(40 * 30);
    expect(node(r, "api").bulkheadRejected).toBeGreaterThan(35 * 30);
    expect(node(r, "api").bulkheadRejected + node(r, "pay").received).toBe(node(r, "api").received);
  });

  it("frees the slot when the caller times out, even if the callee is still working", () => {
    // The callee takes 500 ms, the caller waits 100 ms: a slot is free again after 100 ms.
    const r = simulate(model(5, 500, 100), { seed: 1, endUs: 30 * SEC });
    expect(node(r, "pay").received).toBeGreaterThan(40 * 30);
    // Every call times out, except the few still waiting when the run ends.
    expect(node(r, "api").callTimeouts).toBeGreaterThanOrEqual(node(r, "pay").received - 5);
  });

  it("keeps the caller free when its dependency is slow", () => {
    const fault = [{ node: "pay", kind: "slow" as const, atUs: 10 * SEC, untilUs: 20 * SEC, factor: 50 }];
    const run = (limit?: number) => simulate(model(limit, 10, 1000, 20), { seed: 1, endUs: 40 * SEC, faults: fault });
    const plain = run();
    const guarded = run(10);
    // Without the limit every slot of the caller waits on the slow dependency and its queue overflows.
    expect(node(plain, "api").rejected).toBeGreaterThan(100);
    expect(node(guarded, "api").rejected).toBe(0);
    expect(node(guarded, "api").bulkheadRejected).toBeGreaterThan(100);
    // Outside the fault the limit is never reached.
    expect(okIn(guarded, 0, 10)).toBe(arrIn(guarded, 0, 10));
    expect(okIn(guarded, 22, 40) / arrIn(guarded, 22, 40)).toBeGreaterThan(0.99);
  });

  it("changes nothing when there is no limit", () => {
    const a = simulate(model(undefined), { seed: 1, endUs: 20 * SEC });
    const b = simulate(model(100_000), { seed: 1, endUs: 20 * SEC });
    expect(b.ok).toBe(a.ok);
    expect(b.latency).toEqual(a.latency);
    expect(node(b, "api").bulkheadRejected).toBe(0);
  });
});

describe("database contention", () => {
  const model = (rps: number, contention?: number) => build(
    { client: client(rps), api: svc(2000, 1), db: { ...db(10, 10), ...(contention === undefined ? {} : { contention }) } },
    [["client", "api"], ["api", "db", call(1000)]],
  );

  it("costs nothing when one query runs at a time", () => {
    const plain = simulate(model(5), { seed: 1, endUs: 30 * SEC });
    const shared = simulate(model(5, 0.5), { seed: 1, endUs: 30 * SEC });
    expect(shared.latency.p50Us).toBe(plain.latency.p50Us);
  });

  it("makes every query slower the more of them run together", () => {
    // 10 connections of 10 ms carry 1000 queries a second. With 10 % contention a full database
    // takes 19 ms per query, so it carries about 526.
    const plain = simulate(model(800), { seed: 1, endUs: 30 * SEC });
    const shared = simulate(model(800, 0.1), { seed: 1, endUs: 30 * SEC });
    expect(plain.failed).toBe(0);
    expect(shared.latency.p50Us).toBeGreaterThan(plain.latency.p50Us);
    expect(shared.ok / shared.requests).toBeLessThan(0.75);
    expect(node(shared, "db").completed / 30).toBeLessThan(560);
    expect(node(shared, "db").completed / 30).toBeGreaterThan(480);
  });

  it("with coherency, throughput has a peak: past it, more connections serve less", () => {
    // Universal Scalability Law with 10 ms, contention 0.05 and coherency 0.002: the peak is near
    // sqrt((1 - 0.05) / 0.002) = 22 connections.
    const served = (connections: number) => {
      const m = build(
        { client: client(5000, 5000), db: { ...db(connections, 10, 100), contention: 0.05, coherency: 0.002 } },
        [["client", "db"]],
      );
      return node(simulate(m, { seed: 1, endUs: 20 * SEC }), "db").completed / 20;
    };
    const usl = (n: number) => (100 * n) / (1 + 0.05 * (n - 1) + 0.002 * n * (n - 1));
    for (const n of [1, 8, 22, 64]) expect(served(n) / usl(n)).toBeGreaterThan(0.97);
    for (const n of [1, 8, 22, 64]) expect(served(n) / usl(n)).toBeLessThan(1.03);
    expect(served(22)).toBeGreaterThan(served(8));
    expect(served(22)).toBeGreaterThan(served(64) * 1.3);
  });

  it("is the same run as before when it is zero", () => {
    expect(simulate(model(800, 0), { seed: 1, endUs: 10 * SEC }).fingerprint).toBe(simulate(model(800), { seed: 1, endUs: 10 * SEC }).fingerprint);
  });
});

describe("read replicas", () => {
  const model = (rps: number, extra: Record<string, unknown> = {}) => build(
    { client: client(rps), api: svc(5000, 1), db: { ...db(10, 10, 50), ...extra } },
    [["client", "api"], ["api", "db", call(1000)]],
  );
  const run = (rps: number, extra?: Record<string, unknown>) => simulate(model(rps, extra), { seed: 1, endUs: 30 * SEC });

  it("take the reads, so the primary only has to carry the writes", () => {
    // One copy carries 1000 a second. 1500 is too much for it alone; with one replica the primary
    // gets 20 % (300) and the replica 80 % (1200), which is still too much for one replica.
    expect(run(1500).ok / run(1500).requests).toBeLessThan(0.75);
    const one = run(1500, { readReplicas: 1 });
    expect(one.ok / one.requests).toBeGreaterThan(0.8);
    expect(one.ok / one.requests).toBeLessThan(0.95);
    const two = run(1500, { readReplicas: 2 });
    expect(two.failed).toBe(0);
  });

  it("do not help with writes", () => {
    // Every request is a write: 1500 on a primary that carries 1000, however many replicas there are.
    const r = run(1500, { readReplicas: 4, readRatio: 0 });
    expect(r.ok / r.requests).toBeLessThan(0.75);
    expect(run(1500, { readReplicas: 4, readRatio: 0 }).ok).toBe(run(1500, { readRatio: 0 }).ok);
  });

  it("split requests by the read ratio", () => {
    // 90 % reads: the primary gets 150 and never queues, two replicas get 1350 of their 2000.
    const r = run(1500, { readReplicas: 2, readRatio: 0.9 });
    expect(r.failed).toBe(0);
    // 50 % reads: the primary gets 750, which fits; with 10 % it gets 1350, which does not.
    expect(run(1500, { readReplicas: 2, readRatio: 0.5 }).failed).toBe(0);
    expect(run(1500, { readReplicas: 2, readRatio: 0.1 }).failed).toBeGreaterThan(1000);
  });

  it("go down with the database", () => {
    const fault = [{ node: "db", kind: "down" as const, atUs: 10 * SEC, untilUs: 15 * SEC }];
    const r = simulate(model(500, { readReplicas: 2 }), { seed: 1, endUs: 30 * SEC, faults: fault });
    expect(okIn(r, 11, 15)).toBe(0);
    expect(okIn(r, 16, 30) / arrIn(r, 16, 30)).toBeGreaterThan(0.99);
    expect(node(r, "db").rejected).toBeLessThan(arrIn(r, 10, 15) + 100);
  });

  it("change nothing when there are none", () => {
    expect(run(800, { readRatio: 0.3 }).fingerprint).toBe(run(800).fingerprint);
  });
});

describe("database connection limit", () => {
  const model = (limit?: number) => build(
    { client: client(1500), api: svc(5000, 1), db: { ...db(10, 10, 500), ...(limit === undefined ? {} : { connectionLimit: limit }) } },
    [["client", "api"], ["api", "db", call(300)]],
  );

  it("rejects at once instead of letting requests wait for longer than their caller does", () => {
    // 10 served and 500 waiting is a 500 ms line for callers that wait 300 ms: most work is done for nobody.
    const plain = simulate(model(), { seed: 1, endUs: 30 * SEC });
    // 30 connections: 10 served and 20 waiting, at most 20 ms in line.
    const limited = simulate(model(30), { seed: 1, endUs: 30 * SEC });
    expect(node(plain, "db").orphaned).toBeGreaterThan(10_000);
    expect(node(limited, "db").orphaned).toBe(0);
    expect(node(limited, "db").rejected).toBeGreaterThan(10_000);
    expect(limited.ok).toBeGreaterThan(plain.ok * 2);
  });

  it("counts the requests on the replicas too", () => {
    const m = build(
      { client: client(1500), api: svc(5000, 1), db: { ...db(10, 10, 500), readReplicas: 2, connectionLimit: 12 } },
      [["client", "api"], ["api", "db", call(300)]],
    );
    const r = simulate(m, { seed: 1, endUs: 30 * SEC, sampleUs: 100 * MS });
    const dbIndex = r.nodes.findIndex((n) => n.id === "db");
    for (const row of r.samples!) expect(row[dbIndex]!.busy + row[dbIndex]!.queued).toBeLessThanOrEqual(12);
    expect(node(r, "db").rejected).toBeGreaterThan(1000);
  });

  it("changes nothing when it is never reached", () => {
    expect(simulate(model(100_000), { seed: 1, endUs: 10 * SEC }).fingerprint).toBe(simulate(model(), { seed: 1, endUs: 10 * SEC }).fingerprint);
  });
});

describe("message redelivery", () => {
  const model = (queue: Record<string, unknown> = {}, rps = 50) => build(
    { client: client(rps), api: svc(500, 1), q: { kind: "queue", capacityMessages: 100_000, ...queue }, worker: { kind: "worker", instances: 1, concurrency: 10, queueLimit: 0, service: { dist: "const", meanUs: 100 * MS } } },
    [["client", "api"], ["api", "q", { mode: "async" }], ["q", "worker", { mode: "async" }]],
  );
  const crash = [{ node: "worker", kind: "down" as const, atUs: 10 * SEC, untilUs: 12 * SEC }];

  it("at most once: the messages a crashed worker was processing are lost", () => {
    const r = simulate(model(), { seed: 1, endUs: 30 * SEC, faults: crash });
    expect(node(r, "q").redelivered).toBe(0);
    expect(node(r, "q").deadLettered).toBe(0);
    // Every message is handed out once; the ones in progress at the crash never finish well, and are counted lost.
    expect(node(r, "worker").received).toBe(node(r, "q").completed);
    expect(node(r, "q").lost).toBeGreaterThan(0);
    expect(node(r, "q").lost).toBeLessThanOrEqual(10);
  });

  it("with more than one delivery, the messages a crashed worker was processing are handed out again", () => {
    const r = simulate(model({ maxDeliveries: 3 }), { seed: 1, endUs: 30 * SEC, faults: crash });
    // The worker has 10 slots at about half use: a handful of messages were in progress.
    const again = node(r, "q").redelivered;
    expect(again).toBeGreaterThan(0);
    expect(again).toBeLessThanOrEqual(10);
    expect(node(r, "q").deadLettered).toBe(0);
    expect(node(r, "q").lost).toBe(0);
    expect(node(r, "worker").received).toBe(node(r, "q").received + again);
  });

  it("a poison message takes a worker for every delivery and ends in the dead letters", () => {
    // Half the capacity is in use (50 of 100 a second). 20 % poison with 5 deliveries makes
    // 50 x (0.8 + 0.2 x 5) = 90 a second of work: still fits.
    const r = simulate(model({ maxDeliveries: 5, poisonRatio: 0.2 }), { seed: 1, endUs: 60 * SEC, sampleUs: SEC });
    const q = node(r, "q");
    expect(q.deadLettered / q.received).toBeGreaterThan(0.17);
    expect(q.deadLettered / q.received).toBeLessThan(0.23);
    expect(q.redelivered / q.deadLettered).toBeGreaterThan(3.9);
    expect(q.redelivered / q.deadLettered).toBeLessThan(4.2);
    // Kept in the dead letters, not lost.
    expect(q.lost).toBe(0);
    // Every sample counts the ones handed out again since the one before.
    const qx = r.nodes.findIndex((n) => n.id === "q");
    expect(r.samples!.reduce((t, row) => t + row[qx]!.redelivered, 0)).toBe(q.redelivered);
    const qi = r.nodes.findIndex((n) => n.id === "q");
    expect(r.samples!.at(-1)![qi]!.queued).toBeLessThan(200);
  });

  it("enough poison with enough deliveries leaves no capacity for the good messages", () => {
    // 50 x (0.6 + 0.4 x 5) = 130 a second of work for a worker that does 100: the backlog keeps growing.
    const r = simulate(model({ maxDeliveries: 5, poisonRatio: 0.4 }), { seed: 1, endUs: 60 * SEC, sampleUs: SEC });
    const qi = r.nodes.findIndex((n) => n.id === "q");
    expect(r.samples!.at(-1)![qi]!.queued).toBeGreaterThan(500);
    expect(r.samples!.at(-1)![qi]!.queued).toBeGreaterThan(r.samples![29]![qi]!.queued * 1.5);
    // With one delivery the same poison costs nothing extra.
    const once = simulate(model({ poisonRatio: 0.4 }), { seed: 1, endUs: 60 * SEC, sampleUs: SEC });
    expect(once.samples!.at(-1)![qi]!.queued).toBeLessThan(50);
    // Thrown away instead: about 40 % of the messages, and no dead letters to look at.
    expect(node(once, "q").deadLettered).toBe(0);
    expect(node(once, "q").lost / node(once, "q").received).toBeGreaterThan(0.37);
    expect(node(once, "q").lost / node(once, "q").received).toBeLessThan(0.43);
  });

  it("a queue that goes down loses the messages waiting for another delivery too", () => {
    const fault = [{ node: "q", kind: "down" as const, atUs: 20 * SEC, untilUs: 21 * SEC }];
    const r = simulate(model({ maxDeliveries: 100, poisonRatio: 1 }, 20), { seed: 1, endUs: 40 * SEC, sampleUs: SEC, faults: fault });
    const qi = r.nodes.findIndex((n) => n.id === "q");
    expect(r.samples![19]![qi]!.queued).toBeGreaterThan(100);
    expect(r.samples![20]![qi]!.queued).toBe(0);
    // The ones in progress fail while it is down: nowhere to go back to, so they are lost too.
    expect(node(r, "q").lost).toBeGreaterThan(0);
    expect(node(r, "q").lost).toBeLessThanOrEqual(10);
  });

  it("changes nothing with one delivery and no poison", () => {
    expect(simulate(model({ maxDeliveries: 1, poisonRatio: 0 }), { seed: 1, endUs: 20 * SEC, faults: crash }).fingerprint).toBe(simulate(model(), { seed: 1, endUs: 20 * SEC, faults: crash }).fingerprint);
  });
});

describe("pauses", () => {
  const pause = (everyMs: number, forMs: number) => ({ pause: { everyUs: everyMs * MS, forUs: forMs * MS } });
  const model = (rps: number, extra: Record<string, unknown> = {}, instances = 1, timeoutMs = 2000) => build(
    { client: client(rps, timeoutMs), api: { ...svc(10, 10), instances, ...extra } },
    [["client", "api"]],
  );
  const run = (rps: number, extra?: Record<string, unknown>, instances?: number, timeoutMs?: number) => simulate(model(rps, extra, instances, timeoutMs), { seed: 1, endUs: 60 * SEC });

  it("leave the median alone and show in the tail", () => {
    // 100 ms of pause every second: about one request in nine is caught by a pause.
    const plain = run(100);
    const paused = run(100, pause(1000, 100));
    expect(plain.latency.p99Us).toBe(10 * MS);
    expect(paused.latency.p50Us).toBe(10 * MS);
    expect(paused.latency.p99Us).toBeGreaterThan(80 * MS);
    expect(paused.latency.p99Us).toBeLessThanOrEqual(110 * MS);
    expect(paused.failed).toBe(0);
  });

  it("take capacity: an instance paused a fifth of the time does a fifth less", () => {
    // One instance does 1000 a second, 800 with the pauses. 900 fits only without them.
    expect(run(900).failed).toBe(0);
    const paused = run(900, pause(500, 100));
    expect(node(paused, "api").completed / 60).toBeGreaterThan(760);
    expect(node(paused, "api").completed / 60).toBeLessThan(815);
    expect(paused.ok / paused.requests).toBeLessThan(0.9);
  });

  it("longer than the caller waits, every pause is a burst of timeouts", () => {
    const r = run(100, pause(5000, 600), 1, 300);
    // Requests caught by the 600 ms pause wait more than 300 ms: about 0.3 s of traffic in every 5 s.
    expect(r.failed / r.requests).toBeGreaterThan(0.04);
    expect(r.failed / r.requests).toBeLessThan(0.14);
    expect(run(100, pause(5000, 200), 1, 300).failed).toBe(0);
  });

  it("instances do not pause together: the same share of requests is caught, spread over time", () => {
    // 2 s of traffic at 100 a second have a pause every 4 s with one instance, and one every 0.5 s with eight.
    const one = run(100, pause(4000, 400), 1, 300);
    const eight = run(100, pause(4000, 400), 8, 300);
    const lossy = (r: RunResult) => r.windows.slice(0, 59).filter((w) => w.arrivals - w.ok >= 3).length;
    expect(lossy(one)).toBeLessThan(25);
    expect(lossy(eight)).toBeGreaterThan(lossy(one) * 1.5);
    // The share of time an instance is paused is the same, so the share of requests lost is about the same.
    expect(eight.failed / one.failed).toBeGreaterThan(0.7);
    expect(eight.failed / one.failed).toBeLessThan(1.3);
  });

  it("rejects a pause that is not shorter than its interval", () => {
    expect(() => model(100, pause(100, 100))).toThrow();
  });

  it("changes nothing when there are none", () => {
    expect(run(500).fingerprint).toBe(simulate(model(500), { seed: 1, endUs: 60 * SEC }).fingerprint);
  });
});

describe("zones", () => {
  // Two zones behind a balancer, each with its own service and database. The client and the balancer are in neither.
  const model = (timeoutMs = 200, queue = false) => build(
    {
      client: client(200), lb: { kind: "loadBalancer", algorithm: "roundRobin" },
      a: svc(50, 5, { group: "za" }), dba: { ...db(50, 5), group: "za" },
      b: svc(50, 5, { group: "zb" }), dbb: { ...db(50, 5), group: "zb" },
      ...(queue ? { q: { kind: "queue", capacityMessages: 100_000 }, w: { kind: "worker", instances: 1, concurrency: 50, queueLimit: 0, service: { dist: "const", meanUs: 5 * MS }, group: "zb" } } : {}),
    },
    [["client", "lb"], ["lb", "a", call(timeoutMs)], ["lb", "b", call(timeoutMs)], ["a", "dba", call(100)], ["b", "dbb", call(100)],
      ...(queue ? [["a", "q", { mode: "async" }], ["q", "w", { mode: "async" }]] as [string, string, Record<string, unknown>][] : [])],
    ["za", "zb"],
  );
  const during = { atUs: 10 * SEC, untilUs: 20 * SEC };

  it("losing a zone takes down every component in it, and only those", () => {
    const r = simulate(model(), { seed: 1, endUs: 30 * SEC, faults: [{ group: "za", kind: "down", ...during }] });
    // Round robin keeps sending half the calls to the lost zone.
    expect(okIn(r, 11, 19) / arrIn(r, 11, 19)).toBeGreaterThan(0.45);
    expect(okIn(r, 11, 19) / arrIn(r, 11, 19)).toBeLessThan(0.55);
    expect(node(r, "a").rejected).toBeGreaterThan(900);
    expect(node(r, "b").rejected).toBe(0);
    expect(node(r, "dbb").rejected).toBe(0);
    expect(okIn(r, 21, 29) / arrIn(r, 21, 29)).toBeGreaterThan(0.99);
  });

  it("is the same as the fault on each of its components", () => {
    const zone = simulate(model(), { seed: 1, endUs: 30 * SEC, faults: [{ group: "za", kind: "slow", factor: 5, ...during }] });
    const each = simulate(model(), { seed: 1, endUs: 30 * SEC, faults: [{ node: "a", kind: "slow", factor: 5, ...during }, { node: "dba", kind: "slow", factor: 5, ...during }] });
    expect(zone.fingerprint).toBe(each.fingerprint);
  });

  it("a partition loses the calls that cross the border: the caller waits for its timeout", () => {
    const r = simulate(model(), { seed: 1, endUs: 30 * SEC, faults: [{ group: "za", kind: "partition", ...during }] });
    expect(okIn(r, 11, 19) / arrIn(r, 11, 19)).toBeGreaterThan(0.45);
    expect(okIn(r, 11, 19) / arrIn(r, 11, 19)).toBeLessThan(0.55);
    // Nothing reaches the zone, nothing in it is down, and the balancer only learns by waiting.
    expect(node(r, "a").rejected).toBe(0);
    expect(node(r, "lb").callTimeouts).toBeGreaterThan(900);
    expect(node(r, "a").received).toBeLessThan(node(r, "b").received - 900);
    // A down zone answers at once; a partitioned one makes every caller wait its whole timeout.
    const lost = simulate(model(), { seed: 1, endUs: 30 * SEC, faults: [{ group: "za", kind: "down", ...during }] });
    expect(node(lost, "lb").callTimeouts).toBe(0);
  });

  it("least connections does not pour traffic into a zone it cannot reach", () => {
    const m = build(
      { client: client(200), lb: { kind: "loadBalancer", algorithm: "leastConnections" }, a: svc(50, 5, { group: "za" }), b: svc(50, 5, { group: "zb" }) },
      [["client", "lb"], ["lb", "a", call(200)], ["lb", "b", call(200)]], ["za", "zb"],
    );
    const r = simulate(m, { seed: 1, endUs: 30 * SEC, faults: [{ group: "zb", kind: "partition", ...during }] });
    // The calls it is waiting for count as load on the unreachable side, so only a few are lost at a time.
    expect(okIn(r, 11, 19) / arrIn(r, 11, 19)).toBeGreaterThan(0.9);
    expect(okIn(r, 11, 19) / arrIn(r, 11, 19)).toBeLessThan(1);
    expect(node(r, "lb").callTimeouts).toBeGreaterThan(10);
    expect(node(r, "lb").callTimeouts).toBeLessThan(200);
  });

  it("calls inside an isolated zone still work", () => {
    const m = build(
      { client: { ...client(100), group: "za" }, a: svc(50, 5, { group: "za" }), dba: { ...db(50, 5), group: "za" } },
      [["client", "a"], ["a", "dba", call(100)]], ["za"],
    );
    const r = simulate(m, { seed: 1, endUs: 30 * SEC, faults: [{ group: "za", kind: "partition", ...during }] });
    expect(r.failed).toBe(0);
  });

  it("messages wait in the queue while its consumer is out of reach, and are delivered afterwards", () => {
    const r = simulate(model(200, true), { seed: 1, endUs: 30 * SEC, sampleUs: SEC, faults: [{ group: "zb", kind: "partition", ...during }] });
    const qi = r.nodes.findIndex((n) => n.id === "q");
    expect(r.samples![18]![qi]!.queued).toBeGreaterThan(700);
    expect(r.samples![24]![qi]!.queued).toBeLessThan(20);
    expect(node(r, "w").received).toBe(node(r, "q").received);
  });

  it("rejects a fault on an unknown group, and a partition of a single component", () => {
    expect(() => simulate(model(), { seed: 1, endUs: SEC, faults: [{ group: "ghost", kind: "down", atUs: 0, untilUs: 1 }] })).toThrow();
    expect(() => simulate(model(), { seed: 1, endUs: SEC, faults: [{ node: "a", kind: "partition", atUs: 0, untilUs: 1 }] })).toThrow();
  });

  it("groups alone change nothing", () => {
    const plain = build({ client: client(200), a: svc(50, 5) }, [["client", "a"]]);
    const zoned = build({ client: client(200), a: svc(50, 5, { group: "za" }) }, [["client", "a"]], ["za"]);
    expect(simulate(zoned, { seed: 1, endUs: 10 * SEC }).fingerprint).toBe(simulate(plain, { seed: 1, endUs: 10 * SEC }).fingerprint);
  });
});

describe("autoscaling", () => {
  const model = (autoscale: boolean) => build(
    { client: client(0, 2000, [{ fromUs: 0, rps: 100 }, { fromUs: 10 * SEC, rps: 600 }]),
      api: { kind: "service", instances: 2, concurrency: 10, queueLimit: 200, service: { dist: "const", meanUs: 50 * MS }, ...(autoscale ? { autoscale: { min: 2, max: 10, targetUtilization: 0.7, provisionUs: 5 * SEC } } : {}) } },
    [["client", "api"]],
  );

  it("adds capacity after the provisioning delay and goodput recovers", () => {
    const fixed = simulate(model(false), { seed: 1, endUs: 60 * SEC });
    const scaled = simulate(model(true), { seed: 1, endUs: 60 * SEC, sampleUs: SEC });
    const i = scaled.nodes.findIndex((n) => n.id === "api");
    expect(scaled.samples[9]![i]!.servers).toBe(20);
    expect(scaled.samples[12]![i]!.servers).toBe(20); // still provisioning
    expect(scaled.samples[30]![i]!.servers).toBeGreaterThanOrEqual(50);
    expect(okIn(fixed, 40, 60) / arrIn(fixed, 40, 60)).toBeLessThan(0.75);
    expect(okIn(scaled, 40, 60) / arrIn(scaled, 40, 60)).toBeGreaterThan(0.99);
  });

  it("scales back down when load falls", () => {
    const m = build(
      { client: client(0, 2000, [{ fromUs: 0, rps: 600 }, { fromUs: 30 * SEC, rps: 20 }]),
        api: { kind: "service", instances: 2, concurrency: 10, queueLimit: 200, service: { dist: "const", meanUs: 50 * MS }, autoscale: { min: 2, max: 10, targetUtilization: 0.7, provisionUs: 2 * SEC } } },
      [["client", "api"]],
    );
    const r = simulate(m, { seed: 1, endUs: 90 * SEC, sampleUs: SEC });
    const i = r.nodes.findIndex((n) => n.id === "api");
    expect(r.samples[25]![i]!.servers).toBeGreaterThanOrEqual(50);
    expect(r.samples[89]![i]!.servers).toBe(20);
  });
});

describe("rate limit", () => {
  it("a gateway lets through its limit and rejects the rest", () => {
    const m = build(
      { client: client(300), gw: { kind: "gateway", instances: 1, concurrency: 1000, queueLimit: 100, service: { dist: "const", meanUs: 1 * MS }, rateLimitRps: 100 }, api: svc(500, 2) },
      [["client", "gw"], ["gw", "api", call()]],
    );
    const r = simulate(m, { seed: 1, endUs: 60 * SEC });
    expect(r.ok / 60).toBeCloseTo(100, -1);
    expect(node(r, "api").received).toBe(r.ok);
  });
});

describe("call probability", () => {
  const model = (probability: number) => build(
    { client: client(200), api: svc(200, 2), db: db(100, 5), pay: { kind: "external", service: { dist: "const", meanUs: 30 * MS } } },
    [["client", "api"], ["api", "db", call()], ["api", "pay", { ...call(), probability }]],
  );

  it("makes the call for the configured share of requests only", () => {
    const r = simulate(model(0.2), { seed: 1, endUs: 60 * SEC });
    expect(r.failed).toBe(0);
    expect(node(r, "pay").received / r.requests).toBeCloseTo(0.2, 1);
    expect(node(r, "db").received).toBe(r.requests);
    expect(r.latency.p50Us).toBe(7 * MS); // most requests skip payments
    expect(r.latency.p99Us).toBe(37 * MS);
  });

  it("does not change which requests arrive or how the database serves them", () => {
    const a = simulate(model(0.2), { seed: 4, endUs: 30 * SEC });
    const b = simulate(model(0.6), { seed: 4, endUs: 30 * SEC });
    expect(b.windows.map((w) => w.arrivals)).toEqual(a.windows.map((w) => w.arrivals));
    expect(node(b, "pay").received).toBeGreaterThan(node(a, "pay").received * 2);
  });

  it("applies to async calls too", () => {
    const m = build(
      { client: client(100), api: svc(200, 2), q: { kind: "queue", capacityMessages: 100000 }, worker: { kind: "worker", instances: 1, concurrency: 50, queueLimit: 0, service: { dist: "const", meanUs: 10 * MS } } },
      [["client", "api"], ["api", "q", { mode: "async", probability: 0.5 }], ["q", "worker"]],
    );
    const r = simulate(m, { seed: 1, endUs: 60 * SEC });
    expect(node(r, "q").received / r.requests).toBeCloseTo(0.5, 1);
  });
});

describe("optional calls (0.10.0)", () => {
  const model = (optional: boolean, retries = 0) => build(
    { client: client(100), api: svc(200, 2), recs: svc(50, 10), db: db(50, 5) },
    [["client", "api"], ["api", "recs", { ...call(100, { maxRetries: retries }), optional }], ["api", "db", call(500)]],
  );
  const down = [{ node: "recs", kind: "down" as const, atUs: 10 * SEC, untilUs: 20 * SEC }];

  it("let the caller answer without the call when it fails, and count the answer as degraded", () => {
    const required = simulate(model(false), { seed: 1, endUs: 30 * SEC, faults: down });
    const optional = simulate(model(true), { seed: 1, endUs: 30 * SEC, faults: down });
    expect(okIn(required, 11, 19)).toBe(0);
    expect(optional.windows.slice(11, 19).every((w) => w.failed === 0)).toBe(true);
    // The calls after it still happen: the database gets every request.
    expect(node(optional, "db").completed).toBe(optional.requests);
    expect(optional.degraded).toBe(node(optional, "api").fallbacks);
    expect(optional.degraded).toBeGreaterThan(900);
    expect(optional.windows.slice(11, 19).every((w) => w.degraded === w.ok)).toBe(true);
    expect(optional.windows.slice(0, 9).every((w) => w.degraded === 0)).toBe(true);
  });

  it("go without the call only after its retries", () => {
    const r = simulate(model(true, 2), { seed: 1, endUs: 30 * SEC, faults: down });
    expect(node(r, "api").retries).toBe(2 * (node(r, "api").fallbacks ?? 0));
  });

  it("are the same run as a required call while nothing fails", () => {
    const a = simulate(model(false), { seed: 1, endUs: 30 * SEC });
    const b = simulate(model(true), { seed: 1, endUs: 30 * SEC });
    expect(b.fingerprint).toBe(a.fingerprint);
    expect(b.degraded).toBe(0);
  });

  it("cannot be made by a client or a balancer: they have no answer of their own", () => {
    const m = build(
      { client: client(100), lb: { kind: "loadBalancer", algorithm: "roundRobin" }, a: svc(50, 5) },
      [["client", "lb", { optional: true }], ["lb", "a", { ...call(), optional: true }]],
    );
    const r = simulate(m, { seed: 1, endUs: 30 * SEC, faults: [{ node: "a", kind: "down", atUs: 0, untilUs: 30 * SEC }] });
    expect(r.ok).toBe(0);
  });
});

describe("side effects and idempotency keys (0.10.0)", () => {
  // The gateway charges in 300 ms; the store gives up after 200 ms and tries again: every try charges again.
  const model = (key: boolean, retries = 2) => build(
    { client: client(20), store: svc(100, 2), pay: { kind: "external", service: { dist: "const", meanUs: 300 * MS }, sideEffect: true } },
    [["client", "store"], ["store", "pay", { ...call(200, { maxRetries: retries }), idempotencyKey: key }]],
  );

  it("count a charge done again for the same request", () => {
    const r = simulate(model(false), { seed: 1, endUs: 20 * SEC });
    const pay = node(r, "pay");
    // Three tries per request, each one finished by the gateway: one charge and two more.
    expect(pay.completed).toBeGreaterThan(r.requests * 2.8);
    expect(pay.duplicates).toBeGreaterThan(r.requests * 1.8);
    expect(pay.completed - pay.duplicates!).toBeLessThanOrEqual(r.requests);
  });

  it("with a key, do each charge once", () => {
    const r = simulate(model(true), { seed: 1, endUs: 20 * SEC });
    expect(node(r, "pay").duplicates).toBe(0);
  });

  it("with a key, answer a repeat whose charge is done at once", () => {
    // Long enough to wait: the first try ends, then the client tries the whole request again.
    const m = build(
      { client: { kind: "source", phases: [{ fromUs: 0, rps: 20 }], policy: { timeoutUs: 100 * MS, maxRetries: 1, backoffBaseUs: 500 * MS } }, pay: { kind: "external", service: { dist: "const", meanUs: 300 * MS }, sideEffect: true } },
      [["client", "pay", { idempotencyKey: true }]],
    );
    const r = simulate(m, { seed: 1, endUs: 20 * SEC });
    expect(node(r, "pay").deduplicated).toBeGreaterThan(300);
    expect(node(r, "pay").duplicates).toBe(0);
    // The repeat is answered at once: the client's second try succeeds.
    expect(r.ok).toBeGreaterThan(300);
  });

  it("are not counted without a side effect", () => {
    const m = build(
      { client: client(20), store: svc(100, 2), pay: { kind: "external", service: { dist: "const", meanUs: 300 * MS } } },
      [["client", "store"], ["store", "pay", call(200, { maxRetries: 2 })]],
    );
    expect(node(simulate(m, { seed: 1, endUs: 20 * SEC }), "pay").duplicates).toBe(0);
  });

  it("change nothing in the run", () => {
    const without = build(
      { client: client(20), store: svc(100, 2), pay: { kind: "external", service: { dist: "const", meanUs: 300 * MS } } },
      [["client", "store"], ["store", "pay", call(200, { maxRetries: 2 })]],
    );
    expect(simulate(model(false), { seed: 1, endUs: 20 * SEC }).fingerprint).toBe(simulate(without, { seed: 1, endUs: 20 * SEC }).fingerprint);
  });
});

describe("health checks (0.10.0)", () => {
  const model = (healthCheckUs?: number) => build(
    { client: client(200), lb: { kind: "loadBalancer", algorithm: "roundRobin", ...(healthCheckUs ? { healthCheckUs } : {}) }, a: svc(50, 5), b: svc(50, 5) },
    [["client", "lb"], ["lb", "a", call()], ["lb", "b", call()]],
  );
  const down = [{ node: "a", kind: "down" as const, atUs: 10 * SEC, untilUs: 20 * SEC }];

  it("take a dead target out of rotation at the next check, and back in when it returns", () => {
    const blind = simulate(model(), { seed: 1, endUs: 30 * SEC, faults: down });
    const checked = simulate(model(SEC), { seed: 1, endUs: 30 * SEC, faults: down });
    // Without checks, half the calls go to the dead target.
    expect(okIn(blind, 11, 19) / arrIn(blind, 11, 19)).toBeCloseTo(0.5, 1);
    // With a check every second, only the calls before the first check after the crash fail.
    expect(checked.windows.slice(11, 19).every((w) => w.failed === 0)).toBe(true);
    expect(okIn(checked, 10, 11) / arrIn(checked, 10, 11)).toBeGreaterThan(0.4);
    expect(node(checked, "a").received).toBeGreaterThan(node(blind, "a").received - arrIn(blind, 10, 20) / 2 - 50);
    expect(checked.windows.slice(22, 30).every((w) => w.failed === 0)).toBe(true);
    expect(node(checked, "a").completed).toBeGreaterThan(0);
  });

  it("send as before while every target is up", () => {
    const a = simulate(model(), { seed: 1, endUs: 30 * SEC });
    const b = simulate(model(SEC), { seed: 1, endUs: 30 * SEC });
    expect(b.ok).toBe(a.ok);
    expect(node(b, "a").received).toBe(node(a, "a").received);
  });

  it("send to every target when all of them are down", () => {
    const r = simulate(model(SEC), { seed: 1, endUs: 30 * SEC, faults: [...down, { node: "b", kind: "down", atUs: 10 * SEC, untilUs: 20 * SEC }] });
    expect(okIn(r, 11, 19)).toBe(0);
    expect(node(r, "a").rejected).toBeGreaterThan(0);
    expect(node(r, "b").rejected).toBeGreaterThan(0);
  });
});

describe("network time (0.10.0)", () => {
  const groups = { ra: { id: "ra", name: "A", kind: "region" }, rb: { id: "rb", name: "B", kind: "region" }, za: { id: "za", name: "A", kind: "zone" }, zb: { id: "zb", name: "B", kind: "zone" } };
  const model = (apiGroup: string, dbGroup: string, edgeLatencyUs = 0) => mustLoad({
    schemaVersion: 1, id: "t", name: "t", groups, network: { acrossZonesUs: 1 * MS, acrossRegionsUs: 40 * MS },
    nodes: {
      client: { id: "client", name: "client", ...client(50) },
      api: { id: "api", name: "api", group: apiGroup, ...svc(100, 2) },
      db: { id: "db", name: "db", group: dbGroup, ...db(50, 5) },
    },
    edges: {
      e1: { id: "e1", from: "client", to: "api", mode: "sync" },
      e2: { id: "e2", from: "api", to: "db", mode: "sync", latencyUs: edgeLatencyUs, ...call(500) },
    },
  });

  it("adds the time between groups each way", () => {
    const p50 = (a: string, b: string, extra = 0) => simulate(model(a, b, extra), { seed: 1, endUs: 20 * SEC }).latency.p50Us;
    expect(p50("za", "za")).toBe(7 * MS);
    expect(p50("za", "zb")).toBe(9 * MS);
    expect(p50("ra", "rb")).toBe(87 * MS);
    expect(p50("za", "za", 3 * MS)).toBe(13 * MS);
  });

  it("counts against the caller's timeout", () => {
    const m = model("ra", "rb");
    m.edges.e2!.policy!.timeoutUs = 60 * MS;
    expect(simulate(m, { seed: 1, endUs: 20 * SEC }).ok).toBe(0);
  });

  it("delays async calls too", () => {
    const m = build(
      { client: client(50), api: svc(100, 2), q: { kind: "queue", capacityMessages: 1000 }, w: { kind: "worker", instances: 1, concurrency: 10, queueLimit: 0, service: { dist: "const", meanUs: MS } } },
      [["client", "api"], ["api", "q", { mode: "async", latencyUs: 2 * SEC }], ["q", "w"]],
    );
    const r = simulate(m, { seed: 1, endUs: 3 * SEC, sampleUs: 500 * MS });
    expect(r.samples[2]![r.nodes.findIndex((n) => n.id === "q")]!.received).toBe(0);
    expect(node(r, "q").received).toBeGreaterThan(0);
  });
});

describe("compile", () => {
  it("rejects a load balancer without targets and a queue without consumers", () => {
    const lb = build({ client: client(1), lb: { kind: "loadBalancer", algorithm: "roundRobin" } }, [["client", "lb"]]);
    const q = build({ client: client(1), q: { kind: "queue", capacityMessages: 10 } }, [["client", "q"]]);
    expect(() => compile(lb)).toThrow(CompileError);
    expect(() => compile(q)).toThrow(CompileError);
  });
});
