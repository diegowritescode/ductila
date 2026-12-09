/*
 * The pieces of the lesson city, in the maquette style Diego chose in E-12 (style A): white card on a light
 * board, colour only where something happens. Ported from experiments/e12-city. Lesson 1 uses the pieces
 * here; the editor's isometric view also builds the other kinds from this kit (`../iso-pieces.ts`). Nothing is
 * decoration: floors are instances, windows are requests served at once, lit windows are busy slots, cracks
 * are sustained overload, and they close when it passes.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { WINDOW_HOT } from "@/lib/iso-read";

export type Part =
  | "wall" | "roof" | "trim" | "plinth" | "deck" | "rail" | "ground"
  | "wallDb" | "wallCache" | "wallWorker" | "wallExternal" | "road" | "water" | "fill" | "barrier";

export const MAQUETTE = {
  bg: "#E9E5DD",
  colors: {
    wall: 0xfbfaf7, roof: 0xe4ded3, trim: 0xd9d3c8, plinth: 0xe3ddd2, deck: 0xefe9df, rail: 0xc9c1b4, ground: 0xf3efe8,
    wallDb: 0xf3f0ea, wallCache: 0xfbfaf7, wallWorker: 0xf3f0ea, wallExternal: 0xe6e1d8, road: 0xe2dbcf, water: 0xc9d6d6,
    fill: 0x0f3b46, barrier: 0xc0392b,
  } as Record<Part, number>,
  edges: { color: 0x9a9286, opacity: 0.55 },
  winOff: 0xe4dfd6, winOn: 0x0f3b46, winHot: 0xc0392b,
  crack: 0x3b2a20,
  person: 0xb8632b,
  reject: 0xc0392b,
};

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Builds meshes with shared materials, each with the maquette's pencil edges. */
export class Kit {
  private cache = new Map<Part, THREE.Material>();
  m(part: Part) {
    let mat = this.cache.get(part);
    if (!mat) { mat = new THREE.MeshLambertMaterial({ color: MAQUETTE.colors[part], flatShading: true }); this.cache.set(part, mat); }
    return mat;
  }
  mesh(parent: THREE.Object3D, geo: THREE.BufferGeometry, part: Part, x = 0, y = 0, z = 0, edges = true) {
    const mesh = new THREE.Mesh(geo, this.m(part));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    if (edges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), new THREE.LineBasicMaterial({ color: MAQUETTE.edges.color, transparent: true, opacity: MAQUETTE.edges.opacity })));
    parent.add(mesh);
    return mesh;
  }
  /** A box standing on y (its base at y). */
  box(parent: THREE.Object3D, w: number, h: number, d: number, part: Part, x = 0, y = 0, z = 0, edges = true) {
    return this.mesh(parent, new THREE.BoxGeometry(w, h, d), part, x, y + h / 2, z, edges);
  }
  cyl(parent: THREE.Object3D, r: number, h: number, part: Part, x = 0, y = 0, z = 0, seg = 24, edges = true) {
    return this.mesh(parent, new THREE.CylinderGeometry(r, r, h, seg), part, x, y + h / 2, z, edges);
  }
  /** A gable roof: a triangular prism along x, its base at y. */
  gable(parent: THREE.Object3D, w: number, h: number, d: number, part: Part, x = 0, y = 0, z = 0) {
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0); shape.lineTo(d / 2, 0); shape.lineTo(0, h); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geo.translate(0, 0, -w / 2);
    geo.rotateY(Math.PI / 2);
    return this.mesh(parent, geo, part, x, y, z);
  }
  /** Figures that walk: one instanced mesh, coloured per figure. */
  people(parent: THREE.Object3D, count: number) {
    const geo = mergeGeometries([new THREE.CylinderGeometry(0.075, 0.1, 0.36, 8).translate(0, 0.18, 0), new THREE.SphereGeometry(0.075, 8, 6).translate(0, 0.44, 0)]);
    geo.scale(1.45, 1.45, 1.45);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), count);
    im.castShadow = true;
    im.count = 0;
    im.frustumCulled = false;
    parent.add(im);
    return im;
  }
}

/** Windows on the +x face of the building: one per slot, per floor, so they can be counted. */
export class Windows {
  readonly im: THREE.InstancedMesh;
  private readonly total: number;
  private readonly order: number[] = [];
  constructor(parent: THREE.Object3D, o: { w: number; d: number; floors: number; floorH: number; slots: number; y0: number }) {
    const { w, d, floors, floorH, slots, y0 } = o;
    this.total = floors * slots;
    this.im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), this.total);
    const m = new THREE.Matrix4();
    const gap = 0.16;
    let i = 0;
    const ww = Math.min(0.55, (d - gap * (slots + 1)) / slots);
    for (let f = 0; f < floors; f++) {
      for (let k = 0; k < slots; k++) {
        const along = -d / 2 + gap + ww / 2 + k * ((d - 2 * gap - ww) / Math.max(1, slots - 1));
        m.compose(new THREE.Vector3(w / 2 + 0.01, y0 + f * floorH + floorH * 0.55, along), new THREE.Quaternion(), new THREE.Vector3(0.04, floorH * 0.42, ww));
        this.im.setMatrixAt(i++, m);
        // Slots fill floor by floor in turn, as work is spread across instances.
        this.order.push(k * floors + f);
      }
    }
    parent.add(this.im);
    this.set(0);
  }
  set(utilisation: number) {
    const lit = Math.round(Math.max(0, Math.min(1, utilisation)) * this.total);
    const hot = utilisation >= WINDOW_HOT;
    const c = new THREE.Color();
    for (let j = 0; j < this.order.length; j++) {
      c.setHex(this.order[j]! < lit ? (hot ? MAQUETTE.winHot : MAQUETTE.winOn) : MAQUETTE.winOff);
      this.im.setColorAt(j, c);
    }
    if (this.im.instanceColor) this.im.instanceColor.needsUpdate = true;
  }
}

/** Cracks across the two visible faces, in proportion to sustained overload. */
export class Cracks {
  readonly lines: THREE.LineSegments;
  private readonly n = 40;
  constructor(parent: THREE.Object3D, o: { w: number; d: number; h: number; y0: number; seed: number }) {
    const r = rng(o.seed);
    const pts: number[] = [];
    for (let i = 0; i < this.n; i++) {
      const onZ = r() < 0.5;
      const a = (r() - 0.5) * (onZ ? o.w : o.d) * 0.9;
      const y = o.y0 + 0.2 + r() * (o.h - 0.4);
      const a2 = a + (r() - 0.5) * 0.5, y2 = y - 0.15 - r() * 0.35;
      if (onZ) pts.push(a, y, o.d / 2 + 0.03, a2, y2, o.d / 2 + 0.03);
      else pts.push(o.w / 2 + 0.03, y, a, o.w / 2 + 0.03, y2, a2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    this.lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: MAQUETTE.crack, transparent: true, opacity: 0.9 }));
    parent.add(this.lines);
    this.set(0);
  }
  set(level: number) {
    this.lines.geometry.setDrawRange(0, Math.round(Math.max(0, Math.min(1, level)) * this.n) * 2);
  }
}

export interface Building { group: THREE.Group; height: number; windows: Windows; cracks: Cracks; door: THREE.Vector3 }

/**
 * A service as an office building: one floor per instance, one window per request it serves at once on each
 * floor. One instance is a house with a gable roof. The door is on the +z face, the windows on +x.
 */
export function service(kit: Kit, instances: number, slots: number): Building {
  const g = new THREE.Group();
  const w = 3.2, d = 3.2, floorH = 1.15;
  kit.box(g, w + 0.5, 0.18, d + 0.5, "plinth");
  const y0 = 0.18;
  const h = instances * floorH;
  kit.box(g, w, h, d, "wall", 0, y0);
  // Floor lines, so each instance reads as its own storey.
  for (let f = 1; f < instances; f++) kit.box(g, w + 0.08, 0.06, d + 0.08, "trim", 0, y0 + f * floorH - 0.03);
  let top = y0 + h;
  if (instances === 1) { kit.gable(g, w + 0.3, 1.1, d + 0.3, "roof", 0, top, 0); top += 1.1; }
  else { kit.box(g, w + 0.12, 0.16, d + 0.12, "roof", 0, top); top += 0.16; }
  // The porch, where the line forms.
  kit.box(g, 0.95, 0.95, 0.5, "trim", -1.0, y0, d / 2 + 0.25);
  kit.box(g, 1.1, 0.1, 0.62, "roof", -1.0, y0 + 0.95, d / 2 + 0.25);
  const windows = new Windows(g, { w, d, floors: instances, floorH, slots, y0 });
  const cracks = new Cracks(g, { w, d, h, y0, seed: 11 + instances });
  return { group: g, height: top, windows, cracks, door: new THREE.Vector3(-1.0, 0, d / 2 + 0.5) };
}

/** The client as a square that people leave from, with a gate towards the bridge on its -z side. */
export function plaza(kit: Kit): THREE.Group {
  const g = new THREE.Group();
  kit.cyl(g, 2.3, 0.14, "plinth", 0, 0, 0, 40);
  kit.cyl(g, 1.7, 0.03, "deck", 0, 0.14, 0, 40, false);
  kit.box(g, 0.28, 1.5, 0.28, "trim", -0.75, 0.14, -2.0);
  kit.box(g, 0.28, 1.5, 0.28, "trim", 0.75, 0.14, -2.0);
  kit.box(g, 1.9, 0.26, 0.34, "roof", 0, 1.64, -2.0);
  return g;
}

/** A bridge along x: the connection the requests travel. */
export function bridge(kit: Kit, length: number, width = 1.7): THREE.Group {
  const g = new THREE.Group();
  kit.box(g, length, 0.16, width, "deck", 0, 0.1);
  kit.box(g, length, 0.32, 0.08, "rail", 0, 0.26, width / 2 - 0.04);
  kit.box(g, length, 0.32, 0.08, "rail", 0, 0.26, -width / 2 + 0.04);
  for (const t of [-0.32, 0.32]) kit.box(g, 0.4, 0.12, width * 0.6, "plinth", t * length, -0.02, 0);
  return g;
}

/** Frees the GPU memory of everything under `root`. */
export function disposeAll(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
  });
}
