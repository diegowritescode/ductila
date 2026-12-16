"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { messages, type Locale } from "@/lib/i18n";
import { FINAL, firstOpen, PATH, UNITS, type PathStep } from "@/lib/learning-path";
import { lessonsSeen } from "@/lib/lessons-seen";
import { KINDS } from "@/lib/library-filters";
import { useProgress } from "@/lib/progress";
import { useSession } from "@/lib/session";
import { site, type TrackKind } from "@/lib/site-text";
import { Stars } from "./LevelGuide";

export interface PathExercise { kind: TrackKind; order: number; title: string; brief: string }
export interface PathLesson { order: number; title: string; summary: string }

/**
 * The home page of someone signed in (08): the path, unit by unit. On top, the next step not done yet; below, every unit
 * with its lesson, its level and its real outages, each marked when done. A lesson counts as done once seen to the end in
 * this browser; an exercise, once solved.
 */
export default function LearningPath({ locale, exercises, lessons }: { locale: Locale; exercises: Record<string, PathExercise>; lessons: Record<string, PathLesson> }) {
  const t = site[locale].path;
  const m = messages[locale];
  const { email } = useSession();
  const { progress, loaded } = useProgress(email !== null);
  const [seen, setSeen] = useState<string[] | null>(null);
  useEffect(() => { setSeen(lessonsSeen()); }, []);

  // The old board kept its tab in the hash (#incident): such a link opens the exercises with that filter.
  useEffect(() => {
    const kind = KINDS.find((k) => `#${k}` === window.location.hash);
    if (kind) window.location.replace(`/${locale}/exercises?kind=${kind}`);
  }, [locale]);

  const done = (s: PathStep) => (s.kind === "lesson" ? (seen ?? []).includes(s.id) : progress[s.id]?.everPassed === true);
  const ready = loaded && seen !== null;
  const next = ready ? firstOpen(done) : null;
  const count = ready ? PATH.filter(done).length : 0;

  const href = (s: PathStep) => (s.kind === "lesson" ? `/${locale}/learn/${s.id}` : `/${locale}/play/${s.id}`);
  const row = (s: PathStep, outage = false) => {
    const ok = ready && done(s);
    const lesson = s.kind === "lesson" ? lessons[s.id] : undefined;
    const exercise = s.kind === "exercise" ? exercises[s.id] : undefined;
    if (!lesson && !exercise) return null;
    const grade = exercise ? progress[s.id]?.grade : undefined;
    const current = next?.kind === s.kind && next.id === s.id;
    return (
      <li key={`${s.kind}-${s.id}`} className={`step ${s.kind}${outage ? " outage" : ""}${ok ? " done" : ""}${current ? " current" : ""}`} data-step={s.id}>
        <Link href={href(s)}>
          <span className="eyebrow">{lesson ? t.lesson(lesson.order) : outage ? `★ ${t.outage}` : `${m.trackLabel(exercise!.kind)} ${exercise!.order}`}</span>
          <strong>{lesson ? lesson.title : exercise!.title}</strong>
        </Link>
        <span className="mark">{ok ? (grade ? <Stars n={grade} label={m.guide.stars(grade)} /> : <>✓ {lesson ? t.seen : t.solved}</>) : null}</span>
      </li>
    );
  };

  const nextCard = () => {
    if (!ready) return <div className="next-up waiting" />;
    if (!next) return <p className="next-up all-done">{t.doneAll}</p>;
    const lesson = next.kind === "lesson" ? lessons[next.id] : undefined;
    const exercise = next.kind === "exercise" ? exercises[next.id] : undefined;
    return (
      <Link className="next-up" href={href(next)}>
        <span className="eyebrow">{t.nextEyebrow} · {lesson ? t.lesson(lesson.order) : `${m.trackLabel(exercise!.kind)} ${exercise!.order}`}</span>
        <strong>{lesson ? lesson.title : exercise!.title}</strong>
        <span className="brief">{lesson ? lesson.summary : exercise!.brief}</span>
        <span className="go">{lesson ? t.openLesson : t.openExercise} →</span>
      </Link>
    );
  };

  // How far, by kind of step: lessons seen, levels, real outages, design challenges and AI proposals solved.
  const tally = ([
    ["lessons", (s: PathStep) => s.kind === "lesson"],
    ["levels", (s: PathStep) => s.kind === "exercise" && exercises[s.id]?.kind === "level"],
    ["incidents", (s: PathStep) => s.kind === "exercise" && exercises[s.id]?.kind === "incident"],
    ["challenges", (s: PathStep) => s.kind === "exercise" && exercises[s.id]?.kind === "challenge"],
    ["proposals", (s: PathStep) => s.kind === "exercise" && exercises[s.id]?.kind === "proposal"],
  ] as const).map(([key, is]) => ({ key, of: PATH.filter(is).length, done: ready ? PATH.filter((s) => is(s) && done(s)).length : 0 })).filter((x) => x.of > 0);

  // The wide frame (H98): the units in the main column, and beside them, in a column that stays in view, the next step,
  // how far this player is, and the same steps in another order.
  return (
    <main className="board path wide">
      <header className="wide-head">
        <h1>{t.title}</h1>
        <p className="lede">{t.lede}</p>
      </header>

      <div className="wide-grid">
        <ol className="units">
          {UNITS.map((u, i) => (
            <li key={u.id} className="unit" data-unit={u.id}>
              <h2><span className="eyebrow">{t.unit(i + 1)}</span> {t.units[u.id]}</h2>
              <ol className="steps">
                {row({ kind: "lesson", id: u.lesson })}
                {row({ kind: "exercise", id: u.level })}
                {u.incidents.flatMap((inc) => [inc.lesson ? row({ kind: "lesson", id: inc.lesson }) : null, row({ kind: "exercise", id: inc.exercise }, true)])}
              </ol>
            </li>
          ))}
          <li className="unit final" data-unit="final">
            <h2><span className="eyebrow">{t.final}</span> {t.finalName}</h2>
            <ol className="steps">{FINAL.map((id) => row({ kind: "exercise", id }))}</ol>
          </li>
        </ol>

        <aside className="wide-side side-first">
          {nextCard()}
          <section className="card side-progress">
            <h2>{site[locale].frame.progress}</h2>
            <p className="board-progress"><span className="count">{t.progress(count, PATH.length)}</span></p>
            <div className="meter" role="img" aria-label={t.progress(count, PATH.length)}><i style={{ width: `${(100 * count) / PATH.length}%` }} /></div>
            <dl className="tally">
              {tally.map((x) => <div key={x.key}><dt>{t.tally[x.key]}</dt><dd>{x.done} / {x.of}</dd></div>)}
            </dl>
          </section>
          <section className="card path-more">
            <h2>{t.everything.replace(/:$/, "")}</h2>
            <p><Link href={`/${locale}/exercises`}>{t.exercises} →</Link></p>
            <p><Link href={`/${locale}/learn`}>{t.lessons} →</Link></p>
          </section>
        </aside>
      </div>
    </main>
  );
}
