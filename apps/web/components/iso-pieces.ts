/*
 * One maquette piece per kind of component, for the editor's isometric view (ADR-014, amendment of
 * 2026-12-05). Ported from experiments/e12-city, built from the lesson city's kit so both read as one board.
 * Each part stands for a quantity of the design or of the run: floors are instances, windows are requests
 * served at once and lit windows the busy ones, parcels on the racks are messages waiting, the items on the
 * kiosk's counter are the share of answers the cache keeps, and cracks are overload that lasts.
 * Pieces are built at the size of the lesson city; the view scales them down. The view also turns, so the
 * windows and cracks are on both sides: from any corner one face with them is in sight.
 */
import * as THREE from "three";
import type { Json } from "@/lib/doc";
import { Cracks, Kit, MAQUETTE, plaza, rng, service, Windows } from "./lesson-city/kit";

/** More floors than this would hide the rest of the board; the label still has the figures. */
export const MAX_FLOORS = 10;
/** Windows on a floor. Lit windows are a share of the slots, so a few are enough to read it. */
const MAX_WINDOWS = 4;

export interface Piece {
  group: THREE.Group;
  windows: Windows[];
  cracks: Cracks[];
  /** One parcel per slot on the racks; its `count` is how many are shown. */
  parcels?: THREE.InstancedMesh;
}

/** A copy of `parent`'s frame turned half a turn: what is built on its +x and +z faces lands on -x and -z. */
function behind(parent: THREE.Object3D): THREE.Group {
  const g = new THREE.Group();
  g.rotation.y = Math.PI;
  parent.add(g);
  return g;
}

/** Database: an archive on a stepped base, columns in front. A flat attic, so it does not read as a house. */
function archive(kit: Kit, floors: number, slots: number): Piece {
  const g = new THREE.Group();
  const w = 4.2, d = 3.0, y0 = 0.75, h = 1.7;
  kit.box(g, w + 1.0, 0.25, d + 1.0, "plinth");
  kit.box(g, w + 0.6, 0.25, d + 0.6, "plinth", 0, 0.25);
  kit.box(g, w + 0.25, 0.25, d + 0.25, "plinth", 0, 0.5);
  kit.box(g, w - 0.5, h, d - 0.6, "wallDb", 0, y0, -0.15);
  for (let i = 0; i < 6; i++) kit.cyl(g, 0.14, h, "wallDb", -w / 2 + 0.35 + i * ((w - 0.7) / 5), y0, d / 2 - 0.25, 10);
  kit.box(g, w + 0.1, 0.3, d, "trim", 0, y0 + h);
  kit.box(g, w - 0.3, 0.32, d - 0.5, "roof", 0, y0 + h + 0.3, -0.1);
  const front = new THREE.Group();
  front.position.z = -0.15;
  g.add(front);
  const back = behind(front);
  const faces = { w: w - 0.5, d: d - 0.6, floors, floorH: h / floors, slots, y0 };
  const windows = [new Windows(front, faces), new Windows(back, faces)];
  const cracks = [new Cracks(front, { ...faces, h, seed: 23 }), new Cracks(back, { ...faces, h, seed: 29 })];
  return { group: g, windows, cracks };
}

/** Cache: a stall with the answers it keeps on its counter. A full counter is a cache that answers most calls. */
function kiosk(kit: Kit, kept: number): Piece {
  const g = new THREE.Group();
  kit.box(g, 2.4, 0.16, 2.0, "plinth");
  kit.box(g, 2.0, 1.5, 0.14, "wallCache", 0, 0.16, -0.8);
  for (const x of [-0.95, 0.95]) for (const z of [0.75, -0.75]) kit.box(g, 0.12, 1.75, 0.12, "trim", x, 0.16, z);
  const awning = kit.box(g, 2.3, 0.08, 1.9, "roof", 0, 1.92, 0.05);
  awning.rotation.x = 0.18;
  kit.box(g, 1.9, 0.62, 0.55, "wallCache", 0, 0.16, 0.55);
  const r = rng(5);
  for (let i = 0; i < 10; i++) if (i / 10 < kept) kit.box(g, 0.22, 0.16 + r() * 0.1, 0.24, "fill", -0.78 + (i % 5) * 0.39, 0.78, 0.43 + Math.floor(i / 5) * 0.27);
  return { group: g, windows: [], cracks: [] };
}

/**
 * Queue: a loading dock. Each parcel is a share of the messages waiting, the rack slots are its capacity.
 * Not a tank: a tank drains faster the fuller it is, and a queue drains at the pace of its consumers.
 */
function dock(kit: Kit): Piece {
  const g = new THREE.Group();
  const w = 3.4, d = 2.6, rows = 3, cols = 6, levels = 2;
  const zOf = (r: number) => -d / 2 + 0.45 + r * ((d - 0.9) / (rows - 1));
  kit.box(g, w + 0.3, 0.3, d + 0.3, "plinth");
  for (let r = 0; r < rows; r++) {
    for (let l = 0; l <= levels; l++) kit.box(g, w - 0.4, 0.05, 0.5, "trim", 0, 0.3 + l * 0.55, zOf(r), l === 0);
    for (const x of [-(w - 0.4) / 2, (w - 0.4) / 2]) kit.box(g, 0.06, levels * 0.55 + 0.05, 0.5, "rail", x, 0.3, zOf(r), false);
  }
  const parcels = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), new THREE.MeshLambertMaterial({ color: MAQUETTE.colors.fill }), rows * cols * levels);
  const m = new THREE.Matrix4();
  let n = 0;
  // The front row and the lower shelf fill first, so the first messages are the ones in sight.
  for (let l = 0; l < levels; l++) for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) {
    parcels.setMatrixAt(n++, m.makeTranslation(-(w - 0.4) / 2 + 0.3 + c * ((w - 1.0) / (cols - 1)), 0.52 + l * 0.55, zOf(r)));
  }
  parcels.count = 0;
  parcels.castShadow = true;
  // Its bounds would be measured while it is empty, and it would never be drawn.
  parcels.frustumCulled = false;
  g.add(parcels);
  kit.box(g, w + 0.3, 0.12, 0.4, "roof", 0, 0.3, d / 2 + 0.3);
  return { group: g, windows: [], cracks: [], parcels };
}

/** Worker: a workshop with a saw-tooth roof; lit bays are jobs in progress. */
function workshop(kit: Kit, slots: number): Piece {
  const g = new THREE.Group();
  const w = 3.6, d = 2.6, h = 1.3, y0 = 0.16;
  kit.box(g, w + 0.4, y0, d + 0.4, "plinth");
  kit.box(g, w, h, d, "wallWorker", 0, y0);
  for (let i = 0; i < 3; i++) kit.gable(g, d, 0.75, w / 3, "roof", -w / 3 + i * (w / 3), y0 + h, 0).rotation.y = Math.PI / 2;
  kit.box(g, 0.3, 1.2, 0.3, "trim", w / 2 - 0.4, y0 + h, -d / 2 + 0.4);
  const back = behind(g);
  const faces = { w, d, floors: 1, floorH: h, slots, y0 };
  const windows = [new Windows(g, faces), new Windows(back, faces)];
  const cracks = [new Cracks(g, { ...faces, h, seed: 31 }), new Cracks(back, { ...faces, h, seed: 37 })];
  return { group: g, windows, cracks };
}

/** Load balancer: a roundabout that sends each arrival down one of its exits. */
function roundabout(kit: Kit): Piece {
  const g = new THREE.Group();
  kit.cyl(g, 1.9, 0.12, "road", 0, 0, 0, 40);
  kit.cyl(g, 0.9, 0.3, "plinth", 0, 0.12, 0, 32);
  kit.cyl(g, 0.25, 0.9, "roof", 0, 0.42, 0, 16);
  for (const a of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) kit.box(g, 1.3, 0.1, 0.9, "road", Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4).rotation.y = -a;
  return { group: g, windows: [], cracks: [] };
}

/** Gateway: toll booths at the entrance; the lowered arm turns calls back before they reach the city. */
function tollGate(kit: Kit): Piece {
  const g = new THREE.Group();
  kit.box(g, 3.4, 0.12, 2.2, "road");
  for (let i = 0; i < 3; i++) {
    const x = -1.1 + i * 1.1;
    kit.box(g, 0.45, 0.9, 0.6, "wall", x, 0.12, 0);
    kit.box(g, 0.6, 0.1, 0.75, "roof", x, 1.02, 0);
    kit.box(g, 0.07, 0.07, 0.9, i === 2 ? "barrier" : "trim", x + 0.35, 0.7, 0.75, false);
  }
  kit.box(g, 3.6, 0.18, 0.5, "roof", 0, 1.35, 0);
  for (const x of [-1.75, 1.75]) kit.box(g, 0.15, 1.25, 0.15, "trim", x, 0.12, 0);
  return { group: g, windows: [], cracks: [] };
}

/** CDN: small branches near each neighbourhood, so answers do not cross the city. */
function branches(kit: Kit): Piece {
  const g = new THREE.Group();
  [[-1.3, -0.6], [1.2, -0.9], [0, 1.0]].forEach(([x, z], i) => {
    kit.box(g, 1.2, 0.12, 1.2, "plinth", x!, 0, z!);
    kit.box(g, 0.8, 0.7, 0.8, i === 0 ? "wallCache" : "wall", x!, 0.12, z!);
    kit.box(g, 0.95, 0.1, 0.95, "roof", x!, 0.82, z!);
  });
  return { group: g, windows: [], cracks: [] };
}

/** External: a building in another city, across the water at the end of a pier. The pier is on its -x side. */
function external(kit: Kit): Piece {
  const g = new THREE.Group();
  kit.box(g, 5.4, 0.04, 2.0, "water", 0, -0.02, 0.2, false);
  kit.box(g, 2.0, 0.2, 2.2, "plinth", 1.6, 0, 0);
  kit.box(g, 1.4, 2.2, 1.4, "wallExternal", 1.6, 0.2, 0);
  kit.box(g, 1.55, 0.14, 1.55, "roof", 1.6, 2.4, 0);
  kit.box(g, 3.2, 0.12, 0.7, "deck", -1.4, 0.12, 0);
  return { group: g, windows: [], cracks: [] };
}

/**
 * The piece for one component. `floors` is how many instances are up: the design's, or for an autoscaled
 * service the ones running at the time cursor. Every piece has its own kit, so it can be rebuilt alone.
 */
export function piece(node: Json, floors: number): Piece {
  const kit = new Kit();
  const slots = Math.max(1, Math.min(MAX_WINDOWS, Math.round(Number(node.concurrency) || 1)));
  const up = Math.max(1, Math.min(MAX_FLOORS, Math.round(floors)));
  switch (node.kind) {
    case "source": return { group: plaza(kit), windows: [], cracks: [] };
    case "database": return archive(kit, Math.min(3, up), slots);
    case "cache": return kiosk(kit, Number(node.steadyHitRatio) || 0);
    case "queue": return dock(kit);
    case "worker": return workshop(kit, slots);
    case "loadBalancer": return roundabout(kit);
    case "gateway": return tollGate(kit);
    case "cdn": return branches(kit);
    case "external": return external(kit);
    default: {
      const b = service(kit, up, slots);
      // The lesson's building has them on the faces its camera sees; the other two get them here, with its measures.
      const back = behind(b.group);
      const windows = [b.windows, new Windows(back, { w: 3.2, d: 3.2, floors: up, floorH: 1.15, slots, y0: 0.18 })];
      const cracks = [b.cracks, new Cracks(back, { w: 3.2, d: 3.2, h: up * 1.15, y0: 0.18, seed: 41 + up })];
      return { group: b.group, windows, cracks };
    }
  }
}

/** A bridge along x, one unit long, scaled to each connection. An asynchronous one is a narrow footbridge without rails. */
export function bridge(kit: Kit, async: boolean): { group: THREE.Group; deck: THREE.Mesh } {
  const g = new THREE.Group();
  const width = async ? 0.9 : 1.7;
  const geo = new THREE.BoxGeometry(1, 0.16, width);
  const deck = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: MAQUETTE.colors.deck, transparent: async, opacity: async ? 0.75 : 1 }));
  deck.position.y = 0.18;
  deck.castShadow = deck.receiveShadow = true;
  deck.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), new THREE.LineBasicMaterial({ color: MAQUETTE.edges.color, transparent: true, opacity: MAQUETTE.edges.opacity })));
  g.add(deck);
  if (!async) for (const z of [width / 2 - 0.04, -width / 2 + 0.04]) kit.box(g, 1, 0.32, 0.08, "rail", 0, 0.26, z, false);
  return { group: g, deck };
}
