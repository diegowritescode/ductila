"use client";
/*
 * Isometric view (ADR-014). Same model, same run and same positions as the 2D canvas.
 * Everything drawn is derived from the samples at the time cursor: no physics engine and
 * no state of its own, so a replay always looks the same.
 *
 * With the editing callbacks it is also an editor: click a structure or a beam to select it,
 * drag a structure to move it, and in linking mode click two structures to connect them.
 * Each structure's label is a button, so all of this works from the keyboard except dragging.
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { RunResult } from "@strukt/engine";
import type { Messages } from "@/lib/i18n";
import { zoneLabel, type ModelDoc } from "@/lib/doc";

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
const FLOW_PER_EDGE = 24;
const BEAM_Y = 0.22;
const DRAG_START_PX = 5;

function cssVar(name: string): string { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#888888"; }
function mix(a: THREE.Color, b: THREE.Color, k: number): THREE.Color { return a.clone().lerp(b, Math.min(1, Math.max(0, k))); }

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

interface Built { id: string; name: string; zone: string; group: THREE.Group; body: THREE.Mesh; halo: THREE.Mesh; fill: THREE.Mesh | null; fillMax: number; cracks: THREE.LineSegments | null; top: number; limit: number; label: HTMLElement }
interface Beam { id: string; from: string; to: string; mesh: THREE.Mesh }
interface World { built: Built[]; pos: Map<string, THREE.Vector3>; beams: Beam[]; flow: THREE.InstancedMesh; idsKey: string; kinds: Map<string, string> }
interface Palette { steel: THREE.Color; ok: THREE.Color; warm: THREE.Color; bad: THREE.Color; ground: THREE.Color; ink: THREE.Color; flow: THREE.Color; beam: THREE.Color; pick: THREE.Color }
interface Stage { el: HTMLDivElement; labelHost: HTMLDivElement; scene: THREE.Scene; cam: THREE.OrthographicCamera; content: THREE.Group; pal: Palette; world: World | null; view: { center: THREE.Vector3; size: THREE.Vector3 }; fit: () => void }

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
  beam.mesh.scale.x = Math.max(0.001, a.distanceTo(b));
  beam.mesh.position.copy(a.clone().add(b).multiplyScalar(0.5)).setY(BEAM_Y - 0.06);
  beam.mesh.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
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
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { el.dataset.unsupported = "true"; return; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    el.appendChild(renderer.domElement);

    const pal: Palette = {
      steel: new THREE.Color(cssVar("--iso-steel")), ok: new THREE.Color(cssVar("--ok")), warm: new THREE.Color(cssVar("--warm")), bad: new THREE.Color(cssVar("--bad")),
      ground: new THREE.Color(cssVar("--soft")), ink: new THREE.Color(cssVar("--ink")), flow: new THREE.Color(cssVar("--pri")), beam: new THREE.Color(cssVar("--muted")), pick: new THREE.Color(cssVar("--copper")),
    };
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(6, 12, 4);
    scene.add(sun);
    const cam = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.1, 200);
    const content = new THREE.Group();
    scene.add(content);

    const st: Stage = { el, labelHost, scene, cam, content, pal, world: null, view: { center: new THREE.Vector3(), size: new THREE.Vector3(1, 0, 1) }, fit: () => undefined };
    st.fit = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      const aspect = w / h;
      const { center, size } = st.view;
      // Fit the plan: the isometric projection of a w x d footprint is about (w + d) / sqrt(2) wide.
      const span = (size.x + size.z) / Math.SQRT2 + 5;
      const half = Math.max(span / (2 * aspect), ((size.x + size.z) * 0.41 + 5) / 2);
      cam.left = -half * aspect; cam.right = half * aspect; cam.top = half; cam.bottom = -half;
      cam.position.set(center.x + 20, 20, center.z + 20);
      cam.lookAt(center.x, 0.6, center.z);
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
      const bodyHit = ray.intersectObjects(world.built.map((b) => b.body), false)[0];
      const id = bodyHit ? world.built.find((b) => b.body === bodyHit.object)?.id ?? null : null;
      const beamHit = id ? undefined : ray.intersectObjects(world.beams.map((b) => b.mesh), false)[0];
      const edge = beamHit ? world.beams.find((b) => b.mesh === beamHit.object)?.id ?? null : null;
      let dx = 0, dz = 0;
      if (id && ray.ray.intersectPlane(groundPlane, hitPoint)) { const p = world.pos.get(id)!; dx = p.x - hitPoint.x; dz = p.z - hitPoint.z; }
      press = { id, edge, x: ev.clientX, y: ev.clientY, dx, dz, dragging: false };
      el.setPointerCapture(ev.pointerId);
    };
    const onMovePointer = (ev: PointerEvent) => {
      const world = st.world;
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

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
          const mat = b.body.material as THREE.MeshLambertMaterial;
          mat.color.copy(!s ? pal.steel : util < 0.7 ? mix(pal.steel, pal.warm, (util / 0.7) * 0.35) : mix(pal.warm, pal.bad, (util - 0.7) / 0.3));
          if (b.fill) {
            const lvl = Math.max(0.02, qf) * b.fillMax;
            b.fill.scale.y = lvl;
            b.fill.position.y = lvl / 2 + 0.05;
            (b.fill.material as THREE.MeshLambertMaterial).color.copy(mix(pal.warm, pal.bad, qf));
          }
          // Cracks follow recent saturation and close when it eases. A sustained overload tilts the structure.
          const recent = r && i !== undefined ? stress(r, i, k, 20, b.limit) : 0;
          const sustained = r && i !== undefined ? stress(r, i, k, 60, b.limit) : 0;
          b.cracks?.geometry.setDrawRange(0, Math.round(recent * 20) * 2);
          const tilt = Math.max(0, (sustained - 0.7) / 0.3);
          b.group.rotation.z = -0.14 * tilt;
          b.group.position.y = -0.25 * tilt;
          const chosen = (sel?.type === "node" && sel.id === b.id) || linkFrom.current === b.id;
          b.halo.visible = chosen;

          v.set(b.group.position.x, b.top + 0.25, b.group.position.z).project(cam);
          const x = (v.x * 0.5 + 0.5) * el.clientWidth, y = (-v.y * 0.5 + 0.5) * el.clientHeight;
          b.label.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
          const stats = !s ? "" : finite ? `${tt.util} ${Math.round(util * 100)} %${b.limit > 0 ? ` · ${tt.queue} ${Math.round(s.queued)}` : ""}` : b.limit > 0 ? `${tt.queue} ${Math.round(s.queued)}` : `${Math.round(s.received * 10)} ${tt.calls}`;
          const state = `${tilt > 0.5 ? "down" : recent > 0.5 ? "hot" : ""}${chosen ? " selected" : ""}`;
          if (b.label.dataset.text !== b.name + b.zone + stats + state) {
            b.label.dataset.text = b.name + b.zone + stats + state;
            b.label.className = `iso-label ${state}`;
            if (b.label instanceof HTMLButtonElement) b.label.setAttribute("aria-pressed", chosen ? "true" : "false");
            b.label.replaceChildren(Object.assign(document.createElement("strong"), { textContent: b.name }), Object.assign(document.createElement("span"), { textContent: stats }), ...(b.zone ? [Object.assign(document.createElement("em"), { textContent: b.zone, title: `${tt.zone} ${b.zone}` })] : []));
          }
        }

        world.beams.forEach((beam, ei) => {
          const a = world.pos.get(beam.from)!, b = world.pos.get(beam.to)!;
          (beam.mesh.material as THREE.MeshLambertMaterial).color.copy(sel?.type === "edge" && sel.id === beam.id ? pal.pick : pal.beam);
          const ti = index.get(beam.to);
          const rate = row && ti !== undefined ? row[ti]?.received ?? 0 : 0;
          const count = Math.min(FLOW_PER_EDGE, Math.ceil((rate / maxRate) * FLOW_PER_EDGE));
          for (let j = 0; j < FLOW_PER_EDGE; j++) {
            if (j >= count) dummy.scale.setScalar(0);
            else {
              const p = (phase + j / count) % 1;
              dummy.position.set(a.x + (b.x - a.x) * p, BEAM_Y + 0.1 + (j % 2) * 0.12, a.z + (b.z - a.z) * p + ((j % 3) - 1) * 0.08);
              dummy.scale.setScalar(1);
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
    const { content, pal, labelHost } = st;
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

    const ground = new THREE.Mesh(new THREE.BoxGeometry(size.x + 8, 0.2, size.z + 6), new THREE.MeshLambertMaterial({ color: pal.ground }));
    ground.position.set(center.x, -0.1, center.z);
    content.add(ground);

    const built: Built[] = [];
    let seed = 7;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (const id of ids) {
      const n = doc.nodes[id]!;
      const kind = n.kind as string;
      kinds.set(id, kind);
      const g = new THREE.Group();
      g.position.copy(pos.get(id)!);
      content.add(g);
      const tank = kind === "database" || kind === "cache";
      const w = kind === "queue" ? 2.4 : kind === "loadBalancer" || kind === "cdn" ? 1.1 : 1.7;
      const h = kind === "source" ? 0.3 : kind === "queue" ? 0.7 : kind === "database" ? 2.6 : kind === "cache" ? 1.6 : kind === "loadBalancer" || kind === "cdn" ? 0.9 : 1.5;
      const d = kind === "queue" ? 1.1 : w;
      const hollow = tank || kind === "queue";
      const geo = kind === "loadBalancer" || kind === "cdn" ? new THREE.CylinderGeometry(w / 2, w / 2, h, 20) : new THREE.BoxGeometry(w, h, d);
      const body = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: pal.steel, transparent: hollow, opacity: hollow ? 0.3 : 1 }));
      body.position.y = h / 2;
      g.add(body);
      const outline = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: pal.ink }));
      outline.position.y = h / 2;
      g.add(outline);
      // A plate under the structure, shown while it is selected.
      const halo = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.05, d + 0.5), new THREE.MeshLambertMaterial({ color: pal.pick }));
      halo.position.y = 0.03;
      halo.visible = false;
      g.add(halo);
      let fill: THREE.Mesh | null = null;
      if (hollow) {
        fill = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 1, d - 0.16), new THREE.MeshLambertMaterial({ color: pal.warm }));
        g.add(fill);
      }
      let cracks: THREE.LineSegments | null = null;
      if (kind !== "source" && kind !== "loadBalancer" && kind !== "cdn") {
        const pts: number[] = [];
        for (let k = 0; k < 20; k++) {
          const x = (rnd() - 0.5) * w * 0.9, y = rnd() * h * 0.9 + h * 0.05;
          pts.push(x, y, d / 2 + 0.01, x + (rnd() - 0.5) * 0.45, y + (rnd() - 0.3) * 0.45, d / 2 + 0.01);
        }
        const cg = new THREE.BufferGeometry();
        cg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
        cg.setDrawRange(0, 0);
        cracks = new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: pal.ink }));
        g.add(cracks);
      }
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
      // A component in a zone stands on a plate with the zone's outline; the letter goes on its label.
      const zone = typeof n.group === "string" ? zoneLabel(n.group) : "";
      if (zone) {
        const plate = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 1, 0.04, d + 1)), new THREE.LineBasicMaterial({ color: pal.ink }));
        plate.position.y = 0.03;
        g.add(plate);
      }
      built.push({ id, name, zone, group: g, body, halo, fill, fillMax: h - 0.1, cracks, top: h, limit, label });
    }

    for (const el of kept.values()) if (!used.has(el)) el.remove();

    // Beams between components and the calls travelling along them.
    const beams: Beam[] = [];
    for (const e of Object.values(doc.edges)) {
      if (!(e.from in doc.nodes) || !(e.to in doc.nodes)) continue;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, e.mode === "async" ? 0.18 : 0.4), new THREE.MeshLambertMaterial({ color: pal.beam, transparent: true, opacity: e.mode === "async" ? 0.45 : 0.9 }));
      const beam: Beam = { id: String(e.id), from: String(e.from), to: String(e.to), mesh };
      layBeam(beam, pos);
      content.add(mesh);
      beams.push(beam);
    }
    const flow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshLambertMaterial({ color: pal.flow }), Math.max(1, beams.length * FLOW_PER_EDGE));
    content.add(flow);

    // The camera is set again only when components are added or removed, so moving one does not shift the view.
    const idsKey = ids.join("|");
    const refit = st.world?.idsKey !== idsKey;
    st.world = { built, pos, beams, flow, idsKey, kinds };
    if (refit) { st.view = { center, size }; st.fit(); }
  }, [doc, positions, editable]);

  return (
    <div className={`iso${editable ? " editable" : ""}${linking ? " linking" : ""}`} ref={host}>
      <div className="iso-labels" ref={labels} aria-hidden={editable ? undefined : "true"} />
      <p className="iso-fallback">{t.isoUnsupported}</p>
    </div>
  );
}
