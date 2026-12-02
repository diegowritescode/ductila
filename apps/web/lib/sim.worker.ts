/* Runs submissions and replays off the main thread: one worker, no shared memory (ADR-009). */
import { checkSubmission, loadScenario, type CheckResult } from "@strukt/scenarios";
import { compile, CompileError } from "@strukt/engine";
import { loadModel } from "@strukt/model";
import { verifyReplay, type Envelope, type ReplayStatus } from "@strukt/replay";

export interface SimRequest { id: number; scenario: unknown; submission: unknown; sampleUs: number; replay?: Envelope }
export type SimResponse = { id: number; ok: true; result: CheckResult; replayStatus: ReplayStatus | null } | { id: number; ok: false; error: string };

self.onmessage = (ev: MessageEvent<SimRequest>) => {
  const { id, scenario, submission, sampleUs, replay } = ev.data;
  const post = (m: SimResponse) => (self as unknown as { postMessage(m: SimResponse): void }).postMessage(m);
  try {
    const s = loadScenario(scenario);
    if (!s.ok) return post({ id, ok: false, error: s.detail });
    if (replay) {
      const v = verifyReplay(replay, s.scenario, s.model, { sampleUs });
      return post({ id, ok: true, result: v.result, replayStatus: v.status });
    }
    // Surface compile problems (a queue without a consumer, for example) as a code the interface can translate.
    const m = loadModel(submission);
    if (m.ok) {
      try { compile(m.model); } catch (e) { if (e instanceof CompileError) return post({ id, ok: false, error: e.code }); throw e; }
    }
    post({ id, ok: true, result: checkSubmission(s.scenario, s.model, submission, { sampleUs }), replayStatus: null });
  } catch (e) {
    post({ id, ok: false, error: e instanceof Error ? e.message : String(e) });
  }
};
