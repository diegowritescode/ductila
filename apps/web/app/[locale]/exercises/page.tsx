import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOPICS } from "@strukt/scenarios";
import Library, { type LibraryItem } from "@/components/Library";
import { isLocale } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { parseFilters } from "@/lib/library-filters";
import { pages } from "@/lib/pages";
import { pageMetadata } from "@/lib/site";
import { site, type TrackKind } from "@/lib/site-text";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const text = pages[locale].home;
  return pageMetadata({ locale, path: "/exercises", title: site[locale].nav.levels, description: text.metaDescription });
}

export default async function ExercisesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const items: LibraryItem[] = allScenarios().map((s) => ({ id: s.id, kind: s.kind as TrackKind, order: s.order, title: s.text[locale].title, brief: s.text[locale].brief, topics: s.topics, ...(s.difficulty ? { difficulty: s.difficulty } : {}) }));
  // The library's filters come in the address, so a link opens the same list.
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === "string") query.set(k, v);
  const filters = parseFilters(query, TOPICS);
  // Everything there is to play, with filters (06, section 6). The path (08) is the home page; this is the other order.
  return <Library items={items} locale={locale} initial={filters} />;
}
