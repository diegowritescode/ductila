// "API": does 2 ms of its own work, then calls the db with a timeout and a retry policy.
// It holds its slot while it waits for the db.
import { createServer, request, Agent } from "node:http";
import { CONFIG, Pool, Budget, lognormal, backoffMs, count, dumpStats } from "./config.mjs";
process.on("SIGTERM", () => { dumpStats(); process.exit(0); });
const c = CONFIG.api;
const policy = CONFIG.policies[process.env.POLICY || "none"];
const pool = new Pool(c.servers, c.queueLimit);
const budget = new Budget(policy.budgetRatio);
const agent = new Agent({ keepAlive: true, maxSockets: Infinity });

function callDb(cb) {
  let settled = false;
  const finish = (ok) => { if (!settled) { settled = true; clearTimeout(timer); cb(ok); } };
  const r = request({ host: "127.0.0.1", port: CONFIG.ports.db, path: "/", agent }, (res) => { res.resume(); res.on("end", () => { count(res.statusCode === 200 ? "db200" : "db503"); finish(res.statusCode === 200); }); });
  count("dbCall");
  r.on("error", (e) => { if (!settled) count("dbErr_" + (e.code || "other")); finish(false); });
  const timer = setTimeout(() => { if (!settled) count("dbTimeout"); finish(false); /* socket kept: see README */ }, c.callTimeoutMs); // stop waiting; the db keeps working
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
  req.resume(); count("received");
  const accepted = pool.submit((done) => {
    setTimeout(() => {
      count("jobStart"); budget.deposit();
      callDbWithRetries(0, (ok) => { done(); if (!res.destroyed) { res.writeHead(ok ? 200 : 502); res.end(); } });
    }, lognormal(c.serviceMeanMs, c.serviceCv));
  });
  if (!accepted) { count("rejected"); res.writeHead(503); res.end(); }
}).listen(CONFIG.ports.api, "127.0.0.1");
