"use client";
/*
 * Progress per level. It always lives in this browser (localStorage); when the player is signed in
 * it is also saved to the server, which runs the design again and keeps its own verdict.
 */
import { useCallback, useEffect, useState } from "react";
import type { ModelDoc } from "./doc";

/** `stars`: the best a solved level got, 1 to 3, by the hints seen before solving it (ADR-024). */
export interface LevelProgress { passed: boolean; everPassed: boolean; design: ModelDoc; scenarioVersion: number; stars?: number }
export type Progress = Record<string, LevelProgress>;

const KEY = "ductila.progress.v1";

function readLocal(): Progress {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "{}"); return v && typeof v === "object" ? (v as Progress) : {}; } catch { return {}; }
}
function writeLocal(p: Progress): void {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage can be unavailable: progress then lasts for this visit only */ }
}

export function useProgress(signedIn: boolean) {
  const [progress, setProgress] = useState<Progress>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const local = readLocal();
    setProgress(local);
    if (!signedIn) { setLoaded(true); return; }
    let cancelled = false;
    fetch("/api/progress").then((r) => (r.ok ? r.json() : null)).then((data: { progress: { scenarioId: string; scenarioVersion: number; passed: boolean; everPassed: boolean; design: ModelDoc; stars: number | null }[] } | null) => {
      if (cancelled) return;
      if (data) {
        // The server's copy wins for levels it knows; local-only levels are kept and uploaded on their next run.
        const merged: Progress = { ...local };
        for (const p of data.progress) {
          // Stars earned in this browser before signing in are not lost: the best of the two is kept.
          const stars = Math.max(p.stars ?? 0, local[p.scenarioId]?.stars ?? 0);
          merged[p.scenarioId] = { passed: p.passed, everPassed: p.everPassed, design: p.design, scenarioVersion: p.scenarioVersion, ...(stars ? { stars } : {}) };
        }
        setProgress(merged);
        writeLocal(merged);
      }
      setLoaded(true);
    }).catch(() => setLoaded(true));
    return () => { cancelled = true; };
  }, [signedIn]);

  /** `stars` only with a run that solved the level; the best one is kept. */
  const save = useCallback((scenarioId: string, scenarioVersion: number, design: ModelDoc, passed: boolean, stars?: number) => {
    setProgress((prev) => {
      const best = Math.max(prev[scenarioId]?.stars ?? 0, passed ? (stars ?? 0) : 0);
      const next = { ...prev, [scenarioId]: { passed, everPassed: passed || (prev[scenarioId]?.everPassed ?? false), design, scenarioVersion, ...(best ? { stars: best } : {}) } };
      writeLocal(next);
      return next;
    });
    if (signedIn) void fetch("/api/progress", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenarioId, design, ...(passed && stars ? { stars } : {}) }) }).catch(() => {});
  }, [signedIn]);

  return { progress, loaded, save };
}
