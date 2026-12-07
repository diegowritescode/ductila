import { LOCALES } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { parseRefStep } from "@/lib/refs";
import { refsEnabled } from "@/lib/server/env";

export const dynamic = "force-dynamic";
const MAX_BODY = 512;
/** Nothing identifies a visitor, so the limit is for every link at once: more than this in ten minutes is a program. */
const MAX_STEPS = 1200;

const empty = (status: number) => new Response(null, { status, headers: { "cache-control": "no-store" } });

/**
 * One step from a shared exercise link (ADR-027): which place, which step, which exercise, which language.
 * The request's IP address, browser description, cookies and session are never read or stored.
 */
export async function POST(req: Request) {
  if (!refsEnabled) return empty(503);
  const { sameOrigin, readJson } = await import("@/lib/server/session");
  if (!sameOrigin(req)) return empty(403);
  const body = parseRefStep(await readJson(req, MAX_BODY), allScenarios().map((s) => s.id), LOCALES);
  if (!body) return empty(400);
  const { pool } = await import("@/lib/server/db");
  const db = pool();
  const recent = await db.query<{ n: number }>("select count(*)::int as n from ref_step where created_at > now() - interval '10 minutes'");
  if (recent.rows[0]!.n >= MAX_STEPS) return empty(429);
  await db.query("insert into ref_step (ref, step, scenario, locale) values ($1, $2, $3, $4)", [body.ref, body.step, body.scenario, body.locale]);
  return empty(204);
}
