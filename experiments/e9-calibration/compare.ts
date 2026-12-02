/* Compares the real runs with the engine prototype on the same parameters. Run from e9-calibration. */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { runDes } from "../e4-engine/src/des.ts";
import { runFluid } from "../e4-engine/src/fluid.ts";
import type { Model, CallPolicy, RunResult } from "../e4-engine/src/model.ts";
// @ts-ignore plain JS module
import { CONFIG } from "./config.mjs";

const MS = 1000, SEC = 1_000_000;
const pol = (name: string, timeoutMs: number): CallPolicy => {
  const p = CONFIG.policies[name];
  return { timeoutUs: timeoutMs * MS, maxRetries: p.maxRetries, backoffBaseUs: p.backoffBaseMs * MS, jitter: p.jitter, budgetRatio: p.budgetRatio };
};
const model = (name: string): Model => ({
  nodes: [
    { id: "api", servers: CONFIG.api.servers, queueLimit: CONFIG.api.queueLimit, serviceMeanUs: CONFIG.api.serviceMeanMs * MS, dist: "lognormal", serviceCv: CONFIG.api.serviceCv, downstream: 1, call: pol(name, CONFIG.api.callTimeoutMs) },
    { id: "db", servers: CONFIG.db.servers, queueLimit: CONFIG.db.queueLimit, serviceMeanUs: CONFIG.db.serviceMeanMs * MS, dist: "lognormal", serviceCv: CONFIG.db.serviceCv, downstream: -1, call: null },
  ],
  entry: 0,
  client: pol(name, CONFIG.client.timeoutMs),
  phases: CONFIG.phases.map((p: { fromSec: number; rps: number }) => ({ fromUs: p.fromSec * SEC, rps: p.rps })),
  endUs: CONFIG.endSec * SEC,
});

type W = { arrivals: number; ok: number; failed: number }[];
const spikeEnd = 30;
const tail = (w: W) => { let ok = 0, arr = 0; for (let i = w.length - 20; i < w.length; i++) { ok += w[i].ok; arr += w[i].arrivals; } return ok / arr; };
const recovery = (w: W) => {
  for (let i = spikeEnd; i + 3 <= w.length; i++) {
    let good = true;
    for (let j = i; j < i + 3; j++) if (w[j].ok < 0.95 * w[j].arrivals) good = false;
    if (good) return i - spikeEnd;
  }
  return -1;
};
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const r1 = (x: number) => Math.round(x * 10) / 10;

const rows = [];
const series: Record<string, number[]> = {};
for (const name of ["none", "naive", "backoff", "budget"]) {
  const real = readdirSync("results").filter((f) => f.startsWith(`real-${name}-`)).map((f) => JSON.parse(readFileSync("results/" + f, "utf8")));
  const sims: RunResult[] = [1, 2, 3, 4, 5].map((seed) => runDes(model(name), { seed }));
  const fl = runFluid(model(name));
  rows.push({
    policy: name,
    realTailGoodputPct: real.map((r) => r1(tail(r.windows) * 100)), realRecoverySec: real.map((r) => recovery(r.windows)),
    realP50Ms: r1(mean(real.map((r) => r.p50Ms))), realP99Ms: r1(mean(real.map((r) => r.p99Ms))),
    simTailGoodputPct: sims.map((r) => r1(tail(r.windows) * 100)), simRecoverySec: sims.map((r) => recovery(r.windows)),
    simP50Ms: r1(mean(sims.map((r) => r.p50Us)) / 1000), simP99Ms: r1(mean(sims.map((r) => r.p99Us)) / 1000),
    fluidTailGoodputPct: r1(tail(fl.windows) * 100), fluidRecoverySec: recovery(fl.windows),
  });
  if (real[0]) series[name + "_real"] = real[0].windows.map((w: { ok: number }) => w.ok);
  series[name + "_sim"] = sims[0].windows.map((w) => w.ok);
}
writeFileSync("results/comparison.json", JSON.stringify({ rows, series }, null, 1));
for (const r of rows) console.log(JSON.stringify(r));
