import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { auth } from "./auth.ts";
import { pool } from "./db.ts";
import { backendEnabled } from "./env.ts";

export interface Who { userId: string; orgId: string; email: string }

const ID_ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function shortId(length = 10): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += ID_ALPHABET[bytes[i]! % ID_ALPHABET.length];
  return out;
}

/** The signed-in user and their personal organization, created on first use. Null when signed out. */
export async function whoAmI(): Promise<Who | null> {
  if (!backendEnabled) return null;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const userId = session.user.id;
  const db = pool();
  const FIND = "select m.org_id from org_member m join org o on o.id = m.org_id where m.user_id = $1 and o.personal limit 1";
  const found = await db.query<{ org_id: string }>(FIND, [userId]);
  let orgId = found.rows[0]?.org_id;
  if (!orgId) {
    const client = await db.connect();
    try {
      await client.query("begin");
      // A user's first requests can arrive together. The lock makes them take turns, and the second look
      // finds the organization the first one created.
      await client.query("select pg_advisory_xact_lock(hashtext($1))", ["personal-org:" + userId]);
      const again = await client.query<{ org_id: string }>(FIND, [userId]);
      orgId = again.rows[0]?.org_id;
      if (!orgId) {
        orgId = "org_" + shortId(16);
        await client.query("insert into org (id, name, personal) values ($1, $2, true)", [orgId, session.user.email]);
        await client.query("insert into org_member (org_id, user_id, role) values ($1, $2, 'owner')", [orgId, userId]);
      }
      await client.query("commit");
    } catch (e) {
      await client.query("rollback");
      throw e;
    } finally {
      client.release();
    }
  }
  return { userId, orgId, email: session.user.email };
}

/** The email of the signed-in visitor, for pages that only need to know whether there is one. Null when signed out. */
export async function sessionEmail(): Promise<string | null> {
  if (!backendEnabled) return null;
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.email ?? null;
}

/**
 * Mutating requests must come from our own pages: the Origin's host is the host the request was sent
 * to. Behind the server's proxy `req.url` carries the app's own address (`next start` on port 3000),
 * not the public one, so the Host header decides; the URL is only the fallback.
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host === (req.headers.get("host") ?? new URL(req.url).host); } catch { return false; }
}

export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/** Reads a JSON body with a size limit. Null when it is too large or not JSON. */
export async function readJson(req: Request, maxBytes: number): Promise<unknown | null> {
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try { return JSON.parse(text); } catch { return null; }
}
