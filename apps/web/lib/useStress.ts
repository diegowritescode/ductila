"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { StressData, StressRequest, StressResponse } from "./sim.worker";

export interface StressState { running: boolean; data: StressData | null; error: string | null }

/** How far a design that passed holds (10, idea 5), in its own worker so the climb never delays "Run". */
export function useStress(scenario: unknown) {
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  const [state, setState] = useState<StressState>({ running: false, data: null, error: null });

  useEffect(() => {
    const w = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    w.onmessage = (ev: MessageEvent<StressResponse>) => {
      if (ev.data.id !== seq.current) return;
      setState(ev.data.ok ? { running: false, data: ev.data.data, error: null } : { running: false, data: null, error: ev.data.error });
    };
    w.onerror = (e) => setState({ running: false, data: null, error: e.message });
    return () => w.terminate();
  }, []);

  const stress = useCallback((submission: unknown) => {
    if (!worker.current || !scenario) return;
    seq.current++;
    setState({ running: true, data: null, error: null });
    const req: StressRequest = { id: seq.current, stress: true, scenario, submission, sampleUs: 100_000 };
    worker.current.postMessage(req);
  }, [scenario]);

  const clear = useCallback(() => { seq.current++; setState({ running: false, data: null, error: null }); }, []);
  return { ...state, stress, clear };
}
