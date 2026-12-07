import Link from "next/link";
import GateLinks from "@/components/GateLinks";
import RefVisit from "@/components/RefVisit";
import CaseSeen from "@/components/CaseSeen";
import CaseStory from "@/components/CaseStory";
import type { Scenario } from "@strukt/scenarios";
import { messages, type Locale } from "@/lib/i18n";
import { site } from "@/lib/site-text";

/**
 * What a visitor who is not signed in sees in place of a level: what it is about, and the way in. An exercise
 * with a case tells it whole here, so the story of an incident can be read and shared without an account.
 * `from` is the place a shared link names (ADR-027): the visit is counted, and signing in keeps it. `before` are the
 * lessons that lead here (08): open to anyone, so whoever arrives from a clip can learn first, or play at once.
 */
export default function LevelGate({ scenario, locale, before = [], from = null }: { scenario: Scenario; locale: Locale; before?: { href: string; label: string; title: string }[]; from?: string | null }) {
  const t = site[locale].gate;
  const m = messages[locale];
  const text = scenario.text[locale];
  const kase = text.case;
  return (
    <main className={kase ? "gate with-case" : "gate"}>
      <Link className="back" href={`/${locale}`}>← {t.back}</Link>
      <p className="eyebrow">{m.trackLabel(scenario.kind)} {scenario.order}</p>
      <h1>{text.title}</h1>
      {kase ? (
        <section className="case" aria-labelledby="case-title"><CaseStory kase={kase} source={scenario.source} t={m} /><CaseSeen id={scenario.id} /></section>
      ) : <p className="lede">{text.brief}</p>}
      <div className="card"><h2>{t.goal}</h2><p>{text.goal}</p></div>
      {before.length > 0 && (
        <div className="card gate-before">
          <h2>{t.beforeTitle}</h2>
          <p>{t.beforeText}</p>
          <ul>{before.map((b) => <li key={b.href}><Link href={b.href}>{b.label}: {b.title}</Link></li>)}</ul>
        </div>
      )}
      <div className="gate-in">
        <h2>{t.title}</h2>
        <p>{t.text}</p>
        <GateLinks locale={locale} path={`/${locale}/play/${scenario.id}${from ? `?ref=${from}` : ""}`} register={t.register} signIn={t.signIn} />
      </div>
      {from && <RefVisit from={from} scenario={scenario.id} locale={locale} />}
    </main>
  );
}
