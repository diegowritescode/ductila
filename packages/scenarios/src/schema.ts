/*
 * Scenario format, schema version 1 (ADR-007). DRAFT: pending founder review.
 *
 * A scenario is data: a starting architecture, a run (seed, duration, faults), an
 * objective, limits on what the player may change, and the text in every language.
 * It also carries a reference solution, so a test can prove the scenario is fair:
 * the starting architecture must miss the objective and the solution must meet it.
 */
import * as z from "zod";

export const SCENARIO_SCHEMA_VERSION = 1;

const id = z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/);
const us = z.number().int().nonnegative();

/**
 * The case: the story the exercise opens with, before the run and the diagrams (07, section 3). An incident
 * tells only what its public postmortem says, cites it, and says what the model changes; a level tells an
 * invented company's situation; a proposal tells one whose design an AI assistant drew, with what it said (10, idea 13). Bodies are plain text; a blank line starts a new paragraph.
 */
const storyCase = z.object({
  /** Who, where and when, in one or two sentences. */
  lead: z.string().min(1).max(400),
  /** The story in parts, each under its heading: the company and the day, what is at stake, what the team saw. */
  sections: z.array(z.object({ title: z.string().min(1).max(80), body: z.string().min(1).max(1200) })).min(1).max(6),
  /** Moments in order: a clock time as the source gives it, or a second of the run, and what happened then. */
  timeline: z.array(z.object({ at: z.string().min(1).max(40), text: z.string().min(1).max(300) })).max(16).default([]),
  /** How to read the clock times of the timeline, when it has any: the time zone, as the source gives it. */
  clock: z.string().min(1).max(120).optional(),
  /** The player's part in the story. */
  role: z.string().min(1).max(400),
  /** What the model changes from the real story, and why. */
  simplified: z.array(z.string().min(1).max(300)).max(6).default([]),
});

/** Everything the interface shows for a scenario, in one language. */
const text = z.object({
  title: z.string().min(1).max(80),
  /** The situation, in two or three sentences. */
  brief: z.string().min(1).max(600),
  /** What the player has to achieve. */
  goal: z.string().min(1).max(300),
  hints: z.array(z.string().min(1).max(300)).max(5).default([]),
  /** Shown after solving: the idea to take away. A sandbox template has nothing to solve, so it has none. */
  lesson: z.string().max(600).default(""),
  /** Names of the starting components in this language, by node id. Absent: the name in the model. */
  names: z.record(id, z.string().min(1).max(60)).default({}),
  case: storyCase.optional(),
});

/**
 * A fault hits one component (`node`) or every component of a group (`group`), as when a zone is lost.
 * A partition is only for groups: nothing gets in or out of the group while it lasts.
 */
export const fault = z.object({ node: id.optional(), group: id.optional(), kind: z.enum(["down", "slow", "partition"]), atUs: us, untilUs: us, factor: z.number().positive().optional() })
  .refine((f) => (f.node === undefined) !== (f.group === undefined), { message: "a fault names a node or a group, not both" })
  .refine((f) => f.kind !== "partition" || f.group !== undefined, { message: "a partition needs a group" });

const objective = z.object({
  minSuccessRatio: z.number().min(0).max(1).optional(),
  fromUs: us.optional(),
  toUs: us.optional(),
  /** More success-ratio checks, each over its own window. */
  windows: z.array(z.object({ minSuccessRatio: z.number().min(0).max(1), fromUs: us.optional(), toUs: us.optional() })).max(4).optional(),
  maxP99Us: us.optional(),
  maxRejectedAt: z.record(id, z.number().int().nonnegative()).optional(),
  /** Upper limit of messages a queue threw away and kept nowhere, per queue id (engine 0.9.2 on). */
  maxLostAt: z.record(id, z.number().int().nonnegative()).optional(),
  /** Upper limit of the share of requests answered without an optional call (engine 0.10.0 on). */
  maxDegradedRatio: z.number().min(0).max(1).optional(),
  /** Upper limit of side effects done twice for the same request, on all components (engine 0.10.0 on). */
  maxDuplicates: z.number().int().nonnegative().optional(),
  /** Upper limit of messages every queue of the design threw away together, a queue the player adds included. */
  maxDropped: z.number().int().nonnegative().optional(),
  /** Upper limit of messages still waiting in every queue of the design together when the run ends. */
  maxBacklog: z.number().int().nonnegative().optional(),
});

/** One edit of the model document. Paths use dots: "nodes.db.concurrency". */
export const patch = z.discriminatedUnion("op", [
  z.object({ op: z.literal("set"), path: z.string().min(1), value: z.unknown() }),
  z.object({ op: z.literal("remove"), path: z.string().min(1) }),
]);

const constraints = z.object({
  /** Nodes the player may not change or delete. */
  locked: z.array(id).default([]),
  /** Kinds of node the player may add. Absent: any. */
  allowedKinds: z.array(z.string()).optional(),
  maxNodes: z.number().int().positive().optional(),
  /** Upper limit of instances x concurrency per node id: stops "just add servers". For a queue, of the messages it holds. */
  maxCapacity: z.record(id, z.number().int().positive()).default({}),
  /**
   * The shortest time, in microseconds, an autoscaled service may take to bring a new server: how long the
   * platform takes, which the player does not choose. Absent: any.
   */
  minProvisionUs: z.number().int().positive().optional(),
  /**
   * The design keeps the starting design's zones, and every component that does work lives in one of them, so a
   * zone the run takes down cannot be dodged by leaving a component out of every zone or putting it in a new one.
   * A load balancer, a CDN and an outside service live in no zone: they stand for a provider's service that spans
   * zones. Absent: zones are free.
   */
  inZones: z.boolean().optional(),
  /**
   * Calls of the starting design, by edge id, that the player may make optional (engine 0.10.0 on): a level about
   * degrading lists the call the caller can answer without. Anywhere else an optional call is refused: going on
   * without the work is not doing it. Absent: none.
   */
  optionalCalls: z.array(id).optional(),
  /**
   * Calls of the starting design, by edge id, whose caller may stop waiting for them: hand them off, directly or
   * through a queue. A level about queues lists the work nobody waits for (an email). Anywhere else the caller of a
   * call it waited for at the start must still wait for it: an answer given before the work is done serves no one.
   * Absent: none.
   */
  asyncCalls: z.array(id).optional(),
});

/** The topics of the library's filter. Stable codes: the labels live in the site's text. */
export const TOPICS = ["capacity", "caching", "retries", "queues", "admission", "dependencies", "balancing", "scaling", "availability"] as const;
export type Topic = (typeof TOPICS)[number];

export const scenario = z.object({
  schemaVersion: z.literal(SCENARIO_SCHEMA_VERSION),
  id,
  /** Bumped whenever the scenario changes in a way that affects results. Stored with every score. */
  version: z.number().int().positive(),
  kind: z.enum(["level", "incident", "challenge", "proposal", "sandbox"]),
  /** Position within its track. */
  order: z.number().int().nonnegative(),
  /** The one idea this scenario teaches, as a stable code. */
  concept: id,
  /** What the scenario is about, for the library's filter: the main topic first. */
  topics: z.array(z.enum(TOPICS)).min(1).max(3),
  /** How much the player must already know, 1 to 3, for the library. A sandbox template has none. */
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  text: z.object({ en: text, es: text }),
  /**
   * For a scenario based on a real incident: the public account it draws on. The scenario is a
   * simplified model of the mechanism described there; its numbers are illustrative, not the company's.
   */
  source: z.object({ title: z.string().min(1).max(200), publisher: z.string().min(1).max(80), url: z.url().startsWith("https://"), date: z.iso.date() }).optional(),
  /** Starting architecture, in the model format. Validated separately with loadModel. */
  model: z.unknown(),
  run: z.object({ seed: z.number().int(), endUs: us.min(1), faults: z.array(fault).default([]) }),
  objective,
  /** To pass, the design must also hold in at least `minPasses` of `variations` runs. */
  robustness: z.object({ variations: z.number().int().min(2).max(50), minPasses: z.number().int().min(1) }).optional(),
  constraints: constraints.default({ locked: [], maxCapacity: {} }),
  /** Reference solution as edits of the starting model. Shown to the player only once the exercise is solved (ADR-007 amendment). A sandbox template has none. */
  solution: z.array(patch).default([]),
}).superRefine((s, ctx) => {
  // A sandbox template is a working design to start from. Everything else is a problem with an answer.
  if (new Set(s.topics).size !== s.topics.length) ctx.addIssue({ code: "custom", path: ["topics"], message: "a topic is listed twice" });
  if (s.kind === "sandbox") {
    if (s.difficulty !== undefined) ctx.addIssue({ code: "custom", path: ["difficulty"], message: "a sandbox template has nothing to solve, so no difficulty" });
    return;
  }
  if (s.difficulty === undefined) ctx.addIssue({ code: "custom", path: ["difficulty"], message: "a scenario needs a difficulty" });
  if (s.solution.length === 0) ctx.addIssue({ code: "custom", path: ["solution"], message: "a scenario needs a reference solution" });
  for (const locale of ["en", "es"] as const) if (s.text[locale].lesson === "") ctx.addIssue({ code: "custom", path: ["text", locale, "lesson"], message: "a scenario needs a lesson" });
});

export type Scenario = z.infer<typeof scenario>;
export type Patch = z.infer<typeof patch>;
export type ScenarioFault = z.infer<typeof fault>;
export type StoryCase = z.infer<typeof storyCase>;
export type ScenarioText = z.infer<typeof text>;
export type Locale = keyof Scenario["text"];
