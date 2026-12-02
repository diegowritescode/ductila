"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CheckResult } from "@strukt/scenarios";
import type { SimRequest, SimResponse } from "./sim.worker";

export interface SimState { running: boolean; result: CheckResult | null; error: string | null }

/** Sends a submission to the worker and keeps only the answer to the latest request. */
export function useSim(scenario: unknown) {
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  const [state, setState] = useState<SimState>({ running: false, result: null, error: null });

  useEffect(() => {
    const w = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    w.onmessage = (ev: MessageEvent<SimResponse>) => {
      if (ev.data.id !== seq.current) return;
      setState(ev.data.ok ? { running: false, result: ev.data.result, error: null } : { running: false, result: null, error: ev.data.error });
    };
    w.onerror = (e) => setState({ running: false, result: null, error: e.message });
    return () => w.terminate();
  }, []);

  const run = useCallback((submission: unknown) => {
    if (!worker.current) return;
    seq.current++;
    setState((s) => ({ ...s, running: true }));
    const req: SimRequest = { id: seq.current, scenario, submission, sampleUs: 100_000 };
    worker.current.postMessage(req);
  }, [scenario]);

  return { ...state, run };
}
