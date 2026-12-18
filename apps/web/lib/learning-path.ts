/*
 * The path (08): one way through everything, unit by unit. Each unit is one idea: its lesson, its level, and when there
 * is one, the real outage that uses it, with that outage's own lesson first. The challenges and the AI proposals close
 * it, as the design round of an interview: draw a design, then review one. Plain data, so the home page, the lesson,
 * the level and the tests read the same order.
 */
import type { Topic } from "@strukt/scenarios";

/** A real outage in a unit: the lesson that tells it, when there is one, and the exercise. */
export interface PathIncident { lesson?: string; exercise: string; needs: string[] }
export interface Unit { id: string; topic: Topic; lesson: string; level: string; incidents: PathIncident[] }

export const UNITS: Unit[] = [
  { id: "capacity", topic: "capacity", lesson: "why-apis-fall", level: "saturation", incidents: [] },
  { id: "caching", topic: "caching", lesson: "what-a-cache-does", level: "read-cache", incidents: [] },
  {
    id: "retries", topic: "retries", lesson: "why-outages-stay", level: "retry-storm",
    incidents: [{ lesson: "what-happened-at-square", exercise: "square-2017", needs: ["why-outages-stay"] }],
  },
  { id: "queues", topic: "queues", lesson: "what-a-queue-is-for", level: "async-queue", incidents: [] },
  { id: "admission", topic: "admission", lesson: "why-saying-no-helps", level: "load-shedding", incidents: [] },
  { id: "dependencies", topic: "dependencies", lesson: "why-slow-hurts", level: "slow-dependency", incidents: [] },
  {
    id: "scaling", topic: "scaling", lesson: "why-scaling-lags", level: "scale-out",
    incidents: [
      { lesson: "what-happened-at-slack", exercise: "slack-2021", needs: ["why-scaling-lags"] },
      // A sidecar that did not grow, and retries that multiplied the calls: units 7 and 3.
      { lesson: "what-happened-at-github", exercise: "github-2026", needs: ["why-scaling-lags", "why-outages-stay"] },
    ],
  },
  {
    id: "balancing", topic: "balancing", lesson: "what-a-balancer-decides", level: "uneven-backends",
    incidents: [{ lesson: "what-happened-at-heroku", exercise: "heroku-2013", needs: ["what-a-balancer-decides"] }],
  },
  { id: "backlog", topic: "queues", lesson: "why-a-queue-fills", level: "endless-backlog", incidents: [] },
  { id: "together", topic: "retries", lesson: "why-incidents-compound", level: "sale-day", incidents: [] },
  // Losing a zone: a different kind of failure from the load the units before it teach (10, idea 9).
  { id: "availability", topic: "availability", lesson: "what-two-zones-are-for", level: "zone-loss", incidents: [] },
  // A database past its best point: more queries at once serve less, and a peak can leave it stuck.
  { id: "connections", topic: "capacity", lesson: "why-more-connections-serve-less", level: "too-many-connections", incidents: [] },
  // A message that always fails: handed out again and again it takes the consumers; handed out once, failures are lost.
  { id: "poison", topic: "queues", lesson: "a-message-that-always-fails", level: "poison-message", incidents: [] },
  // A database that mostly reads: copies take the reads off it, and the writes stay on the main copy.
  { id: "replicas", topic: "scaling", lesson: "what-a-replica-is-for", level: "read-replicas", incidents: [] },
  // A part the answer can live without: an optional call, waited for briefly (engine 0.10.0).
  { id: "degradation", topic: "dependencies", lesson: "what-a-page-can-do-without", level: "degradation", incidents: [] },
  { id: "double-charge", topic: "retries", lesson: "why-a-retry-charges-twice", level: "double-charge", incidents: [] },
  {
    id: "region-loss", topic: "availability", lesson: "what-a-balancer-checks", level: "region-loss",
    // A primary moved across the country, and replicas short for the peak: zones and regions (units 11 and 17), copies (unit 14).
    incidents: [{ exercise: "github-2018", needs: ["what-two-zones-are-for", "what-a-replica-is-for", "what-a-balancer-checks"] }],
  },
];

/** The last stretch, after the units: the interview challenges, then the designs an AI assistant proposed. */
export const FINAL = ["url-shortener", "cold-cache", "ticket-sale", "failure-proof-checkout", "where-is-my-order"];

export type PathStep = { kind: "lesson"; id: string } | { kind: "exercise"; id: string };

/** Every step of the path, in order. */
export const PATH: PathStep[] = [
  ...UNITS.flatMap((u): PathStep[] => [
    { kind: "lesson", id: u.lesson },
    { kind: "exercise", id: u.level },
    ...u.incidents.flatMap((i): PathStep[] => [...(i.lesson ? [{ kind: "lesson" as const, id: i.lesson }] : []), { kind: "exercise", id: i.exercise }]),
  ]),
  ...FINAL.map((id): PathStep => ({ kind: "exercise", id })),
];

const at = (step: PathStep) => PATH.findIndex((s) => s.kind === step.kind && s.id === step.id);

/** The step after this one, or null at the end of the path or for something not on it (a sandbox template). */
export function stepAfter(step: PathStep): PathStep | null {
  const i = at(step);
  return i < 0 ? null : PATH[i + 1] ?? null;
}

/** The lesson that leads to an exercise: the unit's lesson for a level, the outage's own lesson for an incident. */
export function lessonBefore(exercise: string): string | null {
  const i = at({ kind: "exercise", id: exercise });
  if (i <= 0) return null;
  const prev = PATH[i - 1]!;
  return prev.kind === "lesson" ? prev.id : null;
}

/** What an incident uses: the lessons worth seeing first, the outage's own lesson last. Empty for anything else. */
export function lessonsFor(exercise: string): string[] {
  for (const u of UNITS) {
    const found = u.incidents.find((i) => i.exercise === exercise);
    if (found) return [...found.needs, ...(found.lesson ? [found.lesson] : [])];
  }
  return [];
}

/** Whether a step is done: a lesson seen in this browser, an exercise solved. */
export type Done = (step: PathStep) => boolean;

/** The first step not done yet, or null when the whole path is. */
export function firstOpen(done: Done): PathStep | null {
  return PATH.find((s) => !done(s)) ?? null;
}
