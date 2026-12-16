"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ENGINE_VERSION, type NodeSample } from "@strukt/engine";
import { decodeReplay, encodeReplay, type Envelope } from "@strukt/replay";
import { withFaults, type Scenario } from "@strukt/scenarios";
import { autoLayout, downAt, zoneLabel, type ModelDoc } from "@/lib/doc";
import { messages, type Locale } from "@/lib/i18n";
import { useSim } from "@/lib/useSim";
import { useTimeline } from "@/lib/useTimeline";
import { encoreTicks, useBreakPoint, useBreakReview, useDiagnosis } from "@/lib/useBreakPoint";
import BackLink from "./BackLink";
import { BreakNote, Chart, Verdict } from "./Results";

const Canvas = dynamic(() => import("./Canvas"), { ssr: false });
const IsoView = dynamic(() => import("./IsoView"), { ssr: false });
const noop = () => {};

/** How the embeddable player differs from the page: whether it names Ductila, and where its stored replay lives. */
export interface EmbedOptions { attribution: boolean; page?: string }

export default function ReplayView({ scenarios, locale, stored, embed }: { scenarios: Scenario[]; locale: Locale; stored?: Envelope; embed?: EmbedOptions }) {
  const t = messages[locale];
  const [state, setState] = useState<{ env: Envelope; text: string } | "bad" | "unknown" | null>(null);
  const scenario = state && typeof state === "object" ? scenarios.find((s) => s.id === state.env.scenarioId) ?? null : null;
  const { result, error, replayStatus, runReplay } = useSim(scenario);
  const [view, setView] = useState<"2d" | "iso">("iso");

  useEffect(() => {
    const accept = (env: Envelope | null, text: string) => {
      if (!env) setState("bad");
      else if (!scenarios.some((s) => s.id === env.scenarioId)) setState("unknown");
      else setState({ env, text });
    };
    // A stored replay comes from the server; a link replay travels in the URL fragment.
    if (stored) void encodeReplay(stored).then((text) => accept(stored, text));
    else { const text = window.location.hash.slice(1); void decodeReplay(text).then((env) => accept(env, text)); }
  }, [scenarios, stored]);

  const env = state && typeof state === "object" ? state.env : null;
  useEffect(() => { if (env && scenario) runReplay(env); }, [env, scenario, runReplay]);

  const samples = useMemo(() => result?.run?.samples ?? [], [result]);
  const doc = env && env.model && typeof env.model === "object" ? (env.model as ModelDoc) : null;
  const ranScenario = useMemo(() => (scenario ? withFaults(scenario, env?.faults) : null), [scenario, env]);
  const broke = useBreakPoint(result, doc, ranScenario);
  const why = useDiagnosis(result, doc, broke);
  const review = useBreakReview(doc, broke, why);
  const encore = useMemo(() => encoreTicks(broke, result?.run?.sampleUs ?? 0), [broke, result]);
  const { tick, playing, lastTick, toggle, seek, replaying, skip } = useTimeline(result, samples.length, encore);
  const positions = useMemo(() => (doc?.nodes && doc.edges ? { ...autoLayout(doc), ...(doc.layout ?? {}) } : {}), [doc]);
  const sampleById = useMemo(() => {
    const row = samples[tick];
    if (!row || !result?.run) return null;
    const out: Record<string, NodeSample> = {};
    result.run.nodes.forEach((n, i) => { out[n.id] = row[i]!; });
    return out;
  }, [samples, tick, result]);

  const fracture = useMemo(() => (broke?.origin ? { origin: broke.origin, spread: broke.spread } : null), [broke]);
  const nowUs = (tick + 1) * (result?.run?.sampleUs ?? 0);
  const off = useMemo(() => (result?.run && ranScenario && doc ? downAt(ranScenario.run.faults, doc, nowUs) : []), [result, ranScenario, doc, nowUs]);
  const runNames = useMemo(() => Object.fromEntries(Object.values(doc?.nodes ?? {}).map((n) => [String(n.id), String(n.name)])), [doc]);
  const seekTo = (us: number) => { const step = result?.run?.sampleUs ?? 0; if (step > 0) seek(Math.max(0, Math.min(lastTick, Math.round(us / step) - 1))); };

  if (state === null) return <main className={embed ? "embed" : "play"}><p className="muted">…</p></main>;
  if (state === "bad" || state === "unknown" || !scenario || !doc || !env) {
    if (embed) return <main className="embed"><p>{state === "unknown" ? t.replayUnknown : t.replayBad}</p></main>;
    return <main className="play"><h1>{t.replayTitle}</h1><p>{state === "unknown" ? t.replayUnknown : t.replayBad}</p><BackLink locale={locale} label={t.back} /></main>;
  }
  const text = scenario.text[locale];
  const statusText = !replayStatus ? "" : replayStatus === "engineChanged" ? t.replayStatus.engineChanged(env.engineVersion, ENGINE_VERSION) : replayStatus === "verified" ? t.replayStatus.verified(env.engineVersion) : t.replayStatus[replayStatus];
  const drawable = result?.run && doc.nodes && doc.edges;

  if (embed) {
    // The player: the run, its timeline and its verdict. On a public embed, a line that names Ductila and opens the full page.
    return (
      <main className="embed">
        <header className="embed-head">
          <h1>{text.title}</h1>
          <div className="seg" role="group" aria-label={t.viewLabel}>
            <button type="button" aria-pressed={view === "2d"} onClick={() => setView("2d")}>{t.view2d}</button>
            <button type="button" aria-pressed={view === "iso"} onClick={() => setView("iso")}>{t.viewIso}</button>
          </div>
        </header>
        <div className="canvas">
          {!drawable ? null : view === "2d"
            ? <Canvas doc={doc} positions={positions} samples={sampleById} locked={[]} selected={null} t={t} onMove={noop} onSelect={noop} onConnect={noop} fracture={fracture} nowUs={nowUs} lookAt={replaying ? fracture?.origin.node ?? null : null} off={off} />
            : <IsoView doc={doc} positions={positions} run={result!.run} tick={tick} playing={playing} t={t} fracture={fracture} lookAt={replaying ? fracture?.origin.node ?? null : null} />}
        </div>
        <div className="timeline">
          <button type="button" disabled={samples.length === 0} onClick={toggle}>{playing ? t.pauseTimeline : t.playTimeline}</button>
          <input type="range" id="tick" aria-label={t.time} min={0} max={lastTick} value={tick} disabled={samples.length === 0} onChange={(e) => seek(Number(e.target.value))} />
          <span className="clock">{(tick / 10).toFixed(1)} s</span>
            {replaying && <button type="button" className="encore-skip" onClick={skip}>{t.encoreSkip}</button>}
        </div>
        <footer className="embed-foot">
          <span className="embed-result">
            {error ? <span className="badge invalid">{t.issues[error] ?? error}</span> : result && <span className={`badge ${result.pass ? "verified" : "mismatch"} embed-verdict`}>{result.pass ? t.passed : t.failed}</span>}
            {replayStatus && replayStatus !== "verified" && <span className={`badge ${replayStatus}`}>{statusText}</span>}
            <span className="muted">{text.goal}</span>
          </span>
          {embed.attribution && <a className="embed-by" href={embed.page ?? `/${locale}/replay#${state.text}`} target="_blank" rel="noopener">{t.embedBy}</a>}
        </footer>
      </main>
    );
  }

  return (
    // `play-dock`, as on a level: on a wide screen the side column stays in view and scrolls on its own.
    <main className="play play-dock">
      <header className="play-head">
        <div><p className="crumbs"><BackLink locale={locale} label={t.back} /><span className="eyebrow">{t.replayTitle} · {t.trackLabel(scenario.kind)} {scenario.order}</span></p><h1>{text.title}</h1></div>
        <div className="actions"><Link className="button primary" href={`/${locale}/play/${scenario.id}#d=${state.text}`}>{t.openInEditor}</Link></div>
      </header>
      <div className="play-grid">
        <section className="stage">
          <div className="toolbar">
            <div className="seg" role="group" aria-label={t.viewLabel}>
              <button type="button" aria-pressed={view === "2d"} onClick={() => setView("2d")}>{t.view2d}</button>
              <button type="button" aria-pressed={view === "iso"} onClick={() => setView("iso")}>{t.viewIso}</button>
            </div>
          </div>
          <div className="canvas">
            {!drawable ? null : view === "2d"
              ? <Canvas doc={doc} positions={positions} samples={sampleById} locked={[]} selected={null} t={t} onMove={noop} onSelect={noop} onConnect={noop} fracture={fracture} nowUs={nowUs} lookAt={replaying ? fracture?.origin.node ?? null : null} off={off} />
              : <IsoView doc={doc} positions={positions} run={result!.run} tick={tick} playing={playing} t={t} fracture={fracture} lookAt={replaying ? fracture?.origin.node ?? null : null} />}
          </div>
          {view === "iso" && <p className="assumptions">{t.isoKey}</p>}
          <div className="timeline">
            <button type="button" disabled={samples.length === 0} onClick={toggle}>{playing ? t.pauseTimeline : t.playTimeline}</button>
            <input type="range" id="tick" aria-label={t.time} min={0} max={lastTick} value={tick} disabled={samples.length === 0} onChange={(e) => seek(Number(e.target.value))} />
            <span className="clock">{(tick / 10).toFixed(1)} s</span>
            {replaying && <button type="button" className="encore-skip" onClick={skip}>{t.encoreSkip}</button>}
          </div>
          <Chart result={result} scenario={ranScenario ?? scenario} tick={tick} t={t} names={runNames} breakAtUs={broke?.origin?.atUs} />
          <p className="assumptions">{t.assumptions(scenario.run.seed, result?.engineVersion ?? ENGINE_VERSION)}</p>
        </section>
        <aside className="side">
          {replayStatus && <p className={`badge ${replayStatus}`}>{statusText}</p>}
          <section className="card brief"><p>{text.brief}</p><h2>{scenario.kind === "sandbox" ? t.sandboxFree : t.goal}</h2><p>{text.goal}</p></section>
          {scenario.kind === "sandbox" && !!env.faults?.length && (
            <section className="card faults">
              <h2>{t.faultsTitle}</h2>
              <ul className="hints">{env.faults.map((f, i) => <li key={i}>{t.faultLine(f.group !== undefined ? t.zoneWhole(zoneLabel(f.group)) : String(doc.nodes[f.node!]?.name ?? f.node), f.kind, f.atUs / 1e6, f.untilUs / 1e6, f.factor ?? 1)}</li>)}</ul>
            </section>
          )}
          <Verdict result={result} error={error} t={t} />
          {broke && <BreakNote bp={broke} why={why} review={review} names={runNames} t={t} onSeek={seekTo} />}
        </aside>
      </div>
    </main>
  );
}
