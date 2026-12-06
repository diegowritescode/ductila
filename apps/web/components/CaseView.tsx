"use client";
import type { Scenario, StoryCase } from "@strukt/scenarios";
import type { Messages } from "@/lib/i18n";

/** Paragraphs of a case's body: a blank line starts a new one. */
const paragraphs = (body: string) => body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/**
 * The case an exercise opens with (07, section 3): the story and the situation, told in detail, before the
 * run and the diagrams. It takes the place of the workspace until the player starts, and can be read again.
 */
export default function CaseView({ kase, source, t, again, onStart }: { kase: StoryCase; source: Scenario["source"]; t: Messages; again: boolean; onStart: () => void }) {
  return (
    <section className="case" aria-labelledby="case-title">
      <p className="eyebrow" id="case-title">{t.caseTitle}</p>
      <p className="case-lead">{kase.lead}</p>
      <div className="case-grid">
        <div className="case-story">
          {kase.sections.map((s) => (
            <section key={s.title}>
              <h2>{s.title}</h2>
              {paragraphs(s.body).map((p, i) => <p key={i}>{p}</p>)}
            </section>
          ))}
        </div>
        <aside className="case-side">
          {kase.timeline.length > 0 && (
            <section className="case-timeline">
              <h2>{t.caseTimeline}</h2>
              <ol>{kase.timeline.map((m, i) => <li key={i}><span className="at">{m.at}</span><span>{m.text}</span></li>)}</ol>
              {kase.clock && <p className="muted">{kase.clock}</p>}
            </section>
          )}
          <section className="case-role">
            <h2>{t.caseRole}</h2>
            <p>{kase.role}</p>
          </section>
          {kase.simplified.length > 0 && (
            <section className="case-model">
              <h2>{t.caseSimplified}</h2>
              <ul>{kase.simplified.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </section>
          )}
          {source && (
            <p className="case-source muted">
              {t.caseSource}: <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a> · {source.publisher} · {source.date}
            </p>
          )}
        </aside>
      </div>
      <div className="case-actions">
        <button type="button" className="primary" onClick={onStart}>{again ? t.caseBack : t.caseStart}</button>
      </div>
    </section>
  );
}
