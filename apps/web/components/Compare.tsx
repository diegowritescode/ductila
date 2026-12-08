"use client";
import { useEffect, useRef, useState } from "react";
import type { Scenario } from "@strukt/scenarios";
import type { ModelDoc } from "@/lib/doc";
import type { Messages } from "@/lib/i18n";
import { track } from "@/lib/consent";
import { COMPARE_SEEDS, useCompare } from "@/lib/useCompare";
import { measuredWindows } from "./Results";

/**
 * `solution`: our solution, once the exercise is solved (10, idea 4). `ask`: a number that changes when the player
 * asks, from elsewhere on the page, to compare theirs with our solution; the comparison then runs.
 */
interface Props { scenario: Scenario; start: ModelDoc; current: ModelDoc; locale: string; t: Messages; solution?: ModelDoc | null; ask?: number }

const pct = (v: number) => `${(v * 100).toFixed(1)} %`;
const ms = (us: number) => `${Math.round(us / 1000)} ms`;

/**
 * The player's design against another on the same traffic: the level's starting design, or one the player
 * kept as the reference. Both run on the same seeds, so the difference comes from the design. In the code
 * the other design is A and the player's is B; on screen they are "Starting" (or "Reference") and "Yours".
 */
export default function Compare({ scenario, start, current, locale, t, solution = null, ask = 0 }: Props) {
  const [pinned, setPinned] = useState<ModelDoc | null>(null);
  const [againstSolution, setAgainstSolution] = useState(false);
  const [compared, setCompared] = useState<string | null>(null);
  const { running, data, error, compare, clear } = useCompare(scenario);
  const ours = againstSolution && solution !== null;
  const a = ours ? solution : pinned ?? start;
  const key = JSON.stringify([a, current]);
  const nameA = ours ? t.cmpSolution : pinned ? t.cmpPinned : t.cmpStart;
  const colA = ours ? t.cmpColSolution : pinned ? t.cmpColPinned : t.cmpColStart;
  const go = () => { setCompared(key); compare(a, current); };
  // Asked from our solution's card: compare against it now.
  const asked = useRef(ask);
  useEffect(() => {
    if (ask === asked.current || !solution) return;
    asked.current = ask;
    setAgainstSolution(true);
    setCompared(JSON.stringify([solution, current]));
    compare(solution, current);
  }, [ask, solution, current, compare]);
  const stale = data !== null && compared !== key;
  const c = data?.comparison;
  // The north metric (ADR-016): one event per comparison that finished. Sent only with consent.
  const counted = useRef<unknown>(null);
  useEffect(() => {
    if (!data || counted.current === data) return;
    counted.current = data;
    track("comparisonRun", { scenarioId: scenario.id, verdict: data.comparison.verdict }, locale);
  }, [data, scenario.id, locale]);

  return (
    <section className="card compare" id="compare-card" aria-label={t.cmpTitle}>
      <h2>{t.cmpTitle}</h2>
      <p className="muted">{t.cmpWhat(nameA)}</p>
      <div className="row">
        <button type="button" className="primary" disabled={running} onClick={go}>{running ? t.cmpRunning : t.cmpRun}</button>
        <button type="button" onClick={() => { setPinned(structuredClone(current)); setAgainstSolution(false); clear(); }}>{t.cmpPin}</button>
        {(pinned || ours) && <button type="button" onClick={() => { setPinned(null); setAgainstSolution(false); clear(); }}>{t.cmpUnpin}</button>}
        {solution && !ours && <button type="button" onClick={() => { setAgainstSolution(true); clear(); }}>{t.cmpUseSolution}</button>}
      </div>
      {error && <p className="bad">{t.cmpError(error.side === "a" ? nameA : error.side === "b" ? t.cmpCurrent : "", t.issues[error.code] ?? error.code)}</p>}
      {c && data && (
        <div className={stale ? "cmp-result stale" : "cmp-result"}>
          {stale && <p className="muted">{t.cmpStale}</p>}
          <p className={`cmp-verdict ${c.verdict}`}><strong>{c.verdict === "bBetter" ? t.cmpBBetter : c.verdict === "aBetter" ? t.cmpABetter(nameA) : t.cmpNoDifference}</strong></p>
          <p className="muted">{c.verdict === "noClearDifference" ? t.cmpWins(c.aWins, c.bWins, c.seeds.length) : t.cmpDecided(Math.max(c.aWins, c.bWins), c.seeds.length, t.cmpBy[c.decidedBy])}</p>
          <table>
            <thead><tr><th scope="col" /><th scope="col">{colA}</th><th scope="col">{t.cmpColYours}</th></tr></thead>
            <tbody>
              <tr><th scope="row">{t.cmpPasses}</th><td>{c.a.passes} / {c.seeds.length}</td><td>{c.b.passes} / {c.seeds.length}</td></tr>
              <tr><th scope="row">{t.cmpServed}</th><td>{pct(c.a.successRatio)}</td><td>{pct(c.b.successRatio)}</td></tr>
              <tr><th scope="row">{t.cmpP99}</th><td>{c.a.p99Us > 0 ? ms(c.a.p99Us) : "–"}</td><td>{c.b.p99Us > 0 ? ms(c.b.p99Us) : "–"}</td></tr>
            </tbody>
          </table>
          {(data.limits.a > 0 || data.limits.b > 0) && <p className="bad">{t.cmpLimits([data.limits.a > 0 ? colA : "", data.limits.b > 0 ? t.cmpColYours : ""].filter(Boolean).join(", "))}</p>}
          <Overlay series={data.series} scenario={scenario} t={t} names={[colA, t.cmpColYours]} />
          <PerSeed diffs={c.successRatioDiff} seeds={c.seeds} t={t} />
          <p className="assumptions">{t.cmpNote(COMPARE_SEEDS, c.engineVersion)}</p>
        </div>
      )}
    </section>
  );
}

/** Served per window by two designs on the same traffic, over what arrived; the measured windows shaded. */
export function Overlay({ series, scenario, t, names }: { series: NonNullable<ReturnType<typeof useCompare>["data"]>["series"]; scenario: Scenario; t: Messages; names: [string, string] }) {
  const W = 420, H = 150, L = 34, R = 6, T = 8, B = 20;
  const n = series.arrivals.length;
  const max = Math.max(1, ...series.arrivals, ...series.a, ...series.b);
  const x = (i: number) => L + ((i + 0.5) / n) * (W - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const line = (vs: number[]) => vs.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const secs = series.endUs / 1_000_000;
  const xs = (s: number) => L + (s / secs) * (W - L - R);
  const step = secs > 60 ? 20 : 10;
  return (
    <figure className="chart cmp-chart">
      <figcaption>{t.cmpChart}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.cmpChart}>
        {measuredWindows(scenario.objective, series.endUs).map((w) => <rect key={`${w.from}-${w.to}`} className="window" x={xs(w.from)} y={T} width={Math.max(0, xs(w.to) - xs(w.from))} height={H - T - B} />)}
        {[0, 0.5, 1].map((f) => <g key={f}><line className="grid" x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} /><text className="tick" x={L - 5} y={y(max * f) + 4} textAnchor="end">{Math.round(max * f)}</text></g>)}
        {Array.from({ length: Math.floor(secs / step) + 1 }, (_, i) => i * step).map((s) => <text key={s} className="tick" x={xs(s)} y={H - 5} textAnchor="middle">{s} s</text>)}
        <path className="arrivals" d={line(series.arrivals)} />
        <path className="served-a" d={line(series.a)} />
        <path className="served" d={line(series.b)} />
      </svg>
      <div className="legend"><span><i className="sw arrivals" />{t.arrivals}</span><span><i className="sw served-a" />{names[0]}</span><span><i className="sw served" />{names[1]}</span></div>
    </figure>
  );
}

/** One mark per seed: how many points of served requests the player's design gains or loses on the same traffic. */
function PerSeed({ diffs, seeds, t }: { diffs: number[]; seeds: number[]; t: Messages }) {
  return (
    <div className="cmp-seeds">
      <span className="muted">{t.cmpPerSeed}</span>
      <ul>{diffs.map((d, i) => <li key={seeds[i]} className={d > 0.005 ? "ok" : d < -0.005 ? "bad" : ""}>{d > 0 ? "+" : ""}{(d * 100).toFixed(1)}</li>)}</ul>
    </div>
  );
}
