/*
 * Forward-only migrations (ADR-006). Each step takes a document at version N and
 * returns version N + 1. Steps are never edited after release; new versions add steps.
 */
import { SCHEMA_VERSION } from "./schema.ts";

type Doc = Record<string, unknown>;
type Step = (doc: Doc) => Doc;

/** steps[n] migrates version n to n + 1. Version 1 is the first, so the list starts empty. */
const steps: Record<number, Step> = {};

export type MigrateResult = { ok: true; doc: unknown } | { ok: false; detail: string };

export function migrate(input: unknown): MigrateResult {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return { ok: true, doc: input }; // let the schema report it
  let doc = input as Doc;
  let v = doc["schemaVersion"];
  if (typeof v !== "number" || !Number.isInteger(v)) return { ok: true, doc };
  if (v > SCHEMA_VERSION) return { ok: false, detail: `document is version ${v}; this build reads up to ${SCHEMA_VERSION}` };
  while ((v as number) < SCHEMA_VERSION) {
    const step = steps[v as number];
    if (!step) return { ok: false, detail: `no migration from version ${v}` };
    doc = step(doc);
    v = doc["schemaVersion"];
  }
  return { ok: true, doc };
}
