/*
 * Sensitivity: does the design still meet its objective when the assumptions move a little?
 * The answer reads "holds in 9 of 10 variations" rather than a single yes or no (R-01).
 *
 * A variation changes the seed, the traffic level and every service time. Variations are
 * chosen deterministically from the base seed, so the same question always gets the same answer.
 */
import { uniform, Stream } from "@strukt/detmath";
import { CURRENT_ENGINE, type Engine, type Fault } from "@strukt/engine";
import type { Model } from "@strukt/model";
import { evaluate, type Evaluation, type Objective } from "./objective.ts";

export interface SensitivityOptions {
  seed: number;
  endUs: number;
  faults?: Fault[];
  objective: Objective;
  /** How many variations to run, including the unchanged base case. Default 10. */
  variations?: number;
  /** Traffic multipliers to draw from. Default 0.9, 1, 1.1. */
  trafficScales?: number[];
  /** Service-time multipliers to draw from. Default 0.9, 1, 1.1. */
  serviceScales?: number[];
  /** The engine version to run on. Default: the current one. A replay passes the version that made it. */
  engine?: Engine;
}

export interface Variation { seed: number; trafficScale: number; serviceScale: number }

export interface VariationResult extends Variation { fingerprint: string; evaluation: Evaluation }

export interface LevelStat { scale: number; runs: number; passes: number }

export interface Sensitivity {
  engineVersion: string;
  total: number;
  passes: number;
  results: VariationResult[];
  /** Pass counts by traffic level and by service-time level: shows which assumption the design is sensitive to. */
  byTraffic: LevelStat[];
  byService: LevelStat[];
}

/** Returns a copy of the model with every traffic phase multiplied by `factor`. */
export function scaleTraffic(model: Model, factor: number): Model {
  const m = structuredClone(model);
  for (const n of Object.values(m.nodes)) if (n.kind === "source") for (const p of n.phases) p.rps *= factor;
  return m;
}

/** Returns a copy of the model with every mean service time multiplied by `factor` (kept as whole microseconds). */
export function scaleService(model: Model, factor: number): Model {
  const m = structuredClone(model);
  for (const n of Object.values(m.nodes)) if ("service" in n) n.service.meanUs = Math.max(1, Math.round(n.service.meanUs * factor));
  return m;
}

/** The variations that will run: the base case first, then deterministic draws. */
export function planVariations(opts: SensitivityOptions): Variation[] {
  const total = opts.variations ?? 10;
  const traffic = opts.trafficScales ?? [0.9, 1, 1.1];
  const service = opts.serviceScales ?? [0.9, 1, 1.1];
  const plan: Variation[] = [{ seed: opts.seed, trafficScale: 1, serviceScale: 1 }];
  for (let i = 1; i < total; i++) {
    const t = traffic[Math.floor(uniform(opts.seed, Stream.Variation, 0, i) * traffic.length)]!;
    const s = service[Math.floor(uniform(opts.seed, Stream.Variation, 1, i) * service.length)]!;
    plan.push({ seed: opts.seed + i, trafficScale: t, serviceScale: s });
  }
  return plan;
}

function levels(results: VariationResult[], key: "trafficScale" | "serviceScale"): LevelStat[] {
  const map = new Map<number, LevelStat>();
  for (const r of results) {
    const stat = map.get(r[key]) ?? { scale: r[key], runs: 0, passes: 0 };
    stat.runs++;
    if (r.evaluation.pass) stat.passes++;
    map.set(r[key], stat);
  }
  return [...map.values()].sort((x, y) => x.scale - y.scale);
}

export function sensitivity(model: Model, opts: SensitivityOptions): Sensitivity {
  const engine = opts.engine ?? CURRENT_ENGINE;
  const results: VariationResult[] = planVariations(opts).map((v) => {
    let m = model;
    if (v.trafficScale !== 1) m = scaleTraffic(m, v.trafficScale);
    if (v.serviceScale !== 1) m = scaleService(m, v.serviceScale);
    const r = engine.simulate(m, { seed: v.seed, endUs: opts.endUs, ...(opts.faults ? { faults: opts.faults } : {}) });
    return { ...v, fingerprint: r.fingerprint, evaluation: evaluate(r, opts.objective, m) };
  });
  return {
    engineVersion: engine.version,
    total: results.length,
    passes: results.filter((r) => r.evaluation.pass).length,
    results,
    byTraffic: levels(results, "trafficScale"),
    byService: levels(results, "serviceScale"),
  };
}
