/* Applies edits to a plain model document. Pure: the input is never modified. */
import type { Patch } from "./schema.ts";

type Json = Record<string, unknown>;

const FORBIDDEN = new Set(["__proto__", "prototype", "constructor"]);

export function applyPatches(doc: unknown, patches: Patch[]): unknown {
  const out = structuredClone(doc) as Json;
  for (const p of patches) {
    const parts = p.path.split(".");
    if (parts.some((k) => k === "" || FORBIDDEN.has(k))) throw new Error(`invalid patch path "${p.path}"`);
    let cur: Json = out;
    for (let i = 0; i < parts.length - 1; i++) {
      const key = parts[i]!;
      let next = cur[key];
      if (next === undefined && p.op === "set") {
        next = {};
        cur[key] = next;
      }
      if (typeof next !== "object" || next === null) throw new Error(`patch path "${p.path}" does not exist`);
      cur = next as Json;
    }
    const last = parts[parts.length - 1]!;
    if (p.op === "set") cur[last] = structuredClone(p.value);
    else delete cur[last];
  }
  return out;
}
