import { describe, expect, it } from "vitest";
import { simulate, ENGINE_VERSION, type RunResult } from "./index.ts";
import { GOLDEN } from "./golden.ts";
import { MS, SEC, erlangCWaitUs, fanOutModel, mustLoad, retryStormModel, saturationModel, type RetryPolicyName } from "./testkit.ts";

const tailOk = (r: RunResult, seconds = 20): number => {
  let ok = 0, arr = 0;
  for (const w of r.windows.slice(-seconds)) { ok += w.ok; arr += w.arrivals; }
  return ok / arr;
};

describe("fidelity", () => {
  it("matches Erlang C mean wait within 10 % at 80 % and 90 % load", () => {
    for (const rps of [800, 900]) {
      const theory = erlangCWaitUs(rps, 10, 10 * MS);
      let sum = 0;
      const seeds = [1, 2, 3, 4, 5, 6];
      // Mean wait = mean latency minus mean service time.
      for (const seed of seeds) sum += simulate(saturationModel(rps), { seed, endUs: 600 * SEC }).latency.meanUs - 10 * MS;
      const got = sum / seeds.length;
      expect(Math.abs(got - theory) / theory).toBeLessThan(0.1);
    }
  });

  it("adds up sequential downstream calls", () => {
    const r = simulate(fanOutModel(), { seed: 1, endUs: 20 * SEC });
    expect(r.failed).toBe(0);
    expect(r.latency.p50Us).toBe(51 * MS); // 1 ms own work + 20 ms + 30 ms
  });

  it("fails requests at the configured error rate", () => {
    const r = simulate(fanOutModel(0.25), { seed: 1, endUs: 200 * SEC });
    expect(Math.abs(r.failed / r.requests - 0.25)).toBeLessThan(0.02);
  });
});

describe("retry storm (same verdicts as the real system in E-9)", () => {
  const verdict = (p: RetryPolicyName) => tailOk(simulate(retryStormModel(p), { seed: 1, endUs: 70 * SEC }));
  it("recovers without retries", () => expect(verdict("none")).toBeGreaterThan(0.98));
  it("stays collapsed with immediate retries", () => expect(verdict("naive")).toBeLessThan(0.02));
  it("stays collapsed with backoff and jitter alone", () => expect(verdict("backoff")).toBeLessThan(0.02));
  it("recovers with a retry budget", () => expect(verdict("budget")).toBeGreaterThan(0.98));

  it("reports orphaned work and rejections at the database", () => {
    const r = simulate(retryStormModel("naive"), { seed: 1, endUs: 70 * SEC });
    const db = r.nodes.find((n) => n.id === "db")!;
    expect(db.rejected).toBeGreaterThan(db.completed);
    expect(db.orphaned / db.completed).toBeGreaterThan(0.5);
  });
});

describe("determinism", () => {
  it("same seed, same fingerprint; different seed, different fingerprint", () => {
    const a = simulate(retryStormModel("budget"), { seed: 7, endUs: 40 * SEC });
    const b = simulate(retryStormModel("budget"), { seed: 7, endUs: 40 * SEC });
    const c = simulate(retryStormModel("budget"), { seed: 8, endUs: 40 * SEC });
    expect(a.fingerprint).toBe(b.fingerprint);
    expect(a.fingerprint).not.toBe(c.fingerprint);
    expect(a.engineVersion).toBe(ENGINE_VERSION);
  });

  it("does not depend on the key order of the document", () => {
    const m = retryStormModel("naive");
    const shuffled = mustLoad({ ...m, nodes: Object.fromEntries(Object.entries(m.nodes).reverse()), edges: Object.fromEntries(Object.entries(m.edges).reverse()) });
    expect(simulate(shuffled, { seed: 3, endUs: 40 * SEC }).fingerprint).toBe(simulate(m, { seed: 3, endUs: 40 * SEC }).fingerprint);
  });

  it("sampling does not change the run", () => {
    const plain = simulate(retryStormModel("naive"), { seed: 5, endUs: 40 * SEC });
    const sampled = simulate(retryStormModel("naive"), { seed: 5, endUs: 40 * SEC, sampleUs: 100 * MS });
    expect(sampled.fingerprint).toBe(plain.fingerprint);
    expect(sampled.samples.length).toBe(400);
  });

  it("common random numbers: changing the database does not change arrivals", () => {
    const a = simulate(retryStormModel("none", 20), { seed: 3, endUs: 40 * SEC });
    const b = simulate(retryStormModel("none", 30), { seed: 3, endUs: 40 * SEC });
    expect(b.windows.map((w) => w.arrivals)).toEqual(a.windows.map((w) => w.arrivals));
    expect(b.fingerprint).not.toBe(a.fingerprint);
  });

  it("stops cleanly at the event cap", () => {
    const r = simulate(retryStormModel("naive"), { seed: 1, endUs: 70 * SEC, maxEvents: 10_000 });
    expect(r.truncated).toBe(true);
    expect(r.events).toBe(10_000);
    expect(r.endUs).toBeLessThan(70 * SEC);
  });
});

describe("autoscaling", () => {
  const scaled = (instances: number, min: number, max: number) => {
    const doc = structuredClone(saturationModel(900)) as unknown as { nodes: Record<string, Record<string, unknown>> };
    const id = Object.keys(doc.nodes).find((k) => doc.nodes[k]!.kind === "service")!;
    Object.assign(doc.nodes[id]!, { instances, concurrency: 1, autoscale: { min, max, targetUtilization: 0.7, provisionUs: 5 * SEC } });
    return simulate(mustLoad(doc), { seed: 1, endUs: 30 * SEC }).fingerprint;
  };

  it("a service starts inside the autoscaler's bounds, whatever instance count the design states", () => {
    expect(scaled(2, 8, 12)).toBe(scaled(8, 8, 12));
    expect(scaled(20, 8, 12)).toBe(scaled(12, 8, 12));
    expect(scaled(8, 8, 12)).not.toBe(scaled(12, 8, 12));
  });
});

describe("golden fingerprints", () => {
  for (const g of GOLDEN) it(g.name, () => expect(simulate(g.model(), g.opts).fingerprint).toBe(g.expected));
});

