import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LockIcon from "@/components/LockIcon";
import { isLocale, messages, type Locale } from "@/lib/i18n";
import LessonsSide from "@/components/LessonsSide";
import { LESSONS, type Lesson } from "@/lib/lessons";
import { allScenarios } from "@/lib/library";
import { isOpen } from "@/lib/open";
import { isVisitor } from "@/lib/server/locked";
import { site } from "@/lib/site-text";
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
  const lt = site[locale].locked;
  const scenarios = allScenarios();
  // A visitor without an account sees which lessons open for anyone and which need one (09, section 8; H104): the open
  // ones stand out, the others are dimmed with a padlock.
  const visitor = await isVisitor();
  const practised = (l: Lesson) => {
    const end = l.steps.at(-1)!;
    return scenarios.find((s) => end.kind === "end" && s.id === end.practice)!;
  };
  const card = (l: Lesson, loc: Locale) => {
    const s = practised(l);
    const access = !visitor ? null : isOpen("lesson", l.id) ? "open" : "locked";
    return (
      // The whole card opens the lesson: the title's link covers it, and the city version's link sits above.
      <li key={l.id} className={access ? `is-${access}` : undefined}>
        <span className="eyebrow">{t.lesson(l.order)}</span>
        {access === "open" && <span className="access open">{lt.tryIt.lesson}</span>}
        {access === "locked" && <span className="lock-corner"><LockIcon size={13} />{lt.tag}</span>}
        <h3><Link href={`/${loc}/learn/${l.id}`}>{l.title[loc]}</Link></h3>
        <p>{l.summary[loc]}</p>
        <p className="muted">{t.ends(s.kind, s.order, s.text[loc].title)}</p>
        {access === "locked"
          ? <p className="lesson-open" aria-hidden="true"><LockIcon size={13} /> {lt.cardCta} →</p>
          : <p className="lesson-open" aria-hidden="true">{t.open} →</p>}
        {l.city && access !== "locked" && <p className="lesson-city"><Link href={`/${loc}/learn/${l.id}?v=city`}>{t.city}</Link></p>}
      </li>
    );
  };
  const of = (kind: string) => LESSONS.filter((l) => practised(l).kind === kind);
  const levels = of("level"), incidents = of("incident");
  // The wide frame (H98): the lessons in the main column, four across on a wide screen; beside them, a column that
  // stays in view with the next lesson, how many are seen and the two sections.
  return (
    <main className="board wide prose lessons-page">
      <header className="wide-head">
        <h1>{t.title}</h1>
        <p className="lede">{t.lede}</p>
      </header>
      <div className="wide-grid">
        <div className="wide-main">
          <section id="for-levels">
            <h2>{t.levels}</h2>
            <ul className="lesson-index">{levels.map((l) => card(l, locale))}</ul>
          </section>
          <section id="for-incidents">
            <h2>{t.incidents}</h2>
            <ul className="lesson-index">{incidents.map((l) => card(l, locale))}</ul>
          </section>
        </div>
        <LessonsSide locale={locale} lessons={LESSONS.map((l) => ({ id: l.id, order: l.order, title: l.title[locale], summary: l.summary[locale] }))}
          toc={[{ id: "for-levels", label: `${t.levels} · ${levels.length}` }, { id: "for-incidents", label: `${t.incidents} · ${incidents.length}` }]} />
      </div>
    </main>
  );
}
