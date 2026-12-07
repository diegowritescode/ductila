// Where exercise links were shared (ADR-027): the four steps per place, and per place and exercise.
// Usage, from apps/web with DATABASE_URL set (in production: deploy/README.md, "Shared exercise links"):
//   node scripts/refs.mjs
const { pool } = await import("../lib/server/db.ts");
const { REF_CRITERIA, REF_STEPS, summarizeRefs } = await import("../lib/refs.ts");
if (!process.env.DATABASE_URL) { console.error("Set DATABASE_URL first."); process.exit(1); }

const db = pool();
const head = (label) => `${label.padEnd(44)} ${REF_STEPS.map((s) => s.padStart(8)).join(" ")}`;
const row = (label, c) => `${label.padEnd(44)} ${REF_STEPS.map((s) => String(c[s]).padStart(8)).join(" ")}`;

const places = summarizeRefs((await db.query("select ref, step, count(*)::int as n from ref_step group by ref, step")).rows);
console.log(head("place (ref)"));
for (const p of places) console.log(row(p.ref, p.counts));
if (places.length === 0) console.log("  nothing counted yet");

const byExercise = summarizeRefs((await db.query("select ref || ' · ' || scenario as ref, step, count(*)::int as n from ref_step group by ref, scenario, step")).rows);
if (byExercise.length) {
  console.log(`\n${head("place · exercise")}`);
  for (const p of byExercise) console.log(row(p.ref, p.counts));
}

const best = places.reduce((m, p) => Math.max(m, p.counts.account), 0);
console.log(`\nSignal fixed before measuring (F, experiment 3, counted in accounts): one place brings ${REF_CRITERIA.accounts} accounts or more: ${best >= REF_CRITERIA.accounts ? "yes" : `not yet (the most is ${best})`}`);
await db.end();
