/*
 * Checking a submission against a scenario. The result is codes and numbers (ADR-012).
 * The same function serves the browser (instant feedback) and the server (official result, ADR-008).
 */
import { CURRENT_ENGINE, type CompileErrorCode, type Engine, type Fault, type RunResult } from "@strukt/engine";
import { loadModel, type Issue, type Model } from "@strukt/model";
import { evaluate, sensitivity, type Evaluation } from "@strukt/report";
import { applyPatches } from "./patch.ts";
import { scenario as scenarioSchema, type Locale, type Scenario, type ScenarioFault } from "./schema.ts";

export type ViolationCode = "lockedNodeChanged" | "lockedNodeRemoved" | "kindNotAllowed" | "tooManyNodes" | "capacityOverLimit" | "provisionTooShort" | "trafficChanged" | "givenChanged" | "nodeRemoved" | "callRemoved" | "tooMuchTraffic" | "zoneChanged" | "outsideZones" | "optionalNotAllowed" | "callNotWaited" | "cacheInFront";

/** What a sandbox accepts, so that a run stays quick in a browser and cheap on the server. */
export const SANDBOX_MAX_RPS = 5000;
export const SANDBOX_MAX_FAULTS = 4;

/** `group` names the zone a `zoneChanged` is about; `edge`, the connection a `givenChanged` or a `callRemoved` is about. */
export interface Violation { code: ViolationCode; node?: string; edge?: string; group?: string; limit?: number; value?: number }

/** A design the engine cannot run, though its shape is valid: a waiting connection with no timeout, a queue nobody reads. */
export interface CompileIssue { code: CompileErrorCode; path: string }

/** Kinds that stand for a provider's service spanning zones: in a level with `inZones`, they live in none. */
export const ZONELESS_KINDS: readonly string[] = ["source", "loadBalancer", "cdn", "external"];

export interface CheckResult {
  engineVersion: string;
  scenarioId: string;
  scenarioVersion: number;
  /** Shape or invariant problems in the submitted model, or why the engine cannot run it. When present, nothing was simulated. */
  modelIssues: (Issue | CompileIssue)[];
  /** Scenario limits the submission breaks. When present, nothing was simulated. */
  violations: Violation[];
  evaluation: Evaluation | null;
  /** Present when the scenario asks for robustness and the base run passed. */
  robustness: { total: number; passes: number; required: number } | null;
  pass: boolean;
  run: RunResult | null;
}

export type ScenarioLoad = { ok: true; scenario: Scenario; model: Model } | { ok: false; detail: string };

/** Parses a scenario document and its starting model. */
export function loadScenario(input: unknown): ScenarioLoad {
  const parsed = scenarioSchema.safeParse(input);
  if (!parsed.success) return { ok: false, detail: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  const m = loadModel(parsed.data.model);
  if (!m.ok) return { ok: false, detail: "model: " + m.issues.map((i) => `${i.code} at ${i.path}`).join("; ") };
  // In a sandbox the faults are the player's and aim at the player's design, which may have components and
  // zones the template does not: they are matched against that design when it runs.
  for (const f of parsed.data.kind === "sandbox" ? [] : parsed.data.run.faults) {
    if (f.node !== undefined && !(f.node in m.model.nodes)) return { ok: false, detail: `fault refers to unknown node "${f.node}"` };
    if (f.group !== undefined && !(f.group in m.model.groups)) return { ok: false, detail: `fault refers to unknown group "${f.group}"` };
  }
  return { ok: true, scenario: parsed.data, model: m.model };
}

/** The capacity a component starts with. An autoscaled service starts with at least its minimum. */
function capacityOf(n: Model["nodes"][string]): number {
  if (n.kind === "queue") return n.capacityMessages;
  if (!("instances" in n)) return 0;
  const instances = n.kind === "service" && n.autoscale ? Math.max(n.instances, n.autoscale.min) : n.instances;
  return instances * n.concurrency;
}

/**
 * What the world does to a component, which no design chooses: how long its own work takes, how often an outside
 * service fails, the share of a queue's messages no consumer can process, and how a database slows down with queries
 * in progress and how many of them only read. In a level they are part of the problem, like the traffic, and they stay
 * whatever the component is turned into: a database made into a service keeps its contention. Whether its work has a
 * side effect (a charge) is the world's too.
 */
function givens(n: Model["nodes"][string]): string {
  const own = "service" in n ? n.service : null;
  const effect = "sideEffect" in n && n.sideEffect;
  if (n.kind === "external") return JSON.stringify([own, n.errorRate, effect]);
  if (n.kind === "queue") return JSON.stringify([n.poisonRatio]);
  if (n.kind === "database") return JSON.stringify([own, n.contention, n.coherency, n.readRatio, effect]);
  return JSON.stringify([own, effect]);
}

/** The network time between groups, which no design chooses. */
const network = (m: Model): string => JSON.stringify([m.network?.acrossZonesUs ?? 0, m.network?.acrossRegionsUs ?? 0]);

/** The components reached from `from`, itself included, through any connection, waiting or not. */
function reachable(m: Model, from: string[]): Set<string> {
  const seen = new Set(from);
  const todo = [...seen];
  const edges = Object.values(m.edges);
  while (todo.length) {
    const from = todo.pop()!;
    for (const e of edges) if (e.from === from && !seen.has(e.to)) { seen.add(e.to); todo.push(e.to); }
  }
  return seen;
}

/**
 * The components `from` waits for: reached through calls it waits for (sync), itself included. A queue answers when
 * it takes a message, so the work behind it is not waited for.
 */
function waitedFor(m: Model, from: string): Set<string> {
  const seen = new Set([from]);
  const todo = [from];
  const edges = Object.values(m.edges);
  while (todo.length) {
    const at = todo.pop()!;
    if (at !== from && m.nodes[at]!.kind === "queue") continue;
    for (const e of edges) if (e.from === at && e.mode === "sync" && !seen.has(e.to)) { seen.add(e.to); todo.push(e.to); }
  }
  return seen;
}

/** Who sends traffic and how much, in id order. */
function traffic(m: Model): unknown {
  return Object.keys(m.nodes).sort().flatMap((id) => { const n = m.nodes[id]!; return n.kind === "source" ? [[id, n.phases]] : []; });
}

/** A scenario's faults as the engine takes them: each aimed at a component or at a zone. */
export function engineFaults(faults: ScenarioFault[]): Fault[] {
  return faults.map((f) => ({ ...(f.group !== undefined ? { group: f.group } : { node: f.node! }), kind: f.kind, atUs: f.atUs, untilUs: f.untilUs, ...(f.factor !== undefined ? { factor: f.factor } : {}) }));
}

/**
 * A sandbox with the player's own faults in place of the template's. Any other scenario keeps its own:
 * there the faults are part of the problem.
 */
export function withFaults(s: Scenario, faults: ScenarioFault[] | undefined): Scenario {
  if (s.kind !== "sandbox" || !faults) return s;
  return { ...s, run: { ...s.run, faults: faults.slice(0, SANDBOX_MAX_FAULTS) } };
}

/** The scenario limits a design breaks: changed locked components, kinds not allowed, too many components, too much capacity. */
export function limitViolations(s: Scenario, start: Model, submitted: Model): Violation[] {
  const out: Violation[] = [];
  const c = s.constraints;
  for (const id of c.locked) {
    const now = submitted.nodes[id];
    if (!now) out.push({ code: "lockedNodeRemoved", node: id });
    // The name is a label, shown in the player's language: it may differ. Everything else must match.
    else if (JSON.stringify({ ...now, name: "" }) !== JSON.stringify({ ...start.nodes[id], name: "" })) out.push({ code: "lockedNodeChanged", node: id });
    // A locked client keeps how it calls: a call of its own with another timeout or other retries would change it.
    else if (now.kind === "source" && Object.values(submitted.edges).some((e) => e.from === id && e.policy !== undefined && JSON.stringify(e.policy) !== JSON.stringify(now.policy))) out.push({ code: "lockedNodeChanged", node: id });
  }
  const ids = Object.keys(submitted.nodes).sort();
  if (s.kind === "sandbox") {
    // The traffic is the player's to change, up to a total the simulation runs quickly.
    const peak = ids.reduce((sum, id) => { const n = submitted.nodes[id]!; return n.kind === "source" ? sum + Math.max(...n.phases.map((p) => p.rps)) : sum; }, 0);
    if (peak > SANDBOX_MAX_RPS) out.push({ code: "tooMuchTraffic", limit: SANDBOX_MAX_RPS, value: peak });
  } else if (JSON.stringify(traffic(submitted)) !== JSON.stringify(traffic(start))) {
    // The traffic is the problem to solve: a design that receives less of it has not solved anything.
    out.push({ code: "trafficChanged" });
  }
  if (s.kind !== "sandbox") {
    for (const id of Object.keys(start.nodes).sort()) {
      const before = start.nodes[id]!, now = submitted.nodes[id];
      if (now && givens(now) !== givens(before)) out.push({ code: "givenChanged", node: id });
    }
    // Which requests make a call is part of the traffic, and the network time of a call is the world's: a connection
    // keeps the share and the time it starts with, also when it is made again between the same components, and a new
    // one is made by every request and adds no time of its own. The time between groups stays too.
    const startEdges = Object.values(start.edges);
    const optional = new Set(s.constraints.optionalCalls ?? []);
    for (const id of Object.keys(submitted.edges).sort()) {
      const e = submitted.edges[id]!;
      const was = start.edges[id] ?? startEdges.find((x) => x.from === e.from && x.to === e.to);
      if (e.probability !== (was?.probability ?? 1) || e.latencyUs !== (was?.latencyUs ?? 0)) out.push({ code: "givenChanged", edge: id });
      // Going on without a call is not doing its work: only the calls the level names may be optional.
      const allowed = Object.entries(start.edges).some(([sid, x]) => optional.has(sid) && x.from === e.from && x.to === e.to);
      if (e.optional && e.mode === "sync" && !allowed) out.push({ code: "optionalNotAllowed", edge: id });
    }
    if (network(submitted) !== network(start)) out.push({ code: "givenChanged" });
    // A cache answers from what it remembers and does not call on. In front of work that has to happen (a worker's
    // job, a message for a queue, a side effect such as a charge), it says yes and the work is never done: it stands
    // in front of what reads data, never in front of that, directly or through other components.
    const skipped = new Set<string>();
    for (const c of Object.keys(submitted.nodes).sort()) {
      if (submitted.nodes[c]!.kind !== "cache") continue;
      for (const id of reachable(submitted, [c])) {
        const n = submitted.nodes[id]!;
        if (id !== c && (n.kind === "worker" || n.kind === "queue" || ("sideEffect" in n && n.sideEffect))) skipped.add(id);
      }
    }
    for (const id of [...skipped].sort()) out.push({ code: "cacheInFront", node: id });
    // The work the level starts with is still to be done: a client that calls nothing, or a call taken away, has
    // served no one. Every component the requests reach at the start stays, and every call they make still gets
    // where it went, directly or through new components, or to a copy: one of the same kind that the world treats
    // the same (a second database in another zone), while the original is still reached by others.
    const sources = (m: Model) => Object.keys(m.nodes).filter((id) => m.nodes[id]!.kind === "source");
    const reached = reachable(start, sources(start));
    for (const id of Object.keys(start.nodes).sort()) {
      if (start.nodes[id]!.kind !== "source" && reached.has(id) && !submitted.nodes[id] && !c.locked.includes(id)) out.push({ code: "nodeRemoved", node: id });
    }
    const reachedNow = reachable(submitted, sources(submitted));
    const broken = new Set<string>();
    const handOff = new Set(s.constraints.asyncCalls ?? []);
    for (const id of Object.keys(start.edges).sort()) {
      const e = start.edges[id]!, callee = start.nodes[e.to]!;
      if (!reached.has(e.from) || !submitted.nodes[e.from] || !submitted.nodes[e.to] || broken.has(e.to)) continue;
      const still = reachable(submitted, [e.from]);
      const copy = (n: string) => submitted.nodes[n]!.kind === callee.kind && givens(submitted.nodes[n]!) === givens(callee);
      if (!still.has(e.to) && !(reachedNow.has(e.to) && [...still].some((n) => n !== e.from && copy(n)))) { broken.add(e.to); out.push({ code: "callRemoved", node: e.to, edge: id }); continue; }
      // A call the caller waited for is still waited for: handed off, or behind a queue, the caller answers before
      // the work is done. Only the calls the level names may stop being waited for. A queue's own deliveries are not
      // waited for at the start either. A copy counts if it is new: a balancer that stops waiting for one of its
      // targets still waits for the others, and that is sending everything to them.
      if (e.mode !== "sync" || start.nodes[e.from]!.kind === "queue" || handOff.has(id)) continue;
      const waited = waitedFor(submitted, e.from), before = waitedFor(start, e.from);
      if (!waited.has(e.to) && !(reachedNow.has(e.to) && [...waited].some((n) => n !== e.from && !before.has(n) && copy(n)))) out.push({ code: "callNotWaited", node: e.to, edge: id });
    }
  }
  if (c.maxNodes !== undefined && ids.length > c.maxNodes) out.push({ code: "tooManyNodes", limit: c.maxNodes, value: ids.length });
  for (const id of ids) {
    const n = submitted.nodes[id]!;
    if (c.allowedKinds && !(id in start.nodes) && !c.allowedKinds.includes(n.kind)) out.push({ code: "kindNotAllowed", node: id });
    const limit = c.maxCapacity[id];
    if (limit !== undefined && capacityOf(n) > limit) out.push({ code: "capacityOverLimit", node: id, limit, value: capacityOf(n) });
    if (c.minProvisionUs !== undefined && n.kind === "service" && n.autoscale && n.autoscale.provisionUs < c.minProvisionUs) {
      out.push({ code: "provisionTooShort", node: id, limit: c.minProvisionUs, value: n.autoscale.provisionUs });
    }
    // A component that does work outside the level's zones would never be hit when one of them goes down.
    if (c.inZones && !ZONELESS_KINDS.includes(n.kind) && !(n.group !== undefined && n.group in start.groups)) out.push({ code: "outsideZones", node: id });
  }
  if (c.inZones) {
    for (const g of Object.keys(start.groups).sort()) {
      // Its name is a label; what matters is that it is still there, still a zone.
      if (submitted.groups[g]?.kind !== start.groups[g]!.kind) out.push({ code: "zoneChanged", group: g });
    }
  }
  return out;
}

/** Runs a submitted model document against the scenario. `engine` picks the engine version: a replay runs on the one that made it (ADR-008). */
export function checkSubmission(s: Scenario, start: Model, submission: unknown, opts: { sampleUs?: number; engine?: Engine } = {}): CheckResult {
  const engine = opts.engine ?? CURRENT_ENGINE;
  const base: CheckResult = { engineVersion: engine.version, scenarioId: s.id, scenarioVersion: s.version, modelIssues: [], violations: [], evaluation: null, robustness: null, pass: false, run: null };
  const loaded = loadModel(submission);
  if (!loaded.ok) return { ...base, modelIssues: loaded.issues };
  const violations = limitViolations(s, start, loaded.model);
  if (violations.length) return { ...base, violations };

  // In a sandbox the player can remove a component a fault was aimed at: that fault then has nothing to break.
  // The same goes for a zone the player emptied or removed.
  const aimed = (f: ScenarioFault): boolean => (f.group !== undefined ? f.group in loaded.model.groups : f.node! in loaded.model.nodes && loaded.model.nodes[f.node!]!.kind !== "source");
  const faults = s.kind === "sandbox" ? s.run.faults.filter(aimed) : s.run.faults;
  const runOpts = { seed: s.run.seed, endUs: s.run.endUs, faults: engineFaults(faults) };
  // Sampling feeds the views and never changes the run.
  let run: RunResult;
  try {
    run = engine.simulate(loaded.model, opts.sampleUs ? { ...runOpts, sampleUs: opts.sampleUs } : runOpts);
  } catch (e) {
    // An archived engine throws its own copy of the error: told apart by its code and path.
    const err = e as { code?: unknown; path?: unknown };
    if (e instanceof Error && typeof err.code === "string" && typeof err.path === "string") return { ...base, modelIssues: [{ code: err.code as CompileErrorCode, path: err.path }] };
    throw e;
  }
  const evaluation = evaluate(run, s.objective, loaded.model);
  let robustness: CheckResult["robustness"] = null;
  let pass = evaluation.pass;
  if (pass && s.robustness) {
    const sens = sensitivity(loaded.model, { ...runOpts, objective: s.objective, variations: s.robustness.variations, engine });
    robustness = { total: sens.total, passes: sens.passes, required: s.robustness.minPasses };
    pass = sens.passes >= s.robustness.minPasses;
  }
  return { ...base, evaluation, robustness, pass, run };
}

/** The starting architecture with its components named in the given language. Names never change a result. */
export function localizedModel(s: Scenario, locale: Locale): unknown {
  return named(s.model, s.text[locale].names);
}

function named(model: unknown, names: Record<string, string>): unknown {
  const doc = structuredClone(model) as { nodes?: Record<string, { name?: unknown }> };
  for (const [id, name] of Object.entries(names)) {
    const node = doc.nodes?.[id];
    if (node) node.name = name;
  }
  return doc;
}

/** The reference solution as a model document. */
export function solutionDocument(s: Scenario): unknown {
  return applyPatches(s.model, s.solution);
}

/**
 * The reference solution in the player's language, shown once the exercise is solved (10, idea 4; ADR-007
 * amendment). The names cover the components the solution adds.
 */
export function localizedSolution(s: Scenario, locale: Locale): unknown {
  return named(solutionDocument(s), s.text[locale].names);
}

export interface Fairness { startFails: boolean; solutionPasses: boolean; solution: CheckResult; start: CheckResult }

/** A scenario is fair when the starting architecture misses the objective and the reference solution meets it within the limits. */
export function verifyScenario(s: Scenario, start: Model): Fairness {
  const startResult = checkSubmission(s, start, s.model);
  const solution = checkSubmission(s, start, solutionDocument(s));
  return { startFails: !startResult.pass, solutionPasses: solution.pass, solution, start: startResult };
}
