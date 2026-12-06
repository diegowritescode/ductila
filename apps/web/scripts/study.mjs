// The E-12 study's answers (ADR-025): what the criteria say, every finished session, or deleting one.
// Usage, from apps/web with DATABASE_URL set (in production: deploy/README.md, "The E-12 study"):
//   node scripts/study.mjs report          numbers per version and stratum, and what the criteria say
//   node scripts/study.mjs csv             one line per session, for a spreadsheet
//   node scripts/study.mjs delete <CODE>   deletes one person's answers, by the code they were given
const { pool } = await import("../lib/server/db.ts");
const { CRITERIA, STUDY_ID, isCode, stratumOf, summarize } = await import("../lib/study.ts");
if (!process.env.DATABASE_URL) { console.error("Set DATABASE_URL first."); process.exit(1); }

const [command = "report", arg] = process.argv.slice(2);
const db = pool();
const rows = async () => (await db.query("select * from study_session where study = $1 order by created_at", [STUDY_ID])).rows;
const pct = (x) => (x === null ? "-" : `${Math.round(x * 100)} %`);
const num = (x, digits = 1) => (x === null ? "-" : x.toFixed(digits));

if (command === "report") {
  const all = await rows();
  const s = summarize(all);
  console.log(`E-12: ${all.length} sessions, ${all.filter((r) => r.finished_at).length} finished, ${s.mismatched} shown the other version (no WebGL) and left out.\n`);
  const line = (label, g) => console.log(
    `${label.padEnd(24)} ${String(g.sessions).padStart(4)} ${String(g.finished).padStart(6)} ${pct(g.solved).padStart(7)} ${num(g.quiz).padStart(5)} ${pct(g.predictions).padStart(6)} ${num(g.medianSeconds, 0).padStart(6)} ${num(g.medianRuns, 0).padStart(5)} ${num(g.stars).padStart(6)}   ${g.preference["2d"]}/${g.preference.city}/${g.preference.same}`,
  );
  console.log(`${"".padEnd(24)} ${"seen".padStart(4)} ${"ended".padStart(6)} ${"solved".padStart(7)} ${"quiz".padStart(5)} ${"pred.".padStart(6)} ${"sec.".padStart(6)} ${"runs".padStart(5)} ${"stars".padStart(6)}   prefers 2d/city/same`);
  for (const v of ["2d", "city"]) line(`${v}`, s.byVersion[v]);
  for (const st of ["starting", "experienced"]) for (const v of ["2d", "city"]) line(`${st}, ${v}`, s.byStratum[st][v]);
  const say = { yes: "yes", no: "no", insufficient: `not enough yet (needs ${CRITERIA.minPerVersion} finished per version)` };
  const m = s.missing;
  const left = m.everyone["2d"] + m.everyone.city + m.starting["2d"] + m.starting.city;
  console.log(left === 0
    ? `\nEnough finished sessions for every criterion.`
    : `\nStill missing before every criterion can answer: ${m.starting["2d"]} finished in 2d and ${m.starting.city} in city among those starting (the criteria on everyone need ${m.everyone["2d"]} and ${m.everyone.city}). The server splits each stratum by halves: about ${2 * Math.max(m.starting["2d"], m.starting.city)} more people starting who finish.`);
  console.log(`\nCriteria fixed before measuring (E-12, section 11):`);
  console.log(`- The city is not worse at transfer (solves at most ${pct(CRITERIA.transferMargin)} below 2D): ${say[s.criteria.transferNotWorse]}`);
  console.log(`- The city improves comprehension of whoever is starting (quiz at least ${CRITERIA.comprehensionGain} above): ${say[s.criteria.comprehensionBetterWhenStarting]}`);
  console.log(`- Neither version helps (fewer than ${pct(CRITERIA.helpsAtLeast)} solve the level): ${say[s.criteria.neitherHelps]}`);
} else if (command === "csv") {
  const head = ["code", "version", "rendered", "experience", "stratum", "locale", "created_at", "finished_at", "predictions_right", "predictions_total", "lesson_s", "quiz_score", "quiz_s", "solved", "runs", "hints", "level_s", "stars", "preference"];
  console.log(head.join(","));
  for (const r of await rows()) {
    console.log([
      r.code, r.version, r.lesson?.rendered ?? "", r.experience, stratumOf(r.experience), r.locale, new Date(r.created_at).toISOString(), r.finished_at ? new Date(r.finished_at).toISOString() : "",
      r.lesson?.correct ?? "", r.lesson?.total ?? "", r.lesson?.seconds ?? "", r.quiz?.score ?? "", r.quiz?.seconds ?? "",
      r.transfer ? (r.transfer.solved ? 1 : 0) : "", r.transfer?.runs ?? "", r.transfer?.hints ?? "", r.transfer?.seconds ?? "", r.transfer?.stars ?? "", r.preference ?? "",
    ].join(","));
  }
} else if (command === "delete") {
  if (!isCode(arg)) { console.error("Give the six-character code the person was shown, for example: delete K7P2QX"); process.exit(1); }
  const r = await db.query("delete from study_session where code = $1", [arg]);
  console.log(r.rowCount === 1 ? `Deleted the answers of ${arg}.` : `No session has the code ${arg}.`);
} else {
  console.error(`Unknown command "${command}". Use report, csv or delete <CODE>.`);
  process.exit(1);
}
await db.end();
