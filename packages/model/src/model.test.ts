import { describe, expect, it } from "vitest";
import { diffModels, loadModel, modelJsonSchema, SCHEMA_VERSION, type Model } from "./index.ts";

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

describe("diffModels", () => {
  const load = (doc: unknown): Model => { const r = loadModel(doc); if (!r.ok) throw new Error(JSON.stringify(r.issues)); return r.model; };

  it("finds nothing between a design and itself, nor in names and positions", () => {
    const a = load(valid());
    const b = load({ ...valid(), name: "Other", layout: { api: { x: 1, y: 2 } }, nodes: { ...valid().nodes, api: { ...valid().nodes.api, name: "Renamed" } } });
    expect(diffModels(a, a)).toEqual([]);
    expect(diffModels(a, b)).toEqual([]);
  });

  it("lists every setting that changed, an absent one read as its default", () => {
    const doc = valid();
    const b = load({ ...doc, nodes: { ...doc.nodes, db: { ...doc.nodes.db, instances: 2, readReplicas: 0 } }, edges: { ...doc.edges, e2: { ...doc.edges.e2, policy: { ...policy, maxRetries: 1, breaker: { failureThreshold: 5, openUs: 1000 * MS } } } } });
    expect(diffModels(load(doc), b)).toEqual([
      { op: "nodeChanged", node: "db", field: "instances", before: 1, after: 2 },
      { op: "edgeChanged", edge: "e2", from: "api", to: "db", field: "policy.breaker.failureThreshold", before: undefined, after: 5 },
      { op: "edgeChanged", edge: "e2", from: "api", to: "db", field: "policy.breaker.openUs", before: undefined, after: 1_000_000 },
      { op: "edgeChanged", edge: "e2", from: "api", to: "db", field: "policy.maxRetries", before: 3, after: 1 },
    ]);
  });

  it("says what was added and removed, and leaves out the policy of a connection that no longer waits", () => {
    const doc = valid();
    const b = load({ ...doc,
      nodes: { client: doc.nodes.client, api: doc.nodes.api, q: { id: "q", name: "Q", kind: "queue", capacityMessages: 100 } },
      edges: { e1: doc.edges.e1, e2: { id: "e2", from: "api", to: "q", mode: "async" } } });
    expect(diffModels(load(doc), b)).toEqual([
      { op: "nodeRemoved", node: "db", kind: "database" },
      // What was added carries its settings, defaults left out.
      { op: "nodeAdded", node: "q", kind: "queue", settings: [{ field: "capacityMessages", value: 100 }] },
      { op: "edgeChanged", edge: "e2", from: "api", to: "q", field: "mode", before: "sync", after: "async" },
      { op: "edgeChanged", edge: "e2", from: "api", to: "q", field: "to", before: "db", after: "q" },
    ]);
  });
});
