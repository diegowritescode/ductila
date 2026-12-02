// "API": does 2 ms of its own work, then calls the db with a timeout and a retry policy.
// It holds its slot while it waits for the db.
import { createServer, request, Agent } from "node:http";
import { CONFIG, Pool, Budget, lognormal, backoffMs } from "./config.mjs";
const c = CONFIG.api;
const policy = CONFIG.policies[process.env.POLICY || "none"];
const pool = new Pool(c.servers, c.queueLimit);
const budget = new Budget(policy.budgetRatio);
const agent = new Agent({ keepAlive: true, maxSockets: Infinity });

function callDb(cb) {
  let settled = false;
  const finish = (ok) => { if (!settled) { settled = true; clearTimeout(timer); cb(ok); } };
  const r = request({ host: "127.0.0.1", port: CONFIG.ports.db, path: "/", agent }, (res) => { res.resume(); res.on("end", () => finish(res.statusCode === 200)); });
  r.on("error", () => finish(false));
  const timer = setTimeout(() => { finish(false); r.destroy(); }, c.callTimeoutMs); // stop waiting; the db keeps working
  r.end();
}

function callDbWithRetries(attemptNo, cb) {
  callDb((ok) => {
    if (ok) return cb(true);
    if (attemptNo < policy.maxRetries && budget.take()) return setTimeout(() => callDbWithRetries(attemptNo + 1, cb), backoffMs(policy, attemptNo));
    cb(false);
  });
}

createServer((req, res) => {
  req.resume();
  const accepted = pool.submit((done) => {
    setTimeout(() => {
      budget.deposit();
      callDbWithRetries(0, (ok) => { done(); if (!res.destroyed) { res.writeHead(ok ? 200 : 502); res.end(); } });
    }, lognormal(c.serviceMeanMs, c.serviceCv));
  });
  if (!accepted) { res.writeHead(503); res.end(); }
}).listen(CONFIG.ports.api, "127.0.0.1");
