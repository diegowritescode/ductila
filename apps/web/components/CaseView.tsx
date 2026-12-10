"use client";
import type { Scenario, StoryCase } from "@strukt/scenarios";
import type { Messages } from "@/lib/i18n";
import CaseStory from "./CaseStory";

/**
 * The case an exercise opens with (07, section 3): the story and the situation, told in detail, before the
 * run and the diagrams. It takes the place of the workspace until the player starts, and can be read again.
 */
export default function CaseView({ kase, source, t, again, onStart }: { kase: StoryCase; source: Scenario["source"]; t: Messages; again: boolean; onStart: () => void }) {
  return (
    <section className="case" aria-labelledby="case-title">
      <CaseStory kase={kase} source={source} t={t}>
        <div className="case-actions">
          <button type="button" className="primary" onClick={onStart}>{again ? t.caseBack : t.caseStart}</button>
        </div>
      </CaseStory>
    </section>
  );
}
