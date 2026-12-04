/* The exploration page: three styles of the same scene on one clock, and the catalogue of pieces. */
import { renderCatalog, TILES } from "./catalog";
import { STYLES, type StyleId } from "./styles";
import { View, type Design } from "./view";
import data from "./series.json";

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const fmt = (n: number, d = 0) => n.toLocaleString("es-CO", { maximumFractionDigits: d, minimumFractionDigits: d });
const END = data.endUs / 1e6;
const roundTo = (n: number, k: number) => Math.round(n / k) * k;

let mode: StyleId | "all" = "maqueta";
let design: Design = "before";
let playing = true;
let t = 0;
let views: View[] = [];

function mount() {
  for (const v of views) v.dispose();
  const stage = $("#stage");
  stage.innerHTML = "";
  stage.dataset.mode = mode === "all" ? "three" : "one";
  const ids: StyleId[] = mode === "all" ? ["maqueta", "plano", "ciudad"] : [mode];
  views = ids.map((id) => {
    const cell = document.createElement("div");
    cell.className = "cell";
    const host = document.createElement("div");
    host.className = "view";
    cell.appendChild(host);
    if (mode === "all") { const cap = document.createElement("p"); cap.className = "cap"; cap.textContent = STYLES[id].name; cell.appendChild(cap); }
    stage.appendChild(cell);
    const v = new View(host, id);
    v.setDesign(design);
    return v;
  });
  $("#tagline").textContent = mode === "all" ? "Las tres, con el mismo reloj y la misma corrida. Arrastra para girar cualquiera." : STYLES[mode].tagline;
  jump(t);
}

/** Moves every view to time `sec`, walking the last seconds so the bridge is already full. */
function jump(sec: number) {
  t = sec;
  for (const v of views) {
    v.reset();
    for (let s = Math.max(0, sec - 3); s < sec; s += 0.05) v.step(s, 0.05);
    v.step(sec, 0);
  }
}

function narrate() {
  const before = design === "before";
  const n = data[design].instances;
  let text: string;
  if (t < 8) text = `Llegan ${fmt(200)} solicitudes por segundo. ${before ? "La casa" : "El edificio"} las atiende sin fila.`;
  else if (t < 24) text = before
    ? `Llegan ${fmt(1000)} por segundo. Una casa de un piso atiende unas ${fmt(roundTo(data.before.okRpsInSpike, 10))}: la fila llena el puente y el resto se devuelve (figuras rojas).`
    : `Llegan ${fmt(1000)} por segundo. Con ${n} pisos se atienden todas: la fila es corta y nadie se devuelve.`;
  else text = before
    ? "El pico pasa. La fila se vacía y las grietas se cierran: un servidor saturado se recupera; no se derrumba como un edificio."
    : "El pico pasa. Nunca hubo grietas.";
  $("#narr").textContent = text;
  $("#served").textContent = `${fmt(data[design].servedInSpike * 100, 1)} %`;
  $("#time").textContent = `${fmt(t, 1)} s`;
  ($("#scrub") as HTMLInputElement).value = String(t);
}

let last = performance.now();
function frame(now: number) {
  // Some frames (a sandboxed viewer, a tab coming back) report a time before the last one: never run backwards.
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  if (playing) {
    t += dt;
    if (t >= END) jump(0);
  }
  for (const v of views) { v.step(t, playing ? dt : 0); v.render(); }
  narrate();
  requestAnimationFrame(frame);
}

function segmented(sel: string, onPick: (value: string) => void) {
  const root = $(sel);
  root.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (!b) return;
    root.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    onPick(b.dataset.v!);
  });
}

const catalogCache = new Map<StyleId, string[]>();
function showCatalog(id: StyleId) {
  let imgs = catalogCache.get(id);
  if (!imgs) { imgs = renderCatalog(id); catalogCache.set(id, imgs); }
  $("#catalog").innerHTML = TILES.map((tile, i) => `
    <figure class="tile"><img src="${imgs![i]}" alt="${tile.name} como ${tile.analogy.toLowerCase()}, estilo ${STYLES[id].name}">
      <figcaption><b>${tile.name}</b><span class="an">${tile.analogy}</span><span>${tile.reads}</span></figcaption></figure>`).join("");
}

segmented("#pick-style", (v) => { mode = v as StyleId | "all"; mount(); });
segmented("#pick-design", (v) => { design = v as Design; for (const view of views) view.setDesign(design); jump(t); });
segmented("#pick-catalog", (v) => showCatalog(v as StyleId));
$("#play").addEventListener("click", () => { playing = !playing; $("#play").textContent = playing ? "Pausa" : "Reproducir"; });
const scrub = $("#scrub") as HTMLInputElement;
scrub.max = String(END);
scrub.addEventListener("input", () => jump(Number(scrub.value)));

$("#prov").textContent = `Motor Ductila ${data.engine}, semilla 7. Antes: 1 instancia, huella ${data.before.fingerprint.slice(0, 12)}, ${fmt(data.before.servedInSpike * 100, 1)} % atendidas en el pico. Después: 3 instancias, huella ${data.after.fingerprint.slice(0, 12)}, ${fmt(data.after.servedInSpike * 100, 1)} %.`;
mount();
showCatalog("maqueta");
requestAnimationFrame(frame);
