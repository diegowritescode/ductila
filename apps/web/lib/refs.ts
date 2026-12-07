/*
 * Where an exercise link was shared (07, section 5, experiment 3; ADR-027). A link like
 * /es/play/square-2017?ref=sysarmy names the place; the site counts four steps from it, with no identifier:
 * the exercise opened, an account made from it, a design run, the exercise solved. Shared by the pages, the
 * API and scripts/refs.mjs, so relative imports only.
 */
import { isRef } from "./waitlist.ts";

export { isRef };

/** The steps, in the order a visitor takes them. */
export const REF_STEPS = ["visit", "account", "run", "solved"] as const;
export type RefStep = (typeof REF_STEPS)[number];

export interface RefBody { step: RefStep; ref: string; scenario: string; locale: string }

/** Reads what a page sends. The exercise must exist: a count never names anything else. */
export function parseRefStep(body: unknown, scenarios: readonly string[], locales: readonly string[]): RefBody | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (!(REF_STEPS as readonly unknown[]).includes(b.step) || !isRef(b.ref)) return null;
  if (typeof b.scenario !== "string" || !scenarios.includes(b.scenario)) return null;
  if (typeof b.locale !== "string" || !locales.includes(b.locale)) return null;
  return { step: b.step as RefStep, ref: b.ref, scenario: b.scenario, locale: b.locale };
}

/** The place a link names, from the query of an address (`?ref=sysarmy`), or null. */
export function refFrom(search: string): string | null {
  const ref = new URLSearchParams(search).get("ref");
  return isRef(ref) ? ref : null;
}

/** The exercise and the place an address after signing in points to (`/es/play/square-2017?ref=sysarmy`), or null. */
export function refTarget(path: string): { scenario: string; ref: string } | null {
  const m = /^\/[a-z]{2}\/play\/([A-Za-z0-9-]+)\?ref=([a-z0-9][a-z0-9-]{0,31})(#|$)/.exec(path);
  return m ? { scenario: m[1]!, ref: m[2]! } : null;
}

/** Counts a step. Nothing is waited for and a failure is ignored: a count never gets in the player's way. */
export function sendRefStep(step: RefStep, ref: string, scenario: string, locale: string): void {
  void fetch("/api/refs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ step, ref, scenario, locale }), keepalive: true }).catch(() => {});
}

/** The steps already counted in this tab, as `ref/scenario/step`: kept for the tab, and here when it keeps nothing. */
const STEPS_KEY = "ductila.ref-steps";
const countedHere = new Set<string>();

/**
 * Counts a step once per tab (09): a visitor plays without an account, creates one and comes back to the exercise,
 * and the run and the pass after that are not counted again. Nor is a reload of the shared link a second visit.
 */
export function sendRefStepOnce(step: RefStep, ref: string, scenario: string, locale: string): void {
  const key = `${ref}/${scenario}/${step}`;
  let seen: string[] = [];
  try { const v = JSON.parse(sessionStorage.getItem(STEPS_KEY) ?? "[]"); if (Array.isArray(v)) seen = v.filter((x): x is string => typeof x === "string"); } catch { /* no storage for the tab */ }
  if (seen.includes(key) || countedHere.has(key)) return;
  countedHere.add(key);
  try { sessionStorage.setItem(STEPS_KEY, JSON.stringify([...seen, key])); } catch { /* counted once for this page, then */ }
  sendRefStep(step, ref, scenario, locale);
}

/**
 * A visit counts when the page was opened from outside the site: from the shared link, not by coming back to
 * it after signing in, which would count the same person twice.
 */
export function cameFromOutside(): boolean {
  return !document.referrer.startsWith(window.location.origin);
}

/** The signal fixed before measuring (F, experiment 3, measured with accounts instead of the waitlist). A proposal, not evidence. */
export const REF_CRITERIA = { accounts: 100 } as const;

export type RefCounts = Record<RefStep, number>;

/** Steps per place, from rows of (ref, step, n), with the places in order of visits. */
export function summarizeRefs(rows: readonly { ref: string; step: string; n: number }[]): { ref: string; counts: RefCounts }[] {
  const by = new Map<string, RefCounts>();
  for (const r of rows) {
    if (!(REF_STEPS as readonly string[]).includes(r.step)) continue;
    const c = by.get(r.ref) ?? by.set(r.ref, { visit: 0, account: 0, run: 0, solved: 0 }).get(r.ref)!;
    c[r.step as RefStep] += r.n;
  }
  return [...by].map(([ref, counts]) => ({ ref, counts })).sort((a, b) => b.counts.visit - a.counts.visit || a.ref.localeCompare(b.ref));
}
