import { describe, expect, it } from "vitest";
import { ENGINE_VERSION } from "@strukt/engine";
import { loadModel } from "@strukt/model";
import { knee, breaking, ranking, recoverySec, sameOrder, side, success, type Run, type Side } from "./analysis.ts";
import { EXPERIMENTS, toModel } from "./experiments.ts";
import { RESULTS, THEORY_RESULT, USL_RESULT } from "./index.ts";
import { THEORY_CASES, THEORY_TOLERANCE_PCT, erlangC, md1Wait, mmcWait, mmckBlocked, summarizeTheory } from "./theory.ts";
import { USL_FIT_LEVELS, USL_LEVELS, USL_REPS, engineThroughput, fitUsl, summarizeUsl, uslThroughput } from "./usl.ts";
import { engineRuns } from "./summary.ts";

const run = (ok: number[], arrivals = 100): Run => ({ windows: ok.map((o) => ({ arrivals, ok: o, failed: arrivals - o })), latencyMs: { p50: 1, p99: 2 }, dbReceived: 0 });
/** 30 quiet seconds, then the seconds given, padded to 70. */
const after = (tail: number[]) => run([...Array.from({ length: 30 }, () => 100), ...tail, ...Array.from({ length: 40 - tail.length }, () => tail[tail.length - 1]!)]);
const s = (over: Partial<Side>): Side => ({ p50Ms: [10], p99Ms: [20], success: [1], tailSuccess: [1], recoverySec: [null], dbReceived: [0], ...over });

describe("measuring a run", () => {
  it("counts the share served, over the whole run or a part of it", () => {
    expect(success(run([100, 50, 0, 50]))).toBe(0.5);
    expect(success(run([100, 50, 0, 50]), 2)).toBe(0.25);
  });

  it("times the recovery from the end of the spike, and says when there is none", () => {
    expect(recoverySec(after([100]))).toBe(0);
    expect(recoverySec(after([0, 0, 0, 0, 96, 97, 98]))).toBe(4);
    // Two good seconds are not a recovery.
    expect(recoverySec(after([0, 99, 99, 0, 0]))).toBeNull();
  });

  it("finds where the latency curve bends and where requests start to fail", () => {
    const rows = [100, 200, 300, 400].map((rps, i) => ({ rps, side: s({ p50Ms: [[40, 42, 61, 300][i]!], success: [[1, 1, 1, 0.4][i]!] }) }));
    expect(knee(rows)).toBe(300);
    expect(breaking(rows)).toBe(400);
    expect(knee(rows.slice(0, 2))).toBeNull();
  });
});

describe("ordering the alternatives", () => {
  const back = (sec: number) => s({ recoverySec: [sec, sec + 1, sec], tailSuccess: [1, 1, 1] });
  const never = s({ recoverySec: [null, null, null], tailSuccess: [0, 0, 0] });

  it("puts the ones that come back first, by how fast, and ties the ones that do not", () => {
    expect(ranking([{ id: "a", side: never }, { id: "b", side: back(12) }, { id: "c", side: back(6) }, { id: "d", side: never }])).toEqual([["c"], ["b"], ["a", "d"]]);
  });

  it("ties two alternatives whose recovery is within the spread between runs", () => {
    expect(ranking([{ id: "a", side: back(6) }, { id: "b", side: back(8) }])).toEqual([["a", "b"]]);
  });

  it("does not count a run that reaches 95 % for a moment and ends badly", () => {
    expect(ranking([{ id: "a", side: s({ recoverySec: [5, 5, 5], tailSuccess: [0.2, 0.3, 0.1] }) }])).toEqual([["a"]]);
  });

  it("calls two orders different only when a pair is ranked in opposite ways", () => {
    expect(sameOrder([["a"], ["b"], ["c"]], [["a"], ["b"], ["c"]])).toBe(true);
    expect(sameOrder([["a"], ["b"], ["c"]], [["a", "b"], ["c"]])).toBe(true);
    expect(sameOrder([["a"], ["b"], ["c"]], [["b"], ["a"], ["c"]])).toBe(false);
  });
});

describe("the experiments", () => {
  it("describe systems the engine accepts", () => {
    for (const e of EXPERIMENTS) for (const v of e.variants) expect(loadModel(toModel(v)).ok, `${e.id} ${v.id}`).toBe(true);
  });
});

// The published results must be the ones of the engine in this repository. After an engine change:
// node packages/lab/src/analyze.ts
describe("the published results", () => {
  for (const e of EXPERIMENTS) {
    const published = RESULTS[e.id];

    it(`${e.id}: are of this engine version, and the engine still gives them`, () => {
      expect(published.engineVersion).toBe(ENGINE_VERSION);
      const now = engineRuns(e);
      for (const row of published.rows) expect(side(now[row.id]!), row.id).toEqual(row.engine);
    });

    it(`${e.id}: have a real side for every alternative, with every repetition`, () => {
      expect(published.rows.map((r) => r.id)).toEqual(e.variants.map((v) => v.id));
      for (const row of published.rows) expect(row.real.p50Ms.length, row.id).toBe(e.reps);
    });
  }
});

describe("the database experiment", () => {
  it("recovers the parameters of a curve that follows the law", () => {
    const truth = { perSecondAlone: 1000, contention: 0.05, coherency: 0.001 };
    const fit = fitUsl([1, 4, 16, 64].map((n) => ({ n, perSecond: uslThroughput(truth, n) })));
    expect(fit.perSecondAlone).toBeCloseTo(1000, 3);
    expect(fit.contention).toBeCloseTo(0.05, 6);
    expect(fit.coherency).toBeCloseTo(0.001, 7);
  });

  it("never fits a negative contention or coherency", () => {
    // Throughput that grows faster than the number of clients.
    const fit = fitUsl([{ n: 1, perSecond: 100 }, { n: 2, perSecond: 230 }, { n: 4, perSecond: 500 }, { n: 8, perSecond: 1100 }]);
    expect(fit.contention).toBe(0);
    expect(fit.coherency).toBe(0);
  });

  it("says the engine agrees when the real side follows the law, and that it does not when one level is far off", () => {
    const truth = { perSecondAlone: 1000, contention: 0.05, coherency: 0.001 };
    const meta = { measured: { from: "2026-01-01", to: "2026-01-01" }, environment: { docker: "", postgres: "" } };
    const real = Object.fromEntries(USL_LEVELS.map((n) => [n, [uslThroughput(truth, n)]]));
    expect(summarizeUsl(real, meta, "x").agrees).toBe(true);
    const off = USL_LEVELS.find((n) => !USL_FIT_LEVELS.includes(n))!;
    expect(summarizeUsl({ ...real, [off]: [uslThroughput(truth, off) * 1.4] }, meta, "x").agrees).toBe(false);
  });

  it("the published result is of this engine version, and the engine still gives it", () => {
    expect(USL_RESULT.engineVersion).toBe(ENGINE_VERSION);
    expect(USL_RESULT.rows.map((r) => r.n)).toEqual(USL_LEVELS);
    for (const row of USL_RESULT.rows) {
      expect(row.real.length, `clients ${row.n}`).toBe(USL_REPS);
      expect(engineThroughput(USL_RESULT.fit, row.n), `clients ${row.n}`).toBe(row.engine);
    }
  });
});

describe("the engine against queueing theory", () => {
  it("has formulas that agree with the cases known by hand", () => {
    // One slot: an arrival waits as often as the slot is busy, and M/M/1 waits rho S / (1 - rho).
    expect(erlangC(0.8, 1)).toBeCloseTo(0.8, 12);
    expect(mmcWait(80, 1, 0.01)).toBeCloseTo((0.8 * 0.01) / 0.2, 12);
    // A fixed service time waits half as long as an exponential one with the same mean.
    expect(md1Wait(80, 0.01)).toBeCloseTo(mmcWait(80, 1, 0.01) / 2, 12);
    // No queue and one slot is Erlang B with one server: a / (1 + a).
    expect(mmckBlocked(100, 1, 0, 0.01)).toBeCloseTo(0.5, 12);
    // The textbook value: 10 slots at 80 % wait with a chance of about 41 %.
    expect(erlangC(8, 10)).toBeCloseTo(0.409, 3);
  });

  it("the published result is of this engine version, and the engine still gives it", () => {
    expect(THEORY_RESULT.engineVersion).toBe(ENGINE_VERSION);
    expect(THEORY_RESULT.rows.map((r) => [r.family, r.load])).toEqual(THEORY_CASES.map((c) => [c.family, c.load]));
    expect(summarizeTheory(ENGINE_VERSION)).toEqual(THEORY_RESULT);
  });

  it("agrees within the tolerance set before running it, in every case", () => {
    expect(THEORY_RESULT.agrees).toBe(true);
    for (const r of THEORY_RESULT.rows) expect(Math.abs(r.errorPct), `${r.family} ${r.load}`).toBeLessThanOrEqual(THEORY_TOLERANCE_PCT);
  });
});
