import type { Model } from "@strukt/model";
import { compile } from "./compile.ts";
import { run, ENGINE_VERSION, type RunOptions, type RunResult } from "./engine.ts";

export { compile, CompileError, type Compiled, type CompileErrorCode } from "./compile.ts";
export { run, ENGINE_VERSION, type Fault, type RunOptions, type RunResult, type WindowStats, type NodeTotals, type NodeSample } from "./engine.ts";

/** Compiles and runs a validated model. */
export function simulate(model: Model, opts: RunOptions): RunResult {
  return run(compile(model), opts);
}

/** One version of the engine. Replays run on the version that made them (ADR-008). */
export interface Engine { version: string; simulate: (model: Model, opts: RunOptions) => RunResult }

/** The engine built from this source. */
export const CURRENT_ENGINE: Engine = { version: ENGINE_VERSION, simulate };
