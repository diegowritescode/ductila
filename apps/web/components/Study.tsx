"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Scenario } from "@strukt/scenarios";
import { messages, type Locale } from "@/lib/i18n";
import type { Lesson, Version } from "@/lib/lessons";
import { EXPERIENCE, PREFERENCES, QUIZ, STUDY_ID, STUDY_RETENTION_MONTHS, type Experience, type Part, type Preference } from "@/lib/study";
import LessonPlayer from "./LessonPlayer";
import Play from "./Play";

type Stage = "intro" | "lesson" | "quiz" | "level" | "preference" | "done";
const PART_OF: Partial<Record<Stage, number>> = { lesson: 0, quiz: 1, level: 2, preference: 3 };
interface Session { token: string; code: string; version: Version; stage: Stage }
/** The session lives in this browser, so a reload goes on where it was. */
const KEY = `ductila.study.${STUDY_ID}.v1`;

/**
 * The E-12 study, one part after the other (ADR-025): consent and experience, lesson 1 in the version the
 * server assigns, three questions, the level, and which style the person would rather learn with. Each
 * part is saved when it ends; the end gives a code to have the answers deleted.
 */
export default function Study({ locale, lesson, level, contact }: { locale: Locale; lesson: Lesson; level: Scenario; contact: string }) {
  const t = messages[locale];
  const S = t.study;
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Session | null; if (v?.token) setSession(v); } catch { /* a fresh start */ }
    setReady(true);
  }, []);
  const keep = (s: Session | null) => {
    setSession(s);
    try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch { /* the session then lasts for this visit */ }
  };

  // Saving a part. A failure keeps the person where they are, with a button to try again.
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const retry = useRef<() => void>(() => {});
  const send = async (part: Part, data: unknown, then: Stage) => {
    if (!session) return;
    retry.current = () => void send(part, data, then);
    setBusy(true); setFailed(false);
    try {
      const res = await fetch("/api/study", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: session.token, part, data }) });
      // Deleted on request, or past its retention: start over. Finished in another tab: show the end.
      if (res.status === 404) keep(null);
      else if (res.ok || res.status === 409) { keep({ ...session, stage: res.ok ? then : "done" }); window.scrollTo({ top: 0 }); }
      else setFailed(true);
    } catch { setFailed(true); }
    setBusy(false);
  };

  // Each part's clock starts when it is shown.
  const stage: Stage = session?.stage ?? "intro";
  const since = useRef(0);
  useEffect(() => { since.current = Date.now(); }, [stage]);
  const seconds = () => Math.round((Date.now() - since.current) / 1000);
  const predictions = useRef<{ step: string; choice: string; ms: number }[]>([]);

  if (!ready) return <main className="home prose study" />;

  const part = PART_OF[stage];
  const bar = part !== undefined && (
    <div className="study-bar" role="status">
      <span>{S.partOf(part + 1, S.parts.length, S.parts[part]!)}</span>
      {busy && <span className="muted">{S.saving}</span>}
      {failed && <span className="bad">{S.failed} <button type="button" onClick={() => retry.current()}>{S.retry}</button></span>}
    </div>
  );

  if (stage === "lesson") return (
    <>
      {bar}
      <LessonPlayer lesson={lesson} locale={locale} practiceLevel={level.order} version={session!.version} study={{
        finishLabel: S.lessonNext,
        onAnswer: (a) => { predictions.current = [...predictions.current.filter((p) => p.step !== a.step), a]; },
        onFinish: (shown) => void send("lesson", { rendered: shown, answers: predictions.current, seconds: seconds() }, "quiz"),
      }} />
    </>
  );
  if (stage === "level") return (
    <>
      {bar}
      <Play scenario={level} locale={locale} study={{
        continueLabel: S.levelContinue, giveUpLabel: S.giveUp,
        onEnd: (r) => void send("transfer", r, "preference"),
      }} />
    </>
  );

  return (
    <>
      {bar}
      <main className="home prose study">
        {stage === "intro" && <Intro locale={locale} onStarted={(s) => keep({ ...s, stage: "lesson" })} />}
        {stage === "quiz" && <Quiz locale={locale} busy={busy} onSend={(answers) => void send("quiz", { answers, seconds: seconds() }, "level")} />}
        {stage === "preference" && (
          <section>
            <h1>{S.prefTitle}</h1>
            <p className="lede">{S.prefQuestion}</p>
            <div className="study-pref">
              {/* The same moment of the lesson in both versions: the end of the calm day, from the same run. */}
              <figure><img src={`/study/e12-2d-${locale}.jpg`} width={702} height={380} alt={S.prefAlt2d} /><figcaption>{S.pref["2d"]}</figcaption></figure>
              <figure><img src={`/study/e12-city-${locale}.jpg`} width={702} height={380} alt={S.prefAltCity} /><figcaption>{S.pref.city}</figcaption></figure>
            </div>
            <div className="cta">
              {PREFERENCES.map((p: Preference) => <button key={p} type="button" className={p === "same" ? "big" : "primary big"} disabled={busy} onClick={() => void send("preference", p, "done")}>{S.pref[p]}</button>)}
            </div>
          </section>
        )}
        {stage === "done" && (
          <section>
            <h1>{S.doneTitle}</h1>
            <p className="lede">{S.doneBody}</p>
            <p className="study-code"><span className="eyebrow">{S.codeLabel}</span><strong id="study-code">{session!.code}</strong></p>
            <p>{S.codeNote(contact)}</p>
            <div className="cta"><Link className="button" href={`/${locale}`}>{S.explore}</Link></div>
          </section>
        )}
      </main>
    </>
  );
}

/** What the study is, what it records, and the two yeses it needs before anything is stored. */
function Intro({ locale, onStarted }: { locale: Locale; onStarted: (s: Omit<Session, "stage">) => void }) {
  const S = messages[locale].study;
  const [experience, setExperience] = useState<Experience | null>(null);
  const [usedBefore, setUsedBefore] = useState<boolean | null>(null);
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const start = async () => {
    setBusy(true); setFailed(false);
    try {
      const res = await fetch("/api/study", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ study: STUDY_ID, consent, adult, experience, usedBefore, locale }) });
      if (res.ok) { onStarted((await res.json()) as Omit<Session, "stage">); return; }
    } catch { /* below */ }
    setFailed(true); setBusy(false);
  };
  return (
    <section>
      <h1>{S.title}</h1>
      <p className="lede">{S.lede}</p>
      <ol>{S.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <p className="muted">{S.device}</p>
      <h2>{S.recordedTitle}</h2>
      <p>{S.recorded}</p>
      <p>{S.notRecorded}</p>
      <p>{S.retention(STUDY_RETENTION_MONTHS)}</p>
      <fieldset className="study-choices">
        <legend>{S.experienceLabel}</legend>
        {EXPERIENCE.map((e) => (
          <label key={e}><input type="radio" name="experience" value={e} checked={experience === e} onChange={() => setExperience(e)} /> {S.experience[e]}</label>
        ))}
      </fieldset>
      <fieldset className="study-choices">
        <legend>{S.usedBeforeLabel}</legend>
        {([false, true] as const).map((v) => (
          <label key={String(v)}><input type="radio" name="used-before" checked={usedBefore === v} onChange={() => setUsedBefore(v)} /> {S.usedBefore[v ? "yes" : "no"]}</label>
        ))}
      </fieldset>
      <label className="study-check"><input id="study-adult" type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} /> {S.adult}</label>
      <label className="study-check"><input id="study-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> {S.consent}</label>
      {failed && <p className="bad" role="alert">{S.failed}</p>}
      <div className="cta"><button type="button" className="primary big" disabled={!experience || usedBefore === null || !adult || !consent || busy} onClick={() => void start()}>{busy ? S.starting : S.start}</button></div>
    </section>
  );
}

/** The three questions on one page, with no answer shown: they measure the lesson, not teach. */
function Quiz({ locale, busy, onSend }: { locale: Locale; busy: boolean; onSend: (answers: Record<string, string>) => void }) {
  const S = messages[locale].study;
  const [answers, setAnswers] = useState<Record<string, string>>({});
  return (
    <section>
      <h1>{S.quizTitle}</h1>
      <p className="lede">{S.quizIntro}</p>
      {QUIZ.map((q, i) => (
        <fieldset key={q.id} className="study-choices" id={`quiz-${q.id}`}>
          <legend>{i + 1}. {q.question[locale]}</legend>
          {q.choices.map((c) => (
            <label key={c.id}><input type="radio" name={`quiz-${q.id}`} value={c.id} checked={answers[q.id] === c.id} onChange={() => setAnswers((a) => ({ ...a, [q.id]: c.id }))} /> {c.text[locale]}</label>
          ))}
        </fieldset>
      ))}
      <div className="cta"><button type="button" className="primary big" disabled={busy || Object.keys(answers).length < QUIZ.length} onClick={() => onSend(answers)}>{S.quizSend}</button></div>
    </section>
  );
}
