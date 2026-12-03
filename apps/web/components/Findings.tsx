"use client";
import { useMemo, useState } from "react";
import { loadModel } from "@strukt/model";
import { findings, structure, type Finding } from "@strukt/report";
import type { ModelDoc } from "@/lib/doc";
import type { Messages } from "@/lib/i18n";

const STRUCTURE = new Set<string>(["singlePointOfFailure", "longSyncChain"]);

interface Props { doc: ModelDoc; t: Messages; onSelect: (s: { type: "node" | "edge"; id: string }) => void }

/**
 * What can be said about the design by reading it, without running it. In a level this can give
 * away part of the answer, so the player asks for it. Once open it follows the design as it changes.
 */
export default function Findings({ doc, t, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const list = useMemo<Finding[] | null>(() => {
    if (!open) return null;
    const m = loadModel(doc);
    // Warnings about load first, then what the shape of the design says.
    return m.ok ? [...findings(m.model), ...structure(m.model)] : null;
  }, [doc, open]);

  const nodeName = (id: string) => String(doc.nodes[id]?.name ?? id);
  const where = (f: Finding): string => {
    if (f.node) return nodeName(f.node);
    const e = f.edge ? doc.edges[f.edge] : undefined;
    return e ? `${nodeName(String(e.from))} → ${nodeName(String(e.to))}` : "";
  };

  return (
    <section className="card findings" aria-label={t.fTitle}>
      <h2>{t.fTitle}</h2>
      {!open ? (
        <>
          <p className="muted">{t.fWhat}</p>
          <button type="button" onClick={() => setOpen(true)}>{t.fShow}</button>
        </>
      ) : list === null ? <p className="muted">{t.fInvalid}</p> : list.length === 0 ? <p className="muted">{t.fNone}</p> : (
        <ul>
          {list.map((f) => (
            <li key={`${f.code}|${f.node ?? f.edge}`} className={STRUCTURE.has(f.code) ? "structure" : f.severity}>
              <button type="button" onClick={() => onSelect(f.node ? { type: "node", id: f.node } : { type: "edge", id: f.edge! })}>
                <span className="tag">{STRUCTURE.has(f.code) ? t.fStructure : f.severity === "risk" ? t.fRisk : t.fNote}</span>
                <strong>{where(f)}</strong>
              </button>
              <p>{t.findings[f.code](f.values)}</p>
            </li>
          ))}
        </ul>
      )}
      {open && <p className="assumptions">{t.fCaveat}</p>}
    </section>
  );
}
