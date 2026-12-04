// The maquette, built in code from boxes: the plate, the clients, the roads, the API and its second
// instance, the queue and the requests. Light, with no files to load and no licences to check.
import { forwardRef, useMemo, type MutableRefObject } from "react";
import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshStandardMaterial, Object3D } from "three";
import { chamferBox, mat } from "./geo";
import { C } from "./palette";
import { API2_Z, API_X, PARTICLES, particle, slots as slotCount, type Particle } from "./timeline";

const PLATE = { w: 7.6, d: 4.6 };

export function Plate() {
  const grid = useMemo(() => {
    const pts: number[] = [];
    const step = 0.4;
    for (let x = -PLATE.w / 2 + 0.3; x <= PLATE.w / 2 - 0.3 + 1e-6; x += step) pts.push(x, 0.002, -PLATE.d / 2 + 0.3, x, 0.002, PLATE.d / 2 - 0.3);
    for (let z = -PLATE.d / 2 + 0.3; z <= PLATE.d / 2 - 0.3 + 1e-6; z += step) pts.push(-PLATE.w / 2 + 0.3, 0.002, z, PLATE.w / 2 - 0.3, 0.002, z);
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={chamferBox(PLATE.w + 0.2, 0.18, PLATE.d + 0.2, 0.14)} material={mat(C.plateEdge)} position={[0, -0.22, 0]} receiveShadow />
      <mesh geometry={chamferBox(PLATE.w, 0.2, PLATE.d, 0.12)} material={mat(C.plate)} position={[0, -0.1, 0]} receiveShadow />
      <lineSegments geometry={grid}>
        <lineBasicMaterial color={C.grid} transparent opacity={0.7} />
      </lineSegments>
    </group>
  );
}

/** The clients: a small city of blocks. */
const BLOCKS: [number, number, number, number, number, string][] = [
  [-0.38, -0.5, 0.5, 1.15, 0.5, C.steel],
  [0.26, -0.55, 0.42, 0.78, 0.42, C.steelLight],
  [-0.45, 0.28, 0.42, 0.6, 0.46, C.steelLight],
  [0.3, 0.32, 0.5, 0.95, 0.48, C.steel],
  [-0.02, -0.06, 0.32, 0.42, 0.32, C.steelDark],
  [0.62, -0.05, 0.26, 0.5, 0.3, C.steelLight],
];
export function Clients() {
  return (
    <group position={[-2.75, 0, 0]}>
      {BLOCKS.map(([x, z, w, h, d, c], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh geometry={chamferBox(w, h, d, 0.04)} material={mat(c)} position={[0, h / 2, 0]} castShadow receiveShadow />
          <mesh geometry={chamferBox(w * 0.7, 0.05, d * 0.7, 0.02)} material={mat(C.steelDark)} position={[0, h + 0.025, 0]} />
        </group>
      ))}
    </group>
  );
}

/** The roads the requests travel: in, to the API, and out. The branch to the second instance grows with it. */
export function Roads({ branch }: { branch: MutableRefObject<Group | null> }) {
  const road = (x0: number, x1: number, z: number) => (
    <mesh geometry={chamferBox(x1 - x0, 0.03, 0.56, 0.02)} material={mat(C.strip)} position={[(x0 + x1) / 2, 0.015, z]} receiveShadow />
  );
  const dx = API_X - 0.5 - -0.45;
  const len = Math.hypot(dx, API2_Z);
  return (
    <group>
      {road(-2.15, API_X - 0.45, 0)}
      {road(API_X + 0.45, 3.55, 0)}
      <group ref={branch} scale={[1, 1, 0.001]}>
        <mesh geometry={chamferBox(len, 0.028, 0.5, 0.02)} material={mat(C.strip)} position={[-0.45 + dx / 2, 0.014, API2_Z / 2]} rotation={[0, Math.atan2(-API2_Z, dx), 0]} receiveShadow />
        {road(API_X + 0.45, 3.55, API2_Z)}
      </group>
    </group>
  );
}

/** One instance of the API: a petrol block with a slot on its face per request it can work on at once (ten in level 1). */
export const Api = forwardRef<Group, { slots: MutableRefObject<(Mesh | null)[]>; z: number; name: string }>(function Api({ slots, z }, ref) {
  return (
    <group ref={ref} position={[API_X, 0, z]}>
      <mesh geometry={chamferBox(0.9, 1.0, 0.9, 0.07)} material={mat(C.petrol, { rough: 0.7 })} position={[0, 0.5, 0]} castShadow receiveShadow />
      <mesh geometry={chamferBox(0.78, 0.05, 0.78, 0.04)} material={mat(C.petrolTop)} position={[0, 1.02, 0]} />
      {Array.from({ length: slotCount() }, (_, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        return (
          <mesh
            key={i}
            ref={(m) => { slots.current[i] = m; }}
            geometry={SLOT}
            material={slotMats.off}
            position={[-0.16 + col * 0.32, 0.84 - row * 0.17, 0.452]}
          />
        );
      })}
    </group>
  );
});
const SLOT = new BoxGeometry(0.24, 0.09, 0.012);
export const slotMats = {
  off: new MeshStandardMaterial({ color: new Color(C.slotOff), roughness: 0.8, flatShading: true }),
  calm: new MeshStandardMaterial({ color: new Color("#7FD1C0"), emissive: new Color("#3FA48F"), emissiveIntensity: 0.6, roughness: 0.5 }),
  hot: new MeshStandardMaterial({ color: new Color(C.copperLight), emissive: new Color(C.copper), emissiveIntensity: 0.9, roughness: 0.5 }),
};

/** The queue in front of the API: twenty copper cubes, each a twentieth of its limit. */
export const QUEUE_CELLS = 20;
export const Queue = forwardRef<InstancedMesh>(function Queue(_, ref) {
  const geo = useMemo(() => new BoxGeometry(0.085, 0.085, 0.085), []);
  return <instancedMesh ref={ref} args={[geo, mat(C.copper, { rough: 0.6 }), QUEUE_CELLS]} castShadow frustumCulled={false} />;
});
const dummy = new Object3D();
export function layQueue(mesh: InstancedMesh, fill: number) {
  const n = Math.round(fill * QUEUE_CELLS);
  for (let i = 0; i < QUEUE_CELLS; i++) {
    const col = Math.floor(i / 2);
    const row = i % 2;
    // The queue fills from the door of the API backwards.
    dummy.position.set(API_X - 0.62 - col * 0.105, 0.075, (row - 0.5) * 0.12);
    dummy.scale.setScalar(i < n ? 1 : 0.0001);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

/** The requests: small cubes, petrol on their way in, green once served, red when turned away. */
export const Requests = forwardRef<InstancedMesh>(function Requests(_, ref) {
  const geo = useMemo(() => new BoxGeometry(0.07, 0.07, 0.07), []);
  return <instancedMesh ref={ref} args={[geo, new MeshStandardMaterial({ roughness: 0.55, flatShading: true }), PARTICLES]} frustumCulled={false} />;
});
const tones = { go: new Color(C.request), ok: new Color(C.ok), bad: new Color(C.bad) };
const p: Particle = { visible: false, x: 0, y: 0, z: 0, s: 1, tone: "go" };
export function layRequests(mesh: InstancedMesh, t: number) {
  for (let i = 0; i < PARTICLES; i++) {
    particle(i, t, p);
    dummy.position.set(p.x, p.y, p.z);
    dummy.scale.setScalar(p.visible ? Math.max(0.0001, p.s) : 0.0001);
    dummy.rotation.set(0, (i % 7) * 0.4, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, tones[p.tone]);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}
