"use client";
import { useEffect, useState } from "react";
import type { Fault, RunResult } from "@strukt/engine";
import type { RunRequest, RunResponse } from "./sim.worker";

export interface RunSpec { model: unknown; seed: number; endUs: number; sampleUs: number; faults?: Fault[] }

/**
 * Runs a fixed list of models once, off the main thread, and returns their results in the same
 * order. `key` names the list: a new key runs it again.
 */
export function useRuns(key: string, specs: RunSpec[]): { runs: RunResult[] | null; error: string | null } {
  const [state, setState] = useState<{ key: string; runs: RunResult[] | null; error: string | null }>({ key: "", runs: null, error: null });

  useEffect(() => {
    const worker = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    const runs: (RunResult | undefined)[] = new Array(specs.length);
    let done = 0;
    worker.onmessage = (ev: MessageEvent<RunResponse>) => {
      if (!ev.data.ok) { setState({ key, runs: null, error: ev.data.error }); return; }
      runs[ev.data.id] = ev.data.run;
      if (++done === specs.length) setState({ key, runs: runs as RunResult[], error: null });
    };
    worker.onerror = (e) => setState({ key, runs: null, error: e.message });
    specs.forEach((s, id) => worker.postMessage({ id, runModel: true, ...s } satisfies RunRequest));
    return () => worker.terminate();
    // The key stands for the specs: callers pass a new key when the list changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return state.key === key ? { runs: state.runs, error: state.error } : { runs: null, error: null };
}
