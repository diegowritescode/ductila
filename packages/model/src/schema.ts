/*
 * Architecture model, schema version 1 (ADR-006). DRAFT: pending founder review.
 *
 * Rules that must hold for every future version:
 * - Nodes, edges and groups are maps keyed by a stable id, never ordered arrays,
 *   so concurrent editing (CRDT) and stable diffs stay possible.
 * - Durations are integer microseconds (ADR-003); field names end in `Us`.
 * - No user-visible text lives here except names the user typed (ADR-012).
 * - Invariants between entities are checked by `validateModel`, not assumed.
 */
import * as z from "zod";

export const SCHEMA_VERSION = 1;

const id = z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/);
const us = z.number().int().nonnegative();
const positiveInt = z.number().int().positive();

/** Service-time distribution. `cv` is the coefficient of variation (lognormal only). */
export const serviceTime = z.object({
  dist: z.enum(["const", "exp", "lognormal"]),
  meanUs: us.min(1),
  cv: z.number().min(0).max(10).default(1),
});

/** How a caller behaves when it calls across an edge. */
export const callPolicy = z.object({
  timeoutUs: us.min(1),
  maxRetries: z.number().int().min(0).max(10).default(0),
  backoffBaseUs: us.default(0),
  jitter: z.boolean().default(false),
  /** Retry budget as a fraction of first attempts. 0 means no budget. */
  budgetRatio: z.number().min(0).max(1).default(0),
  /** Consecutive-failure circuit breaker. Absent means none. */
  breaker: z.object({ failureThreshold: positiveInt, openUs: us.min(1) }).optional(),
  /**
   * Bulkhead: the most calls the caller keeps in flight on this connection. A call over the limit fails at once,
   * without being sent. Absent means no limit. A connection pool that does not wait behaves the same way.
   */
  maxConcurrent: positiveInt.optional(),
});

const base = { id, name: z.string().max(120), group: id.optional() };

/**
 * Each request the component completes changes something that must happen once: a charge, an email, a stock
 * movement. Done again for the same request, it is a duplicate (engine 0.10.0 on).
 */
const sideEffect = z.boolean().default(false);

/** Anything that does work: a pool of servers with a bounded queue. */
const capacity = {
  instances: positiveInt,
  /** Concurrent requests one instance serves. */
  concurrency: positiveInt,
  queueLimit: z.number().int().nonnegative(),
  service: serviceTime,
};

/**
 * Pauses: every instance stops at a regular interval, for a fixed time, as in a stop-the-world garbage
 * collection. Work in progress on the instance waits for the pause to end. Instances do not pause together.
 */
const pause = z.object({ everyUs: us.min(1), forUs: us.min(1) }).refine((p) => p.forUs < p.everyUs, { message: "a pause must be shorter than the time between pauses" });

const trafficPhase = z.object({ fromUs: us, rps: z.number().nonnegative() });

export const node = z.discriminatedUnion("kind", [
  z.object({ ...base, kind: z.literal("source"), phases: z.array(trafficPhase).min(1), policy: callPolicy }),
  z.object({ ...base, kind: z.literal("cdn"), hitRatio: z.number().min(0).max(1), service: serviceTime }),
  z.object({ ...base, kind: z.literal("loadBalancer"), algorithm: z.enum(["roundRobin", "leastConnections", "random"]),
    /**
     * Health checks: every this often the balancer checks its targets, and stops sending to one that is down or
     * out of reach until a check finds it back. Absent means none: it keeps sending to a dead target (0.10.0 on).
     */
    healthCheckUs: us.min(1).optional() }),
  z.object({ ...base, kind: z.literal("gateway"), ...capacity, rateLimitRps: z.number().positive().optional() }),
  z.object({ ...base, kind: z.literal("service"), ...capacity, sideEffect, autoscale: z.object({ min: positiveInt, max: positiveInt, targetUtilization: z.number().gt(0).lte(1), provisionUs: us }).optional(), pause: pause.optional() }),
  z.object({ ...base, kind: z.literal("worker"), ...capacity, sideEffect, pause: pause.optional() }),
  z.object({ ...base, kind: z.literal("database"), ...capacity, sideEffect,
    /**
     * Read replicas: copies with the same capacity as the primary. With at least one, reads go to the replicas
     * and writes to the primary. Replication lag is not modelled.
     */
    readReplicas: z.number().int().nonnegative().max(64).default(0),
    /** Share of requests that are reads. Only matters with read replicas. */
    readRatio: z.number().min(0).max(1).default(0.8),
    /** The most requests the database holds at once, served or waiting, on all its copies. One over the limit is rejected. Absent means no limit. */
    connectionLimit: positiveInt.optional(),
    /**
     * Contention: how much each request in progress slows the others down. A request that starts with N in
     * progress takes 1 + contention x (N - 1) times its service time, so more concurrency gives less and less.
     */
    contention: z.number().min(0).max(1).default(0),
    /**
     * Coherency: the cost of keeping requests in progress consistent with each other, which grows with every
     * pair of them. With contention it gives the Universal Scalability Law: N requests in progress take
     * 1 + contention x (N - 1) + coherency x N x (N - 1) times their service time each. Above zero, throughput
     * has a peak: past it, more concurrency serves less.
     */
    coherency: z.number().min(0).max(1).default(0) }),
  z.object({ ...base, kind: z.literal("cache"), ...capacity, steadyHitRatio: z.number().min(0).max(1), warmupUs: us.default(0) }),
  z.object({ ...base, kind: z.literal("queue"), capacityMessages: positiveInt,
    /**
     * How many times a message is handed to a consumer before the queue gives up on it. 1 means at most once:
     * a message whose consumer fails is lost. Above 1, a failed message goes back to the end of the queue,
     * and after the last failure it goes to the dead letters.
     */
    maxDeliveries: positiveInt.max(100).default(1),
    /** Share of messages no consumer can process: each delivery takes its service time and then fails. */
    poisonRatio: z.number().min(0).max(1).default(0) }),
  z.object({ ...base, kind: z.literal("external"), service: serviceTime, errorRate: z.number().min(0).max(1).default(0), sideEffect }),
]);

export const edge = z.object({
  id,
  from: id,
  to: id,
  /** sync: the caller waits and holds its slot. async: the caller hands off and moves on. */
  mode: z.enum(["sync", "async"]),
  policy: callPolicy.optional(),
  /** Share of traffic when a node has several outgoing edges of the same mode. */
  weight: z.number().positive().default(1),
  /** Share of requests that make this call. Below 1, the caller makes it only for some requests. */
  probability: z.number().gt(0).max(1).default(1),
  /**
   * The caller can answer without this call: when it fails, after its retries, the caller goes on without it and
   * the request is served degraded. Only a sync call made by a component after its own work (not a client's, a
   * balancer's or a queue's) can be optional (0.10.0 on).
   */
  optional: z.boolean().default(false),
  /**
   * The call carries an idempotency key: a component with a side effect does it once per request, however many
   * times the call arrives; a repeat whose first time is done is answered at once (0.10.0 on).
   */
  idempotencyKey: z.boolean().default(false),
  /** Network time each way, in microseconds, on top of the time between groups (0.10.0 on). */
  latencyUs: us.default(0),
});

export const group = z.object({ id, name: z.string().max(120), kind: z.enum(["zone", "region", "domain"]) });

export const model = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id,
  name: z.string().max(200),
  nodes: z.record(id, node),
  edges: z.record(id, edge),
  groups: z.record(id, group).default({}),
  /**
   * Network time each way of a call between components in different groups: between two zones, or when either
   * group is a region. Components without a group (clients, a global balancer) add none (0.10.0 on).
   */
  network: z.object({ acrossZonesUs: us.default(0), acrossRegionsUs: us.default(0) }).optional(),
  /** Editor positions. Kept apart from the semantics so a layout change is never a model change. */
  layout: z.record(id, z.object({ x: z.number(), y: z.number() })).default({}),
});

export type Model = z.infer<typeof model>;
export type Node = z.infer<typeof node>;
export type Edge = z.infer<typeof edge>;
export type Group = z.infer<typeof group>;
export type CallPolicy = z.infer<typeof callPolicy>;
export type NodeKind = Node["kind"];
