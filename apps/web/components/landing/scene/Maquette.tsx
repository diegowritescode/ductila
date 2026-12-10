"use client";
// The maquette behind the landing page's story (H101): level 1 drawn flat in the style of the sign-in page
// (components/art), fixed behind the text and moved by the story clock (story.ts). The plate, the clients, the
// roads, the queue, the API and its second instance are drawn once; each frame only moves the requests, and when
// t changes, the frame, the queue, the lit windows, the second instance and the labels. The requests keep flowing
// while the page stands still, and stop when the story is off screen or the visitor asked for reduced motion.
import { useEffect, useRef, type CSSProperties } from "react";
import { backToFront, Box, iso, Plate, pts, Road, Shade, Slots, type BoxSpec } from "@/components/art/iso";
import { ease, onStory, story } from "../story";
import type { LandingText } from "../text";
import type { LandingFigures } from "../types";
import {
  api2, branch, busy, cameraAt, dot, M, queueCount, queueFill, rate, rejectedPerSec, servedPerSec, setRuns, slots, verdictAfter, verdictBefore, type Dot,
} from "./timeline";

type Props = { text: LandingText; figures: LandingFigures; fmt: (n: number, digits?: number) => string };
type At = readonly [number, number, number];
type Label = { id: string; el: HTMLElement; at: At; show: (t: number) => number; text?: (t: number) => string };

const DOTS = 64;
const QUEUE_CELLS = 20;
const CLIENTS: BoxSpec[] = backToFront<BoxSpec>([
  { x: 22, y: 62, w: 28, d: 28, h: 58, tone: "steel" },
  { x: 58, y: 56, w: 24, d: 24, h: 38, tone: "steel-light" },
  { x: 90, y: 70, w: 20, d: 20, h: 26, tone: "steel-dark" },
  { x: 24, y: 104, w: 26, d: 26, h: 34, tone: "steel-light" },
  { x: 58, y: 98, w: 34, d: 34, h: 70, tone: "steel" },
  { x: 28, y: 146, w: 24, d: 24, h: 26, tone: "steel-dark" },
  { x: 62, y: 144, w: 26, d: 26, h: 46, tone: "steel-light" },
  { x: 96, y: 150, w: 18, d: 18, h: 22, tone: "steel" },
]);
const API: BoxSpec = { x: M.apiX, y: M.lane - M.apiD / 2, w: M.apiW, d: M.apiD, h: M.apiH, tone: "petrol" };
const API2: BoxSpec = { ...API, y: M.lane2 - M.apiD / 2 };

// On a narrow screen the maquette is small and its labels would sit on top of each other, so fewer show:
// the lit windows already say how busy each API is.
const NARROW: Record<string, (t: number) => number> = {
  api: (t) => (1 - verdictBefore(t)) * (1 - ease(t, 3.2, 3.35)),
  api2: () => 0,
  rejected: () => 0,
  served: (t) => ease(t, 3.5, 3.65),
};

/** The queue in front of the API: a copper box per twentieth of its limit, filling back from the door. */
function Queue() {
  const cells = Array.from({ length: QUEUE_CELLS }, (_, i) => {
    const col = Math.floor(i / 2), row = i % 2;
    return { i, x: M.queueEnd - 8 * (col + 1), y: M.lane - 7.8 + row * 8 };
  });
  return (
    <g className="mq-queue">
      <Box x={M.queueEnd - M.queueLen - 3} y={M.lane - 10} z={0} w={M.queueLen + 5} d={20} h={2.5} tone="rack" />
      {backToFront(cells.map((c) => ({ ...c, w: 7, d: 7, h: 7, tone: "copper" as const }))).map((c) => (
        <g key={c.i} className="qc" data-i={c.i} style={{ "--d": `${(c.i % 4) * 0.03}s` } as CSSProperties}>
          <Box x={c.x} y={c.y} z={2.5} w={c.w} d={c.d} h={c.h} tone="copper" />
        </g>
      ))}
    </g>
  );
}

function Building({ b, name }: { b: BoxSpec; name: string }) {
  return (
    <Box {...b} className={name}>
      <Slots x={b.x} y={b.y} w={b.w} d={b.d} cols={3} rows={5} from={12} step={15} className="win" />
      <Box x={b.x + 6} y={b.y + 6} z={b.h} w={b.w - 12} d={b.d - 12} h={3} tone="petrol" className="roof" />
    </Box>
  );
}

export function Maquette({ text, figures, fmt }: Props) {
  setRuns(figures.level1);
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const L = text.labels;
    const dots = Array.from(el.querySelectorAll<SVGCircleElement>(".rq"));
    const tones: string[] = dots.map(() => "go");
    const cells = Array.from(el.querySelectorAll<SVGGElement>(".qc"));
    // The lit windows are scattered over the faces, the same ones each time.
    const scatter = (list: SVGPolygonElement[]) => list.map((w, k) => ({ w, r: Math.sin(k * 91.7 + 3.1) * 1e4 % 1 })).sort((a, b) => a.r - b.r).map((x) => x.w);
    const wins = [scatter(Array.from(el.querySelectorAll<SVGPolygonElement>(".api1 .win"))), scatter(Array.from(el.querySelectorAll<SVGPolygonElement>(".api2 .win")))];
    const lit = ["", ""];
    const rise = el.querySelector<SVGGElement>(".mq-rise")!;
    const roads = Array.from(el.querySelectorAll<SVGGElement>(".mq-branch"));

    const labels: Label[] = [];
    const add = (id: string, at: At, show: (t: number) => number, value?: (t: number) => string) => {
      const node = document.querySelector<HTMLElement>(`[data-label="${id}"]`);
      if (node) labels.push({ id, el: node, at, show, text: value });
    };
    add("clients", [60, 116, 74], (t) => ease(t, 0.7, 0.9) * (1 - ease(t, 1.5, 1.65)), (t) => `${fmt(rate(t))}${L.perSec}`);
    add("api", [M.apiX + 25, M.lane, M.apiH + 10], (t) => ease(t, 1.2, 1.4) * (1 - ease(t, 4.4, 4.55)), (t) => L.busy(busy(t)[0]));
    add("queue", [M.queueEnd - 44, M.lane, 16], (t) => ease(t, 1.5, 1.7) * (1 - ease(t, 3.2, 3.35)), (t) => `${fmt(queueCount(t))} ${L.of} ${fmt(figures.level1.queueLimit)}`);
    add("rejected", [M.queueEnd - M.queueLen - 44, M.lane + 62, 8], (t) => ease(t, 2.25, 2.4) * (1 - ease(t, 3.15, 3.3)), (t) => `${fmt(rejectedPerSec(t))}${L.perSec}`);
    add("served", [M.end - 60, M.lane, 6], (t) => ease(t, 1.6, 1.8) * (1 - ease(t, 2.2, 2.35)) + ease(t, 3.6, 3.8) * (1 - ease(t, 4.45, 4.6)), (t) => `${fmt(servedPerSec(t))}${L.perSec}`);
    add("api2", [M.apiX + 25, M.lane2, M.apiH + 10], (t) => ease(t, 3.3, 3.45) * (1 - ease(t, 4.4, 4.55)), (t) => L.busy(busy(t)[1]));
    add("verdict-before", [M.apiX + 40, M.lane - 30, M.apiH + 60], verdictBefore);
    add("verdict-after", [M.apiX + 40, (M.lane + M.lane2) / 2, M.apiH + 70], verdictAfter);

    let W = 1, H = 1, last = NaN;
    let vb = { x: 0, y: 0, u: 1 };
    const measure = () => {
      W = Math.max(1, el.clientWidth);
      H = Math.max(1, el.clientHeight);
      last = NaN;
    };
    measure();

    /** Everything that changes with t only. */
    const setTime = (t: number) => {
      // The frame: the camera's point sits right of the text on a wide screen (further right beside the hero's
      // large title), under the hero and over the captions on a phone, and the stretch it shows fits the room there.
      const portrait = W / H < 0.95;
      const cam = cameraAt(t);
      const span = cam.span * (portrait ? 0.84 : 1);
      // On a wide screen the room is what the text leaves of the page's column (.wrap, 1180 px): the hero's
      // copy is about 620 px wide, a caption 450.
      const left = Math.max(20, (W - 1180) / 2 + 20) + 620 - 170 * ease(t, 0.6, 1.1);
      const room = portrait ? W * 0.98 : Math.max(W * 0.4, W - 20 - left);
      const u = Math.max(span / room, (span * 0.58) / (H * (portrait ? 0.46 : 0.8)));
      const sx = portrait ? W * 0.5 : W - 20 - room / 2;
      const sy = portrait ? H * (0.8 - 0.44 * ease(t, 0.75, 1.1)) : H * 0.54;
      vb = { x: cam.x - sx * u, y: cam.y - sy * u, u };
      el.setAttribute("viewBox", `${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${(W * u).toFixed(1)} ${(H * u).toFixed(1)}`);

      const n = Math.round(queueFill(t) * QUEUE_CELLS);
      cells.forEach((c) => c.classList.toggle("in", Number(c.dataset.i) < n));

      const [b1, b2] = busy(t);
      const hot = t < 3.4 && b1 >= slots();
      [b1, b2].forEach((b, k) => {
        const list = wins[k]!;
        const on = Math.round((b / slots()) * list.length);
        const key = `${on}${k === 0 && hot ? "h" : ""}`;
        if (lit[k] === key) return;
        lit[k] = key;
        list.forEach((w, j) => w.setAttribute("class", j < on ? (k === 0 && hot ? "win on hot" : "win on") : "win"));
      });

      const up = api2(t);
      rise.style.transform = `translateY(${((1 - up) * 112).toFixed(1)}px)`;
      rise.style.opacity = String(Math.min(1, up * 3));
      const road = branch(t);
      roads.forEach((g) => { g.style.opacity = road.toFixed(3); });

      for (const lb of labels) {
        const o = lb.show(t) * ((portrait || H < 520) && NARROW[lb.id] ? NARROW[lb.id]!(t) : 1);
        if (o <= 0.001) {
          if (lb.el.style.opacity !== "0") lb.el.style.opacity = "0";
          continue;
        }
        if (lb.text) {
          const v = lb.text(t);
          const slot = lb.el.querySelector<HTMLElement>("[data-v]");
          if (slot && slot.textContent !== v) slot.textContent = v;
        }
        const [px, py] = iso(lb.at[0], lb.at[1], lb.at[2]);
        const x = Math.min(W - 120, Math.max(120, (px - vb.x) / vb.u));
        const y = Math.min(H - 30, Math.max(150, (py - vb.y) / vb.u));
        lb.el.style.opacity = String(o);
        lb.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${(0.92 + 0.08 * o).toFixed(3)})`;
      }
    };

    const d: Dot = { on: false, x: 0, y: 0, z: 0, o: 1, tone: "go" };
    const moveDots = (t: number, clock: number) => {
      const thin = W < 700;
      for (let i = 0; i < dots.length; i++) {
        const c = dots[i]!;
        dot(i, t, clock, d);
        if (!d.on || (thin && i % 3 === 2)) {
          c.setAttribute("opacity", "0");
          continue;
        }
        const [px, py] = iso(d.x, d.y, d.z);
        c.setAttribute("cx", px.toFixed(1));
        c.setAttribute("cy", py.toFixed(1));
        c.setAttribute("opacity", d.o.toFixed(2));
        if (tones[i] !== d.tone) {
          tones[i] = d.tone;
          c.setAttribute("class", `rq ${d.tone}`);
          c.setAttribute("r", d.tone === "bad" ? "4.4" : "3.6");
        }
      }
    };

    let raf = 0;
    let visible = true;
    const render = (now: number) => {
      const t = story.t;
      if (t !== last) {
        setTime(t);
        last = t;
      }
      moveDots(t, story.reduced ? t * 1.1 : (now / 1000) * 0.17 + t * 1.1);
    };
    const tick = (now: number) => {
      raf = 0;
      render(now);
      if (visible && !story.reduced) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    render(performance.now());
    el.classList.add("ready");
    const off = onStory(kick);
    const resize = new ResizeObserver(() => { measure(); kick(); });
    resize.observe(el);
    const stage = el.closest(".landing")?.querySelector(".story");
    const seen = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting;
      if (visible) kick();
    });
    if (stage) seen.observe(stage);
    kick();
    return () => {
      off();
      resize.disconnect();
      seen.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [text, figures, fmt]);

  // The ground line of the second instance: it rises from under the plate, cut where it meets it.
  const [lx, ly] = iso(API2.x, API2.y + API2.d), [fx, fy] = iso(API2.x + API2.w, API2.y + API2.d), [rx, ry] = iso(API2.x + API2.w, API2.y);
  const cut = pts([[lx, ly], [fx, fy], [rx, ry], [rx, -600], [lx, -600]]);
  const r = M.road / 2;
  return (
    <svg ref={ref} className="art light mq" viewBox="-560 -60 1300 820" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="mq-rise-cut"><polygon points={cut} /></clipPath>
      </defs>
      <Plate w={M.plateW} d={M.plateD} id="mq-plate-drop" />
      <Road x={112} y={M.lane - r} w={M.apiX - 112} d={M.road} />
      <Road x={M.apiX + M.apiW} y={M.lane - r} w={M.plateW - 12 - M.apiX - M.apiW} d={M.road} />
      <g className="mq-branch" style={{ opacity: 0 }}>
        <Road x={M.fork - r} y={M.lane + r} w={M.road} d={M.lane2 - M.lane - M.road} />
        <Road x={M.fork - r} y={M.lane2 - r} w={M.apiX - M.fork + r} d={M.road} />
        <Road x={M.apiX + M.apiW} y={M.lane2 - r} w={M.plateW - 12 - M.apiX - M.apiW} d={M.road} />
      </g>
      {CLIENTS.map((b) => <Shade key={`s${b.x}-${b.y}`} {...b} />)}
      <Shade {...API} />
      <g className="mq-branch" style={{ opacity: 0 }}><Shade {...API2} /></g>
      <g className="mq-dots">
        {Array.from({ length: DOTS }, (_, i) => <circle key={i} className="rq go" r={3.6} cx={0} cy={0} opacity={0} />)}
      </g>
      {CLIENTS.map((b, i) => <Box key={`c${b.x}-${b.y}`} {...b} className="pop" style={{ "--i": i } as CSSProperties} />)}
      <Queue />
      <g className="pop" style={{ "--i": CLIENTS.length + 1 } as CSSProperties}><Building b={API} name="api1" /></g>
      <g clipPath="url(#mq-rise-cut)">
        <g className="mq-rise" style={{ opacity: 0 }}><Building b={API2} name="api2" /></g>
      </g>
    </svg>
  );
}
