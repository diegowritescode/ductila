import { notFound } from "next/navigation";
import ReplayView from "@/components/ReplayView";
import { isLocale } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";

export default async function ReplayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <ReplayView scenarios={allScenarios()} locale={locale} />;
}
