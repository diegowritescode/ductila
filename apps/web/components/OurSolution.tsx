"use client";
import { useMemo, useState } from "react";
import { diffModels, loadModel, type Change } from "@strukt/model";
import type { Grade } from "@strukt/scenarios";
import type { ModelDoc } from "@/lib/doc";
import type { Messages } from "@/lib/i18n";

interface Props { start: ModelDoc; solution: ModelDoc; grade: Grade | null; t: Messages; onCompare: () => void }

/** Durations are microseconds; ratios between 0 and 1 are shares. */
const DURATION = /Us$/;
const SHARE = new Set(["autoscale.targetUtilization", "steadyHitRatio", "hitRatio", "policy.budgetRatio", "probability"]);

/**
 * Our solution, once the exercise is solved (10, idea 4; ADR-007 amendment): what it changes in the starting design,
 * what it costs and how much traffic it holds next to the player's design, and a way to compare the two on the
 * same traffic. Asked for, so a player who wants the third star alone does not see it by accident.
 */
export default function OurSolution({ start, solution, grade, t, onCompare }: Props) {
  const [open, setOpen] = useState(false);
  const s = t.sol;
  const changes = useMemo<Change[]>(() => {
    const a = loadModel(start), b = loadModel(solution);
    return a.ok && b.ok ? diffModels(a.model, b.model) : [];
  }, [start, solution]);

  const name = (id: string) => String(solution.nodes[id]?.name ?? start.nodes[id]?.name ?? id);
  const num = (x: number) => x.toLocaleString(t.numberLocale, { maximumFractionDigits: 2 });
  const value = (field: string, v: unknown): string => {
    if (v === undefined || v === null) return s.none;
    if (typeof v === "boolean") return v ? s.yes : s.no;
    if (field === "algorithm") return String(t[v as "roundRobin" | "leastConnections" | "random"] ?? v);
    if (field === "mode") return v === "sync" ? t.sync : t.async;
    if (field === "to" || field === "from") return name(String(v));
    if (typeof v === "number" && DURATION.test(field)) return v >= 1_000_000 ? `${num(v / 1_000_000)} s` : `${num(v / 1000)} ms`;
    if (typeof v === "number" && field === "rateLimitRps") return `${num(v)}/s`;
    if (typeof v === "number" && SHARE.has(field)) return num(v);
    return typeof v === "number" ? num(v) : JSON.stringify(v);
  };

  // One line per component or connection, its changes in a row, in the order the design panel lists settings.
  const order = Object.keys(s.fields);
  const rank = (field: string) => { const i = order.indexOf(field); return i < 0 ? order.length : i; };
  // Settings with no words for them (a distribution's shape, say) are left out of what something new carries.
  const carried = (settings: { field: string; value: unknown }[]) => settings.filter((x) => x.field in s.fields).sort((a, b) => rank(a.field) - rank(b.field))
    .map((x) => `${s.fields[x.field]} ${value(x.field, x.value)}`);
  const lines: { key: string; who: string; what: { rank: number; text: string }[] }[] = [];
  for (const c of changes) {
    const key = "node" in c ? `n:${c.node}` : `e:${c.edge}`;
    const who = "node" in c ? name(c.node) : `${name(c.from)} → ${name(c.to)}`;
    const text = c.op === "nodeAdded" ? [s.added(t.kinds[c.kind as keyof typeof t.kinds] ?? c.kind), ...carried(c.settings)].join(", ")
      : c.op === "nodeRemoved" ? s.removed
      : c.op === "edgeAdded" ? [s.edgeAdded(c.mode === "sync" ? t.sync : t.async), ...carried(c.settings)].join(", ")
      : c.op === "edgeRemoved" ? s.edgeRemoved
      : `${s.fields[c.field] ?? c.field}: ${value(c.field, c.before)} → ${value(c.field, c.after)}`;
    const item = { rank: "field" in c ? rank(c.field) : -1, text };
    const last = lines.at(-1);
    if (last?.key === key) last.what.push(item);
    else lines.push({ key, who, what: [item] });
  }
  for (const l of lines) l.what.sort((a, b) => a.rank - b.rank);

  const holds = (m: number) => s.holds(num(m), m === 1);
  return (
    <section className="card solution" aria-labelledby="solution-title">
      <h2 id="solution-title">{s.title}</h2>
      {!open ? <button type="button" onClick={() => setOpen(true)}>{s.show}</button> : (
        <>
          <p className="muted">{s.what}</p>
          {grade && <p>{s.measures(num(grade.reference.cost), holds(grade.reference.margin), num(grade.cost), holds(grade.margin))}</p>}
          <p>{s.changes}</p>
          <ul className="changes">
            {lines.map((l) => <li key={l.key}><strong>{l.who}</strong>: {l.what.map((w) => w.text).join("; ")}.</li>)}
          </ul>
          <div className="row">
            <button type="button" className="primary" onClick={onCompare}>{s.compare}</button>
            <button type="button" onClick={() => setOpen(false)}>{s.hide}</button>
          </div>
        </>
      )}
    </section>
  );
}
