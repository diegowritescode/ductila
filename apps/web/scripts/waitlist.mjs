// The waitlist experiment (ADR-026): what the criterion says, the list for a spreadsheet, or deleting an address.
// Usage, from apps/web with DATABASE_URL set (in production: deploy/README.md, "The waitlist"):
//   node scripts/waitlist.mjs report           visits and signups per message and language, and the criterion
//   node scripts/waitlist.mjs csv              one line per address, for writing to the list
//   node scripts/waitlist.mjs delete <EMAIL>   deletes one address, when its owner asks
const { pool } = await import("../lib/server/db.ts");
const { CRITERIA, VARIANTS, normalEmail, summarize } = await import("../lib/waitlist.ts");
if (!process.env.DATABASE_URL) { console.error("Set DATABASE_URL first."); process.exit(1); }

const [command = "report", arg] = process.argv.slice(2);
const db = pool();
const pct = (x) => (x === null ? "-" : `${(x * 100).toFixed(1)} %`);

if (command === "report") {
  const visits = (await db.query("select variant, locale, count(*)::int as n from waitlist_visit group by variant, locale")).rows;
  const random = (await db.query("select variant, locale, count(*)::int as n from waitlist_signup where assigned = 'random' group by variant, locale")).rows;
  const previews = (await db.query("select count(*)::int as n from waitlist_signup where assigned = 'link'")).rows[0].n;
  const refs = new Map();
  const ref = (name) => refs.get(name ?? "(none)") ?? refs.set(name ?? "(none)", { visits: 0, signups: 0 }).get(name ?? "(none)");
  for (const r of (await db.query("select ref, count(*)::int as n from waitlist_visit group by ref")).rows) ref(r.ref).visits = r.n;
  for (const r of (await db.query("select ref, count(*)::int as n from waitlist_signup group by ref")).rows) ref(r.ref).signups = r.n;
  const total = summarize(visits, random);
  const line = (label, s) => {
    for (const v of VARIANTS) {
      const c = s.byVariant[v];
      console.log(`${label.padEnd(4)} ${v.padEnd(10)} ${String(c.visits).padStart(7)} ${String(c.signups).padStart(8)} ${pct(c.rate).padStart(8)}`);
    }
  };
  console.log(`${"".padEnd(4)} ${"message".padEnd(10)} ${"visits".padStart(7)} ${"signups".padStart(8)} ${"rate".padStart(8)}`);
  line("all", total);
  for (const locale of ["es", "en"]) line(locale, summarize(visits.filter((r) => r.locale === locale), random.filter((r) => r.locale === locale)));
  console.log(`\nSignups from a link that named the message (previews, left out above): ${previews}.`);
  console.log(`\nWhere the links were shared (ref):`);
  for (const [name, r] of [...refs].sort((a, b) => b[1].visits - a[1].visits)) console.log(`  ${name.padEnd(32)} ${String(r.visits).padStart(7)} visits ${String(r.signups).padStart(6)} signups`);
  const say = {
    yes: `yes: "${total.best}"`,
    no: "no: no message leads by that much",
    insufficient: `not enough yet (every message needs ${CRITERIA.minVisits} visits)`,
  };
  console.log(`\nCriterion fixed before measuring (F, experiment 1): one message gets at least ${CRITERIA.lead} times the signups per visit of each other one, with ${CRITERIA.minVisits} visits or more per message: ${say[total.leader]}`);
} else if (command === "csv") {
  console.log(["email", "locale", "message", "assigned", "ref", "consent", "joined"].join(","));
  for (const r of (await db.query("select * from waitlist_signup order by created_at")).rows) {
    console.log([r.email, r.locale, r.variant, r.assigned, r.ref ?? "", r.consent, new Date(r.created_at).toISOString()].join(","));
  }
} else if (command === "delete") {
  const email = normalEmail(arg);
  if (!email) { console.error("Give the address to delete, for example: delete ana@example.com"); process.exit(1); }
  const r = await db.query("delete from waitlist_signup where email = $1", [email]);
  console.log(r.rowCount === 1 ? `Deleted ${email} from the list.` : `${email} is not on the list.`);
} else {
  console.error(`Unknown command "${command}". Use report, csv or delete <EMAIL>.`);
  process.exit(1);
}
await db.end();
