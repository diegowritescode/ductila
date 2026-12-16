import { describe, expect, it } from "vitest";
import { allScenarios } from "../lib/library.ts";
import { LESSONS } from "../lib/lessons/index.ts";
import { isOpen, OPEN_EXERCISES, OPEN_LESSONS, SHOWCASE } from "../lib/open.ts";

/* What a visitor without an account can open (09, amendment of 2026-12-10). */
describe("what opens without an account", () => {
  const scenarios = allScenarios();

  it("is one exercise of each kind, and lessons that exist", () => {
    const open = OPEN_EXERCISES.map((id) => scenarios.find((s) => s.id === id));
    expect(open.every(Boolean)).toBe(true);
    expect(open.map((s) => s!.kind).sort()).toEqual(["challenge", "incident", "level", "proposal", "sandbox"]);
    for (const id of OPEN_LESSONS) expect(LESSONS.some((l) => l.id === id), id).toBe(true);
  });

  it("starts where the landing page leads: lesson 1 and the level it ends in", () => {
    const first = LESSONS.find((l) => l.order === 1)!;
    expect(isOpen("lesson", first.id)).toBe(true);
    const end = first.steps.find((s) => s.kind === "end");
    expect(end?.kind === "end" && isOpen("exercise", end.practice)).toBe(true);
  });

  it("offers at the door only what is open, and leaves the rest closed", () => {
    for (const o of SHOWCASE) expect(isOpen(o.kind, o.id), o.id).toBe(true);
    expect(isOpen("exercise", "retry-storm")).toBe(false);
    expect(isOpen("lesson", "what-a-cache-does")).toBe(false);
  });
});
