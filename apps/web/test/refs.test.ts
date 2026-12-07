import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/refs/route";
import { LOCALES } from "@/lib/i18n";
import { pages } from "@/lib/pages";
import { REF_CRITERIA, parseRefStep, refFrom, refTarget, summarizeRefs } from "@/lib/refs";
import { pool } from "@/lib/server/db";
import { request } from "./helpers.ts";

const send = (body: unknown, origin?: string | null) => POST(request("/api/refs", "POST", body, origin));
const step = (over: Record<string, unknown> = {}) => ({ step: "visit", ref: "sysarmy", scenario: "square-2017", locale: "es", ...over });
const rows = async () => (await pool().query("select ref, step, scenario, locale from ref_step order by id")).rows;
const IDS = ["square-2017", "saturation"];

beforeEach(async () => { await pool().query("truncate ref_step"); });
// The end-to-end tests share this database: leave no count behind to trip their limit.
afterAll(async () => { await pool().query("truncate ref_step"); });

describe("reading a step", () => {
  it("takes the four steps for an exercise that exists, and refuses the rest", () => {
    for (const s of ["visit", "account", "run", "solved"]) expect(parseRefStep(step({ step: s }), IDS, LOCALES)).toEqual({ ...step(), step: s });
    expect(parseRefStep(step({ step: "paid" }), IDS, LOCALES)).toBeNull();
    expect(parseRefStep(step({ scenario: "nope" }), IDS, LOCALES)).toBeNull();
    expect(parseRefStep(step({ locale: "fr" }), IDS, LOCALES)).toBeNull();
    expect(parseRefStep(step({ ref: "ana@example.com" }), IDS, LOCALES)).toBeNull();
    expect(parseRefStep(step({ ref: null }), IDS, LOCALES)).toBeNull();
    expect(parseRefStep("visit", IDS, LOCALES)).toBeNull();
  });

  it("finds the place in an address, and the exercise in where signing in goes", () => {
    expect(refFrom("?ref=sysarmy")).toBe("sysarmy");
    expect(refFrom("?ref=Ana%20Perez")).toBeNull();
    expect(refFrom("")).toBeNull();
    expect(refTarget("/es/play/square-2017?ref=linkedin")).toEqual({ scenario: "square-2017", ref: "linkedin" });
    expect(refTarget("/es/play/square-2017?ref=linkedin#d=XVF")).toEqual({ scenario: "square-2017", ref: "linkedin" });
    expect(refTarget("/es/play/square-2017")).toBeNull();
    expect(refTarget("/es?ref=linkedin")).toBeNull();
  });

  it("adds up the steps per place, the busiest first", () => {
    const s = summarizeRefs([{ ref: "x", step: "visit", n: 2 }, { ref: "y", step: "visit", n: 5 }, { ref: "y", step: "account", n: 1 }, { ref: "y", step: "other", n: 9 }]);
    expect(s).toEqual([{ ref: "y", counts: { visit: 5, account: 1, run: 0, solved: 0 } }, { ref: "x", counts: { visit: 2, account: 0, run: 0, solved: 0 } }]);
    expect(REF_CRITERIA.accounts).toBe(100);
  });

  it("is told on the privacy page in both languages", () => {
    for (const locale of LOCALES) expect(pages[locale].privacy.sections.find((s) => s.id === "refs")?.items.join(" ")).toMatch(/\?ref=/);
  });
});

describe("POST /api/refs", () => {
  it("counts a step with only the place, the step, the exercise and the language", async () => {
    expect((await send(step())).status).toBe(204);
    expect((await send(step({ step: "solved", locale: "en" }))).status).toBe(204);
    expect(await rows()).toEqual([step(), step({ step: "solved", locale: "en" })]);
  });

  it("refuses another site's request and what it cannot read", async () => {
    expect((await send(step(), null)).status).toBe(403);
    expect((await send(step(), "https://evil.example")).status).toBe(403);
    expect((await send(step({ scenario: "nope" }))).status).toBe(400);
    expect((await send("x".repeat(600))).status).toBe(400);
    expect(await rows()).toEqual([]);
  });

  it("stops counting past the limit for ten minutes", async () => {
    await pool().query("insert into ref_step (ref, step, scenario, locale) select 'x', 'visit', 'saturation', 'es' from generate_series(1, 1200)");
    expect((await send(step())).status).toBe(429);
  });
});
