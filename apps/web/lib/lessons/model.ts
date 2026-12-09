/*
 * Lessons (E-12): short steps over one scene that the real engine runs. A step explains, asks for a
 * prediction before the scene shows the answer, or plays a stretch of the run. Every number in the
 * text is a placeholder filled from the runs (`lessonFigures`), so the text cannot drift from the
 * engine; test/lessons.test.ts pins the figures.
 *
 * Lesson 1 has two versions with the same script and the same predictions (E-12): "2d" shows the
 * diagram throughout; "city" shows the scene as a maquette, then flattens it into the diagram, and
 * the last steps (the question that transfers and the summary) are on the diagram in both. The other
 * lessons have no city until the test decides which form they take (E-12, section 9). Outside the study,
 * any step on the diagram can show the levels' isometric view instead (`LessonPlayer`).
 */
import type { Fault, RunResult } from "@strukt/engine";
import type { Locale } from "../i18n";
import type { ModelDoc } from "../doc";

export type Text = Record<Locale, string>;

export const VERSIONS = ["2d", "city"] as const;
export type Version = (typeof VERSIONS)[number];
export const isVersion = (x: unknown): x is Version => (VERSIONS as readonly unknown[]).includes(x);

/** How the city counts: each walking figure, and each figure in a queue, stands for this many requests. */
export const CITY = { perFigure: 40, queuePerFigure: 2 };

/** What the scene shows during a step: one of the lesson's designs, and a stretch of its run in seconds. */
export interface Scene {
  design: number;
  /** Plays from `from` to `to`. Without `play`, the scene stands still at `to`. */
  from: number;
  to: number;
  play?: boolean;
  /** No numbers on the boxes: the diagram alone. */
  bare?: boolean;
  /** The components the step is about; the rest are dimmed. */
  focus?: string[];
  /** City version: the maquette flattens into the diagram during this step. */
  morph?: true;
  /** City version: this step is on the diagram. Every step after a `morph` must say so. */
  diagram?: true;
}

export interface Choice { id: string; text: Text; correct?: true; why: Text }

interface Common {
  id: string;
  /** A step of one version only. */
  only?: Version;
  /** What the city version says instead, where the maquette needs its own words. */
  city?: { title?: Text; body?: Text };
  /** What the step says over the levels' isometric maquette, where the diagram's words name the diagram. */
  iso?: { title?: Text; body?: Text };
}

export type Step = Common & (
  | { kind: "slide"; title: Text; body: Text; scene: Scene; /** An introduction to a piece, which a learner who knows it can skip. */ primer?: true }
  | { kind: "watch"; title: Text; body: Text; scene: Scene }
  | { kind: "predict"; title: Text; question: Text; choices: Choice[]; scene: Scene }
  | { kind: "end"; title: Text; points: Text[]; practice: string; scene: Scene });

export interface Lesson {
  id: string;
  order: number;
  title: Text;
  summary: Text;
  designs: ModelDoc[];
  /** What each design is, shown over the scene. */
  designLabels: Text[];
  /** The components' names in each language. */
  names: Record<string, Text>;
  layout: Record<string, { x: number; y: number }>;
  /** The run of every design: the same seed, length and injected faults, so the designs differ only in themselves. */
  run: { seed: number; endS: number; faults?: Fault[] };
  steps: Step[];
  /** It has its city version too (E-12). Without it, `?v=city` shows the 2D one. */
  city?: true;
}

/** A second, in microseconds: the engine's unit. */
export const S = 1_000_000;

/** Averages a node's per-tick value over [fromS, toS). */
export function avg(run: RunResult, node: string, fromS: number, toS: number, f: (s: RunResult["samples"][0][0]) => number): number {
  const i = run.nodes.findIndex((n) => n.id === node);
  const per = 1_000_000 / run.sampleUs;
  const rows = run.samples.slice(Math.round(fromS * per), Math.round(toS * per));
  return rows.reduce((sum, row) => sum + f(row[i]!), 0) / Math.max(1, rows.length);
}

/** Share of requests that arrived in [fromS, toS) and were served. */
export function servedShare(run: RunResult, fromS: number, toS: number): number {
  const per = 1_000_000 / run.windowUs;
  const ws = run.windows.slice(Math.round(fromS * per), Math.round(toS * per));
  return ws.reduce((s, w) => s + w.ok, 0) / Math.max(1, ws.reduce((s, w) => s + w.arrivals, 0));
}
