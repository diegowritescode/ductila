/*
 * Lesson 10, "Why does an incident have more than one cause?": its designs, its script and the numbers
 * its text quotes. A sale triples a shop's traffic; each order reads the database and then waits for
 * the mailer, and every caller retries three times at once. The mailer cannot keep up with the sale,
 * the database slows down for three seconds in the middle of it, and the retries keep it down after
 * the sale. A queue for the emails fixes the first cause, a retry budget the second; only both
 * together bring the shop back.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

type Fix = "none" | "queue" | "both";
const saleDesign = (fix: Fix): ModelDoc => {
  const retries = fix === "both" ? { maxRetries: 2, backoffBaseUs: 100_000, jitter: true, budgetRatio: 0.1 } : { maxRetries: 3 };
  const queued = fix !== "none";
  return {
    schemaVersion: 1, id: `lesson-10-${fix}`, name: "Lesson 10",
    nodes: {
      client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 100 }, { fromUs: 15 * S, rps: 300 }, { fromUs: 30 * S, rps: 100 }], policy: { timeoutUs: 1_500_000, ...retries } },
      api: { id: "api", name: "API", kind: "service", instances: 1, concurrency: 300, queueLimit: 1000, service: { dist: "const", meanUs: 2000 } },
      db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 20, queueLimit: 1000, service: { dist: "lognormal", meanUs: 50_000, cv: 0.6 } },
      ...(queued ? { q: { id: "q", name: "Emails", kind: "queue", capacityMessages: 20_000 } } : {}),
      mailer: { id: "mailer", name: "Mailer", kind: "worker", instances: 1, concurrency: 15, queueLimit: 300, service: { dist: "const", meanUs: 100_000 } },
    },
    edges: {
      e1: { id: "e1", from: "client", to: "api", mode: "sync" },
      e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 600_000, ...retries } },
      ...(queued
        ? { e3: { id: "e3", from: "api", to: "q", mode: "async" }, e4: { id: "e4", from: "q", to: "mailer", mode: "async" } }
        : { e3: { id: "e3", from: "api", to: "mailer", mode: "sync", policy: { timeoutUs: 800_000, maxRetries: 3 } } }),
    },
  };
};

export const lesson: Lesson = {
  id: "why-incidents-compound",
  order: 10,
  title: { en: "Why does an incident have more than one cause?", es: "¿Por qué un incidente tiene más de una causa?" },
  summary: {
    en: "Watch a sale take a shop down for two different reasons, and see that fixing one of them is not enough.",
    es: "Mira una oferta tumbar una tienda por dos razones distintas, y ve que arreglar una sola no alcanza.",
  },
  designs: [saleDesign("none"), saleDesign("queue"), saleDesign("both")],
  designLabels: [
    { en: "As it was", es: "Como estaba" },
    { en: "Emails in a queue", es: "Correos en una cola" },
    { en: "A queue and a retry budget", es: "Cola y presupuesto de reintentos" },
  ],
  names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, db: { en: "Database", es: "Base de datos" }, q: { en: "Emails", es: "Correos por enviar" }, mailer: { en: "Mailer", es: "Correos" } },
  layout: { client: { x: 0, y: 0 }, api: { x: 230, y: 0 }, db: { x: 460, y: -120 }, q: { x: 460, y: 120 }, mailer: { x: 690, y: 120 } },
  run: { seed: 7, endS: 60, faults: [{ node: "db", kind: "slow", atUs: 20 * S, untilUs: 23 * S, factor: 3 }] },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "Why does an incident have more than one cause?", es: "¿Por qué un incidente tiene más de una causa?" },
      body: {
        en: "After an outage, everyone looks for the cause. Real incidents rarely have just one. In this lesson you watch a sale take a shop down, look for what broke, and see what happens when you fix only one thing. It takes about six minutes.",
        es: "Después de una caída, todos buscan la causa. Los incidentes reales casi nunca tienen una sola. En esta lección ves una oferta tumbar una tienda, buscas qué se rompió, y ves qué pasa si arreglas una sola cosa. Toma unos seis minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "A normal day", es: "Un día normal" },
      body: {
        en: "{calmRps} orders per second arrive. Each one reads the database, which manages about {dbCapacity} per second, and then waits for the mailer, which sends about {mailerCapacity}. If a call fails, the client and the API retry it {retries} times, at once. Everything goes through.",
        es: "Llegan {calmRps} pedidos por segundo. Cada uno lee la base de datos, que puede con unos {dbCapacity} por segundo, y después espera al servicio de correos, que envía unos {mailerCapacity}. Si una llamada falla, el cliente y la API la reintentan {retries} veces, de inmediato. Todo sale.",
      },
      scene: { design: 0, from: 0, to: 15, play: true },
    },
    {
      kind: "predict", id: "predict-sale",
      title: { en: "The sale", es: "La oferta" },
      question: {
        en: "At second {saleFrom} a sale triples the traffic, {saleRps} orders per second, until second {saleUntil}. What gives way first?",
        es: "En el segundo {saleFrom} una oferta triplica el tráfico, {saleRps} pedidos por segundo, hasta el segundo {saleUntil}. ¿Qué cede primero?",
      },
      choices: [
        {
          id: "db",
          text: { en: "The database.", es: "La base de datos." },
          why: {
            en: "It manages {dbCapacity} per second and gets {saleRps}: it holds. The mailer sends {mailerCapacity} and every order waits for it.",
            es: "Puede con {dbCapacity} por segundo y le llegan {saleRps}: aguanta. El servicio de correos envía {mailerCapacity}, y cada pedido lo espera.",
          },
        },
        {
          id: "mailer", correct: true,
          text: { en: "The mailer, and with it every order.", es: "El servicio de correos, y con él cada pedido." },
          why: {
            en: "Yes. It sends {mailerCapacity} per second and {saleRps} arrive; each order waits for its email, so the orders fail with it.",
            es: "Eso. Envía {mailerCapacity} por segundo y llegan {saleRps}; cada pedido espera su correo, así que los pedidos fallan con él.",
          },
        },
        {
          id: "nothing",
          text: { en: "Nothing: it only lasts {saleS} seconds.", es: "Nada: dura solo {saleS} segundos." },
          why: {
            en: "{saleS} seconds is long enough: the mailer is short by {mailerShort} per second from the first one.",
            es: "{saleS} segundos alcanzan: al servicio de correos le faltan {mailerShort} por segundo desde el primero.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 15 },
    },
    {
      kind: "watch", id: "sale",
      title: { en: "The mailer gives way", es: "Cede el correo" },
      body: {
        en: "The mailer works at 100 % and during the sale {sale0} % is served. At second {slowFrom}, on top of that, the database becomes {slowFactor} times slower for {slowS} seconds.",
        es: "El servicio de correos trabaja al 100 % y durante la oferta se atiende el {sale0} %. En el segundo {slowFrom}, además, la base de datos se pone {slowFactor} veces más lenta durante {slowS} segundos.",
      },
      scene: { design: 0, from: 13, to: 23, play: true, focus: ["mailer", "db"] },
    },
    {
      kind: "watch", id: "after",
      title: { en: "The sale is over. The outage is not", es: "Terminó la oferta. La caída, no" },
      body: {
        en: "The sale ends at second {saleUntil}, the mailer has nothing to do, and the shop is still down: {after0} % is served. The database gets about {dbAfter0} calls per second for a ceiling of {dbCapacity}: retries of retries.",
        es: "La oferta termina en el segundo {saleUntil}, el servicio de correos queda sin trabajo, y la tienda sigue caída: se atiende el {after0} %. A la base de datos le llegan unas {dbAfter0} llamadas por segundo para un techo de {dbCapacity}: reintentos de reintentos.",
      },
      scene: { design: 0, from: 23, to: 60, play: true, focus: ["db", "mailer"] },
    },
    {
      kind: "predict", id: "predict-queue",
      title: { en: "Fix the first cause", es: "Arreglar la primera causa" },
      question: {
        en: "The emails go to a queue, and the shop no longer waits for the mailer. What happens now?",
        es: "Los correos van a una cola, y la tienda deja de esperar al servicio de correos. ¿Qué pasa ahora?",
      },
      choices: [
        {
          id: "fixed",
          text: { en: "Fixed: the mailer was the cause.", es: "Arreglado: la causa era el correo." },
          why: {
            en: "It was one cause. The database still slows down at second {slowFrom}, and nothing stops the retries.",
            es: "Era una causa. La base de datos se sigue poniendo lenta en el segundo {slowFrom}, y nada frena los reintentos.",
          },
        },
        {
          id: "half", correct: true,
          text: { en: "The sale goes better, and the shop still stays down after it.", es: "La oferta va mejor, y la tienda igual queda caída después." },
          why: {
            en: "Yes. Without the wait for the mailer the sale holds until the database slows down; from then on the retries keep it under water.",
            es: "Eso. Sin esperar al correo la oferta aguanta hasta que la base de datos se pone lenta; desde ahí los reintentos la mantienen ahogada.",
          },
        },
        {
          id: "worse",
          text: { en: "Worse: the queue piles up the emails.", es: "Peor: la cola acumula los correos." },
          why: {
            en: "It piles them up, and they go out later: that is its cost, not a new outage. The shop answers in {apiMs} ms.",
            es: "Los acumula, y salen más tarde: ese es su costo, no una caída nueva. La tienda responde en {apiMs} ms.",
          },
        },
      ],
      scene: { design: 1, from: 0, to: 15 },
    },
    {
      kind: "watch", id: "queue",
      title: { en: "Half fixed", es: "Medio arreglado" },
      body: {
        en: "With the queue, the sale holds until second {slowFrom}: {sale1} % of it is served. Then the database slows down, the retries pile up, and after the sale {after1} % is served, as before.",
        es: "Con la cola, la oferta aguanta hasta el segundo {slowFrom}: se atiende el {sale1} % de ella. Después la base de datos se pone lenta, los reintentos se acumulan, y después de la oferta se atiende el {after1} %, como antes.",
      },
      scene: { design: 1, from: 13, to: 45, play: true, focus: ["db"] },
    },
    {
      kind: "predict", id: "predict-budget",
      title: { en: "The second cause", es: "La segunda causa" },
      question: {
        en: "What is still missing for the shop to come back after the sale?",
        es: "¿Qué falta para que la tienda vuelva después de la oferta?",
      },
      choices: [
        {
          id: "bigger-queue",
          text: { en: "A bigger queue for the emails.", es: "Una cola más grande para los correos." },
          why: {
            en: "The emails are fine now. What keeps the shop down is the database, and what keeps it overloaded are the retries.",
            es: "Los correos ya están bien. Lo que mantiene caída la tienda es la base de datos, y lo que la mantiene sobrecargada son los reintentos.",
          },
        },
        {
          id: "budget", correct: true,
          text: { en: "Fewer retries, with a wait between them and a budget of {budgetPct} % of the traffic.", es: "Menos reintentos, con espera entre uno y otro y un presupuesto del {budgetPct} % del tráfico." },
          why: {
            en: "Yes. With a budget, the retries cannot multiply the load: when the database recovers, the overload can end.",
            es: "Eso. Con un presupuesto, los reintentos no pueden multiplicar la carga: cuando la base de datos se recupera, la sobrecarga puede terminar.",
          },
        },
        {
          id: "more-mailers",
          text: { en: "More mailers.", es: "Más servicios de correos." },
          why: {
            en: "The mailer has nothing to do after the sale. The trouble is in the database.",
            es: "El servicio de correos no tiene trabajo después de la oferta. El problema está en la base de datos.",
          },
        },
      ],
      scene: { design: 1, from: 13, to: 45 },
    },
    {
      kind: "watch", id: "both",
      title: { en: "Both causes fixed", es: "Las dos causas arregladas" },
      body: {
        en: "With the queue and the budget, {sale2} % of the sale is served, and the shop is back at second {backAt}, right after the sale ends: {after2} % is served. The database still has its slow seconds; they no longer last.",
        es: "Con la cola y el presupuesto, se atiende el {sale2} % de la oferta, y la tienda vuelve en el segundo {backAt}, apenas termina la oferta: se atiende el {after2} %. La base de datos sigue teniendo sus segundos lentos; ya no duran.",
      },
      scene: { design: 2, from: 13, to: 45, play: true, focus: ["db"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A client retries each order 3 times, and the API retries each call to the database 3 times. How many calls can the database get for one order?",
        es: "Un cliente reintenta cada pedido 3 veces, y la API reintenta 3 veces cada llamada a la base de datos. ¿Cuántas llamadas puede recibir la base de datos por un solo pedido?",
      },
      choices: [
        { id: "six", text: { en: "6", es: "6" }, why: { en: "Retries multiply, they do not add up: each of the client's 4 attempts brings 4 calls of the API, 4 × 4 = 16.", es: "Los reintentos se multiplican, no se suman: cada uno de los 4 intentos del cliente trae 4 llamadas de la API, 4 × 4 = 16." } },
        { id: "sixteen", correct: true, text: { en: "16", es: "16" }, why: { en: "Yes: (1 + 3) × (1 + 3) = 16. That is how one slow database becomes a database that never recovers.", es: "Eso: (1 + 3) × (1 + 3) = 16. Así una base de datos lenta se vuelve una que no se recupera." } },
        { id: "nine", text: { en: "9", es: "9" }, why: { en: "3 × 3 counts only the retries. Each layer also makes the first attempt: (1 + 3) × (1 + 3) = 16.", es: "3 × 3 cuenta solo los reintentos. Cada capa hace también el primer intento: (1 + 3) × (1 + 3) = 16." } },
      ],
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A real incident rarely has one cause: fixing the first one you find may not be enough.", es: "Un incidente real casi nunca tiene una sola causa: arreglar la primera que encuentras puede no alcanzar." },
        { en: "Take work that can wait out of the request's path: a queue.", es: "Saca del camino del pedido el trabajo que puede esperar: una cola." },
        { en: "Put a cap on retries, so that an overload can end: retries multiply from layer to layer.", es: "Ponle tope a los reintentos para que una sobrecarga pueda terminar: se multiplican de capa en capa." },
      ],
      practice: "sale-day",
      scene: { design: 2, from: 0, to: 60 },
    },
  ],
};

/** The numbers lesson 10's text quotes, computed from its three runs (as it was, a queue, a queue and a budget). */
export function incidentFigures(lesson: Lesson, runs: RunResult[]) {
  const [none, queue, both] = runs as [RunResult, RunResult, RunResult];
  const d0 = lesson.designs[0]!, d2 = lesson.designs[2]!;
  const db = d0.nodes.db!, mailer = d0.nodes.mailer!;
  const phases = d0.nodes.client!.phases as { fromUs: number; rps: number }[];
  const fault = lesson.run.faults![0]!;
  const from = phases[1]!.fromUs / 1_000_000, until = phases[2]!.fromUs / 1_000_000, end = lesson.run.endS;
  const mailerCapacity = Math.round((mailer.concurrency * 1_000_000) / mailer.service.meanUs);
  const hundreds = (x: number) => Math.round(x / 100) * 100;
  // The first second after the sale in which nearly everything that arrives is served again.
  const back = (run: RunResult) => run.windows.findIndex((w, i) => i * run.windowUs >= until * 1_000_000 && w.ok >= 0.9 * w.arrivals) * run.windowUs / 1_000_000 - until;
  const retries = d0.nodes.client!.policy!.maxRetries as number;
  return {
    calmRps: phases[0]!.rps,
    saleRps: phases[1]!.rps,
    saleFrom: from,
    saleUntil: until,
    saleS: until - from,
    dbCapacity: Math.round((db.concurrency * 1_000_000) / db.service.meanUs),
    mailerCapacity,
    mailerShort: phases[1]!.rps - mailerCapacity,
    retries,
    apiMs: d0.nodes.api!.service.meanUs / 1000,
    slowFrom: fault.atUs / 1_000_000,
    slowS: (fault.untilUs - fault.atUs) / 1_000_000,
    slowFactor: fault.factor as number,
    sale0: Math.round(servedShare(none, from, until) * 100),
    after0: Math.round(servedShare(none, until + 10, end) * 100),
    dbAfter0: hundreds(avg(none, "db", until + 10, end, (s) => s.received) * (1_000_000 / none.sampleUs)),
    sale1: Math.round(servedShare(queue, from, until) * 100),
    after1: Math.round(servedShare(queue, until + 10, end) * 100),
    budgetPct: Math.round((d2.nodes.client!.policy!.budgetRatio as number) * 100),
    sale2: Math.round(servedShare(both, from, until) * 100),
    after2: Math.round(servedShare(both, until + 10, end) * 100),
    backAt: until + Math.round(back(both)),
  };
}
