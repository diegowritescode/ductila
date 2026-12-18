import { describe, expect, it } from "vitest";
import { allScenarios } from "../lib/library.ts";
import { FINAL, PATH, UNITS, firstOpen, lessonBefore, lessonsFor, stepAfter } from "../lib/learning-path.ts";
import { LESSONS, lessonById } from "../lib/lessons/index.ts";

/** Where a lesson sends the player at its end. */
const practice = (id: string) => {
  const end = lessonById(id)?.steps.find((s) => s.kind === "end");
  return end?.kind === "end" ? end.practice : null;
};

describe("the path", () => {
  it("has every exercise and every lesson once, and nothing else", () => {
    const exercises = PATH.filter((s) => s.kind === "exercise").map((s) => s.id);
    const lessons = PATH.filter((s) => s.kind === "lesson").map((s) => s.id);
    expect([...exercises].sort()).toEqual(allScenarios().filter((s) => s.kind !== "sandbox").map((s) => s.id).sort());
    expect([...lessons].sort()).toEqual(LESSONS.map((l) => l.id).sort());
  });

  it("puts each lesson right before the exercise it ends in", () => {
    for (const u of UNITS) {
      expect(practice(u.lesson), u.id).toBe(u.level);
      for (const i of u.incidents) if (i.lesson) expect(practice(i.lesson), i.exercise).toBe(i.exercise);
    }
    for (const s of PATH) if (s.kind === "lesson") expect(stepAfter(s)).toEqual({ kind: "exercise", id: practice(s.id) });
  });

  it("goes from a level to its real outage, then to the next unit's lesson, and ends with the challenges and the AI proposals", () => {
    expect(stepAfter({ kind: "exercise", id: "saturation" })).toEqual({ kind: "lesson", id: "what-a-cache-does" });
    expect(stepAfter({ kind: "exercise", id: "retry-storm" })).toEqual({ kind: "lesson", id: "what-happened-at-square" });
    expect(stepAfter({ kind: "exercise", id: "square-2017" })).toEqual({ kind: "lesson", id: "what-a-queue-is-for" });
    // GitHub 2026 follows Slack, in the same unit, with its own lesson first.
    expect(stepAfter({ kind: "exercise", id: "slack-2021" })).toEqual({ kind: "lesson", id: "what-happened-at-github" });
    expect(stepAfter({ kind: "exercise", id: "github-2026" })).toEqual({ kind: "lesson", id: "what-a-balancer-decides" });
    // Losing a zone, a database past its best point, a message that always fails and copies that only read come last:
    // then the challenges, and the AI proposals last.
    expect(stepAfter({ kind: "exercise", id: "sale-day" })).toEqual({ kind: "lesson", id: "what-two-zones-are-for" });
    expect(stepAfter({ kind: "exercise", id: "zone-loss" })).toEqual({ kind: "lesson", id: "why-more-connections-serve-less" });
    expect(stepAfter({ kind: "exercise", id: "too-many-connections" })).toEqual({ kind: "lesson", id: "a-message-that-always-fails" });
    expect(stepAfter({ kind: "exercise", id: "poison-message" })).toEqual({ kind: "lesson", id: "what-a-replica-is-for" });
    expect(stepAfter({ kind: "exercise", id: "read-replicas" })).toEqual({ kind: "lesson", id: "what-a-page-can-do-without" });
    expect(stepAfter({ kind: "exercise", id: "degradation" })).toEqual({ kind: "lesson", id: "why-a-retry-charges-twice" });
    expect(stepAfter({ kind: "exercise", id: "double-charge" })).toEqual({ kind: "lesson", id: "what-a-balancer-checks" });
    // GitHub 2018 follows the region unit, with no lesson of its own yet.
    expect(stepAfter({ kind: "exercise", id: "region-loss" })).toEqual({ kind: "exercise", id: "github-2018" });
    expect(stepAfter({ kind: "exercise", id: "github-2018" })).toEqual({ kind: "exercise", id: FINAL[0] });
    expect(stepAfter({ kind: "exercise", id: "ticket-sale" })).toEqual({ kind: "exercise", id: "failure-proof-checkout" });
    expect(stepAfter({ kind: "exercise", id: "failure-proof-checkout" })).toEqual({ kind: "exercise", id: "where-is-my-order" });
    expect(stepAfter({ kind: "exercise", id: "where-is-my-order" })).toBeNull();
    // A sandbox template is not on the path.
    expect(stepAfter({ kind: "exercise", id: "sandbox-queue-worker" })).toBeNull();
  });

  it("names the lessons worth seeing before a level and before a real outage", () => {
    expect(lessonBefore("read-cache")).toBe("what-a-cache-does");
    expect(lessonBefore("square-2017")).toBe("what-happened-at-square");
    expect(lessonBefore("github-2026")).toBe("what-happened-at-github");
    expect(lessonBefore("url-shortener")).toBeNull();
    expect(lessonBefore("github-2018")).toBeNull();
    expect(lessonsFor("github-2018")).toEqual(["what-two-zones-are-for", "what-a-replica-is-for", "what-a-balancer-checks"]);
    expect(lessonsFor("square-2017")).toEqual(["why-outages-stay", "what-happened-at-square"]);
    expect(lessonsFor("github-2026")).toEqual(["why-scaling-lags", "why-outages-stay", "what-happened-at-github"]);
    expect(lessonsFor("read-cache")).toEqual([]);
  });

  it("starts with the first lesson, and the next step is the first one not done", () => {
    expect(firstOpen(() => false)).toEqual({ kind: "lesson", id: "why-apis-fall" });
    const done = new Set(["why-apis-fall", "saturation", "read-cache"]);
    // A level solved before its lesson was seen leaves the lesson open.
    expect(firstOpen((s) => done.has(s.id))).toEqual({ kind: "lesson", id: "what-a-cache-does" });
    expect(firstOpen(() => true)).toBeNull();
  });
});
