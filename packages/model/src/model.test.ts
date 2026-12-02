import { describe, expect, it } from "vitest";
import { loadModel, modelJsonSchema, SCHEMA_VERSION } from "./index.ts";

const MS = 1000;
const policy = { timeoutUs: 500 * MS, maxRetries: 3, backoffBaseUs: 100 * MS, jitter: true, budgetRatio: 0.1 };
const valid = () => ({
  schemaVersion: 1,
  id: "retry-storm",
  name: "Retry storm",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 1400 }], policy: { timeoutUs: 1000 * MS } },
    api: { id: "api", name: "API", kind: "service", instances: 4, concurrency: 100, queueLimit: 2000, service: { dist: "lognormal", meanUs: 2 * MS, cv: 0.5 } },
    db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 20, queueLimit: 4000, service: { dist: "lognormal", meanUs: 10 * MS, cv: 0.7 } },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "api", mode: "sync" },
    e2: { id: "e2", from: "api", to: "db", mode: "sync", policy },
  },
});

const codes = (input: unknown) => { const r = loadModel(input); return r.ok ? [] : r.issues.map((i) => i.code); };

describe("loadModel", () => {
  it("accepts a valid model and fills defaults", () => {
    const r = loadModel(valid());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.model.groups).toEqual({});
      expect(r.model.edges["e1"]!.weight).toBe(1);
      const db = r.model.nodes["db"]!;
      expect(db.kind === "database" && db.readReplicas).toBe(0);
    }
  });

  it("rejects non-integer durations (ADR-003)", () => {
    const m = valid(); m.nodes.api.service.meanUs = 2000.5;
    expect(codes(m)).toContain("schema");
  });

  it("rejects a newer schema version", () => {
    expect(codes({ ...valid(), schemaVersion: SCHEMA_VERSION + 1 })).toEqual(["unsupportedVersion"]);
  });

  it("reports edges that point nowhere", () => {
    const m = valid(); m.edges.e2.to = "ghost";
    expect(codes(m)).toContain("edgeEndpointMissing");
  });

  it("reports a key that differs from the entity id", () => {
    const m = valid(); m.nodes.api.id = "other";
    expect(codes(m)).toContain("idMismatch");
  });

  it("reports synchronous cycles", () => {
    const m = valid() as ReturnType<typeof valid> & { edges: Record<string, unknown> };
    m.edges["e3"] = { id: "e3", from: "db", to: "api", mode: "sync", policy };
    expect(codes(m)).toContain("syncCycle");
  });

  it("allows a cycle when one leg is asynchronous", () => {
    const m = valid() as ReturnType<typeof valid> & { edges: Record<string, unknown> };
    m.edges["e3"] = { id: "e3", from: "db", to: "api", mode: "async" };
    expect(codes(m)).not.toContain("syncCycle");
  });

  it("requires a timeout policy on sync calls between services", () => {
    const m = valid();
    delete (m.edges.e2 as { policy?: unknown }).policy;
    expect(codes(m)).toContain("syncPolicyMissing");
  });

  it("requires a traffic source and forbids calls into it", () => {
    const m = valid() as ReturnType<typeof valid> & { edges: Record<string, unknown> };
    m.edges["e3"] = { id: "e3", from: "api", to: "client", mode: "async" };
    expect(codes(m)).toContain("sourceHasInbound");
    const n = valid() as { nodes: Record<string, unknown>; edges: Record<string, unknown> };
    delete n.nodes["client"]; delete n.edges["e1"];
    expect(codes(n)).toContain("noSource");
  });

  it("survives hostile input without throwing", () => {
    for (const bad of [null, 42, "x", [], { schemaVersion: "1" }, { schemaVersion: 1, nodes: [] }]) expect(loadModel(bad).ok).toBe(false);
  });
});

describe("open specification", () => {
  it("exports a JSON Schema", () => {
    const s = modelJsonSchema() as { type?: string; properties?: Record<string, unknown> };
    expect(s.type).toBe("object");
    expect(Object.keys(s.properties ?? {})).toEqual(expect.arrayContaining(["schemaVersion", "nodes", "edges", "groups"]));
  });
});
