/*
 * A against B on common random numbers (ADR-004): both designs run on the same
 * seeds, so arrivals and per-request draws line up and the difference reflects
 * the design rather than luck. The output is comparative first; absolute
 * figures come with the seeds and engine version that produced them (ADR-015).
 */
import { simulate, ENGINE_VERSION, type Fault, type RunResult } from "@strukt/engine";
import type { Model } from "@strukt/model";
import { evaluate, successRatio, type Evaluation, type Objective } from "./objective.ts";

export interface CompareOptions {
  seeds: number[];
  endUs: number;
  faults?: Fault[];
  objective: Objective;
}

export interface SideSummary {
  /** Runs that met the objective. */
  passes: number;
  /** Mean over seeds. */
  successRatio: number;
  p50Us: number;
  p99Us: number;
  perSeed: { seed: number; fingerprint: string; successRatio: number; p99Us: number; evaluation: Evaluation }[];
}

export type Verdict = "aBetter" | "bBetter" | "noClearDifference";

export interface Comparison {
  engineVersion: string;
  seeds: number[];
  a: SideSummary;
  b: SideSummary;
  /** Paired differences, B minus A, per seed. */
  successRatioDiff: number[];
  p99DiffUs: number[];
  /** Seeds on which each side was strictly better on the deciding metric. */
  aWins: number;
  bWins: number;
  /** Which metric decided: objective passes first, then success ratio, then p99. */
  decidedBy: "objective" | "successRatio" | "p99" | "none";
  verdict: Verdict;
}

const mean = (xs: number[]): number => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

function summarize(runs: RunResult[], seeds: number[], objective: Objective, model: Model): SideSummary {
  const perSeed = runs.map((r, i) => ({
    seed: seeds[i]!, fingerprint: r.fingerprint, successRatio: successRatio(r, objective.fromUs, objective.toUs), p99Us: r.latency.p99Us, evaluation: evaluate(r, objective, model),
  }));
  return {
    passes: perSeed.filter((s) => s.evaluation.pass).length,
    successRatio: mean(perSeed.map((s) => s.successRatio)),
    p50Us: mean(runs.map((r) => r.latency.p50Us)),
    p99Us: mean(perSeed.map((s) => s.p99Us)),
    perSeed,
  };
}

/** A difference in success ratio below this is treated as a tie on that seed. */
const RATIO_TIE = 0.005;
/** A relative p99 difference below this is treated as a tie on that seed. */
const P99_TIE = 0.05;
/** Share of seeds one side must win to be called better. */
const CLEAR_MAJORITY = 0.8;

export function compare(a: Model, b: Model, opts: CompareOptions): Comparison {
  if (opts.seeds.length === 0) throw new Error("compare needs at least one seed");
  const runOpts = (seed: number) => ({ seed, endUs: opts.endUs, ...(opts.faults ? { faults: opts.faults } : {}) });
  const runsA = opts.seeds.map((seed) => simulate(a, runOpts(seed)));
  const runsB = opts.seeds.map((seed) => simulate(b, runOpts(seed)));
  const sa = summarize(runsA, opts.seeds, opts.objective, a);
  const sb = summarize(runsB, opts.seeds, opts.objective, b);
  const n = opts.seeds.length;

  const successRatioDiff = sa.perSeed.map((x, i) => sb.perSeed[i]!.successRatio - x.successRatio);
  const p99DiffUs = sa.perSeed.map((x, i) => sb.perSeed[i]!.p99Us - x.p99Us);

  // Per seed, the first metric that separates the two sides decides that seed.
  let aWins = 0, bWins = 0;
  const used = { objective: 0, successRatio: 0, p99: 0 };
  for (let i = 0; i < n; i++) {
    const pa = sa.perSeed[i]!, pb = sb.perSeed[i]!;
    let d = 0;
    if (pa.evaluation.pass !== pb.evaluation.pass) {
      d = pb.evaluation.pass ? 1 : -1;
      used.objective++;
    } else if (Math.abs(successRatioDiff[i]!) > RATIO_TIE) {
      d = successRatioDiff[i]! > 0 ? 1 : -1;
      used.successRatio++;
    } else if (pa.p99Us > 0 && pb.p99Us > 0 && Math.abs(p99DiffUs[i]!) / Math.max(pa.p99Us, pb.p99Us) > P99_TIE) {
      d = p99DiffUs[i]! < 0 ? 1 : -1;
      used.p99++;
    }
    if (d > 0) bWins++;
    else if (d < 0) aWins++;
  }
  const verdict: Verdict = bWins >= CLEAR_MAJORITY * n && aWins === 0 ? "bBetter" : aWins >= CLEAR_MAJORITY * n && bWins === 0 ? "aBetter" : "noClearDifference";
  const decidedBy = verdict === "noClearDifference" ? "none" : used.objective >= used.successRatio && used.objective >= used.p99 ? "objective" : used.successRatio >= used.p99 ? "successRatio" : "p99";
  return { engineVersion: ENGINE_VERSION, seeds: opts.seeds, a: sa, b: sb, successRatioDiff, p99DiffUs, aWins, bWins, decidedBy, verdict };
}
