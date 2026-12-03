import { envelopeSchema, reproduceReplay } from "@strukt/replay";
import { backendEnabled } from "@/lib/server/env";
import { findScenario } from "@/lib/library";

export const dynamic = "force-dynamic";
const MAX_BODY = 256 * 1024;

/** Stores a replay and returns a short id. Only replays the server can verify are stored. */
export async function POST(req: Request) {
  if (!backendEnabled) return new Response(JSON.stringify({ error: "backendDisabled" }), { status: 503 });
  const { whoAmI, json, sameOrigin, readJson, shortId } = await import("@/lib/server/session");
  const { pool } = await import("@/lib/server/db");
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const who = await whoAmI();
  if (!who) return json({ error: "signedOut" }, 401);
  const parsed = envelopeSchema.safeParse(await readJson(req, MAX_BODY));
  if (!parsed.success) return json({ error: "badRequest" }, 400);
  const found = findScenario(parsed.data.scenarioId);
  if (!found) return json({ error: "unknownScenario" }, 404);
  const v = await reproduceReplay(parsed.data, found.scenario, found.model);
  if (v.status !== "verified") return json({ error: "notVerified", status: v.status }, 422);

  const recent = await pool().query("select count(*)::int as n from replay where user_id = $1 and created_at > now() - interval '1 hour'", [who.userId]);
  if (recent.rows[0].n >= 60) return json({ error: "tooMany" }, 429);
  const id = shortId(10);
  await pool().query("insert into replay (id, org_id, user_id, scenario_id, envelope) values ($1, $2, $3, $4, $5)", [id, who.orgId, who.userId, found.scenario.id, JSON.stringify(parsed.data)]);
  return json({ id });
}
