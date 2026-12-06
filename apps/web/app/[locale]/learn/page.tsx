import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, messages, type Locale } from "@/lib/i18n";
import { LESSONS, type Lesson } from "@/lib/lessons";
import { allScenarios } from "@/lib/library";
import { pageMetadata } from "@/lib/site";

// Like the lessons, on trial while E-12 runs: reachable by its link, out of search engines, the sitemap and the site's links.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = messages[locale].learnIndex;
  return pageMetadata({ locale, path: "/learn", title: t.title, description: t.lede, index: false });
}

/** Every lesson in order, with the level or incident it ends in: the page the site links to once E-12 ends. */
export default async function LearnIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = messages[locale].learnIndex;
  const scenarios = allScenarios();
  const practised = (l: Lesson) => {
    const end = l.steps.at(-1)!;
    return scenarios.find((s) => end.kind === "end" && s.id === end.practice)!;
  };
  const card = (l: Lesson, loc: Locale) => {
    const s = practised(l);
    return (
      // The whole card opens the lesson: the title's link covers it, and the city version's link sits above.
      <li key={l.id}>
        <span className="eyebrow">{t.lesson(l.order)}</span>
        <h3><Link href={`/${loc}/learn/${l.id}`}>{l.title[loc]}</Link></h3>
        <p>{l.summary[loc]}</p>
        <p className="muted">{t.ends(s.kind, s.order, s.text[loc].title)}</p>
        <p className="lesson-open" aria-hidden="true">{t.open} →</p>
        {l.city && <p className="lesson-city"><Link href={`/${loc}/learn/${l.id}?v=city`}>{t.city}</Link></p>}
      </li>
    );
  };
  const of = (kind: string) => LESSONS.filter((l) => practised(l).kind === kind);
  return (
    <main className="home prose">
      <header>
        <h1>{t.title}</h1>
        <p className="lede">{t.lede}</p>
      </header>
      <section>
        <h2>{t.levels}</h2>
        <ul className="lesson-index">{of("level").map((l) => card(l, locale))}</ul>
      </section>
      <section>
        <h2>{t.incidents}</h2>
        <ul className="lesson-index">{of("incident").map((l) => card(l, locale))}</ul>
      </section>
    </main>
  );
}
