/*
 * An objective says what "it held" means for a run. Results are codes and numbers,
 * never prose, so any interface language can present them (ADR-012).
 */
import type { RunResult } from "@strukt/engine";

export interface Objective {
  /** Minimum share of requests that must succeed, measured over the window below. */
  minSuccessRatio?: number | undefined;
  /** Window for the success ratio, by request arrival second. Default: the whole run. */
  fromUs?: number | undefined;
  toUs?: number | undefined;
  /** Maximum p99 latency of successful requests over the whole run. */
  maxP99Us?: number | undefined;
  /** Upper limit of rejected calls or dropped messages per node id, over the whole run. */
  maxRejectedAt?: Record<string, number> | undefined;
}

export type CheckCode = "successRatio" | "p99" | "rejectedAt";

export interface Check { code: CheckCode; pass: boolean; value: number; limit: number; node?: string }

export interface Evaluation { pass: boolean; checks: Check[] }

/** Share of successful requests among those that arrived in [fromUs, toUs). 1 when nothing arrived. */
export function successRatio(r: RunResult, fromUs = 0, toUs = r.endUs): number {
  const first = Math.max(0, Math.floor(fromUs / r.windowUs));
  const last = Math.min(r.windows.length, Math.ceil(toUs / r.windowUs));
  let ok = 0;
  let arrivals = 0;
  for (let i = first; i < last; i++) {
    ok += r.windows[i]!.ok;
    arrivals += r.windows[i]!.arrivals;
  }
  return arrivals === 0 ? 1 : Math.min(1, ok / arrivals);
}

export function evaluate(r: RunResult, objective: Objective): Evaluation {
  const checks: Check[] = [];
  if (objective.minSuccessRatio !== undefined) {
    const value = successRatio(r, objective.fromUs, objective.toUs);
    checks.push({ code: "successRatio", pass: value >= objective.minSuccessRatio, value, limit: objective.minSuccessRatio });
  }
  if (objective.maxP99Us !== undefined) {
    const value = r.latency.p99Us;
    checks.push({ code: "p99", pass: r.ok > 0 && value <= objective.maxP99Us, value, limit: objective.maxP99Us });
  }
  if (objective.maxRejectedAt !== undefined) {
    for (const id of Object.keys(objective.maxRejectedAt).sort()) {
      const limit = objective.maxRejectedAt[id]!;
      const node = r.nodes.find((n) => n.id === id);
      // A node that is no longer in the design cannot meet a limit set on it.
      const value = node ? node.rejected : Infinity;
      checks.push({ code: "rejectedAt", pass: value <= limit, value, limit, node: id });
    }
  }
  return { pass: checks.every((c) => c.pass), checks };
}
