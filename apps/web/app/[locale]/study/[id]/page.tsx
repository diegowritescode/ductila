import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Study from "@/components/Study";
import { isLocale, messages } from "@/lib/i18n";
import { lessonById } from "@/lib/lessons";
import { allScenarios } from "@/lib/library";
import { env, studyEnabled } from "@/lib/server/env";
import { pageMetadata } from "@/lib/site";
import { STUDY_ID, STUDY_LESSON, STUDY_LEVEL } from "@/lib/study";

export const dynamic = "force-dynamic";

// Reachable only by the link Diego sends: out of search engines, the sitemap and the site's links.
export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale) || id !== STUDY_ID) return {};
  const t = messages[locale].study;
  return pageMetadata({ locale, path: `/study/${id}`, title: t.title, description: t.lede, index: false });
}

/** The E-12 study (ADR-025): lesson 1 in the version it assigns, three questions, a level, a preference. No account. */
export default async function StudyPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale) || id !== STUDY_ID) notFound();
  if (!studyEnabled) return <main className="home prose"><h1>{messages[locale].study.title}</h1><p>{messages[locale].study.unavailable}</p></main>;
  const lesson = lessonById(STUDY_LESSON)!;
  const level = allScenarios().find((s) => s.id === STUDY_LEVEL)!;
  return <Study locale={locale} lesson={lesson} level={level} contact={env.privacyContact} />;
}
