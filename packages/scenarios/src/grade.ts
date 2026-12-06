/*
 * The stars of a design that passes (06, sections 3 and 7; ADR-024 amendment): one for passing, one for a
 * cost close to the reference's, one for holding at least as much extra traffic as the reference. Hints do
 * not take stars away; they are shown apart.
 */
import { CURRENT_ENGINE, type Engine, type Fault } from "@strukt/engine";
import { loadModel, type Model } from "@strukt/model";
import { costUnits, designCost, trafficMargin } from "@strukt/report";
import { solutionDocument } from "./check.ts";
import type { Scenario } from "./schema.ts";

/** A design whose cost is at most this many times the reference's gets the cost star. */
export const COST_NEAR = 1.25;

export interface Measure { cost: number; margin: number }
export interface Grade extends Measure {
  stars: 1 | 2 | 3;
  costStar: boolean;
  marginStar: boolean;
  reference: Measure;
}

/** The reference's numbers depend only on the scenario and the engine: measured once per process. */
const references = new Map<string, Measure>();

function faults(s: Scenario): Fault[] {
  return s.run.faults.map((f) => ({ ...(f.group !== undefined ? { group: f.group } : { node: f.node! }), kind: f.kind, atUs: f.atUs, untilUs: f.untilUs, ...(f.factor !== undefined ? { factor: f.factor } : {}) }));
}

function measure(s: Scenario, model: Model, units: ReturnType<typeof costUnits>, engine: Engine): Measure {
  const opts = { seed: s.run.seed, endUs: s.run.endUs, faults: faults(s) };
  // An autoscaled service costs what it used: one coarse sampled run gives its servers over time.
  const scales = Object.values(model.nodes).some((n) => n.kind === "service" && n.autoscale);
  const run = scales ? engine.simulate(model, { ...opts, sampleUs: 1_000_000 }) : null;
  return { cost: designCost(model, units, run), margin: trafficMargin(model, { ...opts, objective: s.objective, engine }) };
}

/**
 * Grades a design that passed the scenario. Null for a sandbox, which has no reference. The design is
 * compared with the reference by what it costs and how much more traffic it holds, never by its shape.
 */
export function gradeDesign(s: Scenario, start: Model, design: Model, engine: Engine = CURRENT_ENGINE): Grade | null {
  if (s.kind === "sandbox") return null;
  const solved = loadModel(solutionDocument(s));
  if (!solved.ok) return null;
  const units = costUnits(start, solved.model);
  const key = `${s.id}@${s.version}@${engine.version}`;
  let reference = references.get(key);
  if (!reference) { reference = measure(s, solved.model, units, engine); references.set(key, reference); }
  const mine = measure(s, design, units, engine);
  const costStar = mine.cost <= COST_NEAR * reference.cost + 1e-9;
  const marginStar = mine.margin >= reference.margin;
  return { ...mine, reference, costStar, marginStar, stars: (1 + Number(costStar) + Number(marginStar)) as 1 | 2 | 3 };
}
