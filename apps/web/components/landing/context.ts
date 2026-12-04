"use client";
import { createContext, useContext } from "react";
import type { Locale } from "@/lib/i18n";
import type { LandingText } from "./text";
import type { LandingFigures } from "./types";

export interface LandingCtx { locale: Locale; t: LandingText; f: LandingFigures; fmt: (n: number, digits?: number) => string }
export const LandingContext = createContext<LandingCtx | null>(null);

/** The page's words, figures and number format, for every part of the landing page. */
export function useLanding(): LandingCtx {
  const c = useContext(LandingContext);
  if (!c) throw new Error("useLanding outside the landing page");
  return c;
}
