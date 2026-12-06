import { headers } from "next/headers";
import { STUDY_ID, type SessionRow } from "../study.ts";
import { auth } from "./auth.ts";
import { pool } from "./db.ts";
import { studyEnabled, backendEnabled } from "./env.ts";

/** Whether the signed-in visitor may read the study's answers: an account the owner granted with `pnpm study grant`. */
export async function canReadStudy(): Promise<boolean> {
  if (!studyEnabled || !backendEnabled) return false;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;
  const found = await pool().query("select 1 from study_admin where user_id = $1", [session.user.id]);
  return found.rowCount === 1;
}

/** Every session of the study, oldest first: what the report and the private page read. */
export async function studyRows(): Promise<SessionRow[]> {
  return (await pool().query<SessionRow>("select * from study_session where study = $1 order by created_at", [STUDY_ID])).rows;
}
