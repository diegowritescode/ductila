import { TELEMETRY_VERSION, isAnonId, parseEvent } from "@/lib/telemetry";
import { findScenario } from "@/lib/library";
import { telemetryEnabled } from "@/lib/server/env";

export const dynamic = "force-dynamic";
const MAX_BODY = 2048;
/** More than this from one browser in an hour is not a person using the product. */
const MAX_PER_HOUR = 300;

const empty = (status: number) => new Response(null, { status, headers: { "cache-control": "no-store" } });

/**
 * Stores one analytics event (ADR-016). The browser sends it only with consent; the server keeps only
 * what the schema describes. The request's IP address and browser description are never read or stored.
 */
export async function POST(req: Request) {
  if (!telemetryEnabled) return empty(503);
  const { sameOrigin, readJson } = await import("@/lib/server/session");
  if (!sameOrigin(req)) return empty(403);
  // A browser that says "do not sell or share" is taken at its word, whatever the page did.
  if (req.headers.get("sec-gpc") === "1") return empty(204);
  const event = parseEvent(await readJson(req, MAX_BODY));
  if (!event || !findScenario(String(event.props.scenarioId))) return empty(400);
  const { pool } = await import("@/lib/server/db");
  const recent = await pool().query<{ n: number }>("select count(*)::int as n from event where anon_id = $1 and created_at > now() - interval '1 hour'", [event.anonId]);
  if (recent.rows[0]!.n >= MAX_PER_HOUR) return empty(429);
  await pool().query("insert into event (name, version, anon_id, locale, props) values ($1, $2, $3, $4, $5)", [event.name, TELEMETRY_VERSION, event.anonId, event.locale, JSON.stringify(event.props)]);
  if (Math.random() < 0.02) await (await import("@/lib/server/events")).purgeOldEvents();
  return empty(204);
}

/** Deletes every event stored under one browser's random id: the visitor withdrew consent and asked for it. */
export async function DELETE(req: Request) {
  if (!telemetryEnabled) return empty(503);
  const { sameOrigin, readJson } = await import("@/lib/server/session");
  if (!sameOrigin(req)) return empty(403);
  const body = (await readJson(req, MAX_BODY)) as { anonId?: unknown } | null;
  if (!body || !isAnonId(body.anonId)) return empty(400);
  const { pool } = await import("@/lib/server/db");
  await pool().query("delete from event where anon_id = $1", [body.anonId]);
  return empty(204);
}
