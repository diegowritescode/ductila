import { describe, expect, it } from "vitest";
import { simulate } from "@strukt/engine";
import { loadModel } from "@strukt/model";
import { allScenarios } from "@/lib/library";
import { downAt } from "@/lib/doc";
import { isoLook, sayLook, sayScene, WINDOW_HOT } from "@/lib/iso-read";
import { apiFigures, cacheFigures, fill, queueFigures, retryFigures, shedFigures, slowFigures, scaleFigures, balanceFigures, backlogFigures, incidentFigures, squareFigures, herokuFigures, slackFigures, githubFigures, zoneFigures, poolFigures, deadLetterFigures, replicaFigures, degradationFigures, retryKeyFigures, healthCheckFigures, avg, lastSecond, lessonFigures, LESSONS, stepsFor, versionFor, wordsFor, type Text } from "@/lib/lessons";

// A lesson's text quotes numbers the engine computes in the browser. These tests run the same
// scenes here and pin what the text will say, so a change to the engine shows up before a learner reads it.
const runAll = (lesson: (typeof LESSONS)[number]) => lesson.designs.map((d) => {
  const m = loadModel(d);
  if (!m.ok) throw new Error(`lesson design ${d.id}: ${m.issues[0]?.code}`);
  return simulate(m.model, { seed: lesson.run.seed, endUs: lesson.run.endS * 1_000_000, sampleUs: 100_000, ...(lesson.run.faults ? { faults: lesson.run.faults } : {}) });
});

/** Every text of a step, in both languages and in both versions. */
function texts(step: (typeof LESSONS)[number]["steps"][number]): Text[] {
  const city = [step.city?.title, step.city?.body, step.iso?.title, step.iso?.body].filter((t): t is Text => t !== undefined);
  switch (step.kind) {
    case "slide": case "watch": return [step.title, step.body, ...city];
    case "predict": return [step.title, step.question, ...step.choices.flatMap((c) => [c.text, c.why]), ...city];
    case "end": return [step.title, ...step.points, ...city];
  }
}

describe("the isometric maquette in words", () => {
  const building = { kind: "building" as const, util: 0, racks: 0, cracks: false, tilted: false, floors: null };
  it("says what the windows, cracks, tilt, floors and racks show, with the drawing's thresholds", () => {
    expect(sayLook("Base de datos", { ...building, util: WINDOW_HOT }, "es")).toBe("Base de datos: todas sus ventanas encendidas, en rojo: el edificio está lleno.");
    expect(sayLook("API", { ...building, util: 0.96 }, "es")).toBe("API: casi todas sus ventanas encendidas, todavía no en rojo.");
    expect(sayLook("API", { ...building, util: 0.5 }, "en")).toBe("API: about half its windows lit.");
    expect(sayLook("API", { ...building, util: 0.05 }, "es")).toBe("API: sus ventanas casi todas apagadas: le sobra lugar.");
    expect(sayLook("API", { ...building, util: 1, cracks: true, tilted: true, floors: 3 }, "es"))
      .toBe("API: 3 pisos, uno por instancia encendida; todas sus ventanas encendidas, en rojo: el edificio está lleno. El edificio tiene grietas y está inclinado: lleva varios segundos lleno y con fila.");
    expect(sayLook("API", { ...building, util: 1, cracks: true }, "en")).toBe("API: every window lit, in red: the building is full. The building is cracked: it has been full, with a line, for a while.");
    expect(sayLook("Servidor A", { ...building, util: 0 }, "es", true)).toBe("Servidor A: apagado: su zona está caída.");
    expect(sayLook("Cola", { ...building, kind: "queue", racks: 1 }, "es")).toBe("Cola: sus estantes están llenos: no recibe más mensajes.");
    expect(sayLook("Queue", { ...building, kind: "queue", racks: 0.4 }, "en")).toBe("Queue: its racks are 40 % full.");
  });

  it("reads a lesson's run as the maquette draws it: lesson 2's database, full with a line, cracks", () => {
    const lesson = LESSONS.find((l) => l.id === "what-a-cache-does")!;
    const run = runAll(lesson)[0]!;
    const i = run.nodes.findIndex((n) => n.id === "db");
    const look = isoLook(run, i, 99, lesson.designs[0]!.nodes.db as Record<string, unknown>)!;
    expect(look.util).toBeGreaterThanOrEqual(WINDOW_HOT);
    expect(look.cracks).toBe(true);
    // A square, a cache's stall and a roundabout do not change with the run: nothing to say about them.
    expect(isoLook(run, run.nodes.findIndex((n) => n.id === "client"), 99, lesson.designs[0]!.nodes.client as Record<string, unknown>)).toBeNull();
  });
});

describe.each(LESSONS.map((l) => [l.id, l] as const))("lesson %s", (_, lesson) => {
  const runs = runAll(lesson);
  const f = lessonFigures(lesson, runs);

  it("says what the isometric maquette shows on each step on the diagram, from the same run, in both languages", () => {
    for (const step of lesson.steps.filter((s) => !s.only || s.only === "2d")) {
      if (step.scene.bare) continue;
      const run = runs[step.scene.design]!;
      // The tick a still scene stands at, and a playing one ends at, as the player has it.
      const tick = Math.max(0, Math.min(run.samples.length - 1, Math.round(step.scene.to * 10) - 1));
      const said = (["en", "es"] as const).map((locale) => {
        const nodes = Object.fromEntries(Object.entries(lesson.designs[step.scene.design]!.nodes).map(([id, n]) => [id, { ...n, name: lesson.names[id]![locale] }]));
        const down = lesson.run.faults ? downAt(lesson.run.faults, lesson.designs[step.scene.design]!, (tick + 1) * 100_000) : [];
        return sayScene(run, nodes, tick, step.scene.focus, locale, down);
      });
      expect(said[0] === null, step.id).toBe(said[1] === null);
      for (const text of said) if (text !== null) expect(text, step.id).not.toMatch(/undefined|NaN|[{}]/);
    }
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
    expect(fill("solo el {spikeServed1} %", f, "es")).toBe("solo el 46\u00a0%");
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

describe("lesson 3: why the outage does not end with the spike", () => {
  const lesson = LESSONS.find((l) => l.order === 3)!;
  const runs = runAll(lesson);
  const f = retryFigures(lesson, runs);

  it("stays down after the spike with retries at once, and recovers with a budget", () => {
    expect(f).toEqual({
      calmRps: 280, spikeRps: 600, spikeFrom: 10, spikeS: 10, dbCapacity: 400, calmUtil: 72,
      retries: 3, attempts: 4, timeoutMs: 500, stormCalls: 2500, stormX: 4,
      afterCalls: 1100, afterServed: 0, queueWaitS: 2,
      budgetPct: 10, fixedAfterCalls: 270, recoverS: 7, fixedFrom: 30, fixedServed: 100,
    });
    // What the text claims in words: the calm fits, the spike does not, and after it the calls still exceed the
    // ceiling with retries at once; with a budget they fall to about what the clients send.
    expect(f.calmRps).toBeLessThan(f.dbCapacity);
    expect(f.spikeRps).toBeGreaterThan(f.dbCapacity);
    expect(f.afterCalls).toBeGreaterThan(f.dbCapacity);
    expect(Math.abs(f.fixedAfterCalls - f.calmRps)).toBeLessThan(0.1 * f.calmRps);
    // A call waits in the full queue longer than the API waits for it.
    expect(f.queueWaitS * 1000).toBeGreaterThan(f.timeoutMs);
    // Nothing is served until the end of the run with retries at once: the outage outlives the spike.
    expect(runs[0]!.windows.slice(f.spikeFrom + f.spikeS).every((w) => w.ok < 0.05 * w.arrivals)).toBe(true);
  });

  it("practises the level it prepares for", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("retry-storm");
    expect(allScenarios().find((s) => s.id === "retry-storm")!.order).toBe(lesson.order);
  });
});

describe("lesson 4: what a queue is for", () => {
  const lesson = LESSONS.find((l) => l.order === 4)!;
  const runs = runAll(lesson);
  const f = queueFigures(lesson, runs);

  it("fails in the sale while it waits for the email, and holds with a queue that empties as the sum says", () => {
    expect(f).toEqual({
      calmRps: 50, spikeRps: 300, saleFrom: 10, saleS: 10,
      mailerConcurrency: 10, mailerMs: 100, mailerCapacity: 100, mailerQueue: 100, timeoutS: 1,
      spikeServed0: 5, queueCapacity: 10000, apiMs: 2, served1: 100,
      growRps: 200, backlog: 2000, naiveS: 20, drainCalc: 40, drainS: 39,
    });
    // What the text claims in words: the sale is three times the mailer, and the queue empties when the sum says.
    expect(f.spikeRps).toBe(3 * f.mailerCapacity);
    expect(Math.abs(f.drainS - f.drainCalc)).toBeLessThanOrEqual(2);
    // The two answers of the drain question with a number give different numbers.
    expect(new Set([f.naiveS, f.drainCalc]).size).toBe(2);
    // A queue that never fills: no email is lost.
    const q = runs[1]!.nodes.findIndex((n) => n.id === "q");
    expect(Math.max(...runs[1]!.samples.map((row) => row[q]!.queued))).toBeLessThan(f.queueCapacity);
  });

  it("practises the level it prepares for", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("async-queue");
    expect(allScenarios().find((s) => s.id === "async-queue")!.order).toBe(lesson.order);
  });
});

describe("lesson 5: why saying no helps", () => {
  const lesson = LESSONS.find((l) => l.order === 5)!;
  const runs = runAll(lesson);
  const f = shedFigures(lesson, runs);

  it("serves nobody in the flood with a long queue, and some with a limit at the gateway", () => {
    expect(f).toEqual({
      calmRps: 200, floodRps: 1500, floodFrom: 10, floodS: 20, dbCapacity: 400, dbQueue: 3000, timeoutMs: 800,
      queueWaitS: 7.5, floodServed0: 0, apiUtil0: 17, recoverS0: 15,
      limit: 350, shedRps: 1150, floodServed1: 24, recoverS1: 0,
    });
    // What the text claims in words: the queue holds more than the caller waits; the limit is under the ceiling.
    expect(f.queueWaitS * 1000).toBeGreaterThan(f.timeoutMs);
    expect(f.limit).toBeLessThan(f.dbCapacity);
    expect(f.apiUtil0).toBeLessThan(50);
    // The long queue fills; with the limit it stays short.
    const db = (r: number) => runs[r]!.nodes.findIndex((n) => n.id === "db");
    expect(Math.max(...runs[0]!.samples.map((row) => row[db(0)]!.queued))).toBe(f.dbQueue);
    expect(Math.max(...runs[1]!.samples.slice((f.floodFrom + 8) * 10).map((row) => row[db(1)]!.queued))).toBeLessThan(50);
  });

  it("practises the level it prepares for", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("load-shedding");
    expect(allScenarios().find((s) => s.id === "load-shedding")!.order).toBe(lesson.order);
  });
});

describe("lesson 6: why a slow dependency takes everything down", () => {
  const lesson = LESSONS.find((l) => l.order === 6)!;
  const runs = runAll(lesson);
  const f = slowFigures(lesson, runs);

  it("fails the requests that never pay while the API waits, and serves them with a short timeout and a breaker", () => {
    expect(f).toEqual({
      rps: 200, payOneIn: 5, payRps: 40, apiConcurrency: 60, payMs: 50,
      slowFrom: 10, slowUntil: 40, slowFactor: 100, slowS: 5, timeoutS: 2, slotsHeld: 80,
      served0: 22, apiUtil0: 100, dbUtil0: 3,
      fixTimeoutMs: 300, breakerFailures: 5, breakerOpenS: 2, served1: 81, after1: 100,
    });
    // What the text claims in words: the payments need more slots than there are; with the fix, at least
    // every request that does not pay is served; the database is nearly idle while everything fails.
    expect(f.slotsHeld).toBeGreaterThan(f.apiConcurrency);
    expect(f.served0).toBeLessThan(100 - 100 / f.payOneIn);
    expect(f.served1).toBeGreaterThanOrEqual(100 - 100 / f.payOneIn);
    expect(f.dbUtil0).toBeLessThan(10);
    expect(lesson.run.faults).toHaveLength(1);
  });

  it("practises the level it prepares for", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("slow-dependency");
    expect(allScenarios().find((s) => s.id === "slow-dependency")!.order).toBe(lesson.order);
  });
});

describe("lesson 7: why autoscaling arrives late", () => {
  const lesson = LESSONS.find((l) => l.order === 7)!;
  const runs = runAll(lesson);
  const f = scaleFigures(lesson, runs);

  it("serves what two instances can, and everything only once the new instances have started", () => {
    expect(f).toEqual({
      calmRps: 100, launchRps: 500, launchFrom: 10, instances: 2, capacity: 400, queue: 300, queueWaitS: 0.75,
      calmUtil: 23, fixedServed: 80, rejectedRps: 100,
      targetPct: 70, provisionS: 5, minInst: 2, maxInst: 6, maxCapacity: 1200,
      orderS: 11, arriveS: 16, windowS: 6, added: 4, windowServed: 84, afterServed: 100,
      settled: 4, settledCapacity: 800, settledUtil: 63,
    });
    // What the text claims in words: the full queue takes less than the client waits; two instances
    // serve what they can of the launch; during the window it is about as without autoscaling.
    expect(f.queueWaitS).toBeLessThan(1);
    expect(f.fixedServed).toBe(Math.round((f.capacity / f.launchRps) * 100));
    expect(Math.abs(f.windowServed - f.fixedServed)).toBeLessThanOrEqual(5);
    expect(f.maxCapacity).toBeGreaterThan(f.launchRps);
    expect(f.settled).toBeLessThan(f.minInst + f.added);
    expect(f.settledUtil).toBeLessThan(f.targetPct);
  });

  it("practises the level it prepares for", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("scale-out");
    expect(allScenarios().find((s) => s.id === "scale-out")!.order).toBe(lesson.order);
  });
});

describe("lesson 8: what a load balancer decides", () => {
  const lesson = LESSONS.find((l) => l.order === 8)!;
  const runs = runAll(lesson);
  const f = balanceFigures(lesson, runs);

  it("serves half while taking turns with a slow server, and everything sending to the fewest in progress", () => {
    expect(f).toEqual({
      rps: 300, half: 150, serverCapacity: 1000, calmUtil: 15,
      slowFrom: 10, slowFactor: 10, sickCapacity: 100, sickWaitS: 2, timeoutMs: 500,
      served0: 50, aUtil0: 16, bRps1: 30, aRps1: 270, served1: 100,
    });
    // What the text claims in words: B gets more than it can do and waits longer than the balancer;
    // A has room for all of it; with the fix, B gets what it manages.
    expect(f.half).toBeGreaterThan(f.sickCapacity);
    expect(f.sickWaitS * 1000).toBeGreaterThan(f.timeoutMs);
    expect(f.serverCapacity).toBeGreaterThan(f.rps);
    expect(f.bRps1).toBeLessThan(f.sickCapacity);
    expect(f.aRps1 + f.bRps1).toBe(f.rps);
  });

  it("practises the level it prepares for", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("uneven-backends");
    expect(allScenarios().find((s) => s.id === "uneven-backends")!.order).toBe(lesson.order);
  });
});

describe("lesson 9: why a queue fills up", () => {
  const lesson = LESSONS.find((l) => l.order === 9)!;
  const runs = runAll(lesson);
  const f = backlogFigures(lesson, runs);

  it("hides a worker that falls behind until the queue is full, and loses nothing with a second worker", () => {
    expect(f).toEqual({
      rps: 150, workerConcurrency: 10, workerMs: 100, workerRate: 100, growth: 50, queueCap: 2000,
      fillS: 40, wrongS: 13, bigFillS: 80, served0: 100, fullAt: 42, lostRps: 50, lost: 1381, endS: 70,
      workerRate2: 200, maxQueued1: 7, lost1: 0,
    });
    // What the text claims in words: nothing fails on screen while orders are lost; the queue is full
    // about when the sum says; two workers finish more than arrives.
    expect(f.served0).toBe(100);
    expect(f.lost).toBeGreaterThan(0);
    expect(Math.abs(f.fullAt - f.fillS)).toBeLessThanOrEqual(3);
    expect(f.lostRps).toBe(f.growth);
    expect(f.workerRate2).toBeGreaterThan(f.rps);
  });

  it("practises the level it prepares for", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("endless-backlog");
    expect(allScenarios().find((s) => s.id === "endless-backlog")!.order).toBe(lesson.order);
  });
});

describe("lesson 10: why an incident has more than one cause", () => {
  const lesson = LESSONS.find((l) => l.order === 10)!;
  const runs = runAll(lesson);
  const f = incidentFigures(lesson, runs);

  it("stays down after the sale with one fix, and comes back only with both", () => {
    expect(f).toEqual({
      calmRps: 100, saleRps: 300, saleFrom: 15, saleUntil: 30, saleS: 15, dbCapacity: 400,
      mailerCapacity: 150, mailerShort: 150, retries: 3, apiMs: 2, slowFrom: 20, slowS: 3, slowFactor: 3,
      sale0: 5, after0: 0, dbAfter0: 1600, sale1: 36, after1: 0, budgetPct: 10, sale2: 36, after2: 100, backAt: 31,
    });
    // What the text claims in words: the mailer gives way, not the database; the queue alone helps the
    // sale and not after it, "as before"; both bring the shop back right after the sale.
    expect(f.mailerCapacity).toBeLessThan(f.saleRps);
    expect(f.dbCapacity).toBeGreaterThan(f.saleRps);
    expect(f.sale1).toBeGreaterThan(f.sale0);
    expect(f.after1).toBe(f.after0);
    expect(f.dbAfter0).toBeGreaterThan(f.dbCapacity);
    expect(f.after2).toBeGreaterThanOrEqual(97);
    expect(f.backAt - f.saleUntil).toBeLessThanOrEqual(2);
  });

  it("practises the level it prepares for", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("sale-day");
    expect(allScenarios().find((s) => s.id === "sale-day")!.order).toBe(lesson.order);
  });
});

// The incidents' lessons end in an incident, numbered within its own track.
const practises = (lesson: (typeof LESSONS)[number], id: string) => {
  const end = lesson.steps.at(-1)!;
  expect(end.kind === "end" && end.practice).toBe(id);
  expect(allScenarios().find((s) => s.id === id)!.kind).toBe("incident");
};

describe("lesson 11: what happened at Square in 2017", () => {
  const lesson = LESSONS.find((l) => l.order === 11)!;
  const runs = runAll(lesson);
  const f = squareFigures(lesson, runs);

  it("stays down after five slow seconds with ten retries at once, and comes back with a budget", () => {
    expect(f).toEqual({
      rps: 180, storeCapacity: 400, storeQueue: 400, timeoutMs: 150, retries: 10, attempts: 11, calmUtil: 45,
      slowFrom: 10, slowUntil: 15, slowS: 5, slowFactor: 4, storeAfter: 2000, ampX: 11, afterFrom: 30, after0: 0,
      fixRetries: 2, budgetPct: 10, backAt: 17, after1: 100,
    });
    // What the text claims in words: the store gets far more than it can do though it is fast again.
    expect(f.storeAfter).toBeGreaterThan(f.storeCapacity);
    expect(f.backAt - f.slowUntil).toBeLessThanOrEqual(3);
    // The store's box at the end of that scene reads about what the text says.
    const end = lesson.steps.find((s) => s.id === "after")!.scene.to;
    const store = lastSecond(runs[0]!, end * 10 - 1)!.store!;
    expect(Math.abs(store.received * 10 - f.storeAfter) / f.storeAfter).toBeLessThan(0.1);
  });

  it("practises its incident", () => practises(lesson, "square-2017"));
});

describe("lesson 12: what happened at Heroku in 2013", () => {
  const lesson = LESSONS.find((l) => l.order === 12)!;
  const runs = runAll(lesson);
  const f = herokuFigures(lesson, runs);

  it("makes one request in a hundred wait with capacity to spare, and less with either way out", () => {
    expect(f).toEqual({ rps: 36, dynos: 3, serviceMs: 50, util0: 61, served0: 100, p50a: 79, p99a: 435, p99x: 9, showS: 42, p99b: 212, conc: 3, p99c: 163 });
    // What the text claims in words: capacity to spare; both ways out cut the p99, the dynos unchanged in number.
    expect(f.util0).toBeLessThan(70);
    expect(f.p99b).toBeLessThan(f.p99a / 2);
    expect(f.p99c).toBeLessThan(f.p99a / 2);
    expect(lesson.designs.every((d) => Object.values(d.nodes).filter((n) => n.kind === "service").length === f.dynos)).toBe(true);
    // The moment the text points at: one dyno full with a queue while another is idle most of that second.
    const moment = lastSecond(runs[0]!, f.showS * 10 - 1)!;
    const dynos = Object.values(lesson.designs[0]!.nodes).filter((n) => n.kind === "service").map((n) => moment[n.id]!);
    expect(dynos.some((d) => d.busy / d.servers >= 0.95 && d.queued >= 1)).toBe(true);
    expect(dynos.some((d) => d.busy / d.servers <= 0.5 && d.queued < 0.1)).toBe(true);
  });

  it("practises its incident", () => practises(lesson, "heroku-2013"));
});

describe("lesson 13: what happened at Slack in 2021", () => {
  const lesson = LESSONS.find((l) => l.order === 13)!;
  const runs = runAll(lesson);
  const f = slackFigures(lesson, runs);

  it("serves almost nothing until the new servers are ready, and nearly everything with the minimum raised before", () => {
    expect(f).toEqual({
      calmRps: 60, mondayRps: 400, mondayFrom: 10, minInst: 1, maxInst: 8, perInstance: 100, maxCapacity: 800,
      provisionS: 15, timeoutS: 1, orderS: 11, arriveS: 26, served0: 2, fixMin: 6, fixCapacity: 600, served1: 99,
    });
    // What the text claims in words: the maximum is enough; the raised minimum serves Monday at once.
    expect(f.maxCapacity).toBeGreaterThan(f.mondayRps);
    expect(f.fixCapacity).toBeGreaterThan(f.mondayRps);
    expect(f.arriveS - f.orderS).toBe(f.provisionS);
  });

  it("practises its incident", () => practises(lesson, "slack-2021"));
});

describe("lesson 14: what happened at GitHub in 2026", () => {
  const lesson = LESSONS.find((l) => l.order === 14)!;
  const runs = runAll(lesson);
  const f = githubFigures(lesson, runs);

  it("stays down with either change alone, and recovers with both", () => {
    expect(f).toEqual({
      calmRps: 300, peakRps: 650, peakFrom: 10, timeoutS: 1, retries: 9, gatewaySlots: 800, gatewayRate: 4000,
      sidecarSlots: 80, sidecarRate: 400, sidecarMax: 3, tokenMs: 200, tokenSlots: 140, tokenRate: 700, tokenMax: 3,
      fullS: 10, tokenBusy: 80, stormCalls: 6400, stormX: 10, fromS: 25, endS: 60, served0: 0,
      growPass: 1050, stormGrow: 6400, servedGrow: 0, fixRetries: 2, budgetPct: 10, gentleCalls: 710, servedGentle: 0,
      backAt: 20, served1: 100,
    });
    // What the text claims in words: the sidecar is what fills; growing lets through more than people ask for;
    // retrying less cuts the calls; the token service had room to spare.
    expect(f.sidecarRate).toBeLessThan(f.peakRps);
    expect(f.gatewayRate).toBeGreaterThan(f.peakRps);
    expect(f.tokenRate).toBeGreaterThan(f.peakRps);
    expect(f.growPass).toBeGreaterThan(f.peakRps);
    expect(f.gentleCalls).toBeLessThan(f.stormCalls / 5);
    expect(f.tokenBusy).toBeLessThan(f.tokenSlots);
    // The boxes at the end of those scenes read about what the text says.
    const box = (run: number, step: string, node: string) => lastSecond(runs[run]!, lesson.steps.find((s) => s.id === step)!.scene.to * 10 - 1)![node]!.received * 10;
    expect(Math.abs(box(0, "storm", "gateway") - f.stormCalls) / f.stormCalls).toBeLessThan(0.1);
    // "And turns most of them away": over the seconds the text measures, and on the box.
    const turned = avg(runs[0]!, "gateway", f.fromS, f.endS, (s) => s.rejected) / avg(runs[0]!, "gateway", f.fromS, f.endS, (s) => s.received);
    expect(turned).toBeGreaterThan(0.5);
    const door = lastSecond(runs[0]!, lesson.steps.find((s) => s.id === "storm")!.scene.to * 10 - 1)!.gateway!;
    expect(door.rejected / door.received).toBeGreaterThan(0.5);
    expect(Math.abs(box(1, "grow-only", "gateway") - f.stormGrow) / f.stormGrow).toBeLessThan(0.1);
    expect(Math.abs(box(1, "grow-only", "sidecar") - f.growPass) / f.growPass).toBeLessThan(0.1);
  });

  it("is the scenario's model: the same parts, start and solution", () => {
    type Doc = (typeof lesson.designs)[number];
    const s = allScenarios().find((x) => x.id === "github-2026")!;
    const model = s.model as Doc;
    const fix = (path: string) => s.solution.flatMap((o) => (o.op === "set" && o.path === path ? [o.value] : []))[0];
    const strip = (d: Doc) => Object.fromEntries(Object.entries(d.nodes).map(([id, n]) => [id, { ...n, name: undefined }]));
    expect(strip(lesson.designs[0]!)).toEqual(strip(model));
    expect(lesson.designs[0]!.edges).toEqual(model.edges);
    expect(lesson.designs[3]!.nodes.sidecar!.autoscale).toEqual(fix("nodes.sidecar.autoscale"));
    expect(lesson.designs[3]!.nodes.client!.policy).toEqual(fix("nodes.client.policy"));
  });

  it("practises its incident", () => practises(lesson, "github-2026"));
});

describe("lesson 15: what two zones are for", () => {
  const lesson = LESSONS.find((l) => l.order === 15)!;
  const runs = runAll(lesson);
  const f = zoneFigures(lesson, runs);

  it("serves nothing with the only database in the dark zone, two thirds with a database in each, everything with room in each", () => {
    expect(f).toEqual({
      rps: 300, half: 150, concurrency: 4, holdMs: 20, serverCapacity: 200, lossAt: 10, endS: 40,
      served0: 0, served1: 66, bServed1: 200, concurrency2: 8, serverCapacity2: 400, served2: 100,
    });
    // What the text claims in words: two servers carry a normal day, one alone does not, twice the room does.
    expect(2 * f.serverCapacity).toBeGreaterThan(f.rps);
    expect(f.serverCapacity).toBeLessThan(f.rps);
    expect(f.serverCapacity2).toBeGreaterThan(f.rps);
    // "About two thirds".
    expect(Math.abs(f.served1 - 67)).toBeLessThanOrEqual(3);
    // The dark zone's boxes are down from the second it goes dark, and only those.
    const off = (design: number, s: number) => downAt(lesson.run.faults!, lesson.designs[design]!, s * 1_000_000).sort();
    expect(off(0, 5)).toEqual([]);
    // The prediction stands at the second the zone goes dark, before it shows.
    expect(off(0, 10)).toEqual([]);
    expect(off(0, 40)).toEqual(["a", "db"]);
    expect(off(0, 15)).toEqual(["a", "db"]);
    expect(off(1, 15)).toEqual(["a", "db"]);
  });

  it("practises the level that loses a zone, on the path's last unit", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("zone-loss");
    expect(allScenarios().find((s) => s.id === "zone-loss")!.kind).toBe("level");
  });
});

describe("lesson 16: why more connections serve less", () => {
  const lesson = LESSONS.find((l) => l.order === 16)!;
  const runs = runAll(lesson);
  const f = poolFigures(lesson, runs);

  it("stays stuck after the peak with 80 queries at once, and comes back with 16", () => {
    expect(f).toEqual({
      rps: 400, peakRps: 850, peakFrom: 10, peakS: 10, conc0: 80, conc1: 16, aloneMs: 8, calmBusy: 4, calmMs: 11,
      stuckBusy: 80, stuckMs: 230, stuckServed: 350, afterS: 25, served0: 89, best: 15, bestRps: 830, fixedPeak: 830, served1: 100,
    });
    // What the text claims in words: stuck, it serves less than a normal second brings; the peak is over what its
    // best point serves, and near that point it serves almost all of the peak.
    expect(f.stuckServed).toBeLessThan(f.rps);
    expect(f.stuckMs).toBeGreaterThan(10 * f.calmMs);
    expect(f.peakRps).toBeGreaterThan(f.bestRps);
    expect(f.fixedPeak).toBeGreaterThan(0.9 * f.peakRps);
    expect(Math.abs(f.conc1 - f.best)).toBeLessThanOrEqual(2);
    // The box at the end of the stuck scene reads about what the text says.
    const db = lastSecond(runs[0]!, lesson.steps.find((s) => s.id === "stuck")!.scene.to * 10 - 1)!.db!;
    expect(Math.round(db.busy)).toBe(f.stuckBusy);
  });

  it("practises the level where more connections serve less", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("too-many-connections");
    expect(allScenarios().find((s) => s.id === "too-many-connections")!.kind).toBe("level");
  });
});

describe("lesson 17: a message that always fails", () => {
  const lesson = LESSONS.find((l) => l.order === 17)!;
  const runs = runAll(lesson);
  const f = deadLetterFigures(lesson, runs);

  it("fills with up to 50 deliveries, throws emails away with one, and loses nothing with 3", () => {
    expect(f).toEqual({
      rps: 60, conc: 15, d0: 50, d1: 3, ownMs: 60, poisonIn: 10, failsIn: 5, poisonPerS: 6, poisonHoldS: 3, poisonSlots: 18,
      fullS0: 21, rejected0: 430, dead1: 270, maxQ1: 6, lost2: 690, poisonN: 240, goodLost2: 450,
    });
    // What the text claims in words: the bad emails alone need more than the worker has; with 3 deliveries nothing is
    // turned away or lost, and the dead letters hold about the bad ones; with one, more good emails are lost than bad.
    expect(f.poisonSlots).toBeGreaterThan(f.conc);
    const q = (i: number) => runs[i]!.nodes.find((n) => n.id === "q")!;
    expect([q(1).rejected, q(1).lost]).toEqual([0, 0]);
    expect(f.dead1).toBeGreaterThanOrEqual(f.poisonN);
    expect(f.dead1).toBeLessThan(1.2 * f.poisonN);
    expect(f.goodLost2).toBeGreaterThan(f.poisonN);
    expect(q(0).lost).toBe(0);
    // The queue at the end of the scene where it fills reads full.
    const at = lastSecond(runs[0]!, lesson.steps.find((s) => s.id === "fills")!.scene.to * 10 - 1)!.q!;
    expect(Math.round(at.queued)).toBeGreaterThan(190);
  });

  it("practises the level where an invoice never goes through", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("poison-message");
    expect(allScenarios().find((s) => s.id === "poison-message")!.kind).toBe("level");
  });
});

describe("lesson 18: what a read replica is for", () => {
  const lesson = LESSONS.find((l) => l.order === 18)!;
  const runs = runAll(lesson);
  const f = replicaFigures(lesson, runs);

  it("falls behind at the peak with no replica, still with one, and serves everything with two", () => {
    expect(f).toEqual({
      rps: 500, peakRps: 1500, peakFrom: 10, conc: 10, ownMs: 10, capRps: 1000, readsOf10: 9, writesOf10: 1,
      calmUse: 44, served0: 1000, rejected0: 490, share0: 67,
      peakReads: 1350, peakWrites: 150, twoCaps: 2000, rejected1: 340, share1: 77, perReplica2: 675, share2: 100,
    });
    // What the text claims in words: with no replica the database serves what one copy serves; with one, the replica
    // turns away the reads one copy cannot serve, and the writes fit in the main copy; with two, nothing is turned away.
    expect(Math.abs(f.served0 - f.capRps)).toBeLessThan(50);
    expect(Math.abs(f.rejected1 - (f.peakReads - f.capRps))).toBeLessThan(50);
    expect(f.peakWrites).toBeLessThan(f.capRps);
    expect(f.peakReads).toBeGreaterThan(f.capRps);
    expect(f.perReplica2).toBeLessThan(f.capRps);
    expect(runs[2]!.nodes.find((n) => n.id === "db")!.rejected).toBe(0);
  });

  it("practises the level where everyone is looking for a seat", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("read-replicas");
    expect(allScenarios().find((s) => s.id === "read-replicas")!.kind).toBe("level");
  });
});

describe("lesson 19: what a page can do without", () => {
  const lesson = LESSONS.find((l) => l.order === 19)!;
  const runs = runAll(lesson);
  const f = degradationFigures(lesson, runs);

  it("fills waiting for the suggestions, still when the call is optional with a long wait, and serves all with a short one", () => {
    expect(f).toEqual({
      rps: 300, slowFrom: 10, factor: 20, recsMs: 30, slowMs: 600, slots: 100, needSlots: 450, needTimes: 5, longS: 1.5, shortS: 0.1,
      calmUse: 18, share0: 4, share1: 6, share2: 100, degradedSlow: 100,
    });
    // What the text claims in words: the page fills both times it waits long, and with a short wait it turns nothing
    // away; before the slowness almost no answer goes without the suggestions; the catalog is fine all along.
    const web = (i: number) => runs[i]!.nodes.find((n) => n.id === "web")!;
    expect(web(0).rejected).toBeGreaterThan(0);
    expect(web(1).rejected).toBeGreaterThan(0);
    expect(web(2).rejected).toBe(0);
    // Before the slowness almost no answer goes without them: only the odd suggestion slower than the short wait.
    const calm = runs[2]!.windows.slice(0, f.slowFrom);
    expect(calm.reduce((a, w) => a + (w.degraded ?? 0), 0) / calm.reduce((a, w) => a + w.ok, 0)).toBeLessThan(0.01);
    expect(runs.every((r) => r.nodes.find((n) => n.id === "db")!.rejected === 0)).toBe(true);
    expect(f.needSlots).toBeGreaterThan(f.slots);
  });

  it("practises the level where the page waits for suggestions", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("degradation");
    expect(allScenarios().find((s) => s.id === "degradation")!.kind).toBe("level");
  });
});

describe("lesson 20: why a retry charges twice", () => {
  const lesson = LESSONS.find((l) => l.order === 20)!;
  const runs = runAll(lesson);
  const f = retryKeyFigures(lesson, runs);

  it("charges twice with retries, loses orders without them, and does neither with a key", () => {
    expect(f).toEqual({
      rps: 100, payMs: 400, errPct: 2, timeoutS: 2, retries: 2, slowFrom: 10, factor: 4, slowMs: 1600,
      share0: 98, dup0: 468, share1: 84, share2: 98, dedup2: 132,
    });
    // What the text claims in words: without retries and with a key nobody is charged twice; without retries fewer
    // orders are served, with a key no fewer than with plain retries; on a normal night each order is charged once.
    const pay = (i: number) => runs[i]!.nodes.find((n) => n.id === "pay")!;
    expect(pay(1).duplicates).toBe(0);
    expect(pay(2).duplicates).toBe(0);
    expect(f.share1).toBeLessThan(f.share0);
    expect(runs[2]!.ok).toBeGreaterThanOrEqual(runs[0]!.ok);
    const m = loadModel(lesson.designs[0]!);
    if (!m.ok) throw new Error("design");
    const calm = simulate(m.model, { seed: lesson.run.seed, endUs: f.slowFrom * 1_000_000 });
    expect(calm.nodes.find((n) => n.id === "pay")!.duplicates).toBe(0);
    expect(calm.nodes.find((n) => n.id === "client")!.retries).toBeGreaterThan(0);
  });

  it("practises the level where the app charges twice", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("double-charge");
    expect(allScenarios().find((s) => s.id === "double-charge")!.kind).toBe("level");
  });
});

describe("lesson 21: what a balancer checks", () => {
  const lesson = LESSONS.find((l) => l.order === 21)!;
  const runs = runAll(lesson);
  const f = healthCheckFigures(lesson, runs);

  it("fails half while it never checks, until the next check every 5 s, and under a second every second", () => {
    expect(f).toEqual({ rps: 200, lbTimeoutS: 1, cutFrom: 10.5, cutS: 12, slowCheckS: 5, during0: 50, failed0: 1210, failed1: 454, failed2: 45 });
    // What the text claims in words: nothing fails before the cut; checks every 5 s fail no more than five seconds of
    // the half sent there, every second no more than one; São Paulo is back in the rotation after the cut.
    for (const r of runs) expect(r.windows.slice(0, 10).every((w) => w.failed === 0)).toBe(true);
    expect(f.failed1).toBeLessThanOrEqual((f.rps / 2) * f.slowCheckS);
    expect(f.failed2).toBeLessThanOrEqual(f.rps / 2);
    expect(avg(runs[1]!, "sp", 26, 30, (s) => s.busy)).toBeGreaterThan(0);
  });

  it("practises the level where a region is cut off", () => {
    const end = lesson.steps.at(-1)!;
    expect(end.kind === "end" && end.practice).toBe("region-loss");
    expect(allScenarios().find((s) => s.id === "region-loss")!.kind).toBe("level");
  });
});
