import { describe, expect, it } from "vitest";
import { LIBRARY, checkSubmission, loadScenario, solutionDocument } from "@strukt/scenarios";
import { ENGINE_VERSION } from "@strukt/engine";
import { decodeReplay, encodeReplay, makeReplay, reproduceReplay, verifyReplay, MAX_ENCODED_CHARS, type Envelope } from "./index.ts";

const loaded = loadScenario(LIBRARY[2]);
if (!loaded.ok) throw new Error(loaded.detail);
const { scenario, model } = loaded;
const solved = solutionDocument(scenario);
const result = checkSubmission(scenario, model, solved);
const env = makeReplay(scenario, solved, result)!;

describe("envelope", () => {
  it("records what is needed to run the same thing again", () => {
    expect(env).toMatchObject({ format: 1, scenarioId: "retry-storm", scenarioVersion: 1, pass: true });
    expect(env.fingerprint).toBe(result.run!.fingerprint);
    expect(env.engineVersion).toBe(result.engineVersion);
  });

  it("is not built when nothing was simulated", () => {
    const broken = checkSubmission(scenario, model, { nonsense: true });
    expect(makeReplay(scenario, {}, broken)).toBeNull();
  });
});

describe("verification", () => {
  it("verifies an untouched replay", () => {
    expect(verifyReplay(env, scenario, model).status).toBe("verified");
  });

  it("detects a design that was edited after sharing", () => {
    const edited = structuredClone(env) as Envelope & { model: { nodes: { api: { concurrency: number } } } };
    edited.model.nodes.api.concurrency = 50;
    expect(verifyReplay(edited, scenario, model).status).toBe("mismatch");
  });

  it("detects a verdict that was changed after sharing", () => {
    expect(verifyReplay({ ...env, pass: !env.pass }, scenario, model).status).toBe("mismatch");
  });

  it("carries the faults of a sandbox run, and a changed fault no longer verifies", () => {
    const sb = LIBRARY.map((d) => loadScenario(d)).find((l) => l.ok && l.scenario.id === "sandbox-monolith");
    if (!sb?.ok) throw new Error("sandbox");
    const faults = [{ node: "db", kind: "down" as const, atUs: 10_000_000, untilUs: 30_000_000 }];
    const ran = { ...sb.scenario, run: { ...sb.scenario.run, faults } };
    const shared = makeReplay(ran, sb.scenario.model, checkSubmission(ran, sb.model, sb.scenario.model))!;
    expect(shared.faults).toEqual(faults);
    expect(shared.pass).toBe(false);
    // Whoever opens it has only the template: the faults come from the envelope.
    expect(verifyReplay(shared, sb.scenario, sb.model).status).toBe("verified");
    expect(verifyReplay({ ...shared, faults: [] }, sb.scenario, sb.model).status).toBe("mismatch");
    // A level never takes faults from a link.
    expect(env.faults).toBeUndefined();
    expect(verifyReplay({ ...env, faults }, scenario, model).status).toBe("verified");
  });

  it("says when the engine or the scenario changed since", () => {
    expect(verifyReplay({ ...env, engineVersion: "0.0.1" }, scenario, model).status).toBe("engineChanged");
    expect(verifyReplay({ ...env, scenarioVersion: 99 }, scenario, model).status).toBe("scenarioChanged");
  });

  it("refuses a design that breaks the scenario's limits or does not load", () => {
    const cheat = structuredClone(env) as Envelope & { model: { nodes: { db: { concurrency: number } } } };
    cheat.model.nodes.db.concurrency = 500;
    expect(verifyReplay(cheat, scenario, model).status).toBe("invalid");
    expect(verifyReplay({ ...env, model: null }, scenario, model).status).toBe("invalid");
  });
});

describe("link encoding", () => {
  it("round-trips and stays short enough for a link", async () => {
    const text = await encodeReplay(env);
    expect(text).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(text.length).toBeLessThan(1500);
    expect(await decodeReplay(text)).toEqual(env);
    // Compression streams are slow to start when every core is busy with the other suites.
  }, 30_000);

  it("returns null for anything that is not a replay", async () => {
    const good = await encodeReplay(env);
    for (const bad of ["", "abc", "!!!!", good.slice(0, 40), "A".repeat(MAX_ENCODED_CHARS + 1)]) expect(await decodeReplay(bad)).toBeNull();
    const wrongShape = await encodeReplay({ ...env, fingerprint: "nope" } as Envelope);
    expect(await decodeReplay(wrongShape)).toBeNull();
  });

  it("refuses a payload that inflates past the limit", async () => {
    const bomb = await encodeReplay({ ...env, model: "x".repeat(2_000_000) });
    expect(bomb.length).toBeLessThan(MAX_ENCODED_CHARS);
    expect(await decodeReplay(bomb)).toBeNull();
  });
});

/*
 * ADR-008: a replay made with engine N shows the same run when the current engine is N+1.
 * The envelope below was recorded with engine 0.3.0. Version 0.3.1 changed how an autoscaled
 * service starts, so this design gives another fingerprint on the current engine.
 */
describe("a replay made with an older engine", () => {
  const scaleOut = loadScenario(LIBRARY.find((s) => (s as { id: string }).id === "scale-out"));
  if (!scaleOut.ok) throw new Error(scaleOut.detail);
  const design = solutionDocument(scaleOut.scenario) as { nodes: { api: { instances: number } } };
  design.nodes.api.instances = 1; // below the autoscaler's minimum of 2
  const recorded: Envelope = { format: 1, engineVersion: "0.3.0", scenarioId: "scale-out", scenarioVersion: 1, model: design, fingerprint: "8f0f923053408f46", pass: true };

  it("differs on the current engine, so only the archive can reproduce it", () => {
    const now = checkSubmission(scaleOut.scenario, scaleOut.model, design);
    expect(now.engineVersion).toBe(ENGINE_VERSION);
    expect(now.run!.fingerprint).not.toBe(recorded.fingerprint);
    // Without the archive the replay is shown on the current engine and says so.
    expect(verifyReplay(recorded, scaleOut.scenario, scaleOut.model).status).toBe("engineChanged");
  });

  it("is reproduced identically on the engine that made it", async () => {
    const v = await reproduceReplay(recorded, scaleOut.scenario, scaleOut.model);
    expect(v.status).toBe("verified");
    expect(v.result.engineVersion).toBe("0.3.0");
    expect(v.result.run!.fingerprint).toBe(recorded.fingerprint);
  });

  it("is still checked: an edited design or verdict does not pass as verified", async () => {
    const edited = structuredClone(recorded) as Envelope & { model: { nodes: { api: { instances: number } } } };
    edited.model.nodes.api.instances = 2;
    expect((await reproduceReplay(edited, scaleOut.scenario, scaleOut.model)).status).toBe("mismatch");
    expect((await reproduceReplay({ ...recorded, pass: false }, scaleOut.scenario, scaleOut.model)).status).toBe("mismatch");
  });

  it("runs on the current engine when its version was never archived", async () => {
    const v = await reproduceReplay({ ...recorded, engineVersion: "0.0.1" }, scaleOut.scenario, scaleOut.model);
    expect(v.status).toBe("engineChanged");
    expect(v.result.engineVersion).toBe(ENGINE_VERSION);
  });

  it("ignores an engine that is not the one the envelope names", () => {
    const wrong = { version: "9.9.9", simulate: () => { throw new Error("must not run"); } };
    expect(verifyReplay(env, scenario, model, { engine: wrong }).status).toBe("verified");
  });
});
