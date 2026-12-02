/* Runs submissions off the main thread: one worker, no shared memory (ADR-009). */
import { checkSubmission, loadScenario, type CheckResult } from "@strukt/scenarios";
import { compile, CompileError } from "@strukt/engine";
import { loadModel } from "@strukt/model";

export interface SimRequest { id: number; scenario: unknown; submission: unknown; sampleUs: number }
export type SimResponse = { id: number; ok: true; result: CheckResult } | { id: number; ok: false; error: string };

self.onmessage = (ev: MessageEvent<SimRequest>) => {
  const { id, scenario, submission, sampleUs } = ev.data;
  const post = (m: SimResponse) => (self as unknown as { postMessage(m: SimResponse): void }).postMessage(m);
  try {
    const s = loadScenario(scenario);
    if (!s.ok) return post({ id, ok: false, error: s.detail });
    // Surface compile problems (a queue without a consumer, for example) as a code the interface can translate.
    const m = loadModel(submission);
    if (m.ok) {
      try { compile(m.model); } catch (e) { if (e instanceof CompileError) return post({ id, ok: false, error: e.code }); throw e; }
    }
    post({ id, ok: true, result: checkSubmission(s.scenario, s.model, submission, { sampleUs }) });
  } catch (e) {
    post({ id, ok: false, error: e instanceof Error ? e.message : String(e) });
  }
};
