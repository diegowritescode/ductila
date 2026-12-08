import { beforeEach, describe, expect, it } from "vitest";
import { solutionDocument } from "@strukt/scenarios";
import { DELETE } from "@/app/api/account/route";
import { PUT as save } from "@/app/api/progress/route";
import { findScenario } from "@/lib/library";
import { pool } from "@/lib/server/db";
import { request, signIn, state } from "./helpers.ts";

const remove = (email: unknown, origin?: string | null) => DELETE(request("/api/account", "DELETE", email === undefined ? {} : { email }, origin));
const count = async (sql: string, args: unknown[]) => Number((await pool().query<{ n: string }>(sql, args)).rows[0]!.n);

describe("deleting an account", () => {
  beforeEach(() => { state.cookie = ""; });

  it("refuses a signed-out visitor, another site, and a body without the account's email", async () => {
    expect((await remove("nobody@example.com")).status).toBe(401);
    state.cookie = await signIn("eva-account@example.com");
    expect((await remove("eva-account@example.com", "https://evil.example")).status).toBe(403);
    expect((await remove(undefined)).status).toBe(400);
    expect((await remove("someone-else@example.com")).status).toBe(400);
    // Nothing was deleted: the account still signs in.
    expect(await count(`select count(*) as n from "user" where email = $1`, ["eva-account@example.com"])).toBe(1);
  });

  it("deletes the account, its sessions, its personal organization, its progress and its replays", async () => {
    const email = "leo-account@example.com";
    state.cookie = await signIn(email);
    const level = findScenario("saturation")!;
    expect((await save(request("/api/progress", "PUT", { scenarioId: "saturation", design: solutionDocument(level.scenario) }))).status).toBe(200);
    const user = (await pool().query<{ id: string }>(`select id from "user" where email = $1`, [email])).rows[0]!.id;
    const org = (await pool().query<{ org_id: string }>("select org_id from org_member where user_id = $1", [user])).rows[0]!.org_id;
    await pool().query("insert into replay (id, org_id, user_id, scenario_id, envelope) values ($1, $2, $3, 'saturation', '{}')", ["rp-account-test", org, user]);
    expect(await count("select count(*) as n from progress where user_id = $1", [user])).toBe(1);

    // The email is compared without case or spaces around it.
    const res = await remove(`  ${email.toUpperCase()} `);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deleted: true });
    // The answer clears the session cookie in the browser.
    expect(res.headers.getSetCookie().some((c) => /session_token=;/.test(c))).toBe(true);
    for (const [sql, args] of [
      [`select count(*) as n from "user" where id = $1`, [user]],
      [`select count(*) as n from session where "userId" = $1`, [user]],
      [`select count(*) as n from account where "userId" = $1`, [user]],
      ["select count(*) as n from org where id = $1", [org]],
      ["select count(*) as n from org_member where user_id = $1", [user]],
      ["select count(*) as n from progress where user_id = $1", [user]],
      ["select count(*) as n from replay where user_id = $1", [user]],
    ] as const) expect(await count(sql, [...args]), sql).toBe(0);
    // The old cookie no longer signs anyone in.
    expect((await remove(email)).status).toBe(401);
  });

  it("leaves other accounts alone", async () => {
    state.cookie = await signIn("mia-account@example.com");
    state.cookie = await signIn("noa-account@example.com");
    expect((await remove("noa-account@example.com")).status).toBe(200);
    expect(await count(`select count(*) as n from "user" where email = $1`, ["mia-account@example.com"])).toBe(1);
  });
});
