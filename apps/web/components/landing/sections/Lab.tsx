"use client";
// The Lab: three experiments run on real processes and on the engine, published side by side, with the
// verdict each one got. Figures from the published results (packages/lab/results), through LandingFigures.
import { motion, useTransform, type MotionValue } from "framer-motion";
import Link from "next/link";
import { Fragment } from "react";
import { useLanding } from "../context";
import { useScene, useSeg, useStep } from "./hooks";
import { Grow, Scene, Steps, Title, type Step } from "./kit";

const CUTS = [0.36, 0.7];
const W = 560, H = 360, X0 = 64, X1 = 540, Y0 = 24, Y1 = 300;

export function Lab() {
  const { t } = useLanding();
  return (
    <Scene id="lab" length={3.8} tone="light" label={t.lab.eyebrow}>
      <Stage />
    </Scene>
  );
}

function Stage() {
  const { t, locale } = useLanding();
  const { progress: p, reduced } = useScene();
  const step = useStep(p, CUTS);
  const l = t.lab;
  const steps: Step[] = l.steps.map((s) => ({
    title: s.title,
    tag: <span className={s.agrees ? "verdict-tag ok" : "verdict-tag bad"}>{s.agrees ? l.agrees : l.differs}</span>,
    body: <p>{s.body}</p>,
  }));
  const a = useSeg(p, 0.03, 0.28);
  const b = useSeg(p, 0.4, 0.6);
  const c = useSeg(p, 0.73, 0.92);
  const on = (i: number) => (reduced || step === i ? " on" : "");
  return (
    <div className="rs-stage">
      <div className="rs-copy">
        <p className="eyebrow">{l.eyebrow}</p>
        <Title text={l.title} />
        <p className="rs-lede">{l.lede}</p>
        <Steps steps={steps} step={reduced ? 2 : step} />
        <Link className="lab-link" href={`/${locale}/lab`}>{l.link} →</Link>
      </div>
      <div className="lab-art stage stage-lab">
        <div className="lab-legend" aria-hidden="true">
          <span><i className="lg-real" />{l.real}</span>
          <span><i className="lg-engine" />{l.engine}</span>
        </div>
        <div className={`lab-panel${on(0)}`}><Saturation p={a} /></div>
        <div className={`lab-panel${on(1)}`}><Retries p={b} /></div>
        <div className={`lab-panel${on(2)}`}><Usl p={c} /></div>
      </div>
    </div>
  );
}

function Saturation({ p }: { p: MotionValue<number> }) {
  const { t, f, fmt } = useLanding();
  const l = t.lab;
  const s = f.saturation;
  const step = l.steps[0]!;
  const R0 = 100, R1 = 460, YM = 1000;
  const x = (r: number) => X0 + ((r - R0) / (R1 - R0)) * (X1 - X0);
  const y = (v: number) => Y1 - (Math.min(v, YM) / YM) * (Y1 - Y0);
  const engine = s.rows.map((r, i) => `${i ? "L" : "M"}${x(r.rps).toFixed(1)} ${y(r.engine).toFixed(1)}`).join("");
  const knee = useTransform(p, [0.55, 0.75], [0, 1]);
  const brk = useTransform(p, [0.75, 0.95], [0, 1]);
  return (
    <figure className="lab-fig">
      <figcaption>{step.title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="lab-svg" role="img" aria-label={step.body}>
        {[0, 250, 500, 750, 1000].map((v) => (
          <g key={v} className="tick">
            <line x1={X0} x2={X1} y1={y(v)} y2={y(v)} className={v ? "grid" : "axis"} />
            <text x={X0 - 10} y={y(v) + 4} textAnchor="end">{fmt(v)}</text>
          </g>
        ))}
        {[120, 200, 280, 360, 440].map((r) => <text key={r} className="tick" x={x(r)} y={Y1 + 20} textAnchor="middle">{r}</text>)}
        <text className="axis-label" x={X1} y={H - 6} textAnchor="end">{l.satAxis}</text>
        <text className="axis-label" x={X0 - 52} y={Y0 - 10}>{l.satY}</text>
        <motion.g className="mark-v copper" style={{ opacity: knee }}>
          <line x1={x(s.knee.real)} x2={x(s.knee.real)} y1={Y0} y2={Y1} />
          <text x={x(s.knee.real) - 6} y={Y0 + 12} textAnchor="end">{l.knee} · {s.knee.real}/s</text>
        </motion.g>
        <motion.g className="mark-v bad" style={{ opacity: brk }}>
          <line x1={x(s.breaking.real)} x2={x(s.breaking.real)} y1={Y0} y2={Y1} />
          <text x={x(s.breaking.real) - 6} y={Y0 + 30} textAnchor="end">{l.breaking} · {s.breaking.real}/s</text>
        </motion.g>
        <Grow d={engine} p={p} a={0} b={0.85} className="engine-line" width={3.5} />
        {s.rows.map((r, i) => <Dot key={r.rps} p={p} at={(i / s.rows.length) * 0.85} cx={x(r.rps)} cy={y(r.real)} />)}
      </svg>
    </figure>
  );
}

function Retries({ p }: { p: MotionValue<number> }) {
  const { t, f } = useLanding();
  const l = t.lab;
  const r = f.retry;
  const cell = (side: "real" | "engine", group: string[], k: number) => (
    <div className="rank-cell">
      <span className="rank-n num">{k + 1}</span>
      <span className="rank-items">
        {group.map((id) => (
          <span key={id} className={`policy ${r.recovers[id]?.[side] ? "ok" : "bad"}`}>{l.policies[id] ?? id}</span>
        ))}
        {group.length > 1 ? <em>{l.tie}</em> : null}
      </span>
    </div>
  );
  const link = useTransform(p, [0.2, 0.7], [0, 1]);
  const badge = useTransform(p, [0.75, 0.95], [0, 1]);
  const rows = Math.max(r.real.length, r.engine.length);
  return (
    <figure className="lab-fig">
      <figcaption>{l.steps[1]!.title} · {l.order}</figcaption>
      <div className="retries">
        <b className="side-h">{l.real}</b>
        <span />
        <b className="side-h">{l.engine}</b>
        {Array.from({ length: rows }, (_, k) => (
          <Fragment key={k}>
            {cell("real", r.real[k] ?? [], k)}
            <motion.i className={`link${JSON.stringify(r.real[k]) === JSON.stringify(r.engine[k]) ? "" : " off"}`} style={{ scaleX: link }} aria-hidden="true" />
            {cell("engine", r.engine[k] ?? [], k)}
          </Fragment>
        ))}
      </div>
      <div className="retry-foot">
        <span className="key"><i className="ok" />{l.recovers}</span>
        <span className="key"><i className="bad" />{l.notRecovers}</span>
        <motion.span className={`badge ${r.agrees ? "ok" : "bad"}`} style={{ opacity: badge }}>{r.agrees ? l.agrees : l.differs}</motion.span>
      </div>
    </figure>
  );
}

function Usl({ p }: { p: MotionValue<number> }) {
  const { t, f, fmt } = useLanding();
  const l = t.lab;
  const { rows, tolerancePct } = f.usl;
  const step = l.steps[2]!;
  const YM = Math.ceil(Math.max(...rows.map((r) => Math.max(r.real, r.engine))) / 5000) * 5000;
  const x = (i: number) => X0 + 20 + (i / (rows.length - 1)) * (X1 - X0 - 40);
  const y = (v: number) => Y1 - (v / YM) * (Y1 - Y0);
  const engine = rows.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(r.engine).toFixed(1)}`).join("");
  const miss = l.miss;
  const k = miss ? rows.findIndex((r) => r.n === miss.n) : -1;
  const gap = useTransform(p, [0.7, 0.9], [0, 1]);
  const signed = (e: number) => `${e < 0 ? "−" : "+"}${fmt(Math.abs(e), 1)}\u00a0%`;
  const ticks = Array.from({ length: YM / 5000 + 1 }, (_, i) => i * 5000);
  return (
    <figure className="lab-fig">
      <figcaption>{step.title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="lab-svg" role="img" aria-label={step.body}>
        {ticks.map((v) => (
          <g key={v} className="tick">
            <line x1={X0} x2={X1} y1={y(v)} y2={y(v)} className={v ? "grid" : "axis"} />
            <text x={X0 - 10} y={y(v) + 4} textAnchor="end">{fmt(v)}</text>
          </g>
        ))}
        {rows.map((r, i) => <text key={r.n} className="tick" x={x(i)} y={Y1 + 20} textAnchor="middle">{r.n}</text>)}
        <text className="axis-label" x={X1} y={H - 6} textAnchor="end">{l.uslAxis}</text>
        <text className="axis-label" x={X0 - 52} y={Y0 - 10}>{l.uslY}</text>
        <Grow d={engine} p={p} a={0} b={0.65} className="engine-line" width={3.5} />
        {rows.map((r, i) => <Dot key={r.n} p={p} at={(i / rows.length) * 0.65} cx={x(i)} cy={y(r.real)} hollow={r.fitted} />)}
        {/* Every point past the limit says by how much: the fitted ones too, not only the one the text names. */}
        <motion.g className="over" style={{ opacity: gap }}>
          {rows.map((r, i) => (i !== k && Math.abs(r.errorPct) > tolerancePct ? (
            <text key={r.n} x={x(i)} y={y(Math.max(r.real, r.engine)) - 14} textAnchor="middle">{signed(r.errorPct)}</text>
          ) : null))}
        </motion.g>
        {miss && k >= 0 ? (
          <motion.g className="miss" style={{ opacity: gap }}>
            <line x1={x(k) - 14} x2={x(k) - 14} y1={y(rows[k]!.real)} y2={y(rows[k]!.engine)} />
            <line x1={x(k) - 20} x2={x(k) - 8} y1={y(rows[k]!.real)} y2={y(rows[k]!.real)} />
            <line x1={x(k) - 20} x2={x(k) - 8} y1={y(rows[k]!.engine)} y2={y(rows[k]!.engine)} />
            <text x={x(k) - 24} y={(y(rows[k]!.real) + y(rows[k]!.engine)) / 2 + 5} textAnchor="end">{signed(miss.errorPct)}</text>
          </motion.g>
        ) : null}
      </svg>
      <div className="retry-foot">
        <motion.span className="miss-note" style={{ opacity: gap }}>{l.limit}</motion.span>
        <motion.span className={`badge ${miss ? "bad" : "ok"}`} style={{ opacity: gap }}>{miss ? l.differs : l.agrees}</motion.span>
      </div>
      <motion.p className="fitted-note" style={{ opacity: gap }}>{l.fitted}</motion.p>
    </figure>
  );
}

function Dot({ p, at, cx, cy, hollow }: { p: MotionValue<number>; at: number; cx: number; cy: number; hollow?: boolean }) {
  const o = useTransform(p, [at, at + 0.06], [0, 1]);
  const s = useTransform(o, [0, 1], [0.4, 1]);
  return <motion.circle className={hollow ? "real-dot hollow" : "real-dot"} cx={cx} cy={cy} r={6} style={{ opacity: o, scale: s, transformOrigin: `${cx}px ${cy}px`, transformBox: "view-box" }} />;
}
