import { describe, expect, it } from "vitest";
import { LIBRARY, auditScenario, loadScenario, type Scenario } from "./index.ts";

const loaded = LIBRARY.map((raw) => { const l = loadScenario(raw); if (!l.ok) throw new Error(l.detail); return l; });
const get = (id: string) => loaded.find((l) => l.scenario.id === id)!;

describe("the scenario audit", () => {
  it("finds every scenario in the library ready: fair, no trick passes, every moment of its case told by the run", () => {
    for (const { scenario, model } of loaded) expect(auditScenario(scenario, model).problems, scenario.id).toEqual([]);
  }, 120_000);

  it("aims the usual tricks at level one, and the judge refuses each with its reason", () => {
    const { scenario, model } = get("saturation");
    const a = auditScenario(scenario, model);
    expect(a.traps.map((t) => `${t.code}@${t.node ?? t.edge}:${t.refusedBy.join("+")}`)).toEqual([
      "lessTraffic@client:trafficChanged",
      "faster@api:givenChanged",
      // The same work as a worker is allowed: the run fails it.
      "otherKind@api:",
      "bigger@api:capacityOverLimit",
      "removeNode@api:nodeRemoved",
      "removeCall@e1:callRemoved",
      // A client that stops waiting for its answer would count every request as served.
      "async@e1:callNotWaited",
    ]);
    expect(a.traps.every((t) => !t.passed)).toBe(true);
    expect(a.startFails).toBe(true);
    expect(a.solutionPasses).toBe(true);
  });

  it("aims the hand-off tricks at our solution of the queue level: each passed before the judge counted the work", () => {
    const { scenario, model } = get("async-queue");
    const a = auditScenario(scenario, model);
    const handOff = a.traps.filter((t) => ["tinyQueue", "slowWorker", "directAsync", "cacheInFront"].includes(t.code));
    expect(handOff.map((t) => `${t.code}@${t.node ?? t.edge}:${t.refusedBy.join("+")}`)).toEqual([
      // The run fails them: the queue drops emails, the mailer turns them away.
      "tinyQueue@q:",
      "directAsync@e2:",
      // A cache is not allowed in this level, and would be refused anywhere in front of a worker or a queue.
      "cacheInFront@mailer:cacheInFront+tooManyNodes+kindNotAllowed",
      "cacheInFront@q:cacheInFront+tooManyNodes+kindNotAllowed",
    ]);
    expect(handOff.every((t) => !t.passed)).toBe(true);
  });

  it("says when the start already passes, and when our solution does not", () => {
    const { scenario, model } = get("saturation");
    expect(auditScenario({ ...scenario, objective: { minSuccessRatio: 0.5 } }, model).problems).toContain("startPasses");
    const weak: Scenario = { ...scenario, solution: [{ op: "set", path: "nodes.api.concurrency", value: 11 }] };
    expect(auditScenario(weak, model).problems).toContain("solutionFails");
  });

  it("says when the case names a second the run has nothing for, or the two languages name different seconds", () => {
    const { scenario, model } = get("too-many-connections");
    const at = (en: string, es: string) => {
      const text = structuredClone(scenario.text);
      text.en.case!.timeline[1]!.at = en;
      text.es.case!.timeline[1]!.at = es;
      return auditScenario({ ...scenario, text }, model);
    };
    // At second 5 nothing happens and everything is served: the case would be telling something else.
    expect(at("Second 5", "Segundo 5").problems).toEqual(["momentUntold:5"]);
    expect(at("Second 10", "Segundo 12").problems).toEqual(["timelineSecondsDiffer"]);
    // Second 10 is when the peak arrives and the database fills.
    const told = at("Second 10", "Segundo 10").timeline[1]!;
    expect(told.matches.map((m) => m.kind)).toEqual(expect.arrayContaining(["phase", "break"]));
  });

  it("has nothing to aim at in a sandbox, where the design is the player's", () => {
    const { scenario, model } = get("sandbox-monolith");
    const a = auditScenario(scenario, model);
    expect([a.traps, a.startFails, a.solutionPasses, a.problems]).toEqual([[], null, null, []]);
  });
});
