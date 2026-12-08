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
  /**
   * More success-ratio checks, each over its own window. For example: some loss is accepted
   * during a spike, but after it the system must serve nearly everything again.
   */
  windows?: readonly SuccessWindow[] | undefined;
  /** Maximum p99 latency of successful requests over the whole run. */
  maxP99Us?: number | undefined;
  /** Upper limit of rejected calls or dropped messages per node id, over the whole run. */
  maxRejectedAt?: Record<string, number> | undefined;
  /**
   * Upper limit of messages a queue threw away and kept nowhere, per queue id, over the whole run: their only
   * delivery failed. A dead letter is kept, so it does not count. Engines before 0.9.2 did not count them.
   */
  maxLostAt?: Record<string, number> | undefined;
  /**
   * Upper limit of the share of requests answered without an optional call, over the whole run: degrading is better
   * than failing, but an answer that always goes without the call is not the product. Engines before 0.10.0 did not
   * count them.
   */
  maxDegradedRatio?: number | undefined;
  /**
   * Upper limit of side effects done again for a request that already had them, on all components together: a
   * customer charged twice. Engines before 0.10.0 did not count them.
   */
  maxDuplicates?: number | undefined;
}

export interface SuccessWindow { minSuccessRatio: number; fromUs?: number | undefined; toUs?: number | undefined }

export type CheckCode = "successRatio" | "p99" | "rejectedAt" | "lostAt" | "degraded" | "duplicates";

export interface Check {
  code: CheckCode; pass: boolean; value: number; limit: number; node?: string;
  /** For a success ratio measured over part of the run: the window. Absent when it covers the whole run. */
  fromUs?: number; toUs?: number;
}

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
  const ratio = (w: SuccessWindow) => {
    const value = successRatio(r, w.fromUs, w.toUs);
    const partial = (w.fromUs ?? 0) > 0 || (w.toUs ?? r.endUs) < r.endUs;
    checks.push({ code: "successRatio", pass: value >= w.minSuccessRatio, value, limit: w.minSuccessRatio, ...(partial ? { fromUs: w.fromUs ?? 0, toUs: Math.min(w.toUs ?? r.endUs, r.endUs) } : {}) });
  };
  if (objective.minSuccessRatio !== undefined) ratio({ minSuccessRatio: objective.minSuccessRatio, fromUs: objective.fromUs, toUs: objective.toUs });
  for (const w of objective.windows ?? []) ratio(w);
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
  if (objective.maxLostAt !== undefined) {
    for (const id of Object.keys(objective.maxLostAt).sort()) {
      const limit = objective.maxLostAt[id]!;
      const node = r.nodes.find((n) => n.id === id);
      const value = node ? (node.lost ?? 0) : Infinity;
      checks.push({ code: "lostAt", pass: value <= limit, value, limit, node: id });
    }
  }
  if (objective.maxDegradedRatio !== undefined) {
    const value = r.requests === 0 ? 0 : (r.degraded ?? 0) / r.requests;
    checks.push({ code: "degraded", pass: value <= objective.maxDegradedRatio, value, limit: objective.maxDegradedRatio });
  }
  if (objective.maxDuplicates !== undefined) {
    const value = r.nodes.reduce((t, n) => t + (n.duplicates ?? 0), 0);
    checks.push({ code: "duplicates", pass: value <= objective.maxDuplicates, value, limit: objective.maxDuplicates });
  }
  return { pass: checks.every((c) => c.pass), checks };
}
