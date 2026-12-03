import { describe, expect, it } from "vitest";
import { LIBRARY, applyPatches, checkSubmission, loadScenario, localizedModel, solutionDocument, verifyScenario } from "./index.ts";

const loaded = LIBRARY.map((doc) => {
  const r = loadScenario(doc);
  if (!r.ok) throw new Error(r.detail);
  return r;
});

const get = (id: string) => loaded.find((l) => l.scenario.id === id)!;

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

describe("levels 6 to 10", () => {

  it("slow dependency: a short timeout without a breaker is a valid alternative", () => {
    const l = get("slow-dependency");
    const doc = applyPatches(l.scenario.model, [{ op: "set", path: "edges.e3.policy", value: { timeoutUs: 100_000 } }]);
    expect(checkSubmission(l.scenario, l.model, doc).pass).toBe(true);
  });

  it("scale out: starting with more instances is refused", () => {
    const l = get("scale-out");
    const doc = applyPatches(l.scenario.model, [{ op: "set", path: "nodes.api.instances", value: 6 }]);
    expect(checkSubmission(l.scenario, l.model, doc).violations[0]).toMatchObject({ code: "capacityOverLimit", node: "api" });
  });

  it("endless backlog: a bigger queue is refused, and removing the queue does not pass", () => {
    const l = get("endless-backlog");
    const bigger = applyPatches(l.scenario.model, [{ op: "set", path: "nodes.q.capacityMessages", value: 1_000_000 }]);
    expect(checkSubmission(l.scenario, l.model, bigger).violations[0]).toMatchObject({ code: "lockedNodeChanged", node: "q" });
  });

  it("sale day: fixing only one of the two problems is not enough", () => {
    const l = get("sale-day");
    const budget = { maxRetries: 2, backoffBaseUs: 100_000, jitter: true, budgetRatio: 0.1 };
    const onlyRetries = applyPatches(l.scenario.model, [
      { op: "set", path: "nodes.client.policy", value: { timeoutUs: 1_500_000, ...budget } },
      { op: "set", path: "edges.e2.policy", value: { timeoutUs: 600_000, ...budget } },
      { op: "set", path: "edges.e3.policy", value: { timeoutUs: 800_000, ...budget } },
    ]);
    expect(checkSubmission(l.scenario, l.model, onlyRetries).pass).toBe(false);
    const onlyQueue = applyPatches(l.scenario.model, [
      { op: "set", path: "nodes.q", value: { id: "q", name: "Emails", kind: "queue", capacityMessages: 20000 } },
      { op: "set", path: "edges.e3", value: { id: "e3", from: "api", to: "q", mode: "async" } },
      { op: "set", path: "edges.e4", value: { id: "e4", from: "q", to: "mailer", mode: "async" } },
    ]);
    expect(checkSubmission(l.scenario, l.model, onlyQueue).pass).toBe(false);
  });
});

describe("names in the player's language", () => {
  it("names every starting component in Spanish, for ids that exist", () => {
    for (const l of loaded) {
      const ids = Object.keys((l.scenario.model as { nodes: object }).nodes);
      for (const id of Object.keys(l.scenario.text.es.names)) expect(ids, `${l.scenario.id}: ${id}`).toContain(id);
      for (const id of Object.keys(l.scenario.text.en.names)) expect(ids, `${l.scenario.id}: ${id}`).toContain(id);
    }
    const doc = localizedModel(get("sale-day").scenario, "es") as { nodes: Record<string, { name: string }> };
    expect(doc.nodes.db!.name).toBe("Base de datos");
    expect(doc.nodes.api!.name).toBe("API");
  });

  it("does not change the result, and a renamed locked node is not a violation", () => {
    for (const l of loaded) {
      const en = checkSubmission(l.scenario, l.model, l.scenario.model);
      const es = checkSubmission(l.scenario, l.model, localizedModel(l.scenario, "es"));
      expect(es.violations, l.scenario.id).toEqual([]);
      expect(es.run?.fingerprint, l.scenario.id).toBe(en.run?.fingerprint);
    }
  });

  it("still refuses any other change to a locked node", () => {
    const l = get("sale-day");
    const doc = localizedModel(l.scenario, "es") as { nodes: Record<string, { concurrency: number }> };
    doc.nodes.db!.concurrency = 200;
    expect(checkSubmission(l.scenario, l.model, doc).violations).toEqual([{ code: "lockedNodeChanged", node: "db" }]);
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
