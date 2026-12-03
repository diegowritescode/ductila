/*
 * Replay envelope (ADR-008). A replay is not a recording: it is everything needed to run the
 * same thing again (scenario, submitted design, engine version) plus the fingerprint the run
 * produced, so whoever opens it can check that they are seeing the same run.
 */
import * as z from "zod";
import { ENGINE_VERSION, type Engine } from "@strukt/engine";
import { engineFor } from "@strukt/engine-archive";
import { checkSubmission, faultSchema, SANDBOX_MAX_FAULTS, withFaults, type CheckResult, type Scenario } from "@strukt/scenarios";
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
  /** Sandbox only: the faults the player injected. Any other scenario runs its own and ignores these. */
  faults: z.array(faultSchema).max(SANDBOX_MAX_FAULTS).optional(),
});

export type Envelope = z.infer<typeof envelope>;

/** Builds the envelope for a run that was just checked. Null when nothing was simulated. */
export function makeReplay(scenario: Scenario, submission: unknown, result: CheckResult): Envelope | null {
  if (!result.run) return null;
  return {
    format: REPLAY_FORMAT, engineVersion: result.engineVersion, scenarioId: scenario.id, scenarioVersion: scenario.version,
    model: submission, fingerprint: result.run.fingerprint, pass: result.pass,
    ...(scenario.kind === "sandbox" ? { faults: scenario.run.faults } : {}),
  };
}

export type ReplayStatus =
  | "verified"            // run on the engine version that made it, same scenario version, same fingerprint
  | "engineChanged"       // made with an engine version that is not in the archive: shown, but not guaranteed identical
  | "scenarioChanged"     // the scenario was revised since
  | "mismatch"            // same versions, but the fingerprint or the recorded verdict differs: tampered or a bug
  | "invalid";            // the design no longer loads or breaks the scenario's limits

export interface Verification { status: ReplayStatus; result: CheckResult }

export interface VerifyOptions {
  sampleUs?: number;
  /** The engine that made the replay, from the archive. Used only when its version is the envelope's. */
  engine?: Engine;
}

/**
 * Runs the replay again and says how far the reproduction can be trusted. Without the engine
 * that made it, a replay from another version runs on the current engine and is only shown.
 */
export function verifyReplay(env: Envelope, scenario: Scenario, start: Model, opts: VerifyOptions = {}): Verification {
  const engine = opts.engine?.version === env.engineVersion ? opts.engine : undefined;
  const result = checkSubmission(withFaults(scenario, env.faults), start, env.model, { ...(opts.sampleUs ? { sampleUs: opts.sampleUs } : {}), ...(engine ? { engine } : {}) });
  if (!result.run) return { status: "invalid", result };
  if (env.scenarioVersion !== scenario.version) return { status: "scenarioChanged", result };
  if (env.engineVersion !== result.engineVersion) return { status: "engineChanged", result };
  // The recorded verdict is checked too: a failing run must not travel labelled as a pass.
  const same = result.run.fingerprint === env.fingerprint && result.pass === env.pass;
  return { status: same ? "verified" : "mismatch", result };
}

/**
 * Verifies a replay on the engine version that made it, loaded from the archive (ADR-008):
 * a replay keeps showing the same run after the engine is updated.
 */
export async function reproduceReplay(env: Envelope, scenario: Scenario, start: Model, opts: { sampleUs?: number } = {}): Promise<Verification> {
  const engine = env.engineVersion === ENGINE_VERSION ? null : await engineFor(env.engineVersion);
  return verifyReplay(env, scenario, start, { ...opts, ...(engine ? { engine } : {}) });
}
