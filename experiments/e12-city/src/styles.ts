/*
 * The three visual languages under comparison. Every style draws the same objects with the same encoding;
 * only form, material and light change. Kinds are the model's node kinds.
 */
import * as THREE from "three";

export type StyleId = "maqueta" | "plano" | "ciudad";
export type Part = "wall" | "wallDb" | "wallQueue" | "wallCache" | "wallWorker" | "wallExternal" | "roof" | "trim" | "plinth" | "deck" | "rail" | "ground" | "road" | "water" | "glass" | "fill" | "mast";

export interface Style {
  id: StyleId;
  name: string;
  tagline: string;
  bg: string;
  dark: boolean;
  shadows: boolean;
  edges: { color: number; opacity: number } | null;
  grid: number | null;
  colors: Record<Part, number>;
  winOff: number; winOn: number; winHot: number;
  crack: number;
  people: number[];
  reject: number;
  retry: number;
  barrier: number;
  /** Builds a material for a part. */
  mat: (part: Part) => THREE.Material;
  light: (scene: THREE.Scene) => void;
}

function solid(color: number, flat = true, opts: Partial<THREE.MeshLambertMaterialParameters> = {}) {
  return new THREE.MeshLambertMaterial({ color, flatShading: flat, ...opts });
}

const maqueta: Style = {
  id: "maqueta",
  name: "A · Maqueta",
  tagline: "Maqueta de arquitecto: cartón blanco sobre una base clara. El color solo aparece donde pasa algo: gente en cobre, ventanas ocupadas en petróleo, sobrecarga en rojo.",
  bg: "#E9E5DD",
  dark: false,
  shadows: true,
  edges: { color: 0x9a9286, opacity: 0.55 },
  grid: null,
  colors: {
    wall: 0xfbfaf7, wallDb: 0xf3f0ea, wallQueue: 0xf6f4ef, wallCache: 0xfbfaf7, wallWorker: 0xf3f0ea, wallExternal: 0xe6e1d8,
    roof: 0xe4ded3, trim: 0xd9d3c8, plinth: 0xe3ddd2, deck: 0xefe9df, rail: 0xc9c1b4, ground: 0xf3efe8, road: 0xe2dbcf,
    water: 0xc9d6d6, glass: 0xffffff, fill: 0x0f3b46, mast: 0xb8632b,
  },
  winOff: 0xe4dfd6, winOn: 0x0f3b46, winHot: 0xc0392b,
  crack: 0x3b2a20,
  people: [0xb8632b],
  reject: 0xc0392b,
  retry: 0xe0a33a,
  barrier: 0xc0392b,
  mat(part) {
    if (part === "glass") return new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 });
    return solid(this.colors[part], true);
  },
  light(scene) {
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d0c4, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(-14, 26, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera as THREE.OrthographicCamera;
    c.left = -24; c.right = 24; c.top = 24; c.bottom = -24; c.near = 1; c.far = 80;
    sun.shadow.bias = -0.0006;
    sun.shadow.radius = 4;
    scene.add(sun);
  },
};

const plano: Style = {
  id: "plano",
  name: "B · Plano",
  tagline: "Plano técnico de noche: volúmenes de vidrio oscuro, aristas de luz, retícula de ingeniería.",
  bg: "#0B1D23",
  dark: true,
  shadows: false,
  edges: { color: 0x7fd1c0, opacity: 0.9 },
  grid: 0x1d3b43,
  colors: {
    wall: 0x123039, wallDb: 0x10303a, wallQueue: 0x0f2c34, wallCache: 0x123039, wallWorker: 0x10303a, wallExternal: 0x1a2b30,
    roof: 0x16414b, trim: 0x1b4550, plinth: 0x0f2a31, deck: 0x163a43, rail: 0x2a5560, ground: 0x0d2329, road: 0x12303a,
    water: 0x0c3340, glass: 0x7fd1c0, fill: 0x7fd1c0, mast: 0xe39a63,
  },
  winOff: 0x17404a, winOn: 0x7fd1c0, winHot: 0xf07167,
  crack: 0xf07167,
  people: [0x9fe3d5],
  reject: 0xf07167,
  retry: 0xe39a63,
  barrier: 0xf07167,
  mat(part) {
    if (part === "glass") return new THREE.MeshBasicMaterial({ color: 0x7fd1c0, transparent: true, opacity: 0.12 });
    if (part === "fill") return new THREE.MeshBasicMaterial({ color: 0x7fd1c0, transparent: true, opacity: 0.55 });
    return new THREE.MeshBasicMaterial({ color: this.colors[part], transparent: true, opacity: 0.92 });
  },
  light(scene) {
    scene.add(new THREE.AmbientLight(0xffffff, 1));
  },
};

const ciudad: Style = {
  id: "ciudad",
  name: "C · Ciudad",
  tagline: "Ciudad de bajo polígono a pleno día: cada tipo de pieza con su color y su forma reconocible.",
  bg: "#D9E6E6",
  dark: false,
  shadows: true,
  edges: null,
  grid: null,
  colors: {
    wall: 0xe8c9a7, wallDb: 0xb7c6d2, wallQueue: 0x8cc1b8, wallCache: 0xe9c45b, wallWorker: 0xaebd8c, wallExternal: 0xc9b2c9,
    roof: 0xb8632b, trim: 0xf4efe6, plinth: 0xcfc6b6, deck: 0xb9b0a2, rail: 0x8f8678, ground: 0xe3dccd, road: 0xa9a49b,
    water: 0x7fb6c7, glass: 0xdff3f0, fill: 0x2f8f83, mast: 0xe2a72e,
  },
  winOff: 0x52626a, winOn: 0xffe3a1, winHot: 0xff6b4a,
  crack: 0x4a3226,
  people: [0x0f3b46, 0xb8632b, 0x2f8f83, 0x5b6b9a],
  reject: 0xd63c2f,
  retry: 0xe2a72e,
  barrier: 0xd63c2f,
  mat(part) {
    if (part === "glass") return new THREE.MeshLambertMaterial({ color: this.colors.glass, transparent: true, opacity: 0.45 });
    return solid(this.colors[part], true);
  },
  light(scene) {
    scene.add(new THREE.HemisphereLight(0xfff8ec, 0xb9c7c0, 1.5));
    const sun = new THREE.DirectionalLight(0xfff1dc, 1.9);
    sun.position.set(-12, 24, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera as THREE.OrthographicCamera;
    c.left = -24; c.right = 24; c.top = 24; c.bottom = -24; c.near = 1; c.far = 80;
    sun.shadow.bias = -0.0006;
    scene.add(sun);
  },
};

export const STYLES: Record<StyleId, Style> = { maqueta, plano, ciudad };
