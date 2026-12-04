"use client";
// The curve: the waiting time of a service like the level 1 API as its use grows. Erlang C, the formula the
// engine is tested against, for the level's own slots and service time. A dot climbs it step by step and,
// past 100 %, leaves the chart: that is level 1.
import { motion, useTransform, type MotionValue } from "framer-motion";
import { useMemo } from "react";
import { useLanding } from "../context";
import { useScene, useSeg, useStep } from "./hooks";
import { Count, Scene, Steps, Title, type Step } from "./kit";

function erlangC(servers: number, a: number) {
  let sum = 0;
  let term = 1;
  for (let k = 0; k < servers; k++) {
    if (k > 0) term *= a / k;
    sum += term;
  }
  const top = ((term * a) / servers) * (servers / (servers - a));
  return top / (sum + top);
}

/** Mean wait in queue, in ms, at use `r` (0 to 1), for `servers` slots that each serve `mu` per second. */
export function waitMs(servers: number, mu: number, r: number) {
  if (r >= 1) return Infinity;
  const a = r * servers;
  return (erlangC(servers, a) / (servers * mu - a * mu)) * 1000;
}

const W = 560, H = 390, X0 = 58, X1 = 540, Y0 = 26, Y1 = 312, RMAX = 1.25, YMAX = 40;
const x = (r: number) => X0 + (r / RMAX) * (X1 - X0);
const y = (w: number) => Y1 - (Math.min(w, YMAX) / YMAX) * (Y1 - Y0);
const f1 = (n: number) => n.toFixed(1);
const MARKS = [0.5, 0.8, 0.95];
const CUTS = [0.27, 0.52, 0.76];

function useCurve(servers: number, mu: number) {
  return useMemo(() => {
    const wait = (r: number) => waitMs(servers, mu, r);
    // Where the curve leaves the chart.
    let lo = 0.5, hi = 0.999;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (wait(m) < YMAX) lo = m; else hi = m;
    }
    const end = lo;
    const pts: string[] = [];
    for (let i = 0; i <= 160; i++) {
      const r = (end * i) / 160;
      pts.push(`${i ? "L" : "M"}${f1(x(r))} ${f1(y(wait(r)))}`);
    }
    const line = pts.join("");
    return { wait, end, line, area: `${line}L${f1(x(end))} ${Y1}L${X0} ${Y1}Z` };
  }, [servers, mu]);
}

export function Curve() {
  const { t } = useLanding();
  return (
    <Scene id="curva" length={4} tone="light" label={t.curve.eyebrow}>
      <Stage />
    </Scene>
  );
}

function Stage() {
  const { t, f, fmt } = useLanding();
  const { progress: p, reduced } = useScene();
  const step = useStep(p, CUTS);
  const c = t.curve;
  const { wait, end, line, area } = useCurve(f.level1.concurrency, 1000 / f.level1.serviceMs);
  const steps: Step[] = c.steps.map((s) => ({ title: s.title, tag: s.tag, body: <p>{s.body}</p> }));
  const rho = useTransform(p, [0, 0.12, 0.27, 0.36, 0.52, 0.61, 0.76, 0.86, 1], [0.1, 0.5, 0.5, 0.8, 0.8, 0.95, 0.95, 1.2, 1.2]);
  const onCurve = useTransform(rho, (r) => Math.min(r, end));
  const cx = useTransform(onCurve, (r) => x(r));
  const cy = useTransform(onCurve, (r) => y(wait(r)));
  const clip = useTransform(cx, (v) => v - X0 + 4);
  const dot = useTransform(rho, [end - 0.004, end + 0.02], [1, 0]);
  const beyond = useSeg(p, 0.78, 0.88);
  const draw = useSeg(p, 0, 0.06);
  const pct = (r: number) => `${fmt(Math.round(r * 100))}\u00a0%`;
  return (
    <div className="rs-stage">
      <div className="rs-copy">
        <p className="eyebrow">{c.eyebrow}</p>
        <Title text={c.title} />
        <p className="rs-lede">{c.lede}</p>
        <Steps steps={steps} step={reduced ? 3 : step} />
      </div>
      <div className="curve-art stage stage-curve">
        <div className="readout" aria-hidden="true">
          <span className="readout-label">{c.axisY}</span>
          <Count value={rho} className="readout-n num" format={(r) => (r >= end ? c.beyond : `${fmt(wait(r), wait(r) < 10 ? 1 : 0)} ms`)} />
          <Count value={rho} className="readout-use num" format={pct} />
        </div>
        <svg className="curve-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${c.axisY} · ${c.axisX}`}>
          <defs>
            <clipPath id="curve-clip">
              <motion.rect x={X0 - 2} y={0} height={H} style={{ width: clip }} />
            </clipPath>
            <linearGradient id="curve-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#B8632B" stopOpacity="0.28" />
              <stop offset="1" stopColor="#B8632B" stopOpacity="0" />
            </linearGradient>
            <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="8" height="8" fill="#FBE9E7" />
              <line x1="0" y1="0" x2="0" y2="8" stroke="#B42318" strokeOpacity="0.28" strokeWidth="3" />
            </pattern>
          </defs>
          {[0, 10, 20, 30, 40].map((v) => (
            <g key={v} className="tick">
              <line x1={X0} x2={X1} y1={y(v)} y2={y(v)} className={v ? "grid" : "axis"} />
              <text x={X0 - 10} y={y(v) + 4} textAnchor="end">{v}</text>
            </g>
          ))}
          {[0, 0.25, 0.5, 0.75, 1, 1.2].map((r) => (
            <text key={r} className="tick" x={x(r)} y={Y1 + 20} textAnchor="middle">{pct(r)}</text>
          ))}
          <text className="cap-label" x={x(1)} y={Y1 + 38} textAnchor="middle">{c.capacity}</text>
          <motion.text className="load" x={x(1.2)} y={Y1 + 38} textAnchor="middle" style={{ opacity: beyond }}>{c.load}</motion.text>
          <text className="axis-label" x={X0} y={H - 2}>{c.axisX}</text>
          <text className="axis-label" x={X0 - 44} y={Y0 - 12}>ms</text>
          <motion.g style={{ opacity: beyond }}>
            <rect x={x(1)} y={Y0} width={X1 - x(1)} height={Y1 - Y0} fill="url(#hatch)" />
            <text className="beyond" x={(x(1) + X1) / 2} y={Y0 + 24} textAnchor="middle">↑</text>
            <text className="beyond" x={(x(1) + X1) / 2} y={Y0 + 42} textAnchor="middle">{c.beyond}</text>
          </motion.g>
          <line className="cap" x1={x(1)} x2={x(1)} y1={Y0 - 6} y2={Y1} />
          {/* The curve: a faint whole, and the copper part the dot has climbed */}
          <path d={line} className="curve-ghost" />
          <g clipPath="url(#curve-clip)">
            <path d={area} fill="url(#curve-fill)" />
            <motion.path d={line} className="curve-line" style={{ opacity: draw }} />
          </g>
          {MARKS.map((m) => <Mark key={m} r={m} rho={rho} wait={wait} />)}
          <motion.line className="guide" x1={X0} y1={cy} x2={cx} y2={cy} style={{ opacity: dot }} />
          <motion.circle r={14} className="dot-halo" cx={cx} cy={cy} style={{ opacity: dot }} />
          <motion.circle r={7} className="dot" cx={cx} cy={cy} style={{ opacity: dot }} />
        </svg>
        <p className="curve-note">{c.note}</p>
      </div>
    </div>
  );
}

function Mark({ r, rho, wait }: { r: number; rho: MotionValue<number>; wait: (r: number) => number }) {
  const o = useTransform(rho, [r - 0.03, r], [0, 1]);
  return (
    <motion.g className="mark" style={{ opacity: o }}>
      <line x1={x(r)} x2={x(r)} y1={y(wait(r))} y2={Y1} />
      <circle cx={x(r)} cy={y(wait(r))} r={3.5} />
    </motion.g>
  );
}
