/* Bundled into the E-3 page: runs the E-4 prototype engine and returns a time series for the views. */
import { runDes } from "../e4-engine/src/des.ts";
import { retryStorm, type RetryPolicyName } from "../e4-engine/src/scenarios.ts";

export function simulate(policy: RetryPolicyName, seed = 1) {
  const model = retryStorm(policy);
  const rows: number[][] = [];
  const result = runDes(model, { seed, sample: { everyUs: 100_000, rows } });
  return {
    rows, hash: result.hash, events: result.events,
    p50Ms: result.p50Us / 1000, p99Ms: result.p99Us / 1000,
    nodes: model.nodes.map((n) => ({ id: n.id, servers: n.servers, queueLimit: n.queueLimit, serviceMeanMs: n.serviceMeanUs / 1000 })),
    phases: model.phases.map((p) => ({ fromSec: p.fromUs / 1e6, rps: p.rps })),
    endSec: model.endUs / 1e6,
  };
}
