"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { messages, type Locale } from "@/lib/i18n";
import { lessonsSeen } from "@/lib/lessons-seen";
import { site } from "@/lib/site-text";
import Toc, { type TocItem } from "./Toc";

export interface SideLesson { id: string; order: number; title: string; summary: string }

/**
 * The side column of the lessons page (H98): the first lesson not seen yet in this browser, how many are seen, the
 * page's sections, and the path, where each lesson sits next to its level.
 */
export default function LessonsSide({ locale, lessons, toc }: { locale: Locale; lessons: SideLesson[]; toc: TocItem[] }) {
  const t = messages[locale].learnIndex;
  const path = site[locale].path;
  const [seen, setSeen] = useState<string[] | null>(null);
  useEffect(() => { setSeen(lessonsSeen()); }, []);
  const ordered = [...lessons].sort((a, b) => a.order - b.order);
  const count = seen === null ? 0 : ordered.filter((l) => seen.includes(l.id)).length;
  const next = seen === null ? null : ordered.find((l) => !seen.includes(l.id)) ?? null;
  return (
    <aside className="wide-side side-first">
      {seen === null ? <div className="next-up waiting" /> : next ? (
        <Link className="next-up" href={`/${locale}/learn/${next.id}`}>
          <span className="eyebrow">{path.nextEyebrow} · {t.lesson(next.order)}</span>
          <strong>{next.title}</strong>
          <span className="brief">{next.summary}</span>
          <span className="go">{t.open} →</span>
        </Link>
      ) : null}
      <section className="card side-progress">
        <h2>{site[locale].frame.progress}</h2>
        <p className="board-progress"><span className="count">{t.seen(count, ordered.length)}</span></p>
        <div className="meter" role="img" aria-label={t.seen(count, ordered.length)}><i style={{ width: `${(100 * count) / Math.max(1, ordered.length)}%` }} /></div>
      </section>
      <Toc title={site[locale].frame.toc} items={toc} />
      <section className="card path-more">
        <h2>{path.title}</h2>
        <p className="muted">{t.pathNote}</p>
        <p><Link href={`/${locale}`}>{path.title} →</Link></p>
      </section>
    </aside>
  );
}
