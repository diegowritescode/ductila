/* The published result of an experiment: both sides, variant by variant, and whether they agree. */
import { ENGINE_VERSION } from "@strukt/engine";
import { breaking, errorPct, knee, ranking, recovers, sameOrder, side, simulateVariant, type Run, type Side } from "./analysis.ts";
import type { Experiment } from "./experiments.ts";

export interface Row { id: string; rps: number; real: Side; engine: Side; p50ErrorPct: number; p99ErrorPct: number }
export interface Summary {
  experiment: Experiment["id"];
  engineVersion: string;
  /** Day of the first and the last real run. */
  measured: { from: string; to: string };
  environment: { docker: string; node: string };
  reps: number; seeds: number[];
  rows: Row[];
  /** Saturation: where the latency curve bends and where requests start to fail, in requests per second. */
  curve?: { knee: { real: number | null; engine: number | null }; breaking: { real: number | null; engine: number | null }; agrees: boolean };
  /** Retry storm: which alternatives come back, and their order, best first. Alternatives in the same group are tied. */
  order?: { real: string[][]; engine: string[][]; recovers: Record<string, { real: boolean; engine: boolean }>; agrees: boolean };
  /** Requests served per second, first real run and first seed, for the charts. */
  series: Record<string, { arrivals: number[]; real: number[]; engine: number[] }>;
}

export interface RealRuns { runs: Record<string, Run[]>; measured: { from: string; to: string }; environment: { docker: string; node: string } }

/** The engine's side of an experiment, on the engine version in this repository. */
export function engineRuns(e: Experiment): Record<string, Run[]> {
  return Object.fromEntries(e.variants.map((v) => [v.id, e.seeds.map((seed) => simulateVariant(v, seed))]));
}

export function summarize(e: Experiment, real: RealRuns, engine: Record<string, Run[]> = engineRuns(e)): Summary {
  const rows: Row[] = e.variants.map((v) => {
    const r = side(real.runs[v.id] ?? []), s = side(engine[v.id]!);
    return { id: v.id, rps: Math.max(...v.phases.map((p) => p.rps)), real: r, engine: s, p50ErrorPct: errorPct(r.p50Ms, s.p50Ms), p99ErrorPct: errorPct(r.p99Ms, s.p99Ms) };
  });
  const series = Object.fromEntries(e.variants.map((v) => [v.id, { arrivals: engine[v.id]![0]!.windows.map((w) => w.arrivals), real: (real.runs[v.id]?.[0]?.windows ?? []).map((w) => w.ok), engine: engine[v.id]![0]!.windows.map((w) => w.ok) }]));
  const out: Summary = { experiment: e.id, engineVersion: ENGINE_VERSION, measured: real.measured, environment: real.environment, reps: Math.max(...rows.map((r) => r.real.p50Ms.length)), seeds: e.seeds, rows, series };
  if (e.id === "saturation") {
    const of = (which: "real" | "engine") => rows.map((r) => ({ rps: r.rps, side: r[which] }));
    const k = { real: knee(of("real")), engine: knee(of("engine")) }, b = { real: breaking(of("real")), engine: breaking(of("engine")) };
    out.curve = { knee: k, breaking: b, agrees: k.real === k.engine && b.real === b.engine };
  } else {
    const of = (which: "real" | "engine") => rows.map((r) => ({ id: r.id, side: r[which] }));
    const real_ = ranking(of("real")), engine_ = ranking(of("engine"));
    const rec = Object.fromEntries(rows.map((r) => [r.id, { real: recovers(r.real), engine: recovers(r.engine) }]));
    out.order = { real: real_, engine: engine_, recovers: rec, agrees: sameOrder(real_, engine_) && sameOrder(engine_, real_) && Object.values(rec).every((x) => x.real === x.engine) };
  }
  return out;
}
