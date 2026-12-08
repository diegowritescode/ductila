/*
 * The engine against queueing theory. For a few simple systems the theory has exact answers: Poisson arrivals into
 * one service with c slots and a service time that is exponential (M/M/c, Erlang C) or fixed (M/D/1,
 * Pollaczek-Khinchine), with a bounded queue (M/M/c/K), and Little's law for any system that is steady. The engine
 * is not written from these formulas: it draws each arrival and each service time and follows every request. Where
 * the formulas apply, its averages should land on them.
 *
 * Nothing real is measured here, so the whole result is recomputed by `analyze.ts` after an engine change.
 */
import { simulate, type RunResult } from "@strukt/engine";
import { loadModel } from "@strukt/model";

/** A case agrees when the engine's mean over its seeds is within this share of the formula. Set before running. */
export const THEORY_TOLERANCE_PCT = 5;
export const THEORY_SEEDS = [1, 2, 3];
/** Simulated seconds per run: long enough for the averages to settle at 95 % load. */
export const THEORY_RUN_SEC = 300;
const MS = 1000;

export type TheoryFamily = "mmc" | "md1" | "mmck" | "little";
export interface TheoryCase { family: TheoryFamily; load: number }
/** Load is arrivals over capacity: 0.9 is 90 %. A bounded queue is also run past 100 %, where it turns requests away. */
export const THEORY_CASES: TheoryCase[] = [
  ...[0.7, 0.8, 0.9, 0.95].map((load) => ({ family: "mmc" as const, load })),
  ...[0.5, 0.7, 0.8, 0.9].map((load) => ({ family: "md1" as const, load })),
  ...[0.9, 1, 1.2].map((load) => ({ family: "mmck" as const, load })),
  ...[0.5, 0.9].map((load) => ({ family: "little" as const, load })),
];

/** The system each family runs. Little's law is checked on the M/M/c service. */
export const THEORY_SYSTEMS = {
  mmc: { slots: 10, meanMs: 10, dist: "exp", queue: null },
  md1: { slots: 1, meanMs: 10, dist: "const", queue: null },
  mmck: { slots: 10, meanMs: 10, dist: "exp", queue: 10 },
  little: { slots: 10, meanMs: 10, dist: "exp", queue: null },
} as const;

/** Erlang C: the chance that an arrival waits, with offered load `a` (arrivals times mean service) and `c` slots. */
export function erlangC(a: number, c: number): number {
  let term = 1, sum = 1;
  for (let n = 1; n < c; n++) { term = (term * a) / n; sum += term; }
  const last = (term * a) / c / (1 - a / c);
  return last / (sum + last);
}

/** M/M/c: mean wait in the queue, in the unit of `meanS`. `perS` arrivals per unit. */
export const mmcWait = (perS: number, c: number, meanS: number) => (erlangC(perS * meanS, c) * meanS) / (c - perS * meanS);
/** M/D/1 (Pollaczek-Khinchine with a fixed service time): mean wait in the queue. */
export const md1Wait = (perS: number, meanS: number) => { const rho = perS * meanS; return (rho * meanS) / (2 * (1 - rho)); };
/** M/M/c/K: the share of arrivals turned away, with K = slots plus queue places. */
export function mmckBlocked(perS: number, c: number, queue: number, meanS: number): number {
  const a = perS * meanS;
  let p = 1, sum = 1;
  for (let n = 1; n <= c + queue; n++) { p = (p * a) / Math.min(n, c); sum += p; }
  return p / sum;
}

function model(perS: number, s: (typeof THEORY_SYSTEMS)[TheoryFamily]) {
  const m = loadModel({
    schemaVersion: 1, id: "theory", name: "Queueing theory",
    nodes: {
      client: { id: "client", name: "Arrivals", kind: "source", phases: [{ fromUs: 0, rps: perS }], policy: { timeoutUs: 3_600_000_000 } },
      svc: { id: "svc", name: "Service", kind: "service", instances: 1, concurrency: s.slots, queueLimit: s.queue ?? 1_000_000, service: { dist: s.dist, meanUs: s.meanMs * MS } },
    },
    edges: { e1: { id: "e1", from: "client", to: "svc", mode: "sync" } },
  });
  if (!m.ok) throw new Error("the model of the queueing theory check does not load");
  return m.model;
}

export interface TheoryRow {
  family: TheoryFamily;
  load: number;
  /** What the formula gives: mean wait in ms (mmc, md1), share turned away in % (mmck), requests in the system (little). */
  formula: number;
  /** The engine's value for each seed, in the same unit. */
  engine: number[];
  /** The engine's mean against the formula, in %. */
  errorPct: number;
}
export interface TheorySummary {
  experiment: "theory";
  engineVersion: string;
  seeds: number[];
  runSec: number;
  tolerancePct: number;
  rows: TheoryRow[];
  agrees: boolean;
}

const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;

/** What one run gives for its family, in the unit of the formula. */
function measure(c: TheoryCase, r: RunResult): number {
  const s = THEORY_SYSTEMS[c.family];
  if (c.family === "mmck") return (r.failed / r.requests) * 100;
  if (c.family === "little") {
    const i = r.nodes.findIndex((n) => n.id === "svc");
    return r.samples.reduce((t, row) => t + row[i]!.busy + row[i]!.queued, 0) / r.samples.length;
  }
  return r.latency.meanUs / MS - s.meanMs;
}

/**
 * Little's law needs no distribution: requests in the system on average are arrivals per second times the time each
 * one stays. The formula side uses the engine's own time in the system, from the same run, so what is checked is
 * that the engine's count of requests in progress and its clock agree.
 */
function formula(c: TheoryCase, perS: number, r?: RunResult): number {
  const s = THEORY_SYSTEMS[c.family], meanS = s.meanMs / 1000;
  switch (c.family) {
    case "mmc": return mmcWait(perS, s.slots, meanS) * 1000;
    case "md1": return md1Wait(perS, meanS) * 1000;
    case "mmck": return mmckBlocked(perS, s.slots, s.queue!, meanS) * 100;
    case "little": return (r!.ok / (r!.endUs / 1_000_000)) * (r!.latency.meanUs / 1_000_000);
  }
}

/** Runs one case on every seed. */
export function theoryRow(c: TheoryCase, seeds = THEORY_SEEDS, runSec = THEORY_RUN_SEC): TheoryRow {
  const s = THEORY_SYSTEMS[c.family];
  const perS = (c.load * s.slots * 1000) / s.meanMs;
  const runs = seeds.map((seed) => simulate(model(perS, s), { seed, endUs: runSec * 1_000_000, ...(c.family === "little" ? { sampleUs: 100_000 } : {}) }));
  const engine = runs.map((r) => measure(c, r));
  // Little's law compares each run with itself; the formulas do not depend on the run.
  const f = c.family === "little" ? runs.reduce((t, r) => t + formula(c, perS, r), 0) / runs.length : formula(c, perS);
  const mean = engine.reduce((a, b) => a + b, 0) / engine.length;
  return { family: c.family, load: c.load, formula: round(f, 3), engine: engine.map((x) => round(x, 3)), errorPct: round(((mean - f) / f) * 100, 1) };
}

export function summarizeTheory(engineVersion: string): TheorySummary {
  const rows = THEORY_CASES.map((c) => theoryRow(c));
  return { experiment: "theory", engineVersion, seeds: THEORY_SEEDS, runSec: THEORY_RUN_SEC, tolerancePct: THEORY_TOLERANCE_PCT, rows, agrees: rows.every((r) => Math.abs(r.errorPct) <= THEORY_TOLERANCE_PCT) };
}
