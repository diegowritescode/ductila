import Link from "next/link";
import GateLinks from "@/components/GateLinks";
import type { Scenario } from "@strukt/scenarios";
import { messages, type Locale } from "@/lib/i18n";
import { site } from "@/lib/site-text";

/** What a visitor who is not signed in sees in place of a level: what it is about, and the way in. */
export default function LevelGate({ scenario, locale }: { scenario: Scenario; locale: Locale }) {
  const t = site[locale].gate;
  const m = messages[locale];
  const text = scenario.text[locale];
  return (
    <main className="gate">
      <Link className="back" href={`/${locale}`}>← {t.back}</Link>
      <p className="eyebrow">{m.trackLabel(scenario.kind)} {scenario.order}</p>
      <h1>{text.title}</h1>
      <p className="lede">{text.brief}</p>
      <div className="card"><h2>{t.goal}</h2><p>{text.goal}</p></div>
      <div className="gate-in">
        <h2>{t.title}</h2>
        <p>{t.text}</p>
        <GateLinks locale={locale} path={`/${locale}/play/${scenario.id}`} register={t.register} signIn={t.signIn} />
      </div>
    </main>
  );
}
