import { test } from "node:test";
import assert from "node:assert/strict";
import { exp, log, invNorm } from "./detmath.ts";
import { uniform, STREAM_SWEEP } from "./rng.ts";
import { runDes } from "./des.ts";
import { runFluid } from "./fluid.ts";
import { saturation, erlangCWait, retryStorm, chain3 } from "./scenarios.ts";

test("exp and log stay within 1 ulp of the native functions", () => {
  let maxUlpExp = 0, maxUlpLog = 0;
  const ulp = (x: number) => { const a = Math.abs(x); return a === 0 ? Number.MIN_VALUE : a * 2 ** -52; };
  for (let i = 0; i < 200_000; i++) {
    const u = uniform(1, STREAM_SWEEP, 0, i);
    const x = (u - 0.5) * 1400; // exp domain, including overflow and underflow edges
    const e = exp(x), n = Math.exp(x);
    if (Number.isFinite(n) && n > 1e-300) maxUlpExp = Math.max(maxUlpExp, Math.abs(e - n) / ulp(n));
    const y = Math.exp((u - 0.5) * 1400);
    if (y > 0 && Number.isFinite(y)) maxUlpLog = Math.max(maxUlpLog, Math.abs(log(y) - Math.log(y)) / ulp(Math.log(y) || 1));
  }
  assert.ok(maxUlpExp <= 1, `exp max error ${maxUlpExp} ulp`);
  assert.ok(maxUlpLog <= 1, `log max error ${maxUlpLog} ulp`);
});

test("special values", () => {
  assert.equal(exp(0), 1);
  assert.equal(exp(Infinity), Infinity);
  assert.equal(exp(-Infinity), 0);
  assert.ok(Number.isNaN(exp(NaN)));
  assert.equal(exp(710), Infinity);
  assert.equal(exp(-746), 0);
  assert.equal(log(1), 0);
  assert.equal(log(0), -Infinity);
  assert.ok(Number.isNaN(log(-1)));
  assert.equal(log(Infinity), Infinity);
  assert.ok(Math.abs(log(5e-324) - Math.log(5e-324)) < 1e-12);
  assert.ok(Math.abs(invNorm(0.975) - 1.959963985) < 1e-6);
  assert.ok(Math.abs(invNorm(0.5)) < 1e-12);
});

test("uniform draws look uniform and are in (0,1)", () => {
  let sum = 0;
  const bins = new Array(10).fill(0);
  const n = 200_000;
  for (let i = 0; i < n; i++) {
    const u = uniform(42, 2, 7, i);
    assert.ok(u > 0 && u < 1);
    sum += u; bins[Math.floor(u * 10)]++;
  }
  assert.ok(Math.abs(sum / n - 0.5) < 0.005);
  for (const b of bins) assert.ok(Math.abs(b / n - 0.1) < 0.005);
});

test("DES matches Erlang C mean wait within 10 % at rho 0.8 and 0.9", () => {
  for (const rps of [800, 900]) {
    const theory = erlangCWait(rps, 10, 10_000);
    let sum = 0;
    const seeds = [1, 2, 3, 4, 5, 6];
    for (const seed of seeds) sum += runDes(saturation(rps, 10, 10_000, 600), { seed }).meanWaitUs;
    const got = sum / seeds.length;
    assert.ok(Math.abs(got - theory) / theory < 0.10, `rps ${rps}: got ${got.toFixed(0)} us, theory ${theory.toFixed(0)} us`);
  }
});

test("same seed gives the same hash; a different seed does not", () => {
  const a = runDes(chain3(), { seed: 7 });
  const b = runDes(chain3(), { seed: 7 });
  const c = runDes(chain3(), { seed: 8 });
  assert.equal(a.hash, b.hash);
  assert.notEqual(a.hash, c.hash);
});

test("common random numbers: changing the db does not change arrivals", () => {
  const base = retryStorm("none");
  const alt = retryStorm("none");
  alt.nodes[1].servers = 30;
  const a = runDes(base, { seed: 3 });
  const b = runDes(alt, { seed: 3 });
  assert.deepEqual(a.windows.map((w) => w.arrivals), b.windows.map((w) => w.arrivals));
  assert.notEqual(a.hash, b.hash);
});

test("fluid model runs and conserves requests roughly", () => {
  const r = runFluid(retryStorm("none"));
  assert.ok(r.requests > 0);
  assert.ok(r.ok + r.failed <= r.requests * 1.01);
});
