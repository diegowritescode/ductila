/* Runs submissions and replays off the main thread: one worker, no shared memory (ADR-009). */
import { auditScenario, checkSubmission, engineFaults, gradeDesign, limitViolations, loadScenario, solutionDocument, type Audit, type CheckResult, type Grade, type Scenario } from "@strukt/scenarios";
import { compile, CompileError, simulate, type Fault, type RunResult } from "@strukt/engine";
import { breakPoint, compare, diagnose, evaluate, scaleTraffic, stressTraffic, type BreakPoint, type CheckCode, type Comparison, type Diagnosis } from "@strukt/report";
import { loadModel, type Model } from "@strukt/model";
import { reproduceReplay, type Envelope, type ReplayStatus } from "@strukt/replay";

/** `grade`: after a pass, also measure the design's cost and margin against the reference (sent as a second message). */
export interface SimRequest { id: number; scenario: unknown; submission: unknown; sampleUs: number; replay?: Envelope; grade?: boolean }
export type SimResponse = { id: number; ok: true; result: CheckResult; replayStatus: ReplayStatus | null } | { id: number; ok: false; error: string };
/** The stars of a design that passed, measured after its result was sent, so the verdict is not kept waiting. */
export interface GradeResponse { id: number; grade: Grade | null }

/** Two designs, run on the same seeds (ADR-004). */
export interface CompareRequest { id: number; compare: true; scenario: unknown; a: unknown; b: unknown; seeds: number }
export interface CompareData {
  comparison: Comparison;
  /** Requests per window on the scenario's own seed: what arrived (the same for both) and what each design served. */
  series: { windowUs: number; endUs: number; arrivals: number[]; a: number[]; b: number[] };
  /** How many of the level's limits each design breaks. A comparison is still shown; the level would refuse the design. */
  limits: { a: number; b: number };
}
export type CompareResponse = { id: number; ok: true; data: CompareData } | { id: number; ok: false; error: string; side: "a" | "b" | null };

/** One model, run as it is: the scenes of a lesson, which have no level to check. */
export interface RunRequest { id: number; runModel: true; model: unknown; seed: number; endUs: number; sampleUs: number; faults?: Fault[] }
export type RunResponse = { id: number; ok: true; run: RunResult } | { id: number; ok: false; error: string };

/** How far a design that passed holds (10, idea 5): the traffic climbed until the level's objective is missed. */
export interface StressRequest { id: number; stress: true; scenario: unknown; submission: unknown; sampleUs: number }
export interface StressData {
  holds: number;
  /** The first step it missed the objective at; absent when it held every step. */
  breaksAt?: number;
  /** At that step: where it broke and why, and the checks it missed. */
  breakPoint?: BreakPoint | null;
  diagnosis?: Diagnosis | null;
  missed?: CheckCode[];
}
export type StressResponse = { id: number; ok: true; data: StressData } | { id: number; ok: false; error: string };

/** Whether a scenario is ready to ship (10, idea 15): its audit, and its start and our solution run on its own seed. */
export interface AuditRequest { id: number; audit: true; scenario: unknown }
export interface AuditData {
  audit: Audit;
  /** Requests per window: what arrived, what the start served (a) and what our solution served (b). A sandbox has no solution. */
  series: CompareData["series"] | null;
}
export type AuditResponse = { id: number; ok: true; data: AuditData } | { id: number; ok: false; error: string };

type Loaded = { ok: true; model: Model } | { ok: false; error: string };
function load(doc: unknown): Loaded {
  const m = loadModel(doc);
  if (!m.ok) return { ok: false, error: m.issues[0]?.code ?? "invalidModel" };
  try { compile(m.model); } catch (e) { if (e instanceof CompileError) return { ok: false, error: e.code }; throw e; }
  return { ok: true, model: m.model };
}

function runCompare(s: Scenario, start: Model, req: CompareRequest): CompareResponse {
  const a = load(req.a);
  if (!a.ok) return { id: req.id, ok: false, error: a.error, side: "a" };
  const b = load(req.b);
  if (!b.ok) return { id: req.id, ok: false, error: b.error, side: "b" };
  // Each fault keeps its target, a zone included: without it a zone's loss would name no component.
  const faults = engineFaults(s.run.faults);
  // The scenario's own seed first, then its neighbours: the first pair matches what "Run" shows.
  const seeds = Array.from({ length: req.seeds }, (_, i) => s.run.seed + i);
  const comparison = compare(a.model, b.model, { seeds, endUs: s.run.endUs, faults, objective: s.objective });
  return {
    id: req.id, ok: true,
    data: {
      comparison,
      series: series(s, a.model, b.model),
      limits: { a: limitViolations(s, start, a.model).length, b: limitViolations(s, start, b.model).length },
    },
  };
}

/** Two designs on the scenario's own seed, per window: what arrived (the same for both) and what each served. */
function series(s: Scenario, a: Model, b: Model): CompareData["series"] {
  const faults = engineFaults(s.run.faults);
  const ra = simulate(a, { seed: s.run.seed, endUs: s.run.endUs, faults });
  const rb = simulate(b, { seed: s.run.seed, endUs: s.run.endUs, faults });
  return { windowUs: ra.windowUs, endUs: ra.endUs, arrivals: ra.windows.map((w) => w.arrivals), a: ra.windows.map((w) => w.ok), b: rb.windows.map((w) => w.ok) };
}

function runAudit(s: Scenario, start: Model, req: AuditRequest): AuditResponse {
  const audit = auditScenario(s, start);
  if (s.kind === "sandbox") return { id: req.id, ok: true, data: { audit, series: null } };
  const solution = load(solutionDocument(s));
  return { id: req.id, ok: true, data: { audit, series: solution.ok ? series(s, start, solution.model) : null } };
}

function runStress(s: Scenario, req: StressRequest): StressResponse {
  const m = load(req.submission);
  if (!m.ok) return { id: req.id, ok: false, error: m.error };
  const faults = engineFaults(s.run.faults);
  const opts = { seed: s.run.seed, endUs: s.run.endUs, faults, objective: s.objective };
  const { holds, breaksAt } = stressTraffic(m.model, opts);
  if (breaksAt === undefined) return { id: req.id, ok: true, data: { holds } };
  // The run at the step it missed, sampled, to say where it gave way and why, as after any run that fails.
  const scaled = scaleTraffic(m.model, breaksAt);
  const run = simulate(scaled, { seed: s.run.seed, endUs: s.run.endUs, sampleUs: req.sampleUs, faults });
  const bp = breakPoint(scaled, run, { faults });
  const missed = evaluate(run, s.objective, scaled).checks.filter((c) => !c.pass).map((c) => c.code);
  return { id: req.id, ok: true, data: { holds, breaksAt, breakPoint: bp, diagnosis: diagnose(scaled, run, bp), missed } };
}

self.onmessage = async (ev: MessageEvent<SimRequest | CompareRequest | RunRequest | StressRequest | AuditRequest>) => {
  const post = (m: SimResponse | CompareResponse | RunResponse | GradeResponse | StressResponse | AuditResponse) => (self as unknown as { postMessage(m: unknown): void }).postMessage(m);
  if ("audit" in ev.data) {
    const req = ev.data;
    try {
      const s = loadScenario(req.scenario);
      post(s.ok ? runAudit(s.scenario, s.model, req) : { id: req.id, ok: false, error: s.detail });
    } catch (e) {
      post({ id: req.id, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
    return;
  }
  if ("stress" in ev.data) {
    const req = ev.data;
    try {
      const s = loadScenario(req.scenario);
      post(s.ok ? runStress(s.scenario, req) : { id: req.id, ok: false, error: s.detail });
    } catch (e) {
      post({ id: req.id, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
    return;
  }
  if ("runModel" in ev.data) {
    const { id, model, seed, endUs, sampleUs, faults } = ev.data;
    try {
      const m = load(model);
      post(m.ok ? { id, ok: true, run: simulate(m.model, { seed, endUs, sampleUs, ...(faults ? { faults } : {}) }) } : { id, ok: false, error: m.error });
    } catch (e) {
      post({ id, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
    return;
  }
  if ("compare" in ev.data) {
    const req = ev.data;
    try {
      const s = loadScenario(req.scenario);
      post(s.ok ? runCompare(s.scenario, s.model, req) : { id: req.id, ok: false, error: s.detail, side: null });
    } catch (e) {
      post({ id: req.id, ok: false, error: e instanceof Error ? e.message : String(e), side: null });
    }
    return;
  }
  const { id, scenario, submission, sampleUs, replay, grade } = ev.data;
  try {
    const s = loadScenario(scenario);
    if (!s.ok) return post({ id, ok: false, error: s.detail });
    if (replay) {
      // A replay runs on the engine version that made it, fetched from the archive when it is not the current one.
      const v = await reproduceReplay(replay, s.scenario, s.model, { sampleUs });
      return post({ id, ok: true, result: v.result, replayStatus: v.status });
    }
    // Surface compile problems (a queue without a consumer, for example) as a code the interface can translate.
    const m = loadModel(submission);
    if (m.ok) {
      try { compile(m.model); } catch (e) { if (e instanceof CompileError) return post({ id, ok: false, error: e.code }); throw e; }
    }
    const result = checkSubmission(s.scenario, s.model, submission, { sampleUs });
    post({ id, ok: true, result, replayStatus: null });
    if (grade && result.pass && m.ok) post({ id, grade: gradeDesign(s.scenario, s.model, m.model) });
  } catch (e) {
    post({ id, ok: false, error: e instanceof Error ? e.message : String(e) });
  }
};
