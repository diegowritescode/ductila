import type { MetadataRoute } from "next";
import { LOCALES } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Every content page, in every language, each pointing at its translations. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const paths = ["", "/exercises", "/model", "/lab", "/privacy", ...allScenarios().map((s) => `/play/${s.id}`)];
  return paths.flatMap((path) => LOCALES.map((locale) => ({
    url: `${base}/${locale}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : path === "/model" || path === "/lab" ? 0.6 : path === "/privacy" ? 0.3 : 0.8,
    alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${base}/${l}${path}`])) },
  })));
}
