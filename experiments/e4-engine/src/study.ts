/* E-4 study: fidelity, scale and comparison quality. Prints a JSON report. */
import { runDes } from "./des.ts";
import { runFluid } from "./fluid.ts";
import { saturation, erlangCWait, retryStorm, chain3, type RetryPolicyName } from "./scenarios.ts";
import type { RunResult } from "./model.ts";

const report: Record<string, unknown> = {};
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) * (x - m)))); };
const r1 = (x: number) => Math.round(x * 10) / 10;

// --- S1: saturation against Erlang C ---------------------------------------
{
  const rows = [];
  for (const rps of [500, 700, 800, 900, 950, 980]) {
    const theory = erlangCWait(rps, 10, 10_000);
    const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
    const des = mean(seeds.map((seed) => runDes(saturation(rps, 10, 10_000, 600), { seed }).meanWaitUs));
    const des5 = mean(seeds.map((seed) => runDes(saturation(rps, 10, 10_000, 600), { seed, k: 5 }).meanWaitUs));
    const fluid = runFluid(saturation(rps, 10, 10_000, 600)).meanWaitUs;
    rows.push({ rho: rps / 1000, theoryMs: r1(theory / 1000), desMs: r1(des / 1000), desErrPct: r1((des - theory) / theory * 100), desK5Ms: r1(des5 / 1000), desK5ErrPct: r1((des5 - theory) / theory * 100), fluidMs: r1(fluid / 1000) });
  }
  report.saturation = rows;
}

// --- S3: retry storm, ordering of policies ----------------------------------
const tail = (r: RunResult) => { // goodput share in the last 30 s, after the spike ended
  const n = r.windows.length;
  let ok = 0, arr = 0;
  for (let i = n - 30; i < n; i++) { ok += r.windows[i].ok; arr += r.windows[i].arrivals; }
  return ok / arr;
};
const recovery = (r: RunResult) => { // seconds after the spike until goodput >= 95 % of arrivals for 3 s
  for (let i = 30; i + 3 <= r.windows.length; i++) {
    let good = true;
    for (let j = i; j < i + 3; j++) if (r.windows[j].ok < 0.95 * r.windows[j].arrivals) good = false;
    if (good) return i - 30;
  }
  return -1;
};
{
  const policies: RetryPolicyName[] = ["none", "naive", "backoff", "budget"];
  const rows = [];
  const series: Record<string, number[]> = {};
  for (const p of policies) {
    const seeds = [1, 2, 3, 4, 5];
    const runs = seeds.map((seed) => runDes(retryStorm(p), { seed }));
    const k10 = seeds.map((seed) => runDes(retryStorm(p), { seed, k: 10 }));
    const fl = runFluid(retryStorm(p));
    rows.push({
      policy: p,
      desTailGoodputPct: r1(mean(runs.map(tail)) * 100), desTailSd: r1(sd(runs.map(tail)) * 100),
      desRecoverySec: runs.map(recovery),
      desP99Ms: r1(mean(runs.map((r) => r.p99Us)) / 1000),
      k10TailGoodputPct: r1(mean(k10.map(tail)) * 100), k10RecoverySec: k10.map(recovery),
      fluidTailGoodputPct: r1(tail(fl) * 100), fluidRecoverySec: recovery(fl),
      events: runs[0].events, eventsK10: k10[0].events,
    });
    series[p] = runs[0].windows.map((w) => Math.round(w.ok));
    series[p + "_fluid"] = fl.windows.map((w) => Math.round(w.ok));
  }
  report.retryStorm = rows;
  report.retryStormSeries = series;
  report.retryStormArrivals = runDes(retryStorm("none"), { seed: 1 }).windows.map((w) => w.arrivals);
}

// --- k sweep: fidelity of representative requests ---------------------------
{
  const rows = [];
  const base = mean([1, 2, 3, 4, 5].map((seed) => runDes(chain3(), { seed }).p99Us));
  const baseP50 = mean([1, 2, 3, 4, 5].map((seed) => runDes(chain3(), { seed }).p50Us));
  for (const k of [1, 2, 5, 10]) {
    const runs = [1, 2, 3, 4, 5].map((seed) => runDes(chain3(), { seed, k }));
    rows.push({ k, p50Ms: r1(mean(runs.map((r) => r.p50Us)) / 1000), p99Ms: r1(mean(runs.map((r) => r.p99Us)) / 1000), p50ErrPct: r1((mean(runs.map((r) => r.p50Us)) - baseP50) / baseP50 * 100), p99ErrPct: r1((mean(runs.map((r) => r.p99Us)) - base) / base * 100), events: runs[0].events });
  }
  report.kSweep = rows;
}

// --- CRN: variance of an A/B difference with and without common seeds -------
{
  // A: db with 20 servers. B: db with 22 servers. Metric: p99 latency at steady 85 % load.
  const mk = (servers: number) => { const m = chain3(850); m.nodes[2].servers = servers; return m; };
  const n = 30;
  const crn: number[] = [], indep: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = runDes(mk(10), { seed: 100 + i }).p99Us;
    crn.push(a - runDes(mk(11), { seed: 100 + i }).p99Us);
    indep.push(a - runDes(mk(11), { seed: 5000 + i }).p99Us);
  }
  const wins = (xs: number[]) => xs.filter((x) => x > 0).length;
  report.crn = {
    pairs: n, meanDiffMs: r1(mean(crn) / 1000),
    sdCommonSeedMs: r1(sd(crn) / 1000), sdIndependentSeedMs: r1(sd(indep) / 1000),
    varianceReduction: r1((sd(indep) * sd(indep)) / (sd(crn) * sd(crn))),
    bWinsCommon: wins(crn), bWinsIndependent: wins(indep),
  };
}

// --- throughput -------------------------------------------------------------
{
  const rows = [];
  for (const [name, fn] of [["retryStorm naive x1", () => runDes(retryStorm("naive"), { seed: 1 })], ["retryStorm naive x10 traffic", () => runDes(retryStorm("naive", 10), { seed: 1 })], ["retryStorm naive x10 traffic, k=10", () => runDes(retryStorm("naive", 10), { seed: 1, k: 10 })], ["fluid retryStorm x10 traffic", () => runFluid(retryStorm("naive", 10))]] as const) {
    fn(); // warm up
    const t0 = performance.now();
    const r = fn();
    const ms = performance.now() - t0;
    rows.push({ name, events: r.events, ms: Math.round(ms), eventsPerSec: Math.round(r.events / ms * 1000), simSecondsPerWallSecond: r1(90 / (ms / 1000)) });
  }
  report.throughput = rows;
}

console.log(JSON.stringify(report, null, 1));
