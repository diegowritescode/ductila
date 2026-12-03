import { RETENTION_DAYS } from "../telemetry.ts";
import { pool } from "./db.ts";

/** Deletes analytics events past their retention (ADR-016). Called now and then when an event is stored. */
export async function purgeOldEvents(): Promise<number> {
  const r = await pool().query("delete from event where created_at < now() - make_interval(days => $1)", [RETENTION_DAYS]);
  return r.rowCount ?? 0;
}
