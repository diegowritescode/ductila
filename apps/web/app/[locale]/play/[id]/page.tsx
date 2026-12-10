import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Locked from "@/components/Locked";
import Play, { type NextLevel } from "@/components/Play";
import { isLocale, messages, type Locale } from "@/lib/i18n";
import { lessonBefore, lessonsFor, stepAfter, type PathStep } from "@/lib/learning-path";
import { lessonById } from "@/lib/lessons";
import { allScenarios } from "@/lib/library";
import { isRef } from "@/lib/refs";
import { isOpen } from "@/lib/open";
import { isVisitor } from "@/lib/server/locked";
import { pageMetadata } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale)) return {};
  const scenario = allScenarios().find((s) => s.id === id);
  if (!scenario) return {};
  const t = messages[locale];
  const text = scenario.text[locale];
  const kind = t.trackLabel(scenario.kind);
  return pageMetadata({ locale, path: `/play/${id}`, title: `${text.title} (${kind} ${scenario.order})`, description: `${text.brief} ${text.goal}`.slice(0, 300), ownImage: true });
}

export default async function PlayPage({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ ref?: string | string[] }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const scenario = allScenarios().find((s) => s.id === id);
  if (!scenario) notFound();
  // Where the link was shared, when it says so (ADR-027).
  const { ref } = await searchParams;
  const from = isRef(ref) ? ref : null;
  // A few exercises are played without an account, the rest with one (09 and its amendment of 2026-12-10). Signed out,
  // an open exercise keeps its progress in the browser until an account is made; one that is not shows the way in.
  const visitor = await isVisitor();
  if (visitor && !isOpen("exercise", scenario.id)) {
    const path = `/${locale}/play/${scenario.id}${from ? `?ref=${from}` : ""}`;
    return <Locked locale={locale} kind="exercise" eyebrow={`${messages[locale].trackLabel(scenario.kind)} ${scenario.order}`} title={scenario.text[locale].title} brief={scenario.text[locale].brief} path={path} from={from} scenario={scenario.id} />;
  }
  // The next step of the path (08): a real outage, or the next unit's lesson, or a level. A sandbox template is not on it.
  const step = stepAfter({ kind: "exercise", id: scenario.id });
  const next = step ? linkTo(step, locale, visitor) : null;
  return <Play scenario={scenario} locale={locale} next={next} before={before(scenario.id, locale, visitor)} from={from} />;
}

/** Where a step of the path is, with what to call it; for a visitor, whether it opens with an account (H104). */
function linkTo(step: PathStep, locale: Locale, visitor: boolean): NextLevel | null {
  const t = messages[locale];
  const locked = visitor && !isOpen(step.kind, step.id);
  if (step.kind === "lesson") {
    const lesson = lessonById(step.id);
    return lesson ? { href: `/${locale}/learn/${lesson.id}`, label: t.lessonPlayer.eyebrow(lesson.order), title: lesson.title[locale], locked } : null;
  }
  const s = allScenarios().find((x) => x.id === step.id);
  return s ? { href: `/${locale}/play/${s.id}`, label: `${t.trackLabel(s.kind)} ${s.order}`, title: s.text[locale].title, locked } : null;
}

/** The lessons that lead to an exercise: an incident's, all it uses; a level's, its unit's lesson. */
function before(id: string, locale: Locale, visitor: boolean): NextLevel[] {
  const ids = lessonsFor(id);
  const list = ids.length ? ids : [lessonBefore(id)].filter((x): x is string => x !== null);
  return list.map((l) => linkTo({ kind: "lesson", id: l }, locale, visitor)).filter((x): x is NextLevel => x !== null);
}
