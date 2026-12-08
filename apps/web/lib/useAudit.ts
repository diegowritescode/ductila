"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AuditData, AuditRequest, AuditResponse } from "./sim.worker";

export interface AuditState { running: boolean; data: AuditData | null; error: string | null }

/** Audits a scenario in its own worker (10, idea 15): the traps and the variations take a few seconds. */
export function useAudit() {
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  const [state, setState] = useState<AuditState>({ running: false, data: null, error: null });

  useEffect(() => {
    const w = new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    w.onmessage = (ev: MessageEvent<AuditResponse>) => {
      if (ev.data.id !== seq.current) return;
      setState(ev.data.ok ? { running: false, data: ev.data.data, error: null } : { running: false, data: null, error: ev.data.error });
    };
    w.onerror = (e) => setState({ running: false, data: null, error: e.message });
    return () => w.terminate();
  }, []);

  const audit = useCallback((scenario: unknown) => {
    if (!worker.current) return;
    seq.current++;
    setState({ running: true, data: null, error: null });
    const req: AuditRequest = { id: seq.current, audit: true, scenario };
    worker.current.postMessage(req);
  }, []);

  return { ...state, audit };
}
