/*
 * Prototype B: fixed time steps with aggregate flow (a fluid model).
 * Cost does not depend on traffic volume. It tracks mean values only: no
 * per-request state, so no exact percentiles and only a coarse view of
 * timeouts (a call times out when the mean response time exceeds the timeout).
 * Uses only + - * / on doubles, so it is deterministic by construction.
 */
import { Fingerprint } from "./hash.ts";
import { bits } from "./detmath.ts";
import type { Model, CallPolicy, RunResult, WindowStats } from "./model.ts";

export interface FluidOptions { dtUs?: number; windowUs?: number }

interface Caller { pol: CallPolicy; /** retries[n][tick] = volume of attempt n+1 due at that tick */ due: Float64Array[]; tokens: number }

export function runFluid(model: Model, opts: FluidOptions = {}): RunResult {
  const dt = opts.dtUs ?? 10_000;
  const windowUs = opts.windowUs ?? 1_000_000;
  const nTicks = Math.ceil(model.endUs / dt);
  const nWindows = Math.ceil(model.endUs / windowUs);
  const windows: WindowStats[] = [];
  for (let i = 0; i < nWindows; i++) windows.push({ arrivals: 0, ok: 0, failed: 0 });

  // chain[0] is the entry node; chain[i+1] is its downstream.
  const chain: number[] = [];
  for (let n = model.entry; n >= 0; n = model.nodes[n].downstream) chain.push(n);
  const L = chain.length;
  const spec = chain.map((n) => model.nodes[n]);
  const q = new Float64Array(L); // requests in the node (waiting or in service), including orphaned work
  const W = new Float64Array(L); // mean response time of the node, previous tick
  for (let i = L - 1; i >= 0; i--) W[i] = spec[i].serviceMeanUs + (i + 1 < L ? W[i + 1] : 0);

  const horizon = nTicks + 4096;
  const mkCaller = (pol: CallPolicy): Caller => ({ pol, due: Array.from({ length: Math.max(1, pol.maxRetries) }, () => new Float64Array(horizon)), tokens: 20 });
  // callers[i] is whoever calls chain[i]: the client for i = 0, chain[i-1] otherwise.
  const callers: Caller[] = chain.map((_, i) => mkCaller(i === 0 ? model.client : spec[i - 1].call!));

  const fp = new Fingerprint();
  let requests = 0, ok = 0, failed = 0, sumLat = 0, sumWait = 0, events = 0;
  let phaseIdx = 0;

  for (let tick = 0; tick < nTicks; tick++) {
    const t = tick * dt;
    while (phaseIdx + 1 < model.phases.length && model.phases[phaseIdx + 1].fromUs <= t) phaseIdx++;
    const fresh = model.phases[phaseIdx].rps * dt / 1_000_000;
    const w = windows[Math.min(nWindows - 1, Math.floor(t / windowUs))];
    requests += fresh; w.arrivals += fresh;

    // served[i]: requests whose own service at node i finishes this tick, which then call node i+1.
    let firstAttempts = fresh;
    let tickOk = 0, tickFailed = 0;
    for (let i = 0; i < L; i++) {
      events++;
      const c = callers[i];
      const pol = c.pol;
      // Inflow by attempt number: first attempts plus retries that are due.
      let inflow = firstAttempts;
      for (let n = 0; n < pol.maxRetries; n++) inflow += c.due[n][tick];
      if (pol.budgetRatio > 0) c.tokens = Math.min(20, c.tokens + pol.budgetRatio * firstAttempts);

      // Effective service time: own work plus the wait on the downstream reply (bounded by the timeout).
      const s = spec[i];
      let S = s.serviceMeanUs;
      if (i + 1 < L) S += Math.min(W[i + 1], s.call!.timeoutUs);
      const ratePerTick = s.servers * dt / S;

      const room = s.queueLimit + s.servers - q[i];
      const accepted = inflow < room ? inflow : (room > 0 ? room : 0);
      const rejected = inflow - accepted;
      q[i] += accepted;
      const served = q[i] < ratePerTick ? q[i] : ratePerTick;
      const backlog = q[i] > s.servers ? q[i] - s.servers : 0;
      const wait = backlog / ratePerTick * dt;
      W[i] = S + wait;
      q[i] -= served;

      // Outcome as seen by the caller, for the calls issued this tick.
      const timedOut = W[i] > pol.timeoutUs;
      const failNow = (timedOut ? accepted : 0) + rejected;
      const okNow = timedOut ? 0 : accepted;

      // Failed attempts retry by attempt number, after their backoff, within budget.
      let exhausted = 0;
      if (failNow > 0 && inflow > 0) {
        for (let n = 0; n <= pol.maxRetries; n++) {
          // Volume of attempt number n in this tick's inflow, and its share of the failures.
          const volIn = n === 0 ? firstAttempts : c.due[n - 1][tick];
          const vol = failNow * (volIn / inflow);
          if (vol <= 0) continue;
          if (n >= pol.maxRetries) { exhausted += vol; continue; }
          let allowed = vol;
          if (pol.budgetRatio > 0) { allowed = vol < c.tokens ? vol : c.tokens; c.tokens -= allowed; }
          let backoff = pol.backoffBaseUs;
          for (let j = 0; j < n; j++) backoff *= 2;
          if (pol.jitter) backoff /= 2; // mean of full jitter
          const failDelay = timedOut ? pol.timeoutUs : 0;
          const at = tick + 1 + Math.floor((backoff + failDelay) / dt);
          if (at < horizon) c.due[n][at] += allowed;
          exhausted += vol - allowed;
        }
      }

      if (i === 0) {
        tickOk = okNow; tickFailed = exhausted;
        sumLat += okNow * W[0]; sumWait += accepted * wait;
      }
      firstAttempts = served; // each request served here calls the next node once
    }
    ok += tickOk; failed += tickFailed; w.ok += tickOk; w.failed += tickFailed;
    const b = bits(q[L - 1]); fp.addU32(b[0]); fp.addU32(b[1]);
  }
  const b = bits(ok); fp.addU32(b[0]); fp.addU32(b[1]);
  return {
    hash: fp.hex(), events, requests, ok, failed,
    meanLatencyUs: ok > 0 ? sumLat / ok : 0, p50Us: 0, p99Us: 0,
    meanWaitUs: requests > 0 ? sumWait / requests : 0, windows, windowUs,
  };
}
