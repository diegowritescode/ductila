/*
 * How good a design that passes is (06, section 3; ADR-024 amendment): what it costs and how much more
 * traffic it holds. Both are compared with the level's reference, never with its shape.
 */
import { CURRENT_ENGINE, type Engine, type Fault, type RunResult } from "@strukt/engine";
import type { Model, Node, NodeKind } from "@strukt/model";
import { evaluate, type Objective } from "./objective.ts";
import { scaleTraffic } from "./sensitivity.ts";

/**
 * What one unit of each kind weighs. Relative, not money: the engine knows no prices. A database copy weighs
 * as three servers; an entry point or a cache, half of one. Components without capacity weigh a fixed amount,
 * and the clients and outside services are not the player's to pay for.
 */
export const COST_WEIGHTS: Record<NodeKind, number> = {
  source: 0, external: 0,
  service: 1, worker: 1, database: 3,
  gateway: 0.5, cache: 0.5,
  loadBalancer: 0.25, cdn: 0.5, queue: 0.25,
};

/** Kinds whose cost grows with their capacity (instances x concurrency). The rest cost their weight once. */
const SIZED = new Set<NodeKind>(["service", "worker", "database", "gateway", "cache"]);

type Sized = Extract<Node, { instances: number; concurrency: number }>;
const isSized = (n: Node): n is Sized => SIZED.has(n.kind);

/**
 * The size of one unit of each kind in this level: the concurrency of one instance of that kind in the starting
 * design, or else in the reference. A level's numbers range from 10 to 5,000 slots per instance, so capacity is
 * counted in the level's own units: doubling a component's concurrency costs as much as doubling its instances.
 */
export function costUnits(...designs: Model[]): Partial<Record<NodeKind, number>> {
  const units: Partial<Record<NodeKind, number>> = {};
  for (const m of designs) {
    for (const id of Object.keys(m.nodes).sort()) {
      const n = m.nodes[id]!;
      if (isSized(n) && units[n.kind] === undefined) units[n.kind] = n.concurrency;
    }
  }
  return units;
}

/**
 * The slots a component holds on average over the run. An autoscaled service is paid for the servers it had,
 * which the run's samples give; anything else, for what it was given. Read replicas count as copies.
 */
function slots(id: string, n: Sized, run: RunResult | null): number {
  if (n.kind === "service" && n.autoscale && run && run.samples.length > 0) {
    const i = run.nodes.findIndex((t) => t.id === id);
    if (i >= 0) return run.samples.reduce((sum, row) => sum + row[i]!.servers, 0) / run.samples.length;
  }
  const copies = n.kind === "database" ? 1 + n.readReplicas : 1;
  return n.instances * n.concurrency * copies;
}

/**
 * The cost of a design in capacity units: for each component, its weight times its slots counted in the level's
 * unit for that kind. `run`, sampled, gives what an autoscaled service actually used.
 */
export function designCost(model: Model, units: Partial<Record<NodeKind, number>>, run: RunResult | null = null): number {
  let cost = 0;
  for (const [id, n] of Object.entries(model.nodes)) {
    const w = COST_WEIGHTS[n.kind];
    if (w === 0) continue;
    if (!isSized(n)) { cost += w; continue; }
    cost += w * slots(id, n, run) / (units[n.kind] ?? n.concurrency);
  }
  return Math.round(cost * 100) / 100;
}

/** The traffic multipliers tried, in order. The margin is the last one held before the first that is not. */
export const MARGIN_LADDER = [1.1, 1.25, 1.5, 2] as const;

export interface MarginOptions { seed: number; endUs: number; faults?: Fault[]; objective: Objective; engine?: Engine }

/**
 * How much more traffic a design holds: every traffic phase multiplied by each step of the ladder, on the
 * level's own seed and faults, until the objective is missed. 1 means it holds only the traffic it was given.
 */
export function trafficMargin(model: Model, opts: MarginOptions): number {
  return climb(model, MARGIN_LADDER, opts).holds;
}

/** The steps "how far does it hold" climbs (10, idea 5): the margin's ladder, then on to five times the traffic. */
export const STRESS_LADDER = [...MARGIN_LADDER, 2.5, 3, 4, 5] as const;

/** How far a design holds. `breaksAt`: the first step it misses the objective at; absent when it holds every step. */
export interface Stress { holds: number; breaksAt?: number }

/**
 * Every traffic phase multiplied by each step of a ladder, on the level's own seed and faults, until the objective is
 * missed. `holds` is 1 when even the first step misses it.
 */
function climb(model: Model, ladder: readonly number[], opts: MarginOptions): Stress {
  const engine = opts.engine ?? CURRENT_ENGINE;
  let holds = 1;
  for (const factor of ladder) {
    const scaled = scaleTraffic(model, factor);
    const run = engine.simulate(scaled, { seed: opts.seed, endUs: opts.endUs, ...(opts.faults ? { faults: opts.faults } : {}) });
    if (!evaluate(run, opts.objective, scaled).pass) return { holds, breaksAt: factor };
    holds = factor;
  }
  return { holds };
}

/** How far a design holds on the stress ladder, and the step where it gives way (10, idea 5). */
export function stressTraffic(model: Model, opts: MarginOptions): Stress {
  return climb(model, STRESS_LADDER, opts);
}
