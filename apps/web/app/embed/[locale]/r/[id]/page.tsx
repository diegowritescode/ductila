import { headers } from "next/headers";
import { notFound } from "next/navigation";
import ReplayView from "@/components/ReplayView";
import { envelopeSchema } from "@strukt/replay";
import { isLocale } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { embedLicensed } from "@/lib/server/embed";
import { backendEnabled } from "@/lib/server/env";

export const dynamic = "force-dynamic";

/** The player for a stored replay, by its short id. */
export default async function EmbedStored({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ k?: string | string[] }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !backendEnabled || !/^[A-Za-z0-9]{6,20}$/.test(id)) notFound();
  const { pool } = await import("@/lib/server/db");
  const row = await pool().query("select envelope from replay where id = $1", [id]);
  const parsed = envelopeSchema.safeParse(row.rows[0]?.envelope);
  if (!parsed.success) notFound();
  const { k } = await searchParams;
  const licensed = embedLicensed(typeof k === "string" ? k : null, (await headers()).get("referer"));
  return <ReplayView scenarios={allScenarios()} locale={locale} stored={parsed.data} embed={{ attribution: !licensed, page: `/${locale}/r/${id}` }} />;
}
