/*
 * Runs an experiment on the real system: containers from bench/docker-compose.yml.
 * Usage, from the repo root:  node packages/lab/src/run.ts <saturation|retry-storm> [reps]
 * Writes one raw file per run to packages/lab/results/raw/<experiment>/.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EXPERIMENTS, type Component, type Variant } from "./experiments.ts";

const here = dirname(fileURLToPath(import.meta.url));
const bench = join(here, "..", "bench");
const CONTROL = { api: "http://127.0.0.1:18081", db: "http://127.0.0.1:18082" };
const compose = (...args: string[]) => execFileSync("docker", ["compose", ...args], { cwd: bench, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Control requests are rare, so each one opens its own connection: a reused one may have been closed meanwhile. */
async function control(url: string, init: RequestInit = {}): Promise<Response> {
  for (let i = 0; ; i++) {
    try { return await fetch(url, { ...init, headers: { connection: "close" } }); } catch (e) { if (i >= 5) throw e; await sleep(300); }
  }
}
async function stats(which: keyof typeof CONTROL) {
  return (await (await control(CONTROL[which] + "/__stats")).json()) as { busy: number; queued: number; counters: Record<string, number[]> };
}
async function configure(which: keyof typeof CONTROL, spec: unknown) {
  const res = await control(CONTROL[which] + "/__configure", { method: "POST", body: JSON.stringify(spec) });
  if (res.status !== 204) throw new Error(`configure ${which}: ${res.status}`);
}
/** A run starts from an empty system: work left over from the last one would be part of the next. */
async function idle() {
  for (let i = 0; i < 600; i++) {
    const [a, d] = await Promise.all([stats("api"), stats("db")]);
    if (a.busy + a.queued + d.busy + d.queued === 0) return;
    await sleep(500);
  }
  throw new Error("the system did not drain");
}
const component = (c: Component) => ({ servers: c.servers, queueLimit: c.queueLimit, serviceMeanMs: c.serviceMeanMs, serviceCv: c.serviceCv });

async function runOne(v: Variant) {
  await idle();
  await configure("db", component(v.db));
  // Always configured, so that an api left over from another experiment is empty and counts nothing.
  await configure("api", v.api ? { ...component(v.api), downstream: { host: "db", port: 8080, timeoutMs: v.api.callTimeoutMs, policy: v.policy } } : { servers: 1, queueLimit: 0, serviceMeanMs: 1, serviceCv: 0 });
  const spec = { target: { host: v.api ? "api" : "db", port: 8080 }, client: { timeoutMs: v.clientTimeoutMs, policy: v.policy }, phases: v.phases, endSec: v.endSec };
  const load = JSON.parse(compose("exec", "-T", "loadgen", "node", "loadgen.mjs", JSON.stringify(spec)));
  const [api, db] = await Promise.all([stats("api"), stats("db")]);
  return { load, components: { ...(v.api ? { api: api.counters } : {}), db: db.counters } };
}

const experiment = EXPERIMENTS.find((e) => e.id === process.argv[2]);
if (!experiment) throw new Error("usage: run.ts <saturation|retry-storm> [reps]");
const reps = Number(process.argv[3] ?? experiment.reps);
const out = join(here, "..", "results", "raw", experiment.id);
mkdirSync(out, { recursive: true });
compose("up", "-d", "--wait");
const environment = { docker: execFileSync("docker", ["version", "--format", "{{.Server.Version}} {{.Server.Os}}/{{.Server.Arch}}"], { encoding: "utf8" }).trim(), node: compose("exec", "-T", "loadgen", "node", "--version").trim() };
for (let rep = 1; rep <= reps; rep++) {
  for (const v of experiment.variants) {
    const started = new Date().toISOString();
    const result = await runOne(v);
    writeFileSync(join(out, `${v.id}-${rep}.json`), JSON.stringify({ experiment: experiment.id, variant: v.id, rep, started, environment, ...result }));
    const w = result.load.windows as { arrivals: number; ok: number }[];
    console.log(`${experiment.id} ${v.id} rep ${rep}: ok ${w.reduce((s, x) => s + x.ok, 0)} of ${w.reduce((s, x) => s + x.arrivals, 0)}, p99 ${result.load.latencyMs.p99} ms`);
  }
}
compose("down");
