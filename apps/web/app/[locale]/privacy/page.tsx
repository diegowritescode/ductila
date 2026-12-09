import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ConsentControls from "@/components/ConsentControls";
import { isLocale } from "@/lib/i18n";
import { pages } from "@/lib/pages";
import { env } from "@/lib/server/env";
import { pageMetadata } from "@/lib/site";
import { EVENTS, RETENTION_DAYS } from "@/lib/telemetry";
import { site } from "@/lib/site-text";
import Toc from "@/components/Toc";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const text = pages[locale].privacy;
  return pageMetadata({ locale, path: "/privacy", title: text.title, description: text.metaDescription });
}

/** What data the site keeps, why, for how long, and how to change the answer about analytics. */
export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const text = pages[locale].privacy;
  const names = Object.keys(EVENTS) as (keyof typeof EVENTS)[];
  const owner = env.privacyOwner;
  // A section with no id of its own gets one from its place, for the list of sections.
  const sectionId = (s: { id?: string }, i: number) => s.id ?? `part-${i + 1}`;
  const toc = [
    ...(owner.name !== "" ? [{ id: "owner", label: text.ownerTitle }] : []),
    ...text.sections.map((s, i) => ({ id: sectionId(s, i), label: s.title })),
    { id: "analytics", label: text.analyticsTitle },
    { id: "rights", label: text.rightsTitle },
  ];
  // The wide frame (H98): the sections in the main column; beside them, a column that stays in view with every section.
  return (
    <main className="wide prose reading reading-cols privacy-page">
      <header className="wide-head"><h1>{text.title}</h1><p className="lede">{text.lede}</p></header>
      <div className="wide-grid">
        <div className="wide-main">
          {owner.name !== "" && (
            <section id="owner">
              <h2>{text.ownerTitle}</h2>
              <p>{text.ownerIntro}</p>
              <ul>
                {(["name", "city", "address", "phone"] as const).filter((f) => owner[f] !== "").map((f) => <li key={f}><strong>{text.ownerFields[f]}:</strong> {owner[f]}</li>)}
                {env.privacyContact !== "" && <li><strong>{text.ownerFields.email}:</strong> <a href={`mailto:${env.privacyContact}`}>{env.privacyContact}</a></li>}
              </ul>
            </section>
          )}
          {text.sections.map((s, i) => (
            <section key={s.title} id={sectionId(s, i)}>
              <h2>{s.title}</h2>
              {s.intro && <p>{s.intro}</p>}
              <ul>{s.items.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
          ))}
          <section id="analytics">
            <h2>{text.analyticsTitle}</h2>
            <p>{text.analyticsIntro(Math.round(RETENTION_DAYS / 30))}</p>
            {/* The list comes from the schema itself: what the page says is what the code can store. */}
            <ul id="event-list">{names.map((n) => <li key={n}><strong>{text.events[n].name}.</strong> {text.events[n].purpose}</li>)}</ul>
            <ConsentControls locale={locale} />
          </section>
          <section id="rights">
            <h2>{text.rightsTitle}</h2>
            <p>{text.rights}</p>
            {env.privacyContact !== "" && <p>{text.contact} <a href={`mailto:${env.privacyContact}`}>{env.privacyContact}</a></p>}
            <ul>{text.procedure.map((item) => <li key={item}>{item}</li>)}</ul>
            <p className="muted">{text.effective}</p>
          </section>
        </div>
        <aside className="wide-side">
          <Toc title={site[locale].frame.toc} items={toc} />
          <Link href={`/${locale}`} className="back">← {pages[locale].model.back}</Link>
        </aside>
      </div>
    </main>
  );
}
