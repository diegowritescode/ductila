import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { solutionDocument } from "@strukt/scenarios";
import { GET, PUT } from "@/app/api/progress/route";
import { findScenario } from "@/lib/library";
import { pool } from "@/lib/server/db";
import { body, request, signIn, state } from "./helpers.ts";

const level = findScenario("saturation")!;
const failing = level.scenario.model;
const passing = solutionDocument(level.scenario);
const save = (design: unknown, extra: object = {}) => PUT(request("/api/progress", "PUT", { scenarioId: "saturation", design, ...extra }));

let ana = "";
let luis = "";
beforeAll(async () => {
  ana = await signIn("ana@example.com");
  luis = await signIn("luis@example.com");
});
beforeEach(() => { state.cookie = ana; });

describe("who may call", () => {
  it("refuses a signed-out reader and writer", async () => {
    state.cookie = "";
    expect((await GET()).status).toBe(401);
    expect((await save(passing)).status).toBe(401);
  });

  it("refuses a write from another site, or with no origin", async () => {
    expect((await PUT(request("/api/progress", "PUT", { scenarioId: "saturation", design: passing }, "https://evil.example"))).status).toBe(403);
    expect((await PUT(request("/api/progress", "PUT", { scenarioId: "saturation", design: passing }, null))).status).toBe(403);
  });

  it("ignores a cookie that is not a session", async () => {
    state.cookie = "better-auth.session_token=forged.value";
    expect((await GET()).status).toBe(401);
  });
});

describe("what it accepts", () => {
  it("refuses a body that is not a design", async () => {
    expect((await PUT(request("/api/progress", "PUT", "not json"))).status).toBe(400);
    expect((await PUT(request("/api/progress", "PUT", { scenarioId: 7, design: passing }))).status).toBe(400);
    expect((await PUT(request("/api/progress", "PUT", { scenarioId: "saturation", design: null }))).status).toBe(400);
    expect((await PUT(request("/api/progress", "PUT", { scenarioId: "saturation" }))).status).toBe(400);
  });

  it("refuses a body over the size limit", async () => {
    const res = await PUT(request("/api/progress", "PUT", { scenarioId: "saturation", design: passing, padding: "x".repeat(300 * 1024) }));
    expect(res.status).toBe(400);
  });

  it("answers 404 for a level that does not exist", async () => {
    expect((await PUT(request("/api/progress", "PUT", { scenarioId: "no-such-level", design: passing }))).status).toBe(404);
  });
});

describe("the server is the authority", () => {
  it("records its own verdict, whatever the client claims", async () => {
    const res = await save(failing, { passed: true, everPassed: true, fingerprint: "ffffffffffffffff" });
    expect(res.status).toBe(200);
    const out = await body(res);
    expect(out.passed).toBe(false);
    expect(out.fingerprint).not.toBe("ffffffffffffffff");
    const saved = (await body(await GET())).progress;
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ scenarioId: "saturation", passed: false, everPassed: false });
  });

  it("stores a design that is not a valid model as not passed", async () => {
    const res = await save({ hello: "world" });
    expect(res.status).toBe(200);
    expect((await body(res)).passed).toBe(false);
  });

  it("marks the level solved when the design passes, and keeps that after a later failure", async () => {
    expect((await body(await save(passing))).passed).toBe(true);
    let saved = (await body(await GET())).progress[0];
    expect(saved).toMatchObject({ passed: true, everPassed: true });
    expect(saved.design).toEqual(passing);

    expect((await body(await save(failing))).passed).toBe(false);
    saved = (await body(await GET())).progress[0];
    expect(saved).toMatchObject({ passed: false, everPassed: true });
    expect(saved.design).toEqual(failing);
  });

  it("gives the same fingerprint for the same design", async () => {
    const a = await body(await save(passing));
    const b = await body(await save(passing));
    expect(a.fingerprint).toMatch(/^[0-9a-f]{16}$/);
    expect(b.fingerprint).toBe(a.fingerprint);
  });
});

describe("stars", () => {
  const heroku = findScenario("heroku-2013")!;
  const herokuRef = solutionDocument(heroku.scenario) as { nodes: Record<string, { kind: string; instances?: number }> };
  // Twice the dynos also pass, at twice the reference's cost: no cost star.
  const herokuHeavy = structuredClone(herokuRef);
  for (const n of Object.values(herokuHeavy.nodes)) if (n.kind === "service") n.instances = (n.instances ?? 1) * 2;
  const saveHeroku = (design: unknown, extra: object = {}) => PUT(request("/api/progress", "PUT", { scenarioId: "heroku-2013", design, ...extra }));

  it("grades a design that solves the level on the server, whatever the browser says, and keeps the best", async () => {
    state.cookie = await signIn("eva@example.com");
    expect(await body(await saveHeroku(herokuHeavy, { stars: 3 }))).toMatchObject({ passed: true, grade: 2 });
    expect((await body(await saveHeroku(herokuRef))).grade).toBe(3);
    // A later solve with fewer stars, like a later failure, does not take them away.
    expect((await body(await saveHeroku(herokuHeavy))).grade).toBe(3);
    expect((await body(await saveHeroku(heroku.scenario.model))).grade).toBe(3);
    expect((await body(await GET())).progress[0]).toMatchObject({ scenarioId: "heroku-2013", passed: false, everPassed: true, grade: 3 });
  });

  it("gives no stars to a design that does not solve the level", async () => {
    state.cookie = await signIn("dora@example.com");
    expect((await body(await save(failing))).grade).toBeNull();
    expect((await body(await GET())).progress[0].grade).toBeNull();
  });

  it("remembers a solve without hints apart, and refuses a count of hints that is not a whole number", async () => {
    state.cookie = await signIn("fede@example.com");
    expect((await body(await save(passing, { hints: 2 }))).noHints).toBe(false);
    expect((await body(await save(failing, { hints: 0 }))).noHints).toBe(false);
    expect((await body(await save(passing, { hints: 0 }))).noHints).toBe(true);
    expect((await body(await save(passing, { hints: 1 }))).noHints).toBe(true);
    for (const hints of [-1, 1.5, "0", null]) expect((await save(passing, { hints })).status).toBe(400);
  });
});

describe("organizations", () => {
  it("keeps each user's progress apart", async () => {
    await save(passing);
    state.cookie = luis;
    expect((await body(await GET())).progress).toEqual([]);
    await save(failing);
    expect((await body(await GET())).progress[0]).toMatchObject({ passed: false, everPassed: false });
    state.cookie = ana;
    expect((await body(await GET())).progress[0]).toMatchObject({ passed: true, everPassed: true });
  });

  it("creates exactly one personal organization per user, even when the first requests arrive together", async () => {
    state.cookie = await signIn("carla@example.com");
    const answers = await Promise.all(Array.from({ length: 8 }, () => GET()));
    expect(answers.map((r) => r.status)).toEqual(Array(8).fill(200));
    const orgs = await pool().query("select o.id from org o join org_member m on m.org_id = o.id join \"user\" u on u.id = m.user_id where u.email = 'carla@example.com' and o.personal");
    expect(orgs.rowCount).toBe(1);
  });
});
