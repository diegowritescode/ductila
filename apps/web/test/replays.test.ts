import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { makeReplay } from "@strukt/replay";
import { checkSubmission, solutionDocument, withFaults } from "@strukt/scenarios";
import { POST } from "@/app/api/replays/route";
import { GET as health } from "@/app/api/health/route";
import { findScenario } from "@/lib/library";
import { pool } from "@/lib/server/db";
import { body, request, signIn, state } from "./helpers.ts";

const level = findScenario("saturation")!;
const design = solutionDocument(level.scenario);
const envelope = makeReplay(level.scenario, design, checkSubmission(level.scenario, level.model, design))!;
const share = (env: unknown, origin?: string | null) => POST(request("/api/replays", "POST", env, origin));

let ana = "";
beforeAll(async () => { ana = await signIn("ana-replays@example.com"); });
beforeEach(() => { state.cookie = ana; });

describe("storing a replay", () => {
  it("refuses a signed-out user and a request from another site", async () => {
    expect((await share(envelope, "https://evil.example")).status).toBe(403);
    state.cookie = "";
    expect((await share(envelope)).status).toBe(401);
  });

  it("refuses a body that is not a replay", async () => {
    expect((await share({ hello: "world" })).status).toBe(400);
    expect((await share("not json")).status).toBe(400);
  });

  it("answers 404 for a level that does not exist", async () => {
    expect((await share({ ...envelope, scenarioId: "no-such-level" })).status).toBe(404);
  });

  it("refuses a replay whose fingerprint does not match the run", async () => {
    const res = await share({ ...envelope, fingerprint: "0000000000000000" });
    expect(res.status).toBe(422);
    expect((await body(res)).status).toBe("mismatch");
  });

  it("refuses a failing design that claims to pass", async () => {
    const start = level.scenario.model;
    const honest = makeReplay(level.scenario, start, checkSubmission(level.scenario, level.model, start))!;
    expect(honest.pass).toBe(false);
    expect((await share({ ...honest, pass: true })).status).toBe(422);
  });

  it("verifies a sandbox run with the faults it carries, and refuses it when they are changed", async () => {
    const sandbox = findScenario("sandbox-monolith")!;
    const faults = [{ node: "db", kind: "down" as const, atUs: 10_000_000, untilUs: 30_000_000 }];
    const ran = withFaults(sandbox.scenario, faults);
    const shared = makeReplay(ran, sandbox.scenario.model, checkSubmission(ran, sandbox.model, sandbox.scenario.model))!;
    expect(shared.pass).toBe(false);
    expect((await share(shared)).status).toBe(200);
    expect((await share({ ...shared, faults: [] })).status).toBe(422);
    expect((await share({ ...shared, faults: Array.from({ length: 5 }, () => faults[0]) })).status).toBe(400);
  });

  it("stores a verified replay under a short id, exactly as sent", async () => {
    const res = await share(envelope);
    expect(res.status).toBe(200);
    const { id } = await body(res);
    expect(id).toMatch(/^[A-Za-z0-9]{10}$/);
    const row = await pool().query("select envelope, scenario_id from replay where id = $1", [id]);
    expect(row.rows[0].scenario_id).toBe("saturation");
    expect(row.rows[0].envelope).toEqual(envelope);
  });

  it("stores a replay made with an older engine, verified on that engine", async () => {
    // Recorded with engine 0.3.0. On later engines this design gives another fingerprint (ADR-008).
    const scaleOut = findScenario("scale-out")!;
    const old = solutionDocument(scaleOut.scenario) as { nodes: { api: { instances: number } } };
    old.nodes.api.instances = 1;
    const made = { format: 1, engineVersion: "0.3.0", scenarioId: "scale-out", scenarioVersion: 1, model: old, fingerprint: "8f0f923053408f46", pass: true };
    expect((await share(made)).status).toBe(200);
    // A version that was never published cannot be verified, so it is not stored.
    const res = await share({ ...made, engineVersion: "0.0.1" });
    expect(res.status).toBe(422);
    expect((await body(res)).status).toBe("engineChanged");
  });

  it("stops at 60 replays per user per hour", async () => {
    const who = await pool().query("select m.org_id, m.user_id from org_member m join \"user\" u on u.id = m.user_id where u.email = 'ana-replays@example.com'");
    const { org_id, user_id } = who.rows[0];
    await pool().query("delete from replay where user_id = $1", [user_id]);
    await pool().query("insert into replay (id, org_id, user_id, scenario_id, envelope) select 'limit' || n, $1, $2, 'saturation', '{}'::jsonb from generate_series(1, 59) n", [org_id, user_id]);
    expect((await share(envelope)).status).toBe(200);
    expect((await share(envelope)).status).toBe(429);
    await pool().query("update replay set created_at = now() - interval '2 hours' where user_id = $1", [user_id]);
    expect((await share(envelope)).status).toBe(200);
  });
});

describe("health", () => {
  it("reports a migrated database and which ways to sign in are configured", async () => {
    const res = await health();
    expect(res.status).toBe(200);
    expect(await body(res)).toEqual({ ok: true, accounts: true, database: "ready", email: false, github: false });
  });

  it("says the database is not migrated while a table of the last migration is missing", async () => {
    await pool().query('alter table "rateLimit" rename to "rateLimit_hidden"');
    try {
      const res = await health();
      expect(res.status).toBe(503);
      expect(await body(res)).toMatchObject({ ok: false, database: "not migrated" });
    } finally {
      await pool().query('alter table "rateLimit_hidden" rename to "rateLimit"');
    }
  });
});
