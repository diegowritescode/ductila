import Link from "next/link";
import { messages, type Locale } from "@/lib/i18n";
import { pages } from "@/lib/pages";
import { site, type TrackKind } from "@/lib/site-text";

const KINDS: TrackKind[] = ["level", "incident", "challenge", "sandbox"];

/** One state of level 1 as a small drawing: clients, the API and its load. Decoration: the caption says what it is. */
function Demo({ locale, fixed }: { locale: Locale; fixed: boolean }) {
  const t = site[locale].landing.demo;
  const m = messages[locale];
  const load = fixed ? 60 : 100;
  return (
    <div className={`demo ${fixed ? "pass" : "fail"}`}>
      <div className="demo-head"><span className="eyebrow">{fixed ? t.after : t.before}</span><strong>{fixed ? m.passed : m.failed}</strong></div>
      <div className="demo-flow">
        <div className="demo-node is-client"><span className="demo-kind">{t.clients}</span><b>1.200/s</b></div>
        <svg className="demo-wire" viewBox="0 0 40 12" aria-hidden="true"><path d="M0 6h34M29 1.5L34 6l-5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <div className={`demo-node ${fixed ? "calm" : "hot"}`}>
          <span className="demo-kind">{t.api} · {t.instances(fixed ? 2 : 1)}</span>
          <span className="demo-bar"><i style={{ width: `${load}%` }} /><em>{t.load} {load} %</em></span>
          <span className="demo-queue">{t.queue} {fixed ? "0" : "↑"}</span>
        </div>
      </div>
    </div>
  );
}

/** The home page of a visitor who is not signed in: what the product is, and the way in. */
export default function Landing({ locale, counts }: { locale: Locale; counts: Record<TrackKind, number> }) {
  const m = messages[locale];
  const t = site[locale].landing;
  const text = pages[locale].home;
  return (
    <main className="landing">
      <section className="hero">
        <div className="hero-text">
          <h1>{m.tagline}</h1>
          <p className="lede">{m.intro}</p>
          <div className="cta">
            <Link className="button primary big" href={`/${locale}/register`}>{t.primary}</Link>
            <Link className="button big" href={`/${locale}/login`}>{t.secondary}</Link>
          </div>
          <p className="muted">{t.free}</p>
        </div>
        <figure className="hero-demo">
          <Demo locale={locale} fixed={false} />
          <Demo locale={locale} fixed />
          <figcaption>{t.demo.caption}. {t.demo.note}</figcaption>
        </figure>
      </section>

      <section className="how band">
        <h2>{text.howTitle}</h2>
        <ol>{text.how.map((step) => <li key={step.title}><strong>{step.title}</strong><span>{step.text}</span></li>)}</ol>
      </section>

      <section className="band">
        <h2>{t.tracksTitle}</h2>
        <p className="lede">{t.tracksLede}</p>
        <ul className="track-cards">
          {KINDS.map((k) => (
            <li key={k}>
              <span className="track-count">{t.tracks[k].count(counts[k])}</span>
              <strong>{t.tracks[k].name}</strong>
              <span>{t.tracks[k].text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="honest band">
        <h2>{text.honestTitle}</h2>
        <p>{text.honest}</p>
        <Link href={`/${locale}/model`}>{text.modelLink} →</Link>
        <Link href={`/${locale}/lab`}>{text.labLink} →</Link>
      </section>

      <section className="closing">
        <h2>{t.closingTitle}</h2>
        <p>{t.closingText}</p>
        <Link className="button primary big" href={`/${locale}/register`}>{t.primary}</Link>
      </section>
    </main>
  );
}
