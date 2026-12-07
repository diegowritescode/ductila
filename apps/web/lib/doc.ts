/* Helpers over the plain model document the editor works on. */
export type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface ModelDoc { schemaVersion: number; id: string; name: string; nodes: Record<string, Json>; edges: Record<string, Json>; groups?: Json; layout?: Record<string, { x: number; y: number }> }

export const NODE_KINDS = ["cdn", "loadBalancer", "gateway", "service", "worker", "database", "cache", "queue", "external"] as const;

const MS = 1000;
const service = (ms: number) => ({ dist: "lognormal", meanUs: ms * MS, cv: 0.5 });

/** A sensible new component of each kind. */
export function template(kind: string, id: string, name: string): Json {
  const base = { id, name, kind };
  switch (kind) {
    case "cdn": return { ...base, hitRatio: 0.8, service: { dist: "const", meanUs: 1 * MS, cv: 1 } };
    case "loadBalancer": return { ...base, algorithm: "leastConnections" };
    case "gateway": return { ...base, instances: 1, concurrency: 1000, queueLimit: 500, service: { dist: "const", meanUs: 1 * MS, cv: 1 } };
    case "worker": return { ...base, instances: 1, concurrency: 10, queueLimit: 100, service: service(50) };
    case "database": return { ...base, instances: 1, concurrency: 20, queueLimit: 500, service: service(20) };
    case "cache": return { ...base, instances: 1, concurrency: 500, queueLimit: 500, service: { dist: "const", meanUs: 1 * MS, cv: 1 }, steadyHitRatio: 0.8, warmupUs: 5_000_000 };
    case "queue": return { ...base, capacityMessages: 10000 };
    case "external": return { ...base, service: service(50), errorRate: 0 };
    default: return { ...base, kind: "service", instances: 1, concurrency: 50, queueLimit: 500, service: service(5) };
  }
}

export function freshId(taken: Record<string, unknown>, prefix: string): string {
  for (let i = 1; ; i++) if (!(`${prefix}${i}` in taken)) return `${prefix}${i}`;
}

/** Left-to-right layered positions: each component sits one column after the furthest thing that calls it. */
export function autoLayout(doc: ModelDoc): Record<string, { x: number; y: number }> {
  const ids = Object.keys(doc.nodes).sort();
  const depth: Record<string, number> = {};
  for (const id of ids) depth[id] = 0;
  const edges = Object.values(doc.edges);
  for (let pass = 0; pass < ids.length; pass++) {
    let changed = false;
    for (const e of edges) {
      if (!(e.from in depth) || !(e.to in depth)) continue;
      if (depth[e.to]! < depth[e.from]! + 1 && depth[e.from]! + 1 <= ids.length) { depth[e.to] = depth[e.from]! + 1; changed = true; }
    }
    if (!changed) break;
  }
  const rows: Record<number, number> = {};
  const out: Record<string, { x: number; y: number }> = {};
  for (const id of ids) {
    const d = depth[id]!;
    const r = rows[d] ?? 0;
    rows[d] = r + 1;
    out[id] = { x: 40 + d * 250, y: 60 + r * 170 };
  }
  return out;
}

/** The zones a component can be placed in. A zone exists in the document from the first component placed in it. */
export const ZONES = ["a", "b", "c"] as const;
export const zoneId = (letter: string): string => `zone-${letter}`;
/** The letter of a zone made here, or the id itself for a group that came from a file. */
export const zoneLabel = (group: string): string => (group.startsWith("zone-") ? group.slice(5).toUpperCase() : group);

/** A fault as a scenario or a lesson states it. */
interface FaultLike { node?: string; group?: string; kind: string; atUs: number; untilUs: number }
/**
 * The components of a design that a fault has taken down by `nowUs`, the end of the stretch on screen: one by itself,
 * or all of a zone's but its clients. A fault that starts right at `nowUs` has not shown yet.
 */
export function downAt(faults: readonly FaultLike[], doc: ModelDoc, nowUs: number): string[] {
  const out = new Set<string>();
  for (const f of faults) {
    if (f.kind !== "down" || nowUs <= f.atUs || nowUs > f.untilUs) continue;
    for (const n of Object.values(doc.nodes)) if (n.kind !== "source" && (f.node !== undefined ? n.id === f.node : n.group === f.group)) out.add(String(n.id));
  }
  return [...out];
}
