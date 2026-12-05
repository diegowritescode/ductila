"use client";
/*
 * Lesson 1 as a maquette (E-12, city version): a square, a bridge and the API as a house, driven by the
 * same run as the diagram. Everything that moves comes from the samples: lit windows are busy slots, the
 * queue at the door is the queue, figures walking back are rejected requests, cracks are overload that lasts
 * and close when it passes. The flow runs left to right, as in the diagram, so that flattening the maquette
 * (`flatten`) leaves the client on the left and the API on the right.
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import type { RunResult } from "@strukt/engine";
import { CITY, lastSecond } from "@/lib/lessons";
import { bridge, disposeAll, Kit, MAQUETTE, plaza, rng, service, type Building } from "./kit";

export interface CityText {
  client: string; square: string; api: string;
  house: (floors: number) => string;
  rate: (perSecond: number) => string;
  state: (usePct: number, queued: number, limit: number) => string;
  rejected: (perSecond: number) => string;
  /** What the picture shows, for a screen reader. */
  description: string;
}

interface Props {
  run: RunResult;
  instances: number;
  slots: number;
  queueLimit: number;
  /** The sample the scene shows, and whether the timeline is moving towards later ones. */
  tick: number;
  playing: boolean;
  /** Seconds of the run per second on screen. */
  speed: number;
  focus?: string[];
  /** Flattens the maquette into a plan seen from above; `onFlat` is called once it lies flat. */
  flatten?: boolean;
  onFlat?: () => void;
  /** Seen from above, the flow runs down instead of right: the diagram on a narrow screen does the same. */
  vertical?: boolean;
  text: CityText;
}

const LANE_Z = -1.0; // the line from the square to the door
const DECK = 0.26; // the top of the bridge
const WALK = 2.4; // units per second of the run
const SQUARE_X = -11;
const DOOR_X = -2.45; // where the first person in the queue stands
const TARGET = new THREE.Vector3(-5.2, 1.5, -1.0);
const RADIUS = 40;
// From the side, as in the exploration; then from straight above, with the flow left to right.
const ISO = { polar: Math.acos(20 / Math.hypot(22, 20, 24)), azimuth: Math.atan2(-22, 24) };
const TOP = { polar: 0.03, azimuth: 0 };
const TOP_VERTICAL = { polar: 0.03, azimuth: Math.PI / 2 };
const FLATTEN_S = 2.4;

interface Walker { on: boolean; t: number; len: number; from: THREE.Vector3; to: THREE.Vector3; color: number }

const ease = (x: number) => x * x * (3 - 2 * x);

export default function CityScene(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  live.current = props;

  useEffect(() => {
    const el = host.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(MAQUETTE.bg);
    el.appendChild(renderer.domElement);
    const labels = new CSS2DRenderer();
    labels.domElement.className = "city-labels";
    labels.domElement.setAttribute("aria-hidden", "true");
    el.appendChild(labels.domElement);

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d0c4, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(-14, 26, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 });
    sun.shadow.bias = -0.0006;
    scene.add(sun);
    const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200);

    const kit = new Kit();
    // Everything that flattens: the board stays.
    const world = new THREE.Group();
    scene.add(world);
    kit.box(scene, 17.6, 0.5, 7.6, "ground", -5.6, -0.5, -0.9);
    const square = plaza(kit);
    square.position.set(SQUARE_X, 0, LANE_Z);
    square.rotation.y = -Math.PI / 2; // its gate faces the bridge
    world.add(square);
    const deck = bridge(kit, 6.3);
    deck.position.set(-5.55, 0, LANE_Z);
    world.add(deck);
    const apiGroup = new THREE.Group();
    apiGroup.rotation.y = -Math.PI / 2; // door towards the square, windows towards the camera
    world.add(apiGroup);
    const walkersMesh = kit.people(world, 400);
    const queueMesh = kit.people(world, Math.ceil(live.current.queueLimit / CITY.queuePerFigure));
    const walkers: Walker[] = Array.from({ length: 400 }, () => ({ on: false, t: 0, len: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), color: 0 }));

    const label = (cls: string, at: THREE.Vector3) => {
      const div = document.createElement("div");
      div.className = `city-label ${cls}`;
      div.innerHTML = "<b></b><small></small><span></span><em></em>";
      const o = new CSS2DObject(div);
      o.position.copy(at);
      scene.add(o);
      return { div, o, b: div.querySelector("b")!, small: div.querySelector("small")!, span: div.querySelector("span")!, em: div.querySelector("em")! };
    };
    const clientLabel = label("client", new THREE.Vector3(SQUARE_X, 2.5, LANE_Z));
    const apiLabel = label("api", new THREE.Vector3(0, 3, 0));

    let api: Building | null = null;
    let builtFor = 0;
    const build = (instances: number) => {
      apiGroup.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); });
      apiGroup.clear();
      api = service(kit, instances, live.current.slots);
      apiGroup.add(api.group);
      builtFor = instances;
      apiLabel.o.position.set(0, api.height + 0.9, 0);
    };

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      labels.setSize(w, h);
      const aspect = w / h;
      const half = Math.max(5.6, 8.8 / aspect);
      Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
      camera.updateProjectionMatrix();
      dirty = true;
    };
    const place = (k: number) => {
      const top = live.current.vertical ? TOP_VERTICAL : TOP;
      const polar = ISO.polar + (top.polar - ISO.polar) * k, azimuth = ISO.azimuth + (top.azimuth - ISO.azimuth) * k;
      camera.position.set(TARGET.x + RADIUS * Math.sin(polar) * Math.sin(azimuth), TARGET.y + RADIUS * Math.cos(polar), TARGET.z + RADIUS * Math.sin(polar) * Math.cos(azimuth));
      camera.lookAt(TARGET);
    };

    const rand = rng(3);
    let spawnIn = 0, spawnBack = 0, stress = 0;
    const spawn = (fromX: number, toX: number, z: number, color: number) => {
      const w = walkers.find((x) => !x.on);
      if (!w) return;
      w.on = true; w.from.set(fromX, DECK, z); w.to.set(toX, DECK, z); w.len = Math.abs(toX - fromX); w.t = 0; w.color = color;
    };
    const m = new THREE.Matrix4(), c = new THREE.Color(), p = new THREE.Vector3();
    const fmt = (n: number) => Math.round(n);

    /** Moves the city `dt` seconds forward, to second `t` of the run. */
    const advance = (t: number, dt: number) => {
      const P = live.current;
      const per = 1_000_000 / P.run.sampleUs;
      // Second `t` ends with sample ceil(t·per) − 1, the one the diagram shows at that tick. Reading one
      // further showed, at the end of a stretch, a tenth of the next one (275/s where the text says 200).
      const st = lastSecond(P.run, Math.min(P.run.samples.length - 1, Math.max(0, Math.ceil(t * per - 1e-6) - 1)));
      if (!st || !api) return;
      const a = st.api!, cl = st.client!;
      const use = a.servers > 0 ? a.busy / a.servers : 0;
      const arriving = a.received * per, rejected = a.rejected * per;
      api.windows.set(use);
      const target = use >= 0.97 ? Math.min(1, a.queued / P.queueLimit) : 0;
      stress += (target - stress) * Math.min(1, dt * (target > stress ? 0.9 : 0.6));
      api.cracks.set(stress);

      // The queue at the door, two abreast.
      const inLine = Math.round(Math.min(P.queueLimit, a.queued) / CITY.queuePerFigure);
      for (let i = 0; i < inLine; i++) {
        m.makeTranslation(DOOR_X - Math.floor(i / 2) * 0.32, DECK, LANE_Z + 0.35 + (i % 2 ? 0.16 : -0.16));
        queueMesh.setMatrixAt(i, m);
        queueMesh.setColorAt(i, c.setHex(MAQUETTE.person));
      }
      queueMesh.count = inLine;
      queueMesh.instanceMatrix.needsUpdate = true;
      if (queueMesh.instanceColor) queueMesh.instanceColor.needsUpdate = true;
      const tail = DOOR_X - Math.ceil(inLine / 2) * 0.32;

      // Arrivals walk from the square to the end of the queue; the rejected walk back on the other side.
      spawnIn += (arriving / CITY.perFigure) * dt;
      spawnBack += (rejected / CITY.perFigure) * dt;
      while (spawnIn >= 1) { spawnIn--; spawn(-8.6, tail, LANE_Z + 0.35 + (rand() - 0.5) * 0.25, MAQUETTE.person); }
      while (spawnBack >= 1) { spawnBack--; spawn(DOOR_X - 0.1, -8.9, LANE_Z - 0.35 + (rand() - 0.5) * 0.25, MAQUETTE.reject); }
      let n = 0;
      for (const w of walkers) {
        if (!w.on) continue;
        w.t += (dt * WALK) / w.len;
        if (w.t >= 1) { w.on = false; continue; }
        p.lerpVectors(w.from, w.to, w.t);
        m.makeTranslation(p.x, p.y + Math.abs(Math.sin(w.t * w.len * 9)) * 0.03, p.z);
        walkersMesh.setMatrixAt(n, m);
        walkersMesh.setColorAt(n, c.setHex(w.color));
        n++;
      }
      walkersMesh.count = n;
      walkersMesh.instanceMatrix.needsUpdate = true;
      if (walkersMesh.instanceColor) walkersMesh.instanceColor.needsUpdate = true;

      clientLabel.span.textContent = P.text.rate(fmt(cl.received * per));
      apiLabel.span.textContent = P.text.state(fmt(use * 100), fmt(a.queued), P.queueLimit);
      apiLabel.em.textContent = rejected >= 1 ? P.text.rejected(fmt(rejected)) : "";
      apiLabel.div.classList.toggle("hot", use >= 0.97 && rejected >= 1);
    };
    /** Shows second `t` with the bridge already busy: the last three seconds are walked at once. */
    const jump = (t: number) => {
      for (const w of walkers) w.on = false;
      spawnIn = spawnBack = stress = 0;
      for (let s = Math.max(0, t - 3); s < t; s += 0.05) advance(s, 0.05);
      advance(t, 0);
    };

    let raf = 0, last = performance.now(), sim = -1, shownRun: RunResult | null = null, flat = 0, flatTold = false, dirty = true;
    const frame = (now: number) => {
      const P = live.current;
      const realDt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      if (builtFor !== P.instances) { build(P.instances); shownRun = null; }
      const per = 1_000_000 / P.run.sampleUs;
      const at = (P.tick + 1) / per;
      const prev = sim;
      // Between two samples the city keeps walking at the timeline's pace, never more than a tenth away from it.
      sim = P.playing && !reduced ? Math.min(at + 0.1, Math.max(at - 0.1, sim + realDt * P.speed)) : at;
      if (shownRun !== P.run || sim < prev - 1e-6 || sim - prev > 0.6) { jump(sim); shownRun = P.run; dirty = true; }
      else if (sim > prev) { advance(sim, sim - prev); dirty = true; }
      // A scene that stands still is a moment that goes on: people keep walking at that second's rates, so a
      // line of walkers is not taken for a queue. With reduced motion it stays still.
      else if (!P.playing && !reduced && realDt > 0) { advance(sim, realDt * P.speed); dirty = true; }

      const goal = P.flatten ? 1 : 0;
      if (flat !== goal) {
        flat = reduced ? goal : goal > flat ? Math.min(1, flat + realDt / FLATTEN_S) : Math.max(0, flat - realDt / FLATTEN_S);
        dirty = true;
      }
      if (P.flatten && flat === 1 && !flatTold) { flatTold = true; P.onFlat?.(); }
      if (!P.flatten) flatTold = false;
      const k = ease(flat);
      place(k);
      world.scale.y = 1 - 0.95 * k;
      walkersMesh.visible = queueMesh.visible = k < 0.35;
      clientLabel.o.position.y = 2.5 * (1 - 0.9 * k);
      if (api) apiLabel.o.position.y = (api.height + 0.9) * (1 - 0.9 * k);

      clientLabel.b.textContent = P.text.client; clientLabel.small.textContent = P.text.square;
      apiLabel.b.textContent = P.text.api; apiLabel.small.textContent = P.text.house(P.instances);
      const focus = P.focus ?? [];
      clientLabel.div.classList.toggle("dim", focus.length > 0 && !focus.includes("client"));
      apiLabel.div.classList.toggle("dim", focus.length > 0 && !focus.includes("api"));

      if (dirty) { renderer.render(scene, camera); labels.render(scene, camera); dirty = false; }
      raf = requestAnimationFrame(frame);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      disposeAll(scene);
      renderer.dispose();
      // Hand the WebGL context back now, not when the canvas is collected: browsers keep only a few alive.
      renderer.forceContextLoss();
      el.innerHTML = "";
    };
  }, []);

  return <div ref={host} className="city" role="img" aria-label={props.text.description} />;
}
