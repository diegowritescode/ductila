import { notFound } from "next/navigation";
import { isLocale, messages } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { PREVIEW_SIZE, previewImage } from "@/lib/og";
import { storedReplay } from "@/lib/server/stored";

/* The picture a link to a stored run shows: which level it is of, and whether the design held. */
export const size = PREVIEW_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const env = await storedReplay(id);
  const scenario = env && allScenarios().find((s) => s.id === env.scenarioId);
  if (!env || !scenario) notFound();
  const t = messages[locale];
  const text = scenario.text[locale];
  return previewImage({
    eyebrow: `${t.replayTitle} · ${t.trackLabel(scenario.kind)} ${scenario.order}`,
    title: text.title,
    line: text.goal,
    mark: { text: env.pass ? t.passed : t.failed, tone: env.pass ? "ok" : "bad" },
  });
}
