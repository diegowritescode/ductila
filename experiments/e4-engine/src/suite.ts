/*
 * Determinism suite. Runs the same work on any JS engine and returns
 * fingerprints that must be identical everywhere, plus timings that may differ.
 */
import { exp, log, invNorm, bits } from "./detmath.ts";
import { uniform, STREAM_SWEEP } from "./rng.ts";
import { Fingerprint } from "./hash.ts";
import { runDes } from "./des.ts";
import { runFluid } from "./fluid.ts";
import { retryStorm, chain3, saturation } from "./scenarios.ts";

export interface SuiteResult {
  detmathHash: string;
  /** How many of the sweep inputs give a native Math result that differs from ours. */
  nativeExpDiffs: number;
  nativeLogDiffs: number;
  sweepSize: number;
  runs: { name: string; hash: string; events: number; ms: number; eventsPerSec: number }[];
  combined: string;
}

export function runSuite(): SuiteResult {
  const fp = new Fingerprint();
  const n = 300_000;
  let nativeExpDiffs = 0, nativeLogDiffs = 0;
  for (let i = 0; i < n; i++) {
    const u = uniform(2026, STREAM_SWEEP, 1, i);
    const x = (u - 0.5) * 1500;
    const e = exp(x);
    let b = bits(e); fp.addU32(b[0]); fp.addU32(b[1]);
    if (e !== Math.exp(x)) nativeExpDiffs++;
    const y = uniform(2026, STREAM_SWEEP, 2, i) * exp((uniform(2026, STREAM_SWEEP, 3, i) - 0.5) * 1400);
    const l = log(y);
    b = bits(l); fp.addU32(b[0]); fp.addU32(b[1]);
    if (l !== Math.log(y)) nativeLogDiffs++;
    b = bits(invNorm(u)); fp.addU32(b[0]); fp.addU32(b[1]);
  }
  const detmathHash = fp.hex();

  const cases: [string, () => { hash: string; events: number }][] = [
    ["des chain3 seed 7", () => runDes(chain3(), { seed: 7 })],
    ["des retryStorm none seed 1", () => runDes(retryStorm("none"), { seed: 1 })],
    ["des retryStorm naive seed 1", () => runDes(retryStorm("naive"), { seed: 1 })],
    ["des retryStorm backoff seed 2", () => runDes(retryStorm("backoff"), { seed: 2 })],
    ["des retryStorm budget seed 3", () => runDes(retryStorm("budget"), { seed: 3 })],
    ["des saturation 0.95 seed 4", () => runDes(saturation(950, 10, 10_000, 120), { seed: 4 })],
    ["des retryStorm naive x4 seed 5", () => runDes(retryStorm("naive", 4), { seed: 5 })],
    ["fluid retryStorm naive", () => runFluid(retryStorm("naive"))],
    ["fluid retryStorm budget", () => runFluid(retryStorm("budget"))],
  ];
  const all = new Fingerprint();
  const runs = cases.map(([name, fn]) => {
    const t0 = Date.now();
    const r = fn();
    const ms = Math.max(1, Date.now() - t0);
    for (let i = 0; i < r.hash.length; i += 8) all.addU32(parseInt(r.hash.slice(i, i + 8), 16));
    return { name, hash: r.hash, events: r.events, ms, eventsPerSec: Math.round(r.events / ms * 1000) };
  });
  for (let i = 0; i < detmathHash.length; i += 8) all.addU32(parseInt(detmathHash.slice(i, i + 8), 16));
  return { detmathHash, nativeExpDiffs, nativeLogDiffs, sweepSize: n, runs, combined: all.hex() };
}
