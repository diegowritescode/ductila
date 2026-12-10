// The maquette beside the sign-in and sign-up forms (H100): level 1 in small. Requests leave the clients for the
// API. Signing up, the story plays once, as on the landing page: the API is full and its queue grows, a second
// instance rises, the queue drains and the load holds. Signing in, both instances already stand and the load
// holds. Only CSS moves it (art.css); with reduced motion it is the picture of the end.
import type { CSSProperties } from "react";
import { backToFront, Box, Chip, iso, Plate, pts, Request, Road, Shade, Slots, type BoxSpec, type W } from "./iso";

const PW = 330, PD = 210;
const CLIENTS: BoxSpec[] = backToFront<BoxSpec>([
  { x: 22, y: 58, w: 26, d: 26, h: 50, tone: "steel" },
  { x: 54, y: 54, w: 22, d: 22, h: 34, tone: "steel-light" },
  { x: 24, y: 96, w: 24, d: 24, h: 30, tone: "steel-light" },
  { x: 56, y: 90, w: 30, d: 30, h: 58, tone: "steel" },
  { x: 28, y: 132, w: 22, d: 22, h: 22, tone: "steel-dark" },
  { x: 60, y: 130, w: 22, d: 22, h: 40, tone: "steel-light" },
]);
const API: BoxSpec = { x: 232, y: 70, w: 40, d: 40, h: 74, tone: "petrol" };
const API2: BoxSpec = { x: 232, y: 150, w: 40, d: 40, h: 74, tone: "petrol" };
const MAIN: W[] = [[100, 90], [242, 90]];
const BRANCH: W[] = [[100, 90], [158, 90], [158, 170], [242, 170]];

/** The queue in front of the API: copper boxes on a rack, the nearest drawn last. */
function Queue({ full }: { full: boolean }) {
  const cells: { x: number; y: number; z: number; k: number }[] = [];
  const layers = full ? 2 : 1;
  let k = 0;
  for (let z = 0; z < layers; z++)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) if (full || (i === 2 && j > 0)) cells.push({ x: 189 + i * 7.5, y: 80 + j * 7, z: 3 + z * 6.5, k: k++ });
  const order = [...cells].sort((a, b) => a.z - b.z || a.x + a.y - (b.x + b.y));
  return (
    <g className="queue">
      <Box x={186} y={77} w={26} d={24} h={3} tone="rack" />
      {order.map((c) => <Box key={`${c.x}-${c.y}-${c.z}`} x={c.x} y={c.y} z={c.z} w={5.6} d={5.4} h={5.4} tone="copper" className="q" style={{ "--k": order.length - 1 - c.k } as CSSProperties} />)}
    </g>
  );
}

function Building({ b, hot }: { b: BoxSpec; hot?: boolean }) {
  return (
    <Box {...b}>
      <Slots x={b.x} y={b.y} w={b.w} d={b.d} cols={3} rows={4} from={12} step={15} className={`slot${hot ? " hot" : ""}`} />
      <Box x={b.x + 5} y={b.y + 5} z={b.h} w={b.w - 10} d={b.d - 10} h={3} tone="petrol" className="roof" />
    </Box>
  );
}

export default function AuthArt({ mode, labels }: { mode: "login" | "register"; labels: { clients: string; api: string; rise: string; held: string } }) {
  const register = mode === "register";
  // The ground line of the second instance: it rises from under the plate, cut where it meets it.
  const [lx, ly] = iso(API2.x, API2.y + API2.d), [fx, fy] = iso(API2.x + API2.w, API2.y + API2.d), [rx, ry] = iso(API2.x + API2.w, API2.y);
  const cut = pts([[lx, ly], [fx, fy], [rx, ry], [rx, -400], [lx, -400]]);
  const main = Array.from({ length: 6 }, (_, i) => i);
  return (
    <svg className={`art auth-art ${register ? "story" : "steady"}`} viewBox="-196 -26 498 318" role="img" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="auth-rise-cut"><polygon points={cut} /></clipPath>
      </defs>
      <Plate w={PW} d={PD} id="auth-plate-drop" />
      <Road x={92} y={82} w={140} d={16} />
      <g className="branch">
        <Road x={150} y={98} w={16} d={64} />
        <Road x={150} y={162} w={82} d={16} />
      </g>
      {CLIENTS.map((b) => <Shade key={`s${b.x}-${b.y}`} {...b} />)}
      <Shade {...API} />
      <g className="branch"><Shade {...API2} /></g>
      <g className="flow">
        {main.map((i) => <Request key={`m${i}`} path={MAIN} delay={i * 0.55} dur={3.3} />)}
        {main.map((i) => <Request key={`b${i}`} path={BRANCH} delay={(register ? 3.1 : 0.3) + i * 0.7} dur={4.2} className="later" />)}
      </g>
      {CLIENTS.map((b) => <Box key={`c${b.x}-${b.y}`} {...b} />)}
      <Queue full={register} />
      <Building b={API} hot={register} />
      <g clipPath="url(#auth-rise-cut)">
        <g className="rise"><Building b={API2} /></g>
      </g>
      <Chip at={[52, 96, 66]} text={labels.clients} className="c-clients" />
      <Chip at={[252, 90, 80]} text={labels.api} className="c-api" />
      {register && <Chip at={[232, 190, 62]} text={labels.rise} className="c-rise" lift={14} />}
      <Chip at={[322, 150, 0]} text={labels.held} className="c-held" lift={12} />
    </svg>
  );
}
