import { describe, expect, it } from "vitest";
import { LIBRARY, applyPatches, checkSubmission, loadScenario, solutionDocument, verifyScenario } from "./index.ts";

const loaded = LIBRARY.map((doc) => {
  const r = loadScenario(doc);
  if (!r.ok) throw new Error(r.detail);
  return r;
});

describe("library", () => {
  it("has unique ids and consecutive order", () => {
    expect(new Set(loaded.map((l) => l.scenario.id)).size).toBe(loaded.length);
    expect(loaded.map((l) => l.scenario.order)).toEqual(loaded.map((_, i) => i + 1));
  });

  it("has complete text in English and Spanish", () => {
    for (const { scenario } of loaded) {
      for (const locale of ["en", "es"] as const) {
        const t = scenario.text[locale];
        expect(t.title.length).toBeGreaterThan(3);
        expect(t.hints.length).toBe(scenario.text.en.hints.length);
      }
      expect(scenario.text.es.title).not.toBe(scenario.text.en.title);
    }
  });

  // The fairness proof: every scenario fails as given and passes with its reference solution.
  for (const { scenario, model } of loaded) {
    it(`${scenario.id}: the starting design fails and the reference solution passes`, () => {
      const f = verifyScenario(scenario, model);
      expect(f.start.modelIssues).toEqual([]);
      expect(f.startFails).toBe(true);
      expect(f.solution.modelIssues).toEqual([]);
      expect(f.solution.violations).toEqual([]);
      expect(f.solutionPasses).toBe(true);
    });
  }
});

describe("checkSubmission", () => {
  const storm = loaded.find((l) => l.scenario.id === "retry-storm")!;
  const saturation = loaded.find((l) => l.scenario.id === "saturation")!;

  it("reports robustness when the scenario asks for it", () => {
    const r = checkSubmission(storm.scenario, storm.model, solutionDocument(storm.scenario));
    expect(r.robustness).toMatchObject({ total: 10, required: 8 });
    expect(r.robustness!.passes).toBeGreaterThanOrEqual(8);
    expect(r.scenarioVersion).toBe(1);
  });

  it("refuses changes to locked nodes without simulating", () => {
    const cheat = applyPatches(storm.scenario.model, [{ op: "set", path: "nodes.db.concurrency", value: 500 }]);
    const r = checkSubmission(storm.scenario, storm.model, cheat);
    expect(r.pass).toBe(false);
    expect(r.violations).toEqual([{ code: "lockedNodeChanged", node: "db" }]);
    expect(r.run).toBeNull();
  });

  it("enforces capacity limits, node limits and allowed kinds", () => {
    const big = applyPatches(saturation.scenario.model, [{ op: "set", path: "nodes.api.instances", value: 50 }]);
    expect(checkSubmission(saturation.scenario, saturation.model, big).violations[0]).toMatchObject({ code: "capacityOverLimit", node: "api", limit: 20, value: 500 });

    const extra = applyPatches(storm.scenario.model, [{ op: "set", path: "nodes.extra", value: { id: "extra", name: "x", kind: "queue", capacityMessages: 5 } }]);
    expect(checkSubmission(storm.scenario, storm.model, extra).violations.map((v) => v.code)).toContain("tooManyNodes");

    const queue = loaded.find((l) => l.scenario.id === "async-queue")!;
    const wrongKind = applyPatches(queue.scenario.model, [{ op: "set", path: "nodes.c", value: { id: "c", name: "c", kind: "cdn", hitRatio: 0.5, service: { dist: "const", meanUs: 1000 } } }]);
    expect(checkSubmission(queue.scenario, queue.model, wrongKind).violations.map((v) => v.code)).toContain("kindNotAllowed");
  });

  it("returns model issues for a broken submission", () => {
    const broken = applyPatches(storm.scenario.model, [{ op: "set", path: "edges.e2.to", value: "ghost" }]);
    const r = checkSubmission(storm.scenario, storm.model, broken);
    expect(r.pass).toBe(false);
    expect(r.modelIssues.map((i) => i.code)).toContain("edgeEndpointMissing");
  });

  it("a partial fix is not enough: backoff without a budget still fails", () => {
    const backoff = { maxRetries: 3, backoffBaseUs: 100_000, jitter: true };
    const doc = applyPatches(storm.scenario.model, [
      { op: "set", path: "nodes.client.policy", value: { timeoutUs: 1_000_000, ...backoff } },
      { op: "set", path: "edges.e2.policy", value: { timeoutUs: 500_000, ...backoff } },
    ]);
    expect(checkSubmission(storm.scenario, storm.model, doc).pass).toBe(false);
  });
});

describe("patches and loading", () => {
  it("never modify the input and refuse dangerous paths", () => {
    const doc = { a: { b: 1 } };
    expect(applyPatches(doc, [{ op: "set", path: "a.c.d", value: 2 }, { op: "remove", path: "a.b" }])).toEqual({ a: { c: { d: 2 } } });
    expect(doc).toEqual({ a: { b: 1 } });
    expect(() => applyPatches(doc, [{ op: "set", path: "__proto__.x", value: 1 }])).toThrow();
    expect(() => applyPatches(doc, [{ op: "remove", path: "x.y" }])).toThrow();
  });

  it("rejects malformed scenarios", () => {
    expect(loadScenario({}).ok).toBe(false);
    const doc = structuredClone(LIBRARY[0]) as { run: { faults: unknown[] } };
    doc.run.faults = [{ node: "ghost", kind: "down", atUs: 0, untilUs: 1 }];
    expect(loadScenario(doc).ok).toBe(false);
  });
});
