"use client";
import { SANDBOX_MAX_FAULTS, type ScenarioFault } from "@strukt/scenarios";
import { zoneLabel, type ModelDoc } from "@/lib/doc";
import type { Messages } from "@/lib/i18n";

interface Props { faults: ScenarioFault[]; doc: ModelDoc; endUs: number; t: Messages; onChange: (f: ScenarioFault[]) => void }

const SEC = 1_000_000;

/** Sandbox: the faults the player injects into the run. A level has its own, and they are part of the problem. */
export default function Faults({ faults, doc, endUs, t, onChange }: Props) {
  // Anything but the client can break.
  const targets = Object.values(doc.nodes).filter((n) => n.kind !== "source").sort((a, b) => String(a.id).localeCompare(String(b.id)));
  // A zone can break as a whole once it has a component in it.
  const zones = [...new Set(targets.map((n) => n.group).filter((g): g is string => typeof g === "string"))].sort();
  const end = endUs / SEC;
  const set = (i: number, f: ScenarioFault) => onChange(faults.map((old, k) => (k === i ? f : old)));
  const secs = (v: string, fallback: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(end, Math.max(0, n)) * SEC : fallback; };
  const add = () => {
    const node = targets[0];
    if (node) onChange([...faults, { node: String(node.id), kind: "down", atUs: 20 * SEC, untilUs: Math.min(endUs, 30 * SEC) }]);
  };
  return (
    <section className="card faults" aria-label={t.faultsTitle}>
      <h2>{t.faultsTitle}</h2>
      <p className="muted">{t.faultsNote}</p>
      {faults.map((f, i) => (
        <fieldset key={i} className="fault">
          <label className="field wide" htmlFor={`fault-${i}-node`}><span>{t.faultNode}</span>
            <select id={`fault-${i}-node`} value={f.group !== undefined ? `group:${f.group}` : f.node} onChange={(e) => {
              const { node: _n, group: _g, ...rest } = f; void _n; void _g;
              if (e.target.value.startsWith("group:")) { set(i, { ...rest, group: e.target.value.slice(6) }); return; }
              // Only a zone can be cut off: a single component goes down instead.
              set(i, { ...rest, kind: rest.kind === "partition" ? "down" : rest.kind, node: e.target.value });
            }}>
              {targets.map((n) => <option key={n.id} value={n.id}>{n.name || n.id}</option>)}
              {zones.map((z) => <option key={z} value={`group:${z}`}>{t.zoneWhole(zoneLabel(z))}</option>)}
            </select>
          </label>
          <label className="field wide" htmlFor={`fault-${i}-kind`}><span>{t.faultKind}</span>
            <select id={`fault-${i}-kind`} value={f.kind} onChange={(e) => {
              const { factor: _drop, ...rest } = f; void _drop;
              set(i, e.target.value === "slow" ? { ...rest, kind: "slow", factor: 10 } : { ...rest, kind: e.target.value === "partition" ? "partition" : "down" });
            }}>
              <option value="down">{t.faultDown}</option><option value="slow">{t.faultSlow}</option>
              {f.group !== undefined && <option value="partition">{t.faultPartition}</option>}
            </select>
          </label>
          <label className="field" htmlFor={`fault-${i}-from`}><span>{t.faultFrom}</span>
            <input id={`fault-${i}-from`} type="number" min={0} max={end} value={f.atUs / SEC} onChange={(e) => { const atUs = secs(e.target.value, f.atUs); set(i, { ...f, atUs, untilUs: Math.max(f.untilUs, atUs) }); }} />
          </label>
          <label className="field" htmlFor={`fault-${i}-to`}><span>{t.faultTo}</span>
            <input id={`fault-${i}-to`} type="number" min={0} max={end} value={f.untilUs / SEC} onChange={(e) => { const untilUs = secs(e.target.value, f.untilUs); set(i, { ...f, untilUs, atUs: Math.min(f.atUs, untilUs) }); }} />
          </label>
          {f.kind === "slow" && (
            <label className="field" htmlFor={`fault-${i}-factor`}><span>{t.faultFactor}</span>
              <input id={`fault-${i}-factor`} type="number" min={1} max={1000} value={f.factor ?? 10} onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) set(i, { ...f, factor: Math.min(1000, Math.max(1, n)) }); }} />
            </label>
          )}
          <button type="button" className="danger" onClick={() => onChange(faults.filter((_, k) => k !== i))}>{t.removeFault}</button>
        </fieldset>
      ))}
      {faults.length < SANDBOX_MAX_FAULTS && targets.length > 0 && <button type="button" onClick={add}>{t.addFault}</button>}
    </section>
  );
}
