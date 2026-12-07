/*
 * The E-12 study (ADR-025): a person sees lesson 1 in one version, answers three questions about it,
 * solves a level in the 2D editor and says which style they would rather learn with. This file holds
 * what the browser shows and what the server checks, so both read the same questions and answers.
 * It imports with relative paths and file extensions: scripts/study.mjs loads it under plain Node.
 */
import type { Locale } from "./i18n";
import { lessonById, VERSIONS, type Text, type Version } from "./lessons/index.ts";

export const STUDY_ID = "e12";
export const STUDY_LESSON = "why-apis-fall";
/** The level solved after the lesson: the one that practises what the lesson teaches, new to the person. */
export const STUDY_LEVEL = "saturation";
/** Answers are deleted this long after the session started (or sooner, when the analysis is done). */
export const STUDY_RETENTION_MONTHS = 12;

export const EXPERIENCE = ["none", "learning", "junior", "senior"] as const;
export type Experience = (typeof EXPERIENCE)[number];
/** E-12's first audience is whoever is starting: students and juniors. The rest already know. */
export type Stratum = "starting" | "experienced";
export const stratumOf = (e: Experience): Stratum => (e === "senior" ? "experienced" : "starting");

export const PREFERENCES = ["2d", "city", "same"] as const;
export type Preference = (typeof PREFERENCES)[number];
export const PARTS = ["lesson", "quiz", "transfer", "preference"] as const;
export type Part = (typeof PARTS)[number];

export interface QuizQuestion { id: string; question: Text; choices: { id: string; text: Text; correct?: true }[] }

/**
 * Three questions about what the lesson teaches, with other numbers than the lesson's, asked right after
 * it and before the level, so the level's own hints cannot teach the answers. No answer is shown.
 * Each has "I am not sure", which counts as wrong, so a guess is not forced.
 */
export const QUIZ: QuizQuestion[] = [
  {
    id: "capacity",
    question: {
      en: "A service handles 5 requests at a time, and each one takes 20 ms. At most, how many requests per second can it serve?",
      es: "Un servicio atiende 5 solicitudes a la vez y cada una tarda 20 ms. Como máximo, ¿cuántas solicitudes por segundo puede atender?",
    },
    choices: [
      { id: "100", text: { en: "100", es: "100" } },
      { id: "250", correct: true, text: { en: "250", es: "250" } },
      { id: "1000", text: { en: "1,000", es: "1.000" } },
      { id: "depends", text: { en: "It depends on how many arrive", es: "Depende de cuántas lleguen" } },
      { id: "unsure", text: { en: "I am not sure", es: "No estoy seguro" } },
    ],
  },
  {
    id: "queue",
    question: {
      en: "A service can serve 300 requests per second. For a whole minute, 400 per second arrive. What happens to its queue?",
      es: "Un servicio puede atender 300 solicitudes por segundo. Durante un minuto entero le llegan 400 por segundo. ¿Qué pasa con su cola?",
    },
    choices: [
      { id: "same", text: { en: "It stays the same: the service works faster", es: "Se queda igual: el servicio trabaja más rápido" } },
      { id: "fills", correct: true, text: { en: "It grows to its limit, and from then on requests are turned away", es: "Crece hasta su límite, y desde ahí se rechazan solicitudes" } },
      { id: "empties", text: { en: "It empties, because the service turns everything away", es: "Se vacía, porque el servicio rechaza todo" } },
      { id: "unsure", text: { en: "I am not sure", es: "No estoy seguro" } },
    ],
  },
  {
    id: "fix",
    question: {
      en: "A service is at 100 % use and its queue is full. Which change helps it keep up?",
      es: "Un servicio está al 100 % de uso y su cola está llena. ¿Qué cambio lo ayuda a dar abasto?",
    },
    choices: [
      { id: "bigger-queue", text: { en: "A longer queue", es: "Una cola más larga" } },
      { id: "instance", correct: true, text: { en: "One more instance", es: "Una instancia más" } },
      { id: "retries", text: { en: "Having the client retry when it is turned away", es: "Que el cliente reintente cuando lo rechazan" } },
      { id: "unsure", text: { en: "I am not sure", es: "No estoy seguro" } },
    ],
  },
];

/**
 * The criteria E-12 fixed before measuring (section 9), as numbers. Proposed by Claude and approved by
 * Diego on 2026-12-05, before the first session (E-12, section 11); they do not change after it. Only finished sessions that were shown the
 * version they were given count: a browser without WebGL sees the city version in 2D.
 */
export const CRITERIA = {
  /** Fewer finished sessions than this per version, and the study says nothing yet. */
  minPerVersion: 5,
  /** "Not worse at transfer": the city's share that solves the level, at most this far below 2D's. */
  transferMargin: 0.1,
  /** "Better comprehension for whoever is starting": the city's mean score (0 to 3), at least this much above 2D's. */
  comprehensionGain: 0.5,
  /** "Neither version helps": fewer than this share of everyone solves the level. */
  helpsAtLeast: 0.5,
};

/** The fewer of the two versions in the person's stratum; a tie is decided at random. */
export function chooseVersion(counts: Record<Version, number>, random: () => number = Math.random): Version {
  if (counts["2d"] !== counts.city) return counts["2d"] < counts.city ? "2d" : "city";
  return random() < 0.5 ? "2d" : "city";
}

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** What the person is given at the end, to ask for their answers to be deleted: six characters, none that look alike. */
export function participantCode(bytes: Uint8Array): string {
  return Array.from(bytes.slice(0, 6), (b) => CODE_LETTERS[b % CODE_LETTERS.length]).join("");
}
export const isToken = (x: unknown): x is string => typeof x === "string" && /^[A-Za-z0-9_-]{24}$/.test(x);
export const isCode = (x: unknown): x is string => typeof x === "string" && new RegExp(`^[${CODE_LETTERS}]{6}$`).test(x);

const int = (x: unknown, max: number): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= max;
const obj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const DAY_S = 86_400;

export interface LessonAnswer { step: string; choice: string; correct: boolean; ms: number }
export interface LessonPart { rendered: Version; answers: LessonAnswer[]; correct: number; total: number; seconds: number }
export interface QuizPart { answers: Record<string, string>; score: number; seconds: number }
export interface TransferPart { solved: boolean; runs: number; hints: number; seconds: number; stars: number | null }

/** The lesson's predictions as the browser reports them, with right and wrong worked out here, not taken from it. */
export function parseLesson(x: unknown): LessonPart | null {
  if (!obj(x) || !(VERSIONS as readonly unknown[]).includes(x.rendered) || !int(x.seconds, DAY_S) || !Array.isArray(x.answers)) return null;
  const predicts = lessonById(STUDY_LESSON)!.steps.filter((s) => s.kind === "predict");
  const answers: LessonAnswer[] = [];
  for (const a of x.answers) {
    if (!obj(a) || !int(a.ms, DAY_S * 1000)) return null;
    const step = predicts.find((s) => s.id === a.step);
    const choice = step?.kind === "predict" ? step.choices.find((c) => c.id === a.choice) : undefined;
    if (!step || !choice || answers.some((b) => b.step === step.id)) return null;
    answers.push({ step: step.id, choice: choice.id, correct: choice.correct === true, ms: a.ms });
  }
  return { rendered: x.rendered as Version, answers, correct: answers.filter((a) => a.correct).length, total: predicts.length, seconds: x.seconds };
}

/** The three answers, all of them, scored here. */
export function parseQuiz(x: unknown): QuizPart | null {
  if (!obj(x) || !obj(x.answers) || !int(x.seconds, DAY_S)) return null;
  const given = x.answers;
  if (Object.keys(given).length !== QUIZ.length) return null;
  let score = 0;
  const answers: Record<string, string> = {};
  for (const q of QUIZ) {
    const choice = q.choices.find((c) => c.id === given[q.id]);
    if (!choice) return null;
    answers[q.id] = choice.id;
    if (choice.correct) score++;
  }
  return { answers, score, seconds: x.seconds };
}

/** The level's numbers as the browser counts them. Whether it was solved is the server's own run, not part of this. */
export function parseTransfer(x: unknown): Omit<TransferPart, "solved"> | null {
  if (!obj(x) || !int(x.runs, 1000) || !int(x.hints, 10) || !int(x.seconds, DAY_S)) return null;
  if (x.stars !== null && !(Number.isInteger(x.stars) && (x.stars as number) >= 1 && (x.stars as number) <= 3)) return null;
  return { runs: x.runs, hints: x.hints, seconds: x.seconds, stars: x.stars as number | null };
}

export const isPreference = (x: unknown): x is Preference => (PREFERENCES as readonly unknown[]).includes(x);

/** A session as the report reads it. */
export interface SessionRow {
  code: string; version: Version; experience: Experience; locale: Locale;
  /** Whether the person had used Ductila before (08, section 5); null only in a row older than the question. */
  used_before: boolean | null;
  created_at: Date | string; finished_at: Date | string | null;
  lesson: LessonPart | null; quiz: QuizPart | null; transfer: TransferPart | null; preference: Preference | null;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2;
};

export interface Group {
  sessions: number; finished: number; solved: number | null; quiz: number | null; predictions: number | null;
  medianSeconds: number | null; medianRuns: number | null; stars: number | null; preference: Record<Preference, number>;
}
function group(rows: SessionRow[]): Group {
  const done = rows.filter((r) => r.finished_at && r.transfer && r.quiz && r.lesson);
  return {
    sessions: rows.length,
    finished: done.length,
    solved: mean(done.map((r) => (r.transfer!.solved ? 1 : 0))),
    quiz: mean(done.map((r) => r.quiz!.score)),
    predictions: mean(done.map((r) => r.lesson!.correct / Math.max(1, r.lesson!.total))),
    medianSeconds: median(done.map((r) => r.transfer!.seconds)),
    medianRuns: median(done.map((r) => r.transfer!.runs)),
    stars: mean(done.filter((r) => r.transfer!.solved && r.transfer!.stars !== null).map((r) => r.transfer!.stars!)),
    preference: { "2d": done.filter((r) => r.preference === "2d").length, city: done.filter((r) => r.preference === "city").length, same: done.filter((r) => r.preference === "same").length },
  };
}

export type Verdict = "insufficient" | "yes" | "no";
export interface Summary {
  /** Sessions shown another version than the one given (no WebGL): left out of everything below. */
  mismatched: number;
  /** Sessions of people who had used Ductila before (08, section 5): left out of everything below. */
  usedBefore: number;
  byVersion: Record<Version, Group>;
  byStratum: Record<Stratum, Record<Version, Group>>;
  criteria: { transferNotWorse: Verdict; comprehensionBetterWhenStarting: Verdict; neitherHelps: Verdict };
  /**
   * Finished sessions still missing before every criterion can say yes or no: per version, for the two
   * criteria on everyone, and per version among those starting, for comprehension.
   */
  missing: { everyone: Record<Version, number>; starting: Record<Version, number> };
}

/** The numbers E-12 decides on, and what its criteria say about them. */
export function summarize(all: SessionRow[]): Summary {
  const fresh = all.filter((r) => r.used_before !== true);
  const rows = fresh.filter((r) => !r.lesson || r.lesson.rendered === r.version);
  const of = (v: Version, s?: Stratum) => group(rows.filter((r) => r.version === v && (!s || stratumOf(r.experience) === s)));
  const byVersion = { "2d": of("2d"), city: of("city") };
  const byStratum = {
    starting: { "2d": of("2d", "starting"), city: of("city", "starting") },
    experienced: { "2d": of("2d", "experienced"), city: of("city", "experienced") },
  };
  const enough = (a: Group, b: Group) => a.finished >= CRITERIA.minPerVersion && b.finished >= CRITERIA.minPerVersion;
  const [d, c] = [byVersion["2d"], byVersion.city];
  const [ds, cs] = [byStratum.starting["2d"], byStratum.starting.city];
  const everyone = group(rows);
  const short = (g: Group) => Math.max(0, CRITERIA.minPerVersion - g.finished);
  return {
    mismatched: fresh.length - rows.length,
    usedBefore: all.length - fresh.length,
    byVersion,
    byStratum,
    criteria: {
      transferNotWorse: !enough(d, c) ? "insufficient" : c.solved! >= d.solved! - CRITERIA.transferMargin ? "yes" : "no",
      comprehensionBetterWhenStarting: !enough(ds, cs) ? "insufficient" : cs.quiz! - ds.quiz! >= CRITERIA.comprehensionGain ? "yes" : "no",
      neitherHelps: !enough(d, c) ? "insufficient" : everyone.solved! < CRITERIA.helpsAtLeast ? "yes" : "no",
    },
    missing: { everyone: { "2d": short(d), city: short(c) }, starting: { "2d": short(ds), city: short(cs) } },
  };
}
