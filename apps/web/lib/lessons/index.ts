/*
 * The lessons, in order, and what the player needs from them. Each lesson is one file: its designs,
 * its script and the numbers its text quotes (ADR-023). What they share is in model.ts.
 */
import type { NodeSample, RunResult } from "@strukt/engine";
import type { Locale } from "../i18n";
import type { Lesson, Step, Text, Version } from "./model.ts";
import { lesson as whyApisFall, apiFigures } from "./01-why-apis-fall.ts";
import { lesson as whatACacheDoes, cacheFigures } from "./02-what-a-cache-does.ts";
import { lesson as whyOutagesStay, retryFigures } from "./03-why-outages-stay.ts";
import { lesson as whatAQueueIsFor, queueFigures } from "./04-what-a-queue-is-for.ts";
import { lesson as whySayingNoHelps, shedFigures } from "./05-why-saying-no-helps.ts";
import { lesson as whySlowHurts, slowFigures } from "./06-why-slow-hurts.ts";
import { lesson as whyScalingLags, scaleFigures } from "./07-why-scaling-lags.ts";
import { lesson as whatABalancerDecides, balanceFigures } from "./08-what-a-balancer-decides.ts";
import { lesson as whyAQueueFills, backlogFigures } from "./09-why-a-queue-fills.ts";
import { lesson as whyIncidentsCompound, incidentFigures } from "./10-why-incidents-compound.ts";
import { lesson as whatHappenedAtSquare, squareFigures } from "./11-what-happened-at-square.ts";
import { lesson as whatHappenedAtHeroku, herokuFigures } from "./12-what-happened-at-heroku.ts";
import { lesson as whatHappenedAtSlack, slackFigures } from "./13-what-happened-at-slack.ts";
import { lesson as whatHappenedAtGithub, githubFigures } from "./14-what-happened-at-github.ts";
import { lesson as whatTwoZonesAreFor, zoneFigures } from "./15-what-two-zones-are-for.ts";
import { lesson as whyMoreConnectionsServeLess, poolFigures } from "./16-why-more-connections-serve-less.ts";
import { lesson as aMessageThatAlwaysFails, deadLetterFigures } from "./17-a-message-that-always-fails.ts";
import { lesson as whatAReplicaIsFor, replicaFigures } from "./18-what-a-replica-is-for.ts";
import { lesson as whatAPageCanDoWithout, degradationFigures } from "./19-what-a-page-can-do-without.ts";
import { lesson as whyARetryChargesTwice, retryKeyFigures } from "./20-why-a-retry-charges-twice.ts";
import { lesson as whatABalancerChecks, healthCheckFigures } from "./21-what-a-balancer-checks.ts";

export * from "./model.ts";
export { apiFigures, cacheFigures, retryFigures, queueFigures, shedFigures, slowFigures, scaleFigures, balanceFigures, backlogFigures, incidentFigures, squareFigures, herokuFigures, slackFigures, githubFigures, zoneFigures, poolFigures, deadLetterFigures, replicaFigures, degradationFigures, retryKeyFigures, healthCheckFigures };

export const LESSONS: Lesson[] = [whyApisFall, whatACacheDoes, whyOutagesStay, whatAQueueIsFor, whySayingNoHelps, whySlowHurts, whyScalingLags, whatABalancerDecides, whyAQueueFills, whyIncidentsCompound, whatHappenedAtSquare, whatHappenedAtHeroku, whatHappenedAtSlack, whatHappenedAtGithub, whatTwoZonesAreFor, whyMoreConnectionsServeLess, aMessageThatAlwaysFails, whatAReplicaIsFor, whatAPageCanDoWithout, whyARetryChargesTwice, whatABalancerChecks];

/** Each lesson's figures, by its id. */
const FIGURES: Record<string, (lesson: Lesson, runs: RunResult[]) => Record<string, number>> = {
  [whyApisFall.id]: apiFigures,
  [whatACacheDoes.id]: cacheFigures,
  [whyOutagesStay.id]: retryFigures,
  [whatAQueueIsFor.id]: queueFigures,
  [whySayingNoHelps.id]: shedFigures,
  [whySlowHurts.id]: slowFigures,
  [whyScalingLags.id]: scaleFigures,
  [whatABalancerDecides.id]: balanceFigures,
  [whyAQueueFills.id]: backlogFigures,
  [whyIncidentsCompound.id]: incidentFigures,
  [whatHappenedAtSquare.id]: squareFigures,
  [whatHappenedAtHeroku.id]: herokuFigures,
  [whatHappenedAtSlack.id]: slackFigures,
  [whatHappenedAtGithub.id]: githubFigures,
  [whatTwoZonesAreFor.id]: zoneFigures,
  [whyMoreConnectionsServeLess.id]: poolFigures,
  [aMessageThatAlwaysFails.id]: deadLetterFigures,
  [whatAReplicaIsFor.id]: replicaFigures,
  [whatAPageCanDoWithout.id]: degradationFigures,
  [whyARetryChargesTwice.id]: retryKeyFigures,
  [whatABalancerChecks.id]: healthCheckFigures,
};

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id) ?? null;

/** The version a lesson can show: the city only where it has one. */
export const versionFor = (lesson: Lesson, asked: Version): Version => (asked === "city" && lesson.city ? "city" : "2d");

/** The steps a version shows, in order. */
export const stepsFor = (lesson: Lesson, version: Version) => lesson.steps.filter((s) => !s.only || s.only === version);

/** A step's title and body as a version says them, and over the levels' isometric maquette when `iso`. */
export function wordsFor(step: Step, version: Version, iso = false): { title: Text; body?: Text } {
  const body = step.kind === "slide" || step.kind === "watch" ? step.body : undefined;
  const own = iso ? step.iso : version === "city" ? step.city : undefined;
  if (!own) return { title: step.title, body };
  return { title: own.title ?? step.title, body: own.body ?? body };
}

/**
 * What each component did over the last second up to `tick`: a tenth of a second is noisy, and the
 * text quotes averages. The scenes show this, in the diagram and in the city alike.
 */
export function lastSecond(run: RunResult, tick: number): Record<string, NodeSample> | null {
  const now = run.samples[tick];
  if (!now) return null;
  const per = 1_000_000 / run.sampleUs;
  const rows = run.samples.slice(Math.max(0, tick - per + 1), tick + 1);
  const out: Record<string, NodeSample> = {};
  run.nodes.forEach((n, i) => {
    const mean = (f: (s: NodeSample) => number) => rows.reduce((sum, row) => sum + f(row[i]!), 0) / rows.length;
    out[n.id] = { busy: mean((s) => s.busy), queued: mean((s) => s.queued), servers: now[i]!.servers, received: mean((s) => s.received), rejected: mean((s) => s.rejected), timeouts: mean((s) => s.timeouts ?? 0), retries: mean((s) => s.retries ?? 0), redelivered: mean((s) => s.redelivered ?? 0) };
  });
  return out;
}

/**
 * The numbers a lesson's text quotes, computed from the runs of its designs, in order. Kept out of
 * `Lesson` itself: a lesson goes from the server page to the player as plain data.
 */
export function lessonFigures(lesson: Lesson, runs: RunResult[]): Record<string, number> {
  const figures = FIGURES[lesson.id];
  if (!figures) throw new Error(`lesson ${lesson.id} has no figures`);
  return figures(lesson, runs);
}

/**
 * Fills {name} placeholders with the figures, written the way the locale writes numbers. A number and
 * its "%" are kept on one line ("0 %" broke between the two).
 */
export function fill(text: string, figures: Record<string, number>, locale: Locale): string {
  const nf = new Intl.NumberFormat(locale === "es" ? "es-CO" : "en-US", { maximumFractionDigits: 1 });
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in figures ? nf.format(figures[k]!) : m)).replace(/(\d) %/g, "$1\u00a0%");
}
