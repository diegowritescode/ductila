/*
 * Lesson 7, "Why does autoscaling arrive late?": its designs, its script and the numbers its text quotes.
 * A launch outgrows two instances. An autoscaler adds more, but only after it notices the load
 * and the new instances start: the window before is served as without it.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

const launchDesign = (autoscale: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-7-${autoscale ? "autoscaled" : "fixed"}`, name: "Lesson 7",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 100 }, { fromUs: 10 * S, rps: 500 }], policy: { timeoutUs: 1 * S } },
    api: {
      id: "api", name: "API", kind: "service", instances: 2, concurrency: 10, queueLimit: 300, service: { dist: "lognormal", meanUs: 50_000, cv: 0.5 },
      ...(autoscale ? { autoscale: { min: 2, max: 6, targetUtilization: 0.7, provisionUs: 5 * S } } : {}),
    },
  },
  edges: { e1: { id: "e1", from: "client", to: "api", mode: "sync" } },
});

export const lesson: Lesson = {
  id: "why-scaling-lags",
  order: 7,
  title: { en: "Why does autoscaling arrive late?", es: "¿Por qué el autoescalado llega tarde?" },
  summary: {
    en: "Watch a launch outgrow two instances, and an autoscaler add more, only once the overload has started.",
    es: "Mira un lanzamiento superar a dos instancias, y un autoescalador agregar más, pero recién cuando la sobrecarga ya empezó.",
  },
  designs: [launchDesign(false), launchDesign(true)],
  designLabels: [{ en: "Two instances", es: "Dos instancias" }, { en: "Autoscaling, 2 to 6", es: "Autoescalado, de 2 a 6" }],
  names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" } },
  layout: { client: { x: 0, y: 0 }, api: { x: 300, y: 0 } },
  run: { seed: 7, endS: 40 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "Why does autoscaling arrive late?", es: "¿Por qué el autoescalado llega tarde?" },
      body: {
        en: "A service that grows by itself when traffic rises sounds like the end of overload. In this lesson you watch a launch outgrow an API, and what an autoscaler does about it, and when. It takes about five minutes.",
        es: "Un servicio que crece solo cuando sube el tráfico suena al fin de la sobrecarga. En esta lección ves un lanzamiento superar a una API, y qué hace un autoescalador, y cuándo. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "Before the launch", es: "Antes del lanzamiento" },
      body: {
        en: "{calmRps} requests per second arrive. The API runs {instances} instances that together serve about {capacity} per second: it uses {calmUtil} % of that.",
        es: "Llegan {calmRps} pedidos por segundo. La API corre {instances} instancias que juntas atienden unos {capacity} por segundo: usa el {calmUtil} %.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-launch",
      title: { en: "The launch", es: "El lanzamiento" },
      question: {
        en: "At second {launchFrom} a launch takes traffic to {launchRps} requests per second, and it stays there. The API still serves {capacity}, with a queue of {queue} places. How much is served?",
        es: "En el segundo {launchFrom} un lanzamiento lleva el tráfico a {launchRps} pedidos por segundo, y ahí se queda. La API sigue atendiendo {capacity}, con una cola de {queue} puestos. ¿Cuánto se atiende?",
      },
      choices: [
        {
          id: "nothing",
          text: { en: "Almost nothing: the queue fills and everything waits too long.", es: "Casi nada: la cola se llena y todo espera demasiado." },
          why: {
            en: "This queue is short: full, it takes {queueWaitS} s to get through, less than the second the client waits. What gets in comes out in time; what does not fit is turned away at once.",
            es: "Esta cola es corta: llena, se pasa en {queueWaitS} s, menos que el segundo que espera el cliente. Lo que entra sale a tiempo; lo que no cabe se rechaza al instante.",
          },
        },
        {
          id: "most", correct: true,
          text: { en: "About {capacity} of every {launchRps}: {fixedServed} %.", es: "Unos {capacity} de cada {launchRps}: el {fixedServed} %." },
          why: {
            en: "Yes. The API serves what it can, {capacity} per second, and its full queue takes {queueWaitS} s, less than the second the client waits. What does not fit is turned away at once.",
            es: "Eso. La API atiende lo que puede, {capacity} por segundo, y su cola llena se pasa en {queueWaitS} s, menos que el segundo que espera el cliente. Lo que no cabe se rechaza al instante.",
          },
        },
        {
          id: "all",
          text: { en: "Everything, only slower.", es: "Todo, solo que más lento." },
          why: {
            en: "{launchRps} come in and {capacity} go out: the queue fills in a few seconds, and from then on the excess is turned away.",
            es: "Entran {launchRps} y salen {capacity}: la cola se llena en unos segundos, y desde ahí se rechaza lo que sobra.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "launch",
      title: { en: "A fixed ceiling", es: "Un techo fijo" },
      body: {
        en: "The queue fills and from then on about {rejectedRps} requests per second are turned away. {fixedServed} % is served, and it stays so for as long as the launch lasts: two instances give no more.",
        es: "La cola se llena y desde ahí se rechazan unos {rejectedRps} pedidos por segundo. Se atiende el {fixedServed} %, y así sigue mientras dure el lanzamiento: dos instancias no dan más.",
      },
      scene: { design: 0, from: 8, to: 30, play: true, focus: ["api"] },
    },
    {
      kind: "slide", id: "primer-autoscale", primer: true,
      title: { en: "The piece: autoscaling", es: "La pieza: el autoescalado" },
      body: {
        en: "An autoscaler looks every second at how much work the service has. Above {targetPct} % of what it can do, it asks for new instances, which take {provisionS} s to start. When much is left over, it shuts one down. Here it keeps between {minInst} and {maxInst}.",
        es: "Un autoescalador mira cada segundo cuánto trabajo tiene el servicio. Si pasa del {targetPct} % de lo que puede, pide instancias nuevas, que tardan {provisionS} s en arrancar. Si sobra mucho, apaga una. Aquí mantiene entre {minInst} y {maxInst}.",
      },
      scene: { design: 1, from: 0, to: 0, bare: true, focus: ["api"] },
    },
    {
      kind: "predict", id: "predict-auto",
      title: { en: "Growing by itself", es: "Crecer solo" },
      question: {
        en: "Now the API can grow by itself, between {minInst} and {maxInst} instances, and each new instance takes {provisionS} s to start. When is everything served again?",
        es: "Ahora la API puede crecer sola, entre {minInst} y {maxInst} instancias, y cada instancia nueva tarda {provisionS} s en arrancar. ¿Cuándo vuelve a salir todo?",
      },
      choices: [
        {
          id: "at-once",
          text: { en: "At once: as soon as the load rises.", es: "Al instante: apenas sube la carga." },
          why: {
            en: "First it has to notice the load, then the instances take {provisionS} s to start. Meanwhile the ceiling is the same.",
            es: "Primero tiene que notar la carga, y después las instancias tardan {provisionS} s en arrancar. Mientras tanto, el techo es el mismo.",
          },
        },
        {
          id: "later", correct: true,
          text: { en: "Some seconds later: the time to notice and to start instances.", es: "Unos segundos después: lo que tarda en notarla y en arrancar instancias." },
          why: {
            en: "Yes. It notices the load at second {orderS} and the instances arrive at second {arriveS}: {windowS} seconds of overload.",
            es: "Eso. Nota la carga en el segundo {orderS} y las instancias llegan en el {arriveS}: {windowS} segundos de sobrecarga.",
          },
        },
        {
          id: "never",
          text: { en: "Never: {maxInst} instances are not enough.", es: "Nunca: {maxInst} instancias no alcanzan." },
          why: {
            en: "{maxInst} instances serve about {maxCapacity} per second, more than the {launchRps} that arrive.",
            es: "{maxInst} instancias atienden unos {maxCapacity} por segundo, más que los {launchRps} que llegan.",
          },
        },
      ],
      scene: { design: 1, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "auto",
      title: { en: "It grows, but late", es: "Crece, pero tarde" },
      body: {
        en: "At second {orderS} the autoscaler notices the load and asks for {added} more instances. They arrive at second {arriveS}. Until then {windowServed} % is served, about as without it; after, {afterServed} %.",
        es: "En el segundo {orderS} el autoescalador nota la carga y pide {added} instancias más. Llegan en el segundo {arriveS}. Hasta entonces se atiende el {windowServed} %, casi como sin él; después, el {afterServed} %.",
      },
      scene: { design: 1, from: 8, to: 18, play: true, focus: ["api"] },
    },
    {
      kind: "watch", id: "settle",
      title: { en: "Then, just enough", es: "Después, lo justo" },
      body: {
        en: "With the queue empty, instances are left over: the autoscaler shuts them down one at a time and stays at {settled}, which serve about {settledCapacity} per second and work at {settledUtil} %. Everything is still served.",
        es: "Con la cola vacía, sobran instancias: el autoescalador las apaga una a una y se queda en {settled}, que atienden unos {settledCapacity} por segundo y trabajan al {settledUtil} %. Sigue saliendo todo.",
      },
      scene: { design: 1, from: 16, to: 40, play: true, focus: ["api"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A service serves 1,000 requests per second, and suddenly 1,200 arrive. Its new instances take 60 seconds to start. How many requests go unserved meanwhile?",
        es: "Un servicio atiende 1.000 pedidos por segundo y de golpe le llegan 1.200. Sus instancias nuevas tardan 60 segundos en arrancar. ¿Cuántos pedidos no se atienden mientras tanto?",
      },
      choices: [
        { id: "two-hundred", text: { en: "200", es: "200" }, why: { en: "200 is the excess in each second; over 60 seconds it is 200 × 60 = 12,000.", es: "200 son los de más en cada segundo; durante 60 segundos son 200 × 60 = 12.000." } },
        { id: "twelve", correct: true, text: { en: "About 12,000", es: "Unos 12.000" }, why: { en: "Yes: 200 too many per second × 60 s = 12,000. That window is covered by headroom, a queue or a limit, not by the autoscaler.", es: "Eso: 200 de más por segundo × 60 s = 12.000. Esa ventana la cubren el margen, una cola o un límite, no el autoescalado." } },
        { id: "all", text: { en: "72,000", es: "72.000" }, why: { en: "72,000 is everything that arrives in 60 s (1,200 × 60). Most of it is served: only the 200 too many per second are missing, 12,000.", es: "72.000 son todos los que llegan en 60 s (1.200 × 60). La mayoría se atiende: faltan solo los 200 de más por segundo, 12.000." } },
      ],
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "Autoscaling adds capacity, but late: first it notices the load, then it waits for the instances to start.", es: "El autoescalado agrega capacidad, pero tarde: primero nota la carga y después espera a que arranquen las instancias." },
        { en: "That wait is a window of overload: headroom, a queue or a limit cover it, not the autoscaler.", es: "Esa espera es una ventana de sobrecarga: la cubren el margen, una cola o un límite, no el autoescalado." },
        { en: "When the load drops, it shuts down what is left over.", es: "Cuando la carga baja, apaga lo que sobra." },
      ],
      practice: "scale-out",
      scene: { design: 1, from: 0, to: 40 },
    },
  ],
};

/** The numbers lesson 7's text quotes, computed from its two runs (two instances, or autoscaled). */
export function scaleFigures(lesson: Lesson, runs: RunResult[]) {
  const [fixed, scaled] = runs as [RunResult, RunResult];
  const api = lesson.designs[1]!.nodes.api!;
  const as = api.autoscale as { min: number; max: number; targetUtilization: number; provisionUs: number };
  const phases = lesson.designs[0]!.nodes.client!.phases as { fromUs: number; rps: number }[];
  const from = phases[1]!.fromUs / 1_000_000;
  const perInstance = (api.concurrency * 1_000_000) / api.service.meanUs;
  const capacity = Math.round(api.instances * perInstance);
  const i = scaled.nodes.findIndex((n) => n.id === "api");
  const up = (row: RunResult["samples"][0]) => Math.round(row[i]!.servers / api.concurrency);
  // When the new instances arrive, how many came, and how many are left at the end.
  const arrive = Math.round((scaled.samples.findIndex((row) => up(row) > as.min) * scaled.sampleUs) / 1_000_000);
  const settled = up(scaled.samples.at(-1)!);
  const tens = (x: number) => Math.round(x / 10) * 10;
  return {
    calmRps: phases[0]!.rps,
    launchRps: phases[1]!.rps,
    launchFrom: from,
    instances: api.instances as number,
    capacity,
    queue: api.queueLimit as number,
    queueWaitS: (api.queueLimit as number) / capacity,
    calmUtil: Math.round(avg(fixed, "api", 1, from, (s) => s.busy / s.servers) * 100),
    // The first two seconds of the launch fill the queue: the shares are from then on.
    fixedServed: Math.round(servedShare(fixed, from + 2, lesson.run.endS) * 100),
    rejectedRps: tens(avg(fixed, "api", from + 3, lesson.run.endS, (s) => s.rejected) * (1_000_000 / fixed.sampleUs)),
    targetPct: Math.round(as.targetUtilization * 100),
    provisionS: as.provisionUs / 1_000_000,
    minInst: as.min,
    maxInst: as.max,
    maxCapacity: Math.round(as.max * perInstance),
    orderS: arrive - as.provisionUs / 1_000_000,
    arriveS: arrive,
    windowS: arrive - from,
    added: Math.max(...scaled.samples.map(up)) - as.min,
    windowServed: Math.round(servedShare(scaled, from + 2, arrive) * 100),
    afterServed: Math.round(servedShare(scaled, arrive + 1, lesson.run.endS) * 100),
    settled,
    settledCapacity: Math.round(settled * perInstance),
    settledUtil: Math.round(avg(scaled, "api", lesson.run.endS - 10, lesson.run.endS, (s) => s.busy / s.servers) * 100),
  };
}
