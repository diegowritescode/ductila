/*
 * Lesson 9, "Why does a queue fill up?": its designs, its script and the numbers its text quotes.
 * Orders go to a queue and a worker processes them. The checkout answers at once and nothing fails
 * on screen, but more arrives each second than the worker finishes: the backlog grows until the
 * queue is full, and from then on orders are lost. A second worker fixes it; a longer queue only
 * delays it.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, servedShare, type Lesson } from "./model.ts";

const backlogDesign = (workers: number): ModelDoc => ({
  schemaVersion: 1, id: `lesson-9-${workers}`, name: "Lesson 9",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 150 }], policy: { timeoutUs: 1 * S } },
    api: { id: "api", name: "API", kind: "service", instances: 1, concurrency: 300, queueLimit: 300, service: { dist: "const", meanUs: 2000 } },
    q: { id: "q", name: "Orders", kind: "queue", capacityMessages: 2000 },
    worker: { id: "worker", name: "Worker", kind: "worker", instances: workers, concurrency: 10, queueLimit: 0, service: { dist: "const", meanUs: 100_000 } },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "api", mode: "sync" },
    e2: { id: "e2", from: "api", to: "q", mode: "async" },
    e3: { id: "e3", from: "q", to: "worker", mode: "async" },
  },
});

export const lesson: Lesson = {
  id: "why-a-queue-fills",
  order: 9,
  title: { en: "Why does a queue fill up?", es: "¿Por qué se llena una cola?" },
  summary: {
    en: "Watch a queue hide a worker that falls behind until it is full and orders start to vanish, and the change that fixes it.",
    es: "Mira una cola esconder a un worker que se atrasa, hasta que se llena y empiezan a desaparecer pedidos, y el cambio que lo arregla.",
  },
  designs: [backlogDesign(1), backlogDesign(2)],
  designLabels: [{ en: "One worker", es: "Un worker" }, { en: "Two workers", es: "Dos workers" }],
  names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, q: { en: "Orders", es: "Pedidos" }, worker: { en: "Worker", es: "Worker" } },
  layout: { client: { x: 0, y: 0 }, api: { x: 230, y: 0 }, q: { x: 460, y: 0 }, worker: { x: 690, y: 0 } },
  run: { seed: 7, endS: 70 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "Why does a queue fill up?", es: "¿Por qué se llena una cola?" },
      body: {
        en: "A queue lets a shop answer at once and do the slow work later. In this lesson you watch a queue hide a problem for a while, the moment it stops hiding it, and the change that solves it. It takes about five minutes.",
        es: "Una cola deja que una tienda responda enseguida y haga después el trabajo lento. En esta lección ves una cola esconder un problema un rato, el momento en que deja de esconderlo, y el cambio que lo resuelve. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-worker", primer: true,
      title: { en: "The piece: a worker", es: "La pieza: un worker" },
      body: {
        en: "A worker takes messages from a queue and processes them at its own pace, without anyone waiting for it. This one handles {workerConcurrency} orders at once, {workerMs} ms each: {workerRate} per second.",
        es: "Un worker toma mensajes de una cola y los procesa a su ritmo, sin que nadie lo espere. Este procesa {workerConcurrency} pedidos a la vez, de {workerMs} ms cada uno: {workerRate} por segundo.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["q", "worker"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "Nothing fails on screen", es: "En pantalla, nada falla" },
      body: {
        en: "{rps} orders per second arrive. The API leaves each one in the queue and answers at once: {served0} % is served. The worker finishes {workerRate} per second, so the queue grows by {growth} every second.",
        es: "Llegan {rps} pedidos por segundo. La API deja cada uno en la cola y responde enseguida: se atiende el {served0} %. El worker termina {workerRate} por segundo, así que la cola crece {growth} cada segundo.",
      },
      scene: { design: 0, from: 0, to: 20, play: true },
    },
    {
      kind: "predict", id: "predict-fill",
      title: { en: "When is it full?", es: "¿Cuándo se llena?" },
      question: {
        en: "The queue grows by {growth} orders per second and has room for {queueCap}. When is it full?",
        es: "La cola crece {growth} pedidos por segundo y tiene lugar para {queueCap}. ¿Cuándo se llena?",
      },
      choices: [
        {
          id: "never",
          text: { en: "Never: the worker keeps emptying it.", es: "Nunca: el worker la va vaciando." },
          why: {
            en: "It empties {workerRate} per second while {rps} come in: it falls behind by {growth} every second, without end.",
            es: "Vacía {workerRate} por segundo mientras entran {rps}: se atrasa {growth} cada segundo, sin fin.",
          },
        },
        {
          id: "forty", correct: true,
          text: { en: "After about {fillS} seconds.", es: "A los {fillS} segundos, más o menos." },
          why: {
            en: "Yes: {queueCap} ÷ {growth} = {fillS} seconds.",
            es: "Eso: {queueCap} ÷ {growth} = {fillS} segundos.",
          },
        },
        {
          id: "thirteen",
          text: { en: "After about {wrongS} seconds.", es: "A los {wrongS} segundos, más o menos." },
          why: {
            en: "That divides by the {rps} that arrive, but the worker takes {workerRate} of them away: it fills at {growth} per second, {queueCap} ÷ {growth} = {fillS} seconds.",
            es: "Eso divide por los {rps} que llegan, pero el worker se lleva {workerRate}: se llena a {growth} por segundo, {queueCap} ÷ {growth} = {fillS} segundos.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 20 },
    },
    {
      kind: "watch", id: "full",
      title: { en: "Orders vanish", es: "Desaparecen pedidos" },
      body: {
        en: "At second {fullAt} the queue is full. From then on it turns away about {lostRps} orders per second, {lost} by second {endS}, and the client still sees {served0} % served: the checkout answered, and the order never arrives.",
        es: "En el segundo {fullAt} la cola se llena. Desde ahí rechaza unos {lostRps} pedidos por segundo, {lost} hasta el segundo {endS}, y el cliente sigue viendo el {served0} % atendido: el checkout respondió, y el pedido nunca llega.",
      },
      scene: { design: 0, from: 20, to: 70, play: true, focus: ["q", "worker"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What fixes it?", es: "¿Qué lo arregla?" },
      question: {
        en: "Which change stops orders from being lost?",
        es: "¿Qué cambio hace que no se pierdan pedidos?",
      },
      choices: [
        {
          id: "bigger",
          text: { en: "A queue twice as big.", es: "Una cola del doble." },
          why: {
            en: "It would fill after {bigFillS} seconds instead of {fillS}: the same excess, later.",
            es: "Se llenaría a los {bigFillS} segundos en vez de a los {fillS}: el mismo exceso, más tarde.",
          },
        },
        {
          id: "worker", correct: true,
          text: { en: "A second worker.", es: "Un segundo worker." },
          why: {
            en: "Yes. Two workers finish {workerRate2} per second, more than the {rps} that arrive: the queue no longer grows.",
            es: "Eso. Dos workers terminan {workerRate2} por segundo, más que los {rps} que llegan: la cola deja de crecer.",
          },
        },
        {
          id: "api",
          text: { en: "A faster API.", es: "Una API más rápida." },
          why: {
            en: "The API already answers everything; it would put orders in the queue just as fast. The excess is on the side that consumes.",
            es: "La API ya responde todo; dejaría los pedidos en la cola igual de rápido. El exceso está del lado que consume.",
          },
        },
      ],
      scene: { design: 0, from: 20, to: 70 },
    },
    {
      kind: "watch", id: "fixed",
      title: { en: "Two workers", es: "Dos workers" },
      body: {
        en: "Two workers finish up to {workerRate2} per second. The queue stays almost empty, at most {maxQueued1} orders, and none is lost.",
        es: "Dos workers terminan hasta {workerRate2} por segundo. La cola queda casi vacía, con {maxQueued1} pedidos como mucho, y no se pierde ninguno.",
      },
      scene: { design: 1, from: 0, to: 70, play: true, focus: ["q", "worker"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "1,000 messages per second arrive and the workers finish 900. The queue has room for 360,000. When is it full?",
        es: "Llegan 1.000 mensajes por segundo y los workers terminan 900. La cola tiene lugar para 360.000. ¿Cuándo se llena?",
      },
      choices: [
        { id: "never", text: { en: "Never: it is huge", es: "Nunca: es enorme" }, why: { en: "Huge only delays it: it grows by 100 per second, and 360,000 ÷ 100 = 3,600 seconds.", es: "Enorme solo lo retrasa: crece 100 por segundo, y 360.000 ÷ 100 = 3.600 segundos." } },
        { id: "hour", correct: true, text: { en: "In about an hour", es: "En más o menos una hora" }, why: { en: "Yes: it grows by 1,000 − 900 = 100 per second, and 360,000 ÷ 100 = 3,600 seconds, one hour. A quiet hour, then lost messages.", es: "Eso: crece 1.000 − 900 = 100 por segundo, y 360.000 ÷ 100 = 3.600 segundos, una hora. Una hora tranquila, y después mensajes perdidos." } },
        { id: "six", text: { en: "In 6 minutes", es: "En 6 minutos" }, why: { en: "That divides by the 1,000 that arrive. It grows by what is left after the workers: 100 per second, one hour.", es: "Eso divide por los 1.000 que llegan. Crece lo que sobra después de los workers: 100 por segundo, una hora." } },
      ],
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A queue absorbs a spike, not an excess that lasts.", es: "Una cola absorbe un pico, no un exceso que dura." },
        { en: "If what consumes is slower than what produces, the backlog grows until the queue is full, and then messages are lost, with nothing failing on screen.", es: "Si lo que consume es más lento que lo que produce, el atraso crece hasta llenar la cola, y entonces se pierden mensajes, sin que nada falle en pantalla." },
        { en: "Compare what comes in with what goes out each second: the fix is on the side that consumes.", es: "Compara lo que entra con lo que sale por segundo: el arreglo está del lado que consume." },
      ],
      practice: "endless-backlog",
      scene: { design: 1, from: 0, to: 70 },
    },
  ],
};

/** The numbers lesson 9's text quotes, computed from its two runs (one worker, two workers). */
export function backlogFigures(lesson: Lesson, runs: RunResult[]) {
  const [one, two] = runs as [RunResult, RunResult];
  const worker = lesson.designs[0]!.nodes.worker!;
  const queueCap = lesson.designs[0]!.nodes.q!.capacityMessages as number;
  const rps = (lesson.designs[0]!.nodes.client!.phases as { rps: number }[])[0]!.rps;
  const rate = (workers: number) => Math.round((workers * worker.concurrency * 1_000_000) / worker.service.meanUs);
  const growth = rps - rate(worker.instances);
  const q = one.nodes.findIndex((n) => n.id === "q");
  const full = one.samples.findIndex((row) => row[q]!.rejected > 0);
  const end = lesson.run.endS;
  const tens = (x: number) => Math.round(x / 10) * 10;
  const perS = 1_000_000 / one.sampleUs;
  return {
    rps,
    workerConcurrency: worker.concurrency as number,
    workerMs: worker.service.meanUs / 1000,
    workerRate: rate(worker.instances),
    growth,
    queueCap,
    fillS: queueCap / growth,
    wrongS: Math.round(queueCap / rps),
    bigFillS: (2 * queueCap) / growth,
    served0: Math.round(servedShare(one, 1, end) * 100),
    fullAt: Math.round(full / perS),
    // Turned away per tick, times ticks per second, from a second after it is full.
    lostRps: tens((one.samples.slice(full + perS).reduce((s, row) => s + row[q]!.rejected, 0) / (one.samples.length - full - perS)) * perS),
    lost: one.nodes[q]!.rejected,
    endS: end,
    workerRate2: rate(lesson.designs[1]!.nodes.worker!.instances),
    maxQueued1: Math.max(...two.samples.map((row) => row[two.nodes.findIndex((n) => n.id === "q")]!.queued)),
    lost1: two.nodes[two.nodes.findIndex((n) => n.id === "q")]!.rejected,
  };
}
