/*
 * Replay envelope (ADR-008). A replay is not a recording: it is everything needed to run the
 * same thing again (scenario, submitted design, engine version) plus the fingerprint the run
 * produced, so whoever opens it can check that they are seeing the same run.
 */
import * as z from "zod";
import { ENGINE_VERSION } from "@strukt/engine";
import { checkSubmission, type CheckResult, type Scenario } from "@strukt/scenarios";
import type { Model } from "@strukt/model";

export const REPLAY_FORMAT = 1;

export const envelope = z.object({
  format: z.literal(REPLAY_FORMAT),
  engineVersion: z.string().min(1).max(32),
  scenarioId: z.string().min(1).max(64),
  scenarioVersion: z.number().int().positive(),
  /** The submitted design, in the model format. Validated again when the replay runs. */
  model: z.unknown(),
  /** Fingerprint of the run that was shared. */
  fingerprint: z.string().regex(/^[0-9a-f]{16}$/),
  /** Whether that run met the scenario's objective. */
  pass: z.boolean(),
});

export type Envelope = z.infer<typeof envelope>;

/** Builds the envelope for a run that was just checked. Null when nothing was simulated. */
export function makeReplay(scenario: Scenario, submission: unknown, result: CheckResult): Envelope | null {
  if (!result.run) return null;
  return {
    format: REPLAY_FORMAT, engineVersion: result.engineVersion, scenarioId: scenario.id, scenarioVersion: scenario.version,
    model: submission, fingerprint: result.run.fingerprint, pass: result.pass,
  };
}

export type ReplayStatus =
  | "verified"            // same engine, same scenario version, same fingerprint
  | "engineChanged"       // made with another engine version: shown, but not guaranteed identical
  | "scenarioChanged"     // the scenario was revised since
  | "mismatch"            // same versions, but the fingerprint or the recorded verdict differs: tampered or a bug
  | "invalid";            // the design no longer loads or breaks the scenario's limits

export interface Verification { status: ReplayStatus; result: CheckResult }

/** Runs the replay again and says how far the reproduction can be trusted. */
export function verifyReplay(env: Envelope, scenario: Scenario, start: Model, opts: { sampleUs?: number } = {}): Verification {
  const result = checkSubmission(scenario, start, env.model, opts);
  if (!result.run) return { status: "invalid", result };
  if (env.scenarioVersion !== scenario.version) return { status: "scenarioChanged", result };
  if (env.engineVersion !== ENGINE_VERSION) return { status: "engineChanged", result };
  // The recorded verdict is checked too: a failing run must not travel labelled as a pass.
  const same = result.run.fingerprint === env.fingerprint && result.pass === env.pass;
  return { status: same ? "verified" : "mismatch", result };
}
