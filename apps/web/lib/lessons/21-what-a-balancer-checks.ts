/*
 * Lesson 21, "What does a balancer check?": its designs, its script and the numbers its text quotes.
 * A global balancer takes turns between two regions, each with room for all the traffic. One region is cut off the
 * network: without health checks the balancer keeps sending it every other request, which hangs and fails. With
 * checks every five seconds, the failures last until the next check; with checks every second, about a second.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, servedShare, type Lesson } from "./model.ts";

/** How often each design's balancer checks its regions, in seconds; 0 is never. */
const CHECKS = [0, 5, 1];
const web = (id: string, name: string, group: string) => ({ id, name, kind: "service", group, instances: 2, concurrency: 10, queueLimit: 50, service: { dist: "lognormal", meanUs: 30_000, cv: 0.5 } });
const regionsDesign = (n: number): ModelDoc => ({
  schemaVersion: 1, id: `lesson-21-${n}`, name: "Lesson 21",
  nodes: {
    client: { id: "client", name: "Travellers", kind: "source", phases: [{ fromUs: 0, rps: 200 }], policy: { timeoutUs: 2 * S } },
    glb: { id: "glb", name: "Global balancer", kind: "loadBalancer", algorithm: "roundRobin", ...(CHECKS[n]! > 0 ? { healthCheckUs: CHECKS[n]! * S } : {}) },
    sp: web("sp", "São Paulo", "region-sp"),
    va: web("va", "Virginia", "region-va"),
  },
  edges: {
    e1: { id: "e1", from: "client", to: "glb", mode: "sync" },
    e2: { id: "e2", from: "glb", to: "sp", mode: "sync", policy: { timeoutUs: 1 * S } },
    e3: { id: "e3", from: "glb", to: "va", mode: "sync", policy: { timeoutUs: 1 * S } },
  },
  groups: { "region-sp": { id: "region-sp", name: "São Paulo", kind: "region" }, "region-va": { id: "region-va", name: "Virginia", kind: "region" } },
});

export const lesson: Lesson = {
  id: "what-a-balancer-checks",
  order: 21,
  title: { en: "What does a balancer check?", es: "¿Qué revisa un balanceador?" },
  summary: {
    en: "Watch a balancer keep sending half the traffic to a region it cannot reach, how health checks take that region out, and why how often they run is how long the errors last.",
    es: "Mira un balanceador seguir mandando la mitad del tráfico a una región a la que no llega, cómo los health checks la sacan, y por qué cada cuánto corren es cuánto duran los errores.",
  },
  designs: [regionsDesign(0), regionsDesign(1), regionsDesign(2)],
  designLabels: [{ en: "No checks", es: "Sin revisiones" }, { en: "Checks every 5 s", es: "Revisa cada 5 s" }, { en: "Checks every second", es: "Revisa cada segundo" }],
  names: { client: { en: "Travellers", es: "Viajeros" }, glb: { en: "Global balancer", es: "Balanceador global" }, sp: { en: "São Paulo", es: "São Paulo" }, va: { en: "Virginia", es: "Virginia" } },
  layout: { client: { x: 0, y: 0 }, glb: { x: 260, y: 0 }, sp: { x: 540, y: -100 }, va: { x: 540, y: 100 } },
  run: { seed: 7, endS: 30, faults: [{ group: "region-sp", kind: "partition", atUs: 10_500_000, untilUs: 22_500_000 }] },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What does a balancer check?", es: "¿Qué revisa un balanceador?" },
      body: {
        en: "Running in two regions is meant to keep a site up when one of them is lost. That only works if the traffic stops going to the lost one. In this lesson you watch a balancer that never looks, and what it takes for it to notice. It takes about five minutes.",
        es: "Correr en dos regiones busca mantener el sitio arriba cuando se pierde una. Eso solo funciona si el tráfico deja de ir a la perdida. En esta lección ves un balanceador que nunca mira, y qué hace falta para que se dé cuenta. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-balancer", primer: true,
      title: { en: "The piece: a balancer that takes turns", es: "La pieza: un balanceador que reparte por turnos" },
      body: {
        en: "The global balancer sends each request to the next region in turn: one to São Paulo, one to Virginia. It waits up to {lbTimeoutS} s for each. Each region alone has room for all the traffic.",
        es: "El balanceador global manda cada solicitud a la región que sigue en el turno: una a São Paulo, una a Virginia. Espera cada una hasta {lbTimeoutS} s. Cada región sola tiene espacio para todo el tráfico.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["glb"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "Both regions up", es: "Las dos regiones arriba" },
      body: {
        en: "{rps} requests arrive per second, half to each region, and all are served.",
        es: "Llegan {rps} solicitudes por segundo, la mitad a cada región, y todas se atienden.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-cut",
      title: { en: "São Paulo is cut off", es: "São Paulo queda aislada" },
      question: {
        en: "At second {cutFrom} São Paulo is cut off the network. The balancer never checks its regions. What happens?",
        es: "En el segundo {cutFrom}, São Paulo queda aislada de la red. El balanceador nunca revisa sus regiones. ¿Qué pasa?",
      },
      choices: [
        {
          id: "virginia",
          text: { en: "Everything goes to Virginia, which has room for it.", es: "Todo se va a Virginia, que tiene espacio." },
          why: {
            en: "Only if the balancer knew São Paulo is lost. It never looks, so it keeps taking turns: only {during0} % is served.",
            es: "Solo si el balanceador supiera que São Paulo se perdió. Nunca mira, así que sigue con sus turnos: solo se atiende el {during0} %.",
          },
        },
        {
          id: "half", correct: true,
          text: { en: "About half the requests fail.", es: "Falla cerca de la mitad de las solicitudes." },
          why: {
            en: "Yes: every other request goes to São Paulo and fails. While it lasts, {during0} % is served.",
            es: "Eso: una de cada dos solicitudes va a São Paulo y falla. Mientras dura, se atiende el {during0} %.",
          },
        },
        {
          id: "all",
          text: { en: "Every request fails.", es: "Fallan todas las solicitudes." },
          why: {
            en: "Virginia still answers its turns: {during0} % is served.",
            es: "Virginia sigue atendiendo sus turnos: se atiende el {during0} %.",
          },
        },
      ],
      scene: { design: 0, from: 8, to: 30 },
    },
    {
      kind: "watch", id: "cut",
      title: { en: "São Paulo is cut off", es: "São Paulo queda aislada" },
      body: {
        en: "At second {cutFrom} São Paulo is cut off the network for {cutS} s. The balancer keeps taking turns: every other request goes to a region it cannot reach, hangs for {lbTimeoutS} s and fails. While it lasts, {during0} % is served, and Virginia has room to spare.",
        es: "En el segundo {cutFrom}, São Paulo queda aislada de la red durante {cutS} s. El balanceador sigue con sus turnos: una de cada dos solicitudes va a una región a la que no llega, se queda colgada {lbTimeoutS} s y falla. Mientras dura, se atiende el {during0} %, y a Virginia le sobra espacio.",
      },
      scene: { design: 0, from: 8, to: 30, play: true, focus: ["glb", "sp"] },
    },
    {
      kind: "slide", id: "primer-checks", primer: true,
      title: { en: "The piece: health checks", es: "La pieza: los health checks" },
      body: {
        en: "Every so often the balancer checks each target. One it cannot reach leaves the rotation, and the balancer sends everything to the others. It comes back at the first check that reaches it again.",
        es: "Cada cierto tiempo, el balanceador revisa cada destino. Uno al que no llega sale de la rotación, y el balanceador manda todo a los demás. Vuelve en la primera revisión que lo alcanza otra vez.",
      },
      scene: { design: 1, from: 0, to: 0, bare: true, focus: ["glb"] },
    },
    {
      kind: "predict", id: "predict-checks",
      title: { en: "Checks every 5 s", es: "Revisa cada 5 s" },
      question: {
        en: "The balancer checks its regions every {slowCheckS} s. What happens when São Paulo is cut off?",
        es: "El balanceador revisa sus regiones cada {slowCheckS} s. ¿Qué pasa cuando São Paulo queda aislada?",
      },
      choices: [
        {
          id: "none",
          text: { en: "No request fails.", es: "Ninguna solicitud falla." },
          why: {
            en: "Until the next check, up to {slowCheckS} s later, the balancer keeps taking turns: {failed1} requests fail.",
            es: "Hasta la siguiente revisión, hasta {slowCheckS} s después, el balanceador sigue con sus turnos: fallan {failed1} solicitudes.",
          },
        },
        {
          id: "until", correct: true,
          text: { en: "Requests fail until the next check, then none.", es: "Fallan solicitudes hasta la siguiente revisión, y después ninguna." },
          why: {
            en: "Yes: {failed1} requests fail, all in the seconds before the check that takes São Paulo out.",
            es: "Eso: fallan {failed1} solicitudes, todas en los segundos antes de la revisión que saca a São Paulo.",
          },
        },
      ],
      scene: { design: 1, from: 8, to: 30 },
    },
    {
      kind: "watch", id: "checks-slow",
      title: { en: "Checks every 5 s", es: "Revisa cada 5 s" },
      body: {
        en: "Until the next check, every other request fails; from then on, all go to Virginia. {failed1} requests fail, against {failed0} without checks. When São Paulo is back, the next check puts it back in the rotation.",
        es: "Hasta la siguiente revisión falla una de cada dos solicitudes; desde ahí, todas van a Virginia. Fallan {failed1} solicitudes, contra {failed0} sin revisiones. Cuando São Paulo vuelve, la siguiente revisión la mete otra vez en la rotación.",
      },
      scene: { design: 1, from: 8, to: 30, play: true, focus: ["glb"] },
    },
    {
      kind: "watch", id: "checks-fast",
      title: { en: "Checks every second", es: "Revisa cada segundo" },
      body: {
        en: "{failed2} requests fail: never more than a second's worth. How often the balancer checks is how long the errors last.",
        es: "Fallan {failed2} solicitudes: nunca más de lo de un segundo. Cada cuánto revisa el balanceador es cuánto duran los errores.",
      },
      scene: { design: 2, from: 8, to: 30, play: true, focus: ["glb"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A server does not go down: it turns very slow, and still answers a check that only asks whether it is there. Do the health checks take it out?",
        es: "Un servidor no se cae: se pone muy lento, y sigue respondiendo una revisión que solo pregunta si está ahí. ¿Los health checks lo sacan?",
      },
      choices: [
        { id: "no", correct: true, text: { en: "No: it still answers the check", es: "No: sigue respondiendo la revisión" }, why: { en: "Yes: a check that asks whether a target is there cannot see that it is slow. Short timeouts and a circuit breaker on the calls handle slowness.", es: "Eso: una revisión que pregunta si un destino está ahí no ve que está lento. Los timeouts cortos y un circuit breaker en las llamadas se encargan de la lentitud." } },
        { id: "yes", text: { en: "Yes: a slow server is a sick server", es: "Sí: un servidor lento es un servidor enfermo" }, why: { en: "Only if the check measures how slow it is. One that asks whether it is there gets an answer, and the server stays in the rotation.", es: "Solo si la revisión mide qué tan lento está. Una que pregunta si está ahí recibe respuesta, y el servidor se queda en la rotación." } },
      ],
      scene: { design: 2, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A balancer that never checks keeps sending a lost target its share: two regions do not help until it stops.", es: "Un balanceador que nunca revisa le sigue mandando su parte a un destino perdido: dos regiones no ayudan hasta que deja de hacerlo." },
        { en: "Health checks take a target it cannot reach out of the rotation, and bring it back when one reaches it again.", es: "Los health checks sacan de la rotación a un destino al que no llega, y lo vuelven a meter cuando una revisión lo alcanza." },
        { en: "How often it checks is how long the errors last. A check that only asks whether a target is there does not see that it is slow.", es: "Cada cuánto revisa es cuánto duran los errores. Una revisión que solo pregunta si un destino está ahí no ve que está lento." },
      ],
      practice: "region-loss",
      scene: { design: 2, from: 0, to: 30 },
    },
  ],
};

/** The numbers lesson 21's text quotes, computed from its three runs (no checks, every 5 s, every second). */
export function healthCheckFigures(lesson: Lesson, runs: RunResult[]) {
  const [never, slow, fast] = runs as [RunResult, RunResult, RunResult];
  const fault = lesson.run.faults![0]!;
  const rps = (lesson.designs[0]!.nodes.client!.phases as { rps: number }[])[0]!.rps;
  const lbTimeoutUs = (lesson.designs[0]!.edges.e2!.policy as { timeoutUs: number }).timeoutUs;
  const failed = (r: RunResult) => r.windows.reduce((t, w) => t + w.failed, 0);
  const from = fault.atUs / S, to = fault.untilUs / S;
  return {
    rps, lbTimeoutS: lbTimeoutUs / S, cutFrom: from, cutS: Math.round(to - from), slowCheckS: CHECKS[1]!,
    // A second into the cut, the requests sent there have started failing.
    during0: Math.round(servedShare(never, Math.ceil(from) + 1, Math.floor(to)) * 100),
    failed0: failed(never), failed1: failed(slow), failed2: failed(fast),
  };
}
