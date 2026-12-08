/*
 * `pnpm scenario:audit [id or file ...]`: audits scenarios before they ship (10, idea 15). With no argument, every
 * scenario in the library; a file is a scenario not in the library yet. Prints each one's problems, and with
 * `--verbose` its traps and the moments of its case. Exits 1 when any scenario has a problem.
 */
import { readFileSync } from "node:fs";
import { LIBRARY, auditScenario, loadScenario } from "../../packages/scenarios/src/index.ts";

const args = process.argv.slice(2);
const verbose = args.includes("--verbose");
const wanted = args.filter((a) => a !== "--verbose");
const library = LIBRARY.map((raw) => loadScenario(raw)).flatMap((l) => (l.ok ? [l] : []));
const picked = wanted.length === 0 ? library : wanted.map((w) => {
  const found = library.find((l) => l.scenario.id === w);
  if (found) return found;
  const l = loadScenario(JSON.parse(readFileSync(w, "utf8")));
  if (!l.ok) { console.error(`${w}: ${l.detail}`); process.exit(2); }
  return l;
});

let bad = 0;
for (const { scenario, model } of picked) {
  const a = auditScenario(scenario, model);
  if (a.problems.length) bad++;
  console.log(`${a.problems.length ? "FAIL" : "ok  "}  ${a.scenarioId}${a.problems.length ? `: ${a.problems.join(", ")}` : ""}`);
  if (!verbose) continue;
  console.log(`      start serves ${a.start.servedPct} %, ${a.start.failed} requests fail${a.start.nodes.map((n) => `; ${n.id} turns away ${n.rejected}, loses ${n.lost}, keeps ${n.deadLettered} as dead letters`).join("")}`);
  for (const t of a.traps) console.log(`      trap ${t.code}@${t.node ?? t.edge}: ${t.passed ? "PASSES" : `refused (${t.refusedBy.join(", ") || "the run fails"})`}`);
  for (const m of a.timeline) console.log(`      ${m.at}: ${m.matches.map((x) => `${x.kind}${x.node ? `@${x.node}` : ""} at ${x.atS}`).join(", ") || "nothing then"}; ${m.servedPct} % served around it${m.told ? "" : "  UNTOLD"}`);
}
console.log(`${picked.length - bad} of ${picked.length} ready`);
process.exit(bad ? 1 : 0);
