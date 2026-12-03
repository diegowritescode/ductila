import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ReplayView from "@/components/ReplayView";
import { isLocale, messages } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { storedReplay } from "@/lib/server/stored";
import { pageMetadata } from "@/lib/site";

/**
 * A link preview says which level the run is of and whether it held. The page is a visitor's
 * own run, not content: it is kept out of search results.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale)) return {};
  const env = await storedReplay(id);
  const scenario = env && allScenarios().find((s) => s.id === env.scenarioId);
  if (!env || !scenario) return {};
  const t = messages[locale];
  const text = scenario.text[locale];
  return pageMetadata({ locale, path: `/r/${id}`, title: `${t.replayTitle}: ${text.title} · ${env.pass ? t.passed : t.failed}`, description: text.goal, index: false, ownImage: true });
}

export const dynamic = "force-dynamic";

/** A stored replay, by its short id. Public: anyone with the link can open it. */
export default async function StoredReplay({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const env = await storedReplay(id);
  if (!env) notFound();
  return <ReplayView scenarios={allScenarios()} locale={locale} stored={env} />;
}
