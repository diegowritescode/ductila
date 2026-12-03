// A real component: an HTTP server with a fixed number of slots, a bounded queue and a service time.
// With a `downstream`, it then calls another component, waits with a timeout, retries by its policy,
// and holds its slot meanwhile. It keeps working on a request after the caller gave up (orphaned work).
//
// Control plane, apart from the traffic: POST /__configure sets the parameters and resets the counters;
// GET /__stats returns the counters per second and the current occupancy.
import { createServer, request, Agent } from "node:http";
import { Budget, Counters, Pool, backoffMs, serviceTimeMs } from "./shared.mjs";

const counters = new Counters();
const agent = new Agent({ keepAlive: true, maxSockets: Infinity });
let spec = null, pool = null, budget = null, epoch = 0;

function callDownstream(d, mine, cb) {
  let settled = false;
  const count = (name) => { if (mine === epoch) counters.count(name); };
  const finish = (ok) => { if (!settled) { settled = true; clearTimeout(timer); cb(ok); } };
  const r = request({ host: d.host, port: d.port, path: "/", agent }, (res) => { res.resume(); res.on("end", () => { count(res.statusCode === 200 ? "callOk" : "callRefused"); finish(res.statusCode === 200); }); });
  count("call");
  r.on("error", (e) => { if (!settled) count("callError_" + (e.code || "other")); finish(false); });
  // Stop waiting, but keep the socket: closing one per timeout exhausts the machine's ports, which is a bench artefact.
  const timer = setTimeout(() => { if (!settled) count("callTimeout"); finish(false); }, d.timeoutMs);
  r.end();
}

function callWithRetries(d, mine, attemptNo, cb) {
  callDownstream(d, mine, (ok) => {
    if (ok) return cb(true);
    if (attemptNo < d.policy.maxRetries && budget.take()) { if (mine === epoch) counters.count("retry"); return setTimeout(() => callWithRetries(d, mine, attemptNo + 1, cb), backoffMs(d.policy, attemptNo)); }
    cb(false);
  });
}

function body(req) { return new Promise((resolve) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => resolve(s)); }); }

createServer(async (req, res) => {
  if (req.url === "/__configure") {
    spec = JSON.parse(await body(req));
    pool = new Pool(spec.servers, spec.queueLimit);
    budget = new Budget(spec.downstream?.policy.budgetRatio ?? 0);
    epoch++; counters.start();
    res.writeHead(204); return res.end();
  }
  if (req.url === "/__stats") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ busy: pool?.busy ?? 0, queued: pool?.queue.length ?? 0, counters: counters.dump() }));
  }
  req.resume();
  if (!pool) { res.writeHead(500); return res.end(); }
  const mine = epoch, s = spec, d = s.downstream;
  const count = (name) => { if (mine === epoch) counters.count(name); };
  count("received");
  const accepted = pool.submit((done) => {
    setTimeout(() => {
      const reply = (ok) => { done(); if (res.destroyed) return count("orphaned"); count(ok ? "answered" : "failed"); res.writeHead(ok ? 200 : 502); res.end(); };
      if (!d) return reply(true);
      budget.deposit();
      callWithRetries(d, mine, 0, reply);
    }, serviceTimeMs(s.serviceMeanMs, s.serviceCv));
  });
  if (!accepted) { count("rejected"); res.writeHead(503); res.end(); }
}).listen(Number(process.env.PORT ?? 8080), "0.0.0.0");
