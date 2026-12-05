/*
 * Lesson 12, "What happened at Heroku in 2013?": its designs, its script and the numbers its text quotes.
 * The incident i02 (Heroku's routing post of 2013-02-16), simplified as in the scenario: a router sends
 * each request to one of three dynos at random (the scenario has six), and each dyno serves one request at a time. There is
 * capacity to spare, and still one request in a hundred waits behind another while a dyno is free.
 * A router that picks the dyno with the fewest in progress fixes it; so do dynos that serve several
 * requests at once, which is what Heroku recommended.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { avg, type Lesson } from "./model.ts";

const DYNOS = ["d1", "d2", "d3"];
type Routing = "random" | "least" | "concurrent";
const routerDesign = (routing: Routing): ModelDoc => ({
  schemaVersion: 1, id: `lesson-12-${routing}`, name: "Lesson 12",
  nodes: {
    client: { id: "client", name: "Clients", kind: "source", phases: [{ fromUs: 0, rps: 36 }], policy: { timeoutUs: 2_000_000 } },
    router: { id: "router", name: "Router", kind: "loadBalancer", algorithm: routing === "least" ? "leastConnections" : "random" },
    ...Object.fromEntries(DYNOS.map((id, i) => [id, {
      id, name: `Dyno ${i + 1}`, kind: "service", instances: 1, concurrency: routing === "concurrent" ? 3 : 1, queueLimit: 30,
      service: { dist: "lognormal", meanUs: 50_000, cv: 0.6 },
    }])),
  },
  edges: {
    e0: { id: "e0", from: "client", to: "router", mode: "sync" },
    ...Object.fromEntries(DYNOS.map((id, i) => [`e${i + 1}`, { id: `e${i + 1}`, from: "router", to: id, mode: "sync", policy: { timeoutUs: 2_000_000 } }])),
  },
});

export const lesson: Lesson = {
  id: "what-happened-at-heroku",
  order: 12,
  title: { en: "What happened at Heroku in 2013?", es: "¿Qué le pasó a Heroku en 2013?" },
  summary: {
    en: "Watch a router that picks at random make requests wait while servers are free, as Heroku explained in 2013, and two ways out.",
    es: "Mira un router que elige al azar hacer esperar pedidos mientras hay servidores libres, como explicó Heroku en 2013, y dos salidas.",
  },
  designs: [routerDesign("random"), routerDesign("least"), routerDesign("concurrent")],
  designLabels: [
    { en: "At random, one request per dyno", es: "Al azar, un pedido por dyno" },
    { en: "Fewest in progress", es: "Menos pedidos en curso" },
    { en: "At random, three requests per dyno", es: "Al azar, tres pedidos por dyno" },
  ],
  names: {
    client: { en: "Clients", es: "Clientes" }, router: { en: "Router", es: "Router" },
    ...Object.fromEntries(DYNOS.map((id, i) => [id, { en: `Dyno ${i + 1}`, es: `Dyno ${i + 1}` }])),
  },
  layout: {
    client: { x: 0, y: 0 }, router: { x: 260, y: 0 },
    // One column: a second would put the router's arrows to it behind the first. On a phone it is a row.
    ...Object.fromEntries(DYNOS.map((id, i) => [id, { x: 540, y: -220 + 220 * i }])),
  },
  run: { seed: 12, endS: 60 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What happened at Heroku in 2013?", es: "¿Qué le pasó a Heroku en 2013?" },
      body: {
        en: "In February 2013 some Heroku customers saw slow requests that their own measurements did not explain, and Heroku explained why. In this lesson you watch it in a simplified model, with capacity to spare, and two ways out. It takes about five minutes.",
        es: "En febrero de 2013 algunos clientes de Heroku veían pedidos lentos que sus propias mediciones no explicaban, y Heroku explicó por qué. En esta lección lo ves en un modelo simplificado, con capacidad de sobra, y dos salidas. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-dyno", primer: true,
      title: { en: "The piece: a dyno", es: "La pieza: un dyno" },
      body: {
        en: "A dyno is one of Heroku's servers. With Rails, a dyno served one request at a time: the next one waits in its queue, even if the dyno next to it is free.",
        es: "Un dyno es uno de los servidores de Heroku. Con Rails, un dyno atendía un pedido a la vez: el siguiente espera en su cola, aunque el dyno de al lado esté libre.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: DYNOS },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "Capacity to spare", es: "Capacidad de sobra" },
      body: {
        en: "{rps} requests per second reach {dynos} dynos. Each request takes about {serviceMs} ms, so each dyno works about {util0} % of the time. The router sends each request to a dyno at random.",
        es: "Llegan {rps} pedidos por segundo a {dynos} dynos. Cada pedido tarda unos {serviceMs} ms, así que cada dyno trabaja más o menos el {util0} % del tiempo. El router manda cada pedido a un dyno al azar.",
      },
      scene: { design: 0, from: 0, to: 20, play: true },
    },
    {
      kind: "predict", id: "predict-tail",
      title: { en: "The slowest in a hundred", es: "El más lento de cada cien" },
      question: {
        en: "With capacity to spare, how long does the slowest request in a hundred take (the p99)?",
        es: "Con capacidad de sobra, ¿cuánto tarda el pedido más lento de cada cien (el p99)?",
      },
      choices: [
        {
          id: "same",
          text: { en: "About as long as any request: there is capacity to spare.", es: "Más o menos lo que tarda cualquiera: sobra capacidad." },
          why: {
            en: "On average it is spare. At random, two or three requests sometimes land on the same dyno while another is free, and they wait one behind the other.",
            es: "En promedio sobra. Al azar, a veces dos o tres pedidos caen en el mismo dyno mientras otro está libre, y esperan uno detrás del otro.",
          },
        },
        {
          id: "many", correct: true,
          text: { en: "Several times as long as a normal request.", es: "Varias veces lo que tarda un pedido normal." },
          why: {
            en: "Yes. At random, two or three requests sometimes land on the same dyno while another is free, and they wait one behind the other.",
            es: "Eso. Al azar, a veces dos o tres pedidos caen en el mismo dyno mientras otro está libre, y esperan uno detrás del otro.",
          },
        },
        {
          id: "fail",
          text: { en: "It fails: the dynos cannot keep up.", es: "Falla: los dynos no dan abasto." },
          why: {
            en: "They can: {served0} % goes through. It is slow, not lost.",
            es: "Sí dan: sale el {served0} %. Es lento, no se pierde.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 20 },
    },
    {
      kind: "watch", id: "random",
      title: { en: "Waiting next to a free dyno", es: "Esperar al lado de un dyno libre" },
      body: {
        en: "Half the requests take {p50a} ms or less, and one in a hundred takes {p99a} ms or more: {p99x} times a request's {serviceMs} ms. Look at the dynos at second {showS}: one has a queue while another is idle most of that second.",
        es: "La mitad de los pedidos tarda {p50a} ms o menos, y uno de cada cien tarda {p99a} ms o más: {p99x} veces los {serviceMs} ms de un pedido. Mira los dynos en el segundo {showS}: uno tiene cola mientras otro pasa sin trabajar la mayor parte de ese segundo.",
      },
      scene: { design: 0, from: 22, to: 42, play: true, focus: DYNOS },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "Without more dynos", es: "Sin más dynos" },
      question: {
        en: "You cannot add dynos. What ends the waiting?",
        es: "No puedes agregar dynos. ¿Qué termina con la espera?",
      },
      choices: [
        {
          id: "least", correct: true,
          text: { en: "The router sends each request to the dyno with the fewest in progress.", es: "Que el router mande cada pedido al dyno con menos pedidos en curso." },
          why: {
            en: "Yes: no request waits behind another while a dyno is free.",
            es: "Eso: ningún pedido espera detrás de otro mientras hay un dyno libre.",
          },
        },
        {
          id: "timeout",
          text: { en: "A shorter timeout.", es: "Un tiempo de espera más corto." },
          why: {
            en: "It would turn the slow requests into errors: what is slow today would fail.",
            es: "Convertiría los pedidos lentos en errores: lo que hoy tarda, fallaría.",
          },
        },
        {
          id: "retry",
          text: { en: "Retry the slow requests on another dyno.", es: "Reintentar los pedidos lentos en otro dyno." },
          why: {
            en: "At random, the retry can land on a busy dyno too, and it adds work to all of them.",
            es: "Al azar, el reintento también puede caer en un dyno ocupado, y le suma trabajo a todos.",
          },
        },
      ],
      scene: { design: 0, from: 22, to: 42 },
    },
    {
      kind: "watch", id: "least",
      title: { en: "Fewest in progress", es: "Menos pedidos en curso" },
      body: {
        en: "With a router that picks the dyno with the fewest requests in progress, the p99 drops from {p99a} to {p99b} ms, with the same dynos.",
        es: "Con un router que elige el dyno con menos pedidos en curso, el p99 baja de {p99a} a {p99b} ms, con los mismos dynos.",
      },
      scene: { design: 1, from: 22, to: 42, play: true, focus: DYNOS },
    },
    {
      kind: "watch", id: "concurrent",
      title: { en: "Heroku's way out", es: "La salida de Heroku" },
      body: {
        en: "Heroku kept random routing and recommended concurrent web servers, so a dyno serves several requests at once. With dynos that serve {conc} at a time, still at random, the p99 is {p99c} ms.",
        es: "Heroku mantuvo el reparto al azar y recomendó servidores web concurrentes, para que un dyno atienda varios pedidos a la vez. Con dynos que atienden {conc} a la vez, todavía al azar, el p99 es {p99c} ms.",
      },
      scene: { design: 2, from: 22, to: 42, play: true, focus: DYNOS },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "Ten servers each serve one request at a time, behind a balancer that picks at random. One has 3 requests waiting and another is free. Where does the next request go?",
        es: "Diez servidores atienden un pedido a la vez, detrás de un balanceador que elige al azar. Uno tiene 3 pedidos esperando y otro está libre. ¿A dónde va el siguiente pedido?",
      },
      choices: [
        { id: "free", text: { en: "To the free one", es: "Al libre" }, why: { en: "A random balancer does not know which one is free: each server is equally likely.", es: "Un balanceador al azar no sabe cuál está libre: cada servidor tiene la misma probabilidad." } },
        { id: "any", correct: true, text: { en: "To any of the ten, equally likely", es: "A cualquiera de los diez, con la misma probabilidad" }, why: { en: "Yes: one time in ten it joins the queue of three, while a server is free.", es: "Eso: una vez de cada diez se suma a la cola de tres, mientras un servidor está libre." } },
        { id: "busy", text: { en: "To the busy one", es: "Al ocupado" }, why: { en: "Not on purpose: at random, each server is equally likely, the busy one too.", es: "No a propósito: al azar, cada servidor tiene la misma probabilidad, también el ocupado." } },
      ],
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "Random routing between servers that serve one request at a time wastes capacity: work waits on a busy server while another is free.", es: "Repartir al azar entre servidores que atienden un pedido a la vez desperdicia capacidad: el trabajo espera en uno ocupado mientras otro está libre." },
        { en: "The average hides it: look at the slowest request in a hundred.", es: "El promedio lo esconde: mira el pedido más lento de cada cien." },
        { en: "Either the balancer knows which server is free, or each server serves several requests at once.", es: "O el balanceador sabe qué servidor está libre, o cada servidor atiende varios pedidos a la vez." },
      ],
      practice: "heroku-2013",
      scene: { design: 1, from: 0, to: 60 },
    },
  ],
};

/** The numbers lesson 12's text quotes, computed from its three runs (random, fewest in progress, concurrent dynos). */
export function herokuFigures(lesson: Lesson, runs: RunResult[]) {
  const [random, least, concurrent] = runs as [RunResult, RunResult, RunResult];
  const dyno = lesson.designs[0]!.nodes.d1!;
  const rps = (lesson.designs[0]!.nodes.client!.phases as { rps: number }[])[0]!.rps;
  const ms = (us: number) => Math.round(us / 1000);
  const serviceMs = dyno.service.meanUs / 1000;
  const end = lesson.run.endS;
  const util = DYNOS.reduce((sum, id) => sum + avg(random, id, 1, end, (s) => s.busy / s.servers), 0) / DYNOS.length;
  return {
    rps,
    dynos: DYNOS.length,
    serviceMs,
    util0: Math.round(util * 100),
    served0: Math.round((random.ok / random.requests) * 100),
    p50a: ms(random.latency.p50Us),
    p99a: ms(random.latency.p99Us),
    p99x: Math.round(random.latency.p99Us / 1000 / serviceMs),
    // The second the scene of the random router ends on: the moment its text points at.
    showS: lesson.steps.find((s) => s.id === "random")!.scene.to,
    p99b: ms(least.latency.p99Us),
    conc: lesson.designs[2]!.nodes.d1!.concurrency as number,
    p99c: ms(concurrent.latency.p99Us),
  };
}
