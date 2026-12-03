import { headers } from "next/headers";
import { notFound } from "next/navigation";
import ReplayView from "@/components/ReplayView";
import { isLocale } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { embedLicensed } from "@/lib/server/embed";

export const dynamic = "force-dynamic";

/** The player for a replay that travels in the address fragment. */
export default async function EmbedLink({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ k?: string | string[] }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { k } = await searchParams;
  const licensed = embedLicensed(typeof k === "string" ? k : null, (await headers()).get("referer"));
  return <ReplayView scenarios={allScenarios()} locale={locale} embed={{ attribution: !licensed }} />;
}
