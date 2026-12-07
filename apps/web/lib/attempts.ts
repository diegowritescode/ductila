"use client";
/**
 * Every run the player asks for is an attempt (06, section 3): numbered, with its design, its outcome in one
 * phrase and, when it passed, its stars. It lives in this browser (localStorage), like the cases read, and
 * never leaves it.
 */
import { useCallback, useEffect, useState } from "react";
import type { BreakCause } from "@strukt/report";
import type { ModelDoc } from "./doc";

export type AttemptOutcome =
  | { kind: "pass" }
  /** Where it broke first: the component's name as it was then, and the second (one decimal, as the break note says it). */
  | { kind: "broke"; node: string; cause: BreakCause; atS: number }
  /** It missed the goal without one component that gave way first. */
  | { kind: "missed" }
  /** It broke one of the level's limits, so it did not run. */
  | { kind: "refused" }
  /** The design could not run at all. */
  | { kind: "error" };

/**
 * What the player predicted before the run (10, idea 7): the component they thought would give way first, by its
 * name then, or null for "it passes"; and whether it was right.
 */
export interface Prediction { said: string | null; right: boolean }

export interface Attempt { n: number; at: number; version: number; design: ModelDoc; outcome: AttemptOutcome; stars?: number; prediction?: Prediction }

const KEY = "ductila.attempts.v1";
/** The latest attempts kept per level. Numbering goes on past it. */
export const MAX_ATTEMPTS = 20;

type Store = Record<string, Attempt[]>;

function readAll(): Store {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "{}"); return v && typeof v === "object" && !Array.isArray(v) ? (v as Store) : {}; } catch { return {}; }
}
function writeAll(s: Store): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or unavailable: the attempts then last for this visit only */ }
}

/** The attempts of one level in this browser, oldest first. Off in the E-12 study, whose runs are not the player's. */
export function useAttempts(scenarioId: string, enabled: boolean) {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  useEffect(() => { setAttempts(enabled ? readAll()[scenarioId] ?? [] : []); }, [scenarioId, enabled]);

  /** Records a run and returns its number. */
  const add = useCallback((a: Omit<Attempt, "n" | "at">): number => {
    const all = readAll();
    const mine = all[scenarioId] ?? [];
    const n = (mine.at(-1)?.n ?? 0) + 1;
    const next = [...mine, { ...a, n, at: Date.now() }].slice(-MAX_ATTEMPTS);
    writeAll({ ...all, [scenarioId]: next });
    setAttempts(next);
    return n;
  }, [scenarioId]);

  /** The stars of an attempt that passed, measured a moment after its verdict. */
  const setStars = useCallback((n: number, stars: number) => {
    const all = readAll();
    const next = (all[scenarioId] ?? []).map((a) => (a.n === n ? { ...a, stars } : a));
    writeAll({ ...all, [scenarioId]: next });
    setAttempts(next);
  }, [scenarioId]);

  return { attempts, add, setStars };
}

/** The design of the latest attempt that passed a level's version, if this browser still keeps one. */
export function passingDesign(scenarioId: string, version: number): ModelDoc | null {
  const list = readAll()[scenarioId];
  if (!Array.isArray(list)) return null;
  return [...list].reverse().find((a) => a.version === version && a.outcome?.kind === "pass")?.design ?? null;
}

/** How many runs each level has had in this browser: the number of its latest attempt, as older ones are dropped. */
export function attemptCounts(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, list] of Object.entries(readAll())) {
    const n = Array.isArray(list) ? list.at(-1)?.n : undefined;
    if (typeof n === "number" && n > 0) out[id] = n;
  }
  return out;
}
