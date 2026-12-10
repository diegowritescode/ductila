// The maquette of an address that leads nowhere (H100): requests leave the clients down a road that ends at a
// barrier. Past it, where a building should stand, is an empty plot with the outline of the one that is not there.
// Only CSS moves it (art.css); with reduced motion it is a still picture.
import type { ReactNode } from "react";
import { backToFront, Box, Chip, iso, Plate, pts, Request, Road, Shade, type BoxSpec, type W } from "./iso";

const PW = 330, PD = 210;
const CLIENTS: BoxSpec[] = backToFront<BoxSpec>([
  { x: 22, y: 58, w: 26, d: 26, h: 50, tone: "steel" },
  { x: 54, y: 54, w: 22, d: 22, h: 34, tone: "steel-light" },
  { x: 24, y: 96, w: 24, d: 24, h: 30, tone: "steel-light" },
  { x: 56, y: 90, w: 30, d: 30, h: 58, tone: "steel" },
  { x: 28, y: 132, w: 22, d: 22, h: 22, tone: "steel-dark" },
  { x: 60, y: 130, w: 22, d: 22, h: 40, tone: "steel-light" },
]);
const LOT = { x: 236, y: 76, w: 48, d: 48, h: 78 };
const ROAD_END = 204;

/** The outline of the building that is not there: its plot on the plate and its edges, dashed. */
function Ghost() {
  const { x, y, w, d, h } = LOT;
  const c = (cx: number, cy: number, z: number) => iso(cx, cy, z);
  const ring = (z: number) => pts([c(x, y, z), c(x + w, y, z), c(x + w, y + d, z), c(x, y + d, z)]);
  const edge = (cx: number, cy: number, key: string): ReactNode => {
    const [ax, ay] = c(cx, cy, 0), [bx, by] = c(cx, cy, h);
    return <line key={key} x1={ax} y1={ay} x2={bx} y2={by} />;
  };
  return (
    <g className="ghost">
      <polygon className="lot" points={ring(0.6)} />
      <g className="edges">
        <polygon points={ring(h)} />
        {edge(x, y + d, "a")}{edge(x + w, y + d, "b")}{edge(x + w, y, "c")}{edge(x, y, "d")}
      </g>
    </g>
  );
}

/** The barrier across the end of the road: two posts and a striped bar. */
function Barrier() {
  const bar = (z: number): ReactNode[] => Array.from({ length: 8 }, (_, i) => <Box key={`${z}-${i}`} x={ROAD_END + 2} y={83 + i * 4.25} z={z} w={4} d={4.25} h={5} tone={i % 2 ? "white" : "copper"} />);
  return (
    <g className="barrier">
      <Box x={ROAD_END + 2.5} y={81} w={3.5} d={3.5} h={24} tone="steel-dark" />
      {bar(9)}
      {bar(17)}
      <Box x={ROAD_END + 2.5} y={115.5} w={3.5} d={3.5} h={24} tone="steel-dark" />
    </g>
  );
}

export default function MissingArt({ label }: { label: string }) {
  const path: W[] = [[100, 100], [ROAD_END - 4, 100]];
  return (
    <svg className="art missing-art" viewBox="-196 -40 498 332" role="img" aria-hidden="true" focusable="false">
      <Plate w={PW} d={PD} id="missing-plate-drop" />
      <Road x={92} y={92} w={ROAD_END - 92} d={16} />
      <polygon className="road-gap" points={pts([iso(ROAD_END + 8, 92, 0.4), iso(LOT.x - 2, 92, 0.4), iso(LOT.x - 2, 108, 0.4), iso(ROAD_END + 8, 108, 0.4)])} />
      {CLIENTS.map((b) => <Shade key={`s${b.x}-${b.y}`} {...b} />)}
      <Ghost />
      <g className="flow">
        {Array.from({ length: 6 }, (_, i) => <Request key={i} path={path} delay={i * 0.6} dur={3.6} className="stops" />)}
      </g>
      {CLIENTS.map((b) => <Box key={`c${b.x}-${b.y}`} {...b} />)}
      <Barrier />
      <Chip at={[LOT.x + LOT.w / 2, LOT.y + LOT.d / 2, LOT.h]} text="404" big lift={18} className="c-404" />
      <Chip at={[318, 175, 0]} text={label} lift={12} className="c-none" />
    </svg>
  );
}
