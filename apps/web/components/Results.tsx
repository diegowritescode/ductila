"use client";
import type { CheckResult, Scenario } from "@strukt/scenarios";
import type { Messages } from "@/lib/i18n";

interface Props { result: CheckResult | null; error: string | null; scenario: Scenario; tick: number; t: Messages }

export function Verdict({ result, error, t }: Pick<Props, "result" | "error" | "t">) {
  if (error) return <div className="verdict fail"><strong>{t.failed}</strong><p>{t.issues[error] ?? error}</p></div>;
  if (!result) return <div className="verdict idle"><strong>{t.notRun}</strong></div>;
  const problems = [...result.modelIssues.map((i) => `${t.issues[i.code] ?? i.code} (${i.path})`), ...result.violations.map((v) => `${t.violations[v.code] ?? v.code}${v.node ? ` (${v.node})` : ""}`)];
  return (
    <div className={`verdict ${result.pass ? "pass" : "fail"}`}>
      <strong>{result.pass ? t.passed : t.failed}</strong>
      <ul>
        {problems.map((p) => <li key={p}>{p}</li>)}
        {result.evaluation?.checks.map((c, i) => <li key={c.code + (c.node ?? "") + i} className={c.pass ? "ok" : "bad"}>{c.code === "successRatio" ? (c.fromUs !== undefined && c.toUs !== undefined ? t.check_successRatioIn(c.value, c.limit, c.fromUs / 1e6, c.toUs / 1e6) : t.check_successRatio(c.value, c.limit)) : c.code === "p99" ? t.check_p99(c.value, c.limit) : t.check_rejectedAt(c.node ?? "", c.value, c.limit)}</li>)}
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

export function Chart({ result, scenario, tick, t }: Omit<Props, "error">) {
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
  return (
    <figure className="chart">
      <figcaption>{t.chartTitle}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.chartTitle}>
        {measured.map((w) => <rect key={`${w.from}-${w.to}`} className="window" x={xs(w.from)} y={T} width={Math.max(0, xs(w.to) - xs(w.from))} height={H - T - B} />)}
        {[0, 0.5, 1].map((f) => <g key={f}><line className="grid" x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} /><text className="tick" x={L - 6} y={y(max * f) + 4} textAnchor="end">{Math.round(max * f)}</text></g>)}
        {Array.from({ length: Math.floor(secs / step) + 1 }, (_, i) => i * step).map((s) => <text key={s} className="tick" x={xs(s)} y={H - 6} textAnchor="middle">{s} s</text>)}
        <path className="arrivals" d={line("arrivals")} />
        <path className="served" d={line("ok")} />
        <line className="cursor" x1={cursor} x2={cursor} y1={T} y2={H - B} />
      </svg>
      <div className="legend"><span><i className="sw arrivals" />{t.arrivals}</span><span><i className="sw served" />{t.served}</span><span><i className="sw window" />{t.objectiveWindow}</span></div>
    </figure>
  );
}
