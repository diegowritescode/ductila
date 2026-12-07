import { describe, expect, it } from "vitest";
import { solutionDocument } from "@strukt/scenarios";
import { PATCH, POST } from "@/app/api/study/route";
import { findScenario } from "@/lib/library";
import { pool } from "@/lib/server/db";
import { chooseVersion, CRITERIA, isCode, isToken, parseLesson, parseQuiz, participantCode, QUIZ, summarize, type SessionRow } from "@/lib/study";
import { body, request } from "./helpers.ts";

const level = findScenario("saturation")!;
const failing = level.scenario.model;
const passing = solutionDocument(level.scenario);
const YES = { study: "e12", consent: true, adult: true, experience: "learning", usedBefore: false, locale: "es" };
const start = (extra: object = {}) => POST(request("/api/study", "POST", { ...YES, ...extra }));
const patch = (token: string, part: string, data: unknown) => PATCH(request("/api/study", "PATCH", { token, part, data }));
const row = async (token: string) => (await pool().query("select * from study_session where token = $1", [token])).rows[0];
const RIGHT_QUIZ = Object.fromEntries(QUIZ.map((q) => [q.id, q.choices.find((c) => c.correct)!.id]));

describe("starting a session", () => {
  it("needs both yeses, an experience, whether Ductila was used before, and a language, and nothing from another site", async () => {
    for (const bad of [{ consent: false }, { adult: false }, { adult: "yes" }, { experience: "expert" }, { usedBefore: "no" }, { usedBefore: undefined }, { locale: "fr" }, { study: "e13" }]) {
      expect((await start(bad)).status).toBe(400);
    }
    expect((await POST(request("/api/study", "POST", YES, "https://evil.example"))).status).toBe(403);
    expect((await POST(request("/api/study", "POST", YES, null))).status).toBe(403);
  });

  it("gives a secret token, a code to quote and a version, and stores nothing else about the person", async () => {
    const res = await start();
    expect(res.status).toBe(201);
    const out = await body(res);
    expect(isToken(out.token)).toBe(true);
    expect(isCode(out.code)).toBe(true);
    expect(["2d", "city"]).toContain(out.version);
    const saved = await row(out.token);
    expect(saved).toMatchObject({ code: out.code, study: "e12", version: out.version, experience: "learning", used_before: false, locale: "es", lesson: null, finished_at: null });
    expect(Object.keys(saved).sort()).toEqual(["code", "created_at", "design", "experience", "finished_at", "lesson", "locale", "preference", "quiz", "study", "token", "transfer", "updated_at", "used_before", "version"]);
  });

  it("balances the versions within each stratum: whoever is starting, and whoever has two years or more", async () => {
    await pool().query("truncate study_session");
    const versions = async (experience: string, n: number) => {
      const out: string[] = [];
      for (let i = 0; i < n; i++) out.push((await body(await start({ experience }))).version);
      return out;
    };
    // "none", "learning" and "junior" are one stratum: four of them split two and two.
    const starting = [...(await versions("none", 1)), ...(await versions("learning", 2)), ...(await versions("junior", 1))];
    expect(starting.filter((v) => v === "city")).toHaveLength(2);
    const experienced = await versions("senior", 4);
    expect(experienced.filter((v) => v === "city")).toHaveLength(2);
  });

  it("leaves out of the balance whoever had used Ductila before, since the criteria leave them out too", async () => {
    await pool().query("truncate study_session");
    for (let i = 0; i < 3; i++) expect((await start({ usedBefore: true })).status).toBe(201);
    const fresh: string[] = [];
    for (let i = 0; i < 4; i++) fresh.push((await body(await start())).version);
    expect(fresh.filter((v) => v === "city")).toHaveLength(2);
  });
});

describe("saving the parts", () => {
  it("works out right and wrong itself, runs the level itself, and finishes with the preference", async () => {
    const { token } = await body(await start());
    // The browser does not say which answers are right; a claim that it does is ignored.
    const lesson = { rendered: "2d", seconds: 300, answers: [{ step: "predict-spike", choice: "rejects", ms: 5000, correct: false }, { step: "predict-fix", choice: "bigger-queue", ms: 4000 }, { step: "transfer", choice: "three", ms: 3000 }] };
    expect((await patch(token, "lesson", lesson)).status).toBe(200);
    expect((await row(token)).lesson).toMatchObject({ rendered: "2d", correct: 2, total: 3, seconds: 300 });
    expect((await row(token)).lesson.answers[0]).toEqual({ step: "predict-spike", choice: "rejects", correct: true, ms: 5000 });

    expect((await patch(token, "quiz", { answers: { ...RIGHT_QUIZ, fix: "unsure" }, seconds: 60 })).status).toBe(200);
    expect((await row(token)).quiz).toMatchObject({ score: 2, seconds: 60 });

    // A failing design is not solved, whatever the browser says, and has no stars.
    expect((await patch(token, "transfer", { design: failing, runs: 3, hints: 0, seconds: 200, stars: 3, solved: true })).status).toBe(200);
    expect((await row(token)).transfer).toEqual({ solved: false, runs: 3, hints: 0, seconds: 200, stars: null });
    expect((await patch(token, "transfer", { design: passing, runs: 4, hints: 1, seconds: 260, stars: 2 })).status).toBe(200);
    const saved = await row(token);
    expect(saved.transfer).toEqual({ solved: true, runs: 4, hints: 1, seconds: 260, stars: 2 });
    expect(saved.design).toEqual(passing);

    expect((await patch(token, "preference", "city")).status).toBe(200);
    expect((await row(token)).finished_at).not.toBeNull();
    // Finished is finished.
    expect((await patch(token, "preference", "2d")).status).toBe(409);
    expect((await row(token)).preference).toBe("city");
  });

  it("refuses parts that are not what the study asks", async () => {
    const { token } = await body(await start());
    const cases: [string, unknown][] = [
      ["lesson", { rendered: "3d", seconds: 1, answers: [] }],
      ["lesson", { rendered: "2d", seconds: 1, answers: [{ step: "intro", choice: "x", ms: 1 }] }],
      ["lesson", { rendered: "2d", seconds: 1, answers: [{ step: "transfer", choice: "three", ms: 1 }, { step: "transfer", choice: "two", ms: 1 }] }],
      ["quiz", { answers: { capacity: "250" }, seconds: 1 }],
      ["quiz", { answers: { ...RIGHT_QUIZ, capacity: "999" }, seconds: 1 }],
      ["transfer", { runs: 1, hints: 0, seconds: 1, stars: null }],
      ["transfer", { design: passing, runs: -1, hints: 0, seconds: 1, stars: null }],
      ["transfer", { design: passing, runs: 1, hints: 0, seconds: 1, stars: 4 }],
      ["preference", "both"],
      ["name", "Ana"],
    ];
    for (const [part, data] of cases) expect((await patch(token, part, data)).status, `${part} ${JSON.stringify(data)}`).toBe(400);
    expect((await patch("x".repeat(24), "preference", "city")).status).toBe(404);
    expect((await patch("short", "preference", "city")).status).toBe(400);
    expect((await PATCH(request("/api/study", "PATCH", { token, part: "preference", data: "city" }, "https://evil.example"))).status).toBe(403);
  });
});

describe("the study's arithmetic", () => {
  it("assigns the version with fewer sessions, and a tie at random", () => {
    expect(chooseVersion({ "2d": 3, city: 2 })).toBe("city");
    expect(chooseVersion({ "2d": 1, city: 2 })).toBe("2d");
    expect(chooseVersion({ "2d": 2, city: 2 }, () => 0.1)).toBe("2d");
    expect(chooseVersion({ "2d": 2, city: 2 }, () => 0.9)).toBe("city");
  });

  it("makes codes without letters that look alike", () => {
    const code = participantCode(new Uint8Array([0, 8, 14, 31, 32, 255]));
    expect(code).toHaveLength(6);
    expect(code).not.toMatch(/[01IO]/);
    expect(isCode(code)).toBe(true);
  });

  it("keeps every question answerable with exactly one right choice and an \"I am not sure\"", () => {
    for (const q of QUIZ) {
      expect(q.choices.filter((c) => c.correct)).toHaveLength(1);
      expect(q.choices.some((c) => c.id === "unsure" && !c.correct)).toBe(true);
    }
    expect(parseQuiz({ answers: RIGHT_QUIZ, seconds: 5 })?.score).toBe(3);
    expect(parseLesson({ rendered: "city", seconds: 5, answers: [] })).toMatchObject({ correct: 0, total: 3 });
  });

  it("says what the criteria say only with enough sessions, and leaves out those shown the other version or who had used Ductila", () => {
    const session = (version: "2d" | "city", experience: SessionRow["experience"], solved: boolean, score: number, rendered = version, usedBefore = false): SessionRow => ({
      code: "AAAAAA", version, experience, used_before: usedBefore, locale: "es", created_at: "2026-12-05", finished_at: "2026-12-05", preference: "same",
      lesson: { rendered, answers: [], correct: 2, total: 3, seconds: 300 }, quiz: { answers: {}, score, seconds: 60 },
      transfer: { solved, runs: 3, hints: 0, seconds: 200, stars: solved ? 3 : null },
    });
    const few = summarize([session("2d", "learning", true, 2), session("city", "learning", true, 3)]);
    expect(few.criteria).toEqual({ transferNotWorse: "insufficient", comprehensionBetterWhenStarting: "insufficient", neitherHelps: "insufficient" });
    // What is still missing, so whoever recruits knows when to stop: one of each so far, all of them starting.
    const n0 = CRITERIA.minPerVersion;
    expect(few.missing).toEqual({ everyone: { "2d": n0 - 1, city: n0 - 1 }, starting: { "2d": n0 - 1, city: n0 - 1 } });

    const n = CRITERIA.minPerVersion;
    const rows = [
      ...Array.from({ length: n }, (_, i) => session("2d", "learning", i < 4, 1)),
      ...Array.from({ length: n }, (_, i) => session("city", "junior", i < 4, 2)),
      session("city", "none", false, 0, "2d"),
      // Someone who had used Ductila: their failure would have turned the city's transfer to "no".
      ...Array.from({ length: n }, () => session("city", "learning", false, 0, "city", true)),
    ];
    const s = summarize(rows);
    expect(s.mismatched).toBe(1);
    expect(s.usedBefore).toBe(n);
    expect(s.byVersion.city.finished).toBe(n);
    expect(s.criteria).toEqual({ transferNotWorse: "yes", comprehensionBetterWhenStarting: "yes", neitherHelps: "no" });
    // Enough everywhere: nothing is missing, and never less than nothing.
    expect(s.missing).toEqual({ everyone: { "2d": 0, city: 0 }, starting: { "2d": 0, city: 0 } });
  });
});
