import { describe, expect, it } from "vitest";
import { simulate } from "@strukt/engine";
import { loadModel } from "@strukt/model";
import { allScenarios } from "@/lib/library";
import { fill, lessonFigures, LESSONS, stepsFor, wordsFor, type Text } from "@/lib/lessons";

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

describe("lesson 1: why an API goes down", () => {
  const lesson = LESSONS.find((l) => l.order === 1)!;
  const runs = runAll(lesson);
  const f = lessonFigures(lesson, runs);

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
  });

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
    }
    expect(fill("{capacity3}", f, "es")).toBe("1.333");
    expect(fill("{capacity3}", f, "en")).toBe("1,333");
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
