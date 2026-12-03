/*
 * Runs the database experiment on a real PostgreSQL: containers from bench/docker-compose.usl.yml.
 * Usage, from the repo root:  node packages/lab/src/run-usl.ts [reps]
 * Writes one raw file per run to packages/lab/results/raw/usl/.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { USL_LEVELS, USL_REPS, USL_RUN_SEC, USL_SCALE } from "./usl.ts";

const here = dirname(fileURLToPath(import.meta.url));
const bench = join(here, "..", "bench");
const compose = (...args: string[]) => execFileSync("docker", ["compose", "-f", "docker-compose.usl.yml", ...args], { cwd: bench, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
const pgbench = (...args: string[]) => compose("exec", "-T", "pgbench", "pgbench", ...args);

const reps = Number(process.argv[2] ?? USL_REPS);
const out = join(here, "..", "results", "raw", "usl");
mkdirSync(out, { recursive: true });
compose("up", "-d", "--wait");
try {
  const environment = {
    docker: execFileSync("docker", ["version", "--format", "{{.Server.Version}} {{.Server.Os}}/{{.Server.Arch}}"], { encoding: "utf8" }).trim(),
    postgres: compose("exec", "-T", "pgbench", "psql", "-At", "-c", "show server_version").trim(),
  };
  pgbench("-i", "-q", "-s", String(USL_SCALE));
  // One short run that is not kept: the first one pays for a cold cache.
  pgbench("-c", "8", "-j", "2", "-T", "5");
  for (let rep = 1; rep <= reps; rep++) {
    for (const n of USL_LEVELS) {
      const started = new Date().toISOString();
      const text = pgbench("-c", String(n), "-j", String(Math.min(n, 2)), "-T", String(USL_RUN_SEC));
      const tps = Number(/tps = ([\d.]+) \(without initial connection time\)/.exec(text)?.[1]);
      const latencyMs = Number(/latency average = ([\d.]+) ms/.exec(text)?.[1]);
      const failed = Number(/number of failed transactions: (\d+)/.exec(text)?.[1] ?? 0);
      if (!Number.isFinite(tps)) throw new Error(`pgbench gave no throughput:\n${text}`);
      writeFileSync(join(out, `n-${n}-${rep}.json`), JSON.stringify({ experiment: "usl", clients: n, rep, started, environment, scale: USL_SCALE, seconds: USL_RUN_SEC, tps, latencyMs, failed }) + "\n");
      console.log(`usl n ${n} rep ${rep}: ${tps} tps, ${latencyMs} ms`);
    }
  }
} finally {
  compose("down", "-v");
}
