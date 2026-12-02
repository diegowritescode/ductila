// Open-loop load generator: Poisson arrivals, client timeout, client retries with the same policy.
import { request, Agent } from "node:http";
import { writeFileSync } from "node:fs";
import { CONFIG, Budget, backoffMs, count, dumpStats } from "./config.mjs";
const policyName = process.env.POLICY || "none";
const policy = CONFIG.policies[policyName];
const budget = new Budget(policy.budgetRatio);
const agent = new Agent({ keepAlive: true, maxSockets: Infinity });
const N = CONFIG.endSec;
const windows = Array.from({ length: N }, () => ({ arrivals: 0, ok: 0, failed: 0 }));
const latencies = [];
const t0 = performance.now();
const sec = () => Math.min(N - 1, Math.floor((performance.now() - t0) / 1000));
let open = 0;

function attempt(cb) {
  let settled = false;
  const finish = (ok) => { if (!settled) { settled = true; clearTimeout(timer); cb(ok); } };
  const r = request({ host: "127.0.0.1", port: CONFIG.ports.api, path: "/", agent }, (res) => { res.resume(); res.on("end", () => { count("http" + res.statusCode); finish(res.statusCode === 200); }); });
  count("attempt");
  r.on("error", (e) => { if (!settled) count("err_" + (e.code || "other")); finish(false); });
  const timer = setTimeout(() => { if (!settled) count("timeout"); finish(false); /* socket kept: see README */ }, CONFIG.client.timeoutMs);
  r.end();
}

function send(start, attemptNo) {
  attempt((ok) => {
    if (ok) { windows[sec()].ok++; latencies.push(performance.now() - start); open--; return; }
    if (attemptNo < policy.maxRetries && budget.take()) return setTimeout(() => send(start, attemptNo + 1), backoffMs(policy, attemptNo));
    windows[sec()].failed++; open--;
  });
}

function rateAt(tSec) { let r = 0; for (const p of CONFIG.phases) if (p.fromSec <= tSec) r = p.rps; return r; }

let next = 0; // ms since t0
function pump() {
  const now = performance.now() - t0;
  if (now >= N * 1000) return finishRun();
  while (next <= now) {
    windows[Math.min(N - 1, Math.floor(next / 1000))].arrivals++;
    budget.deposit(); open++;
    send(performance.now(), 0);
    next += -Math.log(1 - Math.random()) * 1000 / rateAt(next / 1000);
  }
  setTimeout(pump, 1);
}

function finishRun() {
  setTimeout(() => {
    latencies.sort((a, b) => a - b);
    const out = { policy: policyName, windows, p50Ms: latencies[Math.floor(latencies.length * 0.5)] ?? 0, p99Ms: latencies[Math.floor(latencies.length * 0.99)] ?? 0 };
    writeFileSync(process.env.OUT, JSON.stringify(out)); dumpStats();
    process.exit(0);
  }, 2500); // let in-flight requests settle
}
pump();
