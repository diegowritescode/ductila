import { describe, expect, it } from "vitest";
import { LIBRARY, checkSubmission, loadScenario, solutionDocument } from "@strukt/scenarios";
import { decodeReplay, encodeReplay, makeReplay, verifyReplay, MAX_ENCODED_CHARS, type Envelope } from "./index.ts";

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
