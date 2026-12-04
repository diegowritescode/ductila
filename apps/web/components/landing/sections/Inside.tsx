"use client";
// What is inside: the four tracks, with the titles of the scenario library.
import Link from "next/link";
import { useRef, type CSSProperties } from "react";
import { useLanding } from "../context";
import { useReveal } from "../ui/scroll";
import { Words } from "../ui/Words";

export function Inside() {
  const { t, f, locale } = useLanding();
  const head = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  useReveal(head);
  useReveal(grid, 0.7);
  const s = t.inside;
  return (
    <section className="rs-band inside" id="adentro" data-tone="light" aria-label={s.eyebrow}>
      <div className="wrap">
        <div className="band-head" ref={head}>
          <p className="eyebrow">{s.eyebrow}</p>
          <Words text={s.title} className="rs-title" />
          <p className="rs-lede show">{s.lede}</p>
        </div>
        <div className="tracks" ref={grid}>
          {s.tracks.map((tr, k) => (
            <article key={tr.key} className={`track track-${tr.key}`} style={{ "--k": k } as CSSProperties}>
              <header>
                <span className="track-tag num">{tr.tag}</span>
                <h3>{tr.title}</h3>
                <p>{tr.body}</p>
              </header>
              <ol className="track-items">
                {f.tracks[tr.key].map((it, i) => (
                  <li key={it.title}>
                    <span className="num">{String(i + 1).padStart(2, "0")}</span>
                    {it.source ? `${it.title} · ${it.source}` : it.title}
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
        <div className="inside-cta">
          <Link className="btn primary" href={`/${locale}/register`}>{t.hero.primary}</Link>
        </div>
      </div>
    </section>
  );
}
