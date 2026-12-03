/*
 * The analytics events (ADR-016). This file is the whole schema: an event that is not here is never
 * stored, and every event says what it is for. Events are sent only with the visitor's consent.
 *
 * What an event carries: its name, the scenario it happened in, and a random id kept in the visitor's
 * browser. Never a design, an email, an account, an IP address or a browser description.
 */
export const TELEMETRY_VERSION = 1;

/** Events older than this are deleted. */
export const RETENTION_DAYS = 365;

type Props = Record<string, string | boolean>;
interface EventDef { purpose: string; check: (p: Record<string, unknown>) => Props | null }

const SCENARIO_ID = /^[A-Za-z0-9_-]{1,64}$/;
const scenario = (p: Record<string, unknown>): string | null => (typeof p.scenarioId === "string" && SCENARIO_ID.test(p.scenarioId) ? p.scenarioId : null);
const VERDICTS = ["aBetter", "bBetter", "noClearDifference"];

export const EVENTS = {
  comparisonRun: {
    purpose: "The north metric: comparisons run per week. It tells whether people use the product for what it is for.",
    check: (p) => { const s = scenario(p); return s && typeof p.verdict === "string" && VERDICTS.includes(p.verdict) ? { scenarioId: s, verdict: p.verdict } : null; },
  },
  scenarioCompleted: {
    purpose: "Which scenarios people solve and where they stop, to fix the ones that are too hard or unclear.",
    check: (p) => { const s = scenario(p); return s ? { scenarioId: s } : null; },
  },
  replayShared: {
    purpose: "How often a run is shared, and whether as a stored short link: sharing is how the product is found.",
    check: (p) => { const s = scenario(p); return s && typeof p.stored === "boolean" ? { scenarioId: s, stored: p.stored } : null; },
  },
} satisfies Record<string, EventDef>;

export type EventName = keyof typeof EVENTS;
export interface EventProps { comparisonRun: { scenarioId: string; verdict: string }; scenarioCompleted: { scenarioId: string }; replayShared: { scenarioId: string; stored: boolean } }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const isAnonId = (x: unknown): x is string => typeof x === "string" && UUID.test(x);

export interface StoredEvent { name: EventName; anonId: string; locale: "en" | "es"; props: Props }

/** Reads an event as the browser sends it. Null for anything the schema does not describe; unknown fields are dropped. */
export function parseEvent(input: unknown): StoredEvent | null {
  if (typeof input !== "object" || input === null) return null;
  const e = input as Record<string, unknown>;
  if (e.version !== TELEMETRY_VERSION || typeof e.name !== "string" || !Object.hasOwn(EVENTS, e.name)) return null;
  if (!isAnonId(e.anonId) || (e.locale !== "en" && e.locale !== "es")) return null;
  if (typeof e.props !== "object" || e.props === null) return null;
  const name = e.name as EventName;
  const props = EVENTS[name].check(e.props as Record<string, unknown>);
  return props ? { name, anonId: e.anonId, locale: e.locale, props } : null;
}
