import { describe, expect, it } from "vitest";
import { simulate } from "./index.ts";
import { EVERYTHING_FAULTS, SEC, everythingModel } from "./testkit.ts";

describe("every component together", () => {
  const r = simulate(everythingModel(), { seed: 9, endUs: 80 * SEC, faults: EVERYTHING_FAULTS, sampleUs: SEC });
  const node = (id: string) => r.nodes.find((n) => n.id === id)!;

  it("uses every part of the model", () => {
    expect(r.truncated).toBe(false);
    expect(r.ok).toBeGreaterThan(r.requests * 0.6);
    expect(node("cdn").cacheHits).toBeGreaterThan(0);
    expect(node("cache").cacheHits).toBeGreaterThan(0);
    expect(node("api1").received).toBeGreaterThan(0);
    expect(node("api2").received).toBeGreaterThan(0);
    expect(node("worker").completed).toBeGreaterThan(0);
    expect(node("api1").shortCircuited).toBeGreaterThan(0);
    expect(node("gw").rejected).toBeGreaterThan(0);
  });

  it("keeps its accounting consistent", () => {
    expect(r.ok + r.failed).toBeLessThanOrEqual(r.requests);
    for (const n of r.nodes) {
      expect(n.completed + n.rejected).toBeLessThanOrEqual(n.received);
      expect(n.orphaned).toBeLessThanOrEqual(n.completed);
    }
    for (const row of r.samples) for (const s of row) {
      expect(s.busy).toBeGreaterThanOrEqual(0);
      expect(s.queued).toBeGreaterThanOrEqual(0);
    }
  });
});
