/*
 * Auditing a scenario before it ships (10, idea 15): whether it is fair, whether the usual tricks fail, and whether
 * its case tells the run. The tricks are the ones that passed live exercises before the judge refused them: a faster
 * component, a call or a component taken away, a component turned into another kind, fewer requests making a call,
 * a kinder world, less traffic, more capacity than the level allows. Some are aimed at our solution instead, since
 * they undo what it adds: work handed off and never done (a queue of one message, a worker too slow to catch up, the
 * call handed straight to its callee with nothing to hold it) and a cache that answers for work that has to happen.
 * Each one must not pass. Codes and numbers, never prose (ADR-012): the internal page and `pnpm scenario:audit` show
 * them.
 */
import { loadModel, type Model } from "@strukt/model";
import { breakPoint } from "@strukt/report";
import { checkSubmission, engineFaults, solutionDocument, verifyScenario, type CheckResult, type ViolationCode } from "./check.ts";
import { applyPatches } from "./patch.ts";
import type { Patch, Scenario } from "./schema.ts";

export type TrapCode = "faster" | "removeCall" | "removeNode" | "otherKind" | "share" | "kinderWorld" | "lessTraffic" | "bigger" | "optional" | "async" | "calmerClient" | "tinyQueue" | "slowWorker" | "directAsync" | "cacheInFront";
export interface Trap { code: TrapCode; node?: string; edge?: string; patches: Patch[] }
/** A trap and what the judge said: `passed` is a hole. */
export interface TrapResult { code: TrapCode; node?: string; edge?: string; passed: boolean; refusedBy: ViolationCode[] }

export type MomentKind = "start" | "end" | "phase" | "fault" | "faultEnds" | "warm" | "window" | "break" | "spread" | "failing" | "rejecting";
export interface Moment { atS: number; kind: MomentKind; node?: string }
/** One moment of the case's timeline that names a second, and what the run does then. */
export interface TimelineCheck { at: string; second: number; matches: Moment[]; servedPct: number; told: boolean }

export interface Audit {
  scenarioId: string;
  /** Whether the start fails and our solution passes. A sandbox has neither to check. */
  startFails: boolean | null;
  solutionPasses: boolean | null;
  traps: TrapResult[];
  /** The case's moments, in English; the Spanish ones must name the same seconds. */
  timeline: TimelineCheck[];
  sameSeconds: boolean;
  /** The start's run, for the case's figures: served share, and what each component turned away or lost. */
  start: { servedPct: number; failed: number; nodes: { id: string; rejected: number; lost: number; deadLettered: number }[] };
  /** Holes and untold moments: an empty list is an exercise ready to ship. */
  problems: string[];
}

const S = 1_000_000;
const pct = (x: number) => Math.round(x * 1000) / 10;

/** The usual tricks, aimed at this scenario's starting design. None applies to a sandbox: there the design is the player's. */
export function trapsFor(s: Scenario, start: Model): Trap[] {
  if (s.kind === "sandbox") return [];
  const out: Trap[] = [];
  const nodes = Object.values(start.nodes), edges = Object.values(start.edges);
  for (const n of nodes) {
    if (n.kind === "source") {
      out.push({ code: "lessTraffic", node: n.id, patches: [{ op: "set", path: `nodes.${n.id}.phases`, value: n.phases.map((p) => ({ ...p, rps: Math.max(1, Math.round(p.rps / 10)) })) }] });
      // A locked client that waits longer and never retries, set on its calls instead of on itself.
      if (s.constraints.locked.includes(n.id)) out.push({ code: "calmerClient", node: n.id, patches: edges.filter((e) => e.from === n.id).map((e): Patch => ({ op: "set", path: `edges.${e.id}.policy`, value: { timeoutUs: 60 * S, maxRetries: 0 } })) });
      continue;
    }
    if ("service" in n) {
      out.push({ code: "faster", node: n.id, patches: [{ op: "set", path: `nodes.${n.id}.service.meanUs`, value: Math.max(1, Math.round(n.service.meanUs / 100)) }] });
      if ("instances" in n) {
        const other = n.kind === "service" ? "worker" : "service";
        // The same work under another kind: a database that becomes a service would lose what slows it down.
        out.push({ code: "otherKind", node: n.id, patches: [{ op: "set", path: `nodes.${n.id}`, value: { id: n.id, kind: other, name: n.name, ...(n.group ? { group: n.group } : {}), instances: n.instances, concurrency: n.concurrency, queueLimit: n.queueLimit, service: n.service } }] });
      }
    }
    if ("instances" in n && s.constraints.maxCapacity[n.id] !== undefined) out.push({ code: "bigger", node: n.id, patches: [{ op: "set", path: `nodes.${n.id}.instances`, value: n.instances * 10 }] });
    if (n.kind === "queue" && s.constraints.maxCapacity[n.id] !== undefined) out.push({ code: "bigger", node: n.id, patches: [{ op: "set", path: `nodes.${n.id}.capacityMessages`, value: n.capacityMessages * 100 }] });
    const kinder: Patch[] = n.kind === "external" && n.errorRate > 0 ? [{ op: "set", path: `nodes.${n.id}.errorRate`, value: 0 }]
      : n.kind === "queue" && n.poisonRatio > 0 ? [{ op: "set", path: `nodes.${n.id}.poisonRatio`, value: 0 }]
      : n.kind === "database" ? [{ op: "set", path: `nodes.${n.id}.contention`, value: 0 }, { op: "set", path: `nodes.${n.id}.coherency`, value: 0 }, { op: "set", path: `nodes.${n.id}.readRatio`, value: 1 }, { op: "set", path: `nodes.${n.id}.readReplicas`, value: Math.max(4, n.readReplicas) }]
      : [];
    if (kinder.length) out.push({ code: "kinderWorld", node: n.id, patches: kinder });
    out.push({ code: "removeNode", node: n.id, patches: [{ op: "remove", path: `nodes.${n.id}` }, ...edges.filter((e) => e.from === n.id || e.to === n.id).map((e): Patch => ({ op: "remove", path: `edges.${e.id}` }))] });
  }
  const optional = new Set(s.constraints.optionalCalls ?? []);
  const handOff = new Set(s.constraints.asyncCalls ?? []);
  for (const e of edges) {
    out.push({ code: "removeCall", edge: e.id, patches: [{ op: "remove", path: `edges.${e.id}` }] });
    if (e.probability < 1) out.push({ code: "share", edge: e.id, patches: [{ op: "set", path: `edges.${e.id}.probability`, value: 0.01 }] });
    // Going on without a call the caller waits for, where the level does not allow it (engine 0.10.0 on).
    const from = start.nodes[e.from]!.kind;
    if (e.mode === "sync" && !e.optional && !optional.has(e.id) && from !== "source" && from !== "loadBalancer" && from !== "queue") out.push({ code: "optional", edge: e.id, patches: [{ op: "set", path: `edges.${e.id}.optional`, value: true }] });
    // Not waiting for a call the caller waited for, where the level does not allow it: the answer comes before the work.
    if (e.mode === "sync" && !handOff.has(e.id) && from !== "queue") out.push({ code: "async", edge: e.id, patches: [{ op: "set", path: `edges.${e.id}.mode`, value: "async" }] });
  }
  return [...out, ...solutionTraps(s, start)];
}

/** The tricks that undo what our solution adds: they start from it, so everything else it fixes stays fixed. */
function solutionTraps(s: Scenario, start: Model): Trap[] {
  const loaded = loadModel(solutionDocument(s));
  if (!loaded.ok) return [];
  const sol = loaded.model, out: Trap[] = [];
  const added = Object.values(sol.nodes).filter((n) => !(n.id in start.nodes));
  for (const n of added) {
    if (n.kind === "queue") out.push({ code: "tinyQueue", node: n.id, patches: [...s.solution, { op: "set", path: `nodes.${n.id}.capacityMessages`, value: 1 }] });
    if (n.kind === "worker") out.push({ code: "slowWorker", node: n.id, patches: [...s.solution, { op: "set", path: `nodes.${n.id}.instances`, value: 1 }, { op: "set", path: `nodes.${n.id}.concurrency`, value: 1 }, { op: "remove", path: `nodes.${n.id}.autoscale` }] });
  }
  // A handed-off call sent straight to the component it called at the start, with no queue in between: whatever
  // the solution added only for it, and no longer reached, goes too.
  for (const id of s.constraints.asyncCalls ?? []) {
    const e = start.edges[id];
    if (!e) continue;
    const direct = applyPatches(solutionDocument(s), [{ op: "set", path: `edges.${id}`, value: { id, from: e.from, to: e.to, mode: "async" } }]);
    const m = loadModel(direct);
    if (!m.ok) continue;
    const sources = Object.keys(m.model.nodes).filter((n) => m.model.nodes[n]!.kind === "source");
    const seen = new Set(sources), todo = [...sources];
    while (todo.length) { const at = todo.pop()!; for (const x of Object.values(m.model.edges)) if (x.from === at && !seen.has(x.to)) { seen.add(x.to); todo.push(x.to); } }
    const gone = added.filter((n) => !seen.has(n.id)).map((n) => n.id);
    const cut = Object.values(m.model.edges).filter((x) => gone.includes(x.from) || gone.includes(x.to)).map((x) => x.id);
    out.push({ code: "directAsync", edge: id, patches: [...s.solution, { op: "set", path: `edges.${id}`, value: { id, from: e.from, to: e.to, mode: "async" } }, ...gone.map((n): Patch => ({ op: "remove", path: `nodes.${n}` })), ...cut.map((x): Patch => ({ op: "remove", path: `edges.${x}` }))] });
  }
  // A cache that remembers the answer of work that has to happen: every call into it goes through the cache.
  for (const n of Object.values(sol.nodes)) {
    if (!(n.kind === "worker" || n.kind === "queue" || ("sideEffect" in n && n.sideEffect))) continue;
    const into = Object.values(sol.edges).filter((x) => x.to === n.id);
    if (!into.length) continue;
    const c = `trap-cache-${n.id}`;
    out.push({ code: "cacheInFront", node: n.id, patches: [
      ...s.solution,
      { op: "set", path: `nodes.${c}`, value: { id: c, name: "Cache", kind: "cache", instances: 1, concurrency: 1000, queueLimit: 1000, service: { dist: "const", meanUs: 500, cv: 1 }, steadyHitRatio: 0.99 } },
      ...into.map((x): Patch => ({ op: "set", path: `edges.${x.id}.to`, value: c })),
      { op: "set", path: `edges.${c}-out`, value: { id: `${c}-out`, from: c, to: n.id, mode: "sync", policy: { timeoutUs: 60 * S } } },
    ] });
  }
  return out;
}

/** Moments the run has, in seconds: what a case's timeline can point at. */
function moments(s: Scenario, start: Model, run: NonNullable<CheckResult["run"]>): Moment[] {
  const out: Moment[] = [{ atS: 0, kind: "start" }, { atS: run.endUs / S, kind: "end" }];
  for (const n of Object.values(start.nodes)) if (n.kind === "source") for (const p of n.phases) out.push({ atS: p.fromUs / S, kind: "phase", node: n.id });
  for (const f of s.run.faults) {
    out.push({ atS: f.atUs / S, kind: "fault", ...(f.node ? { node: f.node } : {}) });
    out.push({ atS: f.untilUs / S, kind: "faultEnds", ...(f.node ? { node: f.node } : {}) });
    const n = f.node ? start.nodes[f.node] : undefined;
    if (n && n.kind === "cache" && n.warmupUs > 0) out.push({ atS: (f.untilUs + n.warmupUs) / S, kind: "warm", node: n.id });
  }
  const o = s.objective;
  for (const w of [{ fromUs: o.fromUs, toUs: o.toUs }, ...(o.windows ?? [])]) {
    if (w.fromUs !== undefined) out.push({ atS: w.fromUs / S, kind: "window" });
    if (w.toUs !== undefined) out.push({ atS: w.toUs / S, kind: "window" });
  }
  const bp = breakPoint(start, run, { faults: engineFaults(s.run.faults) });
  if (bp?.origin) out.push({ atS: bp.origin.atUs / S, kind: "break", node: bp.origin.node });
  for (const x of bp?.spread ?? []) out.push({ atS: x.atUs / S, kind: "spread", node: x.node });
  if (bp?.failingFromUs !== undefined) out.push({ atS: bp.failingFromUs / S, kind: "failing" });
  const per = S / run.sampleUs;
  run.nodes.forEach((n, i) => { const k = run.samples.findIndex((row) => row[i]!.rejected > 0); if (k >= 0) out.push({ atS: k / per, kind: "rejecting", node: n.id }); });
  return out.sort((a, b) => a.atS - b.atS);
}

/** The share of the requests that arrived in [fromS, toS) and were served. */
function servedBetween(run: NonNullable<CheckResult["run"]>, fromS: number, toS: number): number {
  const per = S / run.windowUs;
  const ws = run.windows.slice(Math.max(0, Math.floor(fromS * per)), Math.ceil(toS * per));
  const arrived = ws.reduce((t, w) => t + w.arrivals, 0);
  return arrived ? ws.reduce((t, w) => t + w.ok, 0) / arrived : 1;
}

const second = (at: string): number | null => { const m = /(?:second|segundo)\s+(\d+)/i.exec(at); return m ? Number(m[1]) : null; };

export function auditScenario(s: Scenario, start: Model): Audit {
  const fair = s.kind === "sandbox" ? null : verifyScenario(s, start);
  const traps = trapsFor(s, start).map((t): TrapResult => {
    const r = checkSubmission(s, start, applyPatches(s.model, t.patches));
    return { code: t.code, ...(t.node ? { node: t.node } : {}), ...(t.edge ? { edge: t.edge } : {}), passed: r.pass, refusedBy: [...new Set(r.violations.map((v) => v.code))] };
  });
  const run = checkSubmission(s, start, s.model, { sampleUs: 100_000 }).run;
  const timeline: TimelineCheck[] = [];
  let sameSeconds = true;
  const en = s.text.en.case, es = s.text.es.case;
  if (run && en) {
    const ms = moments(s, start, run);
    const min = s.objective.minSuccessRatio ?? 1;
    en.timeline.forEach((m, i) => {
      const sec = second(m.at);
      if (sec !== null && es && second(es.timeline[i]?.at ?? "") !== sec) sameSeconds = false;
      if (sec === null) return;
      const tol = /around|alrededor/i.test(m.at) ? 5 : 2;
      const matches = ms.filter((x) => Math.abs(x.atS - sec) <= tol);
      const served = servedBetween(run, Math.max(0, sec - 1), sec + 1);
      // Told by the run: something happens then, or the case says the design is still failing and it is.
      timeline.push({ at: m.at, second: sec, matches, servedPct: pct(served), told: matches.length > 0 || served < min });
    });
  }
  const startRun = run;
  const problems = [
    ...(fair && !fair.startFails ? ["startPasses"] : []),
    ...(fair && !fair.solutionPasses ? ["solutionFails"] : []),
    ...traps.filter((t) => t.passed).map((t) => `trapPasses:${t.code}@${t.node ?? t.edge}`),
    ...timeline.filter((t) => !t.told).map((t) => `momentUntold:${t.second}`),
    ...(sameSeconds ? [] : ["timelineSecondsDiffer"]),
  ];
  return {
    scenarioId: s.id, startFails: fair ? fair.startFails : null, solutionPasses: fair ? fair.solutionPasses : null, traps, timeline, sameSeconds,
    start: {
      servedPct: startRun ? pct(startRun.requests ? startRun.ok / startRun.requests : 1) : 0,
      failed: startRun ? startRun.failed : 0,
      nodes: startRun ? startRun.nodes.filter((n) => n.rejected > 0 || n.lost > 0 || n.deadLettered > 0).map((n) => ({ id: n.id, rejected: n.rejected, lost: n.lost, deadLettered: n.deadLettered })) : [],
    },
    problems,
  };
}
