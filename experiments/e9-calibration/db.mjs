// "Database": 20 concurrent slots, bounded queue, lognormal service time.
// It keeps working on a request even after the caller hangs up (orphaned work).
import { createServer } from "node:http";
import { CONFIG, Pool, lognormal } from "./config.mjs";
const c = CONFIG.db;
const pool = new Pool(c.servers, c.queueLimit);
createServer((req, res) => {
  req.resume();
  const accepted = pool.submit((done) => {
    setTimeout(() => { done(); if (!res.destroyed) { res.writeHead(200); res.end("ok"); } }, lognormal(c.serviceMeanMs, c.serviceCv));
  });
  if (!accepted) { res.writeHead(503); res.end("full"); }
}).listen(CONFIG.ports.db, "127.0.0.1");
