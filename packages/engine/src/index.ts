import type { Model } from "@strukt/model";
import { compile } from "./compile.ts";
import { run, type RunOptions, type RunResult } from "./engine.ts";

export { compile, CompileError, type Compiled, type CompileErrorCode } from "./compile.ts";
export { run, ENGINE_VERSION, type Fault, type RunOptions, type RunResult, type WindowStats, type NodeTotals, type NodeSample } from "./engine.ts";

/** Compiles and runs a validated model. */
export function simulate(model: Model, opts: RunOptions): RunResult {
  return run(compile(model), opts);
}
