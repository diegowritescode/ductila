"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useBackend } from "@/lib/backend";
import { messages, type Locale } from "@/lib/i18n";
import { fill, lastSecond, lessonFigures, stepsFor, versionFor, wordsFor, type Lesson, type Step, type Version } from "@/lib/lessons";
import { downAt } from "@/lib/doc";
import { sayScene } from "@/lib/iso-read";
import { markLessonSeen } from "@/lib/lessons-seen";
import { useSession } from "@/lib/session";
import { site } from "@/lib/site-text";
import { useNarrow } from "@/lib/useNarrow";
import { useRuns } from "@/lib/useRuns";
import { hasWebGL, useViewPref } from "@/lib/view-pref";

const Canvas = dynamic(() => import("./Canvas"), { ssr: false });
const CityScene = dynamic(() => import("./lesson-city/CityScene"), { ssr: false });
const IsoView = dynamic(() => import("./IsoView"), { ssr: false });

const SAMPLE_US = 100_000;
const PER_S = 1_000_000 / SAMPLE_US;

/**
 * The tick a scene shows. A playing scene runs from `from` to `to` at twice real time and can be
 * watched again; any other scene stands at `to`. With reduced motion, a playing scene shows its end.
 */
function usePlayback(key: string, from: number, to: number, play: boolean) {
  const [tick, setTick] = useState(to);
  const [playing, setPlaying] = useState(false);
  const [round, setRound] = useState(0);
  // Before paint: a scene that plays must not flash its last frame first.
  useLayoutEffect(() => {
    if (!play || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTick(to); setPlaying(false); return; }
    setTick(from);
    setPlaying(true);
    let raf = 0, start = 0;
    const frame = (ts: number) => {
      start ||= ts;
      const k = Math.min(to, from + Math.floor((ts - start) / (1000 / PER_S / 2)));
      setTick(k);
      if (k < to) raf = requestAnimationFrame(frame);
      else setPlaying(false);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [key, from, to, play, round]);
  return { tick, playing, replay: () => setRound((r) => r + 1) };
}



/**
 * The E-12 study plays a lesson as its first part (ADR-025): it hears each prediction with the time it
 * took, and the lesson ends in one button that goes on, with the version actually shown.
 */
export interface LessonStudy { onAnswer: (a: { step: string; choice: string; ms: number }) => void; onFinish: (shown: Version) => void; finishLabel: string }

/** A lesson (E-12): one step at a time over a scene that the engine runs in the browser. */
export default function LessonPlayer({ lesson, locale, practiceLevel, practiceKind = "level", version: asked, study }: { lesson: Lesson; locale: Locale; practiceLevel: number; practiceKind?: string; version: Version; study?: LessonStudy }) {
  const t = messages[locale];
  const L = t.lessonPlayer;
  const { enabled } = useBackend();
  const { email } = useSession();
  // For a visitor without an account the home page is the landing, not the path: the way back is the list of lessons.
  const visitor = enabled && email === null;
  const specs = useMemo(() => lesson.designs.map((model) => ({ model, seed: lesson.run.seed, endUs: lesson.run.endS * 1_000_000, sampleUs: SAMPLE_US, ...(lesson.run.faults ? { faults: lesson.run.faults } : {}) })), [lesson]);
  const { runs, error } = useRuns(lesson.id, specs);
  const figures = useMemo(() => (runs ? lessonFigures(lesson, runs) : null), [lesson, runs]);
  const say = (text: Record<Locale, string>) => fill(text[locale], figures ?? {}, locale);

  // A browser that cannot draw the city gets the whole lesson in 2D, not half of each; so does a lesson without a city.
  const [webgl, setWebgl] = useState(true);
  useEffect(() => setWebgl(hasWebGL()), []);
  const version: Version = webgl ? versionFor(lesson, asked) : "2d";
  const steps = useMemo(() => stepsFor(lesson, version), [lesson, version]);

  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const step: Step = steps[Math.min(at, steps.length - 1)]!;
  const scene = step.scene;
  // What draws the scene: the maquette, the maquette flattening into the diagram, or the diagram.
  const view = version === "2d" || scene.diagram ? "diagram" : scene.morph ? "morph" : "city";
  const [flat, setFlat] = useState(false);
  // Where the lesson shows its diagram, it can show the levels' isometric maquette instead, with the same run, if the
  // person chose it. Not in the E-12 study, which compares the 2D diagram with the city of lesson 1 and nothing else,
  // nor in lesson 1's city version, whose maquette flattens into the diagram on purpose.
  const [look, setLook] = useViewPref();
  const offerIso = !study && webgl && view === "diagram" && version === "2d";
  const iso = offerIso && look === "iso";
  const words = wordsFor(step, version, iso);
  useEffect(() => setFlat(false), [step.id]);
  // Seen to the end: the path marks it done (08). Not in the E-12 study, which keeps nothing in the browser.
  useEffect(() => { if (step.kind === "end" && !study) markLessonSeen(lesson.id); }, [step.kind, study, lesson.id]);

  // The scene: the step's design with its names in the page language, and the run's samples at the current tick.
  const docs = useMemo(() => lesson.designs.map((d) => ({
    ...d,
    nodes: Object.fromEntries(Object.entries(d.nodes).map(([id, n]) => [id, { ...n, name: lesson.names[id]?.[locale] ?? n.name }])),
  })), [lesson, locale]);
  // On a narrow screen the calls flow down, so the boxes stay big enough to read.
  const narrow = useNarrow();
  const layout = useMemo(() => (narrow
    ? Object.fromEntries(Object.entries(lesson.layout).map(([id, p]) => [id, { x: p.y, y: Math.round(p.x * 0.65) }]))
    : lesson.layout), [lesson, narrow]);
  const boxText = useMemo(() => ({ ...t, calls: L.perSecond, rejected: L.rejectedPerSecond }), [t, L]);
  const run = runs?.[scene.design] ?? null;
  const last = run ? run.samples.length - 1 : 0;
  const clamp = (k: number) => Math.max(0, Math.min(last, k));
  const from = clamp(Math.round(scene.from * PER_S));
  const to = clamp(Math.round(scene.to * PER_S) - 1);
  const { tick, playing, replay } = usePlayback(`${step.id}:${run ? "ready" : "waiting"}`, from, to, !!scene.play && run !== null);
  const samples = useMemo(() => (run && !scene.bare ? lastSecond(run, tick) : null), [run, tick, scene.bare]);
  // A zone the run takes down: its boxes say so while it is dark.
  const off = useMemo(() => (samples && lesson.run.faults ? downAt(lesson.run.faults, docs[scene.design]!, (tick + 1) * SAMPLE_US) : []), [samples, lesson, docs, scene.design, tick]);
  // Over the maquette, what it shows of the step's components, in words, once the scene stands still. Read from the
  // same samples as the drawing (lib/iso-read), up to three: the step's focus in its order, else the ones in trouble.
  const seen = useMemo(
    () => (!iso || !run || scene.bare || playing ? null : sayScene(run, docs[scene.design]!.nodes as Record<string, Record<string, unknown>>, tick, scene.focus, locale, off)),
    [iso, run, scene, playing, docs, tick, locale, off],
  );
  // The city draws the API; a lesson without a city may have no API at all (lesson 8 has servers).
  const api = lesson.designs[scene.design]!.nodes.api ?? {};
  const cityText = useMemo(() => ({
    client: lesson.names.client?.[locale] ?? "", square: L.city.square, api: lesson.names.api?.[locale] ?? "", house: L.city.house,
    rate: (n: number) => `${n} ${L.perSecond}`, state: L.city.state, rejected: (n: number) => `${n} ${L.rejectedPerSecond}`, description: L.city.description,
  }), [lesson, locale, L]);

  // A new step moves the focus to its title, so a screen reader reads it and the keyboard starts there. The page
  // goes back to the top instead of to the title: on a phone the scene is above the text, and it must be seen.
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const shownAt = useRef(0);
  useEffect(() => {
    if (moved.current) title.current?.focus({ preventScroll: true });
    moved.current = true;
    window.scrollTo({ top: 0 });
    shownAt.current = performance.now();
  }, [at]);
  const answer = (stepId: string, choice: string) => {
    setAnswers((a) => ({ ...a, [stepId]: choice }));
    study?.onAnswer({ step: stepId, choice, ms: Math.round(performance.now() - shownAt.current) });
  };

  const go = (i: number) => setAt(Math.max(0, Math.min(steps.length - 1, i)));
  const skipPrimers = () => {
    let i = at;
    while (steps[i]?.kind === "slide" && (steps[i] as { primer?: true }).primer) i++;
    go(i);
  };
  const restart = () => { setAnswers({}); go(0); };

  const answered = step.kind === "predict" ? answers[step.id] : undefined;
  const canGoOn = step.kind !== "predict" || answered !== undefined;

  if (error) return <main className="lesson-page"><p className="bad" role="alert">{L.failed} {error}</p></main>;

  return (
    // Outside the study the lesson is a stage: the scene fills the screen beside the step, and the site's footer waits
    // (H94). The study keeps the page it began with (E-12).
    <main className={`lesson-page${study ? "" : " lesson-stage"}`}>
      <div className="lesson-scene">
        <div className="lesson-scene-head">
          <span className="eyebrow">{lesson.designLabels[scene.design]?.[locale]}</span>
          <span className="lesson-scene-tools">
            {offerIso && (
              <span className="seg" role="group" aria-label={t.viewLabel}>
                <button type="button" aria-pressed={!iso} onClick={() => setLook("2d")}>{t.view2d}</button>
                <button type="button" aria-pressed={iso} onClick={() => setLook("iso")}>{t.viewIso}</button>
              </span>
            )}
            {run && !scene.bare && (
              <span className="clock">{L.second(Math.min(lesson.run.endS, Math.round((tick + 1) / PER_S)), lesson.run.endS)}</span>
            )}
          </span>
        </div>
        <div className={`canvas lesson-canvas${view !== "diagram" ? " is-city" : ""}`}>
          {view !== "diagram" && run && (
            <CityScene
              run={run} instances={api.instances} slots={api.concurrency} queueLimit={api.queueLimit} tick={tick} playing={playing} speed={2}
              focus={scene.focus} flatten={view === "morph"} onFlat={() => setFlat(true)} vertical={narrow} text={cityText}
            />
          )}
          {iso && <IsoView doc={docs[scene.design]!} positions={lesson.layout} run={scene.bare ? null : run} tick={tick} playing={playing} t={t} />}
          {!iso && (view === "diagram" || flat) && (
            <div className={view === "morph" ? "lesson-overlay" : "lesson-diagram"}>
              <Canvas
                key={narrow ? "column" : "row"} doc={docs[scene.design]!} positions={layout} samples={samples} locked={[]} selected={null}
                t={boxText} readOnly focus={scene.focus} vertical={narrow} off={off}
              />
            </div>
          )}
        </div>
        {(seen || iso || (scene.play && run)) && (
          <div className="lesson-scene-foot">
            {(seen || iso) && (
              <div className="lesson-scene-notes">
                {seen && <p className="lesson-iso-seen" aria-live="polite"><b>{L.isoSeen}</b> {seen}</p>}
                {iso && <details className="assumptions lesson-iso-key"><summary>{L.isoKeyTitle}</summary><p>{t.isoKey}</p></details>}
              </div>
            )}
            {scene.play && run && <button type="button" onClick={replay} disabled={playing}>{L.replay}</button>}
          </div>
        )}
      </div>

      <section className="lesson-step card" aria-live="polite">
        <div className="lesson-step-body">
        <div className="lesson-meta">
          <span className="eyebrow">{L.eyebrow(lesson.order)}</span>
          <span className="eyebrow">{L.step(at + 1, steps.length)}</span>
        </div>
        <div className="lesson-dots" aria-hidden="true">
          {steps.map((s, i) => <i key={s.id} className={i < at ? "done" : i === at ? "now" : ""} />)}
        </div>
        <h1 ref={title} tabIndex={-1}>{say(words.title)}</h1>

        {!figures ? (
          <p className="muted">{L.preparing}</p>
        ) : (
          <>
            {words.body && <p>{say(words.body)}</p>}

            {step.kind === "predict" && (
              <>
                <p className="lesson-q">{say(step.question)}</p>
                <ul className="lesson-choices">
                  {step.choices.map((c) => {
                    const mark = answered === undefined ? "" : c.correct ? " right" : c.id === answered ? " wrong" : "";
                    return (
                      <li key={c.id}>
                        <button type="button" className={`lesson-choice${mark}`} aria-pressed={c.id === answered}
                          disabled={answered !== undefined} onClick={() => answer(step.id, c.id)}>
                          {say(c.text)}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {answered !== undefined && (() => {
                  const chosen = step.choices.find((c) => c.id === answered)!;
                  const right = step.choices.find((c) => c.correct)!;
                  return (
                    <div className={`lesson-feedback${chosen.correct ? " right" : " wrong"}`}>
                      <p><strong>{chosen.correct ? L.right : L.notQuite}</strong> {say(chosen.why)}</p>
                      {!chosen.correct && <p><strong>{L.answer}</strong> {say(right.text)} {say(right.why)}</p>}
                    </div>
                  );
                })()}
              </>
            )}

            {step.kind === "end" && (
              <>
                <ul className="lesson-points">{step.points.map((p) => <li key={p.en}>{say(p)}</li>)}</ul>
                <div className="cta">
                  {study ? <button type="button" className="primary big" onClick={() => study.onFinish(version)}>{study.finishLabel}</button> : (
                    <>
                      <Link className="button primary big" href={`/${locale}/play/${step.practice}`}>{L.practice(practiceLevel, practiceKind)}</Link>
                      <button type="button" className="big" onClick={restart}>{L.restart}</button>
                      {visitor
                        ? <Link className="button big" href={`/${locale}/learn`}>{site[locale].path.backToLessons}</Link>
                        : <Link className="button big" href={`/${locale}`}>{site[locale].path.back}</Link>}
                    </>
                  )}
                </div>
              </>
            )}
          </>
        )}
        </div>

        <div className="lesson-nav">
          {at > 0 && <button type="button" onClick={() => go(at - 1)}>{L.back}</button>}
          {step.kind === "slide" && step.primer && <button type="button" className="lesson-skip" onClick={skipPrimers}>{L.skip}</button>}
          {step.kind !== "end" && (
            <button type="button" className="primary" disabled={!figures || !canGoOn} onClick={() => go(at + 1)}>{L.next}</button>
          )}
        </div>
        {step.kind === "predict" && figures && !canGoOn && <p className="muted small">{L.pick}</p>}
      </section>
    </main>
  );
}
