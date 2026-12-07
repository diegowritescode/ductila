/*
 * Lesson 14, "What happened at GitHub in 2026?": its designs, its script and the numbers its text quotes.
 * The incident i04 (GitHub's analysis of 2026-08-17), simplified as in the scenario: a new peak fills a mesh
 * sidecar that does not grow with the load, the answers grow slow, and clients that retry up to nine times
 * without waiting multiply the calls by about ten. Growing the sidecar alone does not end it once the storm
 * has started, and retrying less alone does not either: it takes both. The load balancers' exhausted network
 * flows are left out, as in the scenario.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { avg, S, servedShare, type Lesson } from "./model.ts";

const STORM = { timeoutUs: 1 * S, maxRetries: 9 };
const GENTLE = { timeoutUs: 1 * S, maxRetries: 2, backoffBaseUs: 100_000, jitter: true, budgetRatio: 0.1 };

const peakDesign = (grow: boolean, gentle: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-14${grow ? "-grow" : ""}${gentle ? "-gentle" : ""}`, name: "Lesson 14",
  nodes: {
    client: { id: "client", name: "Clients", kind: "source", phases: [{ fromUs: 0, rps: 300 }, { fromUs: 10 * S, rps: 650 }], policy: gentle ? GENTLE : STORM },
    gateway: { id: "gateway", name: "Front door", kind: "gateway", instances: 4, concurrency: 200, queueLimit: 2000, service: { dist: "lognormal", meanUs: 1000, cv: 0.5 } },
    sidecar: {
      id: "sidecar", name: "Mesh sidecar", kind: "service", instances: 1, concurrency: 80, queueLimit: 1000, service: { dist: "const", meanUs: 500, cv: 1 },
      ...(grow ? { autoscale: { min: 1, max: 3, targetUtilization: 0.7, provisionUs: 5 * S } } : {}),
    },
    tokens: {
      id: "tokens", name: "Token service", kind: "service", instances: 2, concurrency: 70, queueLimit: 2000, service: { dist: "lognormal", meanUs: 200_000, cv: 0.5 },
      autoscale: { min: 2, max: 3, targetUtilization: 0.7, provisionUs: 5 * S },
    },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "gateway", mode: "sync" },
    e2: { id: "e2", from: "gateway", to: "sidecar", mode: "sync", policy: { timeoutUs: 3 * S } },
    e3: { id: "e3", from: "sidecar", to: "tokens", mode: "sync", policy: { timeoutUs: 3 * S } },
  },
});

export const lesson: Lesson = {
  id: "what-happened-at-github",
  order: 14,
  title: { en: "What happened at GitHub in 2026?", es: "¿Qué le pasó a GitHub en 2026?" },
  summary: {
    en: "Watch a new peak fill a sidecar that does not grow, and retries turn each request into ten, as at GitHub, and why ending it takes two changes.",
    es: "Mira un pico nuevo llenar un sidecar que no crece, y los reintentos volver cada pedido diez, como en GitHub, y por qué terminarlo pide dos cambios.",
  },
  designs: [peakDesign(false, false), peakDesign(true, false), peakDesign(false, true), peakDesign(true, true)],
  designLabels: [
    { en: "A fixed sidecar, up to 9 retries at once", es: "Sidecar fijo, hasta 9 reintentos de inmediato" },
    { en: "The sidecar grows, the same retries", es: "El sidecar crece, los mismos reintentos" },
    { en: "A fixed sidecar, fewer retries with a wait", es: "Sidecar fijo, menos reintentos con espera" },
    { en: "The sidecar grows, fewer retries with a wait", es: "El sidecar crece, menos reintentos con espera" },
  ],
  names: {
    client: { en: "Clients", es: "Clientes" },
    gateway: { en: "Front door", es: "Puerta de entrada" },
    sidecar: { en: "Mesh sidecar", es: "Sidecar de la malla" },
    tokens: { en: "Token service", es: "Servicio de tokens" },
  },
  layout: { client: { x: 0, y: 0 }, gateway: { x: 230, y: 0 }, sidecar: { x: 460, y: 0 }, tokens: { x: 690, y: 0 } },
  run: { seed: 1, endS: 60 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What happened at GitHub in 2026?", es: "¿Qué le pasó a GitHub en 2026?" },
      body: {
        en: "On 17 August 2026 GitHub's traffic reached a new peak. Sign-ins became slow or failed across the site, and the incident lasted almost eight hours. In this lesson you watch it in a simplified model: a part that did not grow, and clients that retried without measure. It takes about five minutes.",
        es: "El 17 de agosto de 2026 el tráfico de GitHub llegó a un pico nuevo. Los inicios de sesión se volvieron lentos o fallaron en todo el sitio, y el incidente duró casi ocho horas. En esta lección lo ves en un modelo simplificado: una pieza que no creció y clientes que reintentaban sin medida. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "The way in", es: "El camino de entrada" },
      body: {
        en: "{calmRps} requests per second arrive. They go through the front door and a sidecar, a proxy of the service mesh, to the token service. The sidecar has {sidecarSlots} slots, and each call holds its own while it waits for the token service, about {tokenMs} ms: it serves about {sidecarRate} per second. The token service grows on its own up to {tokenMax} servers; the sidecar does not.",
        es: "Llegan {calmRps} pedidos por segundo. Pasan por la puerta de entrada y por un sidecar, un proxy de la malla de servicios, hasta el servicio de tokens. El sidecar tiene {sidecarSlots} espacios, y cada llamada ocupa el suyo mientras espera al servicio de tokens, unos {tokenMs} ms: atiende unos {sidecarRate} por segundo. El servicio de tokens crece solo hasta {tokenMax} servidores; el sidecar, no.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-full",
      title: { en: "The peak", es: "El pico" },
      question: {
        en: "At second {peakFrom} the peak arrives: {peakRps} requests per second. What fills up first?",
        es: "En el segundo {peakFrom} llega el pico: {peakRps} pedidos por segundo. ¿Qué se llena primero?",
      },
      choices: [
        {
          id: "gateway",
          text: { en: "The front door: it gets them first.", es: "La puerta de entrada: es la primera que los recibe." },
          why: {
            en: "It has {gatewaySlots} slots, about {gatewayRate} calls per second: far more than {peakRps}.",
            es: "Tiene {gatewaySlots} espacios, unas {gatewayRate} llamadas por segundo: mucho más que {peakRps}.",
          },
        },
        {
          id: "sidecar", correct: true,
          text: { en: "The sidecar.", es: "El sidecar." },
          why: {
            en: "Yes. It serves about {sidecarRate} per second, fewer than the {peakRps} that arrive, and it fills up at second {fullS}.",
            es: "Eso. Atiende unos {sidecarRate} por segundo, menos que los {peakRps} que llegan, y se llena en el segundo {fullS}.",
          },
        },
        {
          id: "tokens",
          text: { en: "The token service: it is the slow one.", es: "El servicio de tokens: es el lento." },
          why: {
            en: "It is slow, but it has {tokenSlots} slots, about {tokenRate} calls per second, and it grows. And it only gets what the sidecar lets through.",
            es: "Es lento, pero tiene {tokenSlots} espacios, unas {tokenRate} llamadas por segundo, y crece. Y solo le llega lo que deja pasar el sidecar.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "storm",
      title: { en: "One request becomes ten", es: "Un pedido se vuelve diez" },
      body: {
        en: "The sidecar fills up at second {fullS}, and the token service uses only {tokenBusy} of its {tokenSlots} slots: nothing more reaches it. Answers take longer than {timeoutS} s, and each client retries at once, up to {retries} times. The front door gets about {stormCalls} calls per second, {stormX} times the {peakRps} that people make, and turns most of them away. From second {fromS} to {endS}, {served0} % is served.",
        es: "El sidecar se llena en el segundo {fullS}, y el servicio de tokens usa solo {tokenBusy} de sus {tokenSlots} espacios: no le llega más. Las respuestas tardan más de {timeoutS} s, y cada cliente reintenta de inmediato, hasta {retries} veces. A la puerta de entrada le llegan unas {stormCalls} llamadas por segundo, {stormX} veces los {peakRps} pedidos que hace la gente, y rechaza la mayoría. Del segundo {fromS} al {endS} se atiende el {served0} %.",
      },
      scene: { design: 0, from: 8, to: 30, play: true },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What ends it?", es: "¿Qué lo termina?" },
      question: {
        en: "The storm has started. The sidecar cannot have more fixed slots, but it can grow with the load, as the token service does. What do you change?",
        es: "La tormenta ya empezó. El sidecar no puede tener más espacios fijos, pero puede crecer con la carga, como el servicio de tokens. ¿Qué cambias?",
      },
      choices: [
        {
          id: "grow",
          text: { en: "Let the sidecar grow up to {sidecarMax} servers.", es: "Que el sidecar crezca hasta {sidecarMax} servidores." },
          why: {
            en: "It would let through about {growPass} calls per second, more than {peakRps}, and still {servedGrow} % would be served: the queues are full of calls whose client already gave up.",
            es: "Dejaría pasar unas {growPass} llamadas por segundo, más que {peakRps}, y aun así se atendería el {servedGrow} %: las colas están llenas de llamadas cuyo cliente ya se rindió.",
          },
        },
        {
          id: "gentle",
          text: { en: "At most {fixRetries} retries, with a wait between them and a budget of {budgetPct} %.", es: "Como mucho {fixRetries} reintentos, con espera entre uno y otro y un presupuesto del {budgetPct} %." },
          why: {
            en: "The front door would get about {gentleCalls} calls per second instead of {stormCalls}, but the sidecar still serves about {sidecarRate} of the {peakRps}: {servedGentle} % would be served.",
            es: "A la puerta le llegarían unas {gentleCalls} llamadas por segundo en vez de {stormCalls}, pero el sidecar sigue atendiendo unos {sidecarRate} de los {peakRps}: se atendería el {servedGentle} %.",
          },
        },
        {
          id: "both", correct: true,
          text: { en: "Both.", es: "Las dos cosas." },
          why: {
            en: "Yes. It takes capacity that grows with the load, and clients that stop multiplying it.",
            es: "Eso. Hace falta capacidad que crezca con la carga, y clientes que dejen de multiplicarla.",
          },
        },
      ],
      scene: { design: 0, from: 8, to: 30 },
    },
    {
      kind: "watch", id: "grow-only",
      title: { en: "Growing is not enough", es: "Crecer no basta" },
      body: {
        en: "The sidecar grows to {sidecarMax} servers and lets through about {growPass} calls per second, more than the {peakRps} that people make. The front door still gets about {stormGrow} per second: the queues are full of calls whose client already gave up, and each one that gives up comes back as a retry. From second {fromS} to {endS}, {servedGrow} % is served.",
        es: "El sidecar crece a {sidecarMax} servidores y deja pasar unas {growPass} llamadas por segundo, más que los {peakRps} pedidos que hace la gente. A la puerta le siguen llegando unas {stormGrow} por segundo: las colas están llenas de llamadas cuyo cliente ya se rindió, y cada una que se rinde vuelve como reintento. Del segundo {fromS} al {endS} se atiende el {servedGrow} %.",
      },
      scene: { design: 1, from: 8, to: 30, play: true, focus: ["sidecar"] },
    },
    {
      kind: "watch", id: "both",
      title: { en: "Both changes", es: "Los dos cambios" },
      body: {
        en: "With a sidecar that grows and clients that retry at most {fixRetries} times, waiting between one attempt and the next, the queues empty out and requests are served again from second {backAt}. From second {fromS} to {endS}, {served1} % is served. The peak is the same; it no longer lasts.",
        es: "Con un sidecar que crece y clientes que reintentan como mucho {fixRetries} veces, esperando entre un intento y otro, las colas se vacían y los pedidos vuelven a salir desde el segundo {backAt}. Del segundo {fromS} al {endS} se atiende el {served1} %. El pico es el mismo; ya no dura.",
      },
      scene: { design: 3, from: 8, to: 30, play: true },
    },
    {
      kind: "slide", id: "report",
      title: { en: "What GitHub wrote", es: "Lo que escribió GitHub" },
      body: {
        en: "During the incident, pausing the load balancers that had run out of network flows brought a broad recovery, and part of the traffic moved to another datacenter. Copilot's token service took longer: a retry bug in VS Code multiplied its traffic about ten times. GitHub's analysis goes both ways: autoscaling that counts the sidecar's concurrency, and retry limits, retry budgets and variable timeouts between services. The exhausted network flows are left out of this model.",
        es: "Durante el incidente, pausar los balanceadores que habían agotado sus flujos de red trajo una recuperación amplia, y parte del tráfico pasó a otro datacenter. El servicio de tokens de Copilot tardó más: un bug de reintentos en VS Code multiplicó su tráfico unas diez veces. El análisis de GitHub va en las dos direcciones: autoescalado que cuente la concurrencia del sidecar, y límites, presupuestos de reintento y timeouts variables entre servicios. Los flujos de red agotados quedan fuera de este modelo.",
      },
      scene: { design: 3, from: 0, to: 60 },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A service autoscales on its own CPU, and every call goes through a proxy with room for 100 calls at once. Each call takes 50 ms. From how many requests per second does the proxy fill up, whatever the service's CPU says?",
        es: "Un servicio se autoescala según su propia CPU, y cada llamada pasa por un proxy con espacio para 100 llamadas a la vez. Cada llamada tarda 50 ms. ¿Desde cuántos pedidos por segundo se llena el proxy, diga lo que diga la CPU del servicio?",
      },
      choices: [
        { id: "hundred", text: { en: "From 100", es: "Desde 100" }, why: { en: "100 is how many fit at once; each one is out in 50 ms, so twenty go through each slot per second.", es: "100 es cuántas caben a la vez; cada una sale en 50 ms, así que por cada espacio pasan veinte por segundo." } },
        { id: "two-thousand", correct: true, text: { en: "From about 2,000", es: "Desde unos 2.000" }, why: { en: "Yes: 100 slots, each free again after 50 ms, is 2,000 per second. Above that the proxy fills up, and the service's CPU never sees it.", es: "Eso: 100 espacios, cada uno libre otra vez a los 50 ms, son 2.000 por segundo. Por encima se llena el proxy, y la CPU del servicio nunca lo ve." } },
        { id: "cpu", text: { en: "When the service's CPU says so", es: "Cuando lo diga la CPU del servicio" }, why: { en: "The CPU measures the service, not the proxy: at GitHub, to the rule there was capacity to spare.", es: "La CPU mide el servicio, no el proxy: en GitHub, para la regla había capacidad de sobra." } },
      ],
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "Autoscaling that watches one part misses the part that fills up: count the limits of everything a call goes through.", es: "Un autoescalado que mira una pieza no ve la que se llena: cuenta los límites de todo lo que atraviesa una llamada." },
        { en: "Retries without a wait turn a full part into ten times the traffic.", es: "Los reintentos sin espera vuelven una pieza llena diez veces el tráfico." },
        { en: "Once the storm has started, capacity alone does not end it, and neither do fewer retries alone: it takes both.", es: "Cuando la tormenta ya empezó, la capacidad sola no la termina, y menos reintentos solos tampoco: hacen falta los dos." },
      ],
      practice: "github-2026",
      scene: { design: 3, from: 0, to: 60 },
    },
  ],
};

/** The numbers lesson 14's text quotes, computed from its four runs (as it was, growing only, retrying less only, both). */
export function githubFigures(lesson: Lesson, runs: RunResult[]) {
  const [storm, grow, gentle, both] = runs as [RunResult, RunResult, RunResult, RunResult];
  const d = lesson.designs[0]!.nodes;
  const phases = d.client!.phases as { fromUs: number; rps: number }[];
  const policy = d.client!.policy as { timeoutUs: number; maxRetries: number };
  const fix = lesson.designs[3]!.nodes.client!.policy as { maxRetries: number; budgetRatio: number };
  const sidecarMax = (lesson.designs[1]!.nodes.sidecar!.autoscale as { max: number }).max;
  const tokenAs = d.tokens!.autoscale as { max: number };
  const tokenUs = d.tokens!.service.meanUs;
  // A call holds its slot in the front door and in the sidecar until the token service answers.
  const rate = (slots: number) => Math.round((slots * S) / tokenUs);
  const slots = (id: string) => d[id]!.instances * d[id]!.concurrency;
  const peak = phases[1]!.fromUs / S;
  const fromS = 25;
  const endS = lesson.run.endS;
  const perS = (run: RunResult) => S / run.sampleUs;
  const calls = (run: RunResult, node: string) => avg(run, node, fromS, endS, (s) => s.received) * perS(run);
  const hundreds = (x: number) => Math.round(x / 100) * 100;
  const tens = (x: number) => Math.round(x / 10) * 10;
  // When the sidecar fills up: the first tenth from the peak on with every slot busy for a whole second.
  const sc = storm.nodes.findIndex((n) => n.id === "sidecar");
  const full = (t: number) => storm.samples.slice(t, t + perS(storm)).every((row) => row[sc]!.busy >= row[sc]!.servers);
  const fullAt = storm.samples.findIndex((_, t) => t >= peak * perS(storm) && full(t));
  // When requests are served again with both changes: the first second from which every second serves 90 % or more.
  let backAt = endS;
  while (backAt > peak && servedShare(both, backAt - 1, backAt) >= 0.9) backAt--;
  const stormCalls = hundreds(calls(storm, "gateway"));
  return {
    calmRps: phases[0]!.rps,
    peakRps: phases[1]!.rps,
    peakFrom: peak,
    timeoutS: policy.timeoutUs / S,
    retries: policy.maxRetries,
    gatewaySlots: slots("gateway"),
    gatewayRate: rate(slots("gateway")),
    sidecarSlots: slots("sidecar"),
    sidecarRate: rate(slots("sidecar")),
    sidecarMax,
    tokenMs: tokenUs / 1000,
    tokenSlots: slots("tokens"),
    tokenRate: rate(slots("tokens")),
    tokenMax: tokenAs.max,
    fullS: Math.round(fullAt / perS(storm)),
    tokenBusy: Math.round(avg(storm, "tokens", fromS, endS, (s) => s.busy)),
    stormCalls,
    stormX: Math.round(stormCalls / phases[1]!.rps),
    fromS,
    endS,
    served0: Math.round(servedShare(storm, fromS, endS) * 100),
    growPass: tens(calls(grow, "sidecar")),
    stormGrow: hundreds(calls(grow, "gateway")),
    servedGrow: Math.round(servedShare(grow, fromS, endS) * 100),
    fixRetries: fix.maxRetries,
    budgetPct: Math.round(fix.budgetRatio * 100),
    gentleCalls: tens(calls(gentle, "gateway")),
    servedGentle: Math.round(servedShare(gentle, fromS, endS) * 100),
    backAt,
    served1: Math.round(servedShare(both, fromS, endS) * 100),
  };
}
