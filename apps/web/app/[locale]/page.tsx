import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import LearningPath, { type PathExercise, type PathLesson } from "@/components/LearningPath";
import Landing from "@/components/landing/Landing";
import { isLocale } from "@/lib/i18n";
import { landingFigures } from "@/lib/landing-figures";
import { accentSerif, mono } from "@/lib/landing-fonts";
import { allScenarios } from "@/lib/library";
import { LESSONS } from "@/lib/lessons";
import { pages } from "@/lib/pages";
import { backendEnabled } from "@/lib/server/env";
import { pageMetadata, SITE_NAME, siteUrl } from "@/lib/site";
import type { TrackKind } from "@/lib/site-text";

/** The library's filters, as an old link to the home page could carry them: such a link opens the exercises. */
const FILTERS = ["kind", "topic", "difficulty", "progress"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const text = pages[locale].home;
  // The home page states its whole title: the site name is already in it.
  return { ...pageMetadata({ locale, path: "", title: text.metaTitle, description: text.metaDescription }), title: { absolute: text.metaTitle } };
}

export default async function Home({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const text = pages[locale].home;
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === "string" && FILTERS.includes(k)) query.set(k, v);
  if (query.size > 0) redirect(`/${locale}/exercises?${query}`);
  const exercises: Record<string, PathExercise> = Object.fromEntries(allScenarios().filter((s) => s.kind !== "sandbox").map((s) => [s.id, { kind: s.kind as TrackKind, order: s.order, title: s.text[locale].title, brief: s.text[locale].brief }]));
  const lessons: Record<string, PathLesson> = Object.fromEntries(LESSONS.map((l) => [l.id, { order: l.order, title: l.title[locale], summary: l.summary[locale] }]));
  // With accounts on, a visitor sees what the product is, and someone signed in sees their path (08).
  // Without accounts (a local installation) everything is open.
  const signedIn = !backendEnabled || (await (await import("@/lib/server/session")).sessionEmail()) !== null;
  return (
    <>
      {signedIn ? <LearningPath locale={locale} exercises={exercises} lessons={lessons} /> : <Landing locale={locale} figures={landingFigures(locale)} fontClass={`${accentSerif.variable} ${mono.variable}`} />}
      {/* What the site is, for search engines and link previews. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebApplication", name: SITE_NAME, url: `${siteUrl()}/${locale}`, inLanguage: locale, applicationCategory: "EducationalApplication", operatingSystem: "Any", description: text.metaDescription, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }).replace(/</g, "\\u003c") }} />
    </>
  );
}
