/*
 * Runs the exploration's two designs in the real engine and writes what the views draw, so every number
 * on the page comes from a run: `node gen.ts` (Node 24 runs TypeScript). Output: src/series.json.
 */
import { writeFileSync } from "node:fs";
import { simulate, ENGINE_VERSION } from "../../packages/engine/src/index.ts";
import { loadModel } from "../../packages/model/src/index.ts";

const S = 1_000_000;
const client = { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 200 }, { fromUs: 8 * S, rps: 1000 }, { fromUs: 24 * S, rps: 200 }], policy: { timeoutUs: 1 * S } };
const api = (instances: number) => ({ id: "api", name: "API", kind: "service", instances, concurrency: 4, queueLimit: 60, service: { dist: "exp", meanUs: 9000, cv: 1 } });
const db = { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 40, queueLimit: 400, service: { dist: "exp", meanUs: 1500, cv: 1 } };
const design = (instances: number) => ({
  schemaVersion: 1, id: `explore-${instances}`, name: "Exploration",
  nodes: { client, api: api(instances), db },
  edges: { e1: { id: "e1", from: "client", to: "api", mode: "sync" }, e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 500_000 } } },
});

const END = 32 * S, TICK = 100_000;
function run(instances: number) {
  const parsed = loadModel(design(instances));
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.issues));
  const r = simulate(parsed.model, { seed: 7, endUs: END, sampleUs: TICK });
  // Nodes come back in the engine's order; the page reads them as client, api, db.
  const order = ["client", "api", "db"].map((id) => r.nodes.findIndex((n) => n.id === id));
  const spike = r.windows.slice(8, 24);
  const okSum = spike.reduce((a, w) => a + w.ok, 0);
  const served = okSum / Math.max(1, spike.reduce((a, w) => a + w.arrivals, 0));
  // Busy slots are sampled at an instant, so a node with 4 slots jumps between 0, 25, 50, 75 and 100 %.
  // The view shows the average over the surrounding 0.7 s, as a person reads it.
  const raw = r.samples.map((row) => order.map((i) => row[i]!));
  const avg = (t: number, k: number, f: (s: (typeof raw)[0][0]) => number, half: number) => {
    let sum = 0, n = 0;
    for (let j = Math.max(0, t - half); j <= Math.min(raw.length - 1, t + half); j++) { sum += f(raw[j]![k]!); n++; }
    return sum / n;
  };
  return {
    instances, fingerprint: r.fingerprint, servedInSpike: served, okRpsInSpike: okSum / spike.length, p99Ms: r.latency.p99Us / 1000,
    // One row per tenth of a second: per node (client, api, db) [utilisation, queued, received in the tick, rejected in the tick].
    ticks: raw.map((row, t) => row.map((s, k) => [
      +avg(t, k, (x) => (x.servers ? x.busy / x.servers : 0), 3).toFixed(3),
      Math.round(avg(t, k, (x) => x.queued, 1)),
      s.received, s.rejected,
    ])),
    windows: r.windows.map((w) => [w.arrivals, w.ok, w.failed]),
  };
}
const out = { engine: ENGINE_VERSION, tickUs: TICK, endUs: END, phases: client.phases, limits: { apiConcurrency: 4, apiQueue: 60 }, before: run(1), after: run(3) };
writeFileSync(new URL("./src/series.json", import.meta.url), JSON.stringify(out));
for (const k of ["before", "after"] as const) console.log(k, "instances", out[k].instances, "served in spike", (out[k].servedInSpike * 100).toFixed(1) + "%", "p99", out[k].p99Ms.toFixed(0), "ms", out[k].ticks.length, "ticks");
