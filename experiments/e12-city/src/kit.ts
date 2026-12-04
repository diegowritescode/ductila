/*
 * Procedural pieces of the city. Nothing here is decoration: each part stands for a quantity of the model
 * or of the run (floors = instances, windows = concurrency, lit windows = busy slots, line at the door =
 * queue, people walking back = rejected, fill level = messages waiting, cracks = sustained overload).
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Part, Style } from "./styles";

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

export class Kit {
  constructor(readonly s: Style) {}
  private cache = new Map<string, THREE.Material>();
  m(part: Part) {
    let mat = this.cache.get(part);
    if (!mat) { mat = this.s.mat(part); this.cache.set(part, mat); }
    return mat;
  }
  edge(mesh: THREE.Mesh, opacity = 1) {
    if (!this.s.edges) return;
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 20), new THREE.LineBasicMaterial({ color: this.s.edges.color, transparent: true, opacity: this.s.edges.opacity * opacity }));
    mesh.add(l);
  }
  mesh(parent: THREE.Object3D, geo: THREE.BufferGeometry, part: Part | THREE.Material, x = 0, y = 0, z = 0, edges = true) {
    const mesh = new THREE.Mesh(geo, part instanceof THREE.Material ? part : this.m(part));
    mesh.position.set(x, y, z);
    mesh.castShadow = this.s.shadows;
    mesh.receiveShadow = this.s.shadows;
    if (edges) this.edge(mesh);
    parent.add(mesh);
    return mesh;
  }
  /** A box standing on y (its base at y). */
  box(parent: THREE.Object3D, w: number, h: number, d: number, part: Part | THREE.Material, x = 0, y = 0, z = 0, edges = true) {
    return this.mesh(parent, new THREE.BoxGeometry(w, h, d), part, x, y + h / 2, z, edges);
  }
  cyl(parent: THREE.Object3D, r: number, h: number, part: Part | THREE.Material, x = 0, y = 0, z = 0, seg = 24, edges = true) {
    return this.mesh(parent, new THREE.CylinderGeometry(r, r, h, seg), part, x, y + h / 2, z, edges);
  }
  /** A gable roof: a triangular prism along x, its base at y. */
  gable(parent: THREE.Object3D, w: number, h: number, d: number, part: Part, x = 0, y = 0, z = 0, alongZ = false) {
    const shape = new THREE.Shape();
    const half = (alongZ ? w : d) / 2;
    shape.moveTo(-half, 0); shape.lineTo(half, 0); shape.lineTo(0, h); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: alongZ ? d : w, bevelEnabled: false });
    geo.translate(0, 0, -(alongZ ? d : w) / 2);
    if (!alongZ) geo.rotateY(Math.PI / 2);
    return this.mesh(parent, geo, part, x, y, z);
  }
  /** A walking figure, in the style's form. */
  personGeometry() {
    const g = this.personShape();
    g.scale(1.45, 1.45, 1.45);
    return g;
  }
  private personShape() {
    if (this.s.id === "plano") return new THREE.SphereGeometry(0.12, 10, 8).translate(0, 0.16, 0);
    if (this.s.id === "ciudad") {
      return mergeGeometries([new THREE.CapsuleGeometry(0.1, 0.22, 3, 8).translate(0, 0.22, 0), new THREE.SphereGeometry(0.085, 8, 6).translate(0, 0.5, 0)]);
    }
    return mergeGeometries([new THREE.CylinderGeometry(0.075, 0.1, 0.36, 8).translate(0, 0.18, 0), new THREE.SphereGeometry(0.075, 8, 6).translate(0, 0.44, 0)]);
  }
  people(parent: THREE.Object3D, count: number) {
    const mat = this.s.id === "plano" ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : new THREE.MeshLambertMaterial({ color: 0xffffff });
    const im = new THREE.InstancedMesh(this.personGeometry(), mat, count);
    im.castShadow = this.s.shadows;
    im.count = 0;
    im.frustumCulled = false;
    parent.add(im);
    return im;
  }
}

/** Windows on the two faces the camera sees (+x and +z). One window per slot of concurrency, per floor. */
export class Windows {
  readonly im: THREE.InstancedMesh;
  private readonly total: number;
  private readonly order: number[] = [];
  constructor(private kit: Kit, parent: THREE.Object3D, o: { w: number; d: number; floors: number; floorH: number; slots: number; y0: number; x?: number; z?: number }) {
    const { w, d, floors, floorH, slots, y0 } = o;
    const x0 = o.x ?? 0, z0 = o.z ?? 0;
    this.total = floors * slots;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = kit.s.id === "plano" ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.im = new THREE.InstancedMesh(geo, mat, this.total * 2);
    const m = new THREE.Matrix4();
    const gap = 0.16;
    let i = 0;
    for (const face of ["z", "x"] as const) {
      const span = face === "z" ? w : d;
      const ww = Math.min(0.55, (span - gap * (slots + 1)) / slots);
      for (let f = 0; f < floors; f++) {
        for (let k = 0; k < slots; k++) {
          const along = -span / 2 + gap + ww / 2 + k * ((span - 2 * gap - ww) / Math.max(1, slots - 1));
          const y = y0 + f * floorH + floorH * 0.55;
          if (face === "z") m.compose(new THREE.Vector3(x0 + along, y, z0 + d / 2 + 0.01), new THREE.Quaternion(), new THREE.Vector3(ww, floorH * 0.42, 0.04));
          else m.compose(new THREE.Vector3(x0 + w / 2 + 0.01, y, z0 + along), new THREE.Quaternion(), new THREE.Vector3(0.04, floorH * 0.42, ww));
          this.im.setMatrixAt(i, m);
          // Slots fill floor by floor in turn, as work is spread across instances.
          this.order.push(k * floors + f);
          i++;
        }
      }
    }
    parent.add(this.im);
    this.set(0);
  }
  set(utilisation: number) {
    const lit = Math.round(Math.max(0, Math.min(1, utilisation)) * this.total);
    const hot = utilisation >= 0.97;
    const c = new THREE.Color();
    for (let j = 0; j < this.order.length; j++) {
      c.setHex(this.order[j]! < lit ? (hot ? this.kit.s.winHot : this.kit.s.winOn) : this.kit.s.winOff);
      this.im.setColorAt(j, c);
    }
    if (this.im.instanceColor) this.im.instanceColor.needsUpdate = true;
  }
}

/** Cracks across the two visible faces. Shown in proportion to sustained overload; they close when it passes. */
export class Cracks {
  readonly lines: THREE.LineSegments;
  private readonly n: number;
  constructor(kit: Kit, parent: THREE.Object3D, o: { w: number; d: number; h: number; y0: number; seed: number }) {
    const r = rng(o.seed);
    const pts: number[] = [];
    this.n = 40;
    for (let i = 0; i < this.n; i++) {
      const onZ = r() < 0.5;
      let a = (r() - 0.5) * (onZ ? o.w : o.d) * 0.9;
      let y = o.y0 + 0.2 + r() * (o.h - 0.4);
      for (let s = 0; s < 1; s++) {
        const a2 = a + (r() - 0.5) * 0.5, y2 = y - 0.15 - r() * 0.35;
        if (onZ) pts.push(a, y, o.d / 2 + 0.03, a2, y2, o.d / 2 + 0.03);
        else pts.push(o.w / 2 + 0.03, y, a, o.w / 2 + 0.03, y2, a2);
        a = a2; y = y2;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    this.lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: kit.s.crack, transparent: true, opacity: 0.9 }));
    parent.add(this.lines);
    this.set(0);
  }
  set(level: number) {
    this.lines.geometry.setDrawRange(0, Math.round(Math.max(0, Math.min(1, level)) * this.n) * 2);
  }
}

// ---------- Buildings by kind ----------

export interface Built { group: THREE.Group; height: number; windows?: Windows; cracks?: Cracks; fill?: THREE.Mesh; fillMax?: number; door?: THREE.Vector3 }

/** Service: an office building. One floor per instance; one instance is a house. */
export function service(kit: Kit, instances: number, slots: number): Built {
  const g = new THREE.Group();
  const w = 3.2, d = 3.2, floorH = 1.15;
  kit.box(g, w + 0.5, 0.18, d + 0.5, "plinth");
  const y0 = 0.18;
  const h = instances * floorH;
  kit.box(g, w, h, d, "wall", 0, y0);
  // Floor lines, so each instance reads as its own storey.
  for (let f = 1; f < instances; f++) kit.box(g, w + 0.08, 0.06, d + 0.08, "trim", 0, y0 + f * floorH - 0.03);
  let top = y0 + h;
  if (instances === 1) {
    kit.gable(g, w + 0.3, 1.1, d + 0.3, "roof", 0, top, 0);
    top += 1.1;
  } else {
    kit.box(g, w + 0.12, 0.16, d + 0.12, "roof", 0, top);
    top += 0.16;
  }
  // An entrance porch on the +z face, where the line forms.
  kit.box(g, 0.95, 0.95, 0.5, "trim", -1.0, y0, d / 2 + 0.25);
  kit.box(g, 1.1, 0.1, 0.62, "roof", -1.0, y0 + 0.95, d / 2 + 0.25);
  const windows = new Windows(kit, g, { w, d, floors: instances, floorH, slots, y0 });
  const cracks = new Cracks(kit, g, { w, d, h, y0, seed: 11 + instances });
  return { group: g, height: top, windows, cracks, door: new THREE.Vector3(-1.0, 0, d / 2 + 0.5) };
}

/** Database: an archive on a deep stepped base (the data it keeps), columns in front. */
export function database(kit: Kit, slots = 8): Built {
  const g = new THREE.Group();
  const w = 4.2, d = 3.0;
  kit.box(g, w + 1.0, 0.25, d + 1.0, "plinth");
  kit.box(g, w + 0.6, 0.25, d + 0.6, "plinth", 0, 0.25);
  kit.box(g, w + 0.25, 0.25, d + 0.25, "plinth", 0, 0.5);
  const y0 = 0.75, h = 1.7;
  kit.box(g, w - 0.5, h, d - 0.6, "wallDb", -0.0, y0, -0.15);
  for (let i = 0; i < 6; i++) kit.cyl(g, 0.14, h, "wallDb", -w / 2 + 0.35 + i * ((w - 0.7) / 5), y0, d / 2 - 0.25, 10);
  // A flat attic, not a roof: the archive must not read as another house.
  kit.box(g, w + 0.1, 0.3, d, "trim", 0, y0 + h);
  kit.box(g, w - 0.3, 0.32, d - 0.5, "roof", 0, y0 + h + 0.3, -0.1);
  const windows = new Windows(kit, g, { w: w - 0.5, d: d - 0.6, floors: 1, floorH: h, slots, y0, z: -0.15 });
  return { group: g, height: y0 + h + 0.62, windows };
}

/** Client: the square people come from. */
export function plaza(kit: Kit): Built {
  const g = new THREE.Group();
  kit.cyl(g, 2.3, 0.14, "plinth", 0, 0, 0, 40);
  kit.cyl(g, 1.7, 0.03, "road", 0, 0.14, 0, 40, false);
  // A gate towards the bridge.
  kit.box(g, 0.28, 1.5, 0.28, "trim", -0.75, 0.14, -2.0);
  kit.box(g, 0.28, 1.5, 0.28, "trim", 0.75, 0.14, -2.0);
  kit.box(g, 1.9, 0.26, 0.34, "roof", 0, 1.64, -2.0);
  return { group: g, height: 1.9 };
}

/** A bridge between two points on the ground (along x or z). Lanes are calls that can travel at once. */
export function bridge(kit: Kit, length: number, alongZ: boolean, width = 1.7): Built {
  const g = new THREE.Group();
  const [w, d] = alongZ ? [width, length] : [length, width];
  kit.box(g, w, 0.16, d, "deck", 0, 0.1);
  const rail = (off: number) => alongZ ? kit.box(g, 0.08, 0.32, length, "rail", off, 0.26, 0) : kit.box(g, length, 0.32, 0.08, "rail", 0, 0.26, off);
  rail(width / 2 - 0.04); rail(-width / 2 + 0.04);
  // Piers.
  for (const t of [-0.32, 0.32]) {
    if (alongZ) kit.box(g, width * 0.6, 0.12, 0.4, "plinth", 0, -0.02, t * length);
    else kit.box(g, 0.4, 0.12, width * 0.6, "plinth", t * length, -0.02, 0);
  }
  return { group: g, height: 0.4 };
}

/**
 * Queue: a loading dock. Each parcel on the racks is a message waiting; the rack slots are the capacity.
 * Not a tank: a tank drains faster the fuller it is, and a queue drains at the pace of its consumers.
 */
export function loadingDock(kit: Kit, fill: number): Built {
  const g = new THREE.Group();
  const w = 3.4, d = 2.6;
  kit.box(g, w + 0.3, 0.3, d + 0.3, "plinth");
  // Racks: three rows of open shelving, two levels high.
  const rows = 3, cols = 6, levels = 2, slots = rows * cols * levels;
  for (let r = 0; r < rows; r++) {
    const z = -d / 2 + 0.45 + r * ((d - 0.9) / (rows - 1));
    for (let l = 0; l <= levels; l++) kit.box(g, w - 0.4, 0.05, 0.5, "trim", 0, 0.3 + l * 0.55, z, l === 0);
    for (const x of [-(w - 0.4) / 2, (w - 0.4) / 2]) kit.box(g, 0.06, levels * 0.55 + 0.05, 0.5, "rail", x, 0.3, z, false);
  }
  const filled = Math.round(Math.max(0, Math.min(1, fill)) * slots);
  let n = 0;
  for (let l = 0; l < levels; l++) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (n++ >= filled) continue;
    const z = -d / 2 + 0.45 + r * ((d - 0.9) / (rows - 1));
    const x = -(w - 0.4) / 2 + 0.3 + c * ((w - 1.0) / (cols - 1));
    kit.box(g, 0.36, 0.34, 0.36, "fill", x, 0.35 + l * 0.55, z);
  }
  // The dock edge where the workshop's carts load.
  kit.box(g, w + 0.3, 0.12, 0.4, "roof", 0, 0.3, d / 2 + 0.3);
  return { group: g, height: 1.6 };
}

/** Cache: a stall by the door with the most-asked answers on its counter. A full counter: a warm cache. */
export function cacheKiosk(kit: Kit, warm: number): Built {
  const g = new THREE.Group();
  kit.box(g, 2.4, 0.16, 2.0, "plinth");
  kit.box(g, 2.0, 1.5, 0.14, "wallCache", 0, 0.16, -0.8);
  for (const x of [-0.95, 0.95]) kit.box(g, 0.12, 1.75, 0.12, "trim", x, 0.16, 0.75);
  for (const x of [-0.95, 0.95]) kit.box(g, 0.12, 1.75, 0.12, "trim", x, 0.16, -0.75);
  // Awning, tilted towards the street.
  const aw = kit.box(g, 2.3, 0.08, 1.9, "roof", 0, 1.92, 0.05);
  aw.rotation.x = 0.18;
  // Counter at the front: answers ready to hand out.
  kit.box(g, 1.9, 0.62, 0.55, "wallCache", 0, 0.16, 0.55);
  const r = rng(5);
  const n = 10;
  for (let i = 0; i < n; i++) if (i / n < warm) kit.box(g, 0.22, 0.16 + r() * 0.1, 0.24, "fill", -0.78 + (i % 5) * 0.39, 0.78, 0.43 + Math.floor(i / 5) * 0.27);
  return { group: g, height: 2.1 };
}

/** Worker: a workshop with a saw-tooth roof; lit bays are jobs in progress. */
export function workshop(kit: Kit, busy: number): Built {
  const g = new THREE.Group();
  const w = 3.6, d = 2.6, h = 1.3;
  kit.box(g, w + 0.4, 0.16, d + 0.4, "plinth");
  kit.box(g, w, h, d, "wallWorker", 0, 0.16);
  for (let i = 0; i < 3; i++) kit.gable(g, w / 3, 0.75, d, "roof", -w / 3 + i * (w / 3), 0.16 + h, 0, true);
  kit.box(g, 0.3, 1.2, 0.3, "trim", w / 2 - 0.4, 0.16 + h, -d / 2 + 0.4);
  const windows = new Windows(kit, g, { w, d, floors: 1, floorH: h, slots: 5, y0: 0.16 });
  windows.set(busy);
  return { group: g, height: h + 1.2, windows };
}

/** Load balancer: a roundabout that sends each arrival down one of its exits. */
export function roundabout(kit: Kit): Built {
  const g = new THREE.Group();
  kit.cyl(g, 1.9, 0.12, "road", 0, 0, 0, 40);
  kit.cyl(g, 0.9, 0.3, "plinth", 0, 0.12, 0, 32);
  kit.cyl(g, 0.25, 0.9, "roof", 0, 0.42, 0, 16);
  for (const a of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) {
    const arm = kit.box(g, 1.3, 0.1, 0.9, "road", Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4);
    arm.rotation.y = -a;
  }
  return { group: g, height: 1.3 };
}

/** Gateway: toll booths at the entrance; a lowered arm turns people back before they reach the city. */
export function tollGate(kit: Kit): Built {
  const g = new THREE.Group();
  kit.box(g, 3.4, 0.12, 2.2, "road");
  for (let i = 0; i < 3; i++) {
    const x = -1.1 + i * 1.1;
    kit.box(g, 0.45, 0.9, 0.6, "wall", x, 0.12, 0);
    kit.box(g, 0.6, 0.1, 0.75, "roof", x, 1.02, 0);
    const arm = kit.box(g, 0.07, 0.07, 0.9, i === 2 ? kit.s.mat("trim") : "trim", x + 0.35, 0.7, 0.75, false);
    if (i === 2) arm.material = new THREE.MeshLambertMaterial({ color: kit.s.barrier });
  }
  kit.box(g, 3.6, 0.18, 0.5, "roof", 0, 1.35, 0);
  kit.box(g, 0.15, 1.25, 0.15, "trim", -1.75, 0.12, 0);
  kit.box(g, 0.15, 1.25, 0.15, "trim", 1.75, 0.12, 0);
  return { group: g, height: 1.6 };
}

/** CDN: small branches near each neighbourhood, so answers do not cross the city. */
export function branches(kit: Kit): Built {
  const g = new THREE.Group();
  [[-1.3, -0.6], [1.2, -0.9], [0, 1.0]].forEach(([x, z], i) => {
    kit.box(g, 1.2, 0.12, 1.2, "plinth", x!, 0, z!);
    kit.box(g, 0.8, 0.7, 0.8, i === 0 ? "wallCache" : "wall", x!, 0.12, z!);
    kit.box(g, 0.95, 0.1, 0.95, "roof", x!, 0.82, z!);
  });
  return { group: g, height: 1.1 };
}

/** External: a building in another city, across water at the end of a long bridge. */
export function external(kit: Kit): Built {
  const g = new THREE.Group();
  kit.box(g, 5.4, 0.04, 2.0, "water", 0, -0.02, 0.2, false);
  kit.box(g, 2.0, 0.2, 2.2, "plinth", 1.6, 0, 0);
  kit.box(g, 1.4, 2.2, 1.4, "wallExternal", 1.6, 0.2, 0);
  kit.box(g, 1.55, 0.14, 1.55, "roof", 1.6, 2.4, 0);
  kit.box(g, 3.2, 0.12, 0.7, "deck", -1.4, 0.12, 0);
  return { group: g, height: 2.6 };
}

/** Autoscaling: a crane raising a new storey. It takes time to build. */
export function crane(kit: Kit): Built {
  const b = service(kit, 2, 4);
  const g = b.group;
  const top = b.height;
  const ghost = kit.box(g, 3.2, 1.15, 3.2, kit.s.id === "plano" ? new THREE.MeshBasicMaterial({ color: kit.s.colors.mast, transparent: true, opacity: 0.12 }) : new THREE.MeshLambertMaterial({ color: kit.s.colors.wall, transparent: true, opacity: 0.35 }), 0, top);
  ghost.castShadow = false;
  kit.box(g, 0.22, 3.4, 0.22, "mast", 1.9, 0, -1.9);
  const jib = kit.box(g, 3.6, 0.16, 0.16, "mast", 0.5, 3.4, -1.9);
  jib.rotation.y = -0.6;
  kit.box(g, 0.04, 1.2, 0.04, "trim", -0.3, 2.2, -1.0, false);
  b.windows?.set(0.95);
  return { group: g, height: top + 2.2 };
}
