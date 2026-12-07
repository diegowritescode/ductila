/*
 * The break point of a run: which component gave way first, when, and which ones gave way after it.
 *
 * Read from the samples the engine takes every `sampleUs` (busy slots, queue, slots, calls received and
 * turned away, and since engine 0.9.1 the component's own calls that timed out and its retries); nothing is
 * simulated again. A component gives way when it turns calls away, or when every slot stays busy while its
 * queue keeps growing, for long enough (`HOLD_US`): a queue that comes and goes is waiting, not giving way. A
 * caller whose calls start timing out has waited on something slow: that is part of the cascade, and the origin
 * only when nothing gave way. Results are codes and numbers, never prose (ADR-012).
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
  /** The zone that fault hit, when it hit a whole zone and not the component alone. */
  faultZone?: string;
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
  /** How long every slot must stay busy, with the queue growing, before a saturation is seen. Default: half a second. */
  sustainUs?: number;
  /**
   * How long a saturation must then last, from its start, to count: every slot still busy, unless it turns
   * calls away or the run ends first. A queue that clears sooner came and went. Default: `HOLD_US`.
   */
  holdUs?: number;
  /** The faults of the run, to say which component a fault touched. */
  faults?: readonly Fault[];
}

const FAILING_SHARE = 0.01;
const SEC = 1_000_000;
/**
 * How long a saturation must last to count as a break. A server that takes one request at a time fills up
 * for a moment whenever two arrive close together, with capacity to spare (Heroku 2013): that is waiting, not
 * giving way.
 */
export const HOLD_US = 3 * SEC;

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
  /** Each component's first timed-out call from sample `from` on. */
  let timingOut: (from: number) => BreakEvent[] = () => [];
  if (samples.length > 0 && run.sampleUs > 0) {
    const sustain = Math.max(1, Math.round((opts.sustainUs ?? SEC / 2) / run.sampleUs));
    const hold = Math.max(sustain, Math.round((opts.holdUs ?? HOLD_US) / run.sampleUs));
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
    // Engines before 0.9.1 do not count timeouts per sample: their runs simply have no such events. The
    // clients' own timeouts are requests failing, which `failingFromUs` already says.
    timingOut = (from) => run.nodes.flatMap((n, i) => {
      if (model.nodes[n.id]?.kind === "source") return [];
      let k0 = -1;
      for (let k = Math.max(0, from); k < samples.length && k0 < 0; k++) if ((samples[k]![i]!.timeouts ?? 0) > 0) k0 = k;
      return k0 < 0 ? [] : [{ node: n.id, cause: "timingOut" as const, atUs: at(k0), values: { timeouts: sum(k0, i, (s) => s.timeouts), retries: sum(k0, i, (s) => s.retries) } }];
    });
    run.nodes.forEach((n, i) => {
      let found: BreakEvent | undefined;
      // A saturation seen, not yet held, and the sample its streak started at.
      let seen: BreakEvent | undefined;
      let seenFrom = 0;
      let streak = 0;
      for (let k = 0; k < samples.length && !found; k++) {
        const s = samples[k]![i]!;
        if (s.rejected > 0) {
          // A saturation that ends in turning calls away gave way where it began.
          found = seen ?? { node: n.id, cause: "rejecting", atUs: at(k), values: { rejected: sum(k, i, (x) => x.rejected) } };
          break;
        }
        const full = Number.isFinite(s.servers) && s.servers > 0 && s.busy >= s.servers;
        streak = full ? streak + 1 : 0;
        // A slot came free before the saturation held: a queue that came and went, not a break.
        if (!full) { seen = undefined; continue; }
        if (!seen && streak >= sustain) {
          const start = k - sustain + 1;
          const grew = backlog(k, i) > backlog(start, i) && backlog(k, i) > 0;
          if (grew) { seen = { node: n.id, cause: "saturated", atUs: at(start), values: { servers: s.servers, queued: backlog(k, i) } }; seenFrom = start; }
        }
        if (seen && k - seenFrom + 1 >= hold) found = seen;
      }
      // Still full when the run ended.
      found ??= seen;
      if (found) events.push(found);
    });
  }

  const withFault = (e: BreakEvent): BreakEvent => {
    const node = model.nodes[e.node];
    const fault = (opts.faults ?? []).find((f) => (f.node === e.node || (f.group !== undefined && node?.group === f.group)) && f.atUs <= e.atUs);
    return fault ? { ...e, fault: fault.kind, ...(fault.group !== undefined ? { faultZone: fault.group } : {}) } : e;
  };
  // Ties go to the component deeper in the chain: callers fill up, and give up, because what they call did.
  const depth = depths(model);
  const order = (a: BreakEvent, b: BreakEvent) => a.atUs - b.atUs || (depth.get(b.node) ?? 0) - (depth.get(a.node) ?? 0) || (a.node < b.node ? -1 : a.node > b.node ? 1 : 0);
  events.sort(order);
  // Timeouts alone make an origin only when requests failed and nothing filled up or turned calls away.
  const origin = events[0] ?? (failingFromUs !== undefined ? timingOut(0).sort(order)[0] : undefined);
  if (!origin) return failingFromUs === undefined ? null : { spread: [], failingFromUs };
  const near = connected(model, origin.node);
  // Each other component once, by what it did first from the origin on. A call that timed out long before,
  // in a calm moment, does not hide the ones that time out in the cascade.
  const first = new Map<string, BreakEvent>();
  for (const e of [...events, ...timingOut(Math.round(origin.atUs / run.sampleUs) - 1)].sort(order)) {
    if (e.node === origin.node || !near.has(e.node) || order(origin, e) > 0 || first.has(e.node)) continue;
    first.set(e.node, e);
  }
  const spread = [...first.values()].sort(order).map(withFault);
  return { origin: withFault(origin), spread, ...(failingFromUs !== undefined ? { failingFromUs } : {}) };
}
