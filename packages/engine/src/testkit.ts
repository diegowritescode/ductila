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
