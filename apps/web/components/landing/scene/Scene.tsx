import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Group, InstancedMesh, Mesh, NeutralToneMapping, PerspectiveCamera, Vector3 } from "three";
import { ease, story } from "../story";
import type { LandingText } from "../text";
import type { LandingFigures } from "../types";
import { Api, Clients, layQueue, layRequests, Plate, Queue, Requests, Roads, slotMats } from "./models";
import { C } from "./palette";
import { api2, API2_Z, API_X, busy, cameraAt, queueCount, queueFill, rate, rejectedPerSec, servedPerSec, setRuns, slots, verdictAfter, verdictBefore } from "./timeline";

type Props = { text: LandingText; figures: LandingFigures; fmt: (n: number, digits?: number) => string };

type Label = { id: string; el: HTMLElement; at: Vector3; show: (t: number) => number; text?: (t: number) => string };

// On a narrow screen the maquette is small and its labels would sit on top of each other, so fewer show:
// the slot lights already say how busy each API is.
const NARROW: Record<string, (t: number) => number> = {
  api: (t) => (1 - verdictBefore(t)) * (1 - ease(t, 3.2, 3.35)),
  api2: () => 0,
  served: (t) => ease(t, 3.5, 3.65),
};

function World({ small, text, figures, fmt }: Props & { small: boolean }) {
  const requests = useRef<InstancedMesh>(null);
  const queue = useRef<InstancedMesh>(null);
  const second = useRef<Group>(null);
  const branch = useRef<Group>(null);
  const slots1 = useRef<(Mesh | null)[]>([]);
  const slots2 = useRef<(Mesh | null)[]>([]);
  const pos = useMemo(() => new Vector3(), []);
  const target = useMemo(() => new Vector3(), []);
  const tmp = useMemo(() => new Vector3(), []);
  const labels = useRef<Label[]>([]);
  const { camera, size, invalidate } = useThree();

  useEffect(() => {
    story.invalidate = invalidate;
    const L = text.labels;
    const list: Label[] = [];
    const add = (id: string, at: Vector3, show: (t: number) => number, text?: (t: number) => string) => {
      const el = document.querySelector<HTMLElement>(`[data-label="${id}"]`);
      if (el) list.push({ id, el, at, show, text });
    };
    add("clients", new Vector3(-2.75, 1.45, 0), (t) => ease(t, 0.7, 0.9) * (1 - ease(t, 1.5, 1.65)), (t) => `${fmt(rate(t))}${L.perSec}`);
    add("api", new Vector3(API_X, 1.3, 0), (t) => ease(t, 1.2, 1.4) * (1 - ease(t, 4.4, 4.55)), (t) => L.busy(busy(t)[0]));
    add("queue", new Vector3(API_X - 1.1, 0.35, 0.45), (t) => ease(t, 1.5, 1.7) * (1 - ease(t, 3.6, 3.8)), (t) => `${fmt(queueCount(t))} ${L.of} ${fmt(figures.level1.queueLimit)}`);
    add("rejected", new Vector3(-1.05, 0.95, 0.55), (t) => ease(t, 2.25, 2.4) * (1 - ease(t, 3.15, 3.3)), (t) => `${fmt(rejectedPerSec(t))}${L.perSec}`);
    add("served", new Vector3(2.75, 0.4, 0.35), (t) => ease(t, 1.6, 1.8) * (1 - ease(t, 2.2, 2.35)) + ease(t, 3.6, 3.8) * (1 - ease(t, 4.45, 4.6)), (t) => `${fmt(servedPerSec(t))}${L.perSec}`);
    add("api2", new Vector3(API_X, 1.3, API2_Z), (t) => ease(t, 3.3, 3.45) * (1 - ease(t, 4.4, 4.55)), (t) => L.busy(busy(t)[1]));
    add("verdict-before", new Vector3(API_X + 0.1, 1.85, -0.2), verdictBefore);
    add("verdict-after", new Vector3(API_X + 0.1, 1.9, -0.7), verdictAfter);
    labels.current = list;
    invalidate();
    return () => {
      story.invalidate = () => {};
    };
  }, [invalidate, text, figures, fmt]);

  useFrame(() => {
    const t = story.t;
    const cam = camera as PerspectiveCamera;
    const W = size.width;
    const H = size.height;
    const aspect = W / H;
    const portrait = aspect < 0.95;

    if (requests.current) layRequests(requests.current, t);
    if (queue.current) layQueue(queue.current, queueFill(t));
    const up = api2(t);
    if (second.current) {
      second.current.scale.set(1, Math.max(0.001, up), 1);
      second.current.visible = up > 0.002;
    }
    if (branch.current) branch.current.scale.set(1, 1, Math.max(0.001, ease(t, 3.15, 3.45)));
    const [b1, b2] = busy(t);
    const hot = t < 3.4;
    slots1.current.forEach((m, i) => { if (m) m.material = i < b1 ? (hot && b1 >= slots() ? slotMats.hot : slotMats.calm) : slotMats.off; });
    slots2.current.forEach((m, i) => { if (m) m.material = i < b2 ? slotMats.calm : slotMats.off; });

    // Camera: phones step back for the wide shots, and the frame slides so the maquette clears the text
    // (to the right of it on wide screens, under the caption on phones).
    const k = portrait ? 1 + Math.min(1.1, (0.95 - aspect) * 2.1) : 1;
    cameraAt(t, pos, target, k);
    cam.position.copy(pos);
    cam.lookAt(target);
    const fov = portrait ? 40 : 30;
    if (cam.fov !== fov) cam.fov = fov;
    if (portrait) cam.setViewOffset(W, H, 0, -H * (0.16 - 0.3 * ease(t, 0.75, 1.1)), W, H);
    else cam.setViewOffset(W, H, -W * 0.17, 0, W, H);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    for (const lb of labels.current) {
      const o = lb.show(t) * ((portrait || H < 520) && NARROW[lb.id] ? NARROW[lb.id]!(t) : 1);
      if (o <= 0.001) {
        if (lb.el.style.opacity !== "0") lb.el.style.opacity = "0";
        continue;
      }
      if (lb.text) {
        const v = lb.text(t);
        const slot = lb.el.querySelector<HTMLElement>("[data-v]");
        if (slot && slot.textContent !== v) slot.textContent = v;
      }
      tmp.copy(lb.at).project(cam);
      const x = Math.min(W - 120, Math.max(120, (tmp.x * 0.5 + 0.5) * W));
      const y = Math.min(H - 30, Math.max(150, (-tmp.y * 0.5 + 0.5) * H));
      lb.el.style.opacity = String(o);
      lb.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${(0.92 + 0.08 * o).toFixed(3)})`;
    }
  });

  return (
    <>
      <color attach="background" args={[C.bg]} />
      <hemisphereLight args={["#F4FAF8", "#B8C7C3", 1.35]} />
      <directionalLight
        position={[-3.5, 7, 4.5]}
        intensity={2.1}
        color="#FFF6EA"
        castShadow
        shadow-mapSize={small ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={1}
        shadow-camera-far={20}
      />
      <directionalLight position={[5, 3, -3]} intensity={0.45} color="#DCEBF0" />
      <Plate />
      <Clients />
      <Roads branch={branch} />
      <Queue ref={queue} />
      <Api slots={slots1} z={0} name="api" />
      <Api ref={second} slots={slots2} z={API2_Z} name="api2" />
      <Requests ref={requests} />
    </>
  );
}

export default function Scene(props: Props) {
  const small = typeof window !== "undefined" && window.innerWidth < 800;
  setRuns(props.figures.level1);
  return (
    <Canvas
      className="scene"
      shadows="percentage"
      frameloop="demand"
      dpr={small ? [1, 1.4] : [1, 1.75]}
      camera={{ fov: 30, near: 0.1, far: 60, position: [-5.6, 5.4, 7.6] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
        gl.toneMappingExposure = 1.0;
      }}
      aria-hidden="true"
    >
      <World small={small} {...props} />
    </Canvas>
  );
}
