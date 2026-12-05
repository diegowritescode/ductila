/*
 * Lesson 11, "What happened at Square in 2017?": its designs, its script and the numbers its text quotes.
 * The incident i01 (Square's public summary of 2017-03-16), simplified as in the scenario: a session
 * store slows down for five seconds, and a login service that retries each read at once, up to ten
 * times, keeps it under water after it has recovered. Fewer retries, with a wait and a budget, end it.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

const loginDesign = (fixed: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-11-${fixed ? "budget" : "retries"}`, name: "Lesson 11",
  nodes: {
    client: { id: "client", name: "Clients", kind: "source", phases: [{ fromUs: 0, rps: 180 }], policy: { timeoutUs: 2 * S } },
    auth: { id: "auth", name: "Login service", kind: "service", instances: 4, concurrency: 200, queueLimit: 2000, service: { dist: "const", meanUs: 2000 } },
    store: { id: "store", name: "Session store", kind: "database", instances: 1, concurrency: 8, queueLimit: 400, service: { dist: "lognormal", meanUs: 20_000, cv: 0.5 } },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "auth", mode: "sync" },
    e2: {
      id: "e2", from: "auth", to: "store", mode: "sync",
      policy: fixed ? { timeoutUs: 150_000, maxRetries: 2, backoffBaseUs: 100_000, jitter: true, budgetRatio: 0.1 } : { timeoutUs: 150_000, maxRetries: 10 },
    },
  },
});

export const lesson: Lesson = {
  id: "what-happened-at-square",
  order: 11,
  title: { en: "What happened at Square in 2017?", es: "¿Qué le pasó a Square en 2017?" },
  summary: {
    en: "Watch five slow seconds in a session store become an outage that feeds itself, as in Square's incident, and the change that ended it.",
    es: "Mira cinco segundos lentos de un almacén de sesiones volverse una caída que se alimenta sola, como en el incidente de Square, y el cambio que la terminó.",
  },
  designs: [loginDesign(false), loginDesign(true)],
  designLabels: [{ en: "Up to 10 retries at once", es: "Hasta 10 reintentos de inmediato" }, { en: "Fewer retries, a wait and a budget", es: "Menos reintentos, espera y presupuesto" }],
  names: { client: { en: "Clients", es: "Clientes" }, auth: { en: "Login service", es: "Inicio de sesión" }, store: { en: "Session store", es: "Almacén de sesiones" } },
  layout: { client: { x: 0, y: 0 }, auth: { x: 280, y: 0 }, store: { x: 560, y: 0 } },
  run: { seed: 7, endS: 60, faults: [{ node: "store", kind: "slow", atUs: 10 * S, untilUs: 15 * S, factor: 4 }] },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What happened at Square in 2017?", es: "¿Qué le pasó a Square en 2017?" },
      body: {
        en: "On 16 March 2017 Square's payments stopped for almost two hours, and Square published what happened the next day. In this lesson you watch it in a simplified model, and the change that ended it. It takes about five minutes.",
        es: "El 16 de marzo de 2017 los pagos de Square se detuvieron casi dos horas, y Square publicó al día siguiente qué pasó. En esta lección lo ves en un modelo simplificado, y el cambio que lo terminó. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-store", primer: true,
      title: { en: "The piece: a session store", es: "La pieza: un almacén de sesiones" },
      body: {
        en: "A session store (Redis, at Square) keeps who is signed in. Every login reads it. This one serves about {storeCapacity} reads per second, with a queue of {storeQueue}.",
        es: "Un almacén de sesiones (Redis, en Square) guarda quién inició sesión. Cada inicio de sesión lo lee. Este atiende unas {storeCapacity} lecturas por segundo, con una cola de {storeQueue}.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["store"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "A normal day", es: "Un día normal" },
      body: {
        en: "{rps} logins per second arrive. When a read takes more than {timeoutMs} ms, the login service retries it at once, up to {retries} times. The store uses {calmUtil} % of what it can, and everything goes through.",
        es: "Llegan {rps} inicios de sesión por segundo. Si una lectura tarda más de {timeoutMs} ms, el servicio la reintenta de inmediato, hasta {retries} veces. El almacén usa el {calmUtil} % de lo que puede, y todo sale.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-after",
      title: { en: "Five slow seconds", es: "Cinco segundos lentos" },
      question: {
        en: "At second {slowFrom} the store becomes {slowFactor} times slower for {slowS} seconds. What happens when it is back to its speed?",
        es: "En el segundo {slowFrom} el almacén se pone {slowFactor} veces más lento durante {slowS} segundos. ¿Qué pasa cuando vuelve a su velocidad?",
      },
      choices: [
        {
          id: "recovers",
          text: { en: "Everything goes through again at once.", es: "Todo vuelve a salir enseguida." },
          why: {
            en: "Its queue is full of reads that have already timed out, and each one comes back as a retry: it gets far more than before.",
            es: "Su cola está llena de lecturas que ya pasaron del tiempo de espera, y cada una vuelve como reintento: le llega mucho más que antes.",
          },
        },
        {
          id: "down", correct: true,
          text: { en: "It stays down, though the store is fast again.", es: "Sigue caído, aunque el almacén ya es rápido." },
          why: {
            en: "Yes. Each login can read the store {attempts} times. It gets about {storeAfter} reads per second for a ceiling of {storeCapacity}: its queue stays full and every read times out.",
            es: "Eso. Cada inicio de sesión puede leer el almacén {attempts} veces. Le llegan unas {storeAfter} lecturas por segundo para un techo de {storeCapacity}: su cola sigue llena y toda lectura pasa del tiempo de espera.",
          },
        },
        {
          id: "slowly",
          text: { en: "It recovers within a few seconds.", es: "Se recupera en unos segundos." },
          why: {
            en: "Nothing lets it drain: the retries bring it about {ampX} times what the clients ask for, and they do not stop by themselves.",
            es: "Nada le deja vaciarse: los reintentos le traen unas {ampX} veces lo que piden los clientes, y no paran solos.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "after",
      title: { en: "Five seconds, then nothing", es: "Cinco segundos, y después nada" },
      body: {
        en: "The store is back to its speed at second {slowUntil}, and it still gets about {storeAfter} reads per second, {ampX} times what the clients ask for. From second {afterFrom} on, {after0} % of logins go through. Square found code that retried a Redis transaction up to 500 times, without waiting.",
        es: "El almacén vuelve a su velocidad en el segundo {slowUntil}, y le siguen llegando unas {storeAfter} lecturas por segundo, {ampX} veces lo que piden los clientes. Desde el segundo {afterFrom} sale el {after0} % de los inicios de sesión. Square encontró código que reintentaba una transacción de Redis hasta 500 veces, sin esperar.",
      },
      scene: { design: 0, from: 8, to: 30, play: true, focus: ["auth", "store"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What ended it?", es: "¿Qué lo terminó?" },
      question: {
        en: "The store stays as it is. What change ends the outage?",
        es: "El almacén se queda como está. ¿Qué cambio termina la caída?",
      },
      choices: [
        {
          id: "more-auth",
          text: { en: "More instances of the login service.", es: "Más instancias del servicio de inicio de sesión." },
          why: {
            en: "They would send even more retries to the same store.",
            es: "Mandarían todavía más reintentos al mismo almacén.",
          },
        },
        {
          id: "fewer", correct: true,
          text: { en: "At most {fixRetries} retries, with a wait between them and a budget of {budgetPct} %.", es: "Como mucho {fixRetries} reintentos, con espera entre uno y otro y un presupuesto del {budgetPct} %." },
          why: {
            en: "Yes. Square deployed a change that let it cut the retries, and the store recovered right away.",
            es: "Eso. Square desplegó un cambio que le permitió reducir los reintentos, y el almacén se recuperó de inmediato.",
          },
        },
        {
          id: "restart",
          text: { en: "Restart the store.", es: "Reiniciar el almacén." },
          why: {
            en: "It would come back empty, and the same retries would fill it again: the store was never the one that failed.",
            es: "Volvería vacío, y los mismos reintentos lo llenarían otra vez: el almacén nunca fue el que falló.",
          },
        },
      ],
      scene: { design: 0, from: 8, to: 30 },
    },
    {
      kind: "watch", id: "fixed",
      title: { en: "Fewer retries", es: "Menos reintentos" },
      body: {
        en: "With at most {fixRetries} retries, a wait and the budget, the store empties its queue and logins are back at second {backAt}: from second {afterFrom} on, {after1} % go through. The slow seconds are the same; they no longer last.",
        es: "Con {fixRetries} reintentos como mucho, la espera y el presupuesto, el almacén vacía su cola y los inicios de sesión vuelven en el segundo {backAt}: desde el segundo {afterFrom} sale el {after1} %. Los segundos lentos son los mismos; ya no duran.",
      },
      scene: { design: 1, from: 8, to: 30, play: true, focus: ["auth", "store"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "After the incident, Square looked for the same pattern in the rest of its code. What would you look for?",
        es: "Después del incidente, Square buscó el mismo patrón en el resto de su código. ¿Qué buscarías?",
      },
      choices: [
        { id: "slow-queries", text: { en: "Slow database queries", es: "Consultas lentas a la base de datos" }, why: { en: "A slow query hurts, but it does not keep a system down once it is fast again. The retries did.", es: "Una consulta lenta hace daño, pero no mantiene caído un sistema cuando ya es rápido. Los reintentos sí." } },
        { id: "retries", correct: true, text: { en: "Calls that retry many times without waiting", es: "Llamadas que reintentan muchas veces sin esperar" }, why: { en: "Yes: a high limit and no wait turn a short slowness into an outage that feeds itself.", es: "Eso: un límite alto y ninguna espera convierten una lentitud corta en una caída que se alimenta sola." } },
        { id: "memory", text: { en: "Servers short of memory", es: "Servidores con poca memoria" }, why: { en: "Nothing ran out of memory here. Look for whoever keeps calling once the cause has passed.", es: "Aquí nada se quedó sin memoria. Busca quién sigue llamando cuando la causa ya pasó." } },
      ],
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A retry without a wait and with a high limit turns a short slowness into an outage that feeds itself.", es: "Un reintento sin espera y con un límite alto convierte una lentitud corta en una caída que se alimenta sola." },
        { en: "When the cause has passed and the system is still down, look for whoever keeps calling.", es: "Cuando la causa ya pasó y el sistema sigue caído, busca quién sigue llamando." },
        { en: "Few retries, with a wait and a budget: that way an overload can end.", es: "Pocos reintentos, con espera y con presupuesto: así una sobrecarga puede terminar." },
      ],
      practice: "square-2017",
      scene: { design: 1, from: 0, to: 60 },
    },
  ],
};

/** The numbers lesson 11's text quotes, computed from its two runs (ten retries at once, or a budget). */
export function squareFigures(lesson: Lesson, runs: RunResult[]) {
  const [retries, budget] = runs as [RunResult, RunResult];
  const store = lesson.designs[0]!.nodes.store!;
  const e2 = lesson.designs[0]!.edges.e2!.policy!, fixed = lesson.designs[1]!.edges.e2!.policy!;
  const fault = lesson.run.faults![0]!;
  const rps = (lesson.designs[0]!.nodes.client!.phases as { rps: number }[])[0]!.rps;
  const capacity = Math.round((store.concurrency * 1_000_000) / store.service.meanUs);
  const from = fault.atUs / 1_000_000, until = fault.untilUs / 1_000_000, end = lesson.run.endS;
  const afterFrom = 30;
  const storeAfter = Math.round((avg(retries, "store", until + 5, end, (s) => s.received) * (1_000_000 / retries.sampleUs)) / 100) * 100;
  // The first second after the slowness in which nearly every login goes through again.
  const back = budget.windows.findIndex((w, i) => i * budget.windowUs >= until * 1_000_000 && w.ok >= 0.9 * w.arrivals) * budget.windowUs / 1_000_000;
  return {
    rps,
    storeCapacity: capacity,
    storeQueue: store.queueLimit as number,
    timeoutMs: e2.timeoutUs / 1000,
    retries: e2.maxRetries as number,
    attempts: (e2.maxRetries as number) + 1,
    calmUtil: Math.round(avg(retries, "store", 1, from, (s) => s.busy / s.servers) * 100),
    slowFrom: from,
    slowUntil: until,
    slowS: until - from,
    slowFactor: fault.factor as number,
    storeAfter,
    ampX: Math.round(storeAfter / rps),
    afterFrom,
    after0: Math.round(servedShare(retries, afterFrom, end) * 100),
    fixRetries: fixed.maxRetries as number,
    budgetPct: Math.round((fixed.budgetRatio as number) * 100),
    backAt: back,
    after1: Math.round(servedShare(budget, afterFrom, end) * 100),
  };
}
