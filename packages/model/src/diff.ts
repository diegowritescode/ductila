/*
 * What changed from one design to another, as codes and values (ADR-012): components and connections added or
 * removed, and every setting that changed. Used to say how the reference solution differs from the starting
 * design (10, idea 4). Names, positions and groups are not compared: they do not change what a design does.
 */
import type { Model } from "./schema.ts";

/** A setting of something added: only those that differ from their default. */
export interface Setting { field: string; value: unknown }

export type Change =
  | { op: "nodeAdded"; node: string; kind: string; settings: Setting[] }
  | { op: "nodeRemoved"; node: string; kind: string }
  /** `field` is a dotted path inside the component, such as `instances` or `autoscale.max`. */
  | { op: "nodeChanged"; node: string; field: string; before: unknown; after: unknown }
  | { op: "edgeAdded"; edge: string; from: string; to: string; mode: string; settings: Setting[] }
  | { op: "edgeRemoved"; edge: string; from: string; to: string }
  /** `field` is `from`, `to`, `mode`, `weight`, `probability` or a dotted path inside `policy`. */
  | { op: "edgeChanged"; edge: string; from: string; to: string; field: string; before: unknown; after: unknown };

/** What an absent setting means, so adding a policy or an object does not list every default as a change. */
const DEFAULTS: Record<string, unknown> = {
  maxRetries: 0, backoffBaseUs: 0, jitter: false, budgetRatio: 0, cv: 1, weight: 1, probability: 1, readReplicas: 0,
  readRatio: 0.8, contention: 0, coherency: 0, warmupUs: 0, maxDeliveries: 1, poisonRatio: 0, errorRate: 0,
  optional: false, idempotencyKey: false, latencyUs: 0, sideEffect: false,
};
/** Not part of what a component does. */
const SKIP = new Set(["id", "name", "group", "kind"]);

/** Leaves of an object by dotted path. */
function leaves(x: unknown, prefix = ""): Map<string, unknown> {
  const out = new Map<string, unknown>();
  if (x === null || typeof x !== "object" || Array.isArray(x)) { if (prefix) out.set(prefix, x); return out; }
  for (const [k, v] of Object.entries(x as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    if (!prefix && SKIP.has(k)) continue;
    for (const [p, leaf] of leaves(v, prefix ? `${prefix}.${k}` : k)) out.set(p, leaf);
  }
  return out;
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const orDefault = (path: string, v: unknown): unknown => (v === undefined ? DEFAULTS[path.split(".").at(-1)!] : v);

/** The settings that differ between two objects, absent ones read as their defaults. Sorted by path. */
function changed(a: unknown, b: unknown): { field: string; before: unknown; after: unknown }[] {
  const la = leaves(a), lb = leaves(b);
  const paths = [...new Set([...la.keys(), ...lb.keys()])].sort();
  return paths.flatMap((field) => {
    const before = orDefault(field, la.get(field)), after = orDefault(field, lb.get(field));
    return same(before, after) ? [] : [{ field, before, after }];
  });
}

const sortedKeys = (o: object): string[] => Object.keys(o).sort();
/** The settings of something added, by path, leaving out its ends and mode, which the change already says. */
const settingsOf = (x: object): Setting[] => changed({}, x).filter((c) => !["from", "to", "mode"].includes(c.field)).map(({ field, after }) => ({ field, value: after }));

/** The changes that turn design `a` into design `b`: components first, then connections, each by id. */
export function diffModels(a: Model, b: Model): Change[] {
  const out: Change[] = [];
  for (const id of sortedKeys({ ...a.nodes, ...b.nodes })) {
    const x = a.nodes[id], y = b.nodes[id];
    if (!x && y) out.push({ op: "nodeAdded", node: id, kind: y.kind, settings: settingsOf(y) });
    else if (x && !y) out.push({ op: "nodeRemoved", node: id, kind: x.kind });
    else if (x && y) {
      // A component replaced by one of another kind is a different component.
      if (x.kind !== y.kind) { out.push({ op: "nodeRemoved", node: id, kind: x.kind }, { op: "nodeAdded", node: id, kind: y.kind, settings: settingsOf(y) }); continue; }
      for (const c of changed(x, y)) out.push({ op: "nodeChanged", node: id, ...c });
    }
  }
  for (const id of sortedKeys({ ...a.edges, ...b.edges })) {
    const x = a.edges[id], y = b.edges[id];
    if (!x && y) out.push({ op: "edgeAdded", edge: id, from: y.from, to: y.to, mode: y.mode, settings: settingsOf(y) });
    else if (x && !y) out.push({ op: "edgeRemoved", edge: id, from: x.from, to: x.to });
    else if (x && y) {
      for (const c of changed(x, y)) {
        // A connection that no longer waits has no timeout or retries: its old policy is not a change worth saying.
        if (y.mode === "async" && c.field.startsWith("policy.")) continue;
        out.push({ op: "edgeChanged", edge: id, from: y.from, to: y.to, ...c });
      }
    }
  }
  return out;
}
