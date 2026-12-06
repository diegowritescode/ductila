"use client";
/*
 * Isometric view (ADR-014). Same model, same run and same positions as the 2D canvas, drawn as the maquette
 * chosen in E-12: a light board, one piece per kind of component (`iso-pieces.ts`), bridges for connections
 * and figures walking them for the calls. Everything drawn is derived from the samples at the time cursor:
 * no physics engine and no state of its own, so a replay always looks the same.
 *
 * With the editing callbacks it is also an editor: click a structure or a beam to select it,
 * drag a structure to move it, and in linking mode click two structures to connect them.
 * Each structure's label is a button, so all of this works from the keyboard except dragging.
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { RunResult } from "@strukt/engine";
import type { Messages } from "@/lib/i18n";
import { zoneLabel, type Json, type ModelDoc } from "@/lib/doc";
import { Kit, MAQUETTE } from "./lesson-city/kit";
import { bridge, MAX_FLOORS, piece, type Piece } from "./iso-pieces";

type Selection = { type: "node" | "edge"; id: string } | null;

interface Props {
  doc: ModelDoc; positions: Record<string, { x: number; y: number }>; run: RunResult | null; tick: number; playing: boolean; t: Messages;
  /** Editing. Without `onSelect` the view is read-only. */
  selected?: Selection;
  /** Linking mode: the next two structures clicked become a connection. */
  linking?: boolean;
  onSelect?: (s: Selection) => void;
  onMove?: (id: string, x: number, y: number) => void;
  onConnect?: (from: string, to: string) => void;
  /** Tells the parent which structure was picked first while linking, or null. */
  onLinkFrom?: (id: string | null) => void;
}

const SCALE = 1 / 60; // canvas pixels to world units
/** The pieces are built at the lesson city's size; on the editor's board they stand closer together. */
const PIECE = 0.62;
/** The board reaches this far past the outermost components, so every piece stands on it. */
const BOARD_MARGIN = 2.8;
const FLOW_PER_EDGE = 24;
const DECK_Y = 0.26 * PIECE; // the top of a bridge, where the figures walk
const DRAG_START_PX = 5;
const SUN = new THREE.Vector3(-14, 26, 10); // from the left and behind, so shadows fall where the camera sees them

function cssVar(name: string): string { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#888888"; }

/** Share of the last `span` ticks in which the node was saturated with a backlog. Pure function of the samples. */
function stress(run: RunResult, i: number, tick: number, span: number, limit: number): number {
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

interface Built {
  id: string; name: string; zone: string; node: Json;
  /** Placed on the board; it tilts under sustained overload. */
  group: THREE.Group;
  piece: Piece;
  /** Instances shown as floors, and for an autoscaled service the concurrency of one instance (else 0). */
  floors: number; perInstance: number;
  /** Turns the piece's entrance towards its neighbour: the client's gate, the external's pier. */
  turn: number;
  /** An invisible box around the piece that the pointer hits, the plate shown while it is selected, and the outline of its zone. */
  hit: THREE.Mesh; halo: THREE.Mesh; plate: THREE.LineSegments | null;
  /** Where the label stands, over the middle of the piece's top, from the component's place. */
  anchor: THREE.Vector3;
  top: number; limit: number; label: HTMLElement;
}
interface Beam { id: string; from: string; to: string; group: THREE.Group; deck: THREE.Mesh }
interface World { built: Built[]; pos: Map<string, THREE.Vector3>; beams: Beam[]; flow: THREE.InstancedMesh; idsKey: string; kinds: Map<string, string> }
interface Stage { el: HTMLDivElement; labelHost: HTMLDivElement; scene: THREE.Scene; cam: THREE.OrthographicCamera; sun: THREE.DirectionalLight; content: THREE.Group; pickColor: THREE.Color; world: World | null; hover: string | null; view: { center: THREE.Vector3; size: THREE.Vector3; height: number }; fit: () => void }

function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose?.();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose?.();
  });
}

function layBeam(beam: Beam, pos: Map<string, THREE.Vector3>) {
  const a = pos.get(beam.from)!, b = pos.get(beam.to)!;
  beam.group.scale.set(Math.max(0.001, a.distanceTo(b)), PIECE, PIECE);
  beam.group.position.copy(a.clone().add(b).multiplyScalar(0.5)).setY(0);
  beam.group.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
}

/** Floors before a run: the design's instances. An autoscaled service starts inside its bounds, as in the engine. */
function designFloors(n: Json): number {
  const inst = typeof n.instances === "number" ? n.instances : 1;
  const f = n.autoscale ? Math.min(Number(n.autoscale.max) || inst, Math.max(Number(n.autoscale.min) || 1, inst)) : inst;
  return Math.max(1, Math.min(MAX_FLOORS, Math.round(f)));
}

/** Builds the component's piece with `floors` instances, and the hit box, plate and label height that fit it. */
function mount(b: Built, floors: number, pick: THREE.Color) {
  for (const old of [b.piece?.group, b.hit, b.halo, b.plate]) if (old) { b.group.remove(old); disposeTree(old); }
  b.piece = piece(b.node, floors);
  b.floors = floors;
  const g = b.piece.group;
  g.scale.setScalar(PIECE);
  g.rotation.y = b.turn;
  // Measured before it joins the board, so the box is in the piece's own frame.
  const box = new THREE.Box3().setFromObject(g);
  const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  b.hit = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), new THREE.MeshBasicMaterial({ visible: false }));
  b.hit.position.copy(mid);
  b.halo = new THREE.Mesh(new THREE.BoxGeometry(size.x + 0.3, 0.05, size.z + 0.3), new THREE.MeshLambertMaterial({ color: pick }));
  b.halo.position.set(mid.x, 0.03, mid.z);
  b.halo.visible = false;
  b.group.add(g, b.hit, b.halo);
  // A component in a zone stands inside the zone's outline; the letter goes on its label.
  b.plate = null;
  if (b.zone) {
    b.plate = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x + 0.6, 0.04, size.z + 0.6)), new THREE.LineBasicMaterial({ color: MAQUETTE.crack }));
    b.plate.position.set(mid.x, 0.03, mid.z);
    b.group.add(b.plate);
  }
  b.top = box.max.y;
  b.anchor = new THREE.Vector3(mid.x, box.max.y + 0.25, mid.z);
}

export default function IsoView({ doc, positions, run, tick, playing, t, selected = null, linking = false, onSelect, onMove, onConnect, onLinkFrom }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const linkFrom = useRef<string | null>(null);
  const live = useRef({ run, tick, playing, t, selected, linking, onSelect, onMove, onConnect, onLinkFrom });
  // The render loop and the pointer handlers read the latest props without being set up again.
  useEffect(() => { live.current = { run, tick, playing, t, selected, linking, onSelect, onMove, onConnect, onLinkFrom }; });
  const editable = onSelect !== undefined;

  // A click on a structure: in linking mode it picks an end of the new connection; otherwise it selects.
  const pick = useRef((id: string) => {
    const now = live.current;
    const kinds = stage.current?.world?.kinds;
    if (!now.linking) { now.onSelect?.({ type: "node", id }); return; }
    if (linkFrom.current === null) { linkFrom.current = id; now.onLinkFrom?.(id); return; }
    // A client only makes calls: nothing connects to it, and nothing connects to itself.
    if (id === linkFrom.current || kinds?.get(id) === "source") return;
    const from = linkFrom.current;
    linkFrom.current = null;
    now.onLinkFrom?.(null);
    now.onConnect?.(from, id);
  });
  useEffect(() => { if (!linking && linkFrom.current !== null) { linkFrom.current = null; onLinkFrom?.(null); } }, [linking, onLinkFrom]);

  // The renderer, the camera, the render loop and the pointer handlers live as long as the view.
  useEffect(() => {
    const el = host.current, labelHost = labels.current;
    if (!el || !labelHost) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { el.dataset.unsupported = "true"; return; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // The maquette is a light board in both themes, as in the lesson city.
    renderer.setClearColor(MAQUETTE.bg);
    el.appendChild(renderer.domElement);

    const pickColor = new THREE.Color(cssVar("--copper"));
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d0c4, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    scene.add(sun, sun.target);
    const cam = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.1, 200);
    const content = new THREE.Group();
    scene.add(content);

    const st: Stage = { el, labelHost, scene, cam, sun, content, pickColor, world: null, hover: null, view: { center: new THREE.Vector3(), size: new THREE.Vector3(1, 0, 1), height: 1 }, fit: () => undefined };
    st.fit = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      const aspect = w / h;
      const { center, size, height } = st.view;
      // Fit the board: the isometric projection of a w x d footprint is (w + d) / sqrt(2) wide and about
      // 0.41 (w + d) tall, and a piece h tall rises about 0.82 h on screen. The labels need a little more above.
      const plan = size.x + size.z + 4 * BOARD_MARGIN;
      const half = Math.max((plan / Math.SQRT2 + 0.8) / (2 * aspect), (plan * 0.41 + height * 0.82 + 1.6) / 2);
      cam.left = -half * aspect; cam.right = half * aspect; cam.top = half; cam.bottom = -half;
      cam.position.set(center.x + 20, 20, center.z + 20);
      cam.lookAt(center.x, height * 0.4, center.z);
      cam.updateProjectionMatrix();
    };
    stage.current = st;
    const observer = new ResizeObserver(st.fit);
    observer.observe(el);

    // Pointer: click selects, drag moves a structure over the ground.
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();
    const aim = (ev: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
    };
    let press: { id: string | null; edge: string | null; x: number; y: number; dx: number; dz: number; dragging: boolean } | null = null;
    const onDown = (ev: PointerEvent) => {
      const world = st.world;
      if (!world || !live.current.onSelect || ev.button !== 0) return;
      aim(ev);
      const bodyHit = ray.intersectObjects(world.built.map((b) => b.hit), false)[0];
      const id = bodyHit ? world.built.find((b) => b.hit === bodyHit.object)?.id ?? null : null;
      const beamHit = id ? undefined : ray.intersectObjects(world.beams.map((b) => b.deck), false)[0];
      const edge = beamHit ? world.beams.find((b) => b.deck === beamHit.object)?.id ?? null : null;
      let dx = 0, dz = 0;
      if (id && ray.ray.intersectPlane(groundPlane, hitPoint)) { const p = world.pos.get(id)!; dx = p.x - hitPoint.x; dz = p.z - hitPoint.z; }
      press = { id, edge, x: ev.clientX, y: ev.clientY, dx, dz, dragging: false };
      el.setPointerCapture(ev.pointerId);
    };
    const onMovePointer = (ev: PointerEvent) => {
      const world = st.world;
      // The structure under the pointer shows its figures on its label.
      if (!press && world) {
        aim(ev);
        const over = ray.intersectObjects(world.built.map((b) => b.hit), false)[0];
        st.hover = over ? world.built.find((b) => b.hit === over.object)?.id ?? null : null;
      }
      if (!press || !press.id || !world || live.current.linking) return;
      if (!press.dragging && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) < DRAG_START_PX) return;
      press.dragging = true;
      el.dataset.dragging = "true";
      aim(ev);
      if (!ray.ray.intersectPlane(groundPlane, hitPoint)) return;
      const p = world.pos.get(press.id)!;
      p.set(hitPoint.x + press.dx, 0, hitPoint.z + press.dz);
      world.built.find((b) => b.id === press!.id)?.group.position.setX(p.x).setZ(p.z);
      for (const beam of world.beams) if (beam.from === press.id || beam.to === press.id) layBeam(beam, world.pos);
    };
    const onUp = (ev: PointerEvent) => {
      const done = press;
      press = null;
      delete el.dataset.dragging;
      if (el.hasPointerCapture(ev.pointerId)) el.releasePointerCapture(ev.pointerId);
      if (!done) return;
      const now = live.current;
      if (done.dragging && done.id) { const p = st.world?.pos.get(done.id); if (p) now.onMove?.(done.id, Math.round(p.x / SCALE), Math.round(p.z / SCALE)); return; }
      if (done.id) pick.current(done.id);
      else if (!now.linking) now.onSelect?.(done.edge ? { type: "edge", id: done.edge } : null);
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMovePointer);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    const onLeave = () => { st.hover = null; };
    el.addEventListener("pointerleave", onLeave);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const deckColor = new THREE.Color(MAQUETTE.colors.deck);
    const v = new THREE.Vector3();
    const dummy = new THREE.Object3D();
    let raf = 0, phase = 0, last = 0;
    const frame = (ts: number) => {
      const world = st.world;
      const { run: r, tick: k, playing: moving, t: tt, selected: sel } = live.current;
      const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
      last = ts;
      if (moving && !reduce) phase = (phase + dt * 0.5) % 1;
      if (world) {
        const row = r?.samples[k] ?? null;
        const index = new Map<string, number>();
        r?.nodes.forEach((n, i) => index.set(n.id, i));
        let maxRate = 1;
        if (row) for (const s of row) if (s.received > maxRate) maxRate = s.received;

        for (const b of world.built) {
          const i = index.get(b.id);
          const s = row && i !== undefined ? row[i] ?? null : null;
          const finite = s !== null && Number.isFinite(s.servers) && s.servers > 0;
          const util = finite ? Math.min(1, s!.busy / s!.servers) : 0;
          const qf = s && b.limit > 0 ? Math.min(1, s.queued / b.limit) : 0;
          // An autoscaled service has as many floors as instances are up at the cursor.
          if (b.perInstance > 0) {
            const up = finite ? Math.max(1, Math.min(MAX_FLOORS, Math.round(s!.servers / b.perInstance))) : designFloors(b.node);
            if (up !== b.floors) mount(b, up, pickColor);
          }
          b.piece.windows?.set(util);
          if (b.piece.parcels) b.piece.parcels.count = Math.round(qf * b.piece.parcels.instanceMatrix.count);
          // Cracks follow recent saturation and close when it eases. A sustained overload tilts the structure.
          const recent = r && i !== undefined ? stress(r, i, k, 20, b.limit) : 0;
          const sustained = r && i !== undefined ? stress(r, i, k, 60, b.limit) : 0;
          b.piece.cracks?.set(recent);
          const tilt = Math.max(0, (sustained - 0.7) / 0.3);
          b.group.rotation.z = -0.14 * tilt;
          b.group.position.y = -0.25 * tilt;
          const chosen = (sel?.type === "node" && sel.id === b.id) || linkFrom.current === b.id;
          b.halo.visible = chosen;

          v.copy(b.anchor).add(b.group.position).project(cam);
          const x = (v.x * 0.5 + 0.5) * el.clientWidth, y = (-v.y * 0.5 + 0.5) * el.clientHeight;
          b.label.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
          const stats = !s ? "" : finite ? `${tt.util} ${Math.round(util * 100)} %${b.limit > 0 ? ` · ${tt.queue} ${Math.round(s.queued)}` : ""}` : b.limit > 0 ? `${tt.queue} ${Math.round(s.queued)}` : `${Math.round(s.received * 10)} ${tt.calls}`;
          const trouble = tilt > 0.5 ? "down" : recent > 0.5 ? "hot" : "";
          const open = trouble !== "" || chosen || st.hover === b.id;
          const state = `${trouble}${chosen ? " selected" : ""}${open ? "" : " compact"}`;
          if (b.label.dataset.text !== b.name + b.zone + stats + state) {
            b.label.dataset.text = b.name + b.zone + stats + state;
            b.label.className = `iso-label ${state}`;
            if (b.label instanceof HTMLButtonElement) b.label.setAttribute("aria-pressed", chosen ? "true" : "false");
            b.label.replaceChildren(Object.assign(document.createElement("strong"), { textContent: b.name }), Object.assign(document.createElement("span"), { textContent: stats }), ...(b.zone ? [Object.assign(document.createElement("em"), { textContent: b.zone, title: `${tt.zone} ${b.zone}` })] : []));
          }
        }

        world.beams.forEach((beam, ei) => {
          const a = world.pos.get(beam.from)!, b = world.pos.get(beam.to)!;
          (beam.deck.material as THREE.MeshLambertMaterial).color.copy(sel?.type === "edge" && sel.id === beam.id ? pickColor : deckColor);
          const ti = index.get(beam.to);
          const rate = row && ti !== undefined ? row[ti]?.received ?? 0 : 0;
          const count = Math.min(FLOW_PER_EDGE, Math.ceil((rate / maxRate) * FLOW_PER_EDGE));
          // Figures walk the bridge in two files, one on each side of its middle.
          const len = Math.max(0.001, Math.hypot(b.x - a.x, b.z - a.z));
          const side = 0.38 * PIECE;
          const nx = (-(b.z - a.z) / len) * side, nz = ((b.x - a.x) / len) * side;
          for (let j = 0; j < FLOW_PER_EDGE; j++) {
            if (j >= count) dummy.scale.setScalar(0);
            else {
              const p = (phase + j / count) % 1;
              const file = j % 2 ? 1 : -1;
              dummy.position.set(a.x + (b.x - a.x) * p + nx * file, DECK_Y, a.z + (b.z - a.z) * p + nz * file);
              dummy.scale.setScalar(PIECE);
            }
            dummy.updateMatrix();
            world.flow.setMatrixAt(ei * FLOW_PER_EDGE + j, dummy.matrix);
          }
        });
        world.flow.instanceMatrix.needsUpdate = true;
      }
      renderer.render(scene, cam);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMovePointer);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("pointerleave", onLeave);
      disposeTree(scene);
      renderer.dispose();
      // Hand the WebGL context back now, not when the canvas is collected: browsers keep only a few alive.
      renderer.forceContextLoss();
      renderer.domElement.remove();
      labelHost.replaceChildren();
      stage.current = null;
    };
  }, []);

  // The structures and beams are rebuilt when the design or its layout changes. The renderer stays.
  useEffect(() => {
    const st = stage.current;
    if (!st) return;
    const { content, pickColor, labelHost, sun } = st;
    disposeTree(content);
    content.clear();
    // Labels are kept from one rebuild to the next. A label that was replaced between the press and the release
    // of a click would lose the click, and one that had the keyboard focus would lose it.
    const kept = new Map<string, HTMLElement>();
    for (const el of Array.from(labelHost.children) as HTMLElement[]) if (el.dataset.key) kept.set(el.dataset.key, el);
    const used = new Set<HTMLElement>();

    const ids = Object.keys(doc.nodes).sort();
    const pos = new Map<string, THREE.Vector3>();
    const kinds = new Map<string, string>();
    const bounds = new THREE.Box3();
    for (const id of ids) {
      const p = positions[id] ?? { x: 0, y: 0 };
      const at = new THREE.Vector3(p.x * SCALE, 0, p.y * SCALE);
      pos.set(id, at);
      bounds.expandByPoint(at);
    }
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const edges = Object.values(doc.edges).filter((e) => e.from in doc.nodes && e.to in doc.nodes);

    // The board, and a sun whose shadows cover it.
    new Kit().box(content, size.x + 2 * BOARD_MARGIN, 0.3, size.z + 2 * BOARD_MARGIN, "ground", center.x, -0.3, center.z);
    sun.target.position.copy(center);
    sun.position.copy(center).add(SUN);
    const reach = Math.max(size.x, size.z) / 2 + 7;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 90 });
    sun.shadow.camera.updateProjectionMatrix();

    const built: Built[] = [];
    for (const id of ids) {
      const n = doc.nodes[id]!;
      const kind = n.kind as string;
      kinds.set(id, kind);
      const g = new THREE.Group();
      g.position.copy(pos.get(id)!);
      content.add(g);
      // The client's gate faces the first component it calls; the external's pier faces the first that calls it.
      const other = kind === "source" ? edges.find((e) => e.from === id)?.to : kind === "external" ? edges.find((e) => e.to === id)?.from : undefined;
      const toward = other !== undefined ? pos.get(String(other))!.clone().sub(pos.get(id)!) : null;
      const turn = !toward || toward.lengthSq() === 0 ? 0 : kind === "source" ? Math.atan2(-toward.x, -toward.z) : Math.atan2(toward.z, -toward.x);
      const name = String(n.name);
      const key = `${editable ? "edit" : "show"}:${id}`;
      let label = kept.get(key);
      if (!label) {
        if (editable) {
          const button = document.createElement("button");
          button.type = "button";
          button.addEventListener("click", () => pick.current(id));
          // The pointer handlers on the view would also see this press; the button handles it alone.
          button.addEventListener("pointerdown", (ev) => ev.stopPropagation());
          label = button;
        } else label = document.createElement("div");
        label.className = "iso-label";
        label.dataset.key = key;
        labelHost.appendChild(label);
      }
      used.add(label);
      const limit = kind === "queue" ? Number(n.capacityMessages) : Number(n.queueLimit ?? 0);
      const zone = typeof n.group === "string" ? zoneLabel(n.group) : "";
      const perInstance = kind === "service" && n.autoscale && typeof n.concurrency === "number" ? n.concurrency : 0;
      const b = { id, name, zone, node: n, group: g, floors: 0, perInstance, turn, top: 0, limit, label } as Built;
      mount(b, designFloors(n), pickColor);
      built.push(b);
    }

    for (const el of kept.values()) if (!used.has(el)) el.remove();

    // Bridges between components, and the calls walking them.
    const beams: Beam[] = [];
    const kit = new Kit();
    for (const e of edges) {
      const { group, deck } = bridge(kit, e.mode === "async");
      const beam: Beam = { id: String(e.id), from: String(e.from), to: String(e.to), group, deck };
      layBeam(beam, pos);
      content.add(group);
      beams.push(beam);
    }
    const flow = kit.people(content, Math.max(1, beams.length * FLOW_PER_EDGE));
    flow.count = beams.length * FLOW_PER_EDGE;
    (flow.material as THREE.MeshLambertMaterial).color.setHex(MAQUETTE.person);

    // The camera is set again only when components are added or removed, so moving one does not shift the view.
    const idsKey = ids.join("|");
    const refit = st.world?.idsKey !== idsKey;
    st.world = { built, pos, beams, flow, idsKey, kinds };
    if (refit) { st.view = { center, size, height: Math.max(1, ...built.map((b) => b.top)) }; st.fit(); }
  }, [doc, positions, editable]);

  return (
    <div className={`iso${editable ? " editable" : ""}${linking ? " linking" : ""}`} ref={host}>
      <div className="iso-labels" ref={labels} aria-hidden={editable ? undefined : "true"} />
      <p className="iso-fallback">{t.isoUnsupported}</p>
    </div>
  );
}
