// Shared parameters for the real system and for the engine model, so both describe the same thing.
export const CONFIG = {
  api: { servers: 400, queueLimit: 2000, serviceMeanMs: 2, serviceCv: 0.5, callTimeoutMs: 500 },
  db: { servers: 20, queueLimit: 800, serviceMeanMs: 50, serviceCv: 0.7 }, // capacity: 400 rps
  client: { timeoutMs: 1000 },
  phases: [ { fromSec: 0, rps: 280 }, { fromSec: 20, rps: 600 }, { fromSec: 30, rps: 280 } ],
  endSec: 70,
  policies: {
    none: { maxRetries: 0, backoffBaseMs: 0, jitter: false, budgetRatio: 0 },
    naive: { maxRetries: 3, backoffBaseMs: 0, jitter: false, budgetRatio: 0 },
    backoff: { maxRetries: 3, backoffBaseMs: 100, jitter: true, budgetRatio: 0 },
    budget: { maxRetries: 3, backoffBaseMs: 100, jitter: true, budgetRatio: 0.1 },
  },
  ports: { api: 18081, db: 18082 },
};

export function lognormal(meanMs, cv) {
  const sigma2 = Math.log(1 + cv * cv);
  const mu = Math.log(meanMs) - sigma2 / 2;
  const z = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  return Math.exp(mu + Math.sqrt(sigma2) * z);
}

/** FIFO pool: `servers` concurrent jobs, a bounded queue, reject when full. */
export class Pool {
  constructor(servers, queueLimit) { this.servers = servers; this.queueLimit = queueLimit; this.busy = 0; this.queue = []; }
  /** Returns false when rejected. `job(done)` must call done() when it finishes. */
  submit(job) {
    if (this.busy < this.servers) { this.busy++; job(() => this.release()); return true; }
    if (this.queue.length < this.queueLimit) { this.queue.push(job); return true; }
    return false;
  }
  release() {
    const next = this.queue.shift();
    if (next) next(() => this.release()); else this.busy--;
  }
}

export class Budget {
  constructor(ratio) { this.ratio = ratio; this.tokens = 20; }
  deposit() { if (this.ratio > 0) this.tokens = Math.min(20, this.tokens + this.ratio); }
  take() { if (this.ratio <= 0) return true; if (this.tokens >= 1) { this.tokens -= 1; return true; } return false; }
}

export function backoffMs(policy, attemptNo) {
  let b = policy.backoffBaseMs * 2 ** attemptNo;
  if (policy.jitter) b *= Math.random();
  return b;
}

// Optional per-second counters for calibration: STATS=file writes them on SIGTERM or exit.
import { writeFileSync as __w } from "node:fs";
const __t0 = Date.now();
const __stats = {};
export function count(name) { const s = Math.floor((Date.now() - __t0) / 1000); (__stats[name] ??= [])[s] = ((__stats[name] ?? [])[s] ?? 0) + 1; }
export function dumpStats(extra = {}) { if (process.env.STATS) __w(process.env.STATS, JSON.stringify({ ...__stats, ...extra })); }
