import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Board, { type BoardItem } from "@/components/Board";
import Landing from "@/components/landing/Landing";
import { isLocale } from "@/lib/i18n";
import { landingFigures } from "@/lib/landing-figures";
import { accentSerif, mono } from "@/lib/landing-fonts";
import { allScenarios } from "@/lib/library";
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

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const text = pages[locale].home;
  const items: BoardItem[] = allScenarios().map((s) => ({ id: s.id, kind: s.kind as TrackKind, order: s.order, title: s.text[locale].title, brief: s.text[locale].brief }));
  // With accounts on, a visitor sees what the product is, and someone signed in sees what there is to play.
  // Without accounts (a local installation) everything is open.
  const signedIn = !backendEnabled || (await (await import("@/lib/server/session")).sessionEmail()) !== null;
  return (
    <>
      {signedIn ? <Board items={items} locale={locale} /> : <Landing locale={locale} figures={landingFigures(locale)} fontClass={`${accentSerif.variable} ${mono.variable}`} />}
      {/* What the site is, for search engines and link previews. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebApplication", name: SITE_NAME, url: `${siteUrl()}/${locale}`, inLanguage: locale, applicationCategory: "EducationalApplication", operatingSystem: "Any", description: text.metaDescription, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }).replace(/</g, "\\u003c") }} />
    </>
  );
}
