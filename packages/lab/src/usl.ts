/*
 * Experiment 4 of Strukt Lab: does a real database lose throughput with concurrency the way the engine
 * assumes? The engine uses the Universal Scalability Law: with N requests in progress, each takes
 * 1 + contention x (N - 1) + coherency x N x (N - 1) times its service time.
 *
 * The real side is PostgreSQL under pgbench's standard transaction, with N clients that never pause.
 * The three parameters are fitted on some levels of N and the curve is checked on the others.
 */
import { simulate } from "@strukt/engine";
import { loadModel } from "@strukt/model";
import { median } from "./analysis.ts";

/** Clients at the same time. */
export const USL_LEVELS = [1, 2, 4, 8, 16, 32, 64];
/** The levels the parameters are fitted on. The rest check the curve. */
export const USL_FIT_LEVELS = [1, 4, 16, 64];
export const USL_REPS = 3;
export const USL_RUN_SEC = 15;
/** pgbench scale: 10 branches, 100 tellers, a million accounts. */
export const USL_SCALE = 10;
/** A level agrees when the engine is within this share of the measured throughput. */
export const USL_TOLERANCE_PCT = 15;

export interface UslFit { perSecondAlone: number; contention: number; coherency: number }

/** Transactions per second the law gives for N clients. */
export function uslThroughput(f: UslFit, n: number): number {
  return (f.perSecondAlone * n) / (1 + f.contention * (n - 1) + f.coherency * n * (n - 1));
}

/**
 * Least squares on N / X = a + b (N - 1) + c N (N - 1), which is linear in the three unknowns.
 * A negative contention or coherency has no meaning here: it is set to zero and the rest is fitted again.
 */
export function fitUsl(points: { n: number; perSecond: number }[]): UslFit {
  const solve = (cols: ((n: number) => number)[]): number[] => {
    const k = cols.length;
    const A = Array.from({ length: k }, () => new Array<number>(k + 1).fill(0));
    for (const p of points) {
      const row = cols.map((c) => c(p.n)), y = p.n / p.perSecond;
      for (let i = 0; i < k; i++) { for (let j = 0; j < k; j++) A[i]![j]! += row[i]! * row[j]!; A[i]![k]! += row[i]! * y; }
    }
    for (let i = 0; i < k; i++) {
      let best = i;
      for (let r = i + 1; r < k; r++) if (Math.abs(A[r]![i]!) > Math.abs(A[best]![i]!)) best = r;
      [A[i], A[best]] = [A[best]!, A[i]!];
      for (let r = 0; r < k; r++) {
        if (r === i) continue;
        const f = A[r]![i]! / A[i]![i]!;
        for (let j = i; j <= k; j++) A[r]![j]! -= f * A[i]![j]!;
      }
    }
    return A.map((row, i) => row[k]! / row[i]!);
  };
  const one = () => 1, lin = (n: number) => n - 1, quad = (n: number) => n * (n - 1);
  let [a, b, c] = solve([one, lin, quad]) as [number, number, number];
  if (c < 0) { [a, b] = solve([one, lin]) as [number, number]; c = 0; }
  if (b < 0) { [a, c] = solve([one, quad]) as [number, number]; b = 0; if (c < 0) { [a] = solve([one]) as [number]; c = 0; } }
  return { perSecondAlone: 1 / a, contention: b / a, coherency: c / a };
}

/** The database as the engine sees it: N connections, always busy, with the fitted parameters. */
export function uslModel(f: UslFit, n: number): unknown {
  const meanUs = Math.max(1, Math.round(1_000_000 / f.perSecondAlone));
  // Twice what the law says it serves, so that every connection always has work, as with pgbench.
  const rps = Math.min(100_000, Math.ceil(uslThroughput(f, n) * 2) + 10);
  return {
    schemaVersion: 1, id: `usl-${n}`, name: `usl-${n}`,
    nodes: {
      client: { id: "client", name: "client", kind: "source", phases: [{ fromUs: 0, rps }], policy: { timeoutUs: 60_000_000 } },
      db: { id: "db", name: "db", kind: "database", instances: 1, concurrency: n, queueLimit: 4 * n, service: { dist: "exp", meanUs }, contention: Math.min(1, f.contention), coherency: Math.min(1, f.coherency) },
    },
    edges: { e1: { id: "e1", from: "client", to: "db", mode: "sync" } },
  };
}

/** Transactions per second the engine serves with N connections. */
export function engineThroughput(f: UslFit, n: number, seed = 1): number {
  const m = loadModel(uslModel(f, n));
  if (!m.ok) throw new Error("the model of the database experiment does not load");
  const sec = 10;
  const r = simulate(m.model, { seed, endUs: sec * 1_000_000 });
  return Math.round((r.nodes.find((x) => x.id === "db")!.completed / sec) * 10) / 10;
}

export interface UslRow { n: number; fitted: boolean; real: number[]; engine: number; law: number; errorPct: number }
export interface UslSummary {
  experiment: "usl";
  engineVersion: string;
  measured: { from: string; to: string };
  environment: { docker: string; postgres: string };
  reps: number;
  fit: UslFit;
  rows: UslRow[];
  /** The level with the most throughput on each side. */
  peak: { real: number; engine: number };
  agrees: boolean;
}

const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;

export function summarizeUsl(real: Record<number, number[]>, meta: Pick<UslSummary, "measured" | "environment">, engineVersion: string): UslSummary {
  const med = (n: number) => median(real[n] ?? []);
  const raw = fitUsl(USL_FIT_LEVELS.map((n) => ({ n, perSecond: med(n) })));
  // The published parameters are the ones the engine runs with: rounded once, here.
  const fit: UslFit = { perSecondAlone: round(raw.perSecondAlone, 1), contention: round(raw.contention, 5), coherency: round(raw.coherency, 6) };
  const rows: UslRow[] = USL_LEVELS.map((n) => {
    const engine = engineThroughput(fit, n);
    return { n, fitted: USL_FIT_LEVELS.includes(n), real: real[n] ?? [], engine, law: round(uslThroughput(fit, n), 1), errorPct: round(((engine - med(n)) / med(n)) * 100, 1) };
  });
  const top = (of: (r: UslRow) => number) => rows.reduce((a, b) => (of(b) > of(a) ? b : a)).n;
  const peak = { real: top((r) => median(r.real)), engine: top((r) => r.engine) };
  const near = Math.abs(USL_LEVELS.indexOf(peak.real) - USL_LEVELS.indexOf(peak.engine)) <= 1;
  return { experiment: "usl", engineVersion, ...meta, reps: Math.max(...rows.map((r) => r.real.length)), fit, rows, peak, agrees: near && rows.filter((r) => !r.fitted).every((r) => Math.abs(r.errorPct) <= USL_TOLERANCE_PCT) };
}
