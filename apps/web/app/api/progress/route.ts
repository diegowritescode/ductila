import { ENGINE_VERSION } from "@strukt/engine";
import { checkSubmission } from "@strukt/scenarios";
import { backendEnabled } from "@/lib/server/env";
import { findScenario } from "@/lib/library";

export const dynamic = "force-dynamic";
const MAX_BODY = 256 * 1024;

async function ctx() {
  const { whoAmI, json, sameOrigin, readJson } = await import("@/lib/server/session");
  const { pool } = await import("@/lib/server/db");
  return { whoAmI, json, sameOrigin, readJson, pool };
}

/** The signed-in user's saved result and design for every level. */
export async function GET() {
  if (!backendEnabled) return new Response(JSON.stringify({ error: "backendDisabled" }), { status: 503 });
  const { whoAmI, json, pool } = await ctx();
  const who = await whoAmI();
  if (!who) return json({ error: "signedOut" }, 401);
  const rows = await pool().query("select scenario_id, scenario_version, passed, ever_passed, design, stars, updated_at from progress where org_id = $1 and user_id = $2", [who.orgId, who.userId]);
  return json({ progress: rows.rows.map((r) => ({ scenarioId: r.scenario_id, scenarioVersion: r.scenario_version, passed: r.passed, everPassed: r.ever_passed, design: r.design, stars: r.stars, updatedAt: r.updated_at })) });
}

/**
 * Saves a design. The server runs it again and records its own verdict:
 * what the browser reports is never trusted (ADR-008).
 * The stars (1 to 3) are the player's own count of hints seen, so the browser's word is taken for them,
 * but only for a design the server itself finds solves the level; the best ones are kept (ADR-024).
 */
export async function PUT(req: Request) {
  if (!backendEnabled) return new Response(JSON.stringify({ error: "backendDisabled" }), { status: 503 });
  const { whoAmI, json, sameOrigin, readJson, pool } = await ctx();
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const who = await whoAmI();
  if (!who) return json({ error: "signedOut" }, 401);
  const body = (await readJson(req, MAX_BODY)) as { scenarioId?: unknown; design?: unknown; stars?: unknown } | null;
  if (!body || typeof body.scenarioId !== "string" || typeof body.design !== "object" || body.design === null) return json({ error: "badRequest" }, 400);
  if (body.stars !== undefined && !(Number.isInteger(body.stars) && (body.stars as number) >= 1 && (body.stars as number) <= 3)) return json({ error: "badRequest" }, 400);
  const found = findScenario(body.scenarioId);
  if (!found) return json({ error: "unknownScenario" }, 404);

  const result = checkSubmission(found.scenario, found.model, body.design);
  const stars = result.pass && typeof body.stars === "number" ? body.stars : null;
  const saved = await pool().query<{ stars: number | null }>(
    `insert into progress (org_id, user_id, scenario_id, scenario_version, engine_version, passed, ever_passed, fingerprint, design, stars, updated_at)
     values ($1, $2, $3, $4, $5, $6, $6, $7, $8, $9, now())
     on conflict (org_id, user_id, scenario_id) do update set
       scenario_version = excluded.scenario_version, engine_version = excluded.engine_version, passed = excluded.passed,
       ever_passed = progress.ever_passed or excluded.passed, fingerprint = excluded.fingerprint, design = excluded.design,
       stars = greatest(progress.stars, excluded.stars), updated_at = now()
     returning stars`,
    [who.orgId, who.userId, found.scenario.id, found.scenario.version, ENGINE_VERSION, result.pass, result.run?.fingerprint ?? null, JSON.stringify(body.design), stars],
  );
  return json({ passed: result.pass, fingerprint: result.run?.fingerprint ?? null, stars: saved.rows[0]?.stars ?? null });
}
