"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Topic } from "@strukt/scenarios";
import LockIcon from "@/components/LockIcon";
import VisitorCard from "@/components/VisitorCard";
import { attemptCounts } from "@/lib/attempts";
import { useBackend } from "@/lib/backend";
import { messages, type Locale } from "@/lib/i18n";
import { filterQuery, KINDS, PROGRESS, type Filters } from "@/lib/library-filters";
import { isOpen } from "@/lib/open";
import { useProgress } from "@/lib/progress";
import { useSession } from "@/lib/session";
import { site, type Filter, type TrackKind } from "@/lib/site-text";
import { Stars } from "./LevelGuide";

export interface LibraryItem { id: string; kind: TrackKind; order: number; title: string; brief: string; topics: Topic[]; difficulty?: 1 | 2 | 3 }
type State = "new" | "started" | "solved";

/**
 * Everything there is to play, as one list with filters (06, section 6): what comes next first, then every exercise
 * with its topics, its difficulty, and what the player did with it in this browser or account. The filters live in
 * the address. Lessons are not linked from here while the E-12 study runs.
 */
export default function Library({ items, locale, initial }: { items: LibraryItem[]; locale: Locale; initial: Filters }) {
  const t = site[locale].board;
  const m = messages[locale];
  const { email } = useSession();
  const { enabled } = useBackend();
  const { progress, loaded } = useProgress(email !== null);
  // A visitor without an account opens only a few (09, amendment of 2026-12-10): what comes next is one of those.
  const visitor = enabled && email === null;
  const [filters, setFilters] = useState<Filters>(initial);
  const [attempts, setAttempts] = useState<Record<string, number>>({});
  useEffect(() => { setAttempts(attemptCounts()); }, []);

  // The old board kept its tab in the hash (#incident): such a link opens that kind, written as a filter.
  useEffect(() => {
    const kind = KINDS.find((k) => `#${k}` === window.location.hash);
    if (!kind) return;
    const next = { ...initial, kind };
    setFilters(next);
    window.history.replaceState(null, "", `${window.location.pathname}${filterQuery(next)}`);
  }, [initial]);

  const choose = (k: Filter, v: string) => {
    const next: Filters = { ...filters, [k]: v === "" ? undefined : k === "difficulty" ? Number(v) : v };
    setFilters(next);
    window.history.replaceState(null, "", `${window.location.pathname}${filterQuery(next)}`);
  };
  const reset = () => { setFilters({}); window.history.replaceState(null, "", window.location.pathname); };

  const state = (i: LibraryItem): State => (i.kind === "sandbox" || !progress[i.id] ? "new" : progress[i.id]!.everPassed ? "solved" : "started");
  const solvable = items.filter((i) => i.kind !== "sandbox");
  const done = solvable.filter((i) => state(i) === "solved").length;
  // What to play now: something started and not solved, else the first thing not solved, in order.
  const playable = visitor ? solvable.filter((i) => isOpen("exercise", i.id)) : solvable;
  const started = playable.find((i) => state(i) === "started");
  const next = started ?? playable.find((i) => state(i) !== "solved");
  // Only the topics some exercise has, in the order of their labels.
  const topics = useMemo(() => (Object.keys(t.topics) as Topic[]).filter((x) => items.some((i) => i.topics.includes(x))), [items, t.topics]);

  const rows = items.filter((i) => {
    if (filters.kind && i.kind !== filters.kind) return false;
    if (filters.topic && !i.topics.includes(filters.topic)) return false;
    if (filters.difficulty && i.difficulty !== filters.difficulty) return false;
    if (filters.progress) {
      // A sandbox template has nothing to solve, so it is in no state of progress.
      if (i.kind === "sandbox") return false;
      const s = state(i);
      if (filters.progress === "unsolved" ? s === "solved" : s !== filters.progress) return false;
    }
    return true;
  });
  const active = Object.values(filters).some((v) => v !== undefined);

  const select = (k: Filter, options: { value: string; label: string }[]) => (
    <label className="filter">
      <span>{t.filter[k]}</span>
      <select id={`f-${k}`} value={filters[k] === undefined ? "" : String(filters[k])} onChange={(e) => choose(k, e.target.value)}>
        <option value="">{t.all[k]}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );

  // The wide frame (H98): the list in the main column; the next exercise, how far this player is and the filters in a
  // column beside it that stays in view.
  return (
    <main className="board wide">
      <header className="wide-head">
        <h1>{t.hello}</h1>
      </header>

      <div className="wide-grid">
        <div className="wide-main">
          {filters.kind && <p className="muted panel-note">{t.notes[filters.kind]}</p>}
          {rows.length === 0 ? <p className="library-none muted">{t.none}</p> : (
            <table className="library">
              <thead>
                <tr>
                  <th scope="col" className="c-progress">{t.columns.progress}</th>
                  <th scope="col">{t.columns.exercise}</th>
                  <th scope="col" className="c-topics">{t.columns.topics}</th>
                  <th scope="col">{t.columns.difficulty}</th>
                  <th scope="col">{t.columns.stars}</th>
                  <th scope="col" className="c-attempts">{t.columns.attempts}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => {
                  const s = state(i);
                  const stars = progress[i.id]?.grade;
                  const sandbox = i.kind === "sandbox";
                  // For a visitor without an account (09, section 8; H104): the open ones stand out, the others are
                  // dimmed and say they open with an account.
                  const access = !visitor ? null : isOpen("exercise", i.id) ? "open" : "locked";
                  return (
                    <tr key={i.id} className={`row-${s}${access ? ` is-${access}` : ""}`} data-id={i.id}>
                      <td className="c-progress">{access === "locked" ? <span className="state shut"><LockIcon size={12} />{site[locale].locked.tag}</span> : sandbox ? null : <span className={`state ${s}`}>{s === "solved" ? "✓ " : ""}{t.state[s]}</span>}</td>
                      <td className="c-exercise">
                        <Link href={`/${locale}/play/${i.id}`}>
                          <span className="eyebrow">{m.trackLabel(i.kind)} {i.order}</span>
                          <strong>{i.title}</strong>
                        </Link>
                        {access === "open" && <span className="access open">{site[locale].locked.tryIt.exercise}</span>}
                        <span className="brief">{i.brief}</span>
                      </td>
                      <td className="c-topics"><ul className="topics">{i.topics.map((x) => <li key={x}>{t.topics[x]}</li>)}</ul></td>
                      <td className="c-difficulty" data-label={t.columns.difficulty}>{i.difficulty ? <span className={`difficulty d${i.difficulty}`}>{t.difficulty[i.difficulty]}</span> : <span className="none">—</span>}</td>
                      <td className="c-stars" data-label={t.columns.stars}>{s === "solved" && stars ? <Stars n={stars} label={m.guide.stars(stars)} /> : <span className="none">—</span>}</td>
                      <td className="c-attempts" data-label={t.columns.attempts}>{sandbox ? <span className="none">—</span> : attempts[i.id] ?? 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <aside className="wide-side side-first">
          {!loaded ? <div className="next-up waiting" /> : (next ? (
            <Link className="next-up" href={`/${locale}/play/${next.id}`}>
              <span className="eyebrow">{started ? t.resumeEyebrow : t.nextEyebrow} · {m.trackLabel(next.kind)} {next.order}</span>
              <strong>{next.title}</strong>
              <span className="brief">{next.brief}</span>
              <span className="go">{started ? t.resume : t.open} →</span>
            </Link>
          ) : visitor ? null : <p className="next-up all-done">{t.allDone}</p>)}
          <VisitorCard locale={locale} open={items.filter((i) => isOpen("exercise", i.id)).length} total={items.length} path={`/${locale}/exercises`} />
          <section className="card side-progress">
            <h2>{site[locale].frame.progress}</h2>
            <p className="board-progress"><span className="count">{t.progress(done, solvable.length)}</span></p>
            <div className="meter" role="img" aria-label={t.progress(done, solvable.length)}><i style={{ width: `${(100 * done) / Math.max(1, solvable.length)}%` }} /></div>
          </section>
          <div className="card filters" role="group" aria-label={t.filtersLabel}>
            <h2>{t.filtersLabel}</h2>
            {select("kind", KINDS.map((k) => ({ value: k, label: t.kinds[k] })))}
            {select("topic", topics.map((x) => ({ value: x, label: t.topics[x] })))}
            {select("difficulty", ([1, 2, 3] as const).map((d) => ({ value: String(d), label: t.difficulty[d] })))}
            {select("progress", PROGRESS.map((p) => ({ value: p, label: t.progressFilter[p] })))}
            <p className="shown" aria-live="polite">{t.shown(rows.length, items.length)}</p>
            {active && <button type="button" className="reset" onClick={reset}>{t.reset}</button>}
          </div>
        </aside>
        </div>
    </main>
  );
}
