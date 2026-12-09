/*
 * What the isometric maquette shows of a component at one tick, read from the run's samples. The maquette
 * (`IsoView`) draws from these functions, and a lesson puts the same reading into words under it, so the words
 * cannot describe something the drawing does not show.
 */
import type { RunResult } from "@strukt/engine";
import type { Locale } from "./i18n";

/** Windows turn red from this share of the slots in use: the building is full. */
export const WINDOW_HOT = 0.97;
/** Cracks follow the last 2 s; a structure tilts after 6 s, in ticks of 100 ms. */
export const CRACK_SPAN = 20;
export const TILT_SPAN = 60;
/** Cracks show from this share of recent saturation; a structure leans past `TILT_FROM` of sustained saturation. */
export const CRACK_FROM = 0.5;
export const TILT_FROM = 0.7;
export const tiltOf = (sustained: number) => Math.max(0, (sustained - TILT_FROM) / (1 - TILT_FROM));

type Node = Record<string, unknown>;

/** How many requests wait before the component turns them away: a queue's messages, a service's line. */
export const limitOf = (node: Node): number => (node.kind === "queue" ? Number(node.capacityMessages) : Number(node.queueLimit ?? 0));

/** Share of the last `span` ticks in which the node was saturated with a backlog. Pure function of the samples. */
export function stress(run: RunResult, i: number, tick: number, span: number, limit: number): number {
  let hot = 0, n = 0;
  for (let k = Math.max(0, tick - span + 1); k <= tick; k++) {
    const s = run.samples[k]?.[i];
    if (!s) continue;
    n++;
    const full = Number.isFinite(s.servers) ? s.busy >= 0.95 * s.servers : true;
    if (full && limit > 0 && s.queued > 0.25 * limit) hot++;
  }
  return n ? hot / n : 0;
}

/** The pieces whose look the run changes: windows on a building, parcels on a queue's racks. */
const BUILDINGS = new Set(["service", "database", "worker"]);

export interface IsoLook {
  kind: "building" | "queue";
  /** Share of the slots in use (buildings). */
  util: number;
  /** Share of the queue's racks with parcels (queues). */
  racks: number;
  cracks: boolean;
  tilted: boolean;
  /** Instances up, for an autoscaled service; else null. */
  floors: number | null;
}

/** What one component looks like at `tick`, or null for a piece the run does not change (a square, a roundabout). */
export function isoLook(run: RunResult, i: number, tick: number, node: Node): IsoLook | null {
  const s = run.samples[tick]?.[i];
  if (!s) return null;
  const limit = limitOf(node);
  if (node.kind === "queue") {
    return { kind: "queue", util: 0, racks: limit > 0 ? Math.min(1, s.queued / limit) : 0, cracks: false, tilted: false, floors: null };
  }
  if (!BUILDINGS.has(String(node.kind))) return null;
  const finite = Number.isFinite(s.servers) && s.servers > 0;
  const util = finite ? Math.min(1, s.busy / s.servers) : 0;
  const perInstance = node.kind === "service" && node.autoscale && typeof node.concurrency === "number" ? node.concurrency : 0;
  return {
    kind: "building",
    util,
    racks: 0,
    cracks: stress(run, i, tick, CRACK_SPAN, limit) > CRACK_FROM,
    tilted: tiltOf(stress(run, i, tick, TILT_SPAN, limit)) > 0.5,
    floors: perInstance > 0 && finite ? Math.max(1, Math.round(s.servers / perInstance)) : null,
  };
}

/** How much a look says something is wrong, to put the components in trouble first. */
export const trouble = (l: IsoLook) => (l.tilted ? 3 : 0) + (l.cracks ? 2 : 0) + (l.kind === "queue" ? l.racks : l.util);

const words = {
  en: {
    floors: (n: number) => `${n} ${n === 1 ? "floor" : "floors"}, one per instance running`,
    hot: "every window lit, in red: the building is full",
    dark: "its windows almost all dark: room to spare",
    few: "a few of its windows lit",
    half: "about half its windows lit",
    most: "most of its windows lit, not yet red",
    cracks: "The building is cracked: it has been full, with a line, for a while.",
    both: "The building is cracked and leans: it has been full, with a line, for several seconds.",
    leans: "The building still leans: it was full, with a line, for several seconds.",
    down: "dark: its zone is down",
    racksEmpty: "its racks are empty: nothing waits",
    racksFull: "its racks are full: it takes no more messages",
    racksSome: (pct: number) => `its racks are ${pct} % full`,
  },
  es: {
    floors: (n: number) => `${n} ${n === 1 ? "piso" : "pisos"}, uno por instancia encendida`,
    hot: "todas sus ventanas encendidas, en rojo: el edificio está lleno",
    dark: "sus ventanas casi todas apagadas: le sobra lugar",
    few: "pocas de sus ventanas encendidas",
    half: "más o menos la mitad de sus ventanas encendidas",
    most: "casi todas sus ventanas encendidas, todavía no en rojo",
    cracks: "El edificio tiene grietas: lleva un rato lleno y con fila.",
    both: "El edificio tiene grietas y está inclinado: lleva varios segundos lleno y con fila.",
    leans: "El edificio sigue inclinado: estuvo varios segundos lleno y con fila.",
    down: "apagado: su zona está caída",
    racksEmpty: "sus estantes están vacíos: no espera nada",
    racksFull: "sus estantes están llenos: no recibe más mensajes",
    racksSome: (pct: number) => `sus estantes están al ${pct} %`,
  },
} satisfies Record<Locale, unknown>;

/** One look in words. A component whose zone is down is dark, whatever its numbers. */
export function sayLook(name: string, l: IsoLook, locale: Locale, down = false): string {
  const w = words[locale];
  if (down) return `${name}: ${w.down}.`;
  if (l.kind === "queue") {
    const racks = l.racks < 0.02 ? w.racksEmpty : l.racks >= 0.98 ? w.racksFull : w.racksSome(Math.round(l.racks * 100));
    return `${name}: ${racks}.`;
  }
  const windows = l.util >= WINDOW_HOT ? w.hot : l.util < 0.1 ? w.dark : l.util < 0.35 ? w.few : l.util < 0.7 ? w.half : w.most;
  const said = `${name}: ${l.floors !== null ? `${w.floors(l.floors)}; ` : ""}${windows}.`;
  const after = l.tilted ? (l.cracks ? w.both : w.leans) : l.cracks ? w.cracks : "";
  return after ? `${said} ${after}` : said;
}

/**
 * What the maquette shows of a scene at `tick`, in words: up to three components, the given ones in their order, else
 * the ones in most trouble first. Null when nothing it draws changes with the run.
 */
export function sayScene(run: RunResult, nodes: Record<string, Node>, tick: number, focus: string[] | undefined, locale: Locale, down: string[] = []): string | null {
  const ids = focus?.length ? focus : Object.keys(nodes);
  const looks = ids.flatMap((id) => {
    const i = run.nodes.findIndex((n) => n.id === id);
    const node = nodes[id];
    const l = i < 0 || !node ? null : isoLook(run, i, tick, node);
    return l ? [{ id, name: String(node!.name ?? id), look: l }] : [];
  });
  if (!focus?.length) looks.sort((a, b) => trouble(b.look) - trouble(a.look));
  return looks.slice(0, 3).map((x) => sayLook(x.name, x.look, locale, down.includes(x.id))).join(" ") || null;
}

