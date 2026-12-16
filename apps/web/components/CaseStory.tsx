import type { ReactNode } from "react";
import type { Scenario, StoryCase } from "@strukt/scenarios";
import type { Messages } from "@/lib/i18n";

/** Paragraphs of a case's body: a blank line starts a new one. */
const paragraphs = (body: string) => body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/** A paragraph that is all a quotation, as what an AI assistant answered (10, idea 13), is set apart as one. */
const quoted = (p: string) => /^[«"“].*[»"”]$/s.test(p);

/**
 * The story of a case (07, section 3): the lead, the parts, what happened in order, the player's part, what the
 * model simplifies and the source. It holds no state and no handlers: `CaseView` adds the way into the exercise,
 * given as `children`. In the wide frame (H99) the story is a main column of panels, and the rest is a side column
 * that stays in view, the player's part first; the way in comes under the story on a wide screen and after the side
 * column on a narrow one.
 */
export default function CaseStory({ kase, source, t, children }: { kase: StoryCase; source: Scenario["source"]; t: Messages; children?: ReactNode }) {
  return (
    <div className="case-grid">
      <div className="case-story">
        <p className="eyebrow" id="case-title">{t.caseTitle}</p>
        <p className="case-lead">{kase.lead}</p>
        <div className="case-parts">
          {kase.sections.map((s) => (
            <section key={s.title}>
              <h2>{s.title}</h2>
              {paragraphs(s.body).map((p, i) => (quoted(p) ? <blockquote key={i}><p>{p}</p></blockquote> : <p key={i}>{p}</p>))}
            </section>
          ))}
        </div>
      </div>
      <aside className="case-side wide-side">
        <section className="case-role">
          <h2>{t.caseRole}</h2>
          <p>{kase.role}</p>
        </section>
        {kase.timeline.length > 0 && (
          <section className="case-timeline">
            <h2>{t.caseTimeline}</h2>
            <ol>{kase.timeline.map((m, i) => <li key={i}><span className="at">{m.at}</span><span>{m.text}</span></li>)}</ol>
            {kase.clock && <p className="muted">{kase.clock}</p>}
          </section>
        )}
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
      {children}
    </div>
  );
}
