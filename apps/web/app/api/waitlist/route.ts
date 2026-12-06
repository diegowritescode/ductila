import { LOCALES } from "@/lib/i18n";
import { waitlistEnabled } from "@/lib/server/env";
import { CONSENT_VERSION, RETENTION_MONTHS, parseWaitlist } from "@/lib/waitlist";

export const dynamic = "force-dynamic";
const MAX_BODY = 1024;
/**
 * Nothing identifies a visitor, so the limits are for the whole page: more than this in ten minutes is a
 * program, not people reading a link someone shared.
 */
const MAX_VISITS = 600;
const MAX_SIGNUPS = 60;

const empty = (status: number) => new Response(null, { status, headers: { "cache-control": "no-store" } });

/**
 * The waitlist page (ADR-026) sends two things here: that a message was shown (a count, with no identifier),
 * and a signup with the authorization ticked. The request's IP address and browser description are never
 * read or stored. An address already on the list gets the same answer as a new one.
 */
export async function POST(req: Request) {
  if (!waitlistEnabled) return empty(503);
  const { sameOrigin, readJson } = await import("@/lib/server/session");
  if (!sameOrigin(req)) return empty(403);
  const body = parseWaitlist(await readJson(req, MAX_BODY), LOCALES);
  if (!body) return empty(400);
  const { pool } = await import("@/lib/server/db");
  const db = pool();
  if (body.kind === "visit") {
    const recent = await db.query<{ n: number }>("select count(*)::int as n from waitlist_visit where created_at > now() - interval '10 minutes'");
    if (recent.rows[0]!.n >= MAX_VISITS) return empty(429);
    await db.query("insert into waitlist_visit (variant, locale, ref) values ($1, $2, $3)", [body.variant, body.locale, body.ref]);
    return empty(204);
  }
  // A program that filled the hidden field is told it worked, and nothing is kept.
  if (body.trap) return empty(204);
  const recent = await db.query<{ n: number }>("select count(*)::int as n from waitlist_signup where created_at > now() - interval '10 minutes'");
  if (recent.rows[0]!.n >= MAX_SIGNUPS) return empty(429);
  await db.query(
    "insert into waitlist_signup (email, variant, locale, ref, assigned, consent) values ($1, $2, $3, $4, $5, $6) on conflict (email) do nothing",
    [body.email, body.variant, body.locale, body.ref, body.assigned, CONSENT_VERSION],
  );
  if (Math.random() < 0.05) await db.query("delete from waitlist_signup where created_at < now() - make_interval(months => $1)", [RETENTION_MONTHS]);
  return empty(204);
}
