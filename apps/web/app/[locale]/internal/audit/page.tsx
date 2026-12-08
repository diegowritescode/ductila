import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AuditView from "@/components/AuditView";
import { isLocale } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { internalTools } from "@/lib/server/env";

// Whether it opens is read when it is asked for, not when the site is built.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Scenario audit", robots: { index: false, follow: false } };

/** The scenario audit (10, idea 15): internal, closed on a production server unless DUCTILA_INTERNAL_TOOLS=1. */
export default async function AuditPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale) || !internalTools()) notFound();
  return <AuditView scenarios={allScenarios()} />;
}
