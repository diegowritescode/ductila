/*
 * Lesson 17, "What do you do with a message that always fails?": its designs, its script and the numbers its text
 * quotes. A queue of emails, a worker that sends them through a provider that fails now and then, and one email in
 * ten that goes to an address that does not exist. Handed out up to 50 times, the bad ones take the worker and the
 * queue fills; handed out once, every failure throws an email away; handed out 3 times, the bad ones wait in the
 * dead letters and nothing is lost.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, type Lesson } from "./model.ts";

const POISON = 0.1, FAILS = 0.2, CAPACITY = 200, OWN_US = 60_000;
const queueDesign = (deliveries: number): ModelDoc => ({
  schemaVersion: 1, id: `lesson-17-${deliveries}`, name: "Lesson 17",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 60 }], policy: { timeoutUs: 2 * S } },
    api: { id: "api", name: "API", kind: "service", instances: 1, concurrency: 50, queueLimit: 100, service: { dist: "lognormal", meanUs: 3_000, cv: 0.5 } },
    q: { id: "q", name: "Emails", kind: "queue", capacityMessages: CAPACITY, maxDeliveries: deliveries, poisonRatio: POISON },
    worker: { id: "worker", name: "Worker", kind: "worker", instances: 1, concurrency: 15, queueLimit: 0, service: { dist: "lognormal", meanUs: OWN_US, cv: 0.5 } },
    mail: { id: "mail", name: "Email provider", kind: "external", service: { dist: "lognormal", meanUs: 80_000, cv: 0.5 }, errorRate: FAILS },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "api", mode: "sync" },
    e2: { id: "e2", from: "api", to: "q", mode: "async" },
    e3: { id: "e3", from: "q", to: "worker", mode: "async" },
    e4: { id: "e4", from: "worker", to: "mail", mode: "sync", policy: { timeoutUs: 1 * S } },
  },
});

export const lesson: Lesson = {
  id: "a-message-that-always-fails",
  order: 17,
  title: { en: "What do you do with a message that always fails?", es: "¿Qué se hace con un mensaje que siempre falla?" },
  summary: {
    en: "Watch a few bad messages take a queue's worker and fill it, and how many times a message is worth handing out.",
    es: "Mira cómo unos pocos mensajes malos se quedan con el trabajador de una cola y la llenan, y cuántas veces vale la pena entregar un mensaje.",
  },
  designs: [queueDesign(50), queueDesign(3), queueDesign(1)],
  designLabels: [{ en: "Up to 50 deliveries", es: "Hasta 50 entregas" }, { en: "Up to 3 deliveries", es: "Hasta 3 entregas" }, { en: "One delivery", es: "Una entrega" }],
  names: {
    client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, q: { en: "Emails", es: "Correos" },
    worker: { en: "Worker", es: "Trabajador" }, mail: { en: "Email provider", es: "Proveedor de correo" },
  },
  layout: { client: { x: 0, y: 0 }, api: { x: 260, y: 0 }, q: { x: 520, y: 0 }, worker: { x: 780, y: 0 }, mail: { x: 1040, y: 0 } },
  run: { seed: 7, endS: 40 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What do you do with a message that always fails?", es: "¿Qué se hace con un mensaje que siempre falla?" },
      body: {
        en: "A queue that hands a message out again when it fails sounds like losing nothing. In this lesson you watch what a message that always fails does to it, and how many times a message is worth handing out. It takes about five minutes.",
        es: "Una cola que vuelve a entregar un mensaje cuando falla suena a no perder nada. En esta lección ves qué le hace un mensaje que siempre falla, y cuántas veces vale la pena entregar un mensaje. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-deliveries", primer: true,
      title: { en: "The piece: handing out again", es: "La pieza: volver a entregar" },
      body: {
        en: "When the worker fails on a message, the queue puts it back at the end of the line and hands it out again, up to {d0} times. After the last one, the message goes to the dead letters: it is kept aside for someone to look at.",
        es: "Cuando el trabajador falla con un mensaje, la cola lo pone otra vez al final de la fila y lo vuelve a entregar, hasta {d0} veces. Después de la última, el mensaje va a los mensajes fallidos: queda guardado aparte para que alguien lo revise.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["q"] },
    },
    {
      kind: "watch", id: "start",
      title: { en: "The emails", es: "Los correos" },
      body: {
        en: "{rps} emails arrive every second, and the worker sends up to {conc} at once. 1 email in {poisonIn} goes to an address that does not exist: it fails every time. And 1 call in {failsIn} to the email provider fails, but trying again works.",
        es: "Llegan {rps} correos por segundo, y el trabajador manda hasta {conc} a la vez. 1 de cada {poisonIn} correos va a una dirección que no existe: falla siempre. Y 1 de cada {failsIn} llamadas al proveedor de correo falla, pero al intentarlo otra vez funciona.",
      },
      scene: { design: 0, from: 0, to: 3, play: true },
    },
    {
      kind: "predict", id: "predict-many",
      title: { en: "Up to {d0} times", es: "Hasta {d0} veces" },
      question: {
        en: "Each email is handed out up to {d0} times. What happens in the next seconds?",
        es: "Cada correo se entrega hasta {d0} veces. ¿Qué pasa en los próximos segundos?",
      },
      choices: [
        {
          id: "fine",
          text: { en: "Nothing: the ones that fail are tried again, and that is all.", es: "Nada: los que fallan se intentan otra vez, y ya." },
          why: {
            en: "A bad email is tried again and again: {d0} deliveries of {ownMs} ms keep the worker busy {poisonHoldS} s for each one.",
            es: "Un correo malo se intenta una y otra vez: {d0} entregas de {ownMs} ms ocupan al trabajador {poisonHoldS} s por cada uno.",
          },
        },
        {
          id: "fills", correct: true,
          text: { en: "The queue fills and starts turning emails away.", es: "La cola se llena y empieza a rechazar correos." },
          why: {
            en: "Yes. Each bad email keeps the worker busy {d0} times, {poisonHoldS} s in all. {poisonPerS} arrive every second: they alone would need about {poisonSlots} at once, and the worker has {conc}.",
            es: "Eso. Cada correo malo ocupa al trabajador {d0} veces, {poisonHoldS} s en total. Llegan {poisonPerS} por segundo: solo ellos necesitarían unos {poisonSlots} a la vez, y el trabajador tiene {conc}.",
          },
        },
        {
          id: "lost",
          text: { en: "The emails that fail are lost.", es: "Se pierden los correos que fallan." },
          why: {
            en: "None is lost: the ones that fail go back to the queue. The trouble is that they come back too many times.",
            es: "No se pierde ninguno: los que fallan vuelven a la cola. El problema es que vuelven demasiadas veces.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 3 },
    },
    {
      kind: "watch", id: "fills",
      title: { en: "The same bad emails, again and again", es: "Los mismos correos malos, una y otra vez" },
      body: {
        en: "Within seconds the worker is full, mostly with the same bad emails coming back. The queue grows until it is full at second {fullS0}, and from then on it turns new emails away: {rejected0} by the end.",
        es: "En pocos segundos el trabajador está lleno, casi todo con los mismos correos malos que vuelven. La cola crece hasta llenarse en el segundo {fullS0}, y desde ahí rechaza correos nuevos: {rejected0} hasta el final.",
      },
      scene: { design: 0, from: 0, to: 40, play: true, focus: ["q", "worker"] },
    },
    {
      kind: "slide", id: "primer-at-least-once", primer: true,
      title: { en: "The piece: at most once, at least once", es: "La pieza: como mucho una vez, al menos una vez" },
      body: {
        en: "With a single delivery, an email whose sending fails is thrown away: nobody keeps it. That is at most once. With several deliveries, each email is sent at least once, as long as one of them works; the ones that fail every time go to the dead letters.",
        es: "Con una sola entrega, un correo cuyo envío falla se bota: nadie lo guarda. Eso es como mucho una vez. Con varias entregas, cada correo se manda al menos una vez, si alguna funciona; los que fallan todas van a los mensajes fallidos.",
      },
      scene: { design: 0, from: 0, to: 40, bare: true, focus: ["q"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What helps?", es: "¿Qué ayuda?" },
      question: {
        en: "Tomorrow the same emails come in. What change helps?",
        es: "Mañana llegan los mismos correos. ¿Qué cambio ayuda?",
      },
      choices: [
        {
          id: "once",
          text: { en: "Hand each email out only once.", es: "Entregar cada correo una sola vez." },
          why: {
            en: "The queue no longer fills, but about {lost2} emails are thrown away: about {poisonN} with a bad address, and about {goodLost2} good ones a second try would have sent.",
            es: "La cola ya no se llena, pero se botan unos {lost2} correos: unos {poisonN} con la dirección mala, y unos {goodLost2} buenos que un segundo intento habría mandado.",
          },
        },
        {
          id: "few", correct: true,
          text: { en: "Hand each email out a few times, and let the ones that keep failing go to the dead letters.", es: "Entregar cada correo unas pocas veces, y que los que siguen fallando vayan a los fallidos." },
          why: {
            en: "Yes. A failure of the provider goes away on the second or third try, and a bad email takes the worker only {d1} times before it is kept aside.",
            es: "Eso. Una falla del proveedor se pasa en el segundo o tercer intento, y un correo malo ocupa al trabajador solo {d1} veces antes de quedar guardado aparte.",
          },
        },
        {
          id: "workers",
          text: { en: "More workers.", es: "Más trabajadores." },
          why: {
            en: "It would help, at a high price: the bad emails alone would need about {poisonSlots} at once, to send {d0} times emails that will never go through.",
            es: "Ayudaría, a un precio alto: solo los correos malos necesitarían unos {poisonSlots} a la vez, para mandar {d0} veces correos que nunca van a pasar.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 40 },
    },
    {
      kind: "watch", id: "few",
      title: { en: "Up to {d1} times", es: "Hasta {d1} veces" },
      body: {
        en: "The bad emails go to the dead letters after {d1} tries: {dead1} kept to look at, nearly all with a bad address and a few good ones that failed {d1} times in a row. The queue never holds more than {maxQ1}, and no email is turned away or lost.",
        es: "Los correos malos van a los fallidos después de {d1} intentos: {dead1} guardados para revisar, casi todos de dirección mala y unos pocos buenos que fallaron {d1} veces seguidas. La cola nunca pasa de {maxQ1}, y no se rechaza ni se pierde ningún correo.",
      },
      scene: { design: 1, from: 0, to: 40, play: true, focus: ["q", "worker"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A queue gets 200 messages a second, and 1 in 100 always fails. Each delivery keeps a consumer busy 100 ms. With up to 50 deliveries, how many consumers do the messages that always fail take?",
        es: "Una cola recibe 200 mensajes por segundo, y 1 de cada 100 falla siempre. Cada entrega ocupa a un consumidor 100 ms. Con hasta 50 entregas, ¿cuántos consumidores ocupan los mensajes que fallan siempre?",
      },
      choices: [
        { id: "one", text: { en: "1: they are few", es: "1: son pocos" }, why: { en: "They are few, but each asks for 50 deliveries: 2 a second, each busy for 50 × 100 ms = 5 s, makes 10 at once.", es: "Son pocos, pero cada uno pide 50 entregas: 2 por segundo, cada uno ocupado 50 × 100 ms = 5 s, dan 10 a la vez." } },
        { id: "ten", correct: true, text: { en: "10", es: "10" }, why: { en: "Yes: 2 a second, each keeping a consumer busy 50 × 100 ms = 5 s, makes 10 at once.", es: "Eso: 2 por segundo, cada uno ocupando a un consumidor 50 × 100 ms = 5 s, dan 10 a la vez." } },
        { id: "fifty", text: { en: "50", es: "50" }, why: { en: "Each one takes 5 s, and 2 arrive every second: 10 at once, not 50.", es: "Cada uno ocupa 5 s, y llegan 2 por segundo: 10 a la vez, no 50." } },
      ],
      scene: { design: 1, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A message that always fails does not go through by trying more: every delivery takes a consumer.", es: "Un mensaje que siempre falla no pasa por intentarlo más: cada entrega ocupa a un consumidor." },
        { en: "With a single delivery, a passing failure throws a good message away.", es: "Con una sola entrega, una falla pasajera bota un mensaje bueno." },
        { en: "A few deliveries, then the dead letters: every message is processed at least once, and the poison is kept aside.", es: "Unas pocas entregas y después los mensajes fallidos: cada mensaje se procesa al menos una vez, y el veneno queda guardado aparte." },
      ],
      practice: "poison-message",
      scene: { design: 1, from: 0, to: 40 },
    },
  ],
};

/** The numbers lesson 17's text quotes, computed from its three runs (up to 50 deliveries, up to 3, one). */
export function deadLetterFigures(lesson: Lesson, runs: RunResult[]) {
  const [many, few, once] = runs as [RunResult, RunResult, RunResult];
  const d = lesson.designs[0]!.nodes;
  const q = (run: RunResult) => run.nodes.find((n) => n.id === "q")!;
  const qi = many.nodes.findIndex((n) => n.id === "q");
  const tens = (x: number) => Math.round(x / 10) * 10;
  const rps = (d.client!.phases as { rps: number }[])[0]!.rps;
  const d0 = d.q!.maxDeliveries as number, d1 = lesson.designs[1]!.nodes.q!.maxDeliveries as number;
  const ownMs = OWN_US / 1000;
  const poisonPerS = rps * POISON;
  const poisonHoldS = (d0 * OWN_US) / S;
  const perS = S / many.sampleUs;
  // About as many bad emails as the share says: the engine draws each one, and does not count them apart.
  const poisonN = tens(q(once).received * POISON);
  return {
    rps, conc: d.worker!.concurrency as number, d0, d1, ownMs,
    poisonIn: Math.round(1 / POISON), failsIn: Math.round(1 / FAILS),
    poisonPerS, poisonHoldS, poisonSlots: Math.round(poisonPerS * poisonHoldS),
    fullS0: Math.round(many.samples.findIndex((row) => row[qi]!.queued >= CAPACITY) / perS),
    rejected0: tens(q(many).rejected),
    dead1: tens(q(few).deadLettered),
    maxQ1: Math.max(...few.samples.map((row) => row[qi]!.queued)),
    lost2: tens(q(once).lost),
    poisonN,
    goodLost2: tens(q(once).lost - poisonN),
  };
}
