import { ENGINE_VERSION } from "@strukt/engine";
import { checkSubmission, gradeDesign } from "@strukt/scenarios";
import { loadModel } from "@strukt/model";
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
  const rows = await pool().query("select scenario_id, scenario_version, passed, ever_passed, design, grade, no_hints, updated_at from progress where org_id = $1 and user_id = $2", [who.orgId, who.userId]);
  return json({ progress: rows.rows.map((r) => ({ scenarioId: r.scenario_id, scenarioVersion: r.scenario_version, passed: r.passed, everPassed: r.ever_passed, design: r.design, grade: r.grade, noHints: r.no_hints, updatedAt: r.updated_at })) });
}

/**
 * Saves a design. The server runs it again and records its own verdict:
 * what the browser reports is never trusted (ADR-008).
 * The stars (1 to 3) are the server's own grade of a design that solves the level: passing, a cost close to
 * the reference's, and at least the reference's margin; the best is kept (ADR-024 amendment). How many hints
 * the player saw is theirs to say: a solve with none is remembered apart.
 */
export async function PUT(req: Request) {
  if (!backendEnabled) return new Response(JSON.stringify({ error: "backendDisabled" }), { status: 503 });
  const { whoAmI, json, sameOrigin, readJson, pool } = await ctx();
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const who = await whoAmI();
  if (!who) return json({ error: "signedOut" }, 401);
  const body = (await readJson(req, MAX_BODY)) as { scenarioId?: unknown; design?: unknown; hints?: unknown } | null;
  if (!body || typeof body.scenarioId !== "string" || typeof body.design !== "object" || body.design === null) return json({ error: "badRequest" }, 400);
  if (body.hints !== undefined && !(Number.isInteger(body.hints) && (body.hints as number) >= 0)) return json({ error: "badRequest" }, 400);
  const found = findScenario(body.scenarioId);
  if (!found) return json({ error: "unknownScenario" }, 404);

  const result = checkSubmission(found.scenario, found.model, body.design);
  const design = result.pass ? loadModel(body.design) : null;
  const grade = design?.ok ? gradeDesign(found.scenario, found.model, design.model)?.stars ?? null : null;
  const noHints = result.pass && body.hints === 0;
  const saved = await pool().query<{ grade: number | null; no_hints: boolean }>(
    `insert into progress (org_id, user_id, scenario_id, scenario_version, engine_version, passed, ever_passed, fingerprint, design, grade, no_hints, updated_at)
     values ($1, $2, $3, $4, $5, $6, $6, $7, $8, $9, $10, now())
     on conflict (org_id, user_id, scenario_id) do update set
       scenario_version = excluded.scenario_version, engine_version = excluded.engine_version, passed = excluded.passed,
       ever_passed = progress.ever_passed or excluded.passed, fingerprint = excluded.fingerprint, design = excluded.design,
       grade = greatest(progress.grade, excluded.grade), no_hints = progress.no_hints or excluded.no_hints, updated_at = now()
     returning grade, no_hints`,
    [who.orgId, who.userId, found.scenario.id, found.scenario.version, ENGINE_VERSION, result.pass, result.run?.fingerprint ?? null, JSON.stringify(body.design), grade, noHints],
  );
  return json({ passed: result.pass, fingerprint: result.run?.fingerprint ?? null, grade: saved.rows[0]?.grade ?? null, noHints: saved.rows[0]?.no_hints ?? false });
}
