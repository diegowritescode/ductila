"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { messages, type Locale } from "@/lib/i18n";
import { useProgress } from "@/lib/progress";
import { useSession } from "@/lib/session";
import { site, type TrackKind } from "@/lib/site-text";
import { Stars } from "./LevelGuide";

export interface BoardItem { id: string; kind: TrackKind; order: number; title: string; brief: string }
const KINDS: TrackKind[] = ["level", "incident", "challenge", "sandbox"];
const isKind = (x: string): x is TrackKind => (KINDS as string[]).includes(x);

/** Everything there is to play: what comes next, then one tab per kind. */
export default function Board({ items, locale }: { items: BoardItem[]; locale: Locale }) {
  const t = site[locale].board;
  const m = messages[locale];
  const { email } = useSession();
  const { progress, loaded } = useProgress(email !== null);
  const [tab, setTab] = useState<TrackKind>("level");
  const tabs = useRef<HTMLDivElement>(null);

  // The tab is in the address (#incident), so a link or the back button opens the same one.
  useEffect(() => {
    const read = () => { const h = window.location.hash.slice(1); if (isKind(h)) setTab(h); };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const choose = (k: TrackKind) => { setTab(k); window.history.replaceState(null, "", k === "level" ? window.location.pathname : `#${k}`); };
  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    e.preventDefault();
    const next = KINDS[(KINDS.indexOf(tab) + step + KINDS.length) % KINDS.length]!;
    choose(next);
    tabs.current?.querySelector<HTMLButtonElement>(`#tab-${next}`)?.focus();
  };

  const solved = (i: BoardItem) => i.kind !== "sandbox" && progress[i.id]?.everPassed === true;
  const solvable = items.filter((i) => i.kind !== "sandbox");
  const done = solvable.filter(solved).length;
  // What to play now: something started and not solved, else the first thing not solved, in order.
  const started = solvable.find((i) => progress[i.id] && !solved(i));
  const next = started ?? solvable.find((i) => !solved(i));
  const of = (k: TrackKind) => items.filter((i) => i.kind === k);

  return (
    <main className="board">
      <header className="board-head">
        <div>
          <h1>{t.hello}</h1>
          <p className="board-progress"><span className="count">{t.progress(done, solvable.length)}</span></p>
          <div className="meter" role="img" aria-label={t.progress(done, solvable.length)}><i style={{ width: `${(100 * done) / Math.max(1, solvable.length)}%` }} /></div>
        </div>
        {!loaded ? <div className="next-up waiting" /> : (next ? (
          <Link className="next-up" href={`/${locale}/play/${next.id}`}>
            <span className="eyebrow">{started ? t.resumeEyebrow : t.nextEyebrow} · {m.trackLabel(next.kind)} {next.order}</span>
            <strong>{next.title}</strong>
            <span className="brief">{next.brief}</span>
            <span className="go">{started ? t.resume : t.open} →</span>
          </Link>
        ) : <p className="next-up all-done">{t.allDone}</p>)}
      </header>

      <div className="tabs" role="tablist" aria-label={t.tabsLabel} ref={tabs} onKeyDown={onKey}>
        {KINDS.map((k) => {
          const list = of(k);
          return (
            <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls={`panel-${k}`} tabIndex={tab === k ? 0 : -1} onClick={() => choose(k)}>
              {t.tabs[k]} <span className="tab-count">{k === "sandbox" ? list.length : `${list.filter(solved).length}/${list.length}`}</span>
            </button>
          );
        })}
      </div>

      {KINDS.map((k) => (
        <section key={k} role="tabpanel" id={`panel-${k}`} aria-labelledby={`tab-${k}`} hidden={tab !== k}>
          <p className="muted panel-note">{t.notes[k]}</p>
          <ol className="cards">
            {of(k).map((i) => {
              const state = solved(i) ? "solved" : progress[i.id] && k !== "sandbox" ? "started" : "new";
              const stars = progress[i.id]?.grade;
              return (
                <li key={i.id}>
                  <Link href={`/${locale}/play/${i.id}`} className={`level-card ${state}`}>
                    <span className="card-top">
                      <span className="num">{String(i.order).padStart(2, "0")}</span>
                      {k !== "sandbox" && (
                        <span className="card-state">
                          {state === "solved" && stars ? <Stars n={stars} label={m.guide.stars(stars)} /> : null}
                          <span className={`state ${state}`}>{state === "solved" ? "✓ " : ""}{t.state[state]}</span>
                        </span>
                      )}
                    </span>
                    <strong>{i.title}</strong>
                    <span className="brief">{i.brief}</span>
                    <span className="go">{state === "solved" ? t.again : state === "started" ? t.resume : t.open} →</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </main>
  );
}
