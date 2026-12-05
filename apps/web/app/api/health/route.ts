import { pool } from "@/lib/server/db";
import { backendEnabled, emailEnabled, githubEnabled } from "@/lib/server/env";
import { json } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/** Says what this deployment has turned on and whether the database answers. Reveals no secrets. */
export async function GET() {
  if (!backendEnabled) return json({ ok: true, accounts: false });
  try {
    // One table per migration step that matters: the auth tables (rateLimit came last), then the app's own.
    const tables = ["user", "rateLimit", "org", "progress", "replay", "event", "study_session"];
    const r = await pool().query<{ n: number }>("select count(*)::int as n from information_schema.tables where table_schema = current_schema() and table_name = any($1)", [tables]);
    const migrated = r.rows[0]?.n === tables.length;
    return json({ ok: migrated, accounts: true, database: migrated ? "ready" : "not migrated", email: emailEnabled, github: githubEnabled }, migrated ? 200 : 503);
  } catch {
    return json({ ok: false, accounts: true, database: "unreachable" }, 503);
  }
}
