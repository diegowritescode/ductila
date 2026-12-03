import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Play from "@/components/Play";
import { isLocale, messages } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { pageMetadata } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale)) return {};
  const scenario = allScenarios().find((s) => s.id === id);
  if (!scenario) return {};
  const t = messages[locale];
  const text = scenario.text[locale];
  const kind = scenario.kind === "incident" ? t.incident : t.level;
  return pageMetadata({ locale, path: `/play/${id}`, title: `${text.title} (${kind} ${scenario.order})`, description: `${text.brief} ${text.goal}`.slice(0, 300) });
}

export default async function PlayPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const scenario = allScenarios().find((s) => s.id === id);
  if (!scenario) notFound();
  return <Play scenario={scenario} locale={locale} />;
}
