/* Model builders shared by tests and by the golden suite. Not part of the public API. */
import { loadModel, type Model } from "@strukt/model";

export const MS = 1000;
export const SEC = 1_000_000;

export function mustLoad(doc: unknown): Model {
  const r = loadModel(doc);
  if (!r.ok) throw new Error("invalid test model: " + JSON.stringify(r.issues));
  return r.model;
}

/** One M/M/c service fed at a constant rate. */
export function saturationModel(rps: number, servers = 10, meanUs = 10 * MS): Model {
  return mustLoad({
    schemaVersion: 1, id: "saturation", name: "Saturation",
    nodes: {
      client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps }], policy: { timeoutUs: 3600 * SEC } },
      svc: { id: "svc", name: "Service", kind: "service", instances: 1, concurrency: servers, queueLimit: 1_000_000, service: { dist: "exp", meanUs } },
    },
    edges: { e1: { id: "e1", from: "client", to: "svc", mode: "sync" } },
  });
}

export type RetryPolicyName = "none" | "naive" | "backoff" | "budget";

function retryPolicy(name: RetryPolicyName, timeoutUs: number): Record<string, unknown> {
  switch (name) {
    case "none": return { timeoutUs };
    case "naive": return { timeoutUs, maxRetries: 3 };
    case "backoff": return { timeoutUs, maxRetries: 3, backoffBaseUs: 100 * MS, jitter: true };
    case "budget": return { timeoutUs, maxRetries: 3, backoffBaseUs: 100 * MS, jitter: true, budgetRatio: 0.1 };
  }
}

/**
 * The retry storm calibrated in experiment E-9: client -> api -> db, the db serves 400 rps,
 * load at 70 %, a 10 s spike to 150 %, then back to 70 %.
 */
export function retryStormModel(policy: RetryPolicyName, dbConcurrency = 20): Model {
  return mustLoad({
    schemaVersion: 1, id: "retry-storm", name: "Retry storm",
    nodes: {
      client: { id: "client", name: "Client", kind: "source", policy: retryPolicy(policy, 1000 * MS),
        phases: [{ fromUs: 0, rps: 280 }, { fromUs: 20 * SEC, rps: 600 }, { fromUs: 30 * SEC, rps: 280 }] },
      api: { id: "api", name: "API", kind: "service", instances: 4, concurrency: 100, queueLimit: 2000, service: { dist: "lognormal", meanUs: 2 * MS, cv: 0.5 } },
      db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: dbConcurrency, queueLimit: 800, service: { dist: "lognormal", meanUs: 50 * MS, cv: 0.7 } },
    },
    edges: {
      e1: { id: "e1", from: "client", to: "api", mode: "sync" },
      e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: retryPolicy(policy, 500 * MS) },
    },
  });
}

/** A service that calls two dependencies one after the other; the second one fails some of the time. */
export function fanOutModel(errorRate = 0): Model {
  const policy = { timeoutUs: 2 * SEC };
  return mustLoad({
    schemaVersion: 1, id: "fan-out", name: "Fan out",
    nodes: {
      client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 50 }], policy: { timeoutUs: 5 * SEC } },
      svc: { id: "svc", name: "Service", kind: "service", instances: 1, concurrency: 1000, queueLimit: 100, service: { dist: "const", meanUs: 1 * MS } },
      a: { id: "a", name: "Dep A", kind: "external", service: { dist: "const", meanUs: 20 * MS } },
      b: { id: "b", name: "Dep B", kind: "external", service: { dist: "const", meanUs: 30 * MS }, errorRate },
    },
    edges: {
      e1: { id: "e1", from: "client", to: "svc", mode: "sync" },
      e2: { id: "e2", from: "svc", to: "a", mode: "sync", policy },
      e3: { id: "e3", from: "svc", to: "b", mode: "sync", policy },
    },
  });
}

/** Erlang C: mean wait in queue for M/M/c, in microseconds. */
export function erlangCWaitUs(rps: number, servers: number, meanUs: number): number {
  const a = (rps * meanUs) / 1_000_000;
  const rho = a / servers;
  let term = 1;
  let sum = 1;
  for (let n = 1; n < servers; n++) {
    term = (term * a) / n;
    sum += term;
  }
  const last = (term * a) / servers;
  const pWait = last / (1 - rho) / (sum + last / (1 - rho));
  return (pWait * meanUs) / (servers * (1 - rho));
}

/**
 * A model that exercises every component kind and behaviour at once: CDN, gateway with a rate limit,
 * load balancer, autoscaled services, cache with warm-up, database, async queue, worker and an
 * external dependency with errors behind a circuit breaker.
 */
export function everythingModel(): Model {
  const call = (timeoutMs: number, extra: Record<string, unknown> = {}) => ({ timeoutUs: timeoutMs * MS, ...extra });
  const svc = (id: string) => ({ id, name: id, kind: "service", instances: 2, concurrency: 20, queueLimit: 300, service: { dist: "lognormal", meanUs: 4 * MS, cv: 0.6 }, autoscale: { min: 2, max: 8, targetUtilization: 0.7, provisionUs: 4 * SEC } });
  return mustLoad({
    schemaVersion: 1, id: "everything", name: "Everything",
    nodes: {
      client: { id: "client", name: "Client", kind: "source", policy: call(2000, { maxRetries: 1, backoffBaseUs: 50 * MS, jitter: true, budgetRatio: 0.2 }),
        phases: [{ fromUs: 0, rps: 300 }, { fromUs: 15 * SEC, rps: 900 }, { fromUs: 30 * SEC, rps: 300 }] },
      cdn: { id: "cdn", name: "CDN", kind: "cdn", hitRatio: 0.3, service: { dist: "const", meanUs: 1 * MS } },
      gw: { id: "gw", name: "Gateway", kind: "gateway", instances: 1, concurrency: 2000, queueLimit: 500, service: { dist: "const", meanUs: 1 * MS }, rateLimitRps: 500 },
      lb: { id: "lb", name: "LB", kind: "loadBalancer", algorithm: "leastConnections" },
      api1: svc("api1"),
      api2: svc("api2"),
      cache: { id: "cache", name: "Cache", kind: "cache", instances: 1, concurrency: 500, queueLimit: 200, service: { dist: "exp", meanUs: 500 }, steadyHitRatio: 0.7, warmupUs: 10 * SEC },
      db: { id: "db", name: "DB", kind: "database", instances: 1, concurrency: 30, queueLimit: 500, service: { dist: "lognormal", meanUs: 12 * MS, cv: 0.8 } },
      pay: { id: "pay", name: "Payments", kind: "external", service: { dist: "lognormal", meanUs: 30 * MS, cv: 1 }, errorRate: 0.02 },
      q: { id: "q", name: "Events", kind: "queue", capacityMessages: 5000 },
      worker: { id: "worker", name: "Worker", kind: "worker", instances: 2, concurrency: 5, queueLimit: 0, service: { dist: "exp", meanUs: 40 * MS } },
    },
    edges: {
      e01: { id: "e01", from: "client", to: "cdn", mode: "sync" },
      e02: { id: "e02", from: "cdn", to: "gw", mode: "sync", policy: call(1500) },
      e03: { id: "e03", from: "gw", to: "lb", mode: "sync", policy: call(1200) },
      e04: { id: "e04", from: "lb", to: "api1", mode: "sync", policy: call(1000) },
      e05: { id: "e05", from: "lb", to: "api2", mode: "sync", policy: call(1000) },
      e06: { id: "e06", from: "api1", to: "cache", mode: "sync", policy: call(300, { maxRetries: 2, backoffBaseUs: 20 * MS, jitter: true, budgetRatio: 0.1 }) },
      e07: { id: "e07", from: "api2", to: "cache", mode: "sync", policy: call(300, { maxRetries: 2, backoffBaseUs: 20 * MS, jitter: true, budgetRatio: 0.1 }) },
      e08: { id: "e08", from: "cache", to: "db", mode: "sync", policy: call(250) },
      e09: { id: "e09", from: "api1", to: "pay", mode: "sync", policy: call(200, { maxRetries: 1, breaker: { failureThreshold: 5, openUs: 1 * SEC } }) },
      e10: { id: "e10", from: "api1", to: "q", mode: "async" },
      e11: { id: "e11", from: "api2", to: "q", mode: "async" },
      e12: { id: "e12", from: "q", to: "worker", mode: "async" },
    },
  });
}

/** A service behind a bulkhead calls a database whose queries slow each other down. */
export function bulkheadModel(): Model {
  return mustLoad({
    schemaVersion: 1, id: "bulkhead", name: "Bulkhead",
    nodes: {
      client: { id: "client", name: "Client", kind: "source", policy: { timeoutUs: 2 * SEC }, phases: [{ fromUs: 0, rps: 200 }, { fromUs: 20 * SEC, rps: 700 }, { fromUs: 40 * SEC, rps: 200 }] },
      api: { id: "api", name: "API", kind: "service", instances: 2, concurrency: 50, queueLimit: 200, service: { dist: "lognormal", meanUs: 3 * MS, cv: 0.5 } },
      db: { id: "db", name: "DB", kind: "database", instances: 1, concurrency: 20, queueLimit: 100, service: { dist: "lognormal", meanUs: 15 * MS, cv: 0.7 }, contention: 0.05 },
    },
    edges: {
      e01: { id: "e01", from: "client", to: "api", mode: "sync" },
      e02: { id: "e02", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 400 * MS, maxRetries: 1, maxConcurrent: 30 } },
    },
  });
}

/** A database with read replicas, contention and a connection limit, pushed past what its primary carries. */
export function replicasModel(): Model {
  return mustLoad({
    schemaVersion: 1, id: "replicas", name: "Replicas",
    nodes: {
      client: { id: "client", name: "Client", kind: "source", policy: { timeoutUs: 2 * SEC, maxRetries: 1 }, phases: [{ fromUs: 0, rps: 400 }, { fromUs: 20 * SEC, rps: 1600 }, { fromUs: 40 * SEC, rps: 400 }] },
      api: { id: "api", name: "API", kind: "service", instances: 4, concurrency: 100, queueLimit: 400, service: { dist: "lognormal", meanUs: 2 * MS, cv: 0.5 } },
      db: { id: "db", name: "DB", kind: "database", instances: 1, concurrency: 10, queueLimit: 60, service: { dist: "lognormal", meanUs: 12 * MS, cv: 0.7 }, contention: 0.03, readReplicas: 2, readRatio: 0.75, connectionLimit: 90 },
    },
    edges: {
      e01: { id: "e01", from: "client", to: "api", mode: "sync" },
      e02: { id: "e02", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 500 * MS } },
    },
  });
}

export const REPLICAS_FAULTS = [{ node: "db", kind: "down" as const, atUs: 50 * SEC, untilUs: 52 * SEC }];

/** A queue that hands failed messages out again, with poison messages and a worker that crashes. */
export function redeliveryModel(): Model {
  return mustLoad({
    schemaVersion: 1, id: "redelivery", name: "Redelivery",
    nodes: {
      client: { id: "client", name: "Client", kind: "source", policy: { timeoutUs: 2 * SEC }, phases: [{ fromUs: 0, rps: 60 }, { fromUs: 20 * SEC, rps: 150 }, { fromUs: 35 * SEC, rps: 60 }] },
      api: { id: "api", name: "API", kind: "service", instances: 2, concurrency: 50, queueLimit: 200, service: { dist: "lognormal", meanUs: 3 * MS, cv: 0.5 } },
      q: { id: "q", name: "Jobs", kind: "queue", capacityMessages: 2000, maxDeliveries: 4, poisonRatio: 0.1 },
      worker: { id: "worker", name: "Worker", kind: "worker", instances: 2, concurrency: 5, queueLimit: 0, service: { dist: "exp", meanUs: 80 * MS } },
      db: { id: "db", name: "DB", kind: "database", instances: 1, concurrency: 20, queueLimit: 50, service: { dist: "lognormal", meanUs: 10 * MS, cv: 0.7 } },
    },
    edges: {
      e01: { id: "e01", from: "client", to: "api", mode: "sync" },
      e02: { id: "e02", from: "api", to: "q", mode: "async" },
      e03: { id: "e03", from: "q", to: "worker", mode: "async" },
      e04: { id: "e04", from: "worker", to: "db", mode: "sync", policy: { timeoutUs: 300 * MS } },
    },
  });
}

export const REDELIVERY_FAULTS = [
  { node: "worker", kind: "down" as const, atUs: 45 * SEC, untilUs: 48 * SEC },
  { node: "db", kind: "down" as const, atUs: 55 * SEC, untilUs: 57 * SEC },
];

/** Services and a worker whose instances pause, as in a stop-the-world garbage collection. */
export function pausesModel(): Model {
  return mustLoad({
    schemaVersion: 1, id: "pauses", name: "Pauses",
    nodes: {
      client: { id: "client", name: "Client", kind: "source", policy: { timeoutUs: 400 * MS, maxRetries: 1, backoffBaseUs: 50 * MS, jitter: true }, phases: [{ fromUs: 0, rps: 300 }, { fromUs: 20 * SEC, rps: 700 }, { fromUs: 40 * SEC, rps: 300 }] },
      api: { id: "api", name: "API", kind: "service", instances: 3, concurrency: 20, queueLimit: 200, service: { dist: "lognormal", meanUs: 20 * MS, cv: 0.6 }, pause: { everyUs: 3 * SEC, forUs: 250 * MS },
        autoscale: { min: 3, max: 6, targetUtilization: 0.7, provisionUs: 5 * SEC } },
      q: { id: "q", name: "Jobs", kind: "queue", capacityMessages: 5000 },
      worker: { id: "worker", name: "Worker", kind: "worker", instances: 2, concurrency: 4, queueLimit: 0, service: { dist: "exp", meanUs: 15 * MS }, pause: { everyUs: 10 * SEC, forUs: 1500 * MS } },
    },
    edges: {
      e01: { id: "e01", from: "client", to: "api", mode: "sync" },
      e02: { id: "e02", from: "api", to: "q", mode: "async" },
      e03: { id: "e03", from: "q", to: "worker", mode: "async" },
    },
  });
}

/** Two zones behind a balancer, with a shared queue: one zone is cut off, then the other is lost. */
export function zonesModel(): Model {
  const call = (timeoutMs: number, extra: Record<string, unknown> = {}) => ({ timeoutUs: timeoutMs * MS, ...extra });
  const api = (id: string, group: string) => ({ id, name: id, kind: "service", group, instances: 2, concurrency: 25, queueLimit: 200, service: { dist: "lognormal", meanUs: 6 * MS, cv: 0.5 } });
  const db = (id: string, group: string) => ({ id, name: id, kind: "database", group, instances: 1, concurrency: 30, queueLimit: 100, service: { dist: "lognormal", meanUs: 8 * MS, cv: 0.7 } });
  return mustLoad({
    schemaVersion: 1, id: "zones", name: "Zones",
    groups: { za: { id: "za", name: "A", kind: "zone" }, zb: { id: "zb", name: "B", kind: "zone" } },
    nodes: {
      client: { id: "client", name: "Client", kind: "source", policy: call(1500, { maxRetries: 1, backoffBaseUs: 50 * MS, jitter: true, budgetRatio: 0.2 }), phases: [{ fromUs: 0, rps: 400 }] },
      lb: { id: "lb", name: "LB", kind: "loadBalancer", algorithm: "leastConnections" },
      apia: api("apia", "za"), dba: db("dba", "za"),
      apib: api("apib", "zb"), dbb: db("dbb", "zb"),
      q: { id: "q", name: "Events", kind: "queue", capacityMessages: 20_000, maxDeliveries: 3 },
      worker: { id: "worker", name: "Worker", kind: "worker", group: "zb", instances: 1, concurrency: 10, queueLimit: 0, service: { dist: "exp", meanUs: 15 * MS } },
    },
    edges: {
      e01: { id: "e01", from: "client", to: "lb", mode: "sync" },
      e02: { id: "e02", from: "lb", to: "apia", mode: "sync", policy: call(300, { breaker: { failureThreshold: 5, openUs: 2 * SEC } }) },
      e03: { id: "e03", from: "lb", to: "apib", mode: "sync", policy: call(300, { breaker: { failureThreshold: 5, openUs: 2 * SEC } }) },
      e04: { id: "e04", from: "apia", to: "dba", mode: "sync", policy: call(150) },
      e05: { id: "e05", from: "apib", to: "dbb", mode: "sync", policy: call(150) },
      e06: { id: "e06", from: "apia", to: "q", mode: "async" },
      e07: { id: "e07", from: "apib", to: "q", mode: "async" },
      e08: { id: "e08", from: "q", to: "worker", mode: "async" },
    },
  });
}

export const ZONES_FAULTS = [
  { group: "zb", kind: "partition" as const, atUs: 15 * SEC, untilUs: 25 * SEC },
  { group: "za", kind: "down" as const, atUs: 40 * SEC, untilUs: 46 * SEC },
  { group: "zb", kind: "slow" as const, atUs: 55 * SEC, untilUs: 60 * SEC, factor: 3 },
];

export const BULKHEAD_FAULTS = [{ node: "db", kind: "slow" as const, atUs: 50 * SEC, untilUs: 55 * SEC, factor: 6 }];

export const EVERYTHING_FAULTS = [
  { node: "cache", kind: "down" as const, atUs: 40 * SEC, untilUs: 43 * SEC },
  { node: "db", kind: "slow" as const, atUs: 50 * SEC, untilUs: 55 * SEC, factor: 4 },
  { node: "pay", kind: "down" as const, atUs: 60 * SEC, untilUs: 66 * SEC },
];

/**
 * What 0.10.0 added, together: two regions behind a balancer with health checks, network time between them, an
 * optional call to recommendations, and a payment gateway with a side effect, called with retries, half of it
 * with an idempotency key.
 */
export function degradationModel(): Model {
  const call = (timeoutMs: number, extra: Record<string, unknown> = {}) => ({ timeoutUs: timeoutMs * MS, ...extra });
  const api = (id: string, group: string) => ({ id, name: id, kind: "service", group, instances: 2, concurrency: 40, queueLimit: 200, service: { dist: "lognormal", meanUs: 4 * MS, cv: 0.5 } });
  return mustLoad({
    schemaVersion: 1, id: "degradation", name: "Degradation",
    groups: { ra: { id: "ra", name: "A", kind: "region" }, rb: { id: "rb", name: "B", kind: "region" } },
    network: { acrossZonesUs: MS, acrossRegionsUs: 35 * MS },
    nodes: {
      client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 300 }, { fromUs: 30 * SEC, rps: 450 }], policy: { timeoutUs: 2 * SEC, maxRetries: 1, backoffBaseUs: 200 * MS, jitter: true } },
      lb: { id: "lb", name: "Balancer", kind: "loadBalancer", algorithm: "roundRobin", healthCheckUs: 2 * SEC },
      apia: api("apia", "ra"), apib: api("apib", "rb"),
      recs: { id: "recs", name: "Recommendations", kind: "service", group: "ra", instances: 1, concurrency: 30, queueLimit: 50, service: { dist: "lognormal", meanUs: 20 * MS, cv: 0.8 } },
      db: { id: "db", name: "Orders", kind: "database", group: "ra", instances: 1, concurrency: 40, queueLimit: 200, sideEffect: true, service: { dist: "lognormal", meanUs: 8 * MS, cv: 0.6 } },
      pay: { id: "pay", name: "Payments", kind: "external", sideEffect: true, errorRate: 0.02, service: { dist: "lognormal", meanUs: 120 * MS, cv: 1 } },
    },
    edges: {
      e01: { id: "e01", from: "client", to: "lb", mode: "sync" },
      e02: { id: "e02", from: "lb", to: "apia", mode: "sync", policy: call(800) },
      e03: { id: "e03", from: "lb", to: "apib", mode: "sync", policy: call(800) },
      e04: { id: "e04", from: "apia", to: "recs", mode: "sync", optional: true, policy: call(60) },
      e05: { id: "e05", from: "apib", to: "recs", mode: "sync", optional: true, policy: call(60) },
      e06: { id: "e06", from: "apia", to: "pay", mode: "sync", policy: call(150, { maxRetries: 2 }) },
      e07: { id: "e07", from: "apib", to: "pay", mode: "sync", idempotencyKey: true, policy: call(150, { maxRetries: 2 }) },
      e08: { id: "e08", from: "apia", to: "db", mode: "sync", policy: call(300) },
      e09: { id: "e09", from: "apib", to: "db", mode: "sync", latencyUs: 2 * MS, policy: call(300) },
    },
  });
}

export const DEGRADATION_FAULTS = [
  { node: "recs", kind: "slow" as const, atUs: 15 * SEC, untilUs: 25 * SEC, factor: 8 },
  { node: "apia", kind: "down" as const, atUs: 40 * SEC, untilUs: 50 * SEC },
  { group: "rb", kind: "partition" as const, atUs: 55 * SEC, untilUs: 60 * SEC },
];
