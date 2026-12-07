"use client";
/*
 * Progress per level. It always lives in this browser (localStorage); when the player is signed in
 * it is also saved to the server, which runs the design again and keeps its own verdict. A level is played
 * without an account too (09): what was played signed out goes to the account once the player signs in.
 */
import { useCallback, useEffect, useState } from "react";
import { passingDesign } from "./attempts";
import type { ModelDoc } from "./doc";

/**
 * `grade`: the best stars a solved level got, 1 to 3, for passing, cost and margin (ADR-024 amendment).
 * `noHints`: solved once without seeing a hint. An older copy may still hold `stars`, counted by hints: it is ignored.
 * `local`: played while signed out, and not in an account yet.
 */
export interface LevelProgress { passed: boolean; everPassed: boolean; design: ModelDoc; scenarioVersion: number; grade?: number; noHints?: boolean; local?: true }
export type Progress = Record<string, LevelProgress>;

const KEY = "ductila.progress.v1";

function readLocal(): Progress {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "{}"); return v && typeof v === "object" ? (v as Progress) : {}; } catch { return {}; }
}
function writeLocal(p: Progress): void {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage can be unavailable: progress then lasts for this visit only */ }
}

/** Signing out leaves nothing of the account's progress in this browser, which someone else may use next. */
export function clearLocalProgress(): void {
  try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
}

/** Without the mark of a level played signed out. */
function unmarked(p: LevelProgress): LevelProgress {
  const { local: _local, ...rest } = p;
  void _local;
  return rest;
}

/** Saves a design to the account. The server runs it again and keeps its own verdict (ADR-008). */
function put(scenarioId: string, design: ModelDoc, hints: number): Promise<Response> {
  return fetch("/api/progress", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenarioId, design, hints }) });
}

/** Levels being sent to the account by this page, so two lists of progress on one page do not send them twice. */
const sending = new Set<string>();

/**
 * Sends a level played signed out to the account. The server keeps the last design it gets and remembers any
 * pass, so a level solved and then broken sends its passing design first, from the attempts, then the last one.
 * True when it is settled: saved, or refused for good (a level that no longer exists). A failure to reach the
 * server leaves it for the next page.
 */
async function upload(id: string, p: LevelProgress): Promise<boolean> {
  const hints = p.noHints ? 0 : 1;
  const settled = (r: Response) => r.ok || r.status === 400 || r.status === 404;
  try {
    const passing = !p.passed && p.everPassed ? passingDesign(id, p.scenarioVersion) : null;
    if (passing && !settled(await put(id, passing, hints))) return false;
    return settled(await put(id, p.design, p.passed ? hints : 1));
  } catch { return false; }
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
        // The server's copy wins for levels it knows, except a level played signed out, which is newer and on its way
        // there. Levels only in this browser are kept.
        const merged: Progress = { ...local };
        for (const p of data.progress) {
          const mine = local[p.scenarioId];
          // Stars earned in this browser before signing in are not lost: the best of the two is kept.
          const grade = Math.max(p.grade ?? 0, mine?.grade ?? 0);
          const noHints = p.noHints || (mine?.noHints ?? false);
          const everPassed = p.everPassed || (mine?.local ? mine.everPassed : false);
          merged[p.scenarioId] = mine?.local
            ? { ...mine, everPassed, ...(grade ? { grade } : {}), ...(noHints ? { noHints } : {}) }
            : { passed: p.passed, everPassed: p.everPassed, design: p.design, scenarioVersion: p.scenarioVersion, ...(grade ? { grade } : {}), ...(noHints ? { noHints } : {}) };
        }
        setProgress(merged);
        writeLocal(merged);
        // What was played signed out goes to the account now, all of it (09), not level by level on the next run.
        for (const [id, p] of Object.entries(merged)) {
          if (!p.local || sending.has(id)) continue;
          sending.add(id);
          void upload(id, p).then((done) => {
            sending.delete(id);
            if (!done) return;
            const now = readLocal();
            if (now[id]?.local) writeLocal({ ...now, [id]: unmarked(now[id]!) });
            if (!cancelled) setProgress((prev) => (prev[id]?.local ? { ...prev, [id]: unmarked(prev[id]!) } : prev));
          });
        }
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
      const next = { ...prev, [scenarioId]: { passed, everPassed: passed || (was?.everPassed ?? false), design, scenarioVersion, ...(was?.grade ? { grade: was.grade } : {}), ...(noHints ? { noHints } : {}), ...(signedIn ? {} : { local: true as const }) } };
      writeLocal(next);
      return next;
    });
    if (signedIn) void put(scenarioId, design, hints).catch(() => {});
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
