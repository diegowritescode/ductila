import saturationJson from "../results/saturation.json" with { type: "json" };
import retryStormJson from "../results/retry-storm.json" with { type: "json" };
import uslJson from "../results/usl.json" with { type: "json" };
import theoryJson from "../results/theory.json" with { type: "json" };
import type { Summary } from "./summary.ts";
import type { UslSummary } from "./usl.ts";
import type { TheorySummary } from "./theory.ts";

export { EXPERIMENTS, saturation, retryStorm, toModel, DB_CAPACITY_RPS, SPIKE, RETRY_POLICIES, type Experiment, type Variant, type Component, type Policy } from "./experiments.ts";
export { median, type Side, type Run } from "./analysis.ts";
export { summarize, engineRuns, type Summary, type Row } from "./summary.ts";

/** The published results: the real runs as measured, and the engine's side on the version named inside. */
export const RESULTS: Record<Summary["experiment"], Summary> = { saturation: saturationJson as Summary, "retry-storm": retryStormJson as Summary };

export { USL_LEVELS, USL_FIT_LEVELS, USL_TOLERANCE_PCT, USL_RUN_SEC, USL_SCALE, fitUsl, uslThroughput, engineThroughput, summarizeUsl, type UslSummary, type UslRow, type UslFit } from "./usl.ts";
/** The database experiment: a real PostgreSQL against the law the engine uses for contention. */
export const USL_RESULT = uslJson as UslSummary;
export { THEORY_CASES, THEORY_SEEDS, THEORY_RUN_SEC, THEORY_SYSTEMS, THEORY_TOLERANCE_PCT, erlangC, mmcWait, md1Wait, mmckBlocked, theoryRow, summarizeTheory, type TheorySummary, type TheoryRow, type TheoryCase, type TheoryFamily } from "./theory.ts";
/** The engine against queueing theory, on the version named inside. */
export const THEORY_RESULT = theoryJson as TheorySummary;
/** Every published summary, by the name it is served under. */
export const PUBLISHED: Record<string, unknown> = { ...RESULTS, usl: USL_RESULT, theory: THEORY_RESULT };
