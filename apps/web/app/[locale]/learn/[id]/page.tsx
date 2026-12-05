import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LessonPlayer from "@/components/LessonPlayer";
import { isLocale } from "@/lib/i18n";
import { isVersion, lessonById } from "@/lib/lessons";
import { allScenarios } from "@/lib/library";
import { pageMetadata } from "@/lib/site";

// Lessons are on trial (E-12): reachable by their link, kept out of search engines and the sitemap.
export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const lesson = lessonById(id);
  if (!isLocale(locale) || !lesson) return {};
  return pageMetadata({ locale, path: `/learn/${id}`, title: lesson.title[locale], description: lesson.summary[locale], index: false });
}

/**
 * A lesson, open to anyone: it saves nothing, so it needs no account. `?v=city` opens the version in the
 * city (E-12); without it, the version in 2D. Which version a person sees in the test is decided later.
 */
export default async function LessonPage({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ v?: string | string[] }> }) {
  const { locale, id } = await params;
  const { v } = await searchParams;
  const lesson = lessonById(id);
  if (!isLocale(locale) || !lesson) notFound();
  const end = lesson.steps.find((s) => s.kind === "end");
  const level = allScenarios().find((s) => end?.kind === "end" && s.id === end.practice);
  if (!level) notFound();
  return <LessonPlayer lesson={lesson} locale={locale} practiceLevel={level.order} practiceKind={level.kind} version={isVersion(v) ? v : "2d"} />;
}
