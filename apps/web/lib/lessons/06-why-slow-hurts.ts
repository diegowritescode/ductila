/*
 * Lesson 6, "Why does a slow dependency take everything down?": its designs, its script and the numbers its text quotes.
 * One request in five calls a payments provider that becomes a hundred times slower. Those calls hold
 * the API's slots until their timeout, and nobody else gets one; a short timeout and a circuit breaker free them.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

const payDesign = (breaker: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-6-${breaker ? "breaker" : "waits"}`, name: "Lesson 6",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 200 }], policy: { timeoutUs: 1 * S } },
    api: { id: "api", name: "API", kind: "service", instances: 1, concurrency: 60, queueLimit: 200, service: { dist: "const", meanUs: 2000 } },
    db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 50, queueLimit: 500, service: { dist: "lognormal", meanUs: 10_000, cv: 0.5 } },
    pay: { id: "pay", name: "Payments", kind: "external", service: { dist: "lognormal", meanUs: 50_000, cv: 0.5 }, errorRate: 0 },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "api", mode: "sync" },
    e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 500_000 } },
    e3: { id: "e3", from: "api", to: "pay", mode: "sync", probability: 0.2, policy: breaker ? { timeoutUs: 300_000, breaker: { failureThreshold: 5, openUs: 2 * S } } : { timeoutUs: 2 * S } },
  },
});

export const lesson: Lesson = {
  id: "why-slow-hurts",
  order: 6,
  title: { en: "Why does a slow dependency take everything down?", es: "¿Por qué una dependencia lenta tumba todo?" },
  summary: {
    en: "Watch a slow payments provider take down requests that never call it, and a timeout and a circuit breaker protect them.",
    es: "Mira un proveedor de pagos lento tumbar pedidos que ni lo llaman, y un tiempo de espera y un circuit breaker protegerlos.",
  },
  designs: [payDesign(false), payDesign(true)],
  designLabels: [{ en: "The API waits up to 2 s", es: "La API espera hasta 2 s" }, { en: "A short timeout and a breaker", es: "Espera corta y breaker" }],
  names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, db: { en: "Database", es: "Base de datos" }, pay: { en: "Payments", es: "Pagos" } },
  layout: { client: { x: 0, y: 0 }, api: { x: 270, y: 0 }, db: { x: 540, y: -120 }, pay: { x: 540, y: 120 } },
  run: { seed: 7, endS: 50, faults: [{ node: "pay", kind: "slow", atUs: 10 * S, untilUs: 40 * S, factor: 100 }] },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "Why does a slow dependency take everything down?", es: "¿Por qué una dependencia lenta tumba todo?" },
      body: {
        en: "A service that is down answers at once with an error. A slow one makes you wait, and while you wait you hold on to what you have. In this lesson you watch a slow payments provider take down requests that never call it, and what protects them. It takes about five minutes.",
        es: "Un servicio caído responde al instante con un error. Uno lento te hace esperar, y mientras esperas retienes lo que tienes. En esta lección ves un proveedor de pagos lento tumbar pedidos que ni lo llaman, y qué los protege. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-external", primer: true,
      title: { en: "The piece: an outside service", es: "La pieza: un servicio externo" },
      body: {
        en: "The payments provider belongs to another company: you cannot change it. It answers in about {payMs} ms. One request in {payOneIn} needs it, the ones that pay; the rest only read from the database.",
        es: "El proveedor de pagos es de otra empresa: no lo puedes cambiar. Responde en unos {payMs} ms. Uno de cada {payOneIn} pedidos lo necesita, los que pagan; el resto solo lee de la base de datos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["pay"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "A normal day", es: "Un día normal" },
      body: {
        en: "{rps} requests per second arrive. The API works on up to {apiConcurrency} at once, and each request holds its slot while it waits for the database and, if it pays, for the provider. Everything goes through.",
        es: "Llegan {rps} pedidos por segundo. La API atiende hasta {apiConcurrency} a la vez, y cada pedido ocupa su turno mientras espera a la base de datos y, si paga, al proveedor. Todo sale.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-slow",
      title: { en: "The provider slows down", es: "El proveedor se pone lento" },
      question: {
        en: "At second {slowFrom} the provider becomes {slowFactor} times slower: each payment takes about {slowS} s, and the API waits for it up to {timeoutS} s. What happens to the requests that do not pay?",
        es: "En el segundo {slowFrom} el proveedor se pone {slowFactor} veces más lento: cada pago tarda unos {slowS} s, y la API lo espera hasta {timeoutS} s. ¿Qué pasa con los pedidos que no pagan?",
      },
      choices: [
        {
          id: "fine",
          text: { en: "Nothing: they do not call the provider.", es: "Nada: no llaman al proveedor." },
          why: {
            en: "They share the API with those that do: if the payments hold every slot, there is none left for anyone.",
            es: "Comparten la API con los que sí: si los pagos ocupan todos los turnos, no queda turno para nadie.",
          },
        },
        {
          id: "all-fail", correct: true,
          text: { en: "Almost all of them fail too, though they need no payment.", es: "Fallan casi todos también, aunque no necesitan pagos." },
          why: {
            en: "Yes. {payRps} payments arrive each second and each holds a slot for {timeoutS} s: that needs {slotsHeld} slots, and the API has {apiConcurrency}.",
            es: "Eso. Llegan {payRps} pagos por segundo y cada uno ocupa un turno {timeoutS} s: harían falta {slotsHeld} turnos, y la API tiene {apiConcurrency}.",
          },
        },
        {
          id: "payments-only",
          text: { en: "Only the payments fail.", es: "Solo fallan los pagos." },
          why: {
            en: "The payments do not fail fast: they wait up to {timeoutS} s holding a slot, and those slots are the same ones everyone else needs.",
            es: "Los pagos no fallan rápido: esperan hasta {timeoutS} s ocupando un turno, y esos turnos son los mismos que necesitan todos.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "slow",
      title: { en: "Everyone waits for payments", es: "Todos esperan a los pagos" },
      body: {
        en: "The API works at {apiUtil0} % and requests queue up for it, but almost all of it is waiting: the database works at {dbUtil0} %. While the provider is slow, {served0} % is served, of the requests that do not pay as well.",
        es: "La API trabaja al {apiUtil0} % y se le forma cola, pero casi todo es espera: la base de datos trabaja al {dbUtil0} %. Mientras el proveedor está lento se atiende el {served0} %, también de los pedidos que no pagan.",
      },
      scene: { design: 0, from: 10, to: 40, play: true, focus: ["api", "pay"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What protects the rest?", es: "¿Qué protege al resto?" },
      question: {
        en: "The provider cannot change. Which change protects the requests that do not pay?",
        es: "El proveedor no puede cambiar. ¿Qué cambio protege a los pedidos que no pagan?",
      },
      choices: [
        {
          id: "retry",
          text: { en: "Retry the payments that time out.", es: "Reintentar los pagos que pasan del tiempo de espera." },
          why: {
            en: "Each retry holds another slot for up to {timeoutS} s more: it makes things worse.",
            es: "Cada reintento ocupa otro turno hasta {timeoutS} s más: empeora.",
          },
        },
        {
          id: "breaker", correct: true,
          text: { en: "Wait for the provider at most {fixTimeoutMs} ms and, after {breakerFailures} failures in a row, stop calling it for {breakerOpenS} s (a circuit breaker).", es: "Esperar al proveedor como mucho {fixTimeoutMs} ms y, tras {breakerFailures} fallas seguidas, dejar de llamarlo por {breakerOpenS} s (un circuit breaker)." },
          why: {
            en: "Yes. The payments fail fast instead of holding slots, and the API stays free for the rest.",
            es: "Eso. Los pagos fallan rápido en vez de ocupar turnos, y la API queda libre para el resto.",
          },
        },
        {
          id: "queue",
          text: { en: "A bigger queue in the API.", es: "Una cola más grande en la API." },
          why: {
            en: "More queue is more waiting: the requests would wait for slots that stay taken.",
            es: "Más cola es más espera: los pedidos esperarían turnos que siguen ocupados.",
          },
        },
      ],
      scene: { design: 0, from: 10, to: 40 },
    },
    {
      kind: "slide", id: "primer-breaker", primer: true,
      title: { en: "The piece: a circuit breaker", es: "La pieza: un circuit breaker" },
      body: {
        en: "A circuit breaker counts the failures in a row of one call. After {breakerFailures}, it opens: for {breakerOpenS} s the API does not even call the provider and fails at once. Then it tries again; if the call works, it closes.",
        es: "Un circuit breaker cuenta las fallas seguidas de una llamada. Después de {breakerFailures}, se abre: durante {breakerOpenS} s la API ni siquiera llama al proveedor y falla al instante. Después prueba de nuevo; si la llamada sale bien, se cierra.",
      },
      scene: { design: 1, from: 0, to: 0, bare: true, focus: ["api", "pay"] },
    },
    {
      kind: "watch", id: "fixed",
      title: { en: "With a short timeout and a breaker", es: "Con espera corta y breaker" },
      body: {
        en: "With a {fixTimeoutMs} ms timeout and the breaker, the payments fail fast while the provider is slow, and the API stays free: {served1} % is served, everything that does not pay. When the provider recovers, the payments come back by themselves, and {after1} % is served.",
        es: "Con una espera de {fixTimeoutMs} ms y el breaker, los pagos fallan rápido mientras el proveedor está lento, y la API queda libre: se atiende el {served1} %, todo lo que no paga. Cuando el proveedor se recupera, los pagos vuelven solos, y se atiende el {after1} %.",
      },
      scene: { design: 1, from: 10, to: 50, play: true, focus: ["api", "pay"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "An API has 100 slots. 50 requests per second call a service that is down, and each waits 3 s before giving up. How many slots do they hold?",
        es: "Una API tiene 100 turnos. Llegan 50 pedidos por segundo que llaman a un servicio caído, y cada uno espera 3 s antes de rendirse. ¿Cuántos turnos ocupan?",
      },
      choices: [
        { id: "fifty", text: { en: "50", es: "50" }, why: { en: "Each one stays 3 seconds, so 3 seconds' worth are there at once: 50 × 3 = 150.", es: "Cada uno se queda 3 segundos, así que hay 3 segundos de pedidos a la vez: 50 × 3 = 150." } },
        { id: "all", correct: true, text: { en: "150: more than there are", es: "150: más de los que hay" }, why: { en: "Yes: 50 per second × 3 s = 150 slots, and there are 100. Nobody else gets one.", es: "Eso: 50 por segundo × 3 s = 150 turnos, y hay 100. Nadie más consigue uno." } },
        { id: "three", text: { en: "3", es: "3" }, why: { en: "3 is the seconds each one waits. Slots held = arrivals per second × seconds each waits: 150.", es: "3 son los segundos que espera cada uno. Turnos ocupados = llegadas por segundo × segundos que espera cada uno: 150." } },
      ],
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A slow dependency is worse than a dead one: whoever waits for it holds on to its slots.", es: "Una dependencia lenta es peor que una caída: quien la espera retiene sus turnos." },
        { en: "Slots are shared: the slowness of a few leaves everyone without one.", es: "Los turnos se comparten: lo lento de unos deja sin atención a todos." },
        { en: "A short timeout caps the wait; a circuit breaker stops calling what is going to fail.", es: "Un tiempo de espera corto limita la espera; un circuit breaker deja de llamar lo que va a fallar." },
      ],
      practice: "slow-dependency",
      scene: { design: 1, from: 0, to: 50 },
    },
  ],
};

/** The numbers lesson 6's text quotes, computed from its two runs (the API waits for payments, or a breaker stops it). */
export function slowFigures(lesson: Lesson, runs: RunResult[]) {
  const [waits, breaker] = runs as [RunResult, RunResult];
  const api = lesson.designs[0]!.nodes.api!, pay = lesson.designs[0]!.nodes.pay!;
  const e3 = lesson.designs[0]!.edges.e3!, fixed = lesson.designs[1]!.edges.e3!.policy!;
  const fault = lesson.run.faults![0]!;
  const rps = (lesson.designs[0]!.nodes.client!.phases as { rps: number }[])[0]!.rps;
  const from = fault.atUs / 1_000_000, until = fault.untilUs / 1_000_000;
  const payRps = Math.round(rps * (e3.probability as number));
  const timeoutS = e3.policy!.timeoutUs / 1_000_000;
  return {
    rps,
    payOneIn: Math.round(1 / (e3.probability as number)),
    payRps,
    apiConcurrency: api.concurrency as number,
    payMs: pay.service.meanUs / 1000,
    slowFrom: from,
    slowUntil: until,
    slowFactor: fault.factor as number,
    slowS: (pay.service.meanUs * (fault.factor as number)) / 1_000_000,
    timeoutS,
    slotsHeld: Math.round(payRps * timeoutS),
    served0: Math.round(servedShare(waits, from + 5, until) * 100),
    apiUtil0: Math.round(avg(waits, "api", from + 5, until, (s) => s.busy / s.servers) * 100),
    dbUtil0: Math.round(avg(waits, "db", from + 5, until, (s) => s.busy / s.servers) * 100),
    fixTimeoutMs: fixed.timeoutUs / 1000,
    breakerFailures: fixed.breaker!.failureThreshold,
    breakerOpenS: fixed.breaker!.openUs / 1_000_000,
    served1: Math.round(servedShare(breaker, from + 5, until) * 100),
    after1: Math.round(servedShare(breaker, until + 2, lesson.run.endS) * 100),
  };
}
