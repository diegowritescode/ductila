"use client";
/*
 * How a design is drawn: the isometric maquette or the 2D diagram. The maquette is the default; the choice is one
 * for the whole site, kept in this browser, so a level and a lesson open the same way. It never leaves the browser.
 */
import { useEffect, useState } from "react";

export type View = "2d" | "iso";
const KEY = "ductila.view.v1";
/** The lessons kept their own choice for a day (H92); it still counts until the shared one is set. */
const LESSONS_KEY = "ductila.lessonView.v1";

const isView = (x: unknown): x is View => x === "2d" || x === "iso";

/** Whether this browser can draw the maquette at all. */
export function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function useViewPref(): [View, (v: View) => void] {
  const [view, setView] = useState<View>("iso");
  useEffect(() => {
    try {
      const kept = localStorage.getItem(KEY) ?? localStorage.getItem(LESSONS_KEY);
      if (isView(kept)) setView(kept);
    } catch { /* storage can be unavailable: the default then */ }
  }, []);
  const choose = (v: View) => { setView(v); try { localStorage.setItem(KEY, v); } catch { /* the choice then lasts this page only */ } };
  return [view, choose];
}
