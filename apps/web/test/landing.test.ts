import { describe, expect, it } from "vitest";
import { labVerdicts, landingText } from "@/components/landing/text";
import { landingFigures } from "@/lib/landing-figures";

// The landing page computes its figures instead of copying them. These tests pin what it computes,
// so a change to the engine, to level 1 or to the Lab results shows up here before it shows up on the page.
describe("landing figures", () => {
  const f = landingFigures("es");

  it("runs level 1 before and after its fix, and only the fix meets the goal", () => {
    const { level1: l } = f;
    expect(l.before.success).toBe(82.61);
    expect(l.before.p99ms).toBe(251);
    expect(l.after.success).toBe(99.97);
    expect(l.after.p99ms).toBe(46.5);
    const meets = (r: { success: number; p99ms: number }) => r.success >= l.goalPct && r.p99ms < l.goalP99ms;
    expect(meets(l.before)).toBe(false);
    expect(meets(l.after)).toBe(true);
    expect(l.instancesAfter).toBeGreaterThan(1);
    // One sample per second of the run, for the scene to play.
    for (const run of [l.before, l.after]) {
      expect(run.okPerSec).toHaveLength(l.seconds);
      expect(run.queued.length).toBeGreaterThanOrEqual(l.seconds);
      expect(Math.max(...run.queued)).toBeLessThanOrEqual(l.queueLimit);
    }
  });

  it("lists what there is to play, in the page's language", () => {
    expect(f.tracks.level).toHaveLength(17);
    // Twenty-seven broken designs, plus the sandbox templates.
    expect(f.tracks.level.length + f.tracks.incident.length + f.tracks.challenge.length + f.tracks.proposal.length).toBe(27);
    expect(f.tracks.sandbox.length).toBeGreaterThan(0);
    expect(f.tracks.incident.every((i) => /, \d{4}$/.test(i.source ?? ""))).toBe(true);
    expect(landingFigures("en").tracks.level[0]!.title).not.toBe(f.tracks.level[0]!.title);
  });

  it("states the Lab verdicts the Lab page states, the miss included", () => {
    const v = labVerdicts(f);
    expect(v.satAgrees).toBe(true);
    expect(v.retryAgrees).toBe(true);
    expect(v.miss?.errorPct ?? 0).not.toBe(0);
    expect(Math.abs(v.miss!.errorPct)).toBeGreaterThan(f.usl.tolerancePct);
  });

  it("writes the figures into the text, in both languages", () => {
    const es = landingText("es", f);
    const en = landingText("en", f);
    // Past twenty, the count is in figures.
    expect(es.inside.title).toMatch(/^27 /);
    expect(en.inside.title).toMatch(/^27 /);
    expect(JSON.stringify(es.moments)).toContain("82,61");
    expect(JSON.stringify(en.moments)).toContain("82.61");
  });
});
