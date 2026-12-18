"use client";
import type { CheckResult, Scenario } from "@strukt/scenarios";
import type { BreakEvent, BreakPoint, Diagnosis, Finding } from "@strukt/report";
import type { BreakWhy, Messages } from "@/lib/i18n";
import { zoneLabel } from "@/lib/doc";
import type { ReviewAtBreak } from "@/lib/useBreakPoint";

interface Props { result: CheckResult | null; error: string | null; scenario: Scenario; tick: number; t: Messages }

/** `names` gives each component of the design that ran its name, so a refusal can say which one. */
export function Verdict({ result, error, t, names = {} }: Pick<Props, "result" | "error" | "t"> & { names?: Record<string, string> }) {
  if (error) return <div className="verdict fail"><strong>{t.failed}</strong><p>{t.issues[error] ?? error}</p></div>;
  if (!result) return <div className="verdict idle"><strong>{t.notRun}</strong></div>;
  const problems = [...result.modelIssues.map((i) => `${t.issues[i.code] ?? i.code} (${i.path})`), ...result.violations.map((v) => `${t.violations[v.code] ?? v.code}${v.node ? ` (${names[v.node] ?? v.node})` : v.group ? ` (${t.zone} ${zoneLabel(v.group)})` : ""}`)];
  return (
    <div className={`verdict ${result.pass ? "pass" : "fail"}`}>
      <strong>{result.pass ? t.passed : t.failed}</strong>
      <ul>
        {problems.map((p) => <li key={p}>{p}</li>)}
        {result.evaluation?.checks.map((c, i) => <li key={c.code + (c.node ?? "") + i} className={c.pass ? "ok" : "bad"}>{c.code === "successRatio" ? (c.fromUs !== undefined && c.toUs !== undefined ? t.check_successRatioIn(c.value, c.limit, c.fromUs / 1e6, c.toUs / 1e6) : t.check_successRatio(c.value, c.limit)) : c.code === "p99" ? t.check_p99(c.value, c.limit) : c.code === "lostAt" ? t.check_lostAt(names[c.node ?? ""] ?? c.node ?? "", c.value, c.limit) : c.code === "degraded" ? t.check_degraded(c.value, c.limit) : c.code === "duplicates" ? t.check_duplicates(c.value, c.limit) : c.code === "dropped" ? t.check_dropped(c.value, c.limit) : c.code === "backlog" ? t.check_backlog(c.value, c.limit) : t.check_rejectedAt(names[c.node ?? ""] ?? c.node ?? "", c.value, c.limit)}</li>)}
        {/* Served, but without an optional call (engine 0.10.0): a degraded answer, not a failure. */}
        {(result.run?.degraded ?? 0) > 0 && <li className="degraded">{t.degradedNote(result.run!.degraded!, result.run!.ok)}</li>}
        {result.robustness && <li className={result.robustness.passes >= result.robustness.required ? "ok" : "bad"}>{t.robustness(result.robustness.passes, result.robustness.total, result.robustness.required)}</li>}
      </ul>
    </div>
  );
}

/** Every window the objective measures, in seconds. With no window at all, the whole run. */
export function measuredWindows(o: Scenario["objective"], endUs: number): { from: number; to: number }[] {
  return [...(o.minSuccessRatio !== undefined || !o.windows?.length ? [{ fromUs: o.fromUs, toUs: o.toUs }] : []), ...(o.windows ?? [])]
    .map((w) => ({ from: (w.fromUs ?? 0) / 1_000_000, to: Math.min(w.toUs ?? endUs, endUs) / 1_000_000 }));
}

/** What happened at one component over the whole run. Only the counts that are not zero are listed. */
export function NodeTotals({ result, id, t }: { result: CheckResult | null; id: string; t: Messages }) {
  const node = result?.run?.nodes.find((n) => n.id === id);
  if (!node) return null;
  const keys = ["received", "completed", "rejected", "orphaned", "callTimeouts", "retries", "shortCircuited", "bulkheadRejected", "cacheHits", "redelivered", "deadLettered", "lost", "fallbacks", "duplicates", "deduplicated"] as const;
  const rows = keys.filter((k) => (node[k] ?? 0) > 0);
  if (rows.length === 0) return null;
  return (
    <div className="node-totals">
      <h4>{t.totalsTitle}</h4>
      <dl>{rows.map((k) => <div key={k}><dt>{t.totals[k]}</dt><dd id={`total-${k}`}>{(node[k] ?? 0).toLocaleString(t.numberLocale)}</dd></div>)}</dl>
    </div>
  );
}

/** `names`: what to call each component in the notes on the faults; the scenario's own names by default. */
/** How many components after the origin the note names; the rest are counted. */
const SPREAD_SHOWN = 3;

/** Where a run that failed gave way first, and what gave way after it, in order of time. */
/** The diagnosis written as the sentence needs it: about two significant digits, as the figures are measured, and names. */
function whyText(d: Diagnosis, name: (id: string) => string, t: Messages): BreakWhy {
  const approx = (x: number) => x.toLocaleString(t.numberLocale, { maximumSignificantDigits: 2 });
  return {
    name: name(d.node), inN: approx(d.inPerS), servedN: approx(d.servedPerS), messages: d.unit === "messages",
    ...(d.queue !== undefined ? { queue: name(d.queue) } : d.unit === "messages" ? { queueItself: true } : {}),
    ...(d.instances !== undefined && d.concurrency !== undefined && d.holdMs !== undefined ? { instances: d.instances, concurrency: d.concurrency.toLocaleString(t.numberLocale), holdMs: approx(d.holdMs) } : {}),
    ...(d.ownMs !== undefined ? { ownMs: approx(d.ownMs) } : {}),
    ...(d.waitsOn !== undefined ? { waitsOn: name(d.waitsOn) } : {}),
    ...(d.retriesPerS !== undefined && d.retriedBy !== undefined ? { retries: approx(d.retriesPerS), retriedBy: name(d.retriedBy) } : {}),
    ...(d.limitPerS !== undefined ? { limit: d.limitPerS.toLocaleString(t.numberLocale) } : {}),
    ...(d.redeliveredPerS !== undefined ? { redelivered: approx(d.redeliveredPerS) } : {}),
    ...(d.replicas !== undefined && d.readsPerS !== undefined ? { replicas: d.replicas, reads: approx(d.readsPerS) } : {}),
  };
}

/**
 * `why`: the origin's figures from the run, when it filled up or turned calls away for a reason they show. `review`:
 * what the design review says about the origin and its connections.
 */
export function BreakNote({ bp, why, review = [], names, t, onSeek }: { bp: BreakPoint; why?: Diagnosis | null; review?: ReviewAtBreak[]; names: Record<string, string>; t: Messages; onSeek?: (atUs: number) => void }) {
  const o = bp.origin;
  return (
    <section className="card break" id="break-note" aria-labelledby="break-title">
      <h2 id="break-title">{t.breakTitle}</h2>
      <BreakLines bp={bp} why={why} review={review} names={names} t={t} />
      {o && onSeek && <button type="button" onClick={() => onSeek(o.atUs)}>{t.breakSeek}</button>}
    </section>
  );
}

/** What a break note says, without its card: also told for the run at the traffic a design gave way at (10, idea 5). */
export function BreakLines({ bp, why, review = [], names, t }: { bp: BreakPoint; why?: Diagnosis | null | undefined; review?: ReviewAtBreak[]; names: Record<string, string>; t: Messages }) {
  const sec = (us: number) => (us / 1_000_000).toLocaleString(t.numberLocale, { maximumFractionDigits: 1 });
  const name = (id: string) => names[id] ?? id;
  const o = bp.origin;
  const num = (x: number | undefined) => (x ?? 0).toLocaleString(t.numberLocale);
  const item = (e: BreakEvent): string => e.cause === "saturated" ? t.breakItemSaturated(name(e.node), sec(e.atUs))
    : e.cause === "timingOut" ? t.breakItemTimingOut(name(e.node), sec(e.atUs), (e.values.retries ?? 0) > 0)
    : t.breakItemRejecting(name(e.node), sec(e.atUs));
  const items = bp.spread.slice(0, SPREAD_SHOWN).map(item);
  if (bp.spread.length > SPREAD_SHOWN) items.push(t.breakMore(bp.spread.length - SPREAD_SHOWN));
  return (
    <>
      {o ? (
        <p>{o.cause === "saturated" ? t.breakSaturated(name(o.node), sec(o.atUs))
          : o.cause === "timingOut" ? t.breakTimingOut(name(o.node), sec(o.atUs), num(o.values.timeouts), num(o.values.retries))
          : t.breakRejecting(name(o.node), sec(o.atUs), num(o.values.rejected))}{o.fault ? ` ${o.fault === "down" && o.faultZone ? t.breakZoneDown(zoneLabel(o.faultZone)) : t.breakFault[o.fault]}` : ""}</p>
      ) : bp.failingFromUs !== undefined && <p>{t.breakNoOrigin(sec(bp.failingFromUs))}</p>}
      {o && why && <p className="break-why">{t.breakWhy(whyText(why, name, t))}</p>}
      {o && bp.failingFromUs !== undefined && <p>{t.breakFailing(sec(bp.failingFromUs))}</p>}
      {items.length > 0 && <p>{t.breakThen(new Intl.ListFormat(t.numberLocale, { type: "conjunction" }).format(items))}</p>}
      {o && review.length > 0 && (
        <div className="break-review">
          <p>{t.breakReview(name(o.node))}</p>
          <ul>
            {review.map(({ f, at }) => (
              <li key={`${f.code}|${f.node ?? f.edge}`} className={f.severity}><strong>{at.map(name).join(" → ")}</strong>: {t.findings[f.code](f.values)}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

/** What a run that passed left spare (06, section 3): components nothing reached, capacity hardly used. Each name selects its component. */
export function SpareNote({ list, names, t, onSelect }: { list: Finding[]; names: Record<string, string>; t: Messages; onSelect: (id: string) => void }) {
  return (
    <section className="card spare" aria-labelledby="spare-title">
      <h2 id="spare-title">{t.spareTitle}</h2>
      {list.length === 0 ? <p>{t.spareNone}</p> : (
        <ul>
          {list.map((f) => (
            <li key={`${f.code}|${f.node}`} className="note">
              <button type="button" onClick={() => onSelect(f.node!)}><strong>{names[f.node!] ?? f.node}</strong></button>
              <p>{t.findings[f.code](f.values)}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="muted small">{t.spareNote}</p>
    </section>
  );
}

/** `breakAtUs`: when the run gave way first, marked on the time axis. */
export function Chart({ result, scenario, tick, t, names, breakAtUs }: Omit<Props, "error"> & { names?: Record<string, string>; breakAtUs?: number | undefined }) {
  const run = result?.run;
  if (!run) return null;
  const W = 640, H = 170, L = 40, R = 8, T = 8, B = 22;
  const n = run.windows.length;
  const max = Math.max(1, ...run.windows.map((w) => Math.max(w.arrivals, w.ok)));
  const x = (i: number) => L + ((i + 0.5) / n) * (W - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const line = (key: "arrivals" | "ok") => run.windows.map((w, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(w[key]).toFixed(1)}`).join(" ");
  const secs = run.endUs / 1_000_000;
  const xs = (s: number) => L + (s / secs) * (W - L - R);
  const measured = measuredWindows(scenario.objective, run.endUs);
  const cursor = xs((tick * run.sampleUs) / 1_000_000);
  const step = secs > 60 ? 20 : 10;
  const faults = scenario.run.faults.filter((f) => f.atUs < run.endUs);
  const target = (f: (typeof faults)[number]): string => (f.group !== undefined ? t.zoneWhole(zoneLabel(f.group)) : names?.[f.node!] ?? String((scenario.model as { nodes?: Record<string, { name?: string }> }).nodes?.[f.node!]?.name ?? f.node));
  return (
    <figure className="chart">
      <figcaption>{t.chartTitle}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.chartTitle}>
        {measured.map((w) => <rect key={`${w.from}-${w.to}`} className="window" x={xs(w.from)} y={T} width={Math.max(0, xs(w.to) - xs(w.from))} height={H - T - B} />)}
        {[0, 0.5, 1].map((f) => <g key={f}><line className="grid" x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} /><text className="tick" x={L - 6} y={y(max * f) + 4} textAnchor="end">{Math.round(max * f)}</text></g>)}
        {Array.from({ length: Math.floor(secs / step) + 1 }, (_, i) => i * step).map((s) => <text key={s} className="tick" x={xs(s)} y={H - 6} textAnchor="middle">{s} s</text>)}
        {faults.map((f, k) => (
          <rect key={k} className="fault" x={xs(f.atUs / 1e6)} y={T + 1 + k * 5} width={Math.max(2, xs(Math.min(f.untilUs, run.endUs) / 1e6) - xs(f.atUs / 1e6))} height={3}>
            <title>{t.faultLine(target(f), f.kind, f.atUs / 1e6, f.untilUs / 1e6, f.factor ?? 1)}</title>
          </rect>
        ))}
        <path className="arrivals" d={line("arrivals")} />
        <path className="served" d={line("ok")} />
        {breakAtUs !== undefined && breakAtUs < run.endUs && (
          <g className="break-mark"><line x1={xs(breakAtUs / 1e6)} x2={xs(breakAtUs / 1e6)} y1={T} y2={H - B} /><title>{t.breakMark}</title></g>
        )}
        <line className="cursor" x1={cursor} x2={cursor} y1={T} y2={H - B} />
      </svg>
      <div className="legend"><span><i className="sw arrivals" />{t.arrivals}</span><span><i className="sw served" />{t.served}</span><span><i className="sw window" />{t.objectiveWindow}</span>{faults.length > 0 && <span><i className="sw fault" />{t.faultMark}</span>}{breakAtUs !== undefined && <span><i className="sw break" />{t.breakMark}</span>}</div>
      {faults.length > 0 && <ul className="chart-faults">{faults.map((f, k) => <li key={k}>{t.faultLine(target(f), f.kind, f.atUs / 1e6, f.untilUs / 1e6, f.factor ?? 1)}</li>)}</ul>}
    </figure>
  );
}
