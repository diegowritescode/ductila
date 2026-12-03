import { headers } from "next/headers";
import { notFound } from "next/navigation";
import ReplayView from "@/components/ReplayView";
import { isLocale } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { embedLicensed } from "@/lib/server/embed";
import { storedReplay } from "@/lib/server/stored";

export const dynamic = "force-dynamic";

/** The player for a stored replay, by its short id. */
export default async function EmbedStored({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ k?: string | string[] }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const stored = await storedReplay(id);
  if (!stored) notFound();
  const { k } = await searchParams;
  const licensed = embedLicensed(typeof k === "string" ? k : null, (await headers()).get("referer"));
  return <ReplayView scenarios={allScenarios()} locale={locale} stored={stored} embed={{ attribution: !licensed, page: `/${locale}/r/${id}` }} />;
}
