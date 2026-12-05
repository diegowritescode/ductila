import { describe, expect, it } from "vitest";
import { simulate } from "@strukt/engine";
import { loadModel } from "@strukt/model";
import { allScenarios } from "@/lib/library";
import { apiFigures, cacheFigures, fill, lessonFigures, LESSONS, stepsFor, versionFor, wordsFor, type Text } from "@/lib/lessons";

// A lesson's text quotes numbers the engine computes in the browser. These tests run the same
// scenes here and pin what the text will say, so a change to the engine shows up before a learner reads it.
const runAll = (lesson: (typeof LESSONS)[number]) => lesson.designs.map((d) => {
  const m = loadModel(d);
  if (!m.ok) throw new Error(`lesson design ${d.id}: ${m.issues[0]?.code}`);
  return simulate(m.model, { seed: lesson.run.seed, endUs: lesson.run.endS * 1_000_000, sampleUs: 100_000 });
});

/** Every text of a step, in both languages and in both versions. */
function texts(step: (typeof LESSONS)[number]["steps"][number]): Text[] {
  const city = [step.city?.title, step.city?.body].filter((t): t is Text => t !== undefined);
  switch (step.kind) {
    case "slide": case "watch": return [step.title, step.body, ...city];
    case "predict": return [step.title, step.question, ...step.choices.flatMap((c) => [c.text, c.why]), ...city];
    case "end": return [step.title, ...step.points, ...city];
  }
}

describe.each(LESSONS.map((l) => [l.id, l] as const))("lesson %s", (_, lesson) => {
  const f = lessonFigures(lesson, runAll(lesson));

  it("says every step in both languages, with every number filled", () => {
    for (const step of lesson.steps) {
      for (const text of texts(step)) {
        for (const locale of ["en", "es"] as const) {
          expect(text[locale].trim(), `${step.id} (${locale})`).not.toBe("");
          expect(fill(text[locale], f, locale), `${step.id} (${locale})`).not.toMatch(/[{}]/);
        }
      }
      expect(step.scene.design).toBeLessThan(lesson.designs.length);
      expect(step.scene.to).toBeLessThanOrEqual(lesson.run.endS);
      for (const id of step.scene.focus ?? []) expect(lesson.designs[step.scene.design]!.nodes[id], `${step.id} focuses ${id}`).toBeDefined();
    }
    for (const d of lesson.designs) for (const id of Object.keys(d.nodes)) expect(lesson.names[id], id).toBeDefined();
  });

  it("asks each prediction with exactly one right answer, and ends in a real level", () => {
    const predictions = lesson.steps.filter((s) => s.kind === "predict");
    expect(predictions.length).toBeGreaterThanOrEqual(3);
    for (const p of predictions) expect(p.choices.filter((c) => c.correct), p.id).toHaveLength(1);
    const ids = lesson.steps.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const end = lesson.steps.at(-1)!;
    expect(end.kind).toBe("end");
    expect(allScenarios().some((s) => end.kind === "end" && s.id === end.practice)).toBe(true);
  });

  it("has a city only where it says so (E-12: the other lessons wait for the test)", () => {
    if (lesson.city) return;
    expect(versionFor(lesson, "city")).toBe("2d");
    expect(lesson.steps.every((s) => !s.only && !s.city && !s.scene.morph && !s.scene.diagram)).toBe(true);
  });
});

describe("lesson 1: why an API goes down", () => {
  const lesson = LESSONS.find((l) => l.order === 1)!;
  const runs = runAll(lesson);
  const f = apiFigures(lesson, runs);

  it("falls short in the spike with one instance and holds it with three", () => {
    expect(f).toEqual({
      calmRps: 200, spikeRps: 1000, concurrency: 4, serviceMs: 9, queueLimit: 60,
      capacity1: 444, capacity3: 1333, calmUtil1: 43,
      rejected1: 540, spikeServed1: 46, spikeServed3: 100, p99a: 185, p99b: 41,
      perFigure: 40, queuePerFigure: 2,
    });
    // What the text claims in words: the spike is over twice the ceiling, three instances hold it, the queue fills.
    expect(f.spikeRps).toBeGreaterThan(2 * f.capacity1);
    expect(f.capacity3).toBeGreaterThan(f.spikeRps);
    const api = runs[0]!.nodes.findIndex((n) => n.id === "api");
    expect(Math.max(...runs[0]!.samples.map((row) => row[api]!.queued))).toBe(f.queueLimit);
    // The spike passes and the errors stop: the last seconds serve everything that arrives.
    const tail = runs[0]!.windows.slice(-4);
    expect(tail.every((w) => w.failed === 0)).toBe(true);
    expect(fill("{capacity3}", f, "es")).toBe("1.333");
    expect(fill("{capacity3}", f, "en")).toBe("1,333");
  });

  it("tells both versions with the same predictions, and the city flattens into the diagram before the last question", () => {
    const flat = stepsFor(lesson, "2d"), city = stepsFor(lesson, "city");
    const asked = (steps: typeof flat) => steps.filter((s) => s.kind === "predict").map((s) => s.id);
    expect(asked(city)).toEqual(asked(flat));
    // The 2D version never shows a step of the city's.
    expect(flat.every((s) => s.only !== "city" && !s.scene.morph)).toBe(true);
    // One step flattens the city; every step after it is on the diagram, the transfer question included.
    const morph = city.findIndex((s) => s.scene.morph);
    expect(city.filter((s) => s.scene.morph)).toHaveLength(1);
    expect(city.slice(morph + 1).every((s) => s.scene.diagram)).toBe(true);
    expect(city.slice(0, morph).some((s) => s.scene.diagram)).toBe(false);
    expect(city.findIndex((s) => s.id === "transfer")).toBeGreaterThan(morph);
    // The city's words replace the diagram's only where it has its own; the numbers it quotes are filled.
    const primer = city.find((s) => s.id === "primer-api")!;
    expect(fill(wordsFor(primer, "city").body!.es, f, "es")).toContain("cada figura de la cola son 2");
    expect(wordsFor(primer, "2d").body).toBe(primer.kind === "slide" ? primer.body : undefined);
  });
});

describe("lesson 2: what a cache does", () => {
  const lesson = LESSONS.find((l) => l.order === 2)!;
  const runs = runAll(lesson);
  const f = cacheFigures(lesson, runs);

  it("falls short without a cache, fills the cache with errors, and holds once it is full", () => {
    expect(f).toEqual({
      reads: 500, dbConcurrency: 10, dbMs: 30, dbQueue: 50, dbCapacity: 333, cacheMs: 1,
      hitIn10: 8, missIn10: 2, missRps: 100, warmupS: 10,
      rejected0: 170, served0: 66, apiUtil0: 15,
      coldS: 5, coldServed: 84, warmDbRps: 100, warmDbUtil: 30, warmServed: 100,
    });
    // What the text claims in words: more reads than the ceiling, the misses well under it, the API not the trouble.
    expect(f.reads).toBeGreaterThan(f.dbCapacity);
    expect(f.missRps).toBeLessThan(f.dbCapacity / 2);
    expect(f.apiUtil0).toBeLessThan(50);
    // What reaches the database once the cache is full is the misses, as the text computes them.
    expect(f.warmDbRps).toBe(f.missRps);
    const db = runs[0]!.nodes.findIndex((n) => n.id === "db");
    expect(Math.max(...runs[0]!.samples.map((row) => row[db]!.queued))).toBe(f.dbQueue);
    // The cold start: errors in each of the first seconds, none after them.
    const cold = runs[1]!.windows;
    expect(cold.slice(0, f.coldS).every((w) => w.failed > 0)).toBe(true);
    expect(cold.slice(f.coldS).every((w) => w.failed === 0)).toBe(true);
  });

  it("practises the level it prepares for", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("read-cache");
    // The level's numbers are the same kind of trouble: more reads than the database serves.
    const level = allScenarios().find((s) => s.id === "read-cache")!;
    expect(level.order).toBe(lesson.order);
  });
});
