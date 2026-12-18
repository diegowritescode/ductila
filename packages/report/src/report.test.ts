import { describe, expect, it } from "vitest";
import { simulate } from "@strukt/engine";
import { loadModel, type Model } from "@strukt/model";
import { MS, SEC, fanOutModel, mustLoad, redeliveryModel, retryStormModel, saturationModel } from "@strukt/engine/testkit";
import { breakPoint, compare, diagnose, costUnits, designCost, evaluate, findings, findingsAt, structure, planVariations, scaleService, scaleTraffic, sensitivity, successRatio, surplus, trafficMargin, stressTraffic, MARGIN_LADDER, STRESS_LADDER, type Objective } from "./index.ts";

/** After the spike ends, at least 95 % of requests must succeed. */
const recovers: Objective = { minSuccessRatio: 0.95, fromUs: 50 * SEC, toUs: 70 * SEC };
const seeds = [1, 2, 3, 4, 5];

describe("objective", () => {
  it("measures the success ratio over a window", () => {
    const r = simulate(retryStormModel("naive"), { seed: 1, endUs: 70 * SEC });
    expect(successRatio(r, 0, 15 * SEC)).toBeGreaterThan(0.99);
    expect(successRatio(r, 50 * SEC, 70 * SEC)).toBeLessThan(0.01);
    const e = evaluate(r, recovers);
    expect(e.pass).toBe(false);
    expect(e.checks[0]).toMatchObject({ code: "successRatio", pass: false, limit: 0.95 });
  });

  it("checks several windows, and says which window each check covers", () => {
    const r = simulate(retryStormModel("naive"), { seed: 1, endUs: 70 * SEC });
    const e = evaluate(r, { windows: [{ minSuccessRatio: 0.99, toUs: 15 * SEC }, { minSuccessRatio: 0.95, fromUs: 50 * SEC }] });
    expect(e.pass).toBe(false);
    expect(e.checks).toHaveLength(2);
    expect(e.checks[0]).toMatchObject({ code: "successRatio", pass: true, fromUs: 0, toUs: 15 * SEC });
    expect(e.checks[1]).toMatchObject({ code: "successRatio", pass: false, fromUs: 50 * SEC, toUs: 70 * SEC });
    // A check over the whole run carries no window.
    expect(evaluate(r, { minSuccessRatio: 0.5 }).checks[0]).not.toHaveProperty("fromUs");
  });

  it("checks p99", () => {
    const r = simulate(saturationModel(500), { seed: 1, endUs: 30 * SEC });
    expect(evaluate(r, { maxP99Us: 200 * MS }).pass).toBe(true);
    expect(evaluate(r, { maxP99Us: 5 * MS }).pass).toBe(false);
  });
});

describe("rejected-calls objective", () => {
  it("fails when a node rejects more than its limit, and when the node is gone", () => {
    const r = simulate(retryStormModel("naive"), { seed: 1, endUs: 70 * SEC });
    expect(evaluate(r, { maxRejectedAt: { db: 0 } }).checks[0]).toMatchObject({ code: "rejectedAt", node: "db", pass: false });
    expect(evaluate(r, { maxRejectedAt: { api: 1_000_000 } }).pass).toBe(true);
    expect(evaluate(r, { maxRejectedAt: { ghost: 5 } }).pass).toBe(false);
  });
});

describe("lost-messages objective", () => {
  const result = (lost: number | undefined) => {
    const r = simulate(saturationModel(500), { seed: 1, endUs: 5 * SEC });
    const nodes = r.nodes.map((n) => (n.id === "svc" ? { ...n, lost } : n)) as typeof r.nodes;
    return { ...r, nodes };
  };

  it("counts the messages a queue threw away, and fails over the limit or without the queue", () => {
    expect(evaluate(result(3), { maxLostAt: { svc: 0 } }).checks[0]).toMatchObject({ code: "lostAt", node: "svc", value: 3, limit: 0, pass: false });
    expect(evaluate(result(3), { maxLostAt: { svc: 3 } }).pass).toBe(true);
    expect(evaluate(result(0), { maxLostAt: { ghost: 0 } }).checks[0]).toMatchObject({ value: Infinity, pass: false });
  });

  it("reads a run of an engine before 0.9.2, which did not count them, as none lost", () => {
    expect(evaluate(result(undefined), { maxLostAt: { svc: 0 } }).checks[0]).toMatchObject({ value: 0, pass: true });
  });
});

describe("duplicates objective", () => {
  const result = (duplicates: (number | undefined)[]) => {
    const r = simulate(saturationModel(500), { seed: 1, endUs: 5 * SEC });
    const nodes = r.nodes.map((n, i) => ({ ...n, duplicates: duplicates[i] })) as typeof r.nodes;
    return { ...r, nodes };
  };

  it("adds the side effects done twice on every component, and fails over the limit", () => {
    expect(evaluate(result([2, 3]), { maxDuplicates: 0 }).checks[0]).toMatchObject({ code: "duplicates", value: 5, limit: 0, pass: false });
    expect(evaluate(result([2, 3]), { maxDuplicates: 5 }).pass).toBe(true);
  });

  it("reads a run of an engine before 0.10.0, which did not count them, as none", () => {
    expect(evaluate(result([undefined, undefined]), { maxDuplicates: 0 }).checks[0]).toMatchObject({ value: 0, pass: true });
  });
});

describe("queue objectives", () => {
  /** The redelivery model with its queue under another id, as a queue the player adds would be. */
  const design = (change: (m: Model) => void) => {
    const m = mustLoad(JSON.parse(JSON.stringify(redeliveryModel()).replaceAll('"q"', '"mine"')));
    change(m);
    return m;
  };
  const run = (m: Model) => simulate(m, { seed: 1, endUs: 60 * SEC, sampleUs: SEC });

  it("counts what every queue drops, whatever its id, and nothing another component turns away", () => {
    const m = design((m) => { const q = m.nodes.mine!; if (q.kind === "queue") q.capacityMessages = 5; });
    const r = run(m);
    const q = r.nodes.find((n) => n.id === "mine")!;
    expect(q.rejected).toBeGreaterThan(100);
    expect(evaluate(r, { maxDropped: 0 }, m).checks).toEqual([{ code: "dropped", pass: false, value: q.rejected + q.lost, limit: 0 }]);
    expect(evaluate(r, { maxDropped: q.rejected + q.lost }, m).pass).toBe(true);
    // A design with no queue drops nothing, though its service turns calls away.
    const sat = saturationModel(2000);
    const svc = sat.nodes.svc!;
    if (svc.kind === "service") svc.queueLimit = 10;
    const busy = simulate(sat, { seed: 1, endUs: 5 * SEC });
    expect(busy.nodes.find((n) => n.id === "svc")!.rejected).toBeGreaterThan(1000);
    expect(evaluate(busy, { maxDropped: 0, maxBacklog: 0 }, sat).pass).toBe(true);
  });

  it("counts the messages still waiting at the end, as the queue's last sample shows them", () => {
    const m = design((m) => { const w = m.nodes.worker!; if (w.kind === "worker") { w.instances = 1; w.concurrency = 1; } });
    const r = run(m);
    const i = r.nodes.findIndex((n) => n.id === "mine");
    const waiting = r.samples.at(-1)![i]!.queued;
    expect(waiting).toBeGreaterThan(100);
    expect(evaluate(r, { maxBacklog: 0 }, m).checks).toEqual([{ code: "backlog", pass: false, value: waiting, limit: 0 }]);
    expect(evaluate(r, { maxBacklog: waiting }, m).pass).toBe(true);
    // The workers the model has catch up once the spike is over: given time, nothing is left.
    const fine = design(() => {});
    expect(evaluate(simulate(fine, { seed: 1, endUs: 80 * SEC }), { maxBacklog: 0 }, fine).pass).toBe(true);
  });

  it("refuses to check the queues without the design that ran", () => {
    const r = run(design(() => {}));
    expect(() => evaluate(r, { maxDropped: 0 })).toThrow(/design/);
    expect(() => evaluate(r, { maxBacklog: 0 })).toThrow(/design/);
  });
});

describe("compare", () => {
  it("says the retry budget is better than immediate retries, on every seed", () => {
    const c = compare(retryStormModel("naive"), retryStormModel("budget"), { seeds, endUs: 70 * SEC, objective: recovers });
    expect(c.verdict).toBe("bBetter");
    expect(c.decidedBy).toBe("objective");
    expect(c.bWins).toBe(5);
    expect(c.a.passes).toBe(0);
    expect(c.b.passes).toBe(5);
  });

  it("is symmetric", () => {
    const c = compare(retryStormModel("budget"), retryStormModel("naive"), { seeds, endUs: 70 * SEC, objective: recovers });
    expect(c.verdict).toBe("aBetter");
  });

  it("finds no difference between a design and itself", () => {
    const c = compare(retryStormModel("none"), retryStormModel("none"), { seeds, endUs: 70 * SEC, objective: recovers });
    expect(c.verdict).toBe("noClearDifference");
    expect(c.successRatioDiff.every((d) => d === 0)).toBe(true);
    expect(c.a.perSeed.map((s) => s.fingerprint)).toEqual(c.b.perSeed.map((s) => s.fingerprint));
  });

  it("separates designs that both pass, by latency", () => {
    // Same service at 90 % load with 10 and with 12 servers: both succeed, the larger one waits less.
    const c = compare(saturationModel(900, 10), saturationModel(900, 12), { seeds, endUs: 120 * SEC, objective: { minSuccessRatio: 0.99 } });
    expect(c.a.passes).toBe(5);
    expect(c.b.passes).toBe(5);
    expect(c.verdict).toBe("bBetter");
    expect(c.decidedBy).toBe("p99");
  });

  it("uses common random numbers: paired differences vary less than unpaired ones", () => {
    const sd = (xs: number[]) => { const m = xs.reduce((s, x) => s + x, 0) / xs.length; return Math.sqrt(xs.reduce((s, x) => s + (x - m) * (x - m), 0) / xs.length); };
    const many = Array.from({ length: 16 }, (_, i) => 100 + i);
    const c = compare(saturationModel(900, 10), saturationModel(900, 11), { seeds: many, endUs: 60 * SEC, objective: {} });
    const paired = c.p99DiffUs;
    const unpaired = c.a.perSeed.map((x, i) => c.b.perSeed[(i + 5) % many.length]!.p99Us - x.p99Us);
    expect(sd(paired)).toBeLessThan(sd(unpaired));
  });
});

describe("sensitivity", () => {
  it("plans the base case first and is repeatable", () => {
    const opts = { seed: 7, endUs: SEC, objective: {} };
    const plan = planVariations(opts);
    expect(plan).toHaveLength(10);
    expect(plan[0]).toEqual({ seed: 7, trafficScale: 1, serviceScale: 1 });
    expect(planVariations(opts)).toEqual(plan);
    expect(new Set(plan.map((v) => v.seed)).size).toBe(10);
  });

  it("a robust design holds in almost every variation; a fragile one in none", () => {
    const robust = sensitivity(retryStormModel("budget"), { seed: 1, endUs: 70 * SEC, objective: recovers });
    const fragile = sensitivity(retryStormModel("naive"), { seed: 1, endUs: 70 * SEC, objective: recovers });
    expect(robust.passes).toBeGreaterThanOrEqual(8);
    // Any failure comes from the harshest assumptions, never from the base case.
    expect(robust.results[0]!.evaluation.pass).toBe(true);
    for (const r of robust.results) if (!r.evaluation.pass) expect(r.trafficScale * r.serviceScale).toBeGreaterThan(1);
    expect(fragile.passes).toBe(0);
  });

  it("a design near its limit holds in some variations, and shows which assumption matters", () => {
    // 10 servers of 10 ms serve 1,000 rps. At 930 rps the p99 objective is met only when the assumptions are kind.
    const s = sensitivity(saturationModel(930, 10), { seed: 3, endUs: 120 * SEC, objective: { minSuccessRatio: 0.99, maxP99Us: 150 * MS }, variations: 18 });
    expect(s.passes).toBeGreaterThan(0);
    expect(s.passes).toBeLessThan(s.total);
    const low = s.byTraffic[0]!, high = s.byTraffic[s.byTraffic.length - 1]!;
    expect(low.passes / low.runs).toBeGreaterThan(high.passes / high.runs);
  });

  it("scaling helpers do not touch the original model and keep whole microseconds", () => {
    const m = retryStormModel("none");
    const t = scaleTraffic(m, 1.1);
    const s = scaleService(m, 0.9);
    expect(m.nodes["client"]).toMatchObject({ phases: [{ rps: 280 }, { rps: 600 }, { rps: 280 }] });
    const src = t.nodes["client"]!;
    expect(src.kind === "source" && src.phases[1]!.rps).toBeCloseTo(660, 6);
    const db = s.nodes["db"]!;
    expect(db.kind === "database" && db.service.meanUs).toBe(45 * MS);
  });
});

// Small models written by hand: nodes and connections by id, a source with a rate per 10-second phase, a service.
const MSu = 1000, S = 1_000_000;
const build = (nodes: Record<string, object>, edges: Record<string, object>): Model => {
  const withIds = (o: Record<string, object>) => Object.fromEntries(Object.entries(o).map(([id, v]) => [id, { id, name: id, ...v }]));
  const r = loadModel({ schemaVersion: 1, id: "m", name: "m", nodes: withIds(nodes), edges: withIds(edges) });
  if (!r.ok) throw new Error(JSON.stringify(r.issues));
  return r.model;
};
const source = (rps: number | number[], policy: object = { timeoutUs: 1 * S }) => ({ kind: "source", phases: (Array.isArray(rps) ? rps : [rps]).map((r, i) => ({ fromUs: i * 10 * S, rps: r })), policy });
const service = (concurrency: number, meanMs: number, more: object = {}) => ({ kind: "service", instances: 1, concurrency, queueLimit: 0, service: { dist: "const", meanUs: meanMs * MSu }, ...more });

describe("static findings", () => {
  const codes = (m: Model) => findings(m).map((f) => `${f.code}@${f.node ?? f.edge}`);

  describe("the shape of the design", () => {
    const shape = (m: Model) => structure(m).map((f) => `${f.code}@${f.node}${f.code === "longSyncChain" ? `:${f.values.hops}` : ""}`);
    const sync = (from: string, to: string, more: object = {}) => ({ from, to, mode: "sync", ...(from === "c" ? {} : { policy: { timeoutUs: 1 * S } }), ...more });

    it("names every component that all requests wait for", () => {
      const m = build({ c: source(100), api: service(10, 10), db: service(10, 10) }, { e1: sync("c", "api"), e2: sync("api", "db") });
      expect(shape(m)).toEqual(["singlePointOfFailure@api", "singlePointOfFailure@db"]);
    });

    it("does not name two servers behind a balancer, but names the balancer", () => {
      const m = build({ c: source(100), lb: { kind: "loadBalancer", algorithm: "roundRobin" }, a: service(10, 10), b: service(10, 10) }, { e1: sync("c", "lb"), e2: sync("lb", "a"), e3: sync("lb", "b") });
      expect(shape(m)).toEqual(["singlePointOfFailure@lb"]);
    });

    it("does not name what only some requests call, or what nobody waits for", () => {
      const m = build(
        { c: source(100), api: service(10, 10), pay: service(10, 10), q: { kind: "queue", capacityMessages: 100 }, w: { kind: "worker", instances: 1, concurrency: 10, queueLimit: 10, service: { dist: "const", meanUs: 10 * MSu } } },
        { e1: sync("c", "api"), e2: sync("api", "pay", { probability: 0.2 }), e3: { from: "api", to: "q", mode: "async" }, e4: { from: "q", to: "w", mode: "async" } },
      );
      expect(shape(m)).toEqual(["singlePointOfFailure@api"]);
    });

    it("flags a request that waits through four components in a row, at the end of the row", () => {
      const row = (n: number) => build(
        Object.fromEntries([["c", source(100)], ...Array.from({ length: n }, (_, i) => [`s${i + 1}`, service(50, 5)])]),
        Object.fromEntries(Array.from({ length: n }, (_, i) => [`e${i + 1}`, sync(i === 0 ? "c" : `s${i}`, `s${i + 1}`)])),
      );
      expect(shape(row(3)).filter((x) => x.startsWith("long"))).toEqual([]);
      expect(shape(row(4)).filter((x) => x.startsWith("long"))).toEqual(["longSyncChain@s4:4"]);
      expect(shape(row(6)).filter((x) => x.startsWith("long"))).toEqual(["longSyncChain@s6:6"]);
    });

    it("is kept apart from the warnings about load", () => {
      const m = build({ c: source(100), api: service(10, 10) }, { e1: sync("c", "api") });
      expect(findings(m)).toEqual([]);
      expect(shape(m)).toEqual(["singlePointOfFailure@api"]);
    });
  });

  it("says nothing about a design with room to spare", () => {
    expect(findings(build({ c: source(100), api: service(10, 10) }, { e1: { from: "c", to: "api", mode: "sync" } }))).toEqual([]);
  });

  it("compares the peak with capacity, and gives the numbers", () => {
    const over = build({ c: source([100, 1200, 100]), api: service(10, 10) }, { e1: { from: "c", to: "api", mode: "sync" } });
    expect(findings(over)).toEqual([{ code: "overloadAtPeak", severity: "risk", node: "api", values: { peakRps: 1200, capacityRps: 1000 } }]);
    const tight = build({ c: source(900), api: service(10, 10) }, { e1: { from: "c", to: "api", mode: "sync" } });
    expect(codes(tight)).toEqual(["littleHeadroom@api"]);
  });

  it("counts the contention of a database: with every connection busy, each query is slower", () => {
    const db = (contention: number) => ({ kind: "database", instances: 1, concurrency: 10, queueLimit: 0, service: { dist: "const", meanUs: 10 * MS }, contention });
    const m = (contention: number) => build({ c: source(600), db: db(contention) }, { e1: { from: "c", to: "db", mode: "sync" } });
    expect(findings(m(0))).toEqual([]);
    // 10 connections of 10 ms carry 1000 a second; with 10 % contention a full database takes 19 ms per query.
    expect(findings(m(0.1))).toEqual([{ code: "overloadAtPeak", severity: "risk", node: "db", values: { peakRps: 600, capacityRps: 526.3 } }]);
  });

  it("says when a database has more connections than the number that serves the most", () => {
    const db = (concurrency: number) => ({ kind: "database", instances: 1, concurrency, queueLimit: 0, service: { dist: "const", meanUs: 10 * MS }, contention: 0.05, coherency: 0.002 });
    const m = (concurrency: number) => build({ c: source(100), db: db(concurrency) }, { e1: { from: "c", to: "db", mode: "sync" } });
    // The peak is at sqrt(0.95 / 0.002) = 21 connections.
    expect(codes(m(20))).not.toContain("connectionsPastPeak@db");
    const f = findings(m(64)).find((x) => x.code === "connectionsPastPeak");
    expect(f?.values).toEqual({ connections: 64, bestConnections: 21, capacityRps: 524, bestRps: 739.4 });
  });

  it("counts read replicas: reads leave the primary, writes do not", () => {
    const db = (extra: Record<string, unknown>) => ({ kind: "database", instances: 1, concurrency: 10, queueLimit: 0, service: { dist: "const", meanUs: 10 * MS }, ...extra });
    const m = (extra: Record<string, unknown>) => build({ c: source(1500), db: db(extra) }, { e1: { from: "c", to: "db", mode: "sync" } });
    expect(findings(m({}))[0]!.values).toEqual({ peakRps: 1500, capacityRps: 1000 });
    // One replica carries 1000 reads a second, and reads are 80 %: 1250 in total.
    expect(findings(m({ readReplicas: 1 }))[0]!.values).toEqual({ peakRps: 1500, capacityRps: 1250 });
    expect(findings(m({ readReplicas: 2 }))).toEqual([]);
    // With half the requests writing, the primary is the limit: 2000 in total, whatever the replicas.
    expect(findings(m({ readReplicas: 8, readRatio: 0.5 }))).toEqual([]);
    expect(findings(m({ readReplicas: 8, readRatio: 0.2 }))[0]!.values).toEqual({ peakRps: 1500, capacityRps: 1250 });
  });

  it("counts the deliveries of poison messages as work for the consumers", () => {
    const m = (queue: Record<string, unknown>) => build(
      { c: source(50), api: service(100, 1), q: { kind: "queue", capacityMessages: 1000, ...queue }, w: { kind: "worker", instances: 1, concurrency: 10, queueLimit: 0, service: { dist: "const", meanUs: 100 * MS } } },
      { e1: { from: "c", to: "api", mode: "sync" }, e2: { from: "api", to: "q", mode: "async" }, e3: { from: "q", to: "w", mode: "async" } });
    expect(codes(m({}))).not.toContain("backlogGrows@q");
    expect(codes(m({ poisonRatio: 0.4 }))).not.toContain("backlogGrows@q");
    // 50 x (0.6 + 0.4 x 5) = 130 deliveries a second for a worker that does 100.
    const f = findings(m({ poisonRatio: 0.4, maxDeliveries: 5 })).find((x) => x.code === "backlogGrows");
    expect(f?.values).toEqual({ arrivesRps: 130, consumedRps: 100 });
  });

  it("counts pauses: less capacity, and a pause longer than the caller waits", () => {
    const m = (pause?: { everyUs: number; forUs: number }) => build({ c: source(900), api: { ...service(10, 10), ...(pause ? { pause } : {}) } }, { e1: { from: "c", to: "api", mode: "sync" } });
    expect(codes(m())).toEqual(["littleHeadroom@api"]);
    // Paused a fifth of the time, 1000 a second become 800.
    expect(findings(m({ everyUs: 500 * MS, forUs: 100 * MS }))[0]).toEqual({ code: "overloadAtPeak", severity: "risk", node: "api", values: { peakRps: 900, capacityRps: 800 } });
    const long = findings(m({ everyUs: 60 * SEC, forUs: 3 * SEC })).find((f) => f.code === "pauseOutlastsTimeout");
    expect(long?.node).toBe("api");
    expect(long?.values.pauseUs).toBe(3 * SEC);
  });

  it("follows the connections: a balancer splits by weight, a cache passes on only its misses, a call made half the time counts half", () => {
    const m = build(
      { c: source(1000), lb: { kind: "loadBalancer", algorithm: "leastConnections" }, a: service(10, 10), b: service(10, 10),
        cache: { kind: "cache", instances: 1, concurrency: 1000, queueLimit: 0, service: { dist: "const", meanUs: 1000 }, steadyHitRatio: 0.9 }, db: service(1, 20), audit: service(1, 5) },
      { e1: { from: "c", to: "lb", mode: "sync" }, e2: { from: "lb", to: "a", mode: "sync", weight: 3, policy: { timeoutUs: S } }, e3: { from: "lb", to: "b", mode: "sync", weight: 1, policy: { timeoutUs: S } },
        e4: { from: "a", to: "cache", mode: "sync", policy: { timeoutUs: S } }, e5: { from: "cache", to: "db", mode: "sync", policy: { timeoutUs: S } },
        e6: { from: "b", to: "audit", mode: "sync", probability: 0.5, policy: { timeoutUs: S } } });
    const by = Object.fromEntries(findings(m).filter((f) => f.node).map((f) => [`${f.code}@${f.node}`, f.values]));
    // a gets 750 of 1000; the cache passes on 75; db serves 50.
    expect(by["overloadAtPeak@db"]).toEqual({ peakRps: 75, capacityRps: 50 });
    // b gets 250 and calls audit half the time: 125 of its 200.
    expect(by["overloadAtPeak@audit"]).toBeUndefined();
    expect(by["littleHeadroom@a"]).toBeUndefined();
  });

  it("flags retries that can keep an overload going, and stops when a budget caps them", () => {
    // The client waits long enough for every retry below, so only the retry rules can fire.
    const m = (policy: object) => build({ c: source(200, { timeoutUs: 5 * S }), api: service(100, 10), db: service(10, 25) }, { e1: { from: "c", to: "api", mode: "sync" }, e2: { from: "api", to: "db", mode: "sync", policy: { timeoutUs: 500 * MSu, ...policy } } });
    // db serves 400. With 3 retries, 200 calls can become 800.
    expect(codes(m({ maxRetries: 3 }))).toEqual(["retriesExceedCapacity@db", "retryWithoutBackoff@e2"]);
    expect(findings(m({ maxRetries: 3 }))[0]!.values).toEqual({ normalRps: 200, withRetriesRps: 800, capacityRps: 400 });
    expect(codes(m({ maxRetries: 3, backoffBaseUs: 100 * MSu, jitter: true }))).toEqual(["retriesExceedCapacity@db", "retryWithoutBudget@e2"]);
    expect(codes(m({ maxRetries: 3, backoffBaseUs: 100 * MSu, jitter: true, budgetRatio: 0.1 }))).toEqual([]);
    // One retry keeps the worst case at capacity: no storm can feed itself.
    expect(codes(m({ maxRetries: 1, backoffBaseUs: 100 * MSu, jitter: true, budgetRatio: 0.1 }))).toEqual([]);
    // The same wait for every caller sends the retries of calls that failed together back together.
    expect(codes(m({ maxRetries: 1, backoffBaseUs: 100 * MSu, budgetRatio: 0.1 }))).toEqual(["retryWithoutJitter@e2"]);
    expect(findings(m({ maxRetries: 1, backoffBaseUs: 100 * MSu, budgetRatio: 0.1 }))[0]!.values).toEqual({ backoffUs: 100_000 });
  });

  it("compares timeouts with the work behind them", () => {
    const m = (clientMs: number, dbMs: number) => build({ c: source(10, { timeoutUs: clientMs * MSu }), api: service(100, 10), db: service(100, 100) },
      { e1: { from: "c", to: "api", mode: "sync" }, e2: { from: "api", to: "db", mode: "sync", policy: { timeoutUs: dbMs * MSu, maxRetries: 1, backoffBaseUs: 10 * MSu, jitter: true, budgetRatio: 0.1 } } });
    // The call to api normally takes 110 ms; a 100 ms caller rarely gets an answer.
    expect(findings(m(100, 500)).find((f) => f.code === "timeoutShorterThanWork")).toMatchObject({ edge: "e1", values: { timeoutUs: 100_000, typicalUs: 110_000 } });
    // api can stay busy 10 + 2 x 500 + 10 = 1020 ms; a 600 ms caller has left by then.
    expect(findings(m(600, 500)).find((f) => f.code === "callerGivesUpFirst")).toMatchObject({ edge: "e1", values: { timeoutUs: 600_000, calleeBusyUs: 1_020_000 } });
    expect(codes(m(2000, 500))).toEqual([]);
  });

  it("treats a queue as a buffer: a peak behind it is fine, a sustained excess is not", () => {
    const m = (rps: number[]) => build({ c: source(rps), api: service(1000, 1), q: { kind: "queue", capacityMessages: 100000 }, w: { kind: "worker", instances: 1, concurrency: 10, queueLimit: 0, service: { dist: "const", meanUs: 100 * MSu } } },
      { e1: { from: "c", to: "api", mode: "sync" }, e2: { from: "api", to: "q", mode: "async" }, e3: { from: "q", to: "w", mode: "async" } });
    expect(codes(m([50, 300, 50]))).toEqual([]);
    expect(findings(m([50, 300, 150]))).toEqual([{ code: "backlogGrows", severity: "risk", node: "q", values: { arrivesRps: 150, consumedRps: 100 } }]);
  });

  it("flags an outside service the caller waits on with neither a bulkhead nor a breaker", () => {
    const ext = { kind: "external", service: { dist: "const", meanUs: 200 * MSu } };
    const m = (policy: object) => build({ c: source(10, { timeoutUs: 5 * S }), api: service(100, 1), pay: ext }, { e1: { from: "c", to: "api", mode: "sync" }, e2: { from: "api", to: "pay", mode: "sync", policy: { timeoutUs: 1 * S, ...policy } } });
    expect(codes(m({}))).toEqual(["externalWithoutGuard@e2"]);
    expect(findings(m({}))[0]!.values).toEqual({ serviceUs: 200_000 });
    expect(codes(m({ maxConcurrent: 20 }))).toEqual([]);
    expect(codes(m({ breaker: { failureThreshold: 5, openUs: 1 * S } }))).toEqual([]);
  });

  it("flags a database in one zone of a design spread over zones", () => {
    const zoned = (dbZone: string | undefined, zones: string[], second?: string) => {
      const r = loadModel({ schemaVersion: 1, id: "m", name: "m",
        nodes: { c: { id: "c", name: "c", ...source(10, { timeoutUs: 5 * S }) }, api: { id: "api", name: "api", ...service(100, 1), group: "a" }, db: { id: "db", name: "db", ...service(100, 5), kind: "database", ...(dbZone ? { group: dbZone } : {}) },
          ...(second ? { db2: { id: "db2", name: "db2", ...service(100, 5), kind: "database", group: second } } : {}) },
        edges: { e1: { id: "e1", from: "c", to: "api", mode: "sync" }, e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 1 * S } } },
        groups: Object.fromEntries(zones.map((z) => [z, { id: z, name: z, kind: "zone" }])) });
      if (!r.ok) throw new Error(JSON.stringify(r.issues));
      return r.model;
    };
    expect(codes(zoned("a", ["a", "b"]))).toEqual(["singleZoneDatabase@db"]);
    expect(findings(zoned("a", ["a", "b"]))[0]!.values).toEqual({ zones: 2 });
    // One zone, or a database outside the zones, says nothing about losing a zone.
    expect(codes(zoned("a", ["a"]))).toEqual([]);
    expect(codes(zoned(undefined, ["a", "b"]))).toEqual([]);
    // A second database in another zone is somewhere to go; a second one in the same zone is not.
    expect(codes(zoned("a", ["a", "b"], "b"))).toEqual([]);
    expect(codes(zoned("a", ["a", "b"], "a")).sort()).toEqual(["singleZoneDatabase@db", "singleZoneDatabase@db2"]);
  });

  it("flags a queue that delivers once to a consumer that depends on a failing outside service", () => {
    const m = (maxDeliveries: number, errorRate: number) => build({
      c: source(10), api: service(100, 1, { queueLimit: 10 }), q: { kind: "queue", capacityMessages: 1000, maxDeliveries },
      w: { kind: "worker", instances: 1, concurrency: 10, queueLimit: 0, service: { dist: "const", meanUs: 5 * MSu } },
      mail: { kind: "external", service: { dist: "const", meanUs: 20 * MSu }, errorRate },
    }, { e1: { from: "c", to: "api", mode: "sync" }, e2: { from: "api", to: "q", mode: "async" }, e3: { from: "q", to: "w", mode: "async" }, e4: { from: "w", to: "mail", mode: "sync", policy: { timeoutUs: 1 * S, maxConcurrent: 10 } } });
    expect(codes(m(1, 0.02))).toEqual(["singleDeliveryLoses@q"]);
    expect(findings(m(1, 0.02))[0]!.values).toEqual({ errorPct: 2 });
    expect(codes(m(3, 0.02))).toEqual([]);
    expect(codes(m(1, 0))).toEqual([]);
  });

  it("flags a repeated call to a component with a side effect and no idempotency key (engine 0.10.0)", () => {
    const m = (maxRetries: number, key: boolean, sideEffect = true) => build({
      c: source(10, { timeoutUs: 5 * S }), store: service(100, 1, { queueLimit: 10 }), pay: { kind: "external", service: { dist: "const", meanUs: 300 * MSu }, sideEffect },
    }, { e1: { from: "c", to: "store", mode: "sync" }, e2: { from: "store", to: "pay", mode: "sync", idempotencyKey: key, policy: { timeoutUs: 1 * S, maxRetries, backoffBaseUs: 100 * MSu, jitter: true, budgetRatio: 0.1, maxConcurrent: 50 } } });
    expect(codes(m(2, false))).toEqual(["retryWithoutKey@e2"]);
    expect(findings(m(2, false))[0]!.values).toEqual({ maxRetries: 2 });
    expect(codes(m(2, true))).toEqual([]);
    expect(codes(m(0, false))).toEqual([]);
    expect(codes(m(2, false, false))).toEqual([]);
    // A client that tries the request again makes the call again too, even when the call itself never retries.
    const fromClient = (clientRetries: number, key: boolean) => build({
      c: source(10, { timeoutUs: 5 * S, maxRetries: clientRetries, backoffBaseUs: 200 * MSu, jitter: true, budgetRatio: 0.1 }), store: service(100, 1, { queueLimit: 10 }), pay: { kind: "external", service: { dist: "const", meanUs: 300 * MSu }, sideEffect: true },
    }, { e1: { from: "c", to: "store", mode: "sync" }, e2: { from: "store", to: "pay", mode: "sync", idempotencyKey: key, policy: { timeoutUs: 1 * S, maxConcurrent: 50 } } });
    expect(codes(fromClient(2, false))).toEqual(["retryWithoutKey@e2"]);
    expect(findings(fromClient(2, false))[0]!.values).toEqual({ maxRetries: 2 });
    expect(codes(fromClient(2, true))).toEqual([]);
    expect(codes(fromClient(0, false))).toEqual([]);
  });

  it("flags a balancer that sends to several zones without checking its targets (engine 0.10.0)", () => {
    const m = (healthCheckUs?: number, zones = ["a", "b"]) => {
      const r = loadModel({ schemaVersion: 1, id: "m", name: "m",
        nodes: { c: { id: "c", name: "c", ...source(10, { timeoutUs: 5 * S }) }, lb: { id: "lb", name: "lb", kind: "loadBalancer", algorithm: "roundRobin", ...(healthCheckUs ? { healthCheckUs } : {}) },
          a: { id: "a", name: "a", ...service(100, 1), group: zones[0] }, b: { id: "b", name: "b", ...service(100, 1), group: zones[1] } },
        edges: { e1: { id: "e1", from: "c", to: "lb", mode: "sync" }, e2: { id: "e2", from: "lb", to: "a", mode: "sync", policy: { timeoutUs: 1 * S } }, e3: { id: "e3", from: "lb", to: "b", mode: "sync", policy: { timeoutUs: 1 * S } } },
        groups: { a: { id: "a", name: "a", kind: "zone" }, b: { id: "b", name: "b", kind: "zone" } } });
      if (!r.ok) throw new Error(JSON.stringify(r.issues));
      return r.model;
    };
    expect(codes(m())).toEqual(["balancerWithoutHealthChecks@lb"]);
    expect(codes(m(1 * S))).toEqual([]);
    expect(codes(m(undefined, ["a", "a"]))).toEqual([]);
  });

  it("gives the findings about one component and its connections, in both directions", () => {
    const m = build({ c: source(200, { timeoutUs: 5 * S }), api: service(100, 10), db: service(10, 25) }, { e1: { from: "c", to: "api", mode: "sync" }, e2: { from: "api", to: "db", mode: "sync", policy: { timeoutUs: 500 * MSu, maxRetries: 3 } } });
    const at = (id: string) => findingsAt(m, id).map((f) => `${f.code}@${f.node ?? f.edge}`);
    expect(at("db")).toEqual(["retriesExceedCapacity@db", "retryWithoutBackoff@e2"]);
    expect(at("api")).toEqual(["retryWithoutBackoff@e2"]);
    expect(at("c")).toEqual([]);
  });

  it("is deterministic and ignores key order", () => {
    const a = build({ c: source(200), api: service(100, 10), db: service(10, 25) }, { e1: { from: "c", to: "api", mode: "sync" }, e2: { from: "api", to: "db", mode: "sync", policy: { timeoutUs: 500 * MSu, maxRetries: 3 } } });
    const b = build({ db: service(10, 25), api: service(100, 10), c: source(200) }, { e2: { from: "api", to: "db", mode: "sync", policy: { timeoutUs: 500 * MSu, maxRetries: 3 } }, e1: { from: "c", to: "api", mode: "sync" } });
    expect(findings(a)).toEqual(findings(b));
  });
});

describe("break point", () => {
  const sampled = (m: Model, endUs: number, faults: Parameters<typeof simulate>[1]["faults"] = []) => simulate(m, { seed: 1, endUs, sampleUs: 100 * MS, faults });

  it("finds the component that fills up first, and what fills up after it", () => {
    const m = retryStormModel("naive");
    const bp = breakPoint(m, sampled(m, 70 * SEC));
    expect(bp?.origin).toMatchObject({ node: "db", cause: "saturated" });
    // The database fills up when the spike starts, at 20 s, and the API after it.
    expect(bp!.origin!.atUs).toBeGreaterThanOrEqual(20 * SEC);
    expect(bp!.origin!.atUs).toBeLessThan(21 * SEC);
    expect(bp!.origin!.values).toMatchObject({ servers: 20 });
    expect(bp!.spread.map((e) => e.node)).toEqual(["api"]);
    expect(bp!.spread[0]!.atUs).toBeGreaterThan(bp!.origin!.atUs);
    expect(bp!.failingFromUs).toBeGreaterThanOrEqual(20 * SEC);
  });

  it("finds nothing in a run that holds", () => {
    const m = saturationModel(500, 10);
    expect(breakPoint(m, sampled(m, 20 * SEC))).toBeNull();
  });

  /**
   * A run that holds, with the service's samples (one every 100 ms) replaced: while `full[k]`, every slot is busy
   * and the queue grows by one; otherwise the service is idle. At sample `rejectAt` it turns one call away.
   */
  const crafted = (full: boolean[], rejectAt?: number) => {
    const m = saturationModel(500, 10);
    const run = sampled(m, full.length * 100 * MS);
    const i = run.nodes.findIndex((n) => n.id === "svc");
    let queued = 0;
    const samples = run.samples.map((row, k) => row.map((x, j) => {
      if (j !== i) return x;
      queued = full[k] ? queued + 1 : 0;
      return { ...x, busy: full[k] ? x.servers : 0, queued, rejected: k === rejectAt ? 1 : 0 };
    }));
    return { m, run: { ...run, samples } };
  };
  const streak = (before: number, during: number, after: number) => [...Array(before).fill(false), ...Array(during).fill(true), ...Array(after).fill(false)] as boolean[];

  it("a queue that comes and goes is not a break; one that holds three seconds is, from where it began", () => {
    // Full for two seconds, then free again: a server with one slot does this whenever two requests arrive close together.
    const brief = crafted(streak(10, 20, 30));
    expect(breakPoint(brief.m, brief.run)).toBeNull();
    const held = crafted(streak(10, 30, 20));
    expect(breakPoint(held.m, held.run)?.origin).toMatchObject({ node: "svc", cause: "saturated", atUs: 1100 * MS });
    // The hold can be shorter.
    expect(breakPoint(brief.m, brief.run, { holdUs: SEC })?.origin).toMatchObject({ node: "svc", cause: "saturated", atUs: 1100 * MS });
  });

  it("a saturation that turns calls away, or lasts to the end of the run, counts before it has held", () => {
    // Full for one second, then a call turned away: it gave way where the streak began, not where it rejected.
    const rejects = crafted(streak(10, 10, 40), 20);
    expect(breakPoint(rejects.m, rejects.run)?.origin).toMatchObject({ node: "svc", cause: "saturated", atUs: 1100 * MS });
    // A call turned away with no saturation before it.
    const alone = crafted(streak(60, 0, 0), 30);
    expect(breakPoint(alone.m, alone.run)?.origin).toMatchObject({ node: "svc", cause: "rejecting", atUs: 3100 * MS });
    // Full for the last second of the run.
    const late = crafted(streak(50, 10, 0));
    expect(breakPoint(late.m, late.run)?.origin).toMatchObject({ node: "svc", cause: "saturated", atUs: 5100 * MS });
  });

  it("names the fault that touched the origin", () => {
    const m = retryStormModel("none");
    const bp = breakPoint(m, sampled(m, 15 * SEC, [{ node: "db", kind: "down", atUs: 5 * SEC, untilUs: 10 * SEC }]), { faults: [{ node: "db", kind: "down", atUs: 5 * SEC, untilUs: 10 * SEC }] });
    expect(bp?.origin).toMatchObject({ node: "db", cause: "rejecting", fault: "down" });
    expect(bp!.origin!.atUs).toBeGreaterThanOrEqual(5 * SEC);
    expect(bp!.origin!.values.rejected).toBeGreaterThan(0);
  });

  it("reports failures with no component that gave way", () => {
    // Dependency B fails some calls: requests fail, but nothing fills up or turns calls away.
    const m = fanOutModel(0.2);
    const bp = breakPoint(m, sampled(m, 10 * SEC));
    expect(bp).not.toBeNull();
    expect(bp!.origin).toBeUndefined();
    expect(bp!.failingFromUs).toBe(0);
  });

  /** An API that waits 50 ms for a database with room for everything; from 5 s to 10 s the database is a hundred times slower. */
  const waiting = (retries: number) => mustLoad({
    schemaVersion: 1, id: "waiting", name: "Waiting",
    nodes: {
      client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 100 }], policy: { timeoutUs: 3600 * SEC } },
      api: { id: "api", name: "API", kind: "service", instances: 1, concurrency: 1000, queueLimit: 1000, service: { dist: "exp", meanUs: MS } },
      db: { id: "db", name: "DB", kind: "database", instances: 1, concurrency: 10_000, queueLimit: 1000, service: { dist: "exp", meanUs: MS } },
    },
    edges: {
      e1: { id: "e1", from: "client", to: "api", mode: "sync" },
      e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 50 * MS, maxRetries: retries, backoffBaseUs: 10 * MS } },
    },
  });
  const slowDb = [{ node: "db", kind: "slow" as const, atUs: 5 * SEC, untilUs: 10 * SEC, factor: 100 }];

  it("when nothing fills up, the first component whose calls time out is where it broke, with its retries", () => {
    const m = waiting(2);
    const bp = breakPoint(m, sampled(m, 15 * SEC, slowDb), { faults: slowDb });
    expect(bp?.origin).toMatchObject({ node: "api", cause: "timingOut" });
    expect(bp!.origin!.atUs).toBeGreaterThanOrEqual(5 * SEC);
    expect(bp!.origin!.atUs).toBeLessThan(6 * SEC);
    expect(bp!.origin!.values.timeouts).toBeGreaterThan(0);
    expect(bp!.origin!.values.retries).toBeGreaterThan(0);
    // The clients' own timeouts are failed requests, not a component that gave way.
    expect(bp!.spread).toEqual([]);
    // Without retries the calls still time out, and none are retried.
    expect(breakPoint(waiting(0), sampled(waiting(0), 15 * SEC, slowDb))!.origin!.values.retries).toBe(0);
  });

  it("a caller that starts timing out after the origin is part of the cascade, once", () => {
    // The database has two slots: slowed down, it fills up first, and the API's calls to it time out after.
    const m = waiting(2);
    (m.nodes.db as { concurrency: number }).concurrency = 2;
    const bp = breakPoint(m, sampled(m, 15 * SEC, slowDb), { faults: slowDb });
    expect(bp?.origin).toMatchObject({ node: "db", cause: "saturated", fault: "slow" });
    expect(bp!.spread.map((e) => `${e.node}:${e.cause}`)).toEqual(["api:timingOut"]);
    expect(bp!.spread[0]!.atUs).toBeGreaterThanOrEqual(bp!.origin!.atUs);
  });

  it("reads runs of engines before 0.9.1, which do not count timeouts per sample", () => {
    const m = waiting(2);
    const run = sampled(m, 15 * SEC, slowDb);
    const old = { ...run, samples: run.samples.map((row) => row.map((x) => ({ busy: x.busy, queued: x.queued, servers: x.servers, received: x.received, rejected: x.rejected }))) } as unknown as typeof run;
    const bp = breakPoint(m, old, { faults: slowDb });
    expect(bp?.origin).toBeUndefined();
    expect(bp?.failingFromUs).toBeGreaterThanOrEqual(5 * SEC);
  });

  it("needs samples to find a component", () => {
    const m = retryStormModel("naive");
    const bp = breakPoint(m, simulate(m, { seed: 1, endUs: 70 * SEC }));
    expect(bp?.origin).toBeUndefined();
    expect(bp?.failingFromUs).toBeGreaterThanOrEqual(20 * SEC);
  });
});

describe("diagnosis", () => {
  const sampled = (m: Model, endUs: number, faults: Parameters<typeof simulate>[1]["faults"] = []) => simulate(m, { seed: 1, endUs, sampleUs: 100 * MS, faults });
  const diagnosed = (m: Model, endUs: number, faults: Parameters<typeof simulate>[1]["faults"] = []) => {
    const run = sampled(m, endUs, faults);
    return diagnose(m, run, breakPoint(m, run, { faults: faults ?? [] }));
  };

  it("says what arrived, what was served, and how long each call held a slot", () => {
    const m = build({ c: source(500), api: service(10, 50, { instances: 2, queueLimit: 100 }) }, { e1: { from: "c", to: "api", mode: "sync" } });
    const d = diagnosed(m, 20 * SEC)!;
    expect(d).toMatchObject({ node: "api", unit: "calls", instances: 2, concurrency: 10 });
    // Measured, not read from the design: within a millisecond or so of its 50 ms of work.
    expect(d.holdMs).toBeCloseTo(50, -0.5);
    expect(d.inPerS).toBeGreaterThan(450);
    expect(d.servedPerS).toBeGreaterThan(380);
    expect(d.servedPerS).toBeLessThanOrEqual(410);
  });

  it("names a gateway's rate limit when it turns away what is over it", () => {
    const m = build({ c: source(500), gw: { kind: "gateway", instances: 1, concurrency: 1000, queueLimit: 0, service: { dist: "const", meanUs: 1 * MSu }, rateLimitRps: 200 } }, { e1: { from: "c", to: "gw", mode: "sync" } });
    const d = diagnosed(m, 10 * SEC)!;
    expect(d).toMatchObject({ node: "gw", limitPerS: 200 });
    expect(d.rejectedPerS).toBeGreaterThan(250);
  });

  it("behind a queue, speaks of messages and counts what reached the queue, and what the full queue turned away", () => {
    const m = build({ c: source(200), api: service(100, 1, { queueLimit: 100 }), q: { kind: "queue", capacityMessages: 50 }, w: { kind: "worker", instances: 1, concurrency: 5, queueLimit: 0, service: { dist: "const", meanUs: 50 * MSu } } },
      { e1: { from: "c", to: "api", mode: "sync" }, e2: { from: "api", to: "q", mode: "async" }, e3: { from: "q", to: "w", mode: "async" } });
    const d = diagnosed(m, 20 * SEC)!;
    expect(d).toMatchObject({ node: "w", unit: "messages", queue: "q", instances: 1, concurrency: 5 });
    expect(d.inPerS).toBeGreaterThan(180);
    expect(d.servedPerS).toBeLessThanOrEqual(101);
    expect(d.rejectedPerS).toBeGreaterThan(80);
  });

  it("says nothing without a component that filled up, without samples, or when the fault took it down", () => {
    const calm = build({ c: source(10), api: service(10, 10) }, { e1: { from: "c", to: "api", mode: "sync" } });
    expect(diagnosed(calm, 10 * SEC)).toBeNull();
    const m = retryStormModel("naive");
    const run = simulate(m, { seed: 1, endUs: 70 * SEC });
    expect(diagnose(m, run, breakPoint(m, run))).toBeNull();
    const down = [{ node: "db", kind: "down" as const, atUs: 5 * SEC, untilUs: 10 * SEC }];
    const shop = build({ c: source(50), api: service(100, 1, { queueLimit: 100 }), db: service(20, 5, { queueLimit: 10 }) }, { e1: { from: "c", to: "api", mode: "sync" }, e2: { from: "api", to: "db", mode: "sync", policy: { timeoutUs: 200 * MSu } } });
    expect(diagnosed(shop, 15 * SEC, down)).toBeNull();
  });
});

describe("quality: cost and margin", () => {
  const withDb = (instances: number, concurrency: number, readReplicas = 0): Model => {
    const m = structuredClone(saturationModel(500, 10));
    m.nodes.db = { id: "db", name: "DB", kind: "database", instances, concurrency, queueLimit: 1000, service: { dist: "exp", meanUs: MS }, readReplicas, readRatio: 0.8, contention: 0, coherency: 0 } as Model["nodes"][string];
    m.edges.e2 = { id: "e2", from: "svc", to: "db", mode: "sync" } as Model["edges"][string];
    return m;
  };

  it("counts capacity in the level's own unit per kind, so instances and concurrency cost the same", () => {
    const start = withDb(1, 20);
    const units = costUnits(start);
    expect(units).toEqual({ service: 10, database: 20 });
    // One service unit, one database copy at three times the weight.
    expect(designCost(start, units)).toBe(4);
    const twice = structuredClone(start); (twice.nodes.svc as { instances: number }).instances = 2;
    const wider = structuredClone(start); (wider.nodes.svc as { concurrency: number }).concurrency = 20;
    expect(designCost(twice, units)).toBe(5);
    expect(designCost(wider, units)).toBe(5);
    // A read replica is another copy of the database.
    expect(designCost(withDb(1, 20, 1), units)).toBe(7);
  });

  it("the margin is the last traffic step held before the first one missed", () => {
    // Ten servers of 10 ms serve 1,000 rps: from 500 rps the design holds 1.5 times its traffic, not 2.
    const objective: Objective = { minSuccessRatio: 0.99, maxP99Us: 100 * MS };
    expect(trafficMargin(saturationModel(500, 10), { seed: 1, endUs: 60 * SEC, objective })).toBe(1.5);
    // Near its limit it holds only the traffic it was given.
    expect(trafficMargin(saturationModel(950, 10), { seed: 1, endUs: 60 * SEC, objective })).toBe(1);
  });

  it("how far it holds climbs past the margin's ladder, and says the step where it gives way", () => {
    const objective: Objective = { minSuccessRatio: 0.99, maxP99Us: 100 * MS };
    // The same design as the margin: it holds 1.5 times and misses at 2.
    expect(stressTraffic(saturationModel(500, 10), { seed: 1, endUs: 60 * SEC, objective })).toEqual({ holds: 1.5, breaksAt: 2 });
    // From 150 rps the thousand it serves is past 5 times: it holds every step.
    expect(stressTraffic(saturationModel(150, 10), { seed: 1, endUs: 60 * SEC, objective })).toEqual({ holds: 5 });
    expect(STRESS_LADDER.slice(0, MARGIN_LADDER.length)).toEqual([...MARGIN_LADDER]);
  });
});

describe("what is spare", () => {
  /** The saturation design with a database nobody calls. */
  const withLoose = (rps: number, servers: number): Model => {
    const m = structuredClone(saturationModel(rps, servers));
    m.nodes.db = { id: "db", name: "DB", kind: "database", instances: 1, concurrency: 20, queueLimit: 1000, service: { dist: "exp", meanUs: MS }, readReplicas: 0, readRatio: 0.8, contention: 0, coherency: 0 } as Model["nodes"][string];
    return m;
  };
  const codes = (m: Model, sampleUs?: number, skip?: string[]) =>
    surplus(m, simulate(m, { seed: 1, endUs: 20 * SEC, ...(sampleUs ? { sampleUs } : {}) }), skip ? { skip } : {}).map((f) => `${f.code}@${f.node}`);

  it("names a component no request reached, and capacity whose busiest moment used less than a tenth of it", () => {
    // 100 rps of 10 ms keep about one slot busy: of a hundred, that is about 1 %; of ten, about 10 % and more at the peaks.
    expect(codes(withLoose(100, 100), 100 * MS)).toEqual(["noTraffic@db", "idleAtPeak@svc"]);
    expect(codes(withLoose(500, 10), 100 * MS)).toEqual(["noTraffic@db"]);
    const [idle] = surplus(withLoose(100, 100), simulate(withLoose(100, 100), { seed: 1, endUs: 20 * SEC, sampleUs: 100 * MS })).filter((f) => f.code === "idleAtPeak");
    expect(idle!.values.slots).toBe(100);
    expect(idle!.values.usedPct).toBeLessThan(10);
    expect(idle!.values.busy).toBe(Math.round((idle!.values.usedPct! / 100) * 100));
  });

  it("says nothing about what the player may not change, and needs samples to measure the use", () => {
    expect(codes(withLoose(100, 100), 100 * MS, ["db", "svc"])).toEqual([]);
    expect(codes(withLoose(100, 100))).toEqual(["noTraffic@db"]);
  });
});
