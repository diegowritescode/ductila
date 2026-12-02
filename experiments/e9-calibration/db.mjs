// "Database": 20 concurrent slots, bounded queue, lognormal service time.
// It keeps working on a request even after the caller hangs up (orphaned work).
import { createServer } from "node:http";
import { CONFIG, Pool, lognormal, count, dumpStats } from "./config.mjs";
process.on("SIGTERM", () => { dumpStats(); process.exit(0); });
const c = CONFIG.db;
const pool = new Pool(c.servers, c.queueLimit);
createServer((req, res) => {
  req.resume(); count("received");
  const accepted = pool.submit((done) => {
    setTimeout(() => { done(); if (!res.destroyed) { count("answered"); res.writeHead(200); res.end("ok"); } else count("orphaned"); }, lognormal(c.serviceMeanMs, c.serviceCv));
  });
  if (!accepted) { count("rejected"); res.writeHead(503); res.end("full"); }
}).listen(CONFIG.ports.db, "127.0.0.1");
