import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CURRENT_ENGINE, ENGINE_VERSION, type Engine, type RunOptions } from "@strukt/engine";
import { GOLDEN } from "@strukt/engine/golden";
import { ARCHIVED_VERSIONS, engineFor, frozenEngine, isArchived } from "./index.ts";

const versionsDir = join(dirname(fileURLToPath(import.meta.url)), "..", "versions");
interface FrozenCase { name: string; model: Parameters<Engine["simulate"]>[0]; opts: RunOptions; fingerprint: string }
const casesOf = (version: string): FrozenCase[] => JSON.parse(readFileSync(join(versionsDir, `${version}.golden.json`), "utf8")) as FrozenCase[];

describe("archive", () => {
  it("lists exactly the frozen files", () => {
    const files = readdirSync(versionsDir).filter((f) => /^\d+\.\d+\.\d+\.js$/.test(f)).map((f) => f.slice(0, -3)).sort();
    expect([...ARCHIVED_VERSIONS].sort()).toEqual(files);
  });

  it("holds the current version: a published engine is frozen before it ships", () => {
    // Fails after a version bump until `pnpm engine:freeze` is run.
    expect(ARCHIVED_VERSIONS).toContain(ENGINE_VERSION);
  });

  it("gives the live engine for the current version and null for one that was never frozen", async () => {
    expect(await engineFor(ENGINE_VERSION)).toBe(CURRENT_ENGINE);
    expect(await engineFor("0.0.1")).toBeNull();
    expect(isArchived(ENGINE_VERSION)).toBe(true);
    // Version numbers come from links: names that exist on every object must not resolve.
    for (const odd of ["constructor", "__proto__", "toString", ""]) {
      expect(isArchived(odd)).toBe(false);
      expect(await engineFor(odd)).toBeNull();
    }
  });
});

describe.each(ARCHIVED_VERSIONS)("frozen engine %s", (version) => {
  it("carries its own version number", async () => {
    const frozen = await import(`../versions/${version}.js`) as { ENGINE_VERSION: string };
    expect(frozen.ENGINE_VERSION).toBe(version);
  });

  it("still reproduces the fingerprints recorded when it was frozen", async () => {
    const engine = (await frozenEngine(version))!;
    const cases = casesOf(version);
    expect(cases.length).toBeGreaterThan(0);
    for (const c of cases) expect(engine.simulate(c.model, c.opts).fingerprint, c.name).toBe(c.fingerprint);
  });
});

describe("the frozen copy of the current version", () => {
  it("behaves like the source it was frozen from", async () => {
    const frozen = (await frozenEngine(ENGINE_VERSION))!;
    for (const g of GOLDEN) expect(frozen.simulate(g.model(), g.opts).fingerprint, g.name).toBe(g.expected);
  });
});
