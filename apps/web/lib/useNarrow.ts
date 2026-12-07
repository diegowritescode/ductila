"use client";
import { useSyncExternalStore } from "react";

/** A phone-width screen: the lessons and the exercises lay the diagram out in a column there. */
export const NARROW = "(max-width: 600px)";
const subscribe = (on: () => void) => { const m = window.matchMedia(NARROW); m.addEventListener("change", on); return () => m.removeEventListener("change", on); };

/** Whether the screen is phone-width now. False while the server renders. */
export function useNarrow(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(NARROW).matches, () => false);
}
