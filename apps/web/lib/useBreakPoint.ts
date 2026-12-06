"use client";
import { useMemo } from "react";
import { loadModel } from "@strukt/model";
import { breakPoint, type BreakPoint } from "@strukt/report";
import type { CheckResult, Scenario } from "@strukt/scenarios";

/**
 * Where a run gave way first, and what gave way after it (06, section 4). A level that passed shows nothing;
 * a sandbox has nothing to fail, so it shows any break. `show` false shows nothing, as on the E-12 study's
 * level, which stays as it was while the study runs.
 */
export function useBreakPoint(result: CheckResult | null, design: unknown, scenario: Scenario | null, show = true): BreakPoint | null {
  return useMemo(() => {
    const run = result?.run;
    if (!show || !run || !result || !scenario || (result.pass && scenario.kind !== "sandbox")) return null;
    const m = loadModel(design);
    if (!m.ok) return null;
    const faults = scenario.run.faults.map((f) => ({ ...(f.group !== undefined ? { group: f.group } : { node: f.node! }), kind: f.kind, atUs: f.atUs, untilUs: f.untilUs }));
    return breakPoint(m.model, run, { faults });
  }, [result, design, scenario, show]);
}
