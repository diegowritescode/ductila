"use client";
import { useMemo } from "react";
import { loadModel } from "@strukt/model";
import { breakPoint, diagnose, findingsAt, type BreakPoint, type Diagnosis, type Finding } from "@strukt/report";
import type { CheckResult, Scenario } from "@strukt/scenarios";

/** The break as the views draw it (06, section 5): its origin and the components the cascade reached, each with when. */
export interface Fracture { origin: { node: string; atUs: number }; spread: { node: string; atUs: number }[] }

/** The replay of the break after a run (06, section 5): from a second before it to the end of the collapse, in ticks. */
export function encoreTicks(bp: BreakPoint | null, sampleUs: number): { from: number; to: number } | null {
  if (!bp?.origin || sampleUs <= 0) return null;
  const tickAt = (us: number) => Math.max(0, Math.round(us / sampleUs) - 1);
  return { from: tickAt(bp.origin.atUs - 1_000_000), to: tickAt(bp.origin.atUs + 6_000_000) };
}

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

/** Why the first component gave way, in figures from the same run (10, idea 1). Nothing when there is no break to explain. */
export function useDiagnosis(result: CheckResult | null, design: unknown, bp: BreakPoint | null): Diagnosis | null {
  return useMemo(() => {
    const run = result?.run;
    if (!bp?.origin || !run) return null;
    const m = loadModel(design);
    return m.ok ? diagnose(m.model, run, bp) : null;
  }, [result, design, bp]);
}

/** A finding of the review shown at the break, with the component or the two ends of the connection it is about. */
export interface ReviewAtBreak { f: Finding; at: string[] }
/** The most findings shown at the break: the rest stay in the design review. */
const REVIEW_SHOWN = 4;
/** The diagnosis already gives these in figures measured on the run. */
const SAID_BY_DIAGNOSIS = new Set<string>(["overloadAtPeak", "littleHeadroom"]);

/**
 * What the design review says about the component where the run gave way and its connections (10, idea 2), shown
 * with the break rather than folded away. The other findings stay in the design review.
 */
export function useBreakReview(design: unknown, bp: BreakPoint | null, why: Diagnosis | null): ReviewAtBreak[] {
  return useMemo(() => {
    if (!bp?.origin) return [];
    const m = loadModel(design);
    if (!m.ok) return [];
    const model = m.model;
    return findingsAt(model, bp.origin.node)
      .filter((f) => !(why && SAID_BY_DIAGNOSIS.has(f.code)))
      .slice(0, REVIEW_SHOWN)
      .map((f) => {
        const e = f.edge !== undefined ? model.edges[f.edge] : undefined;
        return { f, at: f.node !== undefined ? [f.node] : e ? [e.from, e.to] : [] };
      });
  }, [design, bp, why]);
}
