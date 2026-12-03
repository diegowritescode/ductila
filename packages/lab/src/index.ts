import saturationJson from "../results/saturation.json" with { type: "json" };
import retryStormJson from "../results/retry-storm.json" with { type: "json" };
import type { Summary } from "./summary.ts";

export { EXPERIMENTS, saturation, retryStorm, toModel, DB_CAPACITY_RPS, SPIKE, RETRY_POLICIES, type Experiment, type Variant, type Component, type Policy } from "./experiments.ts";
export { median, type Side, type Run } from "./analysis.ts";
export { summarize, engineRuns, type Summary, type Row } from "./summary.ts";

/** The published results: the real runs as measured, and the engine's side on the version named inside. */
export const RESULTS: Record<Summary["experiment"], Summary> = { saturation: saturationJson as Summary, "retry-storm": retryStormJson as Summary };
