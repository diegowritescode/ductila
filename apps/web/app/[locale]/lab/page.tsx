import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RESULTS, THEORY_RESULT, USL_RESULT, USL_TOLERANCE_PCT, median, type Row, type Summary, type TheoryFamily, type UslRow } from "@strukt/lab";
import { isLocale, type Locale } from "@/lib/i18n";
import { lab, type LabText } from "@/lib/lab";
import { pageMetadata } from "@/lib/site";
import { site } from "@/lib/site-text";
import Toc from "@/components/Toc";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({ locale, path: "/lab", title: lab[locale].title, description: lab[locale].metaDescription });
}

const num = (locale: Locale, x: number, digits = 0) => x.toLocaleString(locale === "es" ? "es-CO" : "en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });
/** Lowest to highest of what was measured, or one value when they are the same. */
function range(locale: Locale, xs: number[], unit: string, digits = 0, scale = 1): string {
  if (xs.length === 0) return "–";
  const lo = num(locale, Math.min(...xs) * scale, digits), hi = num(locale, Math.max(...xs) * scale, digits);
  return `${lo === hi ? lo : `${lo} – ${hi}`} ${unit}`.trim();
}
const signed = (locale: Locale, xs: number[]) => { const f = (x: number) => `${x > 0 ? "+" : ""}${num(locale, x, 0)} %`; const lo = Math.min(...xs), hi = Math.max(...xs); return lo === hi ? f(lo) : `${f(lo)} – ${f(hi)}`; };

function Agreement({ ok, t }: { ok: boolean; t: LabText }) {
  return <p className={`badge ${ok ? "verified" : "mismatch"} lab-verdict`}>{ok ? t.agrees : t.differs}</p>;
}

/** Median p50 against load, both sides, on the same axes. */
function Curve({ rows, t }: { rows: Row[]; t: LabText }) {
  const W = 640, H = 220, L = 46, R = 10, T = 10, B = 28;
  const xs = rows.map((r) => r.rps);
  const max = Math.max(...rows.flatMap((r) => [median(r.real.p50Ms), median(r.engine.p50Ms)]));
  const x = (rps: number) => L + ((rps - xs[0]!) / (xs[xs.length - 1]! - xs[0]!)) * (W - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const line = (which: "real" | "engine") => rows.map((r, i) => `${i === 0 ? "M" : "L"}${x(r.rps).toFixed(1)},${y(median(r[which].p50Ms)).toFixed(1)}`).join(" ");
  return (
    <figure className="chart lab-chart">
      <figcaption>{t.saturation.chart}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.saturation.chart}>
        {[0, 0.5, 1].map((f) => <g key={f}><line className="grid" x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} /><text className="tick" x={L - 6} y={y(max * f) + 4} textAnchor="end">{Math.round(max * f)} ms</text></g>)}
        {rows.map((r) => <text key={r.rps} className="tick" x={x(r.rps)} y={H - 8} textAnchor="middle">{r.rps}</text>)}
        <path className="served-a" d={line("real")} />
        <path className="served" d={line("engine")} />
        {rows.map((r) => <g key={r.rps}><circle className="dot-a" cx={x(r.rps)} cy={y(median(r.real.p50Ms))} r={3} /><circle className="dot" cx={x(r.rps)} cy={y(median(r.engine.p50Ms))} r={3} /></g>)}
      </svg>
      <div className="legend"><span><i className="sw served-a" />{t.real}</span><span><i className="sw served" />{t.engine}</span></div>
    </figure>
  );
}

/** Served per second through the spike, real against engine, one small chart per policy. */
function Spike({ id, series, t }: { id: string; series: Summary["series"][string]; t: LabText }) {
  const W = 320, H = 130, L = 34, R = 6, T = 8, B = 20;
  const n = series.arrivals.length;
  const max = Math.max(1, ...series.arrivals, ...series.real, ...series.engine);
  const x = (i: number) => L + ((i + 0.5) / n) * (W - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const line = (vs: number[]) => vs.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <figure className="chart lab-chart">
      <figcaption>{t.retry.policies[id] ?? id}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${t.retry.chart}: ${t.retry.policies[id] ?? id}`}>
        {[0, 1].map((f) => <g key={f}><line className="grid" x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} /><text className="tick" x={L - 5} y={y(max * f) + 4} textAnchor="end">{Math.round(max * f)}</text></g>)}
        {[0, 20, 40, 60].map((s) => <text key={s} className="tick" x={x(s)} y={H - 5} textAnchor="middle">{s} s</text>)}
        <path className="arrivals" d={line(series.arrivals)} />
        <path className="served-a" d={line(series.real)} />
        <path className="served" d={line(series.engine)} />
      </svg>
    </figure>
  );
}

/** Throughput against clients, real and engine, on a doubling axis. */
function Scaling({ rows, t }: { rows: UslRow[]; t: LabText }) {
  const W = 640, H = 220, L = 58, R = 10, T = 10, B = 28;
  const max = Math.max(...rows.flatMap((r) => [...r.real, r.engine]));
  const x = (i: number) => L + (i / (rows.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const line = (of: (r: UslRow) => number) => rows.map((r, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(of(r)).toFixed(1)}`).join(" ");
  return (
    <figure className="chart lab-chart">
      <figcaption>{t.db.chart}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.db.chart}>
        {[0, 0.5, 1].map((f) => <g key={f}><line className="grid" x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} /><text className="tick" x={L - 6} y={y(max * f) + 4} textAnchor="end">{Math.round((max * f) / 100) * 100}</text></g>)}
        {rows.map((r, i) => <text key={r.n} className="tick" x={x(i)} y={H - 8} textAnchor="middle">{r.n}</text>)}
        <path className="served-a" d={line((r) => median(r.real))} />
        <path className="served" d={line((r) => r.engine)} />
        {rows.map((r, i) => <g key={r.n}><circle className="dot-a" cx={x(i)} cy={y(median(r.real))} r={3} /><circle className="dot" cx={x(i)} cy={y(r.engine)} r={3} /></g>)}
      </svg>
      <div className="legend"><span><i className="sw served-a" />{t.real}</span><span><i className="sw served" />{t.engine}</span></div>
    </figure>
  );
}

/** How each family's numbers are written: a wait in ms, a share in %, a count of requests. */
const THEORY_UNITS: Record<TheoryFamily, { unit: string; digits: number }> = { mmc: { unit: "ms", digits: 2 }, md1: { unit: "ms", digits: 1 }, mmck: { unit: "%", digits: 2 }, little: { unit: "", digits: 2 } };

/** The engine against queueing theory: one table per system, the formula against the engine's mean and its seeds. */
function Theory({ locale, t }: { locale: Locale; t: LabText }) {
  const th = THEORY_RESULT, tt = t.theory;
  const families = [...new Set(th.rows.map((r) => r.family))];
  const value = (f: TheoryFamily, x: number) => `${num(locale, x, THEORY_UNITS[f].digits)} ${THEORY_UNITS[f].unit}`.trim();
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const worst = th.rows.reduce((a, b) => (Math.abs(b.errorPct) > Math.abs(a.errorPct) ? b : a));
  const one = (x: number) => `${x > 0 ? "+" : ""}${num(locale, x, 1)} %`;
  const load = (x: number) => `${num(locale, x * 100)} %`;
  return (
    <section id="theory">
      <h2>{tt.title}</h2>
      <p>{tt.intro}</p>
      <p className={`badge ${th.agrees ? "verified" : "mismatch"} lab-verdict`}>{th.agrees ? tt.agrees : tt.differs}</p>
      <ul><li>{tt.worst(th.tolerancePct, one(worst.errorPct), `${tt.families[worst.family].name}, ${load(worst.load)}`)}</li></ul>
      {families.map((f) => (
        <div className="table-wrap" key={f}><table>
          <caption>{tt.families[f].name}: {tt.families[f].measure}</caption>
          <thead><tr><th scope="col">{tt.load}</th><th scope="col">{tt.formula}</th><th scope="col">{t.engine}</th><th scope="col">{tt.difference}</th></tr></thead>
          <tbody>{th.rows.filter((r) => r.family === f).map((r) => <tr key={r.load}><th scope="row">{load(r.load)}</th><td>{value(f, r.formula)}</td><td>{value(f, mean(r.engine))} ({range(locale, r.engine, THEORY_UNITS[f].unit, THEORY_UNITS[f].digits)})</td><td>{one(r.errorPct)}</td></tr>)}</tbody>
        </table></div>
      ))}
      <p>{tt.meaning}</p>
      <p className="assumptions">{tt.version(th.engineVersion, th.seeds.length, th.runSec)}</p>
    </section>
  );
}

/** The engine against a real system: the canonical experiments, with both results (R-03). */
export default async function LabPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = lab[locale];
  const sat = RESULTS.saturation, storm = RESULTS["retry-storm"], usl = USL_RESULT;
  const one = (x: number) => `${x > 0 ? "+" : ""}${num(locale, x, 1)} %`;
  const worstCheck = usl.rows.filter((r) => !r.fitted).reduce((a, b) => (Math.abs(b.errorPct) > Math.abs(a.errorPct) ? b : a));
  const worstVsLaw = Math.max(...usl.rows.map((r) => Math.abs((r.engine - r.law) / r.law) * 100));
  const pct = (xs: number[]) => range(locale, xs, "%", 1, 100);
  const recovery = (xs: (number | null)[]) => (xs.every((x) => x === null) ? t.retry.never : range(locale, xs.filter((x): x is number => x !== null), "s") + (xs.some((x) => x === null) ? ` / ${t.retry.never}` : ""));
  const order = (tiers: string[][]) => tiers.map((tier) => tier.map((id) => t.retry.policies[id] ?? id).join(" = ")).join(" › ");
  const calls = (id: string, which: "real" | "engine") => median(storm.rows.find((r) => r.id === id)![which].dbReceived);
  const times = (which: "real" | "engine") => Math.round((calls("immediate", which) / calls("none", which)) * 10) / 10;
  const verdict = (ok: boolean) => ({ text: ok ? t.agreesShort : t.differsShort, ok });
  return (
    // The wide frame (H98): the experiments in the main column, wide enough for their tables and charts; beside them,
    // a column that stays in view with every section and its verdict, and the data.
    <main className="wide prose reading lab">
      <header className="wide-head"><h1>{t.title}</h1><p className="lede">{t.lede}</p></header>
      <div className="wide-grid">
        <div className="wide-main">
          <section id="check"><h2>{t.checkTitle}</h2><p>{t.check}</p></section>
          <section id="setup"><h2>{t.setupTitle}</h2><ul>{t.setup.map((s) => <li key={s}>{s}</li>)}</ul></section>

          <section id="saturation">
            <h2>{t.saturation.title}</h2>
            <p>{t.saturation.intro}</p>
            {sat.curve && <Agreement ok={sat.curve.agrees} t={t} />}
            {sat.curve && <ul><li>{t.saturation.knee(sat.curve.knee.real, sat.curve.knee.engine)}</li><li>{t.saturation.breaking(sat.curve.breaking.real, sat.curve.breaking.engine)}</li><li>{t.saturation.error(signed(locale, sat.rows.map((r) => r.p50ErrorPct)), signed(locale, sat.rows.map((r) => r.p99ErrorPct)))}</li></ul>}
            <Curve rows={sat.rows} t={t} />
            <div className="table-wrap"><table>
              <thead><tr><th scope="col">{t.saturation.load}</th><th scope="col">p50 · {t.real}</th><th scope="col">p50 · {t.engine}</th><th scope="col">p99 · {t.real}</th><th scope="col">p99 · {t.engine}</th><th scope="col">{t.saturation.served} · {t.real}</th><th scope="col">{t.saturation.served} · {t.engine}</th></tr></thead>
              <tbody>{sat.rows.map((r) => <tr key={r.id}><th scope="row">{r.rps}</th><td>{range(locale, r.real.p50Ms, "ms")}</td><td>{range(locale, r.engine.p50Ms, "ms")}</td><td>{range(locale, r.real.p99Ms, "ms")}</td><td>{range(locale, r.engine.p99Ms, "ms")}</td><td>{pct(r.real.success)}</td><td>{pct(r.engine.success)}</td></tr>)}</tbody>
            </table></div>
            <p className="assumptions">{t.version(sat.engineVersion, sat.measured.from, sat.measured.to, sat.reps, sat.seeds.length)}</p>
          </section>

          <section id="retry-storm">
            <h2>{t.retry.title}</h2>
            <p>{t.retry.intro}</p>
            {storm.order && <Agreement ok={storm.order.agrees} t={t} />}
            {storm.order && <ul><li>{t.retry.order(order(storm.order.real), order(storm.order.engine))}</li><li>{t.retry.amplification(num(locale, times("real"), 1), num(locale, times("engine"), 1))}</li></ul>}
            <div className="table-wrap"><table>
              <thead><tr><th scope="col">{t.retry.policy}</th><th scope="col">{t.retry.back} · {t.real}</th><th scope="col">{t.retry.back} · {t.engine}</th><th scope="col">{t.retry.recovery} · {t.real}</th><th scope="col">{t.retry.recovery} · {t.engine}</th><th scope="col">{t.retry.dbCalls} · {t.real}</th><th scope="col">{t.retry.dbCalls} · {t.engine}</th></tr></thead>
              <tbody>{storm.rows.map((r) => {
                const rec = storm.order?.recovers[r.id];
                return <tr key={r.id}><th scope="row">{t.retry.policies[r.id] ?? r.id}</th><td>{rec?.real ? t.retry.yes : t.retry.no}</td><td>{rec?.engine ? t.retry.yes : t.retry.no}</td><td>{recovery(r.real.recoverySec)}</td><td>{recovery(r.engine.recoverySec)}</td><td>{range(locale, r.real.dbReceived, "")}</td><td>{range(locale, r.engine.dbReceived, "")}</td></tr>;
              })}</tbody>
            </table></div>
            <div className="lab-grid">{storm.rows.map((r) => <Spike key={r.id} id={r.id} series={storm.series[r.id]!} t={t} />)}</div>
            <div className="legend"><span><i className="sw arrivals" />{locale === "es" ? "Llegan" : "Arriving"}</span><span><i className="sw served-a" />{t.real}</span><span><i className="sw served" />{t.engine}</span></div>
            <p className="assumptions">{t.version(storm.engineVersion, storm.measured.from, storm.measured.to, storm.reps, storm.seeds.length)}</p>
          </section>

          <section id="database">
            <h2>{t.db.title}</h2>
            <p>{t.db.intro}</p>
            <ul>{t.db.setup.map((s) => <li key={s}>{s}</li>)}</ul>
            <Agreement ok={usl.agrees} t={t} />
            <ul>
              <li>{t.db.fit(num(locale, usl.fit.perSecondAlone), num(locale, usl.fit.contention, 3), num(locale, usl.fit.coherency, 4))}</li>
              <li>{t.db.peak(usl.peak.real, usl.peak.engine)}</li>
              <li>{t.db.checks(USL_TOLERANCE_PCT, one(worstCheck.errorPct), worstCheck.n)}</li>
              <li>{t.db.engineVsLaw(`${num(locale, worstVsLaw, 1)} %`)}</li>
            </ul>
            <Scaling rows={usl.rows} t={t} />
            <div className="table-wrap"><table>
              <thead><tr><th scope="col">{t.db.clients}</th><th scope="col">{t.db.throughput} · {t.real}</th><th scope="col">{t.engine}</th><th scope="col">{t.db.law}</th><th scope="col">{t.db.error}</th><th scope="col">{t.db.role}</th></tr></thead>
              <tbody>{usl.rows.map((r) => <tr key={r.n}><th scope="row">{r.n}</th><td>{range(locale, r.real, "")}</td><td>{num(locale, r.engine)}</td><td>{num(locale, r.law)}</td><td>{one(r.errorPct)}</td><td>{r.fitted ? t.db.fitted : t.db.check}</td></tr>)}</tbody>
            </table></div>
            {!usl.agrees && <p>{t.db.why}</p>}
            <p>{t.db.meaning}</p>
            <p className="assumptions">{t.db.version(usl.engineVersion, usl.measured.from, usl.measured.to, usl.reps, usl.environment.postgres)}</p>
          </section>

          <Theory locale={locale} t={t} />

          <section id="first-round"><h2>{t.lessonTitle}</h2><p>{t.lesson}</p></section>
          <section id="limits"><h2>{t.limitsTitle}</h2><ul>{t.limits.map((s) => <li key={s}>{s}</li>)}</ul></section>
        </div>
        <aside className="wide-side">
          <Toc title={site[locale].frame.toc} items={[
            { id: "check", label: t.checkTitle }, { id: "setup", label: t.setupTitle },
            { id: "saturation", label: t.saturation.title, ...(sat.curve ? { note: verdict(sat.curve.agrees) } : {}) },
            { id: "retry-storm", label: t.retry.title, ...(storm.order ? { note: verdict(storm.order.agrees) } : {}) },
            { id: "database", label: t.db.title, note: verdict(usl.agrees) },
            { id: "theory", label: t.theory.title, note: verdict(THEORY_RESULT.agrees) },
            { id: "first-round", label: t.lessonTitle }, { id: "limits", label: t.limitsTitle },
          ]} />
          <section className="card" id="data">
            <h2>{t.dataTitle}</h2>
            <p>{t.data}</p>
            <ul className="data-links">{Object.entries(t.dataLinks).map(([id, name]) => <li key={id}><a href={`/api/lab/${id}`}>{name}</a></li>)}</ul>
          </section>
          <Link href={`/${locale}`} className="back">← {t.back}</Link>
        </aside>
      </div>
    </main>
  );
}
