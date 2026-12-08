import { backendEnabled } from "@/lib/server/env";

export const dynamic = "force-dynamic";

async function ctx() {
  const { whoAmI, json, sameOrigin, readJson } = await import("@/lib/server/session");
  const { pool } = await import("@/lib/server/db");
  return { whoAmI, json, sameOrigin, readJson, pool };
}

/**
 * Deletes the signed-in account and everything kept for it: its personal organization with its progress, designs
 * and replays, and the account itself, which takes its sessions, its sign-in methods and any study permission with
 * it (they reference the user with `on delete cascade`). The body repeats the account's email: a click by mistake, or
 * a request someone else's page makes the browser send, does not delete anything. Nothing kept for the account
 * survives it; the anonymous counts never belonged to it (ADR-016, ADR-026, ADR-027).
 */
export async function DELETE(req: Request) {
  if (!backendEnabled) return new Response(JSON.stringify({ error: "backendDisabled" }), { status: 503 });
  const { whoAmI, json, sameOrigin, readJson, pool } = await ctx();
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const who = await whoAmI();
  if (!who) return json({ error: "signedOut" }, 401);
  const body = (await readJson(req, 1024)) as { email?: unknown } | null;
  if (!body || typeof body.email !== "string" || body.email.trim().toLowerCase() !== who.email.toLowerCase()) return json({ error: "emailMismatch" }, 400);
  // Signing out first ends the session and gives the cookies that clear it in the browser.
  const { auth } = await import("@/lib/server/auth");
  const { headers } = await import("next/headers");
  const out = await auth.api.signOut({ headers: await headers(), asResponse: true });
  const client = await pool().connect();
  try {
    await client.query("begin");
    await client.query("delete from org where personal and id in (select org_id from org_member where user_id = $1)", [who.userId]);
    // Rows in an organization it shares with others are its own too.
    await client.query("delete from progress where user_id = $1", [who.userId]);
    await client.query("delete from replay where user_id = $1", [who.userId]);
    await client.query("delete from org_member where user_id = $1", [who.userId]);
    await client.query(`delete from "user" where id = $1`, [who.userId]);
    await client.query("commit");
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
  const res = json({ deleted: true });
  for (const c of out.headers.getSetCookie()) res.headers.append("set-cookie", c);
  return res;
}
