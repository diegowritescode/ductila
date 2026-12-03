import { envelopeSchema, type Envelope } from "@strukt/replay";
import { backendEnabled } from "@/lib/server/env";

/** A stored replay by its short id, or null when there is none or it no longer reads as a replay. */
export async function storedReplay(id: string): Promise<Envelope | null> {
  if (!backendEnabled || !/^[A-Za-z0-9]{6,20}$/.test(id)) return null;
  const { pool } = await import("@/lib/server/db");
  const row = await pool().query("select envelope from replay where id = $1", [id]);
  const parsed = envelopeSchema.safeParse(row.rows[0]?.envelope);
  return parsed.success ? parsed.data : null;
}
