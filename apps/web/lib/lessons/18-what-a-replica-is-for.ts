/*
 * Lesson 18, "What is a read replica for?": its designs, its script and the numbers its text quotes.
 * An API in front of a database where nine of every ten queries only read. A peak brings more than the database
 * serves. One read replica takes every read off it, but the reads alone are more than one copy serves; with two,
 * the reads are shared and everything is served. Writes stay on the main copy all along.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

/** The share of queries that only read. */
const READS = 0.9;
const replicaDesign = (replicas: number): ModelDoc => ({
  schemaVersion: 1, id: `lesson-18-${replicas}`, name: "Lesson 18",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 500 }, { fromUs: 10 * S, rps: 1500 }], policy: { timeoutUs: 2 * S } },
    api: { id: "api", name: "API", kind: "service", instances: 2, concurrency: 100, queueLimit: 200, service: { dist: "lognormal", meanUs: 2_000, cv: 0.5 } },
    db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 10, queueLimit: 100, service: { dist: "lognormal", meanUs: 10_000, cv: 0.5 }, readReplicas: replicas, readRatio: READS },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "api", mode: "sync" },
    e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 1 * S } },
  },
});

export const lesson: Lesson = {
  id: "what-a-replica-is-for",
  order: 18,
  title: { en: "What is a read replica for?", es: "¿Para qué sirve una réplica de lectura?" },
  summary: {
    en: "Watch a database that mostly reads fall behind at a peak, and how copies that only answer reads take the load off it, and where they stop helping.",
    es: "Mira una base de datos que casi solo lee quedarse corta en un pico, cómo unas copias que solo responden lecturas le quitan la carga, y dónde dejan de ayudar.",
  },
  designs: [replicaDesign(0), replicaDesign(1), replicaDesign(2)],
  designLabels: [{ en: "No replicas", es: "Sin réplicas" }, { en: "1 read replica", es: "1 réplica de lectura" }, { en: "2 read replicas", es: "2 réplicas de lectura" }],
  names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, db: { en: "Database", es: "Base de datos" } },
  layout: { client: { x: 0, y: 0 }, api: { x: 280, y: 0 }, db: { x: 560, y: 0 } },
  run: { seed: 7, endS: 30 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What is a read replica for?", es: "¿Para qué sirve una réplica de lectura?" },
      body: {
        en: "Most of what an app asks its database only reads: a search, a product page, a seat map. In this lesson you watch a database that cannot get any bigger fall behind at a peak, and the copies that take the reads off it. It takes about five minutes.",
        es: "Casi todo lo que una app le pide a su base de datos solo lee: una búsqueda, la página de un producto, un mapa de puestos. En esta lección ves una base de datos que ya no puede crecer quedarse corta en un pico, y las copias que le quitan las lecturas. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-reads", primer: true,
      title: { en: "The piece: reads and writes", es: "La pieza: lecturas y escrituras" },
      body: {
        en: "Of every 10 queries to this database, {readsOf10} only read, like a search, and {writesOf10} writes, like a purchase. The database serves {conc} queries at once, about {ownMs} ms each: about {capRps} per second.",
        es: "De cada 10 consultas a esta base de datos, {readsOf10} solo leen, como una búsqueda, y {writesOf10} escribe, como una compra. La base atiende {conc} consultas a la vez, de unos {ownMs} ms cada una: unas {capRps} por segundo.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["db"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "A normal day", es: "Un día normal" },
      body: {
        en: "{rps} requests per second arrive, and the database serves them all. It is busy about {calmUse} % of the time.",
        es: "Llegan {rps} solicitudes por segundo, y la base las atiende todas. Está ocupada cerca del {calmUse} % del tiempo.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "watch", id: "full",
      title: { en: "The peak", es: "El pico" },
      body: {
        en: "At second {peakFrom}, {peakRps} requests per second arrive. The database serves about {served0} per second and turns away about {rejected0}, reads and writes alike: from then on, {share0} % is served. It cannot get bigger: it is already on the largest machine.",
        es: "En el segundo {peakFrom} llegan {peakRps} solicitudes por segundo. La base atiende unas {served0} por segundo y rechaza unas {rejected0}, lecturas y escrituras por igual: desde ahí se atiende el {share0} %. No puede crecer: ya está en la máquina más grande.",
      },
      scene: { design: 0, from: 8, to: 30, play: true, focus: ["db"] },
    },
    {
      kind: "slide", id: "primer-replica", primer: true,
      title: { en: "The piece: a read replica", es: "La pieza: una réplica de lectura" },
      body: {
        en: "A read replica is a copy of the database that only answers reads. The main copy takes every write and passes it on to its replicas. The reads are shared among the replicas; the writes stay on the main copy. Each replica is as big as the main copy: {conc} at once, about {capRps} per second.",
        es: "Una réplica de lectura es una copia de la base que solo responde lecturas. La copia principal recibe todas las escrituras y se las pasa a sus réplicas. Las lecturas se reparten entre las réplicas; las escrituras se quedan en la principal. Cada réplica es tan grande como la principal: {conc} a la vez, unas {capRps} por segundo.",
      },
      scene: { design: 1, from: 0, to: 0, bare: true, focus: ["db"] },
    },
    {
      kind: "predict", id: "predict-one",
      title: { en: "One replica", es: "Una réplica" },
      question: {
        en: "You give the database one read replica. Does it hold the {peakRps} requests per second?",
        es: "Le pones a la base una réplica de lectura. ¿Aguanta las {peakRps} solicitudes por segundo?",
      },
      choices: [
        {
          id: "both",
          text: { en: "Yes: between the two copies they serve {twoCaps}.", es: "Sí: entre las dos copias atienden {twoCaps}." },
          why: {
            en: "The replica gets every read, {peakReads} per second, and serves about {capRps}. The main copy keeps only the {peakWrites} writes, and its spare room does not help the reads.",
            es: "La réplica recibe todas las lecturas, {peakReads} por segundo, y atiende unas {capRps}. La principal se queda solo con las {peakWrites} escrituras, y lo que le sobra no ayuda a las lecturas.",
          },
        },
        {
          id: "reads", correct: true,
          text: { en: "No: the reads alone are more than one replica serves.", es: "No: las lecturas solas son más de lo que atiende una réplica." },
          why: {
            en: "Yes. {peakReads} reads per second go to the replica, which serves about {capRps}. The main copy has only {peakWrites} writes.",
            es: "Eso. A la réplica le llegan {peakReads} lecturas por segundo, y atiende unas {capRps}. La principal solo tiene {peakWrites} escrituras.",
          },
        },
        {
          id: "writes",
          text: { en: "No: the writes fill the main copy.", es: "No: las escrituras llenan la principal." },
          why: {
            en: "The writes are only {peakWrites} per second, and the main copy serves {capRps}. It is the reads that fill the replica.",
            es: "Las escrituras son solo {peakWrites} por segundo, y la principal atiende {capRps}. Las que llenan la réplica son las lecturas.",
          },
        },
      ],
      scene: { design: 1, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "one",
      title: { en: "1 read replica", es: "1 réplica de lectura" },
      body: {
        en: "The main copy serves the {peakWrites} writes per second with room to spare. The replica gets {peakReads} reads per second and turns away about {rejected1}: from second {peakFrom}, {share1} % is served.",
        es: "La principal atiende las {peakWrites} escrituras por segundo con espacio de sobra. La réplica recibe {peakReads} lecturas por segundo y rechaza unas {rejected1}: desde el segundo {peakFrom} se atiende el {share1} %.",
      },
      scene: { design: 1, from: 8, to: 30, play: true, focus: ["db"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "How many?", es: "¿Cuántas?" },
      question: {
        en: "How many read replicas does the peak need?",
        es: "¿Cuántas réplicas de lectura necesita el pico?",
      },
      choices: [
        {
          id: "two", correct: true,
          text: { en: "2", es: "2" },
          why: {
            en: "Yes: {peakReads} reads shared between 2 replicas is about {perReplica2} each, under the {capRps} each one serves.",
            es: "Eso: {peakReads} lecturas repartidas entre 2 réplicas son unas {perReplica2} para cada una, menos de las {capRps} que atiende cada una.",
          },
        },
        {
          id: "four",
          text: { en: "4, to be safe", es: "4, por si acaso" },
          why: {
            en: "2 already serve {twoCaps} reads per second, more than the {peakReads} that arrive. 4 also hold, at twice the cost.",
            es: "2 ya atienden {twoCaps} lecturas por segundo, más que las {peakReads} que llegan. 4 también aguantan, al doble de costo.",
          },
        },
        {
          id: "api",
          text: { en: "None: more API instances", es: "Ninguna: más instancias de la API" },
          why: {
            en: "The API is not the one turning requests away: the database is.",
            es: "La que rechaza no es la API: es la base de datos.",
          },
        },
      ],
      scene: { design: 1, from: 8, to: 30 },
    },
    {
      kind: "watch", id: "two",
      title: { en: "2 read replicas", es: "2 réplicas de lectura" },
      body: {
        en: "Each replica gets about {perReplica2} reads per second and serves them, and the main copy keeps the writes. {share2} % is served.",
        es: "Cada réplica recibe unas {perReplica2} lecturas por segundo y las atiende, y la principal se queda con las escrituras. Se atiende el {share2} %.",
      },
      scene: { design: 2, from: 8, to: 30, play: true, focus: ["db"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A database serves 1,000 queries per second, and each of its replicas as many. 4,000 arrive, and 3 of every 10 write. How many read replicas does it need?",
        es: "Una base de datos atiende 1.000 consultas por segundo, y cada réplica suya otras tantas. Llegan 4.000, y 3 de cada 10 escriben. ¿Cuántas réplicas de lectura necesita?",
      },
      choices: [
        { id: "three", text: { en: "3, for the 2,800 reads", es: "3, para las 2.800 lecturas" }, why: { en: "The reads fit in 3, but the 1,200 writes all go to the main copy, which serves 1,000: it still turns writes away.", es: "Las lecturas caben en 3, pero las 1.200 escrituras van todas a la principal, que atiende 1.000: sigue rechazando escrituras." } },
        { id: "none", correct: true, text: { en: "Replicas alone do not solve it: the writes fill the main copy", es: "Las réplicas solas no lo resuelven: las escrituras llenan la principal" }, why: { en: "Yes: 1,200 writes per second go to the main copy, which serves 1,000. Replicas take reads, never writes.", es: "Eso: 1.200 escrituras por segundo van a la principal, que atiende 1.000. Las réplicas toman lecturas, nunca escrituras." } },
        { id: "four", text: { en: "4, for all 4,000", es: "4, para las 4.000" }, why: { en: "Writes never go to a replica: the 1,200 writes stay on the main copy, which serves 1,000.", es: "Las escrituras nunca van a una réplica: las 1.200 se quedan en la principal, que atiende 1.000." } },
      ],
      scene: { design: 2, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A read replica is a copy of the database that answers reads. Writes stay on the main copy, which passes them on.", es: "Una réplica de lectura es una copia de la base que responde lecturas. Las escrituras se quedan en la principal, que se las pasa." },
        { en: "Each replica serves as much as the main copy: the reads of the peak say how many you need.", es: "Cada réplica atiende lo mismo que la principal: las lecturas del pico dicen cuántas necesitas." },
        { en: "Replicas do not help with writes, and a real replica goes a moment behind: a read may see data a moment old.", es: "Las réplicas no ayudan con las escrituras, y una réplica real va un momento atrás: una lectura puede ver datos de hace un momento." },
      ],
      practice: "read-replicas",
      scene: { design: 2, from: 0, to: 30 },
    },
  ],
};

/** The numbers lesson 18's text quotes, computed from its three runs (no replicas, one, two). */
export function replicaFigures(lesson: Lesson, runs: RunResult[]) {
  const [none, one, two] = runs as [RunResult, RunResult, RunResult];
  const db = lesson.designs[0]!.nodes.db!;
  const phases = lesson.designs[0]!.nodes.client!.phases as { fromUs: number; rps: number }[];
  const rps = phases[0]!.rps, peakRps = phases[1]!.rps, peakFrom = phases[1]!.fromUs / S, end = lesson.run.endS;
  const perS = (run: RunResult) => 1_000_000 / run.sampleUs;
  const tens = (x: number) => Math.round(x / 10) * 10;
  const conc = db.concurrency as number, ownMs = db.service.meanUs / 1000;
  const capRps = Math.round((conc * 1000) / ownMs);
  const peakReads = Math.round(peakRps * READS);
  // A second into the peak, the database has filled and settled where it stays.
  const from = peakFrom + 1;
  return {
    rps, peakRps, peakFrom, conc, ownMs, capRps,
    readsOf10: Math.round(READS * 10), writesOf10: 10 - Math.round(READS * 10),
    calmUse: Math.round(avg(none, "db", 1, peakFrom, (s) => s.busy / s.servers) * 100),
    served0: tens(avg(none, "db", from, end, (s) => s.received - s.rejected) * perS(none)),
    rejected0: tens(avg(none, "db", from, end, (s) => s.rejected) * perS(none)),
    share0: Math.round(servedShare(none, peakFrom, end) * 100),
    peakReads, peakWrites: peakRps - peakReads, twoCaps: 2 * capRps,
    rejected1: tens(avg(one, "db", from, end, (s) => s.rejected) * perS(one)),
    share1: Math.round(servedShare(one, peakFrom, end) * 100),
    perReplica2: Math.round(peakReads / 2),
    share2: Math.round(servedShare(two, 0, end) * 100),
  };
}
