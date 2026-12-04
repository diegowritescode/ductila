/*
 * The animated scene: a client square, a bridge, the API and its database, driven tick by tick by a real
 * engine run. One View per canvas, so the three styles can play side by side on the same clock.
 */
import * as THREE from "three";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Kit, bridge, database, plaza, rng, service, type Built } from "./kit";
import { STYLES, type Style, type StyleId } from "./styles";
import data from "./series.json";

export type Design = "before" | "after";
type Run = typeof data.before;

/** One figure stands for this many requests per second. */
export const PER_FIGURE = 40;
const WALK = 2.4; // units per second
const DECK = 0.26;

interface Walker { on: boolean; t: number; len: number; from: THREE.Vector3; to: THREE.Vector3; color: number; lane: number }

const fmt = (n: number, d = 0) => n.toLocaleString("es-CO", { maximumFractionDigits: d, minimumFractionDigits: d });

export class View {
  readonly style: Style;
  private renderer: THREE.WebGLRenderer;
  private labels: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.OrthographicCamera;
  private controls: OrbitControls;
  private kit: Kit;
  private api!: Built;
  private apiGroup = new THREE.Group();
  private db: Built;
  private walkersMesh: THREE.InstancedMesh;
  private queueMesh: THREE.InstancedMesh;
  private walkers: Walker[] = [];
  private spawnIn = 0; private spawnBack = 0; private spawnDb = 0;
  private stress = 0;
  private design: Design = "before";
  private run: Run = data.before;
  private labelEls: Record<string, HTMLElement> = {};
  private labelObjs: Record<string, CSS2DObject> = {};
  private rand = rng(3);
  private readonly lane = { x: -1.0, inZ0: 8.1, inZ1: 2.25 };

  constructor(private host: HTMLElement, id: StyleId) {
    this.style = STYLES[id];
    this.kit = new Kit(this.style);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.shadowMap.enabled = this.style.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(this.style.bg);
    host.appendChild(this.renderer.domElement);
    this.labels = new CSS2DRenderer();
    this.labels.domElement.className = `labels st-${id}`;
    host.appendChild(this.labels.domElement);

    this.camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200);
    this.camera.position.set(22, 20, 24);
    this.controls = new OrbitControls(this.camera, this.labels.domElement);
    this.controls.target.set(-0.4, 0.6, 1.4);
    this.controls.enablePan = false;
    this.controls.minPolarAngle = this.controls.maxPolarAngle = 0.98;
    this.controls.minZoom = 0.6; this.controls.maxZoom = 2.2;
    this.controls.enableDamping = true;
    this.controls.update();

    this.style.light(this.scene);
    this.ground();
    const k = this.kit;
    // One line from the square to the archive, so the story reads from bottom left to top right.
    const p = plaza(k); p.group.position.set(this.lane.x, 0, 10.5); this.scene.add(p.group);
    const b1 = bridge(k, 6.0, true); b1.group.position.set(this.lane.x, 0, 5.2); this.scene.add(b1.group);
    const b2 = bridge(k, 4.2, true, 1.3); b2.group.position.set(0.4, 0, -3.95); this.scene.add(b2.group);
    this.db = database(k); this.db.group.position.set(0.4, 0, -8.05); this.scene.add(this.db.group);
    this.scene.add(this.apiGroup);
    this.walkersMesh = k.people(this.scene, 900);
    this.queueMesh = k.people(this.scene, 40);
    for (let i = 0; i < 900; i++) this.walkers.push({ on: false, t: 0, len: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), color: 0, lane: 0 });

    this.label("client", "Cliente", "Plaza", new THREE.Vector3(this.lane.x, 2.6, 10.5));
    this.label("api", "API", "", new THREE.Vector3(0, 5.2, 0));
    this.label("db", "Base de datos", "Archivo", new THREE.Vector3(0.4, 3.8, -8.05));
    this.setDesign("before");
    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
  }

  private ground() {
    const k = this.kit;
    if (this.style.id === "maqueta") {
      // The model's base board.
      k.box(this.scene, 8.4, 0.5, 24.5, "ground", -0.3, -0.5, 1.4);
    } else if (this.style.id === "plano") {
      const grid = new THREE.GridHelper(60, 60, this.style.grid!, this.style.grid!);
      (grid.material as THREE.Material).transparent = true;
      (grid.material as THREE.Material).opacity = 0.7;
      grid.position.y = -0.01;
      this.scene.add(grid);
    } else {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), k.m("ground"));
      g.rotation.x = -Math.PI / 2; g.position.y = -0.01; g.receiveShadow = true;
      this.scene.add(g);
    }
  }

  private label(key: string, title: string, analogy: string, at: THREE.Vector3) {
    const el = document.createElement("div");
    el.className = "lbl";
    el.innerHTML = `<b>${title}</b><small>${analogy}</small><span></span>`;
    const o = new CSS2DObject(el);
    o.position.copy(at);
    this.scene.add(o);
    this.labelEls[key] = el;
    this.labelObjs[key] = o;
  }

  setDesign(d: Design) {
    this.design = d;
    this.run = data[d];
    this.apiGroup.clear();
    this.api = service(this.kit, this.run.instances, data.limits.apiConcurrency);
    this.apiGroup.add(this.api.group);
    const n = this.run.instances;
    this.labelEls.api!.querySelector("small")!.textContent = n === 1 ? "Servicio · casa de 1 piso = 1 instancia" : `Servicio · edificio de ${n} pisos = ${n} instancias`;
    this.labelObjs.api!.position.set(0, this.api.height + 0.9, 0);
    this.reset();
  }

  /** Clears everything in motion, after a jump in time or a change of design. */
  reset() {
    for (const w of this.walkers) w.on = false;
    this.stress = 0;
    this.spawnIn = this.spawnBack = this.spawnDb = 0;
  }

  private spawn(from: THREE.Vector3, to: THREE.Vector3, color: number, startT = 0) {
    const w = this.walkers.find((x) => !x.on);
    if (!w) return;
    w.on = true; w.from.copy(from); w.to.copy(to); w.len = from.distanceTo(to); w.t = startT; w.color = color;
  }

  /** Advances the scene to time `sec` of the run, `dt` seconds after the previous frame. */
  step(sec: number, dt: number) {
    sec = Math.max(0, sec || 0);
    const tick = Math.min(this.run.ticks.length - 1, Math.max(0, Math.floor(sec * 10)));
    const row = this.run.ticks[tick]!;
    const [uApi, qApi, rApi, xApi] = row[1]!;
    const [uDb, , rDb] = row[2]!;
    const qLimit = data.limits.apiQueue;
    const s = this.style;

    this.api.windows!.set(uApi!);
    this.db.windows!.set(uDb!);
    const target = uApi! >= 0.97 ? Math.min(1, qApi! / qLimit) : 0;
    this.stress += (target - this.stress) * Math.min(1, dt * (target > this.stress ? 0.9 : 0.6));
    this.api.cracks!.set(this.stress);

    // The line at the door: one figure for every two requests waiting.
    const inLine = Math.round(Math.min(qLimit, qApi!) / 2);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < inLine; i++) {
      const row2 = Math.floor(i / 2), side = i % 2 ? 0.16 : -0.16;
      m.makeTranslation(this.lane.x + 0.35 + side, DECK, this.lane.inZ1 + 0.1 + row2 * 0.32);
      this.queueMesh.setMatrixAt(i, m);
      this.queueMesh.setColorAt(i, c.setHex(s.people[i % s.people.length]!));
    }
    this.queueMesh.count = inLine;
    this.queueMesh.instanceMatrix.needsUpdate = true;
    if (this.queueMesh.instanceColor) this.queueMesh.instanceColor.needsUpdate = true;
    const tail = this.lane.inZ1 + 0.1 + Math.ceil(inLine / 2) * 0.32;

    // Arrivals walk from the square to the end of the line; the turned-away walk back.
    if (dt > 0) {
      this.spawnIn += ((rApi! * 10) / PER_FIGURE) * dt;
      this.spawnBack += ((xApi! * 10) / PER_FIGURE) * dt;
      this.spawnDb += ((rDb! * 10) / PER_FIGURE) * dt;
      while (this.spawnIn >= 1) { this.spawnIn--; const j = (this.rand() - 0.5) * 0.25; this.spawn(new THREE.Vector3(this.lane.x + 0.35 + j, DECK, this.lane.inZ0), new THREE.Vector3(this.lane.x + 0.35 + j, DECK, tail), s.people[Math.floor(this.rand() * s.people.length)]!); }
      while (this.spawnBack >= 1) { this.spawnBack--; const j = (this.rand() - 0.5) * 0.25; this.spawn(new THREE.Vector3(this.lane.x - 0.35 + j, DECK, this.lane.inZ1 + 0.2), new THREE.Vector3(this.lane.x - 0.35 + j, DECK, this.lane.inZ0 + 0.6), s.reject); }
      while (this.spawnDb >= 1) { this.spawnDb--; const j = (this.rand() - 0.5) * 0.3; this.spawn(new THREE.Vector3(0.4 + j, DECK, -1.95), new THREE.Vector3(0.4 + j, DECK, -6.0), s.people[0]!); }
    }
    let n = 0;
    const p = new THREE.Vector3();
    for (const w of this.walkers) {
      if (!w.on) continue;
      w.t += (dt * WALK) / w.len;
      if (w.t >= 1) { w.on = false; continue; }
      p.lerpVectors(w.from, w.to, w.t);
      m.makeTranslation(p.x, p.y + Math.abs(Math.sin(w.t * w.len * 9)) * 0.03, p.z);
      this.walkersMesh.setMatrixAt(n, m);
      this.walkersMesh.setColorAt(n, c.setHex(w.color));
      n++;
    }
    this.walkersMesh.count = n;
    this.walkersMesh.instanceMatrix.needsUpdate = true;
    if (this.walkersMesh.instanceColor) this.walkersMesh.instanceColor.needsUpdate = true;

    const rej = xApi! * 10;
    const phase = [...data.phases].reverse().find((ph) => ph.fromUs / 1e6 <= sec) ?? data.phases[0]!;
    this.labelEls.client!.querySelector("span")!.textContent = `${fmt(phase.rps)} solicitudes/s`;
    this.labelEls.api!.querySelector("span")!.innerHTML = `uso ${fmt(uApi! * 100)} % · fila ${fmt(qApi!)}/${qLimit}${rej > 0 ? ` · <em>devueltas ${fmt(rej)}/s</em>` : ""}`;
    this.labelEls.api!.classList.toggle("hot", uApi! >= 0.97 && rej > 0);
    this.labelEls.db!.querySelector("span")!.textContent = `uso ${fmt(uDb! * 100)} % · recibe ${fmt(rDb! * 10)}/s`;
  }

  render() {
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.labels.render(this.scene, this.camera);
  }

  private resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.labels.setSize(w, h);
    const aspect = w / h;
    // Fits the diagonal scene: it is wider than tall, so narrow canvases need a larger frame.
    const size = Math.max(6.9, 12.2 / aspect);
    this.camera.left = -size * aspect; this.camera.right = size * aspect; this.camera.top = size; this.camera.bottom = -size;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.renderer.dispose();
    this.host.innerHTML = "";
  }
}
