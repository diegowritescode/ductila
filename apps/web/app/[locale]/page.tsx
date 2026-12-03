import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LevelList from "@/components/LevelList";
import { isLocale, messages } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { pages } from "@/lib/pages";
import { pageMetadata, SITE_NAME, siteUrl } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const text = pages[locale].home;
  // The home page states its whole title: the site name is already in it.
  return { ...pageMetadata({ locale, path: "", title: text.metaTitle, description: text.metaDescription }), title: { absolute: text.metaTitle } };
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = messages[locale];
  const text = pages[locale].home;
  const all = allScenarios();
  const items = (kind: string) => all.filter((s) => s.kind === kind).map((s) => ({ id: s.id, order: s.order, title: s.text[locale].title, brief: s.text[locale].brief }));
  return (
    <main className="home">
      <header>
        <h1>{t.tagline}</h1>
        <p className="lede">{t.intro}</p>
      </header>
      <LevelList locale={locale} title={t.levels} items={items("level")} />
      <LevelList locale={locale} title={t.incidents} note={t.incidentsNote} items={items("incident")} />
      <LevelList locale={locale} title={t.challenges} note={t.challengesNote} items={items("challenge")} />
      <LevelList locale={locale} title={t.sandbox} note={t.sandboxNote} items={items("sandbox")} free />
      <section className="how">
        <h2>{text.howTitle}</h2>
        <ol>{text.how.map((step) => <li key={step.title}><strong>{step.title}</strong><span>{step.text}</span></li>)}</ol>
      </section>
      <section className="honest">
        <h2>{text.honestTitle}</h2>
        <p>{text.honest}</p>
        <Link href={`/${locale}/model`}>{text.modelLink} →</Link>
        <Link href={`/${locale}/lab`}>{text.labLink} →</Link>
      </section>
      {/* What the site is, for search engines and link previews. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebApplication", name: SITE_NAME, url: `${siteUrl()}/${locale}`, inLanguage: locale, applicationCategory: "EducationalApplication", operatingSystem: "Any", description: text.metaDescription, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }).replace(/</g, "\\u003c") }} />
    </main>
  );
}
