"use client";
/*
 * Progress per level. It always lives in this browser (localStorage); when the player is signed in
 * it is also saved to the server, which runs the design again and keeps its own verdict.
 */
import { useCallback, useEffect, useState } from "react";
import type { ModelDoc } from "./doc";

/**
 * `grade`: the best stars a solved level got, 1 to 3, for passing, cost and margin (ADR-024 amendment).
 * `noHints`: solved once without seeing a hint. An older copy may still hold `stars`, counted by hints: it is ignored.
 */
export interface LevelProgress { passed: boolean; everPassed: boolean; design: ModelDoc; scenarioVersion: number; grade?: number; noHints?: boolean }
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
    fetch("/api/progress").then((r) => (r.ok ? r.json() : null)).then((data: { progress: { scenarioId: string; scenarioVersion: number; passed: boolean; everPassed: boolean; design: ModelDoc; grade: number | null; noHints: boolean }[] } | null) => {
      if (cancelled) return;
      if (data) {
        // The server's copy wins for levels it knows; local-only levels are kept and uploaded on their next run.
        const merged: Progress = { ...local };
        for (const p of data.progress) {
          // Stars earned in this browser before signing in are not lost: the best of the two is kept.
          const grade = Math.max(p.grade ?? 0, local[p.scenarioId]?.grade ?? 0);
          const noHints = p.noHints || (local[p.scenarioId]?.noHints ?? false);
          merged[p.scenarioId] = { passed: p.passed, everPassed: p.everPassed, design: p.design, scenarioVersion: p.scenarioVersion, ...(grade ? { grade } : {}), ...(noHints ? { noHints } : {}) };
        }
        setProgress(merged);
        writeLocal(merged);
      }
      setLoaded(true);
    }).catch(() => setLoaded(true));
    return () => { cancelled = true; };
  }, [signedIn]);

  /**
   * Saves a run's design and result. `hints`: how many the player saw before it. The server runs the design
   * again and grades it on its own; this browser keeps the grade it measured with `noteGrade`.
   */
  const save = useCallback((scenarioId: string, scenarioVersion: number, design: ModelDoc, passed: boolean, hints: number) => {
    setProgress((prev) => {
      const was = prev[scenarioId];
      const noHints = (was?.noHints ?? false) || (passed && hints === 0);
      const next = { ...prev, [scenarioId]: { passed, everPassed: passed || (was?.everPassed ?? false), design, scenarioVersion, ...(was?.grade ? { grade: was.grade } : {}), ...(noHints ? { noHints } : {}) } };
      writeLocal(next);
      return next;
    });
    if (signedIn) void fetch("/api/progress", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenarioId, design, hints }) }).catch(() => {});
  }, [signedIn]);

  /** The stars of a design that passed, once measured: the best ones are kept. */
  const noteGrade = useCallback((scenarioId: string, grade: number) => {
    setProgress((prev) => {
      const was = prev[scenarioId];
      if (!was || (was.grade ?? 0) >= grade) return prev;
      const next = { ...prev, [scenarioId]: { ...was, grade } };
      writeLocal(next);
      return next;
    });
  }, []);

  return { progress, loaded, save, noteGrade };
}
