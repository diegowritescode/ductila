"use client";
import Link from "next/link";
import LockIcon from "@/components/LockIcon";
import type { Grade } from "@strukt/scenarios";
import type { Messages } from "@/lib/i18n";

/** Where the player is in a level: the four steps of the thread, and the two ways step 2 is reached. */
export type GuidePhase = "watch" | "change" | "retry" | "run" | "done";
const STEP: Record<GuidePhase, number> = { watch: 0, change: 1, retry: 1, run: 2, done: 3 };

/**
 * Stars by hints: three without any, two with one, one with more. Only the E-12 study's level still counts them
 * (ADR-025); everywhere else the stars are the grade (ADR-024 amendment).
 */
export const starsFor = (hints: number) => (hints <= 0 ? 3 : hints === 1 ? 2 : 1);

export function Stars({ n, label }: { n: number; label: string }) {
  return <span className="stars" role="img" aria-label={label}>{[1, 2, 3].map((i) => <i key={i} className={i <= n ? "on" : ""}>★</i>)}</span>;
}

interface Props {
  phase: GuidePhase;
  running: boolean;
  onAck: () => void;
  onRun: () => void;
  hints: string[];
  shown: number;
  onHint: () => void;
  /** Stars of the run that solved it in this visit, and the best this player has here (a design solved before shows only that). */
  earned: number | null;
  best: number | null;
  /** The grade of the design that passed (pass, cost, margin), and whether it is still being measured. Null in the study. */
  grade: Grade | null;
  grading: boolean;
  takeaway?: string;
  next: { href: string; label: string; title: string; locked?: boolean } | null;
  board: string;
  /**
   * Before the first run of a visit, where the player thinks the design breaks (10, idea 7): the components to pick
   * from, "it passes", or running without predicting. Absent once asked, and in a sandbox or the E-12 study.
   */
  predict?: { choices: { id: string; name: string }[]; onPick: (id: string | null) => void; onSkip: () => void } | null;
  /** The prediction against what the run did, said after it. */
  predicted?: { said: string | null; actual: string | null; passed: boolean; refused: boolean } | null;
  /** In the E-12 study the level ends in one button that goes on, and can be left unsolved (ADR-025). */
  study?: { onContinue: () => void; continueLabel: string; onGiveUp: () => void; giveUpLabel: string };
  /** The design is on the isometric model: the steps that point at the drawing say buildings and bridges, not boxes. */
  iso?: boolean;
  t: Messages;
}

/**
 * The thread of a level, in one card: see it fail, change the design, run it, result. It says what to do
 * now and offers one button for it; when the level is solved it gives the stars and the next level.
 */
export default function LevelGuide({ phase, running, onAck, onRun, hints, shown, onHint, earned, best, grade, grading, takeaway, next, board, predict = null, predicted = null, study, iso = false, t }: Props) {
  const g = t.guide;
  const step = STEP[phase];
  const asking = phase === "run" && predict !== null && !running;
  const title = asking ? g.predictTitle : { watch: g.watchTitle, change: g.changeTitle, retry: g.retryTitle, run: g.runTitle, done: g.doneTitle }[phase];
  const body = asking ? g.predictBody : { watch: iso ? g.watchBodyIso : g.watchBody, change: iso ? g.changeBodyIso : g.changeBody, retry: study ? g.retryBody : g.retryBodyFree, run: g.runBody, done: null }[phase];
  const canHint = phase !== "done" && shown < hints.length;
  return (
    <section className="card guide" data-phase={phase} aria-labelledby="guide-title">
      <ol className="guide-steps">
        {g.steps.map((s, i) => (
          <li key={s} className={i < step ? "done" : i === step ? "now" : ""} aria-current={i === step ? "step" : undefined}>
            <span className="n" aria-hidden="true">{i < step ? "✓" : i + 1}</span>{s}
          </li>
        ))}
      </ol>
      <p className="eyebrow">{g.stepOf(step + 1, g.steps.length)}</p>
      <h3 id="guide-title" aria-live="polite">{title}</h3>
      {body && <p>{body}</p>}
      {shown > 0 && phase !== "done" && <ol className="hints">{hints.slice(0, shown).map((h) => <li key={h}>{h}</li>)}</ol>}

      {phase === "watch" && <button type="button" className="primary" onClick={onAck}>{g.watchNext}</button>}
      {predicted && (phase === "retry" || phase === "done") && <p className="predicted">{g.predicted(predicted)}</p>}
      {asking ? (
        <div className="predict">
          <div className="predict-choices" role="group" aria-label={g.predictTitle}>
            {predict.choices.map((c) => <button type="button" key={c.id} onClick={() => predict.onPick(c.id)}>{c.name}</button>)}
            <button type="button" onClick={() => predict.onPick(null)}>{g.predictPass}</button>
          </div>
          <button type="button" className="link" onClick={predict.onSkip}>{g.predictSkip}</button>
        </div>
      ) : phase === "run" && <button type="button" className="primary" disabled={running} onClick={onRun}>{running ? t.running : t.run}</button>}

      {phase === "done" && (
        <div className="guide-done">
          {study ? earned !== null && (
            <>
              <Stars n={earned} label={g.stars(earned)} />
              <p><strong>{g.stars(earned)}</strong> · {g.starsWhy(shown)}</p>
            </>
          ) : grade ? (
            <>
              <Stars n={grade.stars} label={g.stars(grade.stars)} />
              <p><strong>{g.stars(grade.stars)}</strong> · {shown === 0 ? g.noHints : g.withHints(shown)}{best !== null && best > grade.stars ? ` ${g.best(best)}` : ""}</p>
              <ul className="grade">
                <li className="on"><span aria-hidden="true">★</span> {g.gradePass}</li>
                <li className={grade.costStar ? "on" : ""}><span aria-hidden="true">{grade.costStar ? "★" : "☆"}</span> {g.gradeCost(grade.cost / grade.reference.cost)}</li>
                <li className={grade.marginStar ? "on" : ""}><span aria-hidden="true">{grade.marginStar ? "★" : "☆"}</span> {g.gradeMargin(grade.margin, grade.reference.margin)}</li>
              </ul>
            </>
          ) : grading ? <p className="muted" role="status">{g.grading}</p> : best !== null && (
            <>
              <Stars n={best} label={g.stars(best)} />
              <p>{g.best(best)}</p>
            </>
          )}
          {takeaway && <div className="takeaway"><h4>{t.lesson}</h4><p>{takeaway}</p></div>}
          {study ? (
            <div className="cta"><button type="button" className="primary big" onClick={study.onContinue}>{study.continueLabel} →</button></div>
          ) : (
            <div className="cta">
              {next ? <Link className={`button primary big${next.locked ? " shut" : ""}`} href={next.href}>{next.locked && <LockIcon size={14} />}{g.next(next.label, next.title)} →</Link> : null}
              <Link className={next ? "button" : "button primary big"} href={board}>{g.toBoard}</Link>
            </div>
          )}
        </div>
      )}

      {canHint && (
        <div className="guide-hint">
          <button type="button" onClick={onHint}>{study ? g.hint(starsFor(shown + 1)) : g.hintPlain}</button>
          {shown === 0 && <p className="muted">{study ? g.starsRule : g.gradeRule}</p>}
        </div>
      )}
      {study && phase !== "done" && <button type="button" className="guide-give-up" onClick={study.onGiveUp}>{study.giveUpLabel}</button>}
    </section>
  );
}
