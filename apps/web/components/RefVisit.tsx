"use client";
import { useEffect } from "react";
import type { Locale } from "@/lib/i18n";
import { cameFromOutside, sendRefStepOnce } from "@/lib/refs";

/** Counts the visit of a shared exercise link (ADR-027) that meets the account's door, once per tab. Draws nothing. */
export default function RefVisit({ from, scenario, locale }: { from: string; scenario: string; locale: Locale }) {
  useEffect(() => { if (cameFromOutside()) sendRefStepOnce("visit", from, scenario, locale); }, [from, scenario, locale]);
  return null;
}
