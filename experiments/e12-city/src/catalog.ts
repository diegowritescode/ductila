/*
 * The catalogue: every piece of the model drawn alone, in the chosen style, with its technical name, the
 * real-world object it borrows and what each visible part encodes. Rendered once per style into images.
 */
import * as THREE from "three";
import { Kit, branches, bridge, cacheKiosk, crane, database, external, loadingDock, plaza, roundabout, service, tollGate, workshop, type Built } from "./kit";
import { STYLES, type StyleId } from "./styles";

export interface Tile { name: string; analogy: string; reads: string; build: (k: Kit) => Built; frame?: number }

function figures(k: Kit, g: THREE.Group, spots: [number, number, number][], color: (i: number) => number) {
  const im = k.people(g, spots.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  spots.forEach(([x, z, y], i) => { m.makeTranslation(x, y, z); im.setMatrixAt(i, m); im.setColorAt(i, c.setHex(color(i))); });
  im.count = spots.length;
}

function bridgeWith(k: Kit, extra: (g: THREE.Group) => void): Built {
  const b = bridge(k, 5.2, true);
  extra(b.group);
  return b;
}

export const TILES: Tile[] = [
  { name: "Cliente", analogy: "Plaza de donde sale la gente", reads: "Cada figura en camino son 40 solicitudes por segundo.", build: (k) => { const b = plaza(k); figures(k, b.group, [[-0.5, 0.3, 0.17], [0.4, -0.2, 0.17], [0.1, 0.8, 0.17], [-0.9, -0.6, 0.17], [0.9, 0.5, 0.17]], (i) => k.s.people[i % k.s.people.length]!); return b; } },
  { name: "Servicio, 1 instancia", analogy: "Casa", reads: "Un solo piso: una sola instancia. Cada ventana es una solicitud a la vez; encendida, ocupada.", build: (k) => { const b = service(k, 1, 4); b.windows!.set(0.5); return b; } },
  { name: "Servicio, 3 instancias", analogy: "Edificio de oficinas", reads: "Un piso por instancia. Ventanas rojas: todas ocupadas. Grietas: sobrecarga sostenida, que se cierran cuando pasa.", build: (k) => { const b = service(k, 3, 4); b.windows!.set(1); b.cracks!.set(0.5); return b; } },
  { name: "Base de datos", analogy: "Archivo sobre cimientos hondos", reads: "La base escalonada son los datos guardados. Ventanas encendidas: conexiones ocupadas.", build: (k) => { const b = database(k); b.windows!.set(0.6); return b; } },
  { name: "Cache", analogy: "Puesto junto a la puerta", reads: "Mostrador lleno: cache caliente, responde sin ir al archivo. Vacío: cache fría tras un reinicio.", build: (k) => cacheKiosk(k, 0.7) },
  { name: "Cola", analogy: "Muelle de carga", reads: "Cada caja es un mensaje esperando; los estantes, su capacidad. Se vacía al ritmo del taller, no por estar lleno.", build: (k) => loadingDock(k, 0.55) },
  { name: "Worker", analogy: "Taller", reads: "Puestos encendidos: trabajos en curso. Recoge cajas del muelle a su ritmo.", build: (k) => workshop(k, 0.6) },
  { name: "Balanceador", analogy: "Rotonda", reads: "Reparte cada llegada por una de sus salidas.", build: (k) => roundabout(k) },
  { name: "Gateway", analogy: "Peaje", reads: "Brazo abajo: rechaza en la entrada (límite de tasa) antes de que la carga entre a la ciudad.", build: (k) => tollGate(k) },
  { name: "CDN", analogy: "Sucursales en cada barrio", reads: "Responden cerca de la gente, sin cruzar la ciudad.", build: (k) => branches(k) },
  { name: "Externo", analogy: "Edificio en otra ciudad", reads: "Al otro lado del agua: no lo controlas, solo esperas su respuesta.", build: (k) => external(k) },
  {
    name: "Conexión", analogy: "Puente", reads: "Figuras en el puente: solicitudes en camino. Su ancho: cuántas llamadas pueden ir a la vez.",
    build: (k) => bridgeWith(k, (g) => figures(k, g, [[0.35, -1.6, 0.26], [0.35, -0.4, 0.26], [0.35, 0.9, 0.26], [0.35, 1.9, 0.26]], (i) => k.s.people[i % k.s.people.length]!)),
  },
  {
    name: "Circuit breaker", analogy: "Barrera del puente", reads: "Barrera abajo: no se envían llamadas que van a fallar; esperan un rato antes de volver a probar.",
    build: (k) => bridgeWith(k, (g) => {
      k.box(g, 0.14, 0.9, 0.14, "trim", -0.75, 0.2, 0.2);
      const bar = k.box(g, 1.5, 0.1, 0.1, new THREE.MeshLambertMaterial({ color: k.s.barrier }), 0, 0.8, 0.2, false);
      bar.material = k.s.id === "plano" ? new THREE.MeshBasicMaterial({ color: k.s.barrier }) : bar.material;
      figures(k, g, [[0.35, 0.8, 0.26], [0.05, 1.2, 0.26], [0.4, 1.6, 0.26], [0.1, 2.1, 0.26]], () => k.s.people[0]!);
    }),
  },
  {
    name: "Reintentos", analogy: "Gente que vuelve a cruzar", reads: "Figuras ámbar: solicitudes que fallaron y vuelven a intentarlo. Sin tope, llenan el puente justo cuando el destino está débil.",
    build: (k) => bridgeWith(k, (g) => figures(k, g, [[0.35, -1.8, 0.26], [0.35, -0.2, 0.26], [-0.35, -1.2, 0.26], [-0.35, 0.3, 0.26], [-0.35, 1.5, 0.26], [0.35, 1.2, 0.26]], (i) => (i >= 2 && i <= 4 ? k.s.retry : k.s.people[0]!))),
  },
  { name: "Autoescalado", analogy: "Grúa que levanta un piso", reads: "Agrega una instancia cuando sube la carga, pero construirla tarda: esa espera hay que sobrevivirla.", build: (k) => crane(k) },
  {
    name: "Partición de zona", analogy: "Río que corta el puente", reads: "Dos zonas incomunicadas: lo que cruza ese puente falla hasta que vuelve.",
    build: (k) => {
      const g = new THREE.Group();
      k.box(g, 1.6, 0.04, 6.0, "water", 0, -0.02, 0, false);
      const a = bridge(k, 2.0, false); a.group.position.set(-1.9, 0, 0); g.add(a.group);
      const b = bridge(k, 2.0, false); b.group.position.set(1.9, 0, 0); g.add(b.group);
      k.box(g, 0.5, 0.12, 1.7, "deck", -0.55, -0.25, 0.2).rotation.z = 0.5;
      return { group: g, height: 1 };
    },
  },
];

/** Renders every tile in a style and returns data URLs, in tile order. */
export function renderCatalog(id: StyleId, px = 360): string[] {
  const s = STYLES[id];
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(2);
  r.setSize(px, px * 0.78);
  r.shadowMap.enabled = s.shadows;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setClearColor(s.bg);
  const out: string[] = [];
  for (const tile of TILES) {
    const scene = new THREE.Scene();
    const k = new Kit(s);
    s.light(scene);
    if (s.id === "maqueta") k.box(scene, 9, 0.4, 9, "ground", 0, -0.4, 0);
    else if (s.id === "plano") { const gh = new THREE.GridHelper(14, 14, s.grid!, s.grid!); gh.position.y = -0.01; scene.add(gh); }
    else { const pl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), k.m("ground")); pl.rotation.x = -Math.PI / 2; pl.position.y = -0.01; pl.receiveShadow = true; scene.add(pl); }
    const b = tile.build(k);
    scene.add(b.group);
    const box = new THREE.Box3().setFromObject(b.group);
    const center = box.getCenter(new THREE.Vector3());
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    cam.position.set(center.x + 14, center.y + 12.5, center.z + 15);
    cam.lookAt(center);
    cam.updateMatrixWorld();
    // Fit the projected corners of the piece, with a margin, to the tile.
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const cx of [box.min.x, box.max.x]) for (const cy of [box.min.y, box.max.y]) for (const cz of [box.min.z, box.max.z]) {
      const v = new THREE.Vector3(cx, cy, cz).applyMatrix4(cam.matrixWorldInverse);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    const aspect = 1 / 0.78, cxv = (x0 + x1) / 2, cyv = (y0 + y1) / 2;
    const half = Math.max((y1 - y0) / 2, (x1 - x0) / 2 / aspect) * 1.18 + 0.3;
    cam.left = cxv - half * aspect; cam.right = cxv + half * aspect; cam.top = cyv + half; cam.bottom = cyv - half;
    cam.updateProjectionMatrix();
    r.render(scene, cam);
    out.push(r.domElement.toDataURL("image/png"));
    scene.traverse((o) => { if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); });
  }
  r.dispose();
  return out;
}
