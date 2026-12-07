"use client";
import { useState } from "react";
import type { Attempt } from "@/lib/attempts";
import type { Messages } from "@/lib/i18n";
import { Stars } from "./LevelGuide";

const SHOWN = 5;

/** What an attempt did, in one phrase. */
export function outcomeText(a: Attempt, t: Messages): string {
  const o = a.outcome;
  switch (o.kind) {
    case "pass": return t.attemptPass;
    case "broke": {
      const s = o.atS.toLocaleString(t.numberLocale, { maximumFractionDigits: 1 });
      return o.cause === "saturated" ? t.attemptSaturated(o.node, s) : o.cause === "timingOut" ? t.attemptTimingOut(o.node, s) : t.attemptRejecting(o.node, s);
    }
    case "missed": return t.attemptMissed;
    case "refused": return t.attemptRefused;
    case "error": return t.attemptError;
  }
}

/**
 * The player's attempts at this level, newest first (06, section 3): number, outcome and stars. "Back to this
 * one" puts that design on the canvas and runs it again, without counting a new attempt.
 */
export default function Attempts({ attempts, current, t, onOpen }: { attempts: Attempt[]; current: number | null; t: Messages; onOpen: (a: Attempt) => void }) {
  const [all, setAll] = useState(false);
  if (attempts.length === 0) return null;
  const shown = [...attempts].reverse().slice(0, all ? attempts.length : SHOWN);
  return (
    <section className="card attempts" aria-labelledby="attempts-title">
      <h2 id="attempts-title">{t.attemptsTitle}</h2>
      <ol>
        {shown.map((a) => (
          <li key={a.n} className={a.outcome.kind === "pass" ? "pass" : "fail"} aria-current={a.n === current ? "true" : undefined}>
            <span className="attempt-n">{t.attempt(a.n)}</span>
            <span className="attempt-what">{outcomeText(a, t)}{a.prediction ? ` ${a.prediction.right ? t.attemptPredictedRight : t.attemptPredictedWrong}` : ""}</span>
            {a.stars ? <Stars n={a.stars} label={t.guide.stars(a.stars)} /> : null}
            {a.n === current ? <span className="muted attempt-act">{t.attemptShown}</span>
              : <button type="button" className="link attempt-act" onClick={() => onOpen(a)}>{t.attemptOpen}</button>}
          </li>
        ))}
      </ol>
      {attempts.length > SHOWN && <button type="button" className="link" onClick={() => setAll((x) => !x)}>{all ? t.attemptsFewer : t.attemptsAll(attempts.length)}</button>}
      <p className="muted small">{t.attemptsNote}</p>
    </section>
  );
}
