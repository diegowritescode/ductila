// Where everything is at story time t (0 to 5, see story.ts). Block 0 is the hero; 1 to 4 are the moments:
// 1 the traffic arrives, 2 the queue fills and requests are rejected, 3 a second instance rises,
// 4 the same load holds. Every value is a pure function of t, so scrolling back plays it backwards.
// The per-second figures come from the real runs of level 1 (lib/landing-figures.ts), handed in with setRuns.
import { Vector3 } from "three";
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

// ---------- The places the requests travel ----------
export const API_X = 1.2;
export const API2_Z = -1.25;
export const P = {
  clients: new Vector3(-2.05, 0.1, 0),
  queue: new Vector3(-0.45, 0.1, 0),
  apiIn: (z: number) => new Vector3(API_X - 0.5, 0.1, z),
  apiOut: (z: number) => new Vector3(API_X + 0.5, 0.1, z),
  end: (z: number) => new Vector3(3.45, 0.1, z),
};

const hash = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
export const PARTICLES = 260;
export type Particle = { visible: boolean; x: number; y: number; z: number; s: number; tone: "go" | "ok" | "bad" };
const tmp = new Vector3();
const a = new Vector3();
const b = new Vector3();

/** Where request i is at time t. */
export function particle(i: number, t: number, out: Particle): Particle {
  const phase = (i * 0.6180339887) % 1;
  const u = (phase + t * 2.4) % 1;
  out.visible = hash(i, 3) < rate(t) / RPS;
  const jitter = (hash(i, 4) - 0.5) * 0.24;
  const rejected = hash(i, 1) < rejectFrac(t);
  const z = !rejected && hash(i, 2) < split(t) ? API2_Z : 0;
  out.s = 1;
  out.tone = "go";
  if (u < 0.42) {
    tmp.lerpVectors(P.clients, P.queue, u / 0.42);
    tmp.z += jitter;
  } else if (rejected) {
    // Turned away at the door of the queue: it jumps back and fades.
    const v = seg(u, 0.42, 0.7);
    tmp.copy(P.queue);
    tmp.x -= v * 0.9;
    tmp.y += Math.sin(v * Math.PI) * 0.75;
    tmp.z += jitter + v * 0.7;
    out.s = 1 - v;
    out.tone = "bad";
    if (v >= 1) out.visible = false;
  } else if (u < 0.66) {
    const v = smooth(seg(u, 0.42, 0.66));
    a.copy(P.queue);
    b.copy(P.apiIn(z));
    tmp.lerpVectors(a, b, v);
    tmp.z += jitter * (1 - v) * (z === 0 ? 1 : 0.6);
    tmp.y = 0.1 + 0.12 * queueFill(t) * Math.sin(v * Math.PI);
  } else if (u < 0.74) {
    out.visible = false;
  } else {
    const v = seg(u, 0.74, 1);
    tmp.lerpVectors(P.apiOut(z), P.end(z), v);
    tmp.z += jitter * v;
    out.tone = "ok";
    out.s = 1 - smooth(seg(v, 0.75, 1));
  }
  out.x = tmp.x;
  out.y = tmp.y;
  out.z = tmp.z;
  return out;
}

// ---------- Camera ----------
type Shot = { t: number; pos: [number, number, number]; target: [number, number, number] };
const SHOTS: Shot[] = [
  { t: 0.5, pos: [-5.8, 5.5, 7.8], target: [-0.7, 0.1, -0.2] },
  { t: 1.15, pos: [-5.3, 4.4, 6.7], target: [-0.6, 0.3, 0] },
  { t: 1.75, pos: [-4.3, 3.7, 5.9], target: [0.25, 0.35, 0] },
  { t: 2.55, pos: [-3.3, 3.1, 5.1], target: [0.55, 0.4, 0] },
  { t: 3.0, pos: [-3.5, 3.3, 5.3], target: [0.65, 0.4, -0.3] },
  { t: 3.45, pos: [-4.3, 4.4, 6.3], target: [0.85, 0.3, -0.6] },
  { t: 3.9, pos: [-4.1, 4.3, 6.1], target: [0.95, 0.3, -0.6] },
  { t: 4.6, pos: [-6.0, 5.9, 8.0], target: [0.2, 0.1, -0.5] },
  { t: 5.0, pos: [-6.1, 6.0, 8.1], target: [0.2, 0.1, -0.5] },
];
const s0 = new Vector3();
const s1 = new Vector3();
export function cameraAt(t: number, pos: Vector3, target: Vector3, k: number) {
  let i = 0;
  while (i < SHOTS.length - 2 && t > SHOTS[i + 1]!.t) i++;
  const A0 = SHOTS[i]!;
  const A1 = SHOTS[i + 1]!;
  const u = smooth(clamp01((t - A0.t) / (A1.t - A0.t)));
  pos.lerpVectors(s0.fromArray(A0.pos), s1.fromArray(A1.pos), u);
  target.lerpVectors(s0.fromArray(A0.target), s1.fromArray(A1.target), u);
  if (k !== 1) pos.sub(target).multiplyScalar(k).add(target);
}
