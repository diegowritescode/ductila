"use client";
import { useEffect } from "react";
import type { Locale } from "@/lib/i18n";
import { cameFromOutside, sendRefStep } from "@/lib/refs";

/** Counts the visit of a shared exercise link (ADR-027), once the page shows. Draws nothing. */
export default function RefVisit({ from, scenario, locale }: { from: string; scenario: string; locale: Locale }) {
  useEffect(() => { if (cameFromOutside()) sendRefStep("visit", from, scenario, locale); }, [from, scenario, locale]);
  return null;
}
