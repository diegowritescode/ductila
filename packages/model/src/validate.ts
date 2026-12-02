/*
 * Loading and validating a model. Issues are returned as stable codes plus data,
 * never as prose, so the interface can show them in any language (ADR-012).
 */
import * as z from "zod";
import { model, type Model } from "./schema.ts";
import { migrate } from "./migrate.ts";

export type IssueCode =
  | "schema"            // shape or type error; `path` and `detail` say where
  | "unsupportedVersion"
  | "idMismatch"        // a map key differs from the entity's own id
  | "edgeEndpointMissing"
  | "groupMissing"
  | "selfLoop"
  | "sourceHasInbound"
  | "syncCycle"         // synchronous calls form a loop: a guaranteed deadlock under load
  | "noSource"
  | "syncPolicyMissing"; // a sync edge needs a timeout

export interface Issue { code: IssueCode; path: string; detail?: string }

export type LoadResult = { ok: true; model: Model } | { ok: false; issues: Issue[] };

/** Parses unknown JSON, migrates old versions forward and checks every invariant. */
export function loadModel(input: unknown): LoadResult {
  const migrated = migrate(input);
  if (!migrated.ok) return { ok: false, issues: [{ code: "unsupportedVersion", path: "schemaVersion", detail: migrated.detail }] };
  const parsed = model.safeParse(migrated.doc);
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues.map((i: z.core.$ZodIssue) => ({ code: "schema" as const, path: i.path.join("."), detail: i.message })) };
  }
  const issues = validateModel(parsed.data);
  return issues.length ? { ok: false, issues } : { ok: true, model: parsed.data };
}

/** Invariants between entities. Assumes the shape is already valid. */
export function validateModel(m: Model): Issue[] {
  const issues: Issue[] = [];
  for (const [key, n] of Object.entries(m.nodes)) {
    if (n.id !== key) issues.push({ code: "idMismatch", path: `nodes.${key}` });
    if (n.group !== undefined && !(n.group in m.groups)) issues.push({ code: "groupMissing", path: `nodes.${key}.group`, detail: n.group });
  }
  for (const [key, g] of Object.entries(m.groups)) if (g.id !== key) issues.push({ code: "idMismatch", path: `groups.${key}` });

  const syncOut = new Map<string, string[]>();
  for (const [key, e] of Object.entries(m.edges)) {
    if (e.id !== key) issues.push({ code: "idMismatch", path: `edges.${key}` });
    const from = m.nodes[e.from], to = m.nodes[e.to];
    if (!from) issues.push({ code: "edgeEndpointMissing", path: `edges.${key}.from`, detail: e.from });
    if (!to) issues.push({ code: "edgeEndpointMissing", path: `edges.${key}.to`, detail: e.to });
    if (!from || !to) continue;
    if (e.from === e.to) issues.push({ code: "selfLoop", path: `edges.${key}` });
    if (to.kind === "source") issues.push({ code: "sourceHasInbound", path: `edges.${key}` });
    if (e.mode === "sync") {
      // A source uses its own policy; a queue delivers without waiting for a reply.
      if (!e.policy && from.kind !== "source" && from.kind !== "queue") issues.push({ code: "syncPolicyMissing", path: `edges.${key}.policy` });
      const list = syncOut.get(e.from) ?? [];
      list.push(e.to);
      syncOut.set(e.from, list);
    }
  }
  if (!Object.values(m.nodes).some((n) => n.kind === "source")) issues.push({ code: "noSource", path: "nodes" });

  // Cycle detection over synchronous edges (iterative depth-first search, deterministic order).
  const state = new Map<string, 0 | 1 | 2>();
  for (const start of Object.keys(m.nodes).sort()) {
    if (state.get(start)) continue;
    const stack: { id: string; next: number }[] = [{ id: start, next: 0 }];
    state.set(start, 1);
    while (stack.length) {
      const top = stack[stack.length - 1]!;
      const outs = syncOut.get(top.id) ?? [];
      if (top.next >= outs.length) { state.set(top.id, 2); stack.pop(); continue; }
      const to = outs[top.next++]!;
      const s = state.get(to) ?? 0;
      if (s === 1) { issues.push({ code: "syncCycle", path: `nodes.${to}` }); continue; }
      if (s === 0) { state.set(to, 1); stack.push({ id: to, next: 0 }); }
    }
  }
  return issues;
}
