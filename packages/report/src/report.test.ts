import { describe, expect, it } from "vitest";
import { simulate } from "@strukt/engine";
import { MS, SEC, retryStormModel, saturationModel } from "@strukt/engine/testkit";
import { compare, evaluate, planVariations, scaleService, scaleTraffic, sensitivity, successRatio, type Objective } from "./index.ts";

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
