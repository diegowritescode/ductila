"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ENGINE_VERSION, type NodeSample } from "@strukt/engine";
import type { Scenario } from "@strukt/scenarios";
import { autoLayout, freshId, NODE_KINDS, template, type Json, type ModelDoc } from "@/lib/doc";
import { messages, type Locale } from "@/lib/i18n";
import { useSim } from "@/lib/useSim";
import Inspector from "./Inspector";
import { Chart, Verdict } from "./Results";

const Canvas = dynamic(() => import("./Canvas"), { ssr: false });
const IsoView = dynamic(() => import("./IsoView"), { ssr: false });

type Selection = { type: "node" | "edge"; id: string } | null;

export default function Play({ scenario, locale }: { scenario: Scenario; locale: Locale }) {
  const t = messages[locale];
  const text = scenario.text[locale];
  const start = scenario.model as ModelDoc;
  const [doc, setDoc] = useState<ModelDoc>(() => structuredClone(start));
  const [positions, setPositions] = useState(() => ({ ...autoLayout(start), ...(start.layout ?? {}) }));
  const [selected, setSelected] = useState<Selection>(null);
  const [hints, setHints] = useState(0);
  const [layoutKey, setLayoutKey] = useState(0);
  const [view, setView] = useState<"2d" | "iso">("2d");
  const [tick, setTick] = useState(0);
  const [playing, setPlaying] = useState(false);
  const { running, result, error, run } = useSim(scenario);

  // Run the starting design once, so the first thing the player sees is the failure.
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; run(start); } }, [run, start]);

  const samples = result?.run?.samples ?? [];
  const lastTick = Math.max(0, samples.length - 1);
  useEffect(() => { setTick(0); setPlaying(samples.length > 0); }, [result]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0, prev = 0, acc = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setTick(lastTick); setPlaying(false); return; }
    const frame = (ts: number) => {
      acc += prev ? Math.min(100, ts - prev) : 0;
      prev = ts;
      const adv = Math.floor(acc / 12.5); // 8x real time at 100 ms per sample
      if (adv > 0) {
        acc -= adv * 12.5;
        setTick((k) => { const n = Math.min(lastTick, k + adv); if (n >= lastTick) setPlaying(false); return n; });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, lastTick]);

  const sampleById = useMemo(() => {
    const row = samples[tick];
    if (!row || !result?.run) return null;
    const out: Record<string, NodeSample> = {};
    result.run.nodes.forEach((n, i) => { out[n.id] = row[i]!; });
    return out;
  }, [samples, tick, result]);

  const locked = scenario.constraints.locked;
  const allowed = scenario.constraints.allowedKinds ?? [...NODE_KINDS];
  const selNode = selected?.type === "node" ? doc.nodes[selected.id] ?? null : null;
  const selEdge = selected?.type === "edge" ? doc.edges[selected.id] ?? null : null;

  const setNode = (n: Json) => setDoc((d) => ({ ...d, nodes: { ...d.nodes, [n.id]: n } }));
  const setEdge = (e: Json) => setDoc((d) => ({ ...d, edges: { ...d.edges, [e.id]: e } }));
  const remove = () => {
    if (!selected) return;
    setDoc((d) => {
      if (selected.type === "edge") { const { [selected.id]: _gone, ...edges } = d.edges; void _gone; return { ...d, edges }; }
      const { [selected.id]: _gone, ...nodes } = d.nodes; void _gone;
      const edges = Object.fromEntries(Object.entries(d.edges).filter(([, e]) => e.from !== selected.id && e.to !== selected.id));
      return { ...d, nodes, edges };
    });
    setSelected(null);
  };
  const addNode = (kind: string) => {
    const id = freshId(doc.nodes, kind === "loadBalancer" ? "lb" : kind);
    const name = t.kinds[kind as keyof typeof t.kinds] ?? kind;
    setDoc((d) => ({ ...d, nodes: { ...d.nodes, [id]: template(kind, id, name) } }));
    const ys = Object.values(positions).map((p) => p.y);
    setPositions((p) => ({ ...p, [id]: { x: 415, y: (ys.length ? Math.max(...ys) : 0) + 170 } }));
    setSelected({ type: "node", id });
  };
  const connect = (from: string, to: string) => {
    if (Object.values(doc.edges).some((e) => e.from === from && e.to === to)) return;
    const id = freshId(doc.edges, "c");
    const fromKind = doc.nodes[from]?.kind;
    const edge: Json = fromKind === "queue" ? { id, from, to, mode: "async" } : fromKind === "source" ? { id, from, to, mode: "sync" } : { id, from, to, mode: "sync", policy: { timeoutUs: 1_000_000 } };
    setEdge(edge);
    setSelected({ type: "edge", id });
  };
  const reset = () => { setDoc(structuredClone(start)); setPositions({ ...autoLayout(start), ...(start.layout ?? {}) }); setSelected(null); setLayoutKey((k) => k + 1); };

  return (
    <main className="play">
      <header className="play-head">
        <Link href={`/${locale}`} className="back">← {t.back}</Link>
        <div><p className="eyebrow">{t.level} {scenario.order}</p><h1>{text.title}</h1></div>
        <div className="actions">
          <button type="button" onClick={reset}>{t.reset}</button>
          <button type="button" className="primary" disabled={running} onClick={() => run(doc)}>{running ? t.running : t.run}</button>
        </div>
      </header>

      <div className="play-grid">
        <section className="stage" aria-label={t.design}>
          <div className="toolbar">
            <div className="seg" role="group" aria-label={t.viewLabel}>
              <button type="button" aria-pressed={view === "2d"} onClick={() => setView("2d")}>{t.view2d}</button>
              <button type="button" aria-pressed={view === "iso"} onClick={() => setView("iso")}>{t.viewIso}</button>
            </div>
            {view === "2d" ? (
              <>
                <span className="eyebrow">{t.addNode}</span>
                {allowed.map((k) => <button key={k} type="button" onClick={() => addNode(k)}>{t.kinds[k as keyof typeof t.kinds] ?? k}</button>)}
              </>
            ) : <span className="muted">{t.isoNote}</span>}
          </div>
          <div className="canvas">
            {view === "2d" ? (
              <Canvas key={layoutKey} doc={doc} positions={positions} samples={sampleById} locked={locked} selected={selected} t={t}
                onMove={(id, x, y) => setPositions((p) => ({ ...p, [id]: { x, y } }))} onSelect={setSelected} onConnect={connect} />
            ) : <IsoView doc={doc} positions={positions} run={result?.run ?? null} tick={tick} playing={playing} t={t} />}
          </div>
          {view === "iso" && <p className="assumptions">{t.isoKey}</p>}
          <div className="timeline">
            <button type="button" disabled={samples.length === 0} onClick={() => { if (tick >= lastTick) setTick(0); setPlaying((p) => !p); }}>{playing ? t.pauseTimeline : t.playTimeline}</button>
            <input type="range" id="tick" aria-label={t.time} min={0} max={lastTick} value={tick} disabled={samples.length === 0} onChange={(e) => { setPlaying(false); setTick(Number(e.target.value)); }} />
            <span className="clock">{(tick / 10).toFixed(1)} s</span>
          </div>
          <Chart result={result} scenario={scenario} tick={tick} t={t} />
          <p className="assumptions">{t.assumptions(scenario.run.seed, ENGINE_VERSION)}</p>
        </section>

        <aside className="side">
          <section className="card brief">
            <p>{text.brief}</p>
            <h2>{t.goal}</h2>
            <p>{text.goal}</p>
          </section>
          <Verdict result={result} error={error} t={t} />
          {result?.pass && <section className="card lesson"><h2>{t.lesson}</h2><p>{text.lesson}</p></section>}
          <section className="card">
            <h2>{t.design}</h2>
            <Inspector node={selNode} edge={selEdge} edgeFromKind={selEdge ? doc.nodes[selEdge.from]?.kind ?? null : null}
              locked={selNode ? locked.includes(selNode.id) : false} t={t} onNode={setNode} onEdge={setEdge} onRemove={remove} />
          </section>
          {text.hints.length > 0 && (
            <section className="card">
              <h2>{t.hints}</h2>
              <ol className="hints">{text.hints.slice(0, hints).map((h) => <li key={h}>{h}</li>)}</ol>
              {hints < text.hints.length && <button type="button" onClick={() => setHints((h) => h + 1)}>{t.showHint}</button>}
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
