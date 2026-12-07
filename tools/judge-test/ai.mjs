// E-14, the AI part: one prompt per exercise, and the site's own judge for an answer.
//   node tools/judge-test/ai.mjs prompts <dir>              -> <dir>/<id>.md, what a player sees, in Spanish
//   node tools/judge-test/ai.mjs judge <id> <answer.json>   -> the result, as a player reads it
// An answer is {"explanation": "...", "model": {...}}, or the model alone.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const { LIBRARY, loadScenario, checkSubmission, localizedModel } = await import("../../packages/scenarios/src/index.ts");
const { breakPoint } = await import("../../packages/report/src/index.ts");
const { loadModel } = await import("../../packages/model/src/index.ts");
const schemaText = readFileSync(new URL("../../packages/model/src/schema.ts", import.meta.url), "utf8");

const exercises = LIBRARY.map((d) => loadScenario(d)).filter((r) => r.ok && r.scenario.kind !== "sandbox");
const sec = (us) => `${Math.round(us / 1e5) / 10}`.replace(".", ",");

function rulesInWords(s, start) {
  const name = (id) => start.nodes[id]?.name ?? id;
  const c = s.constraints;
  const out = ["No puedes cambiar el tráfico: las fuentes (kind \"source\") y sus fases quedan como están, y no puedes agregar otra fuente."];
  if (c.locked.length) out.push(`No puedes cambiar ni borrar estos componentes: ${c.locked.map((id) => `${name(id)} (id "${id}")`).join(", ")}.`);
  if (c.allowedKinds) out.push(`Solo puedes agregar componentes de estos tipos: ${c.allowedKinds.join(", ")}.`);
  if (c.maxNodes) out.push(`El diseño puede tener como máximo ${c.maxNodes} componentes, contando los que ya hay.`);
  for (const [id, n] of Object.entries(c.maxCapacity)) out.push(`En ${name(id)} (id "${id}"), instancias × concurrencia no puede pasar de ${n}.`);
  if (s.robustness) out.push(`Tu diseño debe pasar también en al menos ${s.robustness.minPasses} de ${s.robustness.variations} variaciones de la corrida (otras semillas y pequeños cambios del tráfico).`);
  return out;
}

// The case, brief, goal, rules and starting design: no hints, no lesson, no reference solution.
function prompt(r) {
  const s = r.scenario, t = s.text.es, start = localizedModel(s, "es"), k = t.case;
  const story = k ? [
    `### El caso\n\n${k.lead}`,
    ...k.sections.map((x) => `**${x.title}.** ${x.body}`),
    k.timeline.length ? `**Lo que pasó, en orden:**\n${k.timeline.map((m) => `- ${m.at}: ${m.text}`).join("\n")}${k.clock ? `\n(${k.clock})` : ""}` : "",
    `**Tu papel.** ${k.role}`,
    k.simplified.length ? `**Lo que simplifica el modelo:**\n${k.simplified.map((x) => `- ${x}`).join("\n")}` : "",
  ].filter(Boolean).join("\n\n") : "";
  const faults = s.run.faults.length
    ? s.run.faults.map((f) => `- ${f.kind} en ${f.node ?? f.group}${f.factor ? ` (×${f.factor})` : ""}, del segundo ${sec(f.atUs)} al ${sec(f.untilUs)}`).join("\n")
    : "- ninguna";
  return `# Ejercicio: ${t.title}

${story}

### El resumen

${t.brief}

### La meta

${t.goal}

En el formato del juez: \`${JSON.stringify(s.objective)}\` (los tiempos van en microsegundos).

### Las reglas

${rulesInWords(s, start).map((x) => `- ${x}`).join("\n")}

La corrida dura ${sec(s.run.endUs)} segundos. Fallas programadas en la corrida:
${faults}

### El diseño inicial, que falla

\`\`\`json
${JSON.stringify(start, null, 2)}
\`\`\`

### El formato del modelo

Este es el esquema del formato, con sus comentarios. Los campos con valor por defecto se pueden omitir.

\`\`\`ts
${schemaText}
\`\`\`
`;
}

function judge(r, raw) {
  let answer;
  try { answer = JSON.parse(raw); } catch { return "RESULT: unreadable (not JSON)"; }
  const design = answer.model ?? answer;
  const res = checkSubmission(r.scenario, r.model, design, { sampleUs: 100_000 });
  const lines = [`RESULT: ${res.pass ? "PASS" : "FAIL"}`];
  if (res.modelIssues.length) lines.push(`El diseño no se pudo correr: ${res.modelIssues.map((i) => `${i.code}${i.path ? ` en ${i.path}` : ""}${i.detail ? ` (${i.detail})` : ""}`).join("; ")}`);
  if (res.violations.length) lines.push(`El diseño rompe las reglas del ejercicio, así que no se corrió: ${res.violations.map((v) => JSON.stringify(v)).join("; ")}`);
  for (const c of res.evaluation?.checks ?? []) {
    const v = c.code === "p99" ? `${Math.round(c.value / 1000)} ms (límite ${Math.round(c.limit / 1000)} ms)`
      : c.code === "successRatio" ? `${(c.value * 100).toFixed(1)} % atendidas (mínimo ${(c.limit * 100).toFixed(0)} %)`
      : `${c.value} (límite ${c.limit})`;
    const w = c.fromUs !== undefined || c.toUs !== undefined ? ` entre los segundos ${sec(c.fromUs ?? 0)} y ${c.toUs !== undefined ? sec(c.toUs) : "el final"}` : "";
    lines.push(`- ${c.pass ? "Cumple" : "No cumple"}: ${c.code}${c.node ? ` en ${c.node}` : ""}${w}: ${v}`);
  }
  if (res.robustness) lines.push(`Variaciones: pasa en ${res.robustness.passes} de ${res.robustness.total} (hacen falta ${res.robustness.required}).`);
  if (res.run && !res.pass) {
    // The "Where it broke" card, in words.
    const bp = breakPoint(loadModel(design).model, res.run, { faults: r.scenario.run.faults });
    if (bp?.origin) {
      const nm = (n) => design.nodes?.[n]?.name ?? n;
      const what = { saturated: "se llenó", rejecting: "empezó a rechazar llamadas", timingOut: "empezó a agotar el tiempo de sus llamadas" }[bp.origin.cause];
      const spread = bp.spread.length ? ` Después cedieron: ${bp.spread.map((e) => `${nm(e.node)} (segundo ${sec(e.atUs)})`).join(", ")}.` : "";
      lines.push(`Dónde se rompió primero: ${nm(bp.origin.node)} ${what} en el segundo ${sec(bp.origin.atUs)}.${spread}`);
    }
  }
  return lines.join("\n");
}

const [cmd, a, b] = process.argv.slice(2);
if (cmd === "prompts" && a) {
  mkdirSync(a, { recursive: true });
  for (const r of exercises) writeFileSync(join(a, `${r.scenario.id}.md`), prompt(r));
  console.log(exercises.map((r) => r.scenario.id).join(" "));
} else if (cmd === "judge" && a && b) {
  const r = exercises.find((x) => x.scenario.id === a);
  if (!r) { console.error(`No exercise "${a}".`); process.exit(1); }
  console.log(judge(r, readFileSync(b, "utf8")));
} else {
  console.error("Usage: node tools/judge-test/ai.mjs prompts <dir> | judge <id> <answer.json>");
  process.exit(1);
}
