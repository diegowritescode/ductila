import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ReplayView from "@/components/ReplayView";
import { isLocale, messages } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { pages } from "@/lib/pages";
import { pageMetadata } from "@/lib/site";

// The run travels in the address fragment, which a server never sees: there is nothing here to index.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({ locale, path: "/replay", title: messages[locale].replayTitle, description: pages[locale].home.metaDescription, index: false });
}

export default async function ReplayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <ReplayView scenarios={allScenarios()} locale={locale} />;
}
