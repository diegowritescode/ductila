// Where everything is at story time t (0 to 5, see story.ts). Block 0 is the hero; 1 to 4 are the moments:
// 1 the traffic arrives, 2 the queue fills and requests are rejected, 3 a second instance rises,
// 4 the same load holds. Every value is a pure function of t, so scrolling back plays it backwards.
// The per-second figures come from the real runs of level 1 (lib/landing-figures.ts), handed in with setRuns.
// Places are in the units of the isometric drawing (components/art/iso.tsx): x runs along the road from the
// clients to the API, y across it, toward the second instance.
import { clamp01, ease, seg, smooth } from "../story";
import type { LandingFigures, Run } from "../types";

const EMPTY: Run = { requests: 1, ok: 0, failed: 0, success: 0, p50ms: 0, p99ms: 0, okPerSec: [0], failPerSec: [0], queued: [0], busy: [0] };
let B: Run = EMPTY;
let A: Run = EMPTY;
let RPS = 1200;
let SLOTS = 10;
let LIMIT = 200;
/** The runs the scene plays. Called before its first frame. */
export function setRuns(level1: LandingFigures["level1"]) {
  B = level1.before;
  A = level1.after;
  RPS = level1.rps;
  SLOTS = level1.concurrency;
  LIMIT = level1.queueLimit;
}
const at = <T,>(list: readonly T[], t: number, a: number, b: number) => list[Math.min(list.length - 1, Math.floor(seg(t, a, b) * (list.length - 0.01)))]!;

/** Requests per second leaving the clients. */
export const rate = (t: number) => Math.round((RPS * 0.42 + RPS * 0.58 * ease(t, 0.8, 1.55)) / 10) * 10;
/** How full the queue is, 0 to 1 of its limit. */
export const queueFill = (t: number) => ease(t, 1.45, 2.2) * (1 - ease(t, 3.25, 3.75));
/** The queue as the label counts it: once full, the real samples of the run. */
export function queueCount(t: number) {
  const f = queueFill(t);
  if (f <= 0.001) return 0;
  const real = t < 3 ? at(B.queued, t, 2.2, 3.2) : LIMIT;
  return f >= 0.999 ? real : Math.round(f * real);
}
/** Share of arriving requests turned away. */
export const rejectFrac = (t: number) => ((B.failed / B.requests) * ease(t, 2.1, 2.3)) * (1 - ease(t, 3.2, 3.45));
/** The second instance: 0 under the plate, 1 standing. */
export const api2 = (t: number) => ease(t, 3.02, 3.42);
/** The road to the second instance: 0 not there, 1 drawn. */
export const branch = (t: number) => ease(t, 3.15, 3.45);
/** Share of requests that go to the second instance. */
export const split = (t: number) => 0.5 * ease(t, 3.25, 3.5);
/** Busy slots of each instance, 0 to all of them. */
export function busy(t: number): [number, number] {
  if (t < 3.35) return [Math.round(SLOTS * (0.5 + 0.5 * ease(t, 0.85, 1.5))), 0];
  const k = (o: number) => Math.round(SLOTS * at(A.busy, (t + o) % 5, 3.35, 5));
  return [Math.max(1, k(0)), Math.round(SLOTS * api2(t)) > 0 ? Math.max(1, k(0.4)) : 0];
}
export const slots = () => SLOTS;
/** Served and rejected per second, as the labels show them. */
export const servedPerSec = (t: number) => (t < 3.4 ? (t < 1.6 ? rate(t) : at(B.okPerSec, t, 1.6, 3.2)) : at(A.okPerSec, t, 3.6, 5));
export const rejectedPerSec = (t: number) => at(B.failPerSec, t, 2.2, 3.2);
/** How much the verdicts show. */
export const verdictBefore = (t: number) => ease(t, 2.45, 2.6) * (1 - ease(t, 3.0, 3.1));
export const verdictAfter = (t: number) => ease(t, 4.05, 4.2);

// ---------- The maquette ----------
/** The plate, the two lanes and the places on them. */
export const M = {
  plateW: 560, plateD: 340,
  lane: 122, lane2: 284, road: 16,
  /** Where the requests leave the clients, and where the road to the second instance turns off. */
  exit: 126, fork: 214,
  /** The queue ends at the door of the API and grows back from it. */
  queueEnd: 324, queueLen: 80,
  apiX: 330, apiW: 50, apiD: 50, apiH: 96,
  end: 540,
};
/** Where the queue starts: arriving requests stop here, or are turned away here when it is full. */
export const queueTail = (t: number) => M.queueEnd - M.queueLen * queueFill(t) - 4;

const hash = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const lerp = (a: number, b: number, v: number) => a + (b - a) * v;

export type Dot = { on: boolean; x: number; y: number; z: number; o: number; tone: "go" | "ok" | "bad" };

/**
 * Where request i is at story time t. `clock` turns once per trip: it runs with the wall clock, so the traffic
 * keeps flowing while the page stands still, and with t, so scrolling moves it too. Each trip decides again
 * whether the request is turned away or goes to the second instance, with the shares of time t.
 */
export function dot(i: number, t: number, clock: number, out: Dot): Dot {
  const turn = ((i * 0.6180339887) % 1) + clock;
  const u = turn - Math.floor(turn);
  const trip = Math.floor(turn) * 131 + i;
  const jitter = (hash(i, 4) - 0.5) * 9;
  out.on = hash(i, 3) < rate(t) / RPS;
  out.z = 4;
  out.o = 1;
  out.tone = "go";
  const rejected = hash(trip, 1) < rejectFrac(t);
  const second = !rejected && hash(trip, 2) < split(t);
  const lane = second ? M.lane2 : M.lane;
  if (second && u < 0.44) {
    // Along the road, then across to the second lane.
    if (u < 0.22) {
      const v = u / 0.22;
      out.x = lerp(M.exit, M.fork, v);
      out.y = M.lane + jitter;
    } else {
      const v = smooth(seg(u, 0.22, 0.44));
      out.x = M.fork + jitter * 0.6;
      out.y = lerp(M.lane + jitter, M.lane2 + jitter * 0.4, v);
    }
  } else if (second && u < 0.64) {
    const v = seg(u, 0.44, 0.64);
    out.x = lerp(M.fork + jitter * 0.6, M.apiX + 6, v);
    out.y = M.lane2 + jitter * 0.4 * (1 - v);
  } else if (!second && u < 0.46) {
    const v = u / 0.46;
    out.x = lerp(M.exit, queueTail(t), v);
    out.y = M.lane + jitter * (1 - 0.5 * v);
  } else if (rejected) {
    // Turned away at the end of the queue: it jumps back, turns red and fades.
    const v = seg(u, 0.46, 0.72);
    out.x = queueTail(t) - 34 * v;
    out.y = M.lane + jitter * 0.5 + 20 * v;
    out.z = 4 + 26 * Math.sin(v * Math.PI);
    out.o = 1 - v * v;
    out.tone = "bad";
    if (v >= 1) out.on = false;
  } else if (u < 0.64) {
    const v = smooth(seg(u, 0.46, 0.64));
    out.x = lerp(queueTail(t), M.apiX + 6, v);
    out.y = M.lane + jitter * 0.5 * (1 - v);
  } else if (u < 0.74) {
    // Inside the API.
    out.on = false;
    out.x = M.apiX;
    out.y = lane;
  } else {
    const v = seg(u, 0.74, 1);
    out.x = lerp(M.apiX + M.apiW, M.end, v);
    out.y = lane + jitter * 0.5 * v;
    out.tone = "ok";
    out.o = 1 - smooth(seg(v, 0.72, 1));
  }
  return out;
}

// ---------- Camera ----------
/** What the screen frames at time t: a point of the drawing and how wide a stretch of it shows. */
type Shot = { t: number; x: number; y: number; span: number };
const SHOTS: Shot[] = [
  { t: 0.5, x: 125, y: 222, span: 620 },
  { t: 1.15, x: 92, y: 204, span: 600 },
  { t: 1.75, x: 130, y: 210, span: 520 },
  { t: 2.55, x: 150, y: 212, span: 430 },
  { t: 3.0, x: 146, y: 218, span: 450 },
  { t: 3.45, x: 120, y: 248, span: 610 },
  { t: 3.9, x: 122, y: 250, span: 590 },
  { t: 4.6, x: 112, y: 236, span: 680 },
  { t: 5.0, x: 112, y: 236, span: 680 },
];
export function cameraAt(t: number) {
  let i = 0;
  while (i < SHOTS.length - 2 && t > SHOTS[i + 1]!.t) i++;
  const a = SHOTS[i]!;
  const b = SHOTS[i + 1]!;
  const u = smooth(clamp01((t - a.t) / (b.t - a.t)));
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), span: lerp(a.span, b.span, u) };
}
