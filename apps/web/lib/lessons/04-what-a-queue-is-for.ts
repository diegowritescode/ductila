/*
 * Lesson 4, "What is a queue for?": its designs, its script and the numbers its text quotes.
 * A shop confirms each purchase only after the confirmation email is sent. A sale outruns the
 * mailer and the purchases fail with it; a queue takes the emails and the shop answers at once.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, servedShare, type Lesson } from "./model.ts";

const SALE = [{ fromUs: 0, rps: 50 }, { fromUs: 10 * S, rps: 300 }, { fromUs: 20 * S, rps: 50 }];
const mailDesign = (queue: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-4-${queue ? "queue" : "sync"}`, name: "Lesson 4",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: SALE, policy: { timeoutUs: 2 * S } },
    api: { id: "api", name: "API", kind: "service", instances: 1, concurrency: 500, queueLimit: 500, service: { dist: "const", meanUs: 2000 } },
    ...(queue ? { q: { id: "q", name: "Emails", kind: "queue", capacityMessages: 10_000 } } : {}),
    mailer: { id: "mailer", name: "Mailer", kind: "worker", instances: 1, concurrency: 10, queueLimit: 100, service: { dist: "const", meanUs: 100_000 } },
  },
  edges: queue
    ? { e1: { id: "e1", from: "client", to: "api", mode: "sync" }, e2: { id: "e2", from: "api", to: "q", mode: "async" }, e3: { id: "e3", from: "q", to: "mailer", mode: "async" } }
    : { e1: { id: "e1", from: "client", to: "api", mode: "sync" }, e2: { id: "e2", from: "api", to: "mailer", mode: "sync", policy: { timeoutUs: 1 * S } } },
});

export const lesson: Lesson = {
  id: "what-a-queue-is-for",
  order: 4,
  title: { en: "What is a queue for?", es: "¿Para qué sirve una cola?" },
  summary: {
    en: "Watch a shop fail in a sale because it waits for an email, a queue fix it, and what the queue costs.",
    es: "Mira una tienda fallar en una oferta porque espera a un correo, una cola arreglarlo, y lo que cuesta la cola.",
  },
  designs: [mailDesign(false), mailDesign(true)],
  designLabels: [{ en: "The shop waits for the email", es: "La tienda espera al correo" }, { en: "The email goes to a queue", es: "El correo va a una cola" }],
  names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, q: { en: "Emails", es: "Correos por enviar" }, mailer: { en: "Mailer", es: "Correos" } },
  layout: { client: { x: 0, y: 0 }, api: { x: 230, y: 0 }, q: { x: 460, y: 0 }, mailer: { x: 690, y: 0 } },
  run: { seed: 7, endS: 60 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What is a queue for?", es: "¿Para qué sirve una cola?" },
      body: {
        en: "When someone buys, the shop confirms the purchase and sends an email. If the confirmation waits for the email, the slowest service decides for everyone. In this lesson you watch a shop fail in a sale, a queue fix it, and what that costs. It takes about five minutes.",
        es: "Cuando alguien compra, la tienda confirma la compra y le manda un correo. Si la confirmación espera al correo, el servicio más lento decide por todos. En esta lección ves una tienda fallar en una oferta, una cola arreglarlo, y lo que eso cuesta. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-mailer", primer: true,
      title: { en: "The piece: the mailer", es: "La pieza: el servicio de correos" },
      body: {
        en: "The mailer sends up to {mailerConcurrency} emails at once, and each takes it {mailerMs} ms: a ceiling of {mailerCapacity} emails per second. Like any service it has a queue, here with room for {mailerQueue}. The API waits up to {timeoutS} s for each email; past that, it gives up and the purchase fails.",
        es: "El servicio de correos envía hasta {mailerConcurrency} correos a la vez, y cada uno le toma {mailerMs} ms: un techo de {mailerCapacity} correos por segundo. Como cualquier servicio, tiene una cola, aquí con {mailerQueue} puestos. La API espera hasta {timeoutS} s por cada correo; pasado eso, se rinde y la compra falla.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["mailer"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "A normal day", es: "Un día normal" },
      body: {
        en: "{calmRps} purchases per second arrive. The API confirms each one after its email is sent; at {calmRps} per second the mailer has room to spare, and every purchase goes through.",
        es: "Llegan {calmRps} compras por segundo. La API confirma cada una después de que sale su correo; con {calmRps} por segundo, al servicio de correos le sobra, y todas las compras salen.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-sale",
      title: { en: "The sale", es: "La oferta" },
      question: {
        en: "At second {saleFrom}, a sale begins: {spikeRps} purchases per second for {saleS} seconds, three times what the mailer can send. What happens to the purchases?",
        es: "En el segundo {saleFrom} empieza una oferta: {spikeRps} compras por segundo durante {saleS} segundos, el triple de lo que el servicio de correos puede enviar. ¿Qué pasa con las compras?",
      },
      choices: [
        {
          id: "slower",
          text: { en: "They all go through, only slower.", es: "Salen todas, solo que más lento." },
          why: {
            en: "There is not enough: {mailerCapacity} emails per second go out and {spikeRps} arrive. The mailer's queue fills in a second, and the purchases waiting on it run out of time.",
            es: "No alcanza: salen {mailerCapacity} correos por segundo y llegan {spikeRps}. La cola del servicio de correos se llena en un segundo, y las compras que esperan se quedan sin tiempo.",
          },
        },
        {
          id: "fail", correct: true,
          text: { en: "Almost all of them fail, though buying does not need the email.", es: "Fallan casi todas, aunque comprar no necesita el correo." },
          why: {
            en: "Yes. The API waits for the email; when the mailer falls short, the purchase fails with it.",
            es: "Eso. La API espera al correo; cuando el servicio de correos no da abasto, la compra falla con él.",
          },
        },
        {
          id: "faster",
          text: { en: "The mailer works faster to keep up.", es: "El servicio de correos trabaja más rápido para alcanzar." },
          why: {
            en: "A service does not speed up with the load: it stays at {mailerCapacity} per second, its ceiling.",
            es: "Un servicio no acelera con la carga: sigue en {mailerCapacity} por segundo, su techo.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "sale",
      title: { en: "The shop fails with the mailer", es: "La tienda falla con el correo" },
      body: {
        en: "The mailer's queue is full ({mailerQueue}). Each email waits there longer than the {timeoutS} s the API will wait, so even the emails that do go out arrive too late: during the sale only {spikeServed0} % of the purchases go through.",
        es: "La cola del servicio de correos está llena ({mailerQueue}). Cada correo espera ahí más que los {timeoutS} s que la API está dispuesta a esperar, así que hasta los correos que sí salen llegan tarde: durante la oferta solo sale el {spikeServed0} % de las compras.",
      },
      scene: { design: 0, from: 10, to: 22, play: true, focus: ["mailer"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What helps?", es: "¿Qué ayuda?" },
      question: {
        en: "The person buying does not need the email to have left before seeing “purchase confirmed”. The mailer cannot change. Which change helps?",
        es: "Quien compra no necesita que el correo haya salido para ver “compra confirmada”. El servicio de correos no puede cambiar. ¿Qué cambio ayuda?",
      },
      choices: [
        {
          id: "wait-longer",
          text: { en: "Have the API wait longer, 5 seconds.", es: "Que la API espere más, 5 segundos." },
          why: {
            en: "{spikeRps} come in and {mailerCapacity} go out: the queue fills all the same, and whoever buys waits 5 seconds for nothing.",
            es: "Entran {spikeRps} y salen {mailerCapacity}: la cola se llena igual, y quien compra espera 5 segundos para nada.",
          },
        },
        {
          id: "queue", correct: true,
          text: { en: "Leave the email in a queue and confirm the purchase at once.", es: "Dejar el correo en una cola y confirmar la compra enseguida." },
          why: {
            en: "Yes. The API no longer waits for the email: it leaves it in the queue and answers. The mailer sends them at its own pace.",
            es: "Eso. La API ya no espera al correo: lo deja en la cola y responde. El servicio de correos los envía a su ritmo.",
          },
        },
        {
          id: "more-api",
          text: { en: "More instances of the API.", es: "Más instancias de la API." },
          why: {
            en: "What falls short is the mailer: more instances of the API would send it the same emails.",
            es: "El que no da abasto es el servicio de correos: más instancias de la API le mandarían los mismos correos.",
          },
        },
      ],
      scene: { design: 0, from: 10, to: 22 },
    },
    {
      kind: "slide", id: "primer-queue", primer: true,
      title: { en: "The piece: a message queue", es: "La pieza: una cola de mensajes" },
      body: {
        en: "A message queue keeps work to be done, here the emails to send, with room for {queueCapacity}. Whoever leaves a message does not wait for it: they leave it and go on. On the other side, the mailer takes the next one each time it is free. That is the difference from a service's queue: there, whoever arrives waits for the answer.",
        es: "Una cola de mensajes guarda trabajo por hacer, aquí los correos por enviar, con lugar para {queueCapacity}. Quien deja un mensaje no lo espera: lo deja y sigue. Del otro lado, el servicio de correos toma el siguiente cada vez que se libera. Esa es la diferencia con la cola de un servicio: ahí, quien llega espera la respuesta.",
      },
      scene: { design: 1, from: 0, to: 0, bare: true, focus: ["q"] },
    },
    {
      kind: "watch", id: "fixed",
      title: { en: "With a queue", es: "Con una cola" },
      body: {
        en: "With the queue, the API confirms each purchase in about {apiMs} ms, and {served1} % go through. During the sale the queue grows by about {growRps} emails per second: {spikeRps} come in and {mailerCapacity} go out. When the sale ends it holds about {backlog} emails.",
        es: "Con la cola, la API confirma cada compra en unos {apiMs} ms, y sale el {served1} %. Durante la oferta la cola crece unos {growRps} correos por segundo: entran {spikeRps} y salen {mailerCapacity}. Cuando termina la oferta tiene unos {backlog} correos.",
      },
      scene: { design: 1, from: 10, to: 20, play: true, focus: ["q"] },
    },
    {
      kind: "predict", id: "predict-drain",
      title: { en: "How long until it empties?", es: "¿Cuánto tarda en vaciarse?" },
      question: {
        en: "The sale ended with about {backlog} emails in the queue. {calmRps} per second still come in, and {mailerCapacity} go out. How long until the queue is empty?",
        es: "La oferta terminó con unos {backlog} correos en la cola. Siguen entrando {calmRps} por segundo, y salen {mailerCapacity}. ¿Cuánto tarda en vaciarse?",
      },
      choices: [
        { id: "naive", text: { en: "About {naiveS} seconds", es: "Unos {naiveS} segundos" }, why: { en: "That would be if nothing else came in. {calmRps} per second still arrive, so it empties at {mailerCapacity} − {calmRps} per second.", es: "Eso sería si no entrara nada más. Siguen llegando {calmRps} por segundo, así que se vacía a {mailerCapacity} − {calmRps} por segundo." } },
        { id: "net", correct: true, text: { en: "About {drainCalc} seconds", es: "Unos {drainCalc} segundos" }, why: { en: "Yes: it empties at what goes out minus what keeps coming in, {mailerCapacity} − {calmRps} per second. {backlog} at that pace takes about {drainCalc} seconds.", es: "Eso: se vacía a lo que sale menos lo que sigue entrando, {mailerCapacity} − {calmRps} por segundo. {backlog} a ese ritmo tardan unos {drainCalc} segundos." } },
        { id: "never", text: { en: "It never empties", es: "No se vacía nunca" }, why: { en: "It does: more goes out ({mailerCapacity}) than comes in ({calmRps}). It would never empty only if as much came in as goes out.", es: "Sí se vacía: sale más ({mailerCapacity}) de lo que entra ({calmRps}). Solo no se vaciaría si entrara tanto como sale." } },
      ],
      scene: { design: 1, from: 10, to: 20 },
    },
    {
      kind: "watch", id: "drain",
      title: { en: "The cost: the delay", es: "El costo: la demora" },
      body: {
        en: "The queue empties about {drainS} seconds after the sale, as the sum said. The last emails of the sale leave that long after their purchase. That is the cost of a queue: the delay. For an email it is fine; for something the person needs to see at once, it is not.",
        es: "La cola se vacía unos {drainS} segundos después de la oferta, como daba la cuenta. Los últimos correos de la oferta salen ese tiempo después de su compra. Ese es el costo de una cola: la demora. Para un correo está bien; para algo que la persona necesita ver al momento, no.",
      },
      scene: { design: 1, from: 20, to: 60, play: true, focus: ["q"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "In the same shop, which of these jobs can go to a queue, so the purchase is confirmed without waiting for it?",
        es: "En la misma tienda, ¿cuál de estos trabajos puede ir a una cola, para confirmar la compra sin esperarlo?",
      },
      choices: [
        { id: "charge", text: { en: "Charging the card", es: "Cobrar la tarjeta" }, why: { en: "The shop must know the charge went through before it confirms: whoever buys needs that result now.", es: "La tienda tiene que saber que el cobro salió antes de confirmar: quien compra necesita ese resultado ya." } },
        { id: "invoice", correct: true, text: { en: "Making the PDF invoice and emailing it", es: "Hacer la factura en PDF y mandarla por correo" }, why: { en: "Yes: nobody needs it in the same second. It can wait in a queue while the purchase is confirmed.", es: "Eso: nadie la necesita en el mismo segundo. Puede esperar en una cola mientras la compra se confirma." } },
        { id: "stock", text: { en: "Checking there is stock left", es: "Revisar que quede inventario" }, why: { en: "If there is none, the purchase cannot be confirmed: the answer is needed before replying.", es: "Si no queda, la compra no se puede confirmar: la respuesta hace falta antes de responder." } },
      ],
      scene: { design: 1, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "If the caller does not need the result at once, leave the work in a queue and answer.", es: "Si quien llama no necesita el resultado al momento, deja el trabajo en una cola y responde." },
        { en: "The queue absorbs the spike; the consumer empties it at its own pace, no faster.", es: "La cola absorbe el pico; el consumidor la vacía a su ritmo, no más rápido." },
        { en: "The cost is the delay: a backlog empties at what goes out minus what keeps coming in.", es: "El costo es la demora: un atraso se vacía a lo que sale menos lo que sigue entrando." },
      ],
      practice: "async-queue",
      scene: { design: 1, from: 0, to: 60 },
    },
  ],
};

/** The numbers lesson 4's text quotes, computed from its two runs (the shop waits for the email, or leaves it in a queue). */
export function queueFigures(lesson: Lesson, runs: RunResult[]) {
  const [sync, queued] = runs as [RunResult, RunResult];
  const mailer = lesson.designs[0]!.nodes.mailer!;
  const phases = lesson.designs[0]!.nodes.client!.phases as { fromUs: number; rps: number }[];
  const saleFrom = phases[1]!.fromUs / 1_000_000, saleEnd = phases[2]!.fromUs / 1_000_000;
  const capacity = Math.round((mailer.instances * mailer.concurrency * 1_000_000) / mailer.service.meanUs);
  const q = queued.nodes.findIndex((n) => n.id === "q");
  const perS = 1_000_000 / queued.sampleUs;
  const backlog = Math.round(queued.samples[saleEnd * perS - 1]![q]!.queued / 100) * 100;
  // When the queue is empty again, counted from the end of the sale.
  const empty = queued.samples.findIndex((row, i) => i >= saleEnd * perS && row[q]!.queued === 0);
  return {
    calmRps: phases[0]!.rps,
    spikeRps: phases[1]!.rps,
    saleFrom,
    saleS: saleEnd - saleFrom,
    mailerConcurrency: mailer.concurrency,
    mailerMs: mailer.service.meanUs / 1000,
    mailerCapacity: capacity,
    mailerQueue: mailer.queueLimit as number,
    timeoutS: lesson.designs[0]!.edges.e2!.policy!.timeoutUs / 1_000_000,
    spikeServed0: Math.round(servedShare(sync, saleFrom, saleEnd) * 100),
    queueCapacity: lesson.designs[1]!.nodes.q!.capacityMessages as number,
    apiMs: Math.round(queued.latency.p50Us / 1000),
    served1: Math.round(servedShare(queued, 0, lesson.run.endS) * 100),
    growRps: phases[1]!.rps - capacity,
    backlog,
    naiveS: Math.round(backlog / capacity),
    drainCalc: Math.round(backlog / (capacity - phases[0]!.rps)),
    drainS: Math.round(empty / perS - saleEnd),
  };
}
