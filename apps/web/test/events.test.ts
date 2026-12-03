import { beforeEach, describe, expect, it } from "vitest";
import { DELETE, POST } from "@/app/api/events/route";
import { purgeOldEvents } from "@/lib/server/events";
import { pool } from "@/lib/server/db";
import { EVENTS, RETENTION_DAYS, parseEvent } from "@/lib/telemetry";
import { pages } from "@/lib/pages";
import { request } from "./helpers.ts";

const ANON = "3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b";
const OTHER = "7a1c9e2b-4d3f-4a8b-9c6d-0e1f2a3b4c5d";
const event = (over: Record<string, unknown> = {}) => ({ version: 1, name: "comparisonRun", anonId: ANON, locale: "es", props: { scenarioId: "saturation", verdict: "bBetter" }, ...over });
const send = (body: unknown, origin?: string | null) => POST(request("/api/events", "POST", body, origin));
const rows = async () => (await pool().query("select name, version, anon_id, locale, props from event order by id")).rows;

beforeEach(async () => { await pool().query("truncate event"); });

describe("the event schema", () => {
  it("declares a purpose for every event, and the privacy page describes each one in both languages", () => {
    for (const [name, def] of Object.entries(EVENTS)) {
      expect(def.purpose.length, name).toBeGreaterThan(20);
      for (const locale of ["en", "es"] as const) expect(pages[locale].privacy.events[name as keyof typeof EVENTS].purpose.length, name).toBeGreaterThan(10);
    }
    expect(Object.keys(pages.en.privacy.events).sort()).toEqual(Object.keys(EVENTS).sort());
  });

  it("keeps only the fields it describes", () => {
    const parsed = parseEvent(event({ email: "a@example.com", props: { scenarioId: "saturation", verdict: "bBetter", design: { nodes: {} }, note: "free text" } }));
    expect(parsed).toEqual({ name: "comparisonRun", anonId: ANON, locale: "es", props: { scenarioId: "saturation", verdict: "bBetter" } });
  });

  it("refuses unknown events, versions, ids and values", () => {
    expect(parseEvent(event({ name: "pageView" }))).toBeNull();
    expect(parseEvent(event({ name: "constructor" }))).toBeNull();
    expect(parseEvent(event({ version: 2 }))).toBeNull();
    expect(parseEvent(event({ anonId: "ana@example.com" }))).toBeNull();
    expect(parseEvent(event({ locale: "fr" }))).toBeNull();
    expect(parseEvent(event({ props: { scenarioId: "saturation", verdict: "anything I like" } }))).toBeNull();
    expect(parseEvent(event({ name: "replayShared", props: { scenarioId: "saturation" } }))).toBeNull();
    expect(parseEvent("nope")).toBeNull();
  });
});

describe("storing an event", () => {
  it("stores the event and nothing about who sent it", async () => {
    const req = request("/api/events", "POST", event());
    req.headers.set("x-forwarded-for", "203.0.113.9");
    req.headers.set("user-agent", "SomeBrowser/1.0");
    expect((await POST(req)).status).toBe(204);
    const stored = await rows();
    expect(stored).toEqual([{ name: "comparisonRun", version: 1, anon_id: ANON, locale: "es", props: { scenarioId: "saturation", verdict: "bBetter" } }]);
    const columns = (await pool().query("select column_name from information_schema.columns where table_name = 'event' and table_schema = current_schema()")).rows.map((r) => r.column_name).sort();
    expect(columns).toEqual(["anon_id", "created_at", "id", "locale", "name", "props", "version"]);
    expect(JSON.stringify(stored)).not.toMatch(/203\.0\.113|SomeBrowser/);
  });

  it("stores each kind of event", async () => {
    expect((await send(event({ name: "scenarioCompleted", props: { scenarioId: "saturation" } }))).status).toBe(204);
    expect((await send(event({ name: "replayShared", props: { scenarioId: "sandbox-monolith", stored: false } }))).status).toBe(204);
    expect((await rows()).map((r) => r.name)).toEqual(["scenarioCompleted", "replayShared"]);
  });

  it("refuses another site, a malformed event and a scenario that does not exist", async () => {
    expect((await send(event(), "https://evil.example")).status).toBe(403);
    expect((await send(event(), null)).status).toBe(403);
    expect((await send({ hello: "world" })).status).toBe(400);
    expect((await send("x".repeat(5000))).status).toBe(400);
    expect((await send(event({ props: { scenarioId: "no-such-level", verdict: "bBetter" } }))).status).toBe(400);
    expect(await rows()).toEqual([]);
  });

  it("stores nothing for a browser that sends the privacy signal", async () => {
    const req = request("/api/events", "POST", event());
    req.headers.set("sec-gpc", "1");
    expect((await POST(req)).status).toBe(204);
    expect(await rows()).toEqual([]);
  });

  it("stops one browser that sends far more than a person would", async () => {
    await pool().query("insert into event (name, version, anon_id, locale, props) select 'comparisonRun', 1, $1, 'es', '{}'::jsonb from generate_series(1, 300)", [ANON]);
    expect((await send(event())).status).toBe(429);
    expect((await send(event({ anonId: OTHER }))).status).toBe(204);
  });
});

describe("retention and withdrawal", () => {
  it("deletes events past their retention and keeps the rest", async () => {
    await send(event());
    await pool().query("insert into event (name, version, anon_id, locale, props, created_at) values ('comparisonRun', 1, $1, 'es', '{}'::jsonb, now() - make_interval(days => $2))", [OTHER, RETENTION_DAYS + 1]);
    expect(await purgeOldEvents()).toBe(1);
    expect((await rows()).map((r) => r.anon_id)).toEqual([ANON]);
  });

  it("deletes one browser's events when it asks, and only those", async () => {
    await send(event());
    await send(event({ anonId: OTHER }));
    const del = (body: unknown, origin?: string | null) => DELETE(request("/api/events", "DELETE", body, origin));
    expect((await del({ anonId: ANON }, "https://evil.example")).status).toBe(403);
    expect((await del({ anonId: "not-an-id" })).status).toBe(400);
    expect((await del({ anonId: ANON })).status).toBe(204);
    expect((await rows()).map((r) => r.anon_id)).toEqual([OTHER]);
  });
});
