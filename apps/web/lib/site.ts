/* What search engines and link previews are told about each page. Server only. */
import type { Metadata } from "next";
import { LOCALES, type Locale } from "@/lib/i18n";
import { env } from "@/lib/server/env";

export const SITE_NAME = "Ductila";

/** The public address of the site, without a trailing slash. */
export const siteUrl = (): string => env.baseUrl.replace(/\/+$/, "");

/** Search engines stay out until the public launch: ALLOW_INDEXING=1 lets them in. */
export const indexingAllowed = (): boolean => process.env.ALLOW_INDEXING === "1";

const PREVIEW = { url: "/opengraph-image", width: 1200, height: 630, alt: SITE_NAME };
const OG_LOCALE: Record<Locale, string> = { en: "en_US", es: "es_ES" };

/**
 * Metadata of a page that exists in every language at /<locale><path>.
 * `index: false` marks pages that are not content: sign-in, a visitor's own replay.
 * `ownImage` marks pages that have their own link preview picture, at <page>/opengraph-image.
 */
export function pageMetadata({ locale, path, title, description, index = true, ownImage = false }: { locale: Locale; path: string; title: string; description: string; index?: boolean; ownImage?: boolean }): Metadata {
  const languages: Record<string, string> = {};
  for (const l of LOCALES) languages[l] = `/${l}${path}`;
  languages["x-default"] = `/es${path}`;
  const image = ownImage ? { ...PREVIEW, url: `/${locale}${path}/opengraph-image`, alt: title } : PREVIEW;
  return {
    title,
    description,
    alternates: { canonical: `/${locale}${path}`, languages },
    // The picture is named here: a page that sets its own Open Graph data does not inherit the site's.
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url: `/${locale}${path}`, locale: OG_LOCALE[locale], alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]), images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
    robots: index && indexingAllowed() ? { index: true, follow: true } : { index: false, follow: true },
  };
}
