/*
 * Compares the real runs with the engine and writes the published summary.
 * Usage, from the repo root:  node packages/lab/src/analyze.ts
 * Run it again after any engine change: the real side stays, the engine side is recomputed.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fromRaw, type RawRun, type Run } from "./analysis.ts";
import { EXPERIMENTS } from "./experiments.ts";
import { summarize } from "./summary.ts";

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
