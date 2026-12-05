/*
 * Lesson 3, "Why doesn't the outage end with the spike?": its designs, its script and the numbers its text quotes.
 * An API retries its calls to the database at once, up to three times. A spike overloads the
 * database, the retries multiply its load, and it stays down after the spike; a retry budget lets it recover.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

const RETRY_PHASES = [{ fromUs: 0, rps: 280 }, { fromUs: 10 * S, rps: 600 }, { fromUs: 20 * S, rps: 280 }];
const retryDesign = (budget: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-3-${budget ? "budget" : "retries"}`, name: "Lesson 3",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: RETRY_PHASES, policy: { timeoutUs: 1 * S } },
    api: { id: "api", name: "API", kind: "service", instances: 4, concurrency: 100, queueLimit: 2000, service: { dist: "lognormal", meanUs: 2000, cv: 0.5 } },
    db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 20, queueLimit: 800, service: { dist: "lognormal", meanUs: 50000, cv: 0.7 } },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "api", mode: "sync" },
    e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 500_000, maxRetries: 3, ...(budget ? { budgetRatio: 0.1 } : {}) } },
  },
});

export const lesson: Lesson = {
  id: "why-outages-stay",
  order: 3,
  title: { en: "Why doesn't the outage end with the spike?", es: "¿Por qué la caída no termina con el pico?" },
  summary: {
    en: "Watch retries turn a short spike into an outage that outlives it, and a retry budget let the system recover.",
    es: "Mira cómo los reintentos convierten un pico corto en una caída que lo sobrevive, y cómo un presupuesto de reintentos deja que el sistema se recupere.",
  },
  designs: [retryDesign(false), retryDesign(true)],
  designLabels: [{ en: "Retries at once", es: "Reintentos inmediatos" }, { en: "Retries with a budget", es: "Reintentos con presupuesto" }],
  names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, db: { en: "Database", es: "Base de datos" } },
  layout: { client: { x: 0, y: 0 }, api: { x: 270, y: 0 }, db: { x: 540, y: 0 } },
  run: { seed: 7, endS: 40 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "Why doesn't the outage end with the spike?", es: "¿Por qué la caída no termina con el pico?" },
      body: {
        en: "In lesson 1 the API fell short during a spike and recovered when it passed. Sometimes a system does not recover: the spike ends and the outage goes on. In this lesson you watch how that happens, and what lets it recover. It takes about five minutes.",
        es: "En la lección 1 la API se quedó corta durante un pico y se recuperó cuando pasó. A veces un sistema no se recupera: el pico termina y la caída sigue. En esta lección ves cómo pasa eso, y qué lo deja recuperarse. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-retry", primer: true,
      title: { en: "The piece: a retry", es: "La pieza: un reintento" },
      body: {
        en: "When a call to the database fails, or takes longer than {timeoutMs} ms, the API stops waiting and tries again: here up to {retries} more times, at once. With a one-off failure that helps, because the next try usually works. Each request can then reach the database up to {attempts} times.",
        es: "Cuando una llamada a la base de datos falla, o tarda más de {timeoutMs} ms, la API deja de esperar y la intenta otra vez: aquí hasta {retries} veces más, de inmediato. Con una falla suelta eso ayuda, porque el siguiente intento suele salir bien. Así, cada pedido puede llegar a la base de datos hasta {attempts} veces.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["api", "db"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "A normal day", es: "Un día normal" },
      body: {
        en: "{calmRps} requests per second arrive. The database can do about {dbCapacity} and works at {calmUtil} %. Almost nothing fails, so almost nothing is retried.",
        es: "Llegan {calmRps} pedidos por segundo. La base de datos puede con unos {dbCapacity} y trabaja al {calmUtil} %. Casi nada falla, así que casi nada se reintenta.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-spike",
      title: { en: "A short spike", es: "Un pico corto" },
      question: {
        en: "At second {spikeFrom}, {spikeRps} requests per second arrive for {spikeS} seconds, more than the database's {dbCapacity}. Then they are {calmRps} again. What happens when the spike ends?",
        es: "En el segundo {spikeFrom} llegan {spikeRps} pedidos por segundo durante {spikeS} segundos, más que los {dbCapacity} de la base de datos. Después vuelven a ser {calmRps}. ¿Qué pasa cuando termina el pico?",
      },
      choices: [
        {
          id: "recovers",
          text: { en: "It recovers by itself, like the API in lesson 1.", es: "Se recupera sola, como la API de la lección 1." },
          why: {
            en: "That is what anyone would expect, but the retries prevent it: every call that fails comes back up to {retries} more times.",
            es: "Es lo que cualquiera esperaría, pero los reintentos lo impiden: cada llamada que falla vuelve hasta {retries} veces más.",
          },
        },
        {
          id: "stays", correct: true,
          text: { en: "It stays down, even though traffic is back to normal.", es: "Sigue caída, aunque el tráfico ya volvió a lo normal." },
          why: {
            en: "Yes. During the spike the calls fail and are retried, so the database gets several times the traffic. When the spike ends, the retries are still there.",
            es: "Eso. Durante el pico las llamadas fallan y se reintentan, así que la base de datos recibe varias veces el tráfico. Cuando el pico termina, los reintentos siguen ahí.",
          },
        },
        {
          id: "slower",
          text: { en: "It answers everything, only slower, until the spike passes.", es: "Responde todo, solo que más lento, hasta que pasa el pico." },
          why: {
            en: "It cannot answer everything: more arrives than its ceiling of {dbCapacity}. What goes over piles up in its queue, and the calls that wait there fail.",
            es: "No puede responder todo: llega más que su techo de {dbCapacity}. Lo que sobra se acumula en su cola, y las llamadas que esperan ahí fallan.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "storm",
      title: { en: "The retries pile on", es: "Los reintentos se suman" },
      body: {
        en: "The database fills its queue. Its calls take longer than {timeoutMs} ms, fail, and the API retries them: about {stormCalls} calls per second reach it, {stormX} times what the clients send.",
        es: "La base de datos llena su cola. Sus llamadas tardan más de {timeoutMs} ms, fallan, y la API las reintenta: le llegan unas {stormCalls} llamadas por segundo, {stormX} veces lo que mandan los clientes.",
      },
      scene: { design: 0, from: 10, to: 20, play: true, focus: ["db"] },
    },
    {
      kind: "watch", id: "after",
      title: { en: "The spike is over. The outage is not", es: "El pico terminó. La caída, no" },
      body: {
        en: "The clients send {calmRps} per second again, but about {afterCalls} calls per second still reach the database, above its ceiling of {dbCapacity}, and {afterServed} % is served. Worse: with its queue full, each call waits about {queueWaitS} s, and the API stops waiting after {timeoutMs} ms. The database works at 100 % on calls nobody is waiting for anymore.",
        es: "Los clientes vuelven a mandar {calmRps} por segundo, pero a la base de datos le siguen llegando unas {afterCalls} llamadas por segundo, más que su techo de {dbCapacity}, y se atiende el {afterServed} %. Peor: con la cola llena, cada llamada espera unos {queueWaitS} s, y la API deja de esperar a los {timeoutMs} ms. La base de datos trabaja al 100 % en llamadas que ya nadie espera.",
      },
      scene: { design: 0, from: 20, to: 40, play: true, focus: ["db"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What gets it out?", es: "¿Qué la saca de la caída?" },
      question: {
        en: "The database cannot grow. Which change lets the system recover after the spike?",
        es: "La base de datos no puede crecer. ¿Qué cambio deja que el sistema se recupere después del pico?",
      },
      choices: [
        {
          id: "backoff",
          text: { en: "Wait a little between retries (backoff).", es: "Esperar un poco entre reintentos (backoff)." },
          why: {
            en: "It puts the retries off but does not cut how many there are: each failing call still reaches the database {attempts} times. It helps together with something else, not alone.",
            es: "Aplaza los reintentos, pero no reduce cuántos son: cada llamada que falla sigue llegando {attempts} veces a la base de datos. Ayuda junto con otra cosa, no sola.",
          },
        },
        {
          id: "budget", correct: true,
          text: { en: "A budget: retries may be at most {budgetPct} % of the calls.", es: "Un presupuesto: los reintentos pueden ser como mucho el {budgetPct} % de las llamadas." },
          why: {
            en: "Yes. With a cap, the retries no longer multiply the load: the database gets about what the clients send, drains its queue and answers in time again.",
            es: "Eso. Con tope, los reintentos ya no multiplican la carga: la base de datos recibe más o menos lo que mandan los clientes, vacía su cola y vuelve a responder a tiempo.",
          },
        },
        {
          id: "more-retries",
          text: { en: "More retries, up to 5, so more requests get through.", es: "Más reintentos, hasta 5, para que salgan más pedidos." },
          why: {
            en: "It makes things worse: each failing call would reach the database 6 times instead of {attempts}.",
            es: "Empeora: cada llamada que falla llegaría 6 veces a la base de datos en vez de {attempts}.",
          },
        },
      ],
      scene: { design: 0, from: 20, to: 40 },
    },
    {
      kind: "watch", id: "fixed",
      title: { en: "With a retry budget", es: "Con un presupuesto de reintentos" },
      body: {
        en: "With a budget of {budgetPct} %, the same spike overloads the database, but when it ends about {fixedAfterCalls} calls per second reach it. It drains its queue and recovers {recoverS} seconds after the spike. From second {fixedFrom} on, {fixedServed} % is served.",
        es: "Con un presupuesto del {budgetPct} %, el mismo pico satura la base de datos, pero cuando termina le llegan unas {fixedAfterCalls} llamadas por segundo. Vacía su cola y se recupera {recoverS} segundos después del pico. Desde el segundo {fixedFrom} se atiende el {fixedServed} %.",
      },
      scene: { design: 1, from: 10, to: 40, play: true, focus: ["db"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "An API gets 1,000 requests per second and retries each failed call up to 3 times, at once. The service it calls is down and every call fails. How many calls per second reach that service?",
        es: "Una API recibe 1.000 pedidos por segundo y reintenta cada llamada que falla hasta 3 veces, de inmediato. El servicio al que llama está caído y todo falla. ¿Cuántas llamadas por segundo le llegan a ese servicio?",
      },
      choices: [
        { id: "one", text: { en: "1,000", es: "1.000" }, why: { en: "That is only the first try. Each one that fails comes back 3 more times: 4,000 per second.", es: "Ese es solo el primer intento. Cada uno que falla vuelve 3 veces más: 4.000 por segundo." } },
        { id: "three", text: { en: "3,000", es: "3.000" }, why: { en: "Those are the retries alone. With the first try, each request is 4 calls: 4,000 per second.", es: "Esos son solo los reintentos. Con el primer intento, cada pedido son 4 llamadas: 4.000 por segundo." } },
        { id: "four", correct: true, text: { en: "4,000", es: "4.000" }, why: { en: "Yes: the first try plus 3 retries, 4 calls per request. 4,000 per second, against something that is already down.", es: "Eso: el primer intento más 3 reintentos, 4 llamadas por pedido. 4.000 por segundo, contra algo que ya está caído." } },
      ],
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A retry helps with a one-off failure. In an overload it multiplies the load just when the dependency is weakest.", es: "Un reintento ayuda con una falla suelta. En una sobrecarga, multiplica la carga justo cuando la dependencia está más débil." },
        { en: "With its queue full, the dependency works for callers that stopped waiting, and stays down even when traffic is normal again.", es: "Con la cola llena, la dependencia trabaja para quien ya dejó de esperar, y sigue caída aunque el tráfico vuelva a lo normal." },
        { en: "Backoff puts retries off; a budget caps them, and that is what lets the system drain and recover.", es: "El backoff aplaza los reintentos; un presupuesto les pone tope, y eso es lo que deja que el sistema se vacíe y se recupere." },
      ],
      practice: "retry-storm",
      scene: { design: 1, from: 0, to: 40 },
    },
  ],
};

/** The numbers lesson 3's text quotes, computed from its two runs (retries at once, retries with a budget). */
export function retryFigures(lesson: Lesson, runs: RunResult[]) {
  const [storm, budget] = runs as [RunResult, RunResult];
  const db = lesson.designs[0]!.nodes.db!;
  const policy = lesson.designs[0]!.edges.e2!.policy!;
  const phases = lesson.designs[0]!.nodes.client!.phases as { fromUs: number; rps: number }[];
  const end = lesson.run.endS, spikeEnd = phases[2]!.fromUs / 1_000_000;
  const capacity = Math.round((db.instances * db.concurrency * 1_000_000) / db.service.meanUs);
  const calls = (run: RunResult, from: number, to: number) => avg(run, "db", from, to, (s) => s.received) * (1_000_000 / run.sampleUs);
  const round = (x: number, to: number) => Math.round(x / to) * to;
  // The first second after the spike in which nearly everything that arrives is served again.
  const perW = 1_000_000 / budget.windowUs;
  const back = budget.windows.findIndex((w, i) => i >= spikeEnd * perW && w.ok >= 0.9 * w.arrivals);
  const stormCalls = round(calls(storm, phases[1]!.fromUs / 1_000_000 + 2, spikeEnd), 100);
  return {
    calmRps: phases[0]!.rps,
    spikeRps: phases[1]!.rps,
    spikeFrom: phases[1]!.fromUs / 1_000_000,
    spikeS: spikeEnd - phases[1]!.fromUs / 1_000_000,
    dbCapacity: capacity,
    calmUtil: Math.round(avg(storm, "db", 1, phases[1]!.fromUs / 1_000_000, (s) => s.busy / s.servers) * 100),
    retries: policy.maxRetries as number,
    attempts: (policy.maxRetries as number) + 1,
    timeoutMs: policy.timeoutUs / 1000,
    stormCalls,
    stormX: Math.round(stormCalls / phases[1]!.rps),
    afterCalls: round(calls(storm, spikeEnd + 5, end), 100),
    afterServed: Math.round(servedShare(storm, spikeEnd + 5, end) * 100),
    queueWaitS: (db.queueLimit as number) / capacity,
    budgetPct: Math.round((lesson.designs[1]!.edges.e2!.policy!.budgetRatio as number) * 100),
    fixedAfterCalls: round(calls(budget, spikeEnd + 10, end), 10),
    recoverS: Math.round(back / perW - spikeEnd),
    fixedFrom: spikeEnd + 10,
    fixedServed: Math.round(servedShare(budget, spikeEnd + 10, end) * 100),
  };
}
