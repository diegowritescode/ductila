import { notFound } from "next/navigation";
import Play from "@/components/Play";
import { isLocale, LOCALES } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => allScenarios().map((s) => ({ locale, id: s.id })));
}

export default async function PlayPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const scenario = allScenarios().find((s) => s.id === id);
  if (!scenario) notFound();
  return <Play scenario={scenario} locale={locale} />;
}
