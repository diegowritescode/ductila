import { notFound } from "next/navigation";
import ReplayView from "@/components/ReplayView";
import { envelopeSchema } from "@strukt/replay";
import { isLocale } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { backendEnabled } from "@/lib/server/env";

export const dynamic = "force-dynamic";

/** A stored replay, by its short id. Public: anyone with the link can open it. */
export default async function StoredReplay({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !backendEnabled || !/^[A-Za-z0-9]{6,20}$/.test(id)) notFound();
  const { pool } = await import("@/lib/server/db");
  const row = await pool().query("select envelope from replay where id = $1", [id]);
  const parsed = envelopeSchema.safeParse(row.rows[0]?.envelope);
  if (!parsed.success) notFound();
  return <ReplayView scenarios={allScenarios()} locale={locale} stored={parsed.data} />;
}
