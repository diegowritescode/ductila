import { notFound } from "next/navigation";
import { isLocale, messages } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { PREVIEW_SIZE, previewImage } from "@/lib/og";

/* The picture a link to a level shows: which level it is and what it asks for. */
export const size = PREVIEW_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const scenario = allScenarios().find((s) => s.id === id);
  if (!isLocale(locale) || !scenario) notFound();
  const text = scenario.text[locale];
  return previewImage({ eyebrow: `${messages[locale].trackLabel(scenario.kind)} ${scenario.order}`, title: text.title, line: text.goal });
}
