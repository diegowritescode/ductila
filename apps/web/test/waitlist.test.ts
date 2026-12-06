import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/waitlist/route";
import { LOCALES } from "@/lib/i18n";
import { pages } from "@/lib/pages";
import { pool } from "@/lib/server/db";
import { CONSENT_VERSION, CRITERIA, VARIANTS, isRef, normalEmail, parseWaitlist, summarize } from "@/lib/waitlist";
import { waitlistText } from "@/lib/waitlist-text";
import { request } from "./helpers.ts";

const send = (body: unknown, origin?: string | null) => POST(request("/api/waitlist", "POST", body, origin));
const visit = (over: Record<string, unknown> = {}) => ({ kind: "visit", variant: "judge", locale: "es", ...over });
const signup = (over: Record<string, unknown> = {}) => ({ kind: "signup", variant: "incidents", locale: "es", assigned: "random", email: "Ana@Example.com ", consent: true, website: "", ...over });
const visits = async () => (await pool().query("select variant, locale, ref from waitlist_visit order by id")).rows;
const signups = async () => (await pool().query("select email, variant, locale, ref, assigned, consent from waitlist_signup order by created_at")).rows;

beforeEach(async () => { await pool().query("truncate waitlist_visit, waitlist_signup"); });

describe("the waitlist's words", () => {
  it("has the four messages and the form in both languages, and the privacy page says what the list keeps", () => {
    for (const locale of LOCALES) {
      const t = waitlistText[locale];
      expect(Object.keys(t.messages).sort()).toEqual([...VARIANTS].sort());
      for (const v of VARIANTS) {
        expect(t.messages[v].title.length, `${locale} ${v}`).toBeGreaterThan(20);
        expect(t.messages[v].points).toHaveLength(3);
      }
      expect(t.form.consent).toMatch(locale === "es" ? /18 años/ : /18 or older/);
      const section = pages[locale].privacy.sections.find((s) => s.id === "waitlist");
      expect(section?.items.join(" ")).toMatch(/24/);
    }
  });
});

describe("reading what the page sends", () => {
  it("takes a visit and a signup with the authorization, and refuses the rest", () => {
    expect(parseWaitlist(visit({ ref: "sysarmy" }), LOCALES)).toEqual({ kind: "visit", variant: "judge", locale: "es", ref: "sysarmy" });
    expect(parseWaitlist(signup(), LOCALES)).toMatchObject({ kind: "signup", email: "ana@example.com", assigned: "random", trap: false });
    expect(parseWaitlist(signup({ consent: false }), LOCALES)).toBeNull();
    expect(parseWaitlist(signup({ consent: "yes" }), LOCALES)).toBeNull();
    expect(parseWaitlist(signup({ email: "not an email" }), LOCALES)).toBeNull();
    expect(parseWaitlist(visit({ variant: "other" }), LOCALES)).toBeNull();
    expect(parseWaitlist(visit({ locale: "fr" }), LOCALES)).toBeNull();
    expect(parseWaitlist(visit({ ref: "Ana Pérez" }), LOCALES)).toBeNull();
    expect(parseWaitlist(signup({ website: "http://spam" }), LOCALES)).toMatchObject({ trap: true });
  });

  it("names a place in a ref, never more than 32 plain characters", () => {
    expect(isRef("sysarmy")).toBe(true);
    expect(isRef("linkedin-2026-12")).toBe(true);
    expect(isRef("a".repeat(33))).toBe(false);
    expect(isRef("-x")).toBe(false);
    expect(isRef("ana@example.com")).toBe(false);
    expect(normalEmail(" X@Y.co ")).toBe("x@y.co");
    expect(normalEmail("x@y")).toBeNull();
  });
});

describe("POST /api/waitlist", () => {
  it("counts a visit with only the message, the language and where the link came from", async () => {
    expect((await send(visit({ ref: "sysarmy" }))).status).toBe(204);
    expect(await visits()).toEqual([{ variant: "judge", locale: "es", ref: "sysarmy" }]);
  });

  it("keeps an address once, lowercased, with the version of what it agreed to", async () => {
    expect((await send(signup())).status).toBe(204);
    expect((await send(signup({ email: "ana@example.com", variant: "judge" }))).status).toBe(204);
    expect(await signups()).toEqual([{ email: "ana@example.com", variant: "incidents", locale: "es", ref: null, assigned: "random", consent: CONSENT_VERSION }]);
  });

  it("refuses a signup without the authorization, another site's request, and keeps nothing a program sends", async () => {
    expect((await send(signup({ consent: false }))).status).toBe(400);
    expect((await send(signup(), null)).status).toBe(403);
    expect((await send(signup(), "https://evil.example")).status).toBe(403);
    expect((await send(signup({ website: "http://spam" }))).status).toBe(204);
    expect(await signups()).toEqual([]);
  });

  it("stops taking signups past the page's limit for ten minutes", async () => {
    await pool().query("insert into waitlist_signup (email, variant, locale, assigned, consent) select 'x' || g || '@example.com', 'judge', 'es', 'random', $1 from generate_series(1, 60) g", [CONSENT_VERSION]);
    expect((await send(signup({ email: "late@example.com" }))).status).toBe(429);
  });
});

describe("what the report says", () => {
  const counts = (pairs: [string, number][]) => pairs.map(([variant, n]) => ({ variant, n }));

  it("waits until every message has its visits", () => {
    const s = summarize(counts([["judge", 400], ["incidents", 400], ["simplest", 400], ["interview", 299]]), counts([["judge", 30]]));
    expect(s.best).toBe("judge");
    expect(s.leader).toBe("insufficient");
  });

  it(`says yes when one message gets ${CRITERIA.lead} times the signups per visit of every other one`, () => {
    const v = counts([["judge", 300], ["incidents", 300], ["simplest", 300], ["interview", 300]]);
    expect(summarize(v, counts([["judge", 10], ["incidents", 15], ["simplest", 9], ["interview", 6]])).leader).toBe("yes");
    expect(summarize(v, counts([["judge", 10], ["incidents", 14], ["simplest", 9], ["interview", 6]])).leader).toBe("no");
    expect(summarize(v, counts([])).leader).toBe("no");
  });
});
