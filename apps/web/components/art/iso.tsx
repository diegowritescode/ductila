// Isometric drawing in SVG: the maquette of level 1 drawn flat, with no WebGL. The sign-in, sign-up and missing
// pages draw it small and move it with CSS only (H100); the landing page draws it large and moves it with the
// scroll (components/landing/scene/Maquette.tsx, H101). A box shows three faces; its tone (a class) gives their
// colours, which art.css takes from the brand tokens, in both colour schemes.
import type { CSSProperties, ReactNode } from "react";
import "./art.css";

export type Pt = readonly [number, number];
export type W = readonly [number, number, number?];

const COS = Math.cos(Math.PI / 6);
/** A world point (x runs right and down, y left and down, z up) on the drawing, in the same units. */
export const iso = (x: number, y: number, z = 0): Pt => [(x - y) * COS, (x + y) / 2 - z];
const n = (v: number) => +v.toFixed(1);
export const pts = (list: Pt[]) => list.map(([a, b]) => `${n(a)},${n(b)}`).join(" ");

export type Tone = "plate" | "steel" | "steel-light" | "steel-dark" | "petrol" | "strip" | "copper" | "white" | "rack";

export type BoxSpec = { x: number; y: number; z?: number; w: number; d: number; h: number; tone: Tone };

/** A box: the face toward y (left), the face toward x (right), then the top. */
export function Box({ x, y, z = 0, w, d, h, tone, className, style, children }: BoxSpec & { className?: string; style?: CSSProperties; children?: ReactNode }) {
  const t = z + h;
  return (
    <g className={`box ${tone}${className ? ` ${className}` : ""}`} style={style}>
      <polygon className="l" points={pts([iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, t), iso(x, y + d, t)])} />
      <polygon className="r" points={pts([iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, t), iso(x + w, y, t)])} />
      <polygon className="t" points={pts([iso(x, y, t), iso(x + w, y, t), iso(x + w, y + d, t), iso(x, y + d, t)])} />
      {children}
    </g>
  );
}

/** Boxes from back to front, so the nearer ones are drawn over the farther ones. */
export const backToFront = <T extends BoxSpec>(boxes: T[]) => [...boxes].sort((a, b) => a.x + a.w / 2 + a.y + a.d / 2 - (b.x + b.w / 2 + b.y + b.d / 2));

/** The windows of a building, on its left face (toward y) and its right face (toward x): the maquette's slots. */
export function Slots({ x, y, w, d, cols, rows, from = 10, step = 14, className = "slot" }: { x: number; y: number; w: number; d: number; cols: number; rows: number; from?: number; step?: number; className?: string }) {
  const out: ReactNode[] = [];
  const gap = 4, size = (w - gap * (cols + 1)) / cols, tall = step * 0.58;
  let k = 0;
  for (let r = 0; r < rows; r++) {
    const z0 = from + r * step, z1 = z0 + tall;
    for (let c = 0; c < cols; c++) {
      const u0 = gap + c * (size + gap), u1 = u0 + size;
      out.push(<polygon key={`l${r}-${c}`} className={className} style={{ "--k": k++ } as CSSProperties} points={pts([iso(x + u0, y + d, z0), iso(x + u1, y + d, z0), iso(x + u1, y + d, z1), iso(x + u0, y + d, z1)])} />);
      const v0 = gap + c * ((d - gap * (cols + 1)) / cols + gap), v1 = v0 + (d - gap * (cols + 1)) / cols;
      out.push(<polygon key={`r${r}-${c}`} className={className} style={{ "--k": k++ } as CSSProperties} points={pts([iso(x + w, y + v0, z0), iso(x + w, y + v1, z0), iso(x + w, y + v1, z1), iso(x + w, y + v0, z1)])} />);
    }
  }
  return <g>{out}</g>;
}

/** The plate everything stands on: a slab, a fine grid on top, and a soft shadow under it. */
export function Plate({ w, d, id }: { w: number; d: number; id: string }) {
  const lines: ReactNode[] = [];
  const step = 20, inset = 10;
  for (let x = inset; x <= w - inset + 0.1; x += step) lines.push(<line key={`x${x}`} x1={n(iso(x, inset)[0])} y1={n(iso(x, inset)[1])} x2={n(iso(x, d - inset)[0])} y2={n(iso(x, d - inset)[1])} />);
  for (let y = inset; y <= d - inset + 0.1; y += step) lines.push(<line key={`y${y}`} x1={n(iso(inset, y)[0])} y1={n(iso(inset, y)[1])} x2={n(iso(w - inset, y)[0])} y2={n(iso(w - inset, y)[1])} />);
  return (
    <g className="plate-group">
      <defs>
        <filter id={id} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12" /></filter>
      </defs>
      <polygon className="drop" filter={`url(#${id})`} points={pts([iso(10, 10, -26), iso(w + 14, 10, -26), iso(w + 14, d + 14, -26), iso(10, d + 14, -26)])} />
      <Box x={-4} y={-4} z={-16} w={w + 8} d={d + 8} h={6} tone="rack" />
      <Box x={0} y={0} z={-12} w={w} d={d} h={12} tone="plate" />
      <g className="grid">{lines}</g>
    </g>
  );
}

/** A flat strip on the plate, with a dashed line down its middle: a road the requests travel. */
export function Road({ x, y, w, d, className }: { x: number; y: number; w: number; d: number; className?: string }) {
  const [a, b] = w >= d ? [iso(x + 3, y + d / 2, 0.6), iso(x + w - 3, y + d / 2, 0.6)] : [iso(x + w / 2, y + 3, 0.6), iso(x + w / 2, y + d - 3, 0.6)];
  return (
    <g className={`road${className ? ` ${className}` : ""}`}>
      <polygon points={pts([iso(x, y, 0.4), iso(x + w, y, 0.4), iso(x + w, y + d, 0.4), iso(x, y + d, 0.4)])} />
      <line className="lane" x1={n(a[0])} y1={n(a[1])} x2={n(b[0])} y2={n(b[1])} />
    </g>
  );
}

/** The shadow a building casts on the plate, away from the light on the left. */
export function Shade({ x, y, w, d, h }: BoxSpec) {
  const len = h * 0.55;
  return <polygon className="shade" points={pts([iso(x + w, y, 0.5), iso(x + w + len, y - len * 0.25, 0.5), iso(x + w + len, y + d - len * 0.25, 0.5), iso(x + w, y + d, 0.5)])} />;
}

/** A request on its way: a dot that starts at the first point and goes through the others, then fades. */
export function Request({ path, delay, dur, className }: { path: W[]; delay: number; dur: number; className?: string }) {
  const first = path[0]!;
  const [sx, sy] = iso(first[0], first[1], first[2] ?? 3);
  const style: Record<string, string> = { animationDelay: `${delay}s`, animationDuration: `${dur}s` };
  path.slice(1).forEach((p, i) => {
    const [px, py] = iso(p[0], p[1], p[2] ?? 3);
    style[`--x${i + 1}`] = `${n(px - sx)}px`;
    style[`--y${i + 1}`] = `${n(py - sy)}px`;
  });
  return <circle className={`req go${path.length - 1}${className ? ` ${className}` : ""}`} cx={n(sx)} cy={n(sy)} r={3.4} style={style as CSSProperties} />;
}

/** A label over the maquette, as the 3D view has: a pill with a short line down to what it names. */
export function Chip({ at, text, className, lift = 16, big }: { at: W; text: string; className?: string; lift?: number; big?: boolean }) {
  const [x, y] = iso(at[0], at[1], at[2] ?? 0);
  const size = big ? 20 : 11;
  const w = text.length * size * 0.62 + (big ? 30 : 18), h = big ? 38 : 22;
  return (
    <g className={`chip${big ? " big" : ""}${className ? ` ${className}` : ""}`} transform={`translate(${n(x)} ${n(y)})`}>
      <g className="chip-in">
        <line x1={0} y1={0} x2={0} y2={-lift} />
        <circle r={2.2} />
        <rect x={n(-w / 2)} y={n(-lift - h)} width={n(w)} height={h} rx={h / 2} />
        <text x={0} y={n(-lift - h / 2)} dominantBaseline="central" textAnchor="middle" fontSize={size}>{text}</text>
      </g>
    </g>
  );
}
