/*
 * Lesson 19, "What can a page do without?": its designs, its script and the numbers its text quotes.
 * A product page that waits for suggestions and for the catalog. The suggestions turn slow: the page holds a slot
 * for every visit it keeps waiting, fills up and turns visits away. Making the call optional is not enough while
 * the page still waits long for it; with a short wait, the page answers without suggestions and serves everything.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

const MS = 1000;
/** The page's wait for the suggestions, in milliseconds: what the designs change, with whether the call is optional. */
const LONG = 1500;
const SHORT = 100;
const pageDesign = (n: number, optional: boolean, waitMs: number): ModelDoc => ({
  schemaVersion: 1, id: `lesson-19-${n}`, name: "Lesson 19",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 300 }], policy: { timeoutUs: 3 * S } },
    web: { id: "web", name: "Product page", kind: "service", instances: 2, concurrency: 50, queueLimit: 100, service: { dist: "lognormal", meanUs: 20 * MS, cv: 0.5 } },
    recs: { id: "recs", name: "Suggestions", kind: "service", instances: 1, concurrency: 40, queueLimit: 200, service: { dist: "lognormal", meanUs: 30 * MS, cv: 0.5 } },
    db: { id: "db", name: "Catalog", kind: "database", instances: 1, concurrency: 40, queueLimit: 200, service: { dist: "lognormal", meanUs: 10 * MS, cv: 0.5 } },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "web", mode: "sync" },
    e2: { id: "e2", from: "web", to: "recs", mode: "sync", ...(optional ? { optional: true } : {}), policy: { timeoutUs: waitMs * MS } },
    e3: { id: "e3", from: "web", to: "db", mode: "sync", policy: { timeoutUs: 500 * MS } },
  },
});

export const lesson: Lesson = {
  id: "what-a-page-can-do-without",
  order: 19,
  title: { en: "What can a page do without?", es: "¿De qué puede prescindir una página?" },
  summary: {
    en: "Watch a product page fill up waiting for suggestions it could live without, why making the call optional is only half of it, and how a short wait keeps the page selling.",
    es: "Mira una página de producto llenarse esperando sugerencias sin las que podría vivir, por qué hacer opcional la llamada es solo la mitad, y cómo una espera corta la mantiene vendiendo.",
  },
  designs: [pageDesign(0, false, LONG), pageDesign(1, true, LONG), pageDesign(2, true, SHORT)],
  designLabels: [{ en: "The page waits for suggestions", es: "La página espera las sugerencias" }, { en: "Optional, waits 1.5 s", es: "Opcional, espera 1,5 s" }, { en: "Optional, waits 0.1 s", es: "Opcional, espera 0,1 s" }],
  names: { client: { en: "Shoppers", es: "Compradores" }, web: { en: "Product page", es: "Página de producto" }, recs: { en: "Suggestions", es: "Sugerencias" }, db: { en: "Catalog", es: "Catálogo" } },
  layout: { client: { x: 0, y: 0 }, web: { x: 280, y: 0 }, recs: { x: 560, y: -90 }, db: { x: 560, y: 90 } },
  run: { seed: 7, endS: 30, faults: [{ node: "recs", kind: "slow", atUs: 10 * S, untilUs: 30 * S, factor: 20 }] },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What can a page do without?", es: "¿De qué puede prescindir una página?" },
      body: {
        en: "A page asks several services for its parts: the price, the stock, what else you may like. Some parts are needed to sell; others are a nice-to-have. In this lesson you watch a page go down because of a part it could live without. It takes about five minutes.",
        es: "Una página les pide sus partes a varios servicios: el precio, las existencias, qué más te puede gustar. Unas partes hacen falta para vender; otras son un adorno. En esta lección ves una página caerse por una parte sin la que podría vivir. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-page", primer: true,
      title: { en: "The piece: a page that waits", es: "La pieza: una página que espera" },
      body: {
        en: "Before it answers, the product page asks the suggestions service (about {recsMs} ms) and the catalog, and waits for both. While it waits, the visit holds one of its {slots} slots. It waits for the suggestions up to {longS} s.",
        es: "Antes de responder, la página de producto le pide al servicio de sugerencias (unos {recsMs} ms) y al catálogo, y espera a los dos. Mientras espera, la visita ocupa uno de sus {slots} cupos. A las sugerencias las espera hasta {longS} s.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["web", "recs"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "A normal night", es: "Una noche normal" },
      body: {
        en: "{rps} visits per second arrive, and the page answers them all. It is busy about {calmUse} % of the time.",
        es: "Llegan {rps} visitas por segundo, y la página las responde todas. Está ocupada cerca del {calmUse} % del tiempo.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "watch", id: "slow",
      title: { en: "The suggestions turn slow", es: "Las sugerencias se ponen lentas" },
      body: {
        en: "At second {slowFrom} the suggestions start taking {factor} times longer, about {slowMs} ms. Visits pile up waiting for them, each one holding a slot for up to {longS} s: {rps} visits a second would need about {needSlots} slots, and the page has {slots}. It fills and turns visits away: from then on, {share0} % is served. The catalog is fine all along.",
        es: "En el segundo {slowFrom}, las sugerencias empiezan a tardar {factor} veces más, unos {slowMs} ms. Las visitas se acumulan esperándolas, cada una con un cupo ocupado hasta {longS} s: {rps} visitas por segundo necesitarían unos {needSlots} cupos, y la página tiene {slots}. Se llena y rechaza visitas: desde ahí se atiende el {share0} %. El catálogo está bien todo el tiempo.",
      },
      scene: { design: 0, from: 8, to: 30, play: true, focus: ["web", "recs"] },
    },
    {
      kind: "slide", id: "primer-optional", primer: true,
      title: { en: "The piece: an optional call", es: "La pieza: una llamada opcional" },
      body: {
        en: "An optional call is one the page can answer without. When it fails, after its retries, the page goes on: it shows the product without suggestions. The answer is degraded, but the visit is served, and the shopper can still buy.",
        es: "Una llamada opcional es una sin la que la página puede responder. Cuando falla, después de sus reintentos, la página sigue: muestra el producto sin sugerencias. La respuesta sale degradada, pero la visita se atiende, y quien compra puede comprar.",
      },
      scene: { design: 1, from: 0, to: 0, bare: true, focus: ["web", "recs"] },
    },
    {
      kind: "predict", id: "predict-optional",
      title: { en: "Optional, same wait", es: "Opcional, la misma espera" },
      question: {
        en: "You make the call to the suggestions optional, and the page still waits up to {longS} s for them. Does it hold?",
        es: "Haces opcional la llamada a las sugerencias, y la página las sigue esperando hasta {longS} s. ¿Aguanta?",
      },
      choices: [
        {
          id: "yes",
          text: { en: "Yes: a failed call no longer fails the visit.", es: "Sí: una llamada que falla ya no hace fallar la visita." },
          why: {
            en: "It no longer fails the visit, but the page only finds out it failed after {longS} s, and holds the slot all that time. It still needs about {needSlots} slots.",
            es: "Ya no hace fallar la visita, pero la página solo se entera de que falló a los {longS} s, y ocupa el cupo todo ese tiempo. Sigue necesitando unos {needSlots} cupos.",
          },
        },
        {
          id: "no", correct: true,
          text: { en: "No: the page still holds a slot while it waits.", es: "No: la página sigue ocupando un cupo mientras espera." },
          why: {
            en: "Yes. The call only fails after {longS} s, so the slots fill as before: about {needSlots} would be needed, and there are {slots}.",
            es: "Eso. La llamada solo falla a los {longS} s, así que los cupos se llenan igual que antes: harían falta unos {needSlots}, y hay {slots}.",
          },
        },
      ],
      scene: { design: 1, from: 8, to: 30 },
    },
    {
      kind: "watch", id: "optional-long",
      title: { en: "Optional, waits 1.5 s", es: "Opcional, espera 1,5 s" },
      body: {
        en: "The page fills just the same: from second {slowFrom}, {share1} % is served. The few visits that do get a slot are answered without suggestions, after waiting {longS} s.",
        es: "La página se llena igual: desde el segundo {slowFrom} se atiende el {share1} %. Las pocas visitas que consiguen cupo se responden sin sugerencias, después de esperar {longS} s.",
      },
      scene: { design: 1, from: 8, to: 30, play: true, focus: ["web"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What else?", es: "¿Qué más?" },
      question: {
        en: "What keeps the page answering while the suggestions are slow?",
        es: "¿Qué mantiene a la página respondiendo mientras las sugerencias están lentas?",
      },
      choices: [
        {
          id: "short", correct: true,
          text: { en: "Wait for them briefly: {shortS} s", es: "Esperarlas poco: {shortS} s" },
          why: {
            en: "Yes: a healthy answer takes about {recsMs} ms, so {shortS} s is plenty. When they are slow, each visit holds its slot a moment and goes on without them.",
            es: "Eso: una respuesta sana tarda unos {recsMs} ms, así que {shortS} s sobra. Cuando están lentas, cada visita ocupa su cupo un momento y sigue sin ellas.",
          },
        },
        {
          id: "servers",
          text: { en: "More servers for the page", es: "Más servidores para la página" },
          why: {
            en: "It would need about {needSlots} slots, {needTimes} times what it has, only to wait. More servers waiting do not sell more.",
            es: "Necesitaría unos {needSlots} cupos, {needTimes} veces lo que tiene, solo para esperar. Más servidores esperando no venden más.",
          },
        },
        {
          id: "never",
          text: { en: "Stop asking for suggestions", es: "Dejar de pedir sugerencias" },
          why: {
            en: "It would hold, but the suggestions are part of the product: on a normal night they sell. Go without them only when they fail.",
            es: "Aguantaría, pero las sugerencias son parte del producto: en una noche normal venden. Hay que prescindir de ellas solo cuando fallan.",
          },
        },
      ],
      scene: { design: 1, from: 8, to: 30 },
    },
    {
      kind: "watch", id: "optional-short",
      title: { en: "Optional, waits 0.1 s", es: "Opcional, espera 0,1 s" },
      body: {
        en: "{share2} % of the visits are served. While the suggestions are slow, {degradedSlow} % of the answers go without them; before, almost none: only the odd time the suggestions take longer than {shortS} s.",
        es: "Se atiende el {share2} % de las visitas. Mientras las sugerencias están lentas, el {degradedSlow} % de las respuestas sale sin ellas; antes, casi ninguna: solo alguna vez que las sugerencias tardan más de {shortS} s.",
      },
      scene: { design: 2, from: 8, to: 30, play: true, focus: ["web"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A checkout charges the card through the payments provider and then asks a loyalty service how many points the purchase earned. The loyalty service goes down. Which call can be optional?",
        es: "Un checkout cobra la tarjeta con el proveedor de pagos y después le pregunta a un servicio de puntos cuántos ganó la compra. El servicio de puntos se cae. ¿Qué llamada puede ser opcional?",
      },
      choices: [
        { id: "points", correct: true, text: { en: "The loyalty points", es: "La de los puntos" }, why: { en: "Yes: the purchase is done without them, and the points can be counted later. The charge is the sale itself.", es: "Eso: la compra se hace sin ellos, y los puntos se pueden contar después. El cobro es la venta misma." } },
        { id: "payment", text: { en: "The payment", es: "La del pago" }, why: { en: "A checkout that goes on without the charge gives the product away. The charge is what the checkout is for.", es: "Un checkout que sigue sin el cobro regala el producto. El cobro es para lo que existe el checkout." } },
        { id: "both", text: { en: "Both, so nothing stops the checkout", es: "Las dos, para que nada detenga el checkout" }, why: { en: "Going on without the charge is not a degraded checkout: it is no checkout. Only what the answer can do without can be optional.", es: "Seguir sin el cobro no es un checkout degradado: no es un checkout. Solo puede ser opcional aquello sin lo que la respuesta puede vivir." } },
      ],
      scene: { design: 2, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A part the answer can live without should be an optional call: when it fails, the page answers without it, degraded but served.", es: "Una parte sin la que la respuesta puede vivir debería ser una llamada opcional: cuando falla, la página responde sin ella, degradada pero atendida." },
        { en: "Optional is half of it: wait for it briefly, or cap how many wait at once with a bulkhead. A long wait still holds the page.", es: "Opcional es la mitad: espérala poco, o limita cuántas esperan a la vez con un bulkhead. Una espera larga igual ocupa la página." },
        { en: "What the answer is for, like the charge of a checkout, can never be optional.", es: "Aquello para lo que existe la respuesta, como el cobro de un checkout, nunca puede ser opcional." },
      ],
      practice: "degradation",
      scene: { design: 2, from: 0, to: 30 },
    },
  ],
};

/** The numbers lesson 19's text quotes, computed from its three runs (waits, optional and waits, optional and briefly). */
export function degradationFigures(lesson: Lesson, runs: RunResult[]) {
  const [waits, optionalLong, optionalShort] = runs as [RunResult, RunResult, RunResult];
  const web = lesson.designs[0]!.nodes.web!;
  const recs = lesson.designs[0]!.nodes.recs!;
  const fault = lesson.run.faults![0]!;
  const rps = (lesson.designs[0]!.nodes.client!.phases as { rps: number }[])[0]!.rps;
  const slowFrom = fault.atUs / S, end = lesson.run.endS, factor = fault.factor!;
  const recsMs = recs.service.meanUs / MS;
  const slots = (web.instances as number) * (web.concurrency as number);
  const needSlots = Math.round((rps * LONG) / 1000);
  const slow = optionalShort.windows.slice(slowFrom + 1, end);
  return {
    rps, slowFrom, factor, recsMs, slowMs: recsMs * factor, slots, needSlots, needTimes: Math.round(needSlots / slots),
    longS: LONG / 1000, shortS: SHORT / 1000,
    calmUse: Math.round(avg(waits, "web", 1, slowFrom, (s) => s.busy / s.servers) * 100),
    // A second into the slowness, the page has filled and settled where it stays.
    share0: Math.round(servedShare(waits, slowFrom + 1, end) * 100),
    share1: Math.round(servedShare(optionalLong, slowFrom + 1, end) * 100),
    share2: Math.round(servedShare(optionalShort, 0, end) * 100),
    degradedSlow: Math.round((slow.reduce((t, w) => t + (w.degraded ?? 0), 0) / Math.max(1, slow.reduce((t, w) => t + w.ok, 0))) * 100),
  };
}
