/*
 * The break point of a run: which component gave way first, when, and which ones gave way after it.
 *
 * Read from the samples the engine takes every `sampleUs` (busy slots, queue, slots, calls received and
 * turned away, and since engine 0.9.1 the component's own calls that timed out and its retries); nothing is
 * simulated again. A component gives way when it turns calls away, or when every slot stays busy while its
 * queue keeps growing. A caller whose calls start timing out has waited on something slow: that is part of
 * the cascade, and the origin only when nothing gave way. Results are codes and numbers, never prose (ADR-012).
 *
 * It says where the trouble started, not who is to blame: a component can fill up because something
 * behind it is slow, and the slow one may never fill up. The phrase built from it says what happened,
 * in order; the findings and the hints say why.
 */
import type { Fault, RunResult } from "@strukt/engine";
import type { Model } from "@strukt/model";

export type BreakCause =
  | "saturated" // every slot stayed busy and the queue kept growing
  | "rejecting" // calls or messages were turned away: queue full, node down, rate limit
  | "timingOut"; // its own calls started timing out: it waited on something slow or gone, and maybe retried

export interface BreakEvent {
  node: string;
  cause: BreakCause;
  /** When it gave way: the start of the streak for a saturation, the first rejection otherwise. */
  atUs: number;
  /** A fault of the run that touched this component at or before `atUs`. */
  fault?: Fault["kind"];
  /**
   * saturated: slots, and the queue at the end of the streak. rejecting: calls turned away in the first second.
   * timingOut: its calls that timed out, and its retries, in the first second.
   */
  values: Record<string, number>;
}

export interface BreakPoint {
  /**
   * The first component to fill up or turn calls away; when none did but requests failed, the first whose calls
   * timed out. Absent when requests failed and none of that happened.
   */
  origin?: BreakEvent;
  /** Components connected to the origin that gave way, or whose calls started timing out, after it, in order of time. */
  spread: BreakEvent[];
  /** Start of the first second in which more than 1 % of the requests that arrived failed. */
  failingFromUs?: number;
}

export interface BreakPointOptions {
  /** How long every slot must stay busy before it counts as a saturation. Default: half a second. */
  sustainUs?: number;
  /** The faults of the run, to say which component a fault touched. */
  faults?: readonly Fault[];
}

const FAILING_SHARE = 0.01;
const SEC = 1_000_000;

/** Longest path from a component nobody calls, so a callee is deeper than its callers. Nodes on a cycle get their first depth. */
function depths(model: Model): Map<string, number> {
  const callers = new Map<string, string[]>();
  for (const e of Object.values(model.edges)) callers.set(e.to, [...(callers.get(e.to) ?? []), e.from]);
  const out = new Map<string, number>();
  const visit = (id: string, seen: Set<string>): number => {
    const known = out.get(id);
    if (known !== undefined) return known;
    if (seen.has(id)) return 0;
    seen.add(id);
    const d = Math.max(-1, ...(callers.get(id) ?? []).map((c) => visit(c, seen))) + 1;
    out.set(id, d);
    return d;
  };
  for (const id of Object.keys(model.nodes).sort()) visit(id, new Set());
  return out;
}

/** Ids connected to `from` by any connection, in either direction. */
function connected(model: Model, from: string): Set<string> {
  const near = new Map<string, string[]>();
  for (const e of Object.values(model.edges)) {
    near.set(e.from, [...(near.get(e.from) ?? []), e.to]);
    near.set(e.to, [...(near.get(e.to) ?? []), e.from]);
  }
  const seen = new Set([from]);
  const todo = [from];
  while (todo.length) for (const n of near.get(todo.pop()!) ?? []) if (!seen.has(n)) { seen.add(n); todo.push(n); }
  return seen;
}

export function breakPoint(model: Model, run: RunResult, opts: BreakPointOptions = {}): BreakPoint | null {
  let failingFromUs: number | undefined;
  for (let i = 0; i < run.windows.length; i++) {
    const w = run.windows[i]!;
    if (w.arrivals > 0 && w.failed / w.arrivals > FAILING_SHARE) { failingFromUs = i * run.windowUs; break; }
  }

  const samples = run.samples;
  const events: BreakEvent[] = [];
  const soft: BreakEvent[] = [];
  if (samples.length > 0 && run.sampleUs > 0) {
    const sustain = Math.max(1, Math.round((opts.sustainUs ?? SEC / 2) / run.sampleUs));
    const index = new Map(run.nodes.map((n, i) => [n.id, i]));
    // A component that takes its work from a queue keeps its backlog in the queue, not in itself.
    const feeding = new Map<number, number[]>();
    for (const e of Object.values(model.edges)) {
      if (model.nodes[e.from]?.kind !== "queue") continue;
      const to = index.get(e.to), from = index.get(e.from);
      if (to !== undefined && from !== undefined) feeding.set(to, [...(feeding.get(to) ?? []), from]);
    }
    const backlog = (k: number, i: number): number => samples[k]![i]!.queued + (feeding.get(i) ?? []).reduce((s, q) => s + samples[k]![q]!.queued, 0);
    const at = (k: number): number => (k + 1) * run.sampleUs; // sample k is taken at the end of its interval

    const perSecond = Math.max(1, Math.round(SEC / run.sampleUs));
    const sum = (k: number, i: number, f: (s: RunResult["samples"][number][number]) => number): number =>
      samples.slice(k, k + perSecond).reduce((total, row) => total + (f(row[i]!) || 0), 0);
    run.nodes.forEach((n, i) => {
      // Engines before 0.9.1 do not count timeouts per sample: their runs simply have no such events. The
      // clients' own timeouts are requests failing, which `failingFromUs` already says.
      const k0 = model.nodes[n.id]?.kind === "source" ? -1 : samples.findIndex((row) => (row[i]!.timeouts ?? 0) > 0);
      if (k0 >= 0) soft.push({ node: n.id, cause: "timingOut", atUs: at(k0), values: { timeouts: sum(k0, i, (s) => s.timeouts), retries: sum(k0, i, (s) => s.retries) } });
      let found: BreakEvent | undefined;
      let streak = 0;
      for (let k = 0; k < samples.length && !found; k++) {
        const s = samples[k]![i]!;
        if (s.rejected > 0) {
          found = { node: n.id, cause: "rejecting", atUs: at(k), values: { rejected: sum(k, i, (x) => x.rejected) } };
          break;
        }
        const full = Number.isFinite(s.servers) && s.servers > 0 && s.busy >= s.servers;
        streak = full ? streak + 1 : 0;
        if (streak >= sustain) {
          const start = k - sustain + 1;
          const grew = backlog(k, i) > backlog(start, i) && backlog(k, i) > 0;
          if (grew) found = { node: n.id, cause: "saturated", atUs: at(start), values: { servers: s.servers, queued: backlog(k, i) } };
        }
      }
      if (found) events.push(found);
    });
  }

  const withFault = (e: BreakEvent): BreakEvent => {
    const node = model.nodes[e.node];
    const fault = (opts.faults ?? []).find((f) => (f.node === e.node || (f.group !== undefined && node?.group === f.group)) && f.atUs <= e.atUs);
    return fault ? { ...e, fault: fault.kind } : e;
  };
  // Ties go to the component deeper in the chain: callers fill up, and give up, because what they call did.
  const depth = depths(model);
  const order = (a: BreakEvent, b: BreakEvent) => a.atUs - b.atUs || (depth.get(b.node) ?? 0) - (depth.get(a.node) ?? 0) || (a.node < b.node ? -1 : a.node > b.node ? 1 : 0);
  events.sort(order);
  soft.sort(order);
  // Timeouts alone make an origin only when requests failed and nothing filled up or turned calls away.
  const origin = events[0] ?? (failingFromUs !== undefined ? soft[0] : undefined);
  if (!origin) return failingFromUs === undefined ? null : { spread: [], failingFromUs };
  const near = connected(model, origin.node);
  // Each other component once, by what it did first from the origin on.
  const first = new Map<string, BreakEvent>();
  for (const e of [...events, ...soft].sort(order)) {
    if (e.node === origin.node || !near.has(e.node) || order(origin, e) > 0 || first.has(e.node)) continue;
    first.set(e.node, e);
  }
  const spread = [...first.values()].sort(order).map(withFault);
  return { origin: withFault(origin), spread, ...(failingFromUs !== undefined ? { failingFromUs } : {}) };
}
