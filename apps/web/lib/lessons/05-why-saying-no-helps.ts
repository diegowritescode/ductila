/*
 * Lesson 5, "Why does saying no help?": its designs, its script and the numbers its text quotes.
 * A client floods the system. The database keeps a long queue, so everything waits longer than its
 * caller and nothing is served; a rate limit at the gateway turns the excess away at once.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

const FLOOD = [{ fromUs: 0, rps: 200 }, { fromUs: 10 * S, rps: 1500 }, { fromUs: 30 * S, rps: 200 }];
const floodDesign = (limit: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-5-${limit ? "limit" : "open"}`, name: "Lesson 5",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: FLOOD, policy: { timeoutUs: 1 * S } },
    gw: { id: "gw", name: "Gateway", kind: "gateway", instances: 1, concurrency: 5000, queueLimit: 5000, service: { dist: "const", meanUs: 1000 }, ...(limit ? { rateLimitRps: 350 } : {}) },
    api: { id: "api", name: "API", kind: "service", instances: 1, concurrency: 2000, queueLimit: 2000, service: { dist: "const", meanUs: 2000 } },
    db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 20, queueLimit: 3000, service: { dist: "lognormal", meanUs: 50000, cv: 0.5 } },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "gw", mode: "sync" },
    e2: { id: "e2", from: "gw", to: "api", mode: "sync", policy: { timeoutUs: 900_000 } },
    e3: { id: "e3", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 800_000 } },
  },
});

export const lesson: Lesson = {
  id: "why-saying-no-helps",
  order: 5,
  title: { en: "Why does saying no help?", es: "¿Por qué ayuda decir que no?" },
  summary: {
    en: "Watch a flood leave a system serving nobody, and a limit at the door let it serve some.",
    es: "Mira una inundación dejar a un sistema sin atender a nadie, y un límite en la entrada dejar que atienda a algunos.",
  },
  designs: [floodDesign(false), floodDesign(true)],
  designLabels: [{ en: "Everything gets in", es: "Todo entra" }, { en: "A limit at the gateway", es: "Un límite en la entrada" }],
  names: { client: { en: "Client", es: "Cliente" }, gw: { en: "Gateway", es: "Entrada" }, api: { en: "API", es: "API" }, db: { en: "Database", es: "Base de datos" } },
  layout: { client: { x: 0, y: 0 }, gw: { x: 230, y: 0 }, api: { x: 460, y: 0 }, db: { x: 690, y: 0 } },
  run: { seed: 7, endS: 50 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "Why does saying no help?", es: "¿Por qué ayuda decir que no?" },
      body: {
        en: "When more arrives than a system can do, accepting everything sounds generous. In this lesson you watch a flood leave a system serving nobody, and how turning part of it away lets it serve the rest. It takes about five minutes.",
        es: "Cuando llega más de lo que un sistema puede hacer, aceptar todo suena generoso. En esta lección ves una inundación dejar a un sistema sin atender a nadie, y cómo rechazar una parte deja atender al resto. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-gateway", primer: true,
      title: { en: "The piece: the gateway", es: "La pieza: la entrada" },
      body: {
        en: "The gateway gets every request before the API does. It can let a request through, or turn it away at once, in about a millisecond: a quick “no”. Here, for now, it lets everything through.",
        es: "La entrada (gateway) recibe cada pedido antes que la API. Puede dejarlo pasar, o rechazarlo al instante, en un milisegundo: un “no” rápido. Aquí, por ahora, deja pasar todo.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["gw"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "A normal day", es: "Un día normal" },
      body: {
        en: "{calmRps} requests per second arrive. The database serves about {dbCapacity} per second and has a long queue, with room for {dbQueue}. At {calmRps} it has room to spare and there is no queue.",
        es: "Llegan {calmRps} pedidos por segundo. La base de datos atiende unos {dbCapacity} por segundo y tiene una cola larga, de {dbQueue} puestos. Con {calmRps} le sobra, y no hay cola.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-flood",
      title: { en: "The flood", es: "La inundación" },
      question: {
        en: "At second {floodFrom} a client floods the system: {floodRps} requests per second for {floodS} seconds. The database still serves {dbCapacity} per second. How much is served during the flood?",
        es: "En el segundo {floodFrom} un cliente inunda el sistema: {floodRps} pedidos por segundo durante {floodS} segundos. La base de datos sigue atendiendo {dbCapacity} por segundo. ¿Cuánto se atiende durante la inundación?",
      },
      choices: [
        {
          id: "capacity",
          text: { en: "About {dbCapacity} per second: what the database can do.", es: "Unos {dbCapacity} por segundo: lo que la base de datos puede." },
          why: {
            en: "It works at that pace, but what it finishes helps nobody: with its queue full, each request waits about {queueWaitS} s, and the API stops waiting after {timeoutMs} ms.",
            es: "Trabaja a ese ritmo, pero lo que termina ya no le sirve a nadie: con la cola llena, cada pedido espera unos {queueWaitS} s, y la API deja de esperar a los {timeoutMs} ms.",
          },
        },
        {
          id: "none", correct: true,
          text: { en: "Almost nothing, though the database works at 100 %.", es: "Casi nada, aunque la base de datos trabaja al 100 %." },
          why: {
            en: "Yes. The long queue accepts everything, and everything waits longer than its caller does. The database finishes requests nobody is waiting for.",
            es: "Eso. La cola larga acepta todo, y todo espera más de lo que espera quien llamó. La base de datos termina pedidos que ya nadie espera.",
          },
        },
        {
          id: "all-slow",
          text: { en: "Everything, only slower.", es: "Todo, solo que más lento." },
          why: {
            en: "There is not enough: {floodRps} come in and {dbCapacity} go out. The rest piles up until the queue is full.",
            es: "No alcanza: entran {floodRps} y salen {dbCapacity}. El resto se acumula hasta llenar la cola.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "flood",
      title: { en: "Working for nobody", es: "Trabajar para nadie" },
      body: {
        en: "The database's queue fills ({dbQueue}) and each request waits about {queueWaitS} s, while the API waits {timeoutMs} ms. During the flood {floodServed0} % is served: the database works at 100 % for nobody.",
        es: "La cola de la base de datos se llena ({dbQueue}) y cada pedido espera unos {queueWaitS} s, mientras la API espera {timeoutMs} ms. Durante la inundación se atiende el {floodServed0} %: la base de datos trabaja al 100 % para nadie.",
      },
      scene: { design: 0, from: 10, to: 30, play: true, focus: ["db"] },
    },
    {
      kind: "watch", id: "after",
      title: { en: "The flood is over", es: "Termina la inundación" },
      body: {
        en: "The flood ends, but the queue is still full of requests nobody waits for. The database takes {recoverS0} seconds to empty it, and meanwhile the new requests fail too.",
        es: "La inundación termina, pero la cola sigue llena de pedidos que ya nadie espera. La base de datos tarda {recoverS0} segundos en vaciarla, y mientras tanto los pedidos nuevos también fallan.",
      },
      scene: { design: 0, from: 30, to: 50, play: true, focus: ["db"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What helps?", es: "¿Qué ayuda?" },
      question: {
        en: "The database cannot change. Which change gets something served during the flood?",
        es: "La base de datos no puede cambiar. ¿Qué cambio hace que durante la inundación salga algo?",
      },
      choices: [
        {
          id: "bigger-queue",
          text: { en: "An even longer queue in the database.", es: "Una cola todavía más larga en la base de datos." },
          why: {
            en: "More queue is more waiting: each request would wait even longer than the {timeoutMs} ms its caller allows.",
            es: "Más cola es más espera: cada pedido esperaría todavía más que los {timeoutMs} ms que aguanta quien llama.",
          },
        },
        {
          id: "limit", correct: true,
          text: { en: "Have the gateway let through at most {limit} per second and turn the rest away at once.", es: "Que la entrada deje pasar como mucho {limit} por segundo y rechace el resto al instante." },
          why: {
            en: "Yes. Less than it can serve reaches the database, its queue stays short and what it accepts leaves in time. The rest gets a quick “no” instead of a slow error.",
            es: "Eso. A la base de datos le llega menos de lo que puede atender, su cola queda corta y lo que acepta sale a tiempo. El resto recibe un “no” rápido en vez de un error lento.",
          },
        },
        {
          id: "more-api",
          text: { en: "More instances of the API.", es: "Más instancias de la API." },
          why: {
            en: "The API uses {apiUtil0} % of what it can; what falls short is the database, and the same requests would reach it.",
            es: "La API usa el {apiUtil0} % de lo que puede; la que no da abasto es la base de datos, y le llegarían los mismos pedidos.",
          },
        },
      ],
      scene: { design: 0, from: 10, to: 30 },
    },
    {
      kind: "watch", id: "fixed",
      title: { en: "With a limit at the door", es: "Con un límite en la entrada" },
      body: {
        en: "With the limit, the gateway turns away about {shedRps} requests per second in a millisecond, and {limit} reach the database. During the flood {floodServed1} % is served, and when it ends everything is back at once.",
        es: "Con el límite, la entrada rechaza unos {shedRps} pedidos por segundo en un milisegundo, y a la base de datos le llegan {limit}. Durante la inundación se atiende el {floodServed1} %, y cuando termina todo vuelve enseguida.",
      },
      scene: { design: 1, from: 10, to: 50, play: true, focus: ["gw", "db"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A database serves 300 requests per second, and its queue, with room for 2,400, is full. Whoever calls waits 1 second. How long does the last request in the queue wait?",
        es: "Una base de datos atiende 300 pedidos por segundo, y su cola, de 2.400 puestos, está llena. Quien llama espera 1 segundo. ¿Cuánto espera el último pedido de la cola?",
      },
      choices: [
        { id: "under", text: { en: "Less than 1 second", es: "Menos de 1 segundo" }, why: { en: "2,400 ahead of it at 300 per second is 8 seconds: far more than the 1 second its caller waits.", es: "2.400 delante a 300 por segundo son 8 segundos: mucho más que el segundo que espera quien llama." } },
        { id: "eight", correct: true, text: { en: "About 8 seconds: nobody at the back gets there in time", es: "Unos 8 segundos: nadie al fondo de la cola llega a tiempo" }, why: { en: "Yes: 2,400 ÷ 300 = 8 seconds. A queue longer than its callers wait only stores work for nobody.", es: "Eso: 2.400 ÷ 300 = 8 segundos. Una cola más larga de lo que esperan quienes llaman solo guarda trabajo para nadie." } },
        { id: "one", text: { en: "Exactly 1 second", es: "Exactamente 1 segundo" }, why: { en: "1 second is how long its caller waits, not how long the queue takes: 2,400 ÷ 300 = 8 seconds.", es: "1 segundo es lo que espera quien llama, no lo que tarda la cola: 2.400 ÷ 300 = 8 segundos." } },
      ],
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A queue longer than its callers wait only piles up work for nobody.", es: "Una cola más larga de lo que esperan quienes llaman solo acumula trabajo para nadie." },
        { en: "Under overload, turning the excess away at the door lets the system finish in time what it accepts.", es: "Bajo sobrecarga, rechazar el exceso en la entrada deja que el sistema termine a tiempo lo que acepta." },
        { en: "A quick “no” beats a slow error, and the system recovers as soon as the load drops.", es: "Un “no” rápido es mejor que un error lento, y el sistema se recupera apenas baja la carga." },
      ],
      practice: "load-shedding",
      scene: { design: 1, from: 0, to: 50 },
    },
  ],
};

/** The numbers lesson 5's text quotes, computed from its two runs (the gateway lets everything in, or limits it). */
export function shedFigures(lesson: Lesson, runs: RunResult[]) {
  const [open, limited] = runs as [RunResult, RunResult];
  const db = lesson.designs[0]!.nodes.db!;
  const phases = lesson.designs[0]!.nodes.client!.phases as { fromUs: number; rps: number }[];
  const from = phases[1]!.fromUs / 1_000_000, end = phases[2]!.fromUs / 1_000_000;
  const capacity = Math.round((db.instances * db.concurrency * 1_000_000) / db.service.meanUs);
  const limit = lesson.designs[1]!.nodes.gw!.rateLimitRps as number;
  // The first second after the flood in which nearly everything that arrives is served again.
  const back = (run: RunResult) => run.windows.findIndex((w, i) => i * run.windowUs >= end * 1_000_000 && w.ok >= 0.9 * w.arrivals) * run.windowUs / 1_000_000 - end;
  return {
    calmRps: phases[0]!.rps,
    floodRps: phases[1]!.rps,
    floodFrom: from,
    floodS: end - from,
    dbCapacity: capacity,
    dbQueue: db.queueLimit as number,
    timeoutMs: lesson.designs[0]!.edges.e3!.policy!.timeoutUs / 1000,
    queueWaitS: (db.queueLimit as number) / capacity,
    // The first two seconds of the flood fill the queue: the shares are from then on.
    floodServed0: Math.round(servedShare(open, from + 2, end) * 100),
    apiUtil0: Math.round(avg(open, "api", from + 3, end, (s) => s.busy / s.servers) * 100),
    recoverS0: Math.round(back(open)),
    limit,
    shedRps: phases[1]!.rps - limit,
    floodServed1: Math.round(servedShare(limited, from + 2, end) * 100),
    recoverS1: Math.round(back(limited)),
  };
}
