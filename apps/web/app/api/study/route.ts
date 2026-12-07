import { randomBytes } from "node:crypto";
import { checkSubmission } from "@strukt/scenarios";
import { isLocale } from "@/lib/i18n";
import { findScenario } from "@/lib/library";
import type { Version } from "@/lib/lessons";
import { studyEnabled } from "@/lib/server/env";
import {
  chooseVersion, EXPERIENCE, isPreference, isToken, parseLesson, parseQuiz, parseTransfer, participantCode,
  stratumOf, STUDY_ID, STUDY_LEVEL, STUDY_RETENTION_MONTHS, type Experience,
} from "@/lib/study";

export const dynamic = "force-dynamic";
const MAX_BODY = 256 * 1024;
/** More new sessions than this in an hour is not a study Diego is running. */
const MAX_PER_HOUR = 100;

async function ctx() {
  const { json, sameOrigin, readJson } = await import("@/lib/server/session");
  const { pool } = await import("@/lib/server/db");
  return { json, sameOrigin, readJson, pool };
}
const off = () => new Response(JSON.stringify({ error: "studyDisabled" }), { status: 503, headers: { "content-type": "application/json" } });

/**
 * Starts a session of the E-12 study (ADR-025) for someone who said yes and is an adult. It gives them
 * the version with fewer sessions among people with their experience who had not used Ductila before, a secret token to send their
 * answers with, and a code they can quote to have those answers deleted. Nothing identifies them.
 */
export async function POST(req: Request) {
  if (!studyEnabled) return off();
  const { json, sameOrigin, readJson, pool } = await ctx();
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const body = (await readJson(req, 2048)) as { study?: unknown; consent?: unknown; adult?: unknown; experience?: unknown; usedBefore?: unknown; locale?: unknown } | null;
  if (!body || body.study !== STUDY_ID || body.consent !== true || body.adult !== true || !(EXPERIENCE as readonly unknown[]).includes(body.experience) || typeof body.usedBefore !== "boolean" || typeof body.locale !== "string" || !isLocale(body.locale)) return json({ error: "badRequest" }, 400);
  const experience = body.experience as Experience;

  const db = pool();
  if (Math.random() < 0.05) await db.query("delete from study_session where created_at < now() - make_interval(months => $1)", [STUDY_RETENTION_MONTHS]);
  const recent = await db.query<{ n: number }>("select count(*)::int as n from study_session where created_at > now() - interval '1 hour'");
  if (recent.rows[0]!.n >= MAX_PER_HOUR) return json({ error: "tooMany" }, 429);

  // Balanced within the stratum, not within the exact answer: "starting" covers three of the four. Only the sessions
  // the criteria read count: someone who had used Ductila before is left out of them (08, section 5).
  const same = EXPERIENCE.filter((e) => stratumOf(e) === stratumOf(experience));
  const counts = await db.query<{ version: Version; n: number }>("select version, count(*)::int as n from study_session where study = $1 and experience = any($2) and used_before is not true group by version", [STUDY_ID, same]);
  const version = chooseVersion({ "2d": 0, city: 0, ...Object.fromEntries(counts.rows.map((r) => [r.version, r.n])) });

  const token = randomBytes(18).toString("base64url");
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = participantCode(randomBytes(6));
    const made = await db.query("insert into study_session (token, code, study, version, experience, used_before, locale) values ($1, $2, $3, $4, $5, $6, $7) on conflict (code) do nothing", [token, code, STUDY_ID, version, experience, body.usedBefore, body.locale]);
    if (made.rowCount === 1) return json({ token, code, version }, 201);
  }
  return json({ error: "noCode" }, 500);
}

/**
 * Saves one part of a session: the lesson's predictions, the three questions, the level, and last the
 * preference, which finishes it. Right and wrong are worked out here, and whether the level was solved
 * is the server's own run of the design sent (ADR-008). A finished session cannot change.
 */
export async function PATCH(req: Request) {
  if (!studyEnabled) return off();
  const { json, sameOrigin, readJson, pool } = await ctx();
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const body = (await readJson(req, MAX_BODY)) as { token?: unknown; part?: unknown; data?: unknown } | null;
  if (!body || !isToken(body.token)) return json({ error: "badRequest" }, 400);

  let set: string;
  let values: unknown[];
  if (body.part === "lesson") {
    const lesson = parseLesson(body.data);
    if (!lesson) return json({ error: "badRequest" }, 400);
    [set, values] = ["lesson = $2", [JSON.stringify(lesson)]];
  } else if (body.part === "quiz") {
    const quiz = parseQuiz(body.data);
    if (!quiz) return json({ error: "badRequest" }, 400);
    [set, values] = ["quiz = $2", [JSON.stringify(quiz)]];
  } else if (body.part === "transfer") {
    const counts = parseTransfer(body.data);
    const design = (body.data as { design?: unknown } | null)?.design;
    if (!counts || typeof design !== "object" || design === null) return json({ error: "badRequest" }, 400);
    const level = findScenario(STUDY_LEVEL)!;
    const solved = checkSubmission(level.scenario, level.model, design).pass;
    // Stars only go with a solved level, as on the level page.
    const transfer = { ...counts, solved, stars: solved ? counts.stars : null };
    [set, values] = ["transfer = $2, design = $3", [JSON.stringify(transfer), JSON.stringify(design)]];
  } else if (body.part === "preference") {
    if (!isPreference(body.data)) return json({ error: "badRequest" }, 400);
    [set, values] = ["preference = $2, finished_at = now()", [body.data]];
  } else return json({ error: "badRequest" }, 400);

  const db = pool();
  const found = await db.query<{ finished: boolean }>("select finished_at is not null as finished from study_session where token = $1", [body.token]);
  if (found.rowCount === 0) return json({ error: "notFound" }, 404);
  if (found.rows[0]!.finished) return json({ error: "finished" }, 409);
  await db.query(`update study_session set ${set}, updated_at = now() where token = $1 and finished_at is null`, [body.token, ...values]);
  return json({ ok: true });
}
