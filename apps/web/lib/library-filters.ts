/* The library's filters and their place in the address: ?kind=incident&topic=retries&difficulty=2&progress=solved. */
import type { Topic } from "@strukt/scenarios";
import type { Filter, TrackKind } from "./site-text";

export type ProgressFilter = "unsolved" | "started" | "solved";
export interface Filters { kind?: TrackKind; topic?: Topic; difficulty?: 1 | 2 | 3; progress?: ProgressFilter }

export const KINDS: readonly TrackKind[] = ["level", "incident", "challenge", "proposal", "sandbox"];
export const PROGRESS: readonly ProgressFilter[] = ["unsolved", "started", "solved"];
const ORDER: readonly Filter[] = ["kind", "topic", "difficulty", "progress"];

const one = <T extends string>(v: string | null, of: readonly T[]): T | undefined => (v !== null && (of as readonly string[]).includes(v) ? (v as T) : undefined);

/** The filters an address asks for. Anything unknown is left out, so an old or mistyped link still opens the library. */
export function parseFilters(q: URLSearchParams, topics: readonly Topic[]): Filters {
  const f: Filters = {};
  const kind = one(q.get("kind"), KINDS);
  if (kind) f.kind = kind;
  const topic = one(q.get("topic"), topics);
  if (topic) f.topic = topic;
  const d = Number(q.get("difficulty"));
  if (d === 1 || d === 2 || d === 3) f.difficulty = d;
  const progress = one(q.get("progress"), PROGRESS);
  if (progress) f.progress = progress;
  return f;
}

/** The query of the address for some filters, empty when none is on. */
export function filterQuery(f: Filters): string {
  const q = new URLSearchParams();
  for (const k of ORDER) if (f[k] !== undefined) q.set(k, String(f[k]));
  const s = q.toString();
  return s ? `?${s}` : "";
}
