// Shared by the real components and the load generator: the pieces the engine also models.
// Plain Node, no dependencies, so anyone can read and rerun it.

/** A lognormal sample with the given mean and coefficient of variation. cv 0 is a constant. */
export function serviceTimeMs(meanMs, cv) {
  if (cv <= 0) return meanMs;
  const sigma2 = Math.log(1 + cv * cv);
  const mu = Math.log(meanMs) - sigma2 / 2;
  const z = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  return Math.exp(mu + Math.sqrt(sigma2) * z);
}

/** FIFO pool: `servers` jobs at a time, a bounded queue, and a refusal when the queue is full. */
export class Pool {
  constructor(servers, queueLimit) { this.servers = servers; this.queueLimit = queueLimit; this.busy = 0; this.queue = []; }
  /** False when refused. `job(done)` calls done() when it finishes. */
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

/** Retry budget: every first attempt earns `ratio` of a token, every retry spends one. */
export class Budget {
  constructor(ratio) { this.ratio = ratio; this.tokens = 20; }
  deposit() { if (this.ratio > 0) this.tokens = Math.min(20, this.tokens + this.ratio); }
  take() { if (this.ratio <= 0) return true; if (this.tokens >= 1) { this.tokens -= 1; return true; } return false; }
}

/** Exponential backoff from a base, with full jitter when asked. */
export function backoffMs(policy, attemptNo) {
  let b = policy.backoffBaseMs * 2 ** attemptNo;
  if (policy.jitter) b *= Math.random();
  return b;
}

/** Counters per second since `start()`. The instrumentation is part of the design: without it a bench artefact looks like a result. */
export class Counters {
  constructor() { this.start(); }
  start() { this.t0 = performance.now(); this.data = {}; }
  count(name) { const s = Math.floor((performance.now() - this.t0) / 1000); const row = (this.data[name] ??= []); row[s] = (row[s] ?? 0) + 1; }
  dump() { const out = {}; for (const [k, row] of Object.entries(this.data)) out[k] = Array.from(row, (v) => v ?? 0); return out; }
}
