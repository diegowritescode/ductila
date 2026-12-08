/*
 * Lesson 20, "Why does a retry charge twice?": its designs, its script and the numbers its text quotes.
 * An app that pays for every order through a checkout and a payment provider, and tries again when the answer is
 * late or a failure. The provider turns slow: answers come after the app has stopped waiting, the app tries again,
 * and the provider charges again. Without retries no one is charged twice, but orders are lost; with an idempotency
 * key on the payment call, the retries stay and each order is charged once.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, servedShare, type Lesson } from "./model.ts";

const MS = 1000;
const payDesign = (n: number, retries: number, key: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-20-${n}`, name: "Lesson 20",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 100 }], policy: { timeoutUs: 2 * S, maxRetries: retries, backoffBaseUs: 200 * MS, jitter: true } },
    shop: { id: "shop", name: "Checkout", kind: "service", instances: 2, concurrency: 200, queueLimit: 200, service: { dist: "lognormal", meanUs: 15 * MS, cv: 0.5 } },
    pay: { id: "pay", name: "Payment provider", kind: "external", service: { dist: "lognormal", meanUs: 400 * MS, cv: 0.5 }, errorRate: 0.02, sideEffect: true },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "shop", mode: "sync" },
    e2: { id: "e2", from: "shop", to: "pay", mode: "sync", ...(key ? { idempotencyKey: true } : {}), policy: { timeoutUs: 3 * S } },
  },
});

export const lesson: Lesson = {
  id: "why-a-retry-charges-twice",
  order: 20,
  title: { en: "Why does a retry charge twice?", es: "¿Por qué un reintento cobra dos veces?" },
  summary: {
    en: "Watch an app charge its customers twice while every dashboard looks fine, why turning off the retries trades double charges for lost orders, and how an idempotency key makes a retry safe.",
    es: "Mira una app cobrarles dos veces a sus clientes mientras todos los tableros se ven bien, por qué apagar los reintentos cambia cobros dobles por pedidos perdidos, y cómo una clave de idempotencia vuelve seguro un reintento.",
  },
  designs: [payDesign(0, 2, false), payDesign(1, 0, false), payDesign(2, 2, true)],
  designLabels: [{ en: "The app retries", es: "La app reintenta" }, { en: "No retries", es: "Sin reintentos" }, { en: "Retries with a key", es: "Reintentos con clave" }],
  names: { client: { en: "Customers' app", es: "App de clientes" }, shop: { en: "Checkout", es: "Checkout" }, pay: { en: "Payment provider", es: "Pasarela de pagos" } },
  layout: { client: { x: 0, y: 0 }, shop: { x: 280, y: 0 }, pay: { x: 560, y: 0 } },
  run: { seed: 7, endS: 30, faults: [{ node: "pay", kind: "slow", atUs: 10 * S, untilUs: 25 * S, factor: 4 }] },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "Why does a retry charge twice?", es: "¿Por qué un reintento cobra dos veces?" },
      body: {
        en: "Trying again is how a client gets past a failure. For reading, a second time is harmless. For charging a card, a second time is a second charge. In this lesson you watch an app charge its customers twice without anything failing, and the piece that makes a retry safe. It takes about five minutes.",
        es: "Volver a intentar es como un cliente supera un fallo. Para leer, una segunda vez no hace daño. Para cobrar una tarjeta, una segunda vez es un segundo cobro. En esta lección ves una app cobrarles dos veces a sus clientes sin que nada falle, y la pieza que vuelve seguro un reintento. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-retry", primer: true,
      title: { en: "The piece: an app that tries again", es: "La pieza: una app que vuelve a intentar" },
      body: {
        en: "The app sends each order to the checkout, which asks the payment provider to charge the card: about {payMs} ms, and {errPct} % of the charges fail. The app waits up to {timeoutS} s. With no answer by then, or with a failure, it tries again, up to {retries} times.",
        es: "La app manda cada pedido al checkout, que le pide a la pasarela de pagos cobrar la tarjeta: unos {payMs} ms, y el {errPct} % de los cobros falla. La app espera hasta {timeoutS} s. Si para entonces no hay respuesta, o llega un fallo, vuelve a intentar, hasta {retries} veces.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["client", "pay"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "A normal night", es: "Una noche normal" },
      body: {
        en: "{rps} orders arrive per second. Now and then a charge fails, and the app's second try saves the order. Each order is charged once.",
        es: "Llegan {rps} pedidos por segundo. De vez en cuando un cobro falla, y el segundo intento de la app salva el pedido. A cada pedido se le cobra una vez.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "watch", id: "slow",
      title: { en: "The provider turns slow", es: "La pasarela se pone lenta" },
      body: {
        en: "At second {slowFrom} the provider starts taking {factor} times longer, about {slowMs} ms. Many answers now come after the app has stopped waiting. The app tries again, and the provider, which never stopped working on the first try, charges again. {share0} % of the orders are served, and there are {dup0} charges too many.",
        es: "En el segundo {slowFrom}, la pasarela empieza a tardar {factor} veces más, unos {slowMs} ms. Muchas respuestas llegan ahora cuando la app ya dejó de esperar. La app vuelve a intentar, y la pasarela, que nunca dejó de trabajar en el primer intento, cobra otra vez. Se atiende el {share0} % de los pedidos, y hay {dup0} cobros de más.",
      },
      scene: { design: 0, from: 8, to: 30, play: true, focus: ["pay"] },
    },
    {
      kind: "predict", id: "predict-retries",
      title: { en: "No more retries?", es: "¿Sin reintentos?" },
      question: {
        en: "The app stops trying again. What happens?",
        es: "La app deja de volver a intentar. ¿Qué pasa?",
      },
      choices: [
        {
          id: "fixed",
          text: { en: "No double charges, and every order still goes through.", es: "No hay cobros dobles, y todos los pedidos siguen saliendo." },
          why: {
            en: "No double charges, true. But nobody saves the orders whose charge fails or whose answer comes late: {share1} % are served.",
            es: "No hay cobros dobles, cierto. Pero nadie salva los pedidos cuyo cobro falla o cuya respuesta llega tarde: se atiende el {share1} %.",
          },
        },
        {
          id: "trade", correct: true,
          text: { en: "No double charges, but orders are lost.", es: "No hay cobros dobles, pero se pierden pedidos." },
          why: {
            en: "Yes. Each order is charged at most once, and the ones that fail or come late stay lost: {share1} % are served.",
            es: "Eso. A cada pedido se le cobra a lo sumo una vez, y los que fallan o llegan tarde se quedan perdidos: se atiende el {share1} %.",
          },
        },
      ],
      scene: { design: 1, from: 8, to: 30 },
    },
    {
      kind: "watch", id: "no-retries",
      title: { en: "No retries", es: "Sin reintentos" },
      body: {
        en: "No order is charged twice. But {share1} % of the orders are served: every charge that fails, and every answer that comes after {timeoutS} s, is an order lost.",
        es: "A ningún pedido se le cobra dos veces. Pero se atiende el {share1} % de los pedidos: cada cobro que falla, y cada respuesta que llega después de {timeoutS} s, es un pedido perdido.",
      },
      scene: { design: 1, from: 8, to: 30, play: true, focus: ["client"] },
    },
    {
      kind: "slide", id: "primer-key", primer: true,
      title: { en: "The piece: an idempotency key", es: "La pieza: una clave de idempotencia" },
      body: {
        en: "The call to the provider carries a key that names the order. The provider charges once per key. A repeat whose charge is already done gets the first answer at once; one that arrives while the first is still in progress is not charged again.",
        es: "La llamada a la pasarela lleva una clave que nombra el pedido. La pasarela cobra una vez por clave. A una repetición cuyo cobro ya está hecho le responde de una vez lo de la primera; una que llega mientras la primera sigue en curso no se vuelve a cobrar.",
      },
      scene: { design: 2, from: 0, to: 0, bare: true, focus: ["shop", "pay"] },
    },
    {
      kind: "predict", id: "predict-key",
      title: { en: "Retries with a key", es: "Reintentos con clave" },
      question: {
        en: "The app keeps its retries, and the call to the provider carries a key. What happens?",
        es: "La app conserva sus reintentos, y la llamada a la pasarela lleva una clave. ¿Qué pasa?",
      },
      choices: [
        {
          id: "both", correct: true,
          text: { en: "No double charges, and the retries still save orders.", es: "No hay cobros dobles, y los reintentos siguen salvando pedidos." },
          why: {
            en: "Yes: the provider charges once per order however many times it is asked, and a repeat of a charge already done is answered at once.",
            es: "Eso: la pasarela cobra una vez por pedido por muchas veces que se lo pidan, y a la repetición de un cobro ya hecho le responde de una vez.",
          },
        },
        {
          id: "fewer",
          text: { en: "Fewer double charges, not none.", es: "Menos cobros dobles, no ninguno." },
          why: {
            en: "None: the provider charges once per key, whatever the number of repeats.",
            es: "Ninguno: la pasarela cobra una vez por clave, sin importar cuántas repeticiones lleguen.",
          },
        },
        {
          id: "lost",
          text: { en: "No double charges, but fewer orders served.", es: "No hay cobros dobles, pero se atienden menos pedidos." },
          why: {
            en: "The retries still work, and a repeat of a charge already done comes back at once: {share2} % of the orders are served, no fewer than before.",
            es: "Los reintentos siguen funcionando, y la repetición de un cobro ya hecho vuelve de una vez: se atiende el {share2} % de los pedidos, no menos que antes.",
          },
        },
      ],
      scene: { design: 2, from: 8, to: 30 },
    },
    {
      kind: "watch", id: "key",
      title: { en: "Retries with a key", es: "Reintentos con clave" },
      body: {
        en: "No order is charged twice, and {share2} % of the orders are served. {dedup2} repeats were answered from their key, at once, without a new charge.",
        es: "A ningún pedido se le cobra dos veces, y se atiende el {share2} % de los pedidos. {dedup2} repeticiones se respondieron con su clave, de una vez, sin un cobro nuevo.",
      },
      scene: { design: 2, from: 8, to: 30, play: true, focus: ["pay"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A worker takes orders from a queue and emails each customer a receipt. When the worker does not confirm a message in time, the queue hands it out again, and some customers get two receipts. What fixes it?",
        es: "Un worker toma pedidos de una cola y le manda a cada cliente un recibo por correo. Cuando el worker no confirma un mensaje a tiempo, la cola lo vuelve a entregar, y algunos clientes reciben dos recibos. ¿Qué lo arregla?",
      },
      choices: [
        { id: "key", correct: true, text: { en: "A key per order on the call to the email service", es: "Una clave por pedido en la llamada al servicio de correo" }, why: { en: "Yes: the email service sends once per key, however many times the message is handed out.", es: "Eso: el servicio de correo envía una vez por clave, por muchas veces que se entregue el mensaje." } },
        { id: "once", text: { en: "Hand each message out only once", es: "Entregar cada mensaje una sola vez" }, why: { en: "No more double receipts, but a message whose worker fails is lost: the same trade as turning off the retries.", es: "Se acaban los recibos dobles, pero un mensaje cuyo worker falla se pierde: el mismo cambio que apagar los reintentos." } },
        { id: "time", text: { en: "Give the worker more time before the queue hands the message out again", es: "Darle al worker más tiempo antes de que la cola vuelva a entregar el mensaje" }, why: { en: "Fewer repeats, but any slow moment brings them back. Only the key makes a repeat harmless.", es: "Menos repeticiones, pero cualquier momento lento las trae de vuelta. Solo la clave vuelve inofensiva una repetición." } },
      ],
      scene: { design: 2, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A retry is safe only when doing the work twice does no harm: reading, yes; charging a card, no.", es: "Un reintento es seguro solo cuando hacer el trabajo dos veces no hace daño: leer, sí; cobrar una tarjeta, no." },
        { en: "When a call is slow, the caller cannot tell whether it was done: it tries again, and the work is done again.", es: "Cuando una llamada tarda, quien llama no sabe si se hizo: vuelve a intentar, y el trabajo se hace otra vez." },
        { en: "An idempotency key makes the repeat harmless: the work is done once per key, and a repeat gets the first answer. Turning off the retries loses orders instead.", es: "Una clave de idempotencia vuelve inofensiva la repetición: el trabajo se hace una vez por clave, y la repetición recibe la primera respuesta. Apagar los reintentos, en cambio, pierde pedidos." },
      ],
      practice: "double-charge",
      scene: { design: 2, from: 0, to: 30 },
    },
  ],
};

/** The numbers lesson 20's text quotes, computed from its three runs (retries, no retries, retries with a key). */
export function retryKeyFigures(lesson: Lesson, runs: RunResult[]) {
  const [retries, none, keyed] = runs as [RunResult, RunResult, RunResult];
  const client = lesson.designs[0]!.nodes.client!;
  const pay = lesson.designs[0]!.nodes.pay!;
  const fault = lesson.run.faults![0]!;
  const policy = client.policy as { timeoutUs: number; maxRetries: number };
  const rps = (client.phases as { rps: number }[])[0]!.rps;
  const end = lesson.run.endS, factor = fault.factor!;
  const payMs = pay.service.meanUs / MS;
  const at = (r: RunResult) => r.nodes.find((n) => n.id === "pay")!;
  return {
    rps, payMs, errPct: Math.round((pay.errorRate as number) * 100), timeoutS: policy.timeoutUs / S, retries: policy.maxRetries,
    slowFrom: fault.atUs / S, factor, slowMs: payMs * factor,
    share0: Math.round(servedShare(retries, 0, end) * 100),
    dup0: at(retries).duplicates ?? 0,
    share1: Math.round(servedShare(none, 0, end) * 100),
    share2: Math.round(servedShare(keyed, 0, end) * 100),
    dedup2: at(keyed).deduplicated ?? 0,
  };
}
