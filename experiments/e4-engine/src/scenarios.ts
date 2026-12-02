import type { Model, CallPolicy } from "./model.ts";
import { SEC, MS, NO_RETRY } from "./model.ts";

/** S1: one M/M/c service, used to check the engine against Erlang C. */
export function saturation(rps: number, servers = 10, serviceMeanUs = 10 * MS, seconds = 120): Model {
  return {
    nodes: [{ id: "svc", servers, queueLimit: 1_000_000, serviceMeanUs, dist: "exp", serviceCv: 1, downstream: -1, call: null }],
    entry: 0,
    client: { ...NO_RETRY, timeoutUs: 3600 * SEC },
    phases: [{ fromUs: 0, rps }],
    endUs: seconds * SEC,
  };
}

export type RetryPolicyName = "none" | "naive" | "backoff" | "budget";

export function retryPolicy(name: RetryPolicyName, timeoutUs: number): CallPolicy {
  switch (name) {
    case "none": return { timeoutUs, maxRetries: 0, backoffBaseUs: 0, jitter: false, budgetRatio: 0 };
    case "naive": return { timeoutUs, maxRetries: 3, backoffBaseUs: 0, jitter: false, budgetRatio: 0 };
    case "backoff": return { timeoutUs, maxRetries: 3, backoffBaseUs: 100 * MS, jitter: true, budgetRatio: 0 };
    case "budget": return { timeoutUs, maxRetries: 3, backoffBaseUs: 100 * MS, jitter: true, budgetRatio: 0.1 };
  }
}

/**
 * S3: retry storm. Client -> api -> db. The db can serve 2,000 rps.
 * Load sits at 70 %, spikes to 150 % for 10 s, then returns to 70 %.
 * The question: after the spike ends, does goodput recover?
 */
export function retryStorm(policy: RetryPolicyName, scale = 1): Model {
  return {
    nodes: [
      { id: "api", servers: 400 * scale, queueLimit: 2000 * scale, serviceMeanUs: 2 * MS, dist: "lognormal", serviceCv: 0.5, downstream: 1, call: retryPolicy(policy, 500 * MS) },
      { id: "db", servers: 20 * scale, queueLimit: 4000 * scale, serviceMeanUs: 10 * MS, dist: "lognormal", serviceCv: 0.7, downstream: -1, call: null },
    ],
    entry: 0,
    client: retryPolicy(policy, 1 * SEC),
    phases: [
      { fromUs: 0, rps: 1400 * scale },
      { fromUs: 20 * SEC, rps: 3000 * scale },
      { fromUs: 30 * SEC, rps: 1400 * scale },
    ],
    endUs: 90 * SEC,
  };
}

/** S2: three synchronous hops with timeouts, steady load at about 80 %. */
export function chain3(rps = 800): Model {
  const call: CallPolicy = { timeoutUs: 300 * MS, maxRetries: 1, backoffBaseUs: 20 * MS, jitter: true, budgetRatio: 0 };
  return {
    nodes: [
      { id: "edge", servers: 200, queueLimit: 1000, serviceMeanUs: 1 * MS, dist: "lognormal", serviceCv: 0.5, downstream: 1, call },
      { id: "svc", servers: 100, queueLimit: 1000, serviceMeanUs: 5 * MS, dist: "lognormal", serviceCv: 0.8, downstream: 2, call },
      { id: "db", servers: 10, queueLimit: 500, serviceMeanUs: 10 * MS, dist: "lognormal", serviceCv: 1.0, downstream: -1, call: null },
    ],
    entry: 0,
    client: { timeoutUs: 1 * SEC, maxRetries: 1, backoffBaseUs: 50 * MS, jitter: true, budgetRatio: 0 },
    phases: [{ fromUs: 0, rps }],
    endUs: 60 * SEC,
  };
}

/** Erlang C: mean wait in queue for M/M/c, in the same time unit as the service mean. */
export function erlangCWait(rps: number, servers: number, serviceMeanUs: number): number {
  const a = rps * serviceMeanUs / 1_000_000; // offered load in erlangs
  const rho = a / servers;
  if (rho >= 1) return Infinity;
  let term = 1; // a^n / n!
  let sum = 1;
  for (let n = 1; n < servers; n++) { term = term * a / n; sum += term; }
  const last = term * a / servers; // a^c / c!
  const pWait = (last / (1 - rho)) / (sum + last / (1 - rho));
  return pWait * serviceMeanUs / (servers * (1 - rho));
}
