/*
 * Measures a run the same way on both sides. A real run and an engine run become one shape (`Run`),
 * and every number published by Strukt Lab is computed from that shape by the functions below.
 */
import { simulate, compile } from "@strukt/engine";
import { loadModel } from "@strukt/model";
import { SPIKE, toModel, type Variant } from "./experiments.ts";

export interface Window { arrivals: number; ok: number; failed: number }
export interface Run {
  windows: Window[];
  latencyMs: { p50: number; p99: number };
  /** Calls the database received, retries included. */
  dbReceived: number;
}

/** The raw file the bench writes for one run. */
export interface RawRun {
  experiment: string; variant: string; rep: number; started: string;
  environment: { docker: string; node: string };
  load: { windows: Window[]; latencyMs: { mean: number; p50: number; p95: number; p99: number }; generatorLateMs: number; counters: Record<string, number[]> };
  components: Record<string, Record<string, number[]>>;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const round = (x: number, digits = 1) => { const f = 10 ** digits; return Math.round(x * f) / f; };

export function fromRaw(raw: RawRun): Run {
  return { windows: raw.load.windows, latencyMs: { p50: raw.load.latencyMs.p50, p99: raw.load.latencyMs.p99 }, dbReceived: sum(raw.components.db?.received ?? []) };
}

/** Seconds the engine keeps running after the traffic stops, like the load generator: requests in flight get to finish. */
const SETTLE_SEC = 2;

/** The same variant on the engine. */
export function simulateVariant(v: Variant, seed: number): Run {
  const settled: Variant = { ...v, phases: [...v.phases, { fromSec: v.endSec, rps: 0 }] };
  const m = loadModel(toModel(settled));
  if (!m.ok) throw new Error(`variant ${v.id}: ${m.issues.map((i) => i.code).join(", ")}`);
  compile(m.model);
  const r = simulate(m.model, { seed, endUs: (v.endSec + SETTLE_SEC) * 1_000_000 });
  // What finishes while settling counts in the last second, as the load generator counts it.
  const windows = r.windows.slice(0, v.endSec).map((w) => ({ arrivals: w.arrivals, ok: w.ok, failed: w.failed }));
  for (const w of r.windows.slice(v.endSec)) { windows[v.endSec - 1]!.ok += w.ok; windows[v.endSec - 1]!.failed += w.failed; }
  return {
    windows,
    latencyMs: { p50: round(r.latency.p50Us / 1000, 2), p99: round(r.latency.p99Us / 1000, 2) },
    dbReceived: r.nodes.find((n) => n.id === "db")?.received ?? 0,
  };
}

/** Share of the requests that arrived in [from, to) seconds that were served. */
export function success(run: Run, fromSec = 0, toSec = run.windows.length): number {
  const w = run.windows.slice(fromSec, toSec);
  const arrivals = sum(w.map((x) => x.arrivals));
  return arrivals === 0 ? 1 : round(Math.min(1, sum(w.map((x) => x.ok)) / arrivals), 4);
}

/** Seconds from the end of the spike until three seconds in a row serve 95 %. Null: it never comes back. */
export function recoverySec(run: Run): number | null {
  const w = run.windows;
  for (let i = SPIKE.toSec; i + 3 <= w.length; i++) {
    if ([0, 1, 2].every((k) => w[i + k]!.ok >= 0.95 * w[i + k]!.arrivals)) return i - SPIKE.toSec;
  }
  return null;
}

export const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length === 0 ? 0 : s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2; };

/** What one side measured for one variant, one value per repetition or seed. */
export interface Side { p50Ms: number[]; p99Ms: number[]; success: number[]; tailSuccess: number[]; recoverySec: (number | null)[]; dbReceived: number[] }

export function side(runs: Run[]): Side {
  return {
    p50Ms: runs.map((r) => r.latencyMs.p50), p99Ms: runs.map((r) => r.latencyMs.p99),
    success: runs.map((r) => success(r)),
    tailSuccess: runs.map((r) => success(r, r.windows.length - 20)),
    recoverySec: runs.map(recoverySec),
    dbReceived: runs.map((r) => r.dbReceived),
  };
}

/** The first load at which the median p50 is 1.5 times the one at the lowest load: where the curve bends. */
export function knee(rows: { rps: number; side: Side }[]): number | null {
  const base = median(rows[0]!.side.p50Ms);
  return rows.find((r) => median(r.side.p50Ms) >= 1.5 * base)?.rps ?? null;
}

/** The first load at which fewer than 99 % of requests are served. */
export function breaking(rows: { rps: number; side: Side }[]): number | null {
  return rows.find((r) => median(r.side.success) < 0.99)?.rps ?? null;
}

/** It comes back when most runs recover and end serving at least 95 %. */
export function recovers(s: Side): boolean {
  const back = s.recoverySec.filter((r, i) => r !== null && s.tailSuccess[i]! >= 0.95).length;
  return back * 2 > s.recoverySec.length;
}

/**
 * The order of the alternatives, best first: the ones that come back, by how fast; then the ones
 * that do not, tied. Alternatives whose recovery differs by two seconds or less are tied too:
 * that is inside the spread between two runs of the same thing.
 */
export function ranking(rows: { id: string; side: Side }[]): string[][] {
  const back = rows.filter((r) => recovers(r.side)).map((r) => ({ id: r.id, sec: median(r.side.recoverySec.filter((x): x is number => x !== null)) })).sort((a, b) => a.sec - b.sec || a.id.localeCompare(b.id));
  const tiers: string[][] = [];
  let last = -Infinity;
  for (const r of back) {
    if (tiers.length > 0 && r.sec - last <= 2) tiers[tiers.length - 1]!.push(r.id);
    else { tiers.push([r.id]); last = r.sec; }
  }
  const never = rows.filter((r) => !recovers(r.side)).map((r) => r.id).sort();
  if (never.length) tiers.push(never);
  return tiers.map((t) => [...t].sort());
}

/** Whether one order contradicts the other: some pair that one side ranks one way and the other the opposite way. A tie contradicts nothing. */
export function sameOrder(a: string[][], b: string[][]): boolean {
  const pos = (tiers: string[][]) => new Map(tiers.flatMap((t, i) => t.map((id) => [id, i] as const)));
  const pa = pos(a), pb = pos(b);
  const ids = [...pa.keys()];
  for (const x of ids) for (const y of ids) {
    const da = pa.get(x)! - pa.get(y)!, db = (pb.get(x) ?? 0) - (pb.get(y) ?? 0);
    if (da * db < 0) return false;
  }
  return true;
}

/** Engine against real, as a percentage of the real median. */
export const errorPct = (real: number[], engine: number[]): number => round(((median(engine) - median(real)) / median(real)) * 100, 1);
