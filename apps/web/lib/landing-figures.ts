// The figures of the landing page, computed from where they come from instead of copied into the page:
// - level 1, before and after its reference fix: the engine, on the scenario's own seed and length;
// - the Lab: the published results (packages/lab/results), as the Lab page reads them;
// - what there is to play: the scenario library.
// The level 1 runs are deterministic, so they are computed once per server process.
import { ENGINE_VERSION, simulate } from "@strukt/engine";
import { median, RESULTS, USL_RESULT, USL_TOLERANCE_PCT } from "@strukt/lab";
import { loadModel, type Model } from "@strukt/model";
import { solutionDocument } from "@strukt/scenarios";
import type { LandingFigures, Run } from "@/components/landing/types";
import type { Locale } from "@/lib/i18n";
import { allScenarios, findScenario } from "@/lib/library";
import type { TrackKind } from "@/lib/site-text";

const LEVEL = "saturation";
const API = "api";
const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;

function run(model: Model, seed: number, endUs: number): Run {
  const res = simulate(model, { seed, endUs, sampleUs: 1_000_000 });
  const api = res.nodes.findIndex((n) => n.id === API);
  return {
    requests: res.requests, ok: res.ok, failed: res.failed,
    success: round((res.ok / res.requests) * 100, 2),
    p50ms: round(res.latency.p50Us / 1000, 1), p99ms: round(res.latency.p99Us / 1000, 1),
    okPerSec: res.windows.map((w) => w.ok), failPerSec: res.windows.map((w) => w.failed),
    queued: res.samples.map((s) => s[api]!.queued),
    busy: res.samples.map((s) => round(s[api]!.busy / s[api]!.servers, 2)),
  };
}

type Fixed = Omit<LandingFigures, "tracks">;
let fixed: Fixed | null = null;

function compute(): Fixed {
  const found = findScenario(LEVEL);
  if (!found) throw new Error(`landing: scenario "${LEVEL}" not found`);
  const { scenario, model } = found;
  const fix = loadModel(solutionDocument(scenario));
  if (!fix.ok) throw new Error("landing: the reference fix of level 1 does not load");
  const api = model.nodes[API];
  const client = Object.values(model.nodes).find((n) => n.kind === "source");
  if (!api || api.kind !== "service" || !client || client.kind !== "source") throw new Error("landing: level 1 is not one client and one API");
  const fixedApi = fix.model.nodes[API];
  const sat = RESULTS.saturation, storm = RESULTS["retry-storm"];
  if (!sat.curve || !storm.order) throw new Error("landing: the Lab results lack their curve or their order");
  const { seed, endUs } = scenario.run;
  return {
    engine: ENGINE_VERSION,
    level1: {
      rps: Math.max(...client.phases.map((p) => p.rps)),
      concurrency: api.concurrency,
      serviceMs: api.service.meanUs / 1000,
      queueLimit: api.queueLimit,
      goalPct: round((scenario.objective.minSuccessRatio ?? 0) * 100, 2),
      goalP99ms: (scenario.objective.maxP99Us ?? 0) / 1000,
      instancesAfter: fixedApi && "instances" in fixedApi ? fixedApi.instances : 0,
      seed, seconds: endUs / 1_000_000,
      before: run(model, seed, endUs),
      after: run(fix.model, seed, endUs),
    },
    saturation: {
      knee: { real: sat.curve.knee.real ?? 0, engine: sat.curve.knee.engine ?? 0 },
      breaking: { real: sat.curve.breaking.real ?? 0, engine: sat.curve.breaking.engine ?? 0 },
      rows: sat.rows.map((r) => ({ rps: r.rps, real: round(median(r.real.p99Ms), 1), engine: round(median(r.engine.p99Ms), 1) })),
    },
    retry: storm.order,
    usl: {
      tolerancePct: USL_TOLERANCE_PCT,
      rows: USL_RESULT.rows.map((r) => ({ n: r.n, real: Math.round(r.real.reduce((a, b) => a + b, 0) / r.real.length), engine: Math.round(r.engine), fitted: r.fitted, errorPct: r.errorPct })),
    },
  };
}

export function landingFigures(locale: Locale): LandingFigures {
  fixed ??= compute();
  const tracks: LandingFigures["tracks"] = { level: [], incident: [], challenge: [], proposal: [], sandbox: [] };
  for (const s of allScenarios()) {
    const kind = s.kind as TrackKind;
    // An incident names who told it and when: "Square Engineering, 2017" reads "Square, 2017".
    const source = s.source ? `${s.source.publisher.replace(/ Engineering$/, "")}, ${s.source.date.slice(0, 4)}` : undefined;
    tracks[kind]?.push({ title: s.text[locale].title, source });
  }
  return { ...fixed, tracks };
}
