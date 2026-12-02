"use client";
/*
 * Isometric view (ADR-014). Same model, same run and same positions as the 2D canvas.
 * Everything drawn is derived from the samples at the time cursor: no physics engine and
 * no state of its own, so a replay always looks the same.
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { RunResult } from "@strukt/engine";
import type { Messages } from "@/lib/i18n";
import type { ModelDoc } from "@/lib/doc";

interface Props { doc: ModelDoc; positions: Record<string, { x: number; y: number }>; run: RunResult | null; tick: number; playing: boolean; t: Messages }

const SCALE = 1 / 60; // canvas pixels to world units
const FLOW_PER_EDGE = 24;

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

export default function IsoView({ doc, positions, run, tick, playing, t }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const live = useRef({ run, tick, playing, t });
  live.current = { run, tick, playing, t };

  useEffect(() => {
    const el = host.current, labelHost = labels.current;
    if (!el || !labelHost) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { el.dataset.unsupported = "true"; return; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    el.appendChild(renderer.domElement);

    const pal = {
      steel: new THREE.Color(cssVar("--iso-steel")), ok: new THREE.Color(cssVar("--ok")), warm: new THREE.Color(cssVar("--warm")), bad: new THREE.Color(cssVar("--bad")),
      ground: new THREE.Color(cssVar("--soft")), line: new THREE.Color(cssVar("--line")), ink: new THREE.Color(cssVar("--ink")), flow: new THREE.Color(cssVar("--pri")), beam: new THREE.Color(cssVar("--muted")),
    };
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(6, 12, 4);
    scene.add(sun);
    const cam = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.1, 200);

    const ids = Object.keys(doc.nodes).sort();
    const place = (id: string) => { const p = positions[id] ?? { x: 0, y: 0 }; return new THREE.Vector3(p.x * SCALE, 0, p.y * SCALE); };
    const box3 = new THREE.Box3();
    for (const id of ids) box3.expandByPoint(place(id));
    const center = box3.getCenter(new THREE.Vector3());
    const size = box3.getSize(new THREE.Vector3());

    const ground = new THREE.Mesh(new THREE.BoxGeometry(size.x + 8, 0.2, size.z + 6), new THREE.MeshLambertMaterial({ color: pal.ground }));
    ground.position.set(center.x, -0.1, center.z);
    scene.add(ground);

    interface Built { id: string; group: THREE.Group; body: THREE.Mesh; fill: THREE.Mesh | null; fillMax: number; cracks: THREE.LineSegments | null; top: number; limit: number; label: HTMLDivElement }
    const built: Built[] = [];
    let seed = 7;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

    for (const id of ids) {
      const n = doc.nodes[id]!;
      const g = new THREE.Group();
      g.position.copy(place(id));
      scene.add(g);
      const kind = n.kind as string;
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
      const label = document.createElement("div");
      label.className = "iso-label";
      labelHost.appendChild(label);
      const limit = kind === "queue" ? Number(n.capacityMessages) : Number(n.queueLimit ?? 0);
      built.push({ id, group: g, body, fill, fillMax: h - 0.1, cracks, top: h, limit, label });
    }

    // Beams between components and the calls travelling along them.
    const edges = Object.values(doc.edges).filter((e) => e.from in doc.nodes && e.to in doc.nodes);
    const beamY = 0.22;
    for (const e of edges) {
      const a = place(e.from), b = place(e.to);
      const len = a.distanceTo(b);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, e.mode === "async" ? 0.18 : 0.4), new THREE.MeshLambertMaterial({ color: pal.beam, transparent: true, opacity: e.mode === "async" ? 0.45 : 0.9 }));
      beam.position.copy(a.clone().add(b).multiplyScalar(0.5)).setY(beamY - 0.06);
      beam.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      scene.add(beam);
    }
    const flow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshLambertMaterial({ color: pal.flow }), Math.max(1, edges.length * FLOW_PER_EDGE));
    scene.add(flow);
    const dummy = new THREE.Object3D();

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      const aspect = w / h;
      // Fit the plan: the isometric projection of a w x d footprint is about (w + d) / sqrt(2) wide.
      const span = (size.x + size.z) / Math.SQRT2 + 5;
      const half = Math.max(span / (2 * aspect), ((size.x + size.z) * 0.41 + 5) / 2);
      cam.left = -half * aspect; cam.right = half * aspect; cam.top = half; cam.bottom = -half;
      cam.position.set(center.x + 20, 20, center.z + 20);
      cam.lookAt(center.x, 0.6, center.z);
      cam.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const v = new THREE.Vector3();
    let raf = 0, phase = 0, last = 0;
    const frame = (ts: number) => {
      const { run: r, tick: k, playing: moving, t: tt } = live.current;
      const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
      last = ts;
      if (moving && !reduce) phase = (phase + dt * 0.5) % 1;
      const row = r?.samples[k] ?? null;
      const index = new Map<string, number>();
      r?.nodes.forEach((n, i) => index.set(n.id, i));

      let maxRate = 1;
      if (row) for (const s of row) if (s.received > maxRate) maxRate = s.received;

      for (const b of built) {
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

        v.set(b.group.position.x, b.top + 0.25, b.group.position.z).project(cam);
        const x = (v.x * 0.5 + 0.5) * el.clientWidth, y = (-v.y * 0.5 + 0.5) * el.clientHeight;
        b.label.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        const name = String(doc.nodes[b.id]!.name);
        const stats = !s ? "" : finite ? `${tt.util} ${Math.round(util * 100)} %${b.limit > 0 ? ` · ${tt.queue} ${Math.round(s.queued)}` : ""}` : b.limit > 0 ? `${tt.queue} ${Math.round(s.queued)}` : `${Math.round(s.received * 10)} ${tt.calls}`;
        const state = tilt > 0.5 ? "down" : recent > 0.5 ? "hot" : "";
        if (b.label.dataset.text !== name + stats + state) {
          b.label.dataset.text = name + stats + state;
          b.label.className = `iso-label ${state}`;
          b.label.replaceChildren(Object.assign(document.createElement("strong"), { textContent: name }), Object.assign(document.createElement("span"), { textContent: stats }));
        }
      }

      edges.forEach((e, ei) => {
        const a = place(e.from), b = place(e.to);
        const ti = index.get(e.to);
        const rate = row && ti !== undefined ? row[ti]?.received ?? 0 : 0;
        const count = Math.min(FLOW_PER_EDGE, Math.ceil((rate / maxRate) * FLOW_PER_EDGE));
        for (let j = 0; j < FLOW_PER_EDGE; j++) {
          if (j >= count) dummy.scale.setScalar(0);
          else {
            const p = (phase + j / count) % 1;
            dummy.position.set(a.x + (b.x - a.x) * p, beamY + 0.1 + (j % 2) * 0.12, a.z + (b.z - a.z) * p + ((j % 3) - 1) * 0.08);
            dummy.scale.setScalar(1);
          }
          dummy.updateMatrix();
          flow.setMatrixAt(ei * FLOW_PER_EDGE + j, dummy.matrix);
        }
      });
      flow.instanceMatrix.needsUpdate = true;
      renderer.render(scene, cam);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose?.();
      });
      renderer.dispose();
      renderer.domElement.remove();
      labelHost.replaceChildren();
    };
  }, [doc, positions]);

  return (
    <div className="iso" ref={host}>
      <div className="iso-labels" ref={labels} aria-hidden="true" />
      <p className="iso-fallback">{t.isoUnsupported}</p>
    </div>
  );
}
