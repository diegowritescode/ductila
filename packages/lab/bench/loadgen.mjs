// Open-loop load generator: Poisson arrivals that do not slow down when the system does, a client
// timeout, and client retries by a policy. Usage: node loadgen.mjs '<json spec>'. Prints the result as JSON.
import { request, Agent } from "node:http";
import { Budget, Counters, backoffMs } from "./shared.mjs";

const spec = JSON.parse(process.argv[2]);
const { target, client, phases, endSec } = spec;
const budget = new Budget(client.policy.budgetRatio);
const agent = new Agent({ keepAlive: true, maxSockets: Infinity });
const counters = new Counters();
const windows = Array.from({ length: endSec }, () => ({ arrivals: 0, ok: 0, failed: 0 }));
const latencies = [];
const t0 = performance.now();
const sec = () => Math.min(endSec - 1, Math.floor((performance.now() - t0) / 1000));

function attempt(cb) {
  let settled = false;
  const finish = (ok) => { if (!settled) { settled = true; clearTimeout(timer); cb(ok); } };
  const r = request({ host: target.host, port: target.port, path: "/", agent }, (res) => { res.resume(); res.on("end", () => { counters.count("http" + res.statusCode); finish(res.statusCode === 200); }); });
  counters.count("attempt");
  r.on("error", (e) => { if (!settled) counters.count("error_" + (e.code || "other")); finish(false); });
  const timer = setTimeout(() => { if (!settled) counters.count("timeout"); finish(false); }, client.timeoutMs);
  r.end();
}

function send(start, attemptNo) {
  attempt((ok) => {
    if (ok) { windows[sec()].ok++; latencies.push(performance.now() - start); return; }
    if (attemptNo < client.policy.maxRetries && budget.take()) return setTimeout(() => send(start, attemptNo + 1), backoffMs(client.policy, attemptNo));
    windows[sec()].failed++;
  });
}

function rateAt(tSec) { let r = 0; for (const p of phases) if (p.fromSec <= tSec) r = p.rps; return r; }

let next = 0; // ms since t0
let lateMs = 0; // worst delay of the generator's own clock: a busy generator would distort the arrivals
function pump() {
  const now = performance.now() - t0;
  if (now >= endSec * 1000) return finish();
  lateMs = Math.max(lateMs, now - next);
  while (next <= now) {
    windows[Math.min(endSec - 1, Math.floor(next / 1000))].arrivals++;
    budget.deposit();
    send(performance.now(), 0);
    next += (-Math.log(1 - Math.random()) * 1000) / rateAt(next / 1000);
  }
  setTimeout(pump, 1);
}

function finish() {
  // Let requests in flight settle: the longest wait is one client timeout.
  setTimeout(() => {
    latencies.sort((a, b) => a - b);
    const q = (p) => Math.round((latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * p))] ?? 0) * 100) / 100;
    const mean = latencies.length ? Math.round((latencies.reduce((a, b) => a + b, 0) / latencies.length) * 100) / 100 : 0;
    process.stdout.write(JSON.stringify({ windows, latencyMs: { mean, p50: q(0.5), p95: q(0.95), p99: q(0.99) }, generatorLateMs: Math.round(lateMs), counters: counters.dump() }));
    process.exit(0);
  }, client.timeoutMs + 500);
}
pump();
