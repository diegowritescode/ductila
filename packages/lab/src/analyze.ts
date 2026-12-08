/*
 * Compares the real runs with the engine and writes the published summaries, and the engine against queueing theory.
 * Usage, from the repo root:  node packages/lab/src/analyze.ts
 * Run it again after any engine change: the real side stays, the engine side is recomputed.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fromRaw, type RawRun, type Run } from "./analysis.ts";
import { EXPERIMENTS } from "./experiments.ts";
import { ENGINE_VERSION } from "@strukt/engine";
import { summarize } from "./summary.ts";
import { summarizeUsl } from "./usl.ts";
import { summarizeTheory } from "./theory.ts";

const results = join(dirname(fileURLToPath(import.meta.url)), "..", "results");
for (const e of EXPERIMENTS) {
  const dir = join(results, "raw", e.id);
  const raws = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as RawRun).sort((a, b) => a.rep - b.rep);
  const runs: Record<string, Run[]> = {};
  for (const raw of raws) (runs[raw.variant] ??= []).push(fromRaw(raw));
  const days = raws.map((r) => r.started.slice(0, 10)).sort();
  const summary = summarize(e, { runs, measured: { from: days[0]!, to: days[days.length - 1]! }, environment: raws[0]!.environment });
  writeFileSync(join(results, `${e.id}.json`), JSON.stringify(summary, null, 1) + "\n");
  console.log(e.id, "engine", summary.engineVersion, JSON.stringify(summary.curve ?? summary.order));
  for (const r of summary.rows) console.log(" ", r.id, "p50", JSON.stringify(r.real.p50Ms), "vs", JSON.stringify(r.engine.p50Ms), `${r.p50ErrorPct} %`, "| p99", JSON.stringify(r.real.p99Ms), "vs", JSON.stringify(r.engine.p99Ms), `${r.p99ErrorPct} %`, "| ok", JSON.stringify(r.real.success), "vs", JSON.stringify(r.engine.success), "| rec", JSON.stringify(r.real.recoverySec), "vs", JSON.stringify(r.engine.recoverySec));
}

// The database experiment: throughput by number of clients, from pgbench.
{
  const dir = join(results, "raw", "usl");
  const raws = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as { clients: number; rep: number; started: string; tps: number; environment: { docker: string; postgres: string } }).sort((a, b) => a.rep - b.rep);
  const real: Record<number, number[]> = {};
  for (const raw of raws) (real[raw.clients] ??= []).push(Math.round(raw.tps * 10) / 10);
  const days = raws.map((r) => r.started.slice(0, 10)).sort();
  const summary = summarizeUsl(real, { measured: { from: days[0]!, to: days[days.length - 1]! }, environment: raws[0]!.environment }, ENGINE_VERSION);
  writeFileSync(join(results, "usl.json"), JSON.stringify(summary, null, 1) + "\n");
  console.log("usl engine", summary.engineVersion, JSON.stringify(summary.fit), JSON.stringify(summary.peak), "agrees", summary.agrees);
  for (const r of summary.rows) console.log(" ", r.n, r.fitted ? "fitted" : "check", JSON.stringify(r.real), "vs", r.engine, `${r.errorPct} %`);
}

// The engine against queueing theory: nothing real, all recomputed.
{
  const summary = summarizeTheory(ENGINE_VERSION);
  writeFileSync(join(results, "theory.json"), JSON.stringify(summary, null, 1) + "\n");
  console.log("theory engine", summary.engineVersion, "agrees", summary.agrees);
  for (const r of summary.rows) console.log(" ", r.family, r.load, r.formula, "vs", JSON.stringify(r.engine), `${r.errorPct} %`);
}
