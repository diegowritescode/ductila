"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { NodeSample } from "@strukt/engine";
import { messages, type Locale } from "@/lib/i18n";
import { fill, lessonFigures, type Lesson, type Step } from "@/lib/lessons";
import { useRuns } from "@/lib/useRuns";

const Canvas = dynamic(() => import("./Canvas"), { ssr: false });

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

const NARROW = "(max-width: 600px)";
const subscribeNarrow = (on: () => void) => { const m = window.matchMedia(NARROW); m.addEventListener("change", on); return () => m.removeEventListener("change", on); };

/** A lesson (E-12): one step at a time over a scene that the engine runs in the browser. */
export default function LessonPlayer({ lesson, locale, practiceLevel }: { lesson: Lesson; locale: Locale; practiceLevel: number }) {
  const t = messages[locale];
  const L = t.lessonPlayer;
  const specs = useMemo(() => lesson.designs.map((model) => ({ model, seed: lesson.run.seed, endUs: lesson.run.endS * 1_000_000, sampleUs: SAMPLE_US })), [lesson]);
  const { runs, error } = useRuns(lesson.id, specs);
  const figures = useMemo(() => (runs ? lessonFigures(lesson, runs) : null), [lesson, runs]);
  const say = (text: Record<Locale, string>) => fill(text[locale], figures ?? {}, locale);

  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const step: Step = lesson.steps[at]!;
  const scene = step.scene;

  // The scene: the step's design with its names in the page language, and the run's samples at the current tick.
  const docs = useMemo(() => lesson.designs.map((d) => ({
    ...d,
    nodes: Object.fromEntries(Object.entries(d.nodes).map(([id, n]) => [id, { ...n, name: lesson.names[id]?.[locale] ?? n.name }])),
  })), [lesson, locale]);
  // On a narrow screen the calls flow down, so the boxes stay big enough to read.
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);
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
  // Each box shows the last second, not the last tenth: a tenth of a second is noisy, and the text quotes averages.
  const samples = useMemo(() => {
    if (!run || scene.bare || !run.samples[tick]) return null;
    const rows = run.samples.slice(Math.max(0, tick - PER_S + 1), tick + 1);
    const out: Record<string, NodeSample> = {};
    run.nodes.forEach((n, i) => {
      const mean = (f: (s: NodeSample) => number) => rows.reduce((sum, row) => sum + f(row[i]!), 0) / rows.length;
      out[n.id] = { busy: mean((s) => s.busy), queued: mean((s) => s.queued), servers: run.samples[tick]![i]!.servers, received: mean((s) => s.received), rejected: mean((s) => s.rejected) };
    });
    return out;
  }, [run, tick, scene.bare]);

  // A new step moves the focus to its title, so a screen reader reads it and the keyboard starts there.
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => { if (moved.current) title.current?.focus(); moved.current = true; }, [at]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, []);

  const go = (i: number) => setAt(Math.max(0, Math.min(lesson.steps.length - 1, i)));
  const skipPrimers = () => {
    let i = at;
    while (lesson.steps[i]?.kind === "slide" && (lesson.steps[i] as { primer?: true }).primer) i++;
    go(i);
  };
  const restart = () => { setAnswers({}); go(0); };

  const answered = step.kind === "predict" ? answers[step.id] : undefined;
  const canGoOn = step.kind !== "predict" || answered !== undefined;

  if (error) return <main className="lesson"><p className="bad" role="alert">{L.failed} {error}</p></main>;

  return (
    <main className="lesson">
      <div className="lesson-scene">
        <div className="lesson-scene-head">
          <span className="eyebrow">{lesson.designLabels[scene.design]?.[locale]}</span>
          {run && !scene.bare && (
            <span className="clock">{L.second(Math.min(lesson.run.endS, Math.round((tick + 1) / PER_S)), lesson.run.endS)}</span>
          )}
        </div>
        <div className="canvas lesson-canvas">
          <Canvas
            key={narrow ? "column" : "row"} doc={docs[scene.design]!} positions={layout} samples={samples} locked={[]} selected={null}
            t={boxText} readOnly focus={scene.focus} vertical={narrow}
          />
        </div>
        {scene.play && run && (
          <div className="lesson-scene-foot">
            <button type="button" onClick={replay} disabled={playing}>{L.replay}</button>
          </div>
        )}
      </div>

      <section className="lesson-step card" aria-live="polite">
        <div className="lesson-meta">
          <span className="eyebrow">{L.eyebrow(lesson.order)}</span>
          <span className="eyebrow">{L.step(at + 1, lesson.steps.length)}</span>
        </div>
        <div className="lesson-dots" aria-hidden="true">
          {lesson.steps.map((s, i) => <i key={s.id} className={i < at ? "done" : i === at ? "now" : ""} />)}
        </div>
        <h1 ref={title} tabIndex={-1}>{say(step.title)}</h1>

        {!figures ? (
          <p className="muted">{L.preparing}</p>
        ) : (
          <>
            {(step.kind === "slide" || step.kind === "watch") && <p>{say(step.body)}</p>}

            {step.kind === "predict" && (
              <>
                <p className="lesson-q">{say(step.question)}</p>
                <ul className="lesson-choices">
                  {step.choices.map((c) => {
                    const mark = answered === undefined ? "" : c.correct ? " right" : c.id === answered ? " wrong" : "";
                    return (
                      <li key={c.id}>
                        <button type="button" className={`lesson-choice${mark}`} aria-pressed={c.id === answered}
                          disabled={answered !== undefined} onClick={() => setAnswers((a) => ({ ...a, [step.id]: c.id }))}>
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
                  <Link className="button primary big" href={`/${locale}/play/${step.practice}`}>{L.practice(practiceLevel)}</Link>
                  <button type="button" className="big" onClick={restart}>{L.restart}</button>
                </div>
              </>
            )}
          </>
        )}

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
