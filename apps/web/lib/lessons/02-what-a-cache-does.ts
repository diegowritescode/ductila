/*
 * Lesson 2, "What does a cache do?": its designs, its script and the numbers its text quotes.
 * A shop's API reads from a database that serves fewer reads than arrive. Most reads ask
 * for the same popular items, so a cache in front of the database answers them; it starts empty.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

const READS = [{ fromUs: 0, rps: 500 }];
const shopDesign = (cache: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-2-${cache ? "cache" : "direct"}`, name: "Lesson 2",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: READS, policy: { timeoutUs: 1 * S } },
    api: { id: "api", name: "API", kind: "service", instances: 1, concurrency: 400, queueLimit: 200, service: { dist: "const", meanUs: 2000 } },
    ...(cache ? { cache: { id: "cache", name: "Cache", kind: "cache", instances: 1, concurrency: 200, queueLimit: 200, service: { dist: "const", meanUs: 1000 }, steadyHitRatio: 0.8, warmupUs: 10 * S } } : {}),
    db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 10, queueLimit: 50, service: { dist: "exp", meanUs: 30000, cv: 1 } },
  },
  edges: cache
    ? { e1: { id: "e1", from: "client", to: "api", mode: "sync" }, e2: { id: "e2", from: "api", to: "cache", mode: "sync", policy: { timeoutUs: 800_000 } }, e3: { id: "e3", from: "cache", to: "db", mode: "sync", policy: { timeoutUs: 700_000 } } }
    : { e1: { id: "e1", from: "client", to: "api", mode: "sync" }, e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 800_000 } } },
});

export const lesson: Lesson = {
  id: "what-a-cache-does",
  order: 2,
  title: { en: "What does a cache do?", es: "¿Qué hace una cache?" },
  summary: {
    en: "Watch a database fall short, a cache take most of its load, and what happens while the cache fills.",
    es: "Mira una base de datos quedarse corta, una cache quitarle casi toda la carga, y lo que pasa mientras la cache se llena.",
  },
  designs: [shopDesign(false), shopDesign(true)],
  designLabels: [{ en: "Without a cache", es: "Sin cache" }, { en: "With a cache", es: "Con cache" }],
  names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, cache: { en: "Cache", es: "Cache" }, db: { en: "Database", es: "Base de datos" } },
  layout: { client: { x: 0, y: 0 }, api: { x: 230, y: 0 }, cache: { x: 460, y: 0 }, db: { x: 690, y: 0 } },
  run: { seed: 7, endS: 30 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What does a cache do?", es: "¿Qué hace una cache?" },
      body: {
        en: "Most apps read far more than they write, and every read can end in a database, which is slow. In this lesson you watch a database fall short, a cache take most of its load, and what happens while the cache is still empty. It takes about five minutes.",
        es: "Casi todas las apps leen mucho más de lo que escriben, y cada lectura puede terminar en una base de datos, que es lenta. En esta lección ves una base de datos quedarse corta, una cache quitarle casi toda la carga, y lo que pasa mientras la cache sigue vacía. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-database", primer: true,
      title: { en: "The piece: the database", es: "La pieza: la base de datos" },
      body: {
        en: "The database keeps the data, here the shop's products. It serves up to {dbConcurrency} reads at once, and each takes it about {dbMs} ms: a ceiling of about {dbCapacity} reads per second. Like the API in lesson 1, reads that arrive while it is busy wait in a queue, here with room for {dbQueue}, and when the queue is full a new read is rejected. A bigger database is expensive and slow to get, so in this lesson it stays as it is.",
        es: "La base de datos guarda los datos, aquí los productos de la tienda. Atiende hasta {dbConcurrency} lecturas a la vez, y cada una le toma unos {dbMs} ms: un techo de unas {dbCapacity} lecturas por segundo. Como la API de la lección 1, las lecturas que llegan cuando está ocupada esperan en una cola, aquí con {dbQueue} puestos, y si la cola está llena la lectura nueva se rechaza. Una base de datos más grande es cara y tarda en llegar, así que en esta lección se queda como está.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["db"] },
    },
    {
      kind: "watch", id: "no-cache",
      title: { en: "Every read goes to the database", es: "Cada lectura va a la base de datos" },
      body: {
        en: "{reads} reads per second arrive, and the API sends each one to the database, which can do about {dbCapacity}. It works at 100 %, its queue is full ({dbQueue}) and it rejects about {rejected0} reads per second: only {served0} % is served. The API uses only {apiUtil0} % of what it can: the trouble is not there.",
        es: "Llegan {reads} lecturas por segundo, y la API manda cada una a la base de datos, que puede con unas {dbCapacity}. Trabaja al 100 %, su cola está llena ({dbQueue}) y rechaza unas {rejected0} lecturas por segundo: solo se atiende el {served0} %. La API usa apenas el {apiUtil0} % de lo que puede: el problema no está en ella.",
      },
      scene: { design: 0, from: 0, to: 10, play: true, focus: ["db"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What helps?", es: "¿Qué ayuda?" },
      question: {
        en: "Most reads ask for the same popular products: {hitIn10} of every 10 reads ask for something someone asked for a moment ago. The database cannot grow. Which change helps?",
        es: "Casi todas las lecturas piden los mismos productos populares: {hitIn10} de cada 10 piden algo que alguien pidió hace un momento. La base de datos no puede crecer. ¿Qué cambio ayuda?",
      },
      choices: [
        {
          id: "more-api",
          text: { en: "Two more instances of the API.", es: "Dos instancias más de la API." },
          why: {
            en: "The API is not what falls short: it uses {apiUtil0} %. With more instances, the same {reads} reads per second still reach the database.",
            es: "La API no es la que se queda corta: usa el {apiUtil0} %. Con más instancias, las mismas {reads} lecturas por segundo siguen llegando a la base de datos.",
          },
        },
        {
          id: "cache", correct: true,
          text: { en: "Keep the answers to repeated reads in memory, in front of the database: a cache.", es: "Guardar en memoria las respuestas a las lecturas repetidas, delante de la base de datos: una cache." },
          why: {
            en: "Yes. The cache answers the repeated reads, and only the other {missIn10} of every 10 reach the database: about {missRps} per second, well under its ceiling of {dbCapacity}.",
            es: "Eso. La cache responde las lecturas repetidas, y a la base de datos solo llegan las otras {missIn10} de cada 10: unas {missRps} por segundo, muy por debajo de su techo de {dbCapacity}.",
          },
        },
        {
          id: "bigger-queue",
          text: { en: "A bigger queue in the database, with room for 500.", es: "Una cola más grande en la base de datos, de 500 puestos." },
          why: {
            en: "It delays the rejections but does not prevent them: {reads} come in and about {dbCapacity} go out, so the queue keeps filling. And whoever waits in a long queue waits longer.",
            es: "Retrasa los rechazos, pero no los evita: entran {reads} y salen unas {dbCapacity}, así que la cola se sigue llenando. Y quien espera en una cola larga espera más.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "slide", id: "primer-cache", primer: true,
      title: { en: "The piece: the cache", es: "La pieza: la cache" },
      body: {
        en: "A cache keeps recent answers in memory. When a read finds its answer there, a hit, the cache answers in about {cacheMs} ms without going to the database. When it does not, a miss, the read goes on to the database, and the answer is kept for the next one. Once full, this cache hits {hitIn10} of every 10 reads: it does not keep everything.",
        es: "Una cache guarda en memoria las respuestas recientes. Cuando una lectura encuentra ahí su respuesta, un acierto, la cache responde en {cacheMs} ms, sin ir a la base de datos. Cuando no, un fallo, la lectura sigue a la base de datos, y la respuesta queda guardada para la próxima. Ya llena, esta cache acierta {hitIn10} de cada 10 lecturas: no lo guarda todo.",
      },
      scene: { design: 1, from: 0, to: 0, bare: true, focus: ["cache"] },
    },
    {
      kind: "predict", id: "predict-cold",
      title: { en: "The cache starts empty", es: "La cache arranca vacía" },
      question: {
        en: "The cache has just started, so it holds nothing yet. What happens in the first seconds?",
        es: "La cache acaba de arrancar, así que todavía no tiene nada guardado. ¿Qué pasa en los primeros segundos?",
      },
      choices: [
        {
          id: "fine",
          text: { en: "All is well from the first second: the cache is already there.", es: "Todo bien desde el primer segundo: la cache ya está ahí." },
          why: {
            en: "An empty cache has nothing to answer with: every read is a miss and goes on to the database.",
            es: "Una cache vacía no tiene con qué responder: cada lectura es un fallo y sigue a la base de datos.",
          },
        },
        {
          id: "cold", correct: true,
          text: { en: "The database gets almost all the traffic, with errors until the cache fills.", es: "La base de datos recibe casi todo el tráfico, con errores hasta que la cache se llena." },
          why: {
            en: "Yes. Empty, the cache misses almost every read; as it fills it hits more, and the database gets less and less.",
            es: "Eso. Vacía, la cache falla casi todas las lecturas; a medida que se llena acierta más, y la base de datos recibe cada vez menos.",
          },
        },
        {
          id: "cache-rejects",
          text: { en: "The cache rejects reads until it fills.", es: "La cache rechaza lecturas hasta que se llena." },
          why: {
            en: "A cache does not reject a read for being empty: it passes it on to the database. What falls short is the database.",
            es: "Una cache no rechaza una lectura por estar vacía: la deja pasar a la base de datos. La que se queda corta es la base de datos.",
          },
        },
      ],
      scene: { design: 1, from: 0, to: 0, bare: true },
    },
    {
      kind: "watch", id: "cold",
      title: { en: "While the cache fills", es: "Mientras la cache se llena" },
      body: {
        en: "At first the cache misses almost everything, and the database rejects reads as before. The cache takes about {warmupS} seconds to fill: each second it hits more and the database gets less. The errors stop after {coldS} seconds, once less than the database's ceiling reaches it. In those first {coldS} seconds, {coldServed} % is served.",
        es: "Al principio la cache falla casi todo, y la base de datos rechaza lecturas como antes. La cache tarda unos {warmupS} segundos en llenarse: cada segundo acierta más y a la base de datos le llega menos. Los errores paran a los {coldS} segundos, cuando ya le llega menos que su techo. En esos primeros {coldS} segundos se atiende el {coldServed} %.",
      },
      scene: { design: 1, from: 0, to: 10, play: true, focus: ["cache", "db"] },
    },
    {
      kind: "watch", id: "warm",
      title: { en: "With the cache full", es: "Con la cache llena" },
      body: {
        en: "Full, the cache answers {hitIn10} of every 10 reads. About {warmDbRps} reads per second reach the database, which works at {warmDbUtil} %, and {warmServed} % is served. The database is the same: what changed is how much reaches it.",
        es: "Llena, la cache responde {hitIn10} de cada 10 lecturas. A la base de datos le llegan unas {warmDbRps} lecturas por segundo, trabaja al {warmDbUtil} %, y se atiende el {warmServed} %. La base de datos es la misma: lo que cambió es cuánto le llega.",
      },
      scene: { design: 1, from: 10, to: 30, play: true, focus: ["db"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "Another database serves up to 200 reads per second, and 500 per second arrive. A cache in front of it, once full, hits 7 of every 10 reads. How many reads per second reach the database?",
        es: "Otra base de datos atiende hasta 200 lecturas por segundo, y llegan 500 por segundo. Le ponen delante una cache que, ya llena, acierta 7 de cada 10. ¿Cuántas lecturas por segundo llegan a la base de datos?",
      },
      choices: [
        { id: "miss", correct: true, text: { en: "150", es: "150" }, why: { en: "Yes: only the misses reach it, 3 of every 10. That is 150 per second, under its ceiling of 200.", es: "Eso: solo le llegan los fallos, 3 de cada 10. Son 150 por segundo, menos que su techo de 200." } },
        { id: "hits", text: { en: "350", es: "350" }, why: { en: "350 are the hits: the cache answers those. What reaches the database are the misses, 3 of every 10: 150.", es: "350 son los aciertos: esas las responde la cache. A la base de datos le llegan los fallos, 3 de cada 10: 150." } },
        { id: "all", text: { en: "500", es: "500" }, why: { en: "That is without a cache, or with one that has just started. Full, only the misses reach it: 150.", es: "Eso pasa sin cache, o con una que acaba de arrancar. Ya llena, solo le llegan los fallos: 150." } },
      ],
      scene: { design: 1, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A cache answers repeated reads; only the misses reach the database.", es: "Una cache responde las lecturas repetidas; a la base de datos solo le llegan los fallos." },
        { en: "It helps as much as reads repeat. With reads that never repeat, it takes almost no load.", es: "Ayuda tanto como se repitan las lecturas. Si nunca se repiten, casi no quita carga." },
        { en: "It starts empty: until it fills, the database gets all the traffic. Remember that when a cache restarts.", es: "Arranca vacía: hasta que se llena, la base de datos recibe todo el tráfico. Recuérdalo cuando una cache se reinicie." },
      ],
      practice: "read-cache",
      scene: { design: 1, from: 0, to: 30 },
    },
  ],
};

/** The numbers lesson 2's text quotes, computed from its two runs (without a cache, with one). */
export function cacheFigures(lesson: Lesson, runs: RunResult[]) {
  const [direct, cached] = runs as [RunResult, RunResult];
  const node = (d: number, id: string) => lesson.designs[d]!.nodes[id]!;
  const db = node(0, "db"), cache = node(1, "cache"), client = node(0, "client");
  const reads = (client.phases as { rps: number }[])[0]!.rps;
  const hit = cache.steadyHitRatio as number;
  const perS = (run: RunResult) => 1_000_000 / run.sampleUs;
  const tens = (x: number) => Math.round(x / 10) * 10;
  // The last second that had errors while the cache was filling, counted from the start.
  const perW = 1_000_000 / cached.windowUs;
  const filling = cached.windows.slice(0, Math.round((cache.warmupUs as number) / cached.windowUs));
  const lastError = filling.map((w) => w.failed > 0).lastIndexOf(true);
  return {
    reads,
    dbConcurrency: db.concurrency,
    dbMs: db.service.meanUs / 1000,
    dbQueue: db.queueLimit,
    dbCapacity: Math.round((db.instances * db.concurrency * 1_000_000) / db.service.meanUs),
    cacheMs: cache.service.meanUs / 1000,
    hitIn10: Math.round(hit * 10),
    missIn10: Math.round((1 - hit) * 10),
    missRps: Math.round(reads * (1 - hit)),
    warmupS: (cache.warmupUs as number) / 1_000_000,
    rejected0: tens(avg(direct, "db", 5, lesson.run.endS, (s) => s.rejected) * perS(direct)),
    served0: Math.round(servedShare(direct, 5, lesson.run.endS) * 100),
    apiUtil0: Math.round(avg(direct, "api", 5, lesson.run.endS, (s) => s.busy / s.servers) * 100),
    coldS: Math.round((lastError + 1) / perW),
    coldServed: Math.round(servedShare(cached, 0, (lastError + 1) / perW) * 100),
    warmDbRps: tens(avg(cached, "db", 15, lesson.run.endS, (s) => s.received) * perS(cached)),
    warmDbUtil: Math.round(avg(cached, "db", 15, lesson.run.endS, (s) => s.busy / s.servers) * 100),
    warmServed: Math.round(servedShare(cached, 15, lesson.run.endS) * 100),
  };
}
