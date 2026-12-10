// The maquette beside a lesson or an exercise that opens with an account (09, amendment of 2026-12-10): requests leave
// the visitor's clients down two roads. The near one reaches a building that is lit and serving, the part open to
// anyone. The far one ends at the gate of a fenced block whose buildings are dark, with a padlock over the gate, and
// its requests wait there. Only CSS moves it (art.css); with reduced motion it is a still picture.
import type { ReactNode } from "react";
import { backToFront, Box, Chip, iso, Plate, Request, Road, Shade, Slots, type BoxSpec, type Tone, type W } from "./iso";

const PW = 330, PD = 210;
const r1 = (v: number) => +v.toFixed(1);
const CLIENTS: BoxSpec[] = backToFront<BoxSpec>([
  { x: 22, y: 58, w: 26, d: 26, h: 50, tone: "steel" },
  { x: 54, y: 54, w: 22, d: 22, h: 34, tone: "steel-light" },
  { x: 24, y: 96, w: 24, d: 24, h: 30, tone: "steel-light" },
  { x: 56, y: 90, w: 30, d: 30, h: 58, tone: "steel" },
  { x: 28, y: 132, w: 22, d: 22, h: 22, tone: "steel-dark" },
  { x: 60, y: 130, w: 22, d: 22, h: 40, tone: "steel-light" },
]);
/** The two roads, by the line down their middle: the far one to the block's gate, the near one to the open building. */
const FAR = 64, NEAR = 146;
/** The building open to anyone, at the end of the near road. */
const OPEN: BoxSpec = { x: 160, y: NEAR - 19, w: 38, d: 38, h: 70, tone: "petrol" };
/** The fenced block at the back, its gate on its left edge, where the far road ends. */
const BLOCK = { x0: 220, x1: 322, y0: 8, y1: 118, gate0: FAR - 12, gate1: FAR + 12 };
const LOCKED: BoxSpec[] = backToFront<BoxSpec>([
  { x: 238, y: 22, w: 30, d: 28, h: 56, tone: "steel" },
  { x: 282, y: 18, w: 32, d: 34, h: 86, tone: "steel-dark" },
  { x: 240, y: 78, w: 32, d: 30, h: 44, tone: "steel-light" },
  { x: 284, y: 70, w: 30, d: 36, h: 64, tone: "steel" },
]);

function Building({ b, lit }: { b: BoxSpec; lit?: boolean }) {
  return (
    <Box {...b}>
      <Slots x={b.x} y={b.y} w={b.w} d={b.d} cols={3} rows={Math.max(2, Math.floor((b.h - 14) / 15))} from={12} step={15} className={lit ? "slot" : "slot dim"} />
      <Box x={b.x + 5} y={b.y + 5} z={b.h} w={b.w - 10} d={b.d - 10} h={3} tone={b.tone} className="roof" />
    </Box>
  );
}

/** A fence along one edge of the block: two rails, then the posts. Along x when `along` is "x" (y fixed at `at`). */
function Fence({ from, to, at, along }: { from: number; to: number; at: number; along: "x" | "y" }) {
  const box = (a: number, len: number, z: number, h: number, thick: number, tone: Tone, key: string): ReactNode =>
    along === "x"
      ? <Box key={key} x={a} y={at - thick / 2} z={z} w={len} d={thick} h={h} tone={tone} />
      : <Box key={key} x={at - thick / 2} y={a} z={z} w={thick} d={len} h={h} tone={tone} />;
  const n = Math.max(1, Math.round((to - from) / 15)), step = (to - from) / n;
  return (
    <g className="fence">
      {box(from, to - from, 5, 1.4, 1.2, "white", "r1")}
      {box(from, to - from, 10, 1.4, 1.2, "white", "r2")}
      {Array.from({ length: n + 1 }, (_, i) => box(from + i * step - 1.3, 2.6, 0, 13, 2.6, "steel-dark", `p${i}`))}
    </g>
  );
}

/** The gate across the end of the second road: two posts and a striped bar, closed. */
function Gate() {
  const { x0, gate0, gate1 } = BLOCK;
  const cells = 6, size = (gate1 - gate0 - 6) / cells;
  return (
    <g className="gate">
      <Box x={x0 - 1.5} y={gate0} w={3} d={3} h={18} tone="steel-dark" />
      {Array.from({ length: cells }, (_, i) => <Box key={i} x={x0 - 1.5} y={gate0 + 3 + i * size} z={10} w={3} d={size} h={3.5} tone={i % 2 ? "white" : "copper"} />)}
      <Box x={x0 - 1.5} y={gate1 - 3} w={3} d={3} h={18} tone="steel-dark" />
    </g>
  );
}

/** A padlock in a round badge over the gate, on a short line down to it. */
function Padlock({ at, lift = 26 }: { at: W; lift?: number }) {
  const [x, y] = iso(at[0], at[1], at[2] ?? 0);
  return (
    <g className="padlock" transform={`translate(${r1(x)} ${r1(y)})`}>
      <g className="padlock-in">
        <line x1={0} y1={0} x2={0} y2={-lift} />
        <circle className="stem" r={2.2} />
        <g transform={`translate(0 ${-lift - 17})`}>
          <circle className="disc" r={17} />
          <path className="shackle" d="M-5.5 -1 V-5.5 A5.5 5.5 0 0 1 5.5 -5.5 V-1" />
          <rect className="body" x={-8} y={-2} width={16} height={12.5} rx={2.6} />
          <circle className="hole" cy={3.2} r={1.9} />
          <rect className="hole" x={-0.8} y={3.6} width={1.6} height={3.6} rx={0.8} />
        </g>
      </g>
    </g>
  );
}

export default function LockedArt({ labels }: { labels: { you: string; open: string; locked: string } }) {
  const { x0, x1, y0, y1, gate0, gate1 } = BLOCK;
  const toOpen: W[] = [[100, NEAR], [OPEN.x + 10, NEAR]];
  return (
    <svg className="art locked-art" viewBox="-196 -26 498 322" role="img" aria-hidden="true" focusable="false">
      <Plate w={PW} d={PD} id="locked-plate-drop" />
      <Road x={92} y={FAR - 8} w={x0 - 92} d={16} />
      <Road x={92} y={NEAR - 8} w={OPEN.x - 92} d={16} />
      <polygon className="block-lot" points={[iso(x0, y0, 0.3), iso(x1, y0, 0.3), iso(x1, y1, 0.3), iso(x0, y1, 0.3)].map(([a, b]) => `${r1(a)},${r1(b)}`).join(" ")} />
      {CLIENTS.map((b) => <Shade key={`s${b.x}-${b.y}`} {...b} />)}
      <Shade {...OPEN} />
      {LOCKED.map((b) => <Shade key={`s${b.x}-${b.y}`} {...b} />)}
      {/* The far edges of the fence, behind everything in the block. */}
      <Fence from={x0} to={x1} at={y0} along="x" />
      <Fence from={y0} to={gate0} at={x0} along="y" />
      <Fence from={gate1} to={y1} at={x0} along="y" />
      <g className="flow">
        {Array.from({ length: 5 }, (_, i) => <Request key={`o${i}`} path={toOpen} delay={i * 0.62} dur={3.1} />)}
        {Array.from({ length: 5 }, (_, i) => <Request key={`w${i}`} path={[[100, FAR], [x0 - 7 - (i % 3) * 8, FAR]]} delay={0.4 + i * 0.95} dur={4.75} className="waits" />)}
      </g>
      {CLIENTS.map((b) => <Box key={`c${b.x}-${b.y}`} {...b} />)}
      <Building b={OPEN} lit />
      {LOCKED.map((b) => <Building key={`b${b.x}-${b.y}`} b={b} />)}
      <Gate />
      {/* The near edges, in front of the block. */}
      <Fence from={x0} to={x1} at={y1} along="x" />
      <Fence from={y0} to={y1} at={x1} along="y" />
      <Chip at={[52, 100, 66]} text={labels.you} className="c-you" />
      <Chip at={[OPEN.x + OPEN.w / 2, OPEN.y + OPEN.d / 2, OPEN.h + 4]} text={labels.open} className="c-held" />
      <Chip at={[298, 35, 89]} text={labels.locked} className="c-rise" lift={12} />
      <Padlock at={[x0, (gate0 + gate1) / 2, 14]} />
    </svg>
  );
}
