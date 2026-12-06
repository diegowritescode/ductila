"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CheckResult, Grade } from "@strukt/scenarios";
import type { Envelope, ReplayStatus } from "@strukt/replay";
import type { GradeResponse, SimRequest, SimResponse } from "./sim.worker";

/** `grade`: the stars of the latest result when it passed and grading was asked for; `grading` while they are measured. */
export interface SimState { running: boolean; result: CheckResult | null; error: string | null; replayStatus: ReplayStatus | null; grade: Grade | null; grading: boolean }

const IDLE: SimState = { running: false, result: null, error: null, replayStatus: null, grade: null, grading: false };

/**
 * Sends work to the worker and keeps only the answer to the latest request. With `grade`, a run that passes
 * is also graded against the level's reference (cost and margin), which arrives a moment after the result.
 */
export function useSim(scenario: unknown, opts: { grade?: boolean } = {}) {
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  const [state, setState] = useState<SimState>(IDLE);
  // Read by the worker's answer handler, which is set up once.
  const gradeRef = useRef(opts.grade ?? false);
  gradeRef.current = opts.grade ?? false;

  useEffect(() => {
    const w = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    w.onmessage = (ev: MessageEvent<SimResponse | GradeResponse>) => {
      const data = ev.data;
      if (data.id !== seq.current) return;
      if ("grade" in data) return setState((s) => ({ ...s, grade: data.grade, grading: false }));
      setState(data.ok
        ? { running: false, result: data.result, error: null, replayStatus: data.replayStatus, grade: null, grading: gradeRef.current && data.result.pass && data.replayStatus === null }
        : { ...IDLE, error: data.error });
    };
    w.onerror = (e) => setState({ ...IDLE, error: e.message });
    return () => w.terminate();
  }, []);

  const send = useCallback((submission: unknown, replay?: Envelope, over?: unknown) => {
    if (!worker.current || !scenario) return;
    seq.current++;
    setState((s) => ({ ...s, running: true }));
    const req: SimRequest = { id: seq.current, scenario: over ?? scenario, submission, sampleUs: 100_000, ...(replay ? { replay } : { grade: gradeRef.current }) };
    worker.current.postMessage(req);
  }, [scenario]);

  // `over` runs this one submission on another version of the scenario: a sandbox with the faults just read from a link.
  const run = useCallback((submission: unknown, over?: unknown) => send(submission, undefined, over), [send]);
  const runReplay = useCallback((replay: Envelope) => send(replay.model, replay), [send]);
  return { ...state, run, runReplay };
}
