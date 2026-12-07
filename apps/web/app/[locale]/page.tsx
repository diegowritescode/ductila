import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOPICS } from "@strukt/scenarios";
import Library, { type LibraryItem } from "@/components/Library";
import Landing from "@/components/landing/Landing";
import { isLocale } from "@/lib/i18n";
import { landingFigures } from "@/lib/landing-figures";
import { accentSerif, mono } from "@/lib/landing-fonts";
import { allScenarios } from "@/lib/library";
import { parseFilters } from "@/lib/library-filters";
import { pages } from "@/lib/pages";
import { backendEnabled } from "@/lib/server/env";
import { pageMetadata, SITE_NAME, siteUrl } from "@/lib/site";
import type { TrackKind } from "@/lib/site-text";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const text = pages[locale].home;
  // The home page states its whole title: the site name is already in it.
  return { ...pageMetadata({ locale, path: "", title: text.metaTitle, description: text.metaDescription }), title: { absolute: text.metaTitle } };
}

export default async function Home({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const text = pages[locale].home;
  const items: LibraryItem[] = allScenarios().map((s) => ({ id: s.id, kind: s.kind as TrackKind, order: s.order, title: s.text[locale].title, brief: s.text[locale].brief, topics: s.topics, ...(s.difficulty ? { difficulty: s.difficulty } : {}) }));
  // The library's filters come in the address, so a link opens the same list.
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === "string") query.set(k, v);
  const filters = parseFilters(query, TOPICS);
  // With accounts on, a visitor sees what the product is, and someone signed in sees what there is to play.
  // Without accounts (a local installation) everything is open.
  const signedIn = !backendEnabled || (await (await import("@/lib/server/session")).sessionEmail()) !== null;
  return (
    <>
      {signedIn ? <Library items={items} locale={locale} initial={filters} /> : <Landing locale={locale} figures={landingFigures(locale)} fontClass={`${accentSerif.variable} ${mono.variable}`} />}
      {/* What the site is, for search engines and link previews. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebApplication", name: SITE_NAME, url: `${siteUrl()}/${locale}`, inLanguage: locale, applicationCategory: "EducationalApplication", operatingSystem: "Any", description: text.metaDescription, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }).replace(/</g, "\\u003c") }} />
    </>
  );
}
