import { runDes } from "../e4-engine/src/des.ts";
import type { Model, CallPolicy } from "../e4-engine/src/model.ts";
// @ts-ignore
import { CONFIG } from "./config.mjs";
const MS = 1000, SEC = 1_000_000;
const pol = (name: string, t: number): CallPolicy => { const p = CONFIG.policies[name]; return { timeoutUs: t * MS, maxRetries: p.maxRetries, backoffBaseUs: p.backoffBaseMs * MS, jitter: p.jitter, budgetRatio: p.budgetRatio }; };
for (const name of ["naive", "backoff"]) {
  const m: Model = { nodes: [
    { id: "api", servers: 400, queueLimit: 2000, serviceMeanUs: 2 * MS, dist: "lognormal", serviceCv: 0.5, downstream: 1, call: pol(name, 500) },
    { id: "db", servers: 20, queueLimit: 800, serviceMeanUs: 50 * MS, dist: "lognormal", serviceCv: 0.7, downstream: -1, call: null } ],
    entry: 0, client: pol(name, 1000), phases: CONFIG.phases.map((p: any) => ({ fromUs: p.fromSec * SEC, rps: p.rps })), endUs: 70 * SEC };
  const rows: number[][] = [];
  runDes(m, { seed: 1, sample: { everyUs: SEC, rows } });
  console.log(name, "t: arrivals ok | apiBusy apiQ apiCalls | dbBusy dbQ dbCalls");
  for (const r of rows) if ([15, 25, 31, 35, 40, 50, 60, 69].includes(Math.round(r[0] / SEC))) console.log(" ", r[0] / SEC, ":", r[1], r[2], "|", r[4], r[5], r[6], "|", r[7], r[8], r[9]);
}
