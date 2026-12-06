import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ConsentControls from "@/components/ConsentControls";
import { isLocale } from "@/lib/i18n";
import { pages } from "@/lib/pages";
import { env } from "@/lib/server/env";
import { pageMetadata } from "@/lib/site";
import { EVENTS, RETENTION_DAYS } from "@/lib/telemetry";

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
  return (
    <main className="home prose">
      <header><h1>{text.title}</h1><p className="lede">{text.lede}</p></header>
      {text.sections.map((s) => (
        <section key={s.title} id={s.id}>
          <h2>{s.title}</h2>
          {s.intro && <p>{s.intro}</p>}
          <ul>{s.items.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      ))}
      <section>
        <h2>{text.analyticsTitle}</h2>
        <p>{text.analyticsIntro(Math.round(RETENTION_DAYS / 30))}</p>
        {/* The list comes from the schema itself: what the page says is what the code can store. */}
        <ul id="event-list">{names.map((n) => <li key={n}><strong>{text.events[n].name}.</strong> {text.events[n].purpose}</li>)}</ul>
        <ConsentControls locale={locale} />
      </section>
      <section>
        <h2>{text.rightsTitle}</h2>
        <p>{text.rights}</p>
        {env.privacyContact !== "" && <p>{text.contact} <a href={`mailto:${env.privacyContact}`}>{env.privacyContact}</a></p>}
      </section>
      <Link href={`/${locale}`} className="back">← {pages[locale].model.back}</Link>
    </main>
  );
}
