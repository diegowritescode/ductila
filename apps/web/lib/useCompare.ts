"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CompareData, CompareRequest, CompareResponse } from "./sim.worker";

export interface CompareState { running: boolean; data: CompareData | null; error: { code: string; side: "a" | "b" | null } | null }

/** How many seeds a comparison runs. Enough to tell a real difference from luck, and still quick in a browser. */
export const COMPARE_SEEDS = 5;

/** Compares two designs in its own worker, so a long comparison never delays "Run". */
export function useCompare(scenario: unknown) {
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  const [state, setState] = useState<CompareState>({ running: false, data: null, error: null });

  useEffect(() => {
    const w = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    w.onmessage = (ev: MessageEvent<CompareResponse>) => {
      if (ev.data.id !== seq.current) return;
      setState(ev.data.ok ? { running: false, data: ev.data.data, error: null } : { running: false, data: null, error: { code: ev.data.error, side: ev.data.side } });
    };
    w.onerror = (e) => setState({ running: false, data: null, error: { code: e.message, side: null } });
    return () => w.terminate();
  }, []);

  const compare = useCallback((a: unknown, b: unknown) => {
    if (!worker.current || !scenario) return;
    seq.current++;
    setState((s) => ({ ...s, running: true }));
    const req: CompareRequest = { id: seq.current, compare: true, scenario, a, b, seeds: COMPARE_SEEDS };
    worker.current.postMessage(req);
  }, [scenario]);

  const clear = useCallback(() => { seq.current++; setState({ running: false, data: null, error: null }); }, []);
  return { ...state, compare, clear };
}
