/*
 * Lesson 8, "What does a load balancer decide?": its designs, its script and the numbers its text quotes.
 * Two servers behind a load balancer; one becomes ten times slower. Taking turns keeps sending it
 * half the traffic; sending each request to the server with the fewest in progress moves the work away.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

const server = (id: string, name: string) => ({ id, name, kind: "service", instances: 1, concurrency: 20, queueLimit: 200, service: { dist: "lognormal", meanUs: 20_000, cv: 0.5 } });
const balanceDesign = (algorithm: "roundRobin" | "leastConnections"): ModelDoc => ({
  schemaVersion: 1, id: `lesson-8-${algorithm}`, name: "Lesson 8",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 300 }], policy: { timeoutUs: 1 * S } },
    lb: { id: "lb", name: "Load balancer", kind: "loadBalancer", algorithm },
    a: server("a", "Server A"),
    b: server("b", "Server B"),
  },
  edges: {
    e1: { id: "e1", from: "client", to: "lb", mode: "sync" },
    e2: { id: "e2", from: "lb", to: "a", mode: "sync", policy: { timeoutUs: 500_000 } },
    e3: { id: "e3", from: "lb", to: "b", mode: "sync", policy: { timeoutUs: 500_000 } },
  },
});

export const lesson: Lesson = {
  id: "what-a-balancer-decides",
  order: 8,
  title: { en: "What does a load balancer decide?", es: "¿Qué decide un balanceador?" },
  summary: {
    en: "Watch a balancer keep sending half the traffic to a slow server, and one that counts requests in progress move it away.",
    es: "Mira un balanceador seguir mandando la mitad del tráfico a un servidor lento, y otro que cuenta los pedidos en curso alejarlo.",
  },
  designs: [balanceDesign("roundRobin"), balanceDesign("leastConnections")],
  designLabels: [{ en: "Taking turns", es: "Alternar" }, { en: "Fewest in progress", es: "Menos pedidos en curso" }],
  names: { client: { en: "Client", es: "Cliente" }, lb: { en: "Load balancer", es: "Balanceador" }, a: { en: "Server A", es: "Servidor A" }, b: { en: "Server B", es: "Servidor B" } },
  layout: { client: { x: 0, y: 0 }, lb: { x: 270, y: 0 }, a: { x: 540, y: -120 }, b: { x: 540, y: 120 } },
  run: { seed: 7, endS: 40, faults: [{ node: "b", kind: "slow", atUs: 10 * S, untilUs: 40 * S, factor: 10 }] },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What does a load balancer decide?", es: "¿Qué decide un balanceador?" },
      body: {
        en: "Two servers are meant to share the work. In this lesson you watch one of them fall ill, a balancer keep feeding it, and one rule that moves the work away by itself. It takes about five minutes.",
        es: "Dos servidores están para repartirse el trabajo. En esta lección ves a uno enfermarse, a un balanceador seguir dándole trabajo, y una regla que se lo quita sola. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-balancer", primer: true,
      title: { en: "The piece: the load balancer", es: "La pieza: el balanceador" },
      body: {
        en: "A load balancer takes each request and picks the server it goes to. This one takes turns: one to A, the next to B (round robin). With equal servers, that is fair.",
        es: "Un balanceador recibe cada pedido y elige a qué servidor mandarlo. Este alterna: uno a A, el siguiente a B (round robin). Con servidores iguales, es justo.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["lb"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "Two healthy servers", es: "Dos servidores sanos" },
      body: {
        en: "{rps} requests per second arrive: {half} to each server. Each can do about {serverCapacity} per second, so they use {calmUtil} %.",
        es: "Llegan {rps} pedidos por segundo: {half} a cada servidor. Cada uno puede con unos {serverCapacity} por segundo, así que usan el {calmUtil} %.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-sick",
      title: { en: "One server falls ill", es: "Un servidor se enferma" },
      question: {
        en: "At second {slowFrom} server B becomes {slowFactor} times slower: now it can do about {sickCapacity} per second. The balancer keeps taking turns. How much is served?",
        es: "En el segundo {slowFrom} el servidor B se pone {slowFactor} veces más lento: ahora puede con unos {sickCapacity} por segundo. El balanceador sigue alternando. ¿Cuánto se atiende?",
      },
      choices: [
        {
          id: "most",
          text: { en: "Almost everything: A has capacity to spare.", es: "Casi todo: A tiene capacidad de sobra." },
          why: {
            en: "It has, but the balancer does not use it: it keeps sending B half, {half} per second.",
            es: "La tiene, pero el balanceador no la usa: le sigue mandando a B la mitad, {half} por segundo.",
          },
        },
        {
          id: "half", correct: true,
          text: { en: "About half: what goes to A.", es: "Más o menos la mitad: lo que va a A." },
          why: {
            en: "Yes. B gets {half} per second and can do {sickCapacity}: its queue fills, each request waits about {sickWaitS} s there, and the balancer gives up at {timeoutMs} ms.",
            es: "Eso. B recibe {half} por segundo y puede con {sickCapacity}: su cola se llena, cada pedido espera ahí unos {sickWaitS} s, y el balanceador deja de esperar a los {timeoutMs} ms.",
          },
        },
        {
          id: "none",
          text: { en: "Almost nothing: B drags the whole system down.", es: "Casi nada: B arrastra a todo el sistema." },
          why: {
            en: "A shares nothing with B: it serves its half as always.",
            es: "A no comparte nada con B: atiende su mitad como siempre.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "sick",
      title: { en: "Half goes to the sick server", es: "La mitad, al servidor enfermo" },
      body: {
        en: "B works at 100 % and almost all it gets fails; A works at {aUtil0} %. {served0} % is served: there is capacity to spare, but the balancer sends the work to the wrong server.",
        es: "B trabaja al 100 % y casi todo lo que recibe falla; A trabaja al {aUtil0} %. Se atiende el {served0} %: la capacidad sobra, pero el balanceador manda el trabajo al servidor equivocado.",
      },
      scene: { design: 0, from: 8, to: 25, play: true, focus: ["lb", "a", "b"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What helps?", es: "¿Qué ayuda?" },
      question: {
        en: "You cannot change the servers. What change to the balancer helps?",
        es: "No puedes cambiar los servidores. ¿Qué cambio en el balanceador ayuda?",
      },
      choices: [
        {
          id: "random",
          text: { en: "Pick the server at random.", es: "Elegir el servidor al azar." },
          why: {
            en: "At random, B still gets about half.",
            es: "Al azar, B sigue recibiendo más o menos la mitad.",
          },
        },
        {
          id: "least", correct: true,
          text: { en: "Send each request to the server with the fewest requests in progress.", es: "Mandar cada pedido al servidor con menos pedidos en curso." },
          why: {
            en: "Yes. B takes longer over each request, so it piles up requests in progress and gets fewer, without anyone having to say it is ill.",
            es: "Eso. B tarda más en cada pedido, así que acumula pedidos en curso y recibe menos, sin que nadie tenga que avisar que está enfermo.",
          },
        },
        {
          id: "queue",
          text: { en: "A longer queue in B.", es: "Una cola más larga en B." },
          why: {
            en: "More queue is more waiting: B's requests would wait even longer than the {timeoutMs} ms the balancer holds on.",
            es: "Más cola es más espera: los pedidos de B esperarían todavía más que los {timeoutMs} ms que aguanta el balanceador.",
          },
        },
      ],
      scene: { design: 0, from: 8, to: 25 },
    },
    {
      kind: "slide", id: "primer-least", primer: true,
      title: { en: "The piece: fewest in progress", es: "La pieza: menos pedidos en curso" },
      body: {
        en: "With least connections, the balancer counts how many requests each server has in progress and sends the next one to the server with fewest. A slow server finishes late, piles them up and gets fewer by itself.",
        es: "Con least connections, el balanceador cuenta cuántos pedidos tiene en curso cada servidor y manda el siguiente al que tiene menos. Un servidor lento termina tarde, los acumula y recibe menos solo.",
      },
      scene: { design: 1, from: 0, to: 0, bare: true, focus: ["lb"] },
    },
    {
      kind: "watch", id: "fixed",
      title: { en: "Fewest in progress", es: "Menos pedidos en curso" },
      body: {
        en: "B now gets about {bRps1} requests per second, which it manages, and A about {aRps1}. {served1} % is served, with B just as slow.",
        es: "Ahora B recibe unos {bRps1} pedidos por segundo, que alcanza a atender, y A unos {aRps1}. Se atiende el {served1} %, con B igual de lento.",
      },
      scene: { design: 1, from: 8, to: 25, play: true, focus: ["lb", "a", "b"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "Three equal servers sit behind a balancer that takes turns. One becomes slow and fails almost everything it gets. What share of the requests fails?",
        es: "Tres servidores iguales están detrás de un balanceador que alterna. Uno se pone lento y falla casi todo lo que recibe. ¿Qué parte de los pedidos falla?",
      },
      choices: [
        { id: "none", text: { en: "Almost none: the other two cover it", es: "Casi ninguno: los otros dos lo cubren" }, why: { en: "Taking turns, the slow one still gets one request in three.", es: "Alternando, el lento sigue recibiendo uno de cada tres." } },
        { id: "third", correct: true, text: { en: "About a third", es: "Más o menos un tercio" }, why: { en: "Yes: taking turns, each server gets a third, and the slow one fails nearly all of its own.", es: "Eso: alternando, cada servidor recibe un tercio, y el lento falla casi todo lo suyo." } },
        { id: "all", text: { en: "All of them", es: "Todos" }, why: { en: "The other two serve their share as always: the third that goes to the slow one fails.", es: "Los otros dos atienden lo suyo como siempre: falla el tercio que va al lento." } },
      ],
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "Taking turns is fair only when every server is equally fast.", es: "Alternar es justo solo si todos los servidores son igual de rápidos." },
        { en: "A slow server piles up requests in progress: sending each request to the one with fewest moves work away from it by itself.", es: "Un servidor lento acumula pedidos en curso: mandar cada pedido al que tiene menos le quita trabajo solo." },
        { en: "Capacity to spare does not help if the work goes to the wrong server.", es: "La capacidad de sobra no sirve si el trabajo va al servidor equivocado." },
      ],
      practice: "uneven-backends",
      scene: { design: 1, from: 0, to: 40 },
    },
  ],
};

/** The numbers lesson 8's text quotes, computed from its two runs (taking turns, or fewest in progress). */
export function balanceFigures(lesson: Lesson, runs: RunResult[]) {
  const [turns, least] = runs as [RunResult, RunResult];
  const b = lesson.designs[0]!.nodes.b!;
  const fault = lesson.run.faults![0]!;
  const rps = (lesson.designs[0]!.nodes.client!.phases as { rps: number }[])[0]!.rps;
  const from = fault.atUs / 1_000_000, end = lesson.run.endS;
  const capacity = Math.round((b.concurrency * 1_000_000) / b.service.meanUs);
  const sick = Math.round(capacity / (fault.factor as number));
  const perS = (run: RunResult) => 1_000_000 / run.sampleUs;
  const tens = (x: number) => Math.round(x / 10) * 10;
  return {
    rps,
    half: rps / 2,
    serverCapacity: capacity,
    calmUtil: Math.round(avg(turns, "a", 1, from, (s) => s.busy / s.servers) * 100),
    slowFrom: from,
    slowFactor: fault.factor as number,
    sickCapacity: sick,
    sickWaitS: (b.queueLimit as number) / sick,
    timeoutMs: lesson.designs[0]!.edges.e3!.policy!.timeoutUs / 1000,
    // The first two seconds after B falls ill fill its queue: the shares are from then on.
    served0: Math.round(servedShare(turns, from + 2, end) * 100),
    aUtil0: Math.round(avg(turns, "a", from + 2, end, (s) => s.busy / s.servers) * 100),
    bRps1: tens(avg(least, "b", from + 2, end, (s) => s.received) * perS(least)),
    aRps1: tens(avg(least, "a", from + 2, end, (s) => s.received) * perS(least)),
    served1: Math.round(servedShare(least, from + 2, end) * 100),
  };
}
