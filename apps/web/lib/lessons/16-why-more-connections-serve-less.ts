/*
 * Lesson 16, "Why do more connections serve less?": its designs, its script and the numbers its text quotes.
 * An API in front of a database whose queries in progress get in each other's way. With 80 at once, a ten-second
 * peak a little over its best leaves it stuck: each query is so slow that it serves less than a normal second
 * brings. With 16 at once, the peak waits in its queue and the database comes back.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

const CONTENTION = 0.03, COHERENCY = 0.004;
const poolDesign = (concurrency: number): ModelDoc => ({
  schemaVersion: 1, id: `lesson-16-${concurrency}`, name: "Lesson 16",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 400 }, { fromUs: 10 * S, rps: 850 }, { fromUs: 20 * S, rps: 400 }], policy: { timeoutUs: 2 * S } },
    api: { id: "api", name: "API", kind: "service", instances: 2, concurrency: 50, queueLimit: 200, service: { dist: "lognormal", meanUs: 2_000, cv: 0.5 } },
    db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency, queueLimit: 200, service: { dist: "lognormal", meanUs: 8_000, cv: 0.5 }, contention: CONTENTION, coherency: COHERENCY },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "api", mode: "sync" },
    e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 1 * S } },
  },
});

export const lesson: Lesson = {
  id: "why-more-connections-serve-less",
  order: 16,
  title: { en: "Why do more connections serve less?", es: "¿Por qué más conexiones atienden menos?" },
  summary: {
    en: "Watch a peak leave a database stuck long after it is over, and why letting it serve fewer queries at once brings it back.",
    es: "Mira un pico dejar trabada a una base de datos mucho después de pasar, y por qué dejarla atender menos consultas a la vez la recupera.",
  },
  designs: [poolDesign(80), poolDesign(16)],
  designLabels: [{ en: "80 queries at once", es: "80 consultas a la vez" }, { en: "16 queries at once", es: "16 consultas a la vez" }],
  names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, db: { en: "Database", es: "Base de datos" } },
  layout: { client: { x: 0, y: 0 }, api: { x: 280, y: 0 }, db: { x: 560, y: 0 } },
  run: { seed: 7, endS: 40 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "Why do more connections serve less?", es: "¿Por qué más conexiones atienden menos?" },
      body: {
        en: "Letting a database serve more queries at once sounds like more capacity. In this lesson you watch a short peak leave a database stuck long after it is over, and the change that brings it back. It takes about five minutes.",
        es: "Dejar que una base de datos atienda más consultas a la vez suena a más capacidad. En esta lección ves un pico corto dejar trabada a una base de datos mucho después de pasar, y el cambio que la recupera. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-at-once", primer: true,
      title: { en: "The piece: queries at once", es: "La pieza: consultas a la vez" },
      body: {
        en: "The database serves up to {conc0} queries at once; the rest wait in its queue. On its own, a query takes {aloneMs} ms. Each query holds one of the API's slots until the database answers.",
        es: "La base de datos atiende hasta {conc0} consultas a la vez; las demás esperan en su cola. Sola, una consulta tarda {aloneMs} ms. Cada consulta ocupa un turno de la API hasta que la base responde.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["db"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "A normal day", es: "Un día normal" },
      body: {
        en: "{rps} requests per second arrive. The database has about {calmBusy} queries in progress, and each takes about {calmMs} ms.",
        es: "Llegan {rps} solicitudes por segundo. La base de datos tiene unas {calmBusy} consultas en curso, y cada una tarda unos {calmMs} ms.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-peak",
      title: { en: "A short peak", es: "Un pico corto" },
      question: {
        en: "At second {peakFrom}, {peakRps} requests per second arrive for {peakS} seconds; then {rps} again, as before. What happens when the peak is over?",
        es: "En el segundo {peakFrom} llegan {peakRps} solicitudes por segundo durante {peakS} segundos; después, otra vez {rps}, como antes. ¿Qué pasa cuando termina el pico?",
      },
      choices: [
        {
          id: "back",
          text: { en: "It is back to normal within seconds.", es: "Vuelve a lo normal en unos segundos." },
          why: {
            en: "Its queries in progress do not go back down: there are so many that each one is too slow for the database to catch up.",
            es: "Sus consultas en curso no vuelven a bajar: son tantas que cada una es demasiado lenta para que la base se ponga al día.",
          },
        },
        {
          id: "stuck", correct: true,
          text: { en: "It stays stuck: it serves less than before the peak.", es: "Se queda trabada: atiende menos que antes del pico." },
          why: {
            en: "Yes. With {stuckBusy} queries in progress each one takes about {stuckMs} ms, and the database serves about {stuckServed} per second: fewer than the {rps} a normal second brings.",
            es: "Eso. Con {stuckBusy} consultas en curso cada una tarda unos {stuckMs} ms, y la base atiende unas {stuckServed} por segundo: menos que las {rps} que trae un segundo normal.",
          },
        },
        {
          id: "down",
          text: { en: "It goes down and turns everything away.", es: "Se cae y rechaza todo." },
          why: {
            en: "It does not go down: it keeps serving, only fewer than arrive, about {stuckServed} per second.",
            es: "No se cae: sigue atendiendo, solo que menos de lo que llega, unas {stuckServed} por segundo.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "stuck",
      title: { en: "The peak is over, the database is not", es: "El pico pasó, la base no" },
      body: {
        en: "With {stuckBusy} queries in progress, each takes about {stuckMs} ms instead of {calmMs}. The database serves about {stuckServed} per second, fewer than the {rps} that arrive: its queue never empties, so it stays stuck. From second {afterS} on, {served0} % is served.",
        es: "Con {stuckBusy} consultas en curso, cada una tarda unos {stuckMs} ms en vez de {calmMs}. La base atiende unas {stuckServed} por segundo, menos que las {rps} que llegan: su cola nunca se vacía, así que sigue trabada. Desde el segundo {afterS}, se atiende el {served0} %.",
      },
      scene: { design: 0, from: 8, to: 35, play: true, focus: ["api", "db"] },
    },
    {
      kind: "slide", id: "primer-contention", primer: true,
      title: { en: "The piece: queries get in each other's way", es: "La pieza: las consultas se estorban" },
      body: {
        en: "Queries in progress compete for locks, for memory and for keeping each other consistent. With a few, it hardly shows. With many, each one more makes all of them slower, and past a point the database serves less. This one serves most with about {best} at once: about {bestRps} per second.",
        es: "Las consultas en curso compiten por bloqueos, por memoria y por mantenerse coherentes entre sí. Con pocas casi no se nota. Con muchas, cada una de más hace que todas tarden más, y pasado un punto la base atiende menos. Esta atiende más con unas {best} a la vez: unas {bestRps} por segundo.",
      },
      scene: { design: 0, from: 8, to: 35, bare: true, focus: ["db"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What helps?", es: "¿Qué ayuda?" },
      question: {
        en: "Tomorrow the peak comes again. What change helps?",
        es: "Mañana el pico se repite. ¿Qué cambio ayuda?",
      },
      choices: [
        {
          id: "more",
          text: { en: "Let the database serve more queries at once.", es: "Que la base atienda más consultas a la vez." },
          why: {
            en: "More at once is slower still: with {conc0} it is already past its best point, about {best}.",
            es: "Más a la vez es todavía más lento: con {conc0} ya está pasada de su mejor punto, unas {best}.",
          },
        },
        {
          id: "fewer", correct: true,
          text: { en: "Let it serve fewer at once, and let the rest wait in its queue.", es: "Que atienda menos a la vez, y que las demás esperen en su cola." },
          why: {
            en: "Yes. Near its best point each query is fast, so it serves more, and what does not fit waits a moment instead of slowing everyone down.",
            es: "Eso. Cerca de su mejor punto cada consulta es rápida, así que atiende más, y lo que no cabe espera un momento en vez de hacer más lentas a todas.",
          },
        },
        {
          id: "api",
          text: { en: "More API instances.", es: "Más instancias de la API." },
          why: {
            en: "More API slots send more queries to the database at once: the database is the one that is stuck.",
            es: "Más turnos en la API mandan más consultas a la vez a la base: la que está trabada es la base.",
          },
        },
      ],
      scene: { design: 0, from: 8, to: 35 },
    },
    {
      kind: "watch", id: "fixed",
      title: { en: "{conc1} queries at once", es: "{conc1} consultas a la vez" },
      body: {
        en: "During the peak the database serves about {fixedPeak} per second, and the rest waits in its queue. When the peak is over the queue empties and it is back to normal. {served1} % is served.",
        es: "Durante el pico la base atiende unas {fixedPeak} por segundo, y el resto espera en su cola. Cuando el pico termina, la cola se vacía y vuelve a lo normal. Se atiende el {served1} %.",
      },
      scene: { design: 1, from: 8, to: 35, play: true, focus: ["api", "db"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A database serves 900 queries per second with 20 at once, 700 with 50 and 400 with 100. 600 per second arrive. How many at once do you allow?",
        es: "Una base de datos atiende 900 consultas por segundo con 20 a la vez, 700 con 50 y 400 con 100. Llegan 600 por segundo. ¿Cuántas a la vez le permites?",
      },
      choices: [
        { id: "hundred", text: { en: "100: that way nobody waits", es: "100: así nadie espera" }, why: { en: "With 100 at once it serves 400, fewer than the 600 that arrive: it falls behind and stays there.", es: "Con 100 a la vez atiende 400, menos que las 600 que llegan: se atrasa y se queda ahí." } },
        { id: "twenty", correct: true, text: { en: "20: it serves most that way", es: "20: así atiende más" }, why: { en: "Yes: with 20 it serves 900, above the 600 that arrive, and a peak has room to wait in the queue.", es: "Eso: con 20 atiende 900, más que las 600 que llegan, y un pico tiene espacio para esperar en la cola." } },
        { id: "all", text: { en: "As many as arrive", es: "Todas las que lleguen" }, why: { en: "The more at once, the less it serves past 20: unlimited is the worst.", es: "Pasadas las 20, entre más a la vez, menos atiende: sin límite es lo peor." } },
      ],
      scene: { design: 1, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "More queries at once is not more capacity: the queries in progress get in each other's way.", es: "Más consultas a la vez no es más capacidad: las consultas en curso se estorban." },
        { en: "Past its best point, each query more makes a database serve less, and a peak can leave it stuck after the traffic is back to normal.", es: "Pasado su mejor punto, cada consulta de más hace que la base atienda menos, y un pico la puede dejar trabada aunque el tráfico vuelva a lo normal." },
        { en: "Limiting how many run at once, and letting the rest wait in a queue, keeps it at its best point.", es: "Limitar cuántas corren a la vez, y dejar que las demás esperen en cola, la mantiene en su mejor punto." },
      ],
      practice: "too-many-connections",
      scene: { design: 1, from: 0, to: 40 },
    },
  ],
};

/** The numbers lesson 16's text quotes, computed from its two runs (80 queries at once, then 16). */
export function poolFigures(lesson: Lesson, runs: RunResult[]) {
  const [many, few] = runs as [RunResult, RunResult];
  const db = lesson.designs[0]!.nodes.db!;
  const phases = lesson.designs[0]!.nodes.client!.phases as { fromUs: number; rps: number }[];
  const rps = phases[0]!.rps, peakRps = phases[1]!.rps;
  const peakFrom = phases[1]!.fromUs / S, peakTo = phases[2]!.fromUs / S, end = lesson.run.endS;
  const perS = (run: RunResult) => 1_000_000 / run.sampleUs;
  const tens = (x: number) => Math.round(x / 10) * 10;
  // Little's law: queries in progress over queries finished per second is how long each one took.
  const served = (run: RunResult, from: number, to: number) => avg(run, "db", from, to, (s) => s.received - s.rejected) * perS(run);
  const holdMs = (run: RunResult, from: number, to: number) => (avg(run, "db", from, to, (s) => s.busy) / served(run, from, to)) * 1000;
  // Its best point, as the design review finds it: the most queries served per second over the number at once.
  const best = Math.max(1, Math.floor(Math.sqrt((1 - CONTENTION) / COHERENCY)));
  const at = (k: number) => (k * 1_000_000) / (db.service.meanUs * (1 + CONTENTION * (k - 1) + COHERENCY * k * (k - 1)));
  // Five seconds after the peak, the database has settled where it stays.
  const afterS = peakTo + 5;
  return {
    rps, peakRps, peakFrom, peakS: peakTo - peakFrom,
    conc0: db.concurrency as number,
    conc1: lesson.designs[1]!.nodes.db!.concurrency as number,
    aloneMs: db.service.meanUs / 1000,
    calmBusy: Math.round(avg(many, "db", 1, peakFrom, (s) => s.busy)),
    calmMs: Math.round(holdMs(many, 1, peakFrom)),
    stuckBusy: Math.round(avg(many, "db", afterS, end, (s) => s.busy)),
    stuckMs: tens(holdMs(many, afterS, end)),
    stuckServed: tens(served(many, afterS, end)),
    afterS,
    served0: Math.round(servedShare(many, afterS, end) * 100),
    best,
    bestRps: tens(at(best)),
    fixedPeak: tens(served(few, peakFrom + 1, peakTo)),
    served1: Math.round(servedShare(few, 0, end) * 100),
  };
}
