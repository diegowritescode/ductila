"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CheckResult } from "@strukt/scenarios";
import type { Envelope, ReplayStatus } from "@strukt/replay";
import type { SimRequest, SimResponse } from "./sim.worker";

export interface SimState { running: boolean; result: CheckResult | null; error: string | null; replayStatus: ReplayStatus | null }

/** Sends work to the worker and keeps only the answer to the latest request. */
export function useSim(scenario: unknown) {
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  const [state, setState] = useState<SimState>({ running: false, result: null, error: null, replayStatus: null });

  useEffect(() => {
    const w = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    w.onmessage = (ev: MessageEvent<SimResponse>) => {
      if (ev.data.id !== seq.current) return;
      setState(ev.data.ok ? { running: false, result: ev.data.result, error: null, replayStatus: ev.data.replayStatus } : { running: false, result: null, error: ev.data.error, replayStatus: null });
    };
    w.onerror = (e) => setState({ running: false, result: null, error: e.message, replayStatus: null });
    return () => w.terminate();
  }, []);

  const send = useCallback((submission: unknown, replay?: Envelope, over?: unknown) => {
    if (!worker.current || !scenario) return;
    seq.current++;
    setState((s) => ({ ...s, running: true }));
    const req: SimRequest = { id: seq.current, scenario: over ?? scenario, submission, sampleUs: 100_000, ...(replay ? { replay } : {}) };
    worker.current.postMessage(req);
  }, [scenario]);

  // `over` runs this one submission on another version of the scenario: a sandbox with the faults just read from a link.
  const run = useCallback((submission: unknown, over?: unknown) => send(submission, undefined, over), [send]);
  const runReplay = useCallback((replay: Envelope) => send(replay.model, replay), [send]);
  return { ...state, run, runReplay };
}
