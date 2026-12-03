/*
 * The canonical experiments of Strukt Lab (R-03). One definition feeds both sides: the real
 * components in containers and the engine. If the two disagree, it is not because they were
 * given different parameters.
 */
export interface Component { servers: number; queueLimit: number; serviceMeanMs: number; serviceCv: number }
export interface Policy { maxRetries: number; backoffBaseMs: number; jitter: boolean; budgetRatio: number }
export interface Phase { fromSec: number; rps: number }

/** One alternative of an experiment: the system and the traffic it gets. */
export interface Variant {
  id: string;
  /** Present: client → api → db. Absent: client → db. */
  api?: Component & { callTimeoutMs: number };
  db: Component;
  clientTimeoutMs: number;
  /** How the client retries, and the api too when there is one. */
  policy: Policy;
  phases: Phase[];
  endSec: number;
}

export interface Experiment { id: "saturation" | "retry-storm"; reps: number; seeds: number[]; variants: Variant[] }

const NO_RETRIES: Policy = { maxRetries: 0, backoffBaseMs: 0, jitter: false, budgetRatio: 0 };
/** 20 slots of 50 ms each: it serves 400 requests per second. */
const DB: Component = { servers: 20, queueLimit: 800, serviceMeanMs: 50, serviceCv: 0.7 };
export const DB_CAPACITY_RPS = (DB.servers * 1000) / DB.serviceMeanMs;

/** Experiment 1. One service under a constant load, from 30 % to 110 % of what it can serve. */
export const SATURATION_RPS = [120, 200, 280, 320, 360, 380, 400, 440];
export const saturation: Experiment = {
  id: "saturation", reps: 3, seeds: [1, 2, 3, 4, 5],
  variants: SATURATION_RPS.map((rps) => ({ id: `rps-${rps}`, db: DB, clientTimeoutMs: 1000, policy: NO_RETRIES, phases: [{ fromSec: 0, rps }], endSec: 30 })),
};

/**
 * Experiment 3. A database at 70 % of its capacity takes ten seconds of 150 %. What decides whether
 * the system comes back is how the client and the api retry.
 */
export const RETRY_POLICIES: Record<string, Policy> = {
  none: NO_RETRIES,
  immediate: { maxRetries: 3, backoffBaseMs: 0, jitter: false, budgetRatio: 0 },
  backoff: { maxRetries: 3, backoffBaseMs: 100, jitter: true, budgetRatio: 0 },
  budget: { maxRetries: 3, backoffBaseMs: 100, jitter: true, budgetRatio: 0.1 },
};
export const SPIKE = { fromSec: 20, toSec: 30 };
export const retryStorm: Experiment = {
  id: "retry-storm", reps: 3, seeds: [1, 2, 3, 4, 5],
  variants: Object.entries(RETRY_POLICIES).map(([id, policy]) => ({
    id, policy, db: DB, clientTimeoutMs: 1000,
    api: { servers: 400, queueLimit: 2000, serviceMeanMs: 2, serviceCv: 0.5, callTimeoutMs: 500 },
    phases: [{ fromSec: 0, rps: 280 }, { fromSec: SPIKE.fromSec, rps: 600 }, { fromSec: SPIKE.toSec, rps: 280 }],
    endSec: 70,
  })),
};

export const EXPERIMENTS: Experiment[] = [saturation, retryStorm];

const MS = 1000, SEC = 1_000_000;

/** The same variant as a model document for the engine. */
export function toModel(v: Variant): unknown {
  const policy = (timeoutMs: number) => ({ timeoutUs: timeoutMs * MS, maxRetries: v.policy.maxRetries, backoffBaseUs: v.policy.backoffBaseMs * MS, jitter: v.policy.jitter, budgetRatio: v.policy.budgetRatio });
  const node = (id: string, kind: "service" | "database", c: Component) => ({ id, name: id, kind, instances: 1, concurrency: c.servers, queueLimit: c.queueLimit, service: { dist: c.serviceCv > 0 ? "lognormal" : "const", meanUs: c.serviceMeanMs * MS, cv: c.serviceCv } });
  const nodes: Record<string, unknown> = {
    client: { id: "client", name: "client", kind: "source", phases: v.phases.map((p) => ({ fromUs: p.fromSec * SEC, rps: p.rps })), policy: policy(v.clientTimeoutMs) },
    db: node("db", "database", v.db),
  };
  const edges: Record<string, unknown> = {};
  if (v.api) {
    nodes.api = node("api", "service", v.api);
    edges.e1 = { id: "e1", from: "client", to: "api", mode: "sync" };
    edges.e2 = { id: "e2", from: "api", to: "db", mode: "sync", policy: policy(v.api.callTimeoutMs) };
  } else edges.e1 = { id: "e1", from: "client", to: "db", mode: "sync" };
  return { schemaVersion: 1, id: v.id, name: v.id, nodes, edges };
}
