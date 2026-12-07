/*
 * Lesson 15, "What are two zones for?": its designs, its script and the numbers its text quotes.
 * Two web servers in two zones behind the provider's load balancer. Zone A goes dark: with the only database in
 * it, zone B has nothing to serve with. With a database in each zone, zone B alone does not have room for all the
 * traffic. With both, it carries on.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, avg, servedShare, type Lesson } from "./model.ts";

const web = (id: string, name: string, group: string, concurrency: number) => ({ id, name, kind: "service", group, instances: 1, concurrency, queueLimit: 50, service: { dist: "lognormal", meanUs: 5_000, cv: 0.5 } });
const database = (id: string, name: string, group: string) => ({ id, name, kind: "database", group, instances: 1, concurrency: 20, queueLimit: 50, service: { dist: "lognormal", meanUs: 15_000, cv: 0.5 } });
const zonesDesign = (n: number, dbInEachZone: boolean, concurrency: number): ModelDoc => ({
  schemaVersion: 1, id: `lesson-15-${n}`, name: "Lesson 15",
  nodes: {
    client: { id: "client", name: "Users", kind: "source", phases: [{ fromUs: 0, rps: 300 }], policy: { timeoutUs: 2 * S } },
    lb: { id: "lb", name: "Load balancer", kind: "loadBalancer", algorithm: "leastConnections" },
    a: web("a", "Server A", "zone-a", concurrency),
    b: web("b", "Server B", "zone-b", concurrency),
    db: database("db", "Database", "zone-a"),
    ...(dbInEachZone ? { dbb: database("dbb", "Database B", "zone-b") } : {}),
  },
  edges: {
    e1: { id: "e1", from: "client", to: "lb", mode: "sync" },
    e2: { id: "e2", from: "lb", to: "a", mode: "sync", policy: { timeoutUs: 1 * S } },
    e3: { id: "e3", from: "lb", to: "b", mode: "sync", policy: { timeoutUs: 1 * S } },
    e4: { id: "e4", from: "a", to: "db", mode: "sync", policy: { timeoutUs: 500_000 } },
    e5: { id: "e5", from: "b", to: dbInEachZone ? "dbb" : "db", mode: "sync", policy: { timeoutUs: 500_000 } },
  },
  groups: { "zone-a": { id: "zone-a", name: "A", kind: "zone" }, "zone-b": { id: "zone-b", name: "B", kind: "zone" } },
});

export const lesson: Lesson = {
  id: "what-two-zones-are-for",
  order: 15,
  title: { en: "What are two zones for?", es: "¿Para qué sirven dos zonas?" },
  summary: {
    en: "Watch a zone go dark and take down a design spread over two, and what each zone needs to carry on alone.",
    es: "Mira una zona apagarse y tumbar un diseño repartido en dos, y qué necesita cada zona para seguir sola.",
  },
  designs: [zonesDesign(0, false, 4), zonesDesign(1, true, 4), zonesDesign(2, true, 8)],
  designLabels: [
    { en: "The database in zone A", es: "La base de datos en la zona A" },
    { en: "A database in each zone", es: "Una base de datos en cada zona" },
    { en: "Room for everything in each zone", es: "Espacio para todo en cada zona" },
  ],
  names: {
    client: { en: "Users", es: "Usuarios" }, lb: { en: "Load balancer", es: "Balanceador" },
    a: { en: "Server A", es: "Servidor A" }, b: { en: "Server B", es: "Servidor B" },
    db: { en: "Database", es: "Base de datos" }, dbb: { en: "Database B", es: "Base de datos B" },
  },
  layout: { client: { x: 0, y: 0 }, lb: { x: 270, y: 0 }, a: { x: 540, y: -120 }, b: { x: 540, y: 120 }, db: { x: 810, y: -120 }, dbb: { x: 810, y: 120 } },
  run: { seed: 7, endS: 40, faults: [{ group: "zone-a", kind: "down", atUs: 10 * S, untilUs: 40 * S }] },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What are two zones for?", es: "¿Para qué sirven dos zonas?" },
      body: {
        en: "A design spread over two zones is meant to survive losing one. In this lesson you watch a zone go dark, what it takes down with it, and what the other zone needs to carry on alone. It takes about five minutes.",
        es: "Un diseño repartido en dos zonas está para aguantar que se pierda una. En esta lección ves una zona apagarse, qué se lleva con ella, y qué necesita la otra zona para seguir sola. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "slide", id: "primer-zone", primer: true,
      title: { en: "The piece: the zone", es: "La pieza: la zona" },
      body: {
        en: "A zone is one of a cloud provider's data centres, with its own power and its own network. The zones of a region stand apart, so that a power cut or a flood does not take two. Here server A and the database live in zone A, and server B in zone B. The load balancer is the provider's and lives in neither.",
        es: "Una zona es un centro de datos de un proveedor de nube, con su propia energía y su propia red. Las zonas de una región están separadas, para que un apagón o una inundación no se lleve dos. Aquí el servidor A y la base de datos viven en la zona A, y el servidor B en la zona B. El balanceador es del proveedor y no vive en ninguna.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true, focus: ["a", "b", "db"] },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "Two zones, a normal day", es: "Dos zonas, un día normal" },
      body: {
        en: "{rps} requests per second arrive: about {half} to each server. Each serves {concurrency} at once, and a request holds it about {holdMs} ms, counting the wait for the database: about {serverCapacity} per second each.",
        es: "Llegan {rps} solicitudes por segundo: unas {half} a cada servidor. Cada uno atiende {concurrency} a la vez, y una solicitud lo ocupa unos {holdMs} ms, contando la espera a la base de datos: unas {serverCapacity} por segundo cada uno.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-loss",
      title: { en: "Zone A goes dark", es: "Se apaga la zona A" },
      question: {
        en: "At second {lossAt} zone A goes dark: server A and the database with it. The balancer stops sending to server A. Server B is still running. How much is served?",
        es: "En el segundo {lossAt} se apaga la zona A: el servidor A y la base de datos con ella. El balanceador deja de mandarle al servidor A. El servidor B sigue prendido. ¿Cuánto se atiende?",
      },
      choices: [
        {
          id: "all",
          text: { en: "Almost everything: the balancer sends it all to B.", es: "Casi todo: el balanceador le manda todo a B." },
          why: {
            en: "It does send it all to B, but B cannot answer without the database, and the database was in zone A.",
            es: "Sí le manda todo a B, pero B no puede responder sin la base de datos, y la base de datos estaba en la zona A.",
          },
        },
        {
          id: "half",
          text: { en: "About half: what B used to get.", es: "Más o menos la mitad: lo que B recibía." },
          why: {
            en: "B gets more than before, not less, and every request needs the database, which went dark with zone A.",
            es: "B recibe más que antes, no menos, y cada solicitud necesita la base de datos, que se apagó con la zona A.",
          },
        },
        {
          id: "none", correct: true,
          text: { en: "Almost nothing.", es: "Casi nada." },
          why: {
            en: "Yes. Server B is running, but each request needs the database, and the database went dark with zone A.",
            es: "Eso. El servidor B está prendido, pero cada solicitud necesita la base de datos, y la base de datos se apagó con la zona A.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "dark",
      title: { en: "Nobody serves", es: "Nadie atiende" },
      body: {
        en: "Server B gets everything, and each request fails at once: it calls the database, and the database is dark. {served0} % is served. The database was a single point of failure: one piece that, when it goes, takes everything with it.",
        es: "El servidor B recibe todo, y cada solicitud falla al instante: llama a la base de datos, y la base de datos está apagada. Se atiende el {served0} %. La base de datos era un punto único de falla: una pieza que, si se cae, tumba todo.",
      },
      scene: { design: 0, from: 8, to: 25, play: true, focus: ["b", "db"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "What helps?", es: "¿Qué ayuda?" },
      question: {
        en: "Zone A will go dark again. What change lets zone B carry on?",
        es: "La zona A se va a volver a apagar. ¿Qué cambio deja seguir a la zona B?",
      },
      choices: [
        {
          id: "servers",
          text: { en: "More servers in zone B.", es: "Más servidores en la zona B." },
          why: {
            en: "Each of them would need the database in zone A too.",
            es: "Cada uno necesitaría también la base de datos de la zona A.",
          },
        },
        {
          id: "database", correct: true,
          text: { en: "A database in zone B too, for server B.", es: "Una base de datos también en la zona B, para el servidor B." },
          why: {
            en: "Yes. Then zone B has inside it everything it needs. In real life the two copy their data to each other; this lesson does not simulate that.",
            es: "Eso. Así la zona B tiene adentro todo lo que necesita. En la realidad las dos se copian los datos entre sí; esta lección no lo simula.",
          },
        },
        {
          id: "wait",
          text: { en: "Let server B wait longer for the database.", es: "Que el servidor B espere más a la base de datos." },
          why: {
            en: "Waiting does not switch it on: the database stays dark until second {endS}.",
            es: "Esperar no la prende: la base de datos sigue apagada hasta el segundo {endS}.",
          },
        },
      ],
      scene: { design: 0, from: 8, to: 25 },
    },
    {
      kind: "predict", id: "predict-room",
      title: { en: "A database in each zone", es: "Una base de datos en cada zona" },
      question: {
        en: "Now server B has its own database. Zone A goes dark at second {lossAt} again, and server B gets all {rps} requests per second. How much is served?",
        es: "Ahora el servidor B tiene su propia base de datos. La zona A se apaga otra vez en el segundo {lossAt}, y el servidor B recibe las {rps} solicitudes por segundo. ¿Cuánto se atiende?",
      },
      choices: [
        {
          id: "all",
          text: { en: "Everything: zone B has all it needs.", es: "Todo: la zona B tiene todo lo que necesita." },
          why: {
            en: "It has every piece, but server B can do about {serverCapacity} per second, and now {rps} arrive.",
            es: "Tiene todas las piezas, pero el servidor B puede con unas {serverCapacity} por segundo, y ahora le llegan {rps}.",
          },
        },
        {
          id: "most", correct: true,
          text: { en: "About two thirds: B alone falls short.", es: "Unos dos tercios: B solo no alcanza." },
          why: {
            en: "Yes. Server B can do about {serverCapacity} per second, {rps} arrive, and the rest piles up and is turned away.",
            es: "Eso. El servidor B puede con unas {serverCapacity} por segundo, le llegan {rps}, y el resto se acumula y se rechaza.",
          },
        },
        {
          id: "none",
          text: { en: "Almost nothing, as before.", es: "Casi nada, como antes." },
          why: {
            en: "Its database is running now: server B serves what it has room for.",
            es: "Su base de datos ahora está prendida: el servidor B atiende lo que le cabe.",
          },
        },
      ],
      scene: { design: 1, from: 0, to: 10, bare: true },
    },
    {
      kind: "watch", id: "short",
      title: { en: "One zone, not enough room", es: "Una zona, sin espacio" },
      body: {
        en: "Server B fills up: it serves about {bServed1} per second of the {rps} that arrive. {served1} % is served. On a normal day each server needs room for half; with a zone dark, the one left needs room for all.",
        es: "El servidor B se llena: atiende unas {bServed1} por segundo de las {rps} que llegan. Se atiende el {served1} %. Un día normal cada servidor necesita espacio para la mitad; con una zona apagada, el que queda necesita espacio para todo.",
      },
      scene: { design: 1, from: 8, to: 25, play: true, focus: ["b", "dbb"] },
    },
    {
      kind: "slide", id: "primer-spare", primer: true,
      title: { en: "The piece: a zone to spare", es: "La pieza: una zona de sobra" },
      body: {
        en: "If any zone can go dark, the zones left must have room for all the traffic. With two zones, each needs room for everything: twice what a normal day uses. That is the price of staying up, and it has a name: N+1, one zone to spare.",
        es: "Si cualquier zona se puede apagar, las que quedan tienen que tener espacio para todo el tráfico. Con dos zonas, cada una necesita espacio para todo: el doble de lo que usa un día normal. Es el precio de seguir en pie, y tiene nombre: N+1, una zona de sobra.",
      },
      scene: { design: 2, from: 0, to: 0, bare: true, focus: ["a", "b"] },
    },
    {
      kind: "watch", id: "fixed",
      title: { en: "Room for everything", es: "Espacio para todo" },
      body: {
        en: "Each server now serves {concurrency2} at once: about {serverCapacity2} per second. With zone A dark, server B carries the {rps} alone, and {served2} % is served.",
        es: "Cada servidor atiende ahora {concurrency2} a la vez: unas {serverCapacity2} por segundo. Con la zona A apagada, el servidor B lleva las {rps} solo, y se atiende el {served2} %.",
      },
      scene: { design: 2, from: 8, to: 25, play: true, focus: ["b", "dbb"] },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A design spreads over three zones, a third of the traffic in each, and must survive losing any one of them. How much of the traffic must each zone have room for?",
        es: "Un diseño está repartido en tres zonas, un tercio del tráfico en cada una, y tiene que aguantar perder cualquiera. ¿Para cuánto del tráfico tiene que tener espacio cada zona?",
      },
      choices: [
        { id: "third", text: { en: "A third: its own share", es: "Un tercio: lo suyo" }, why: { en: "With one zone dark, the other two get the whole traffic between them: half each.", es: "Con una zona apagada, las otras dos se reparten todo el tráfico: la mitad cada una." } },
        { id: "half", correct: true, text: { en: "Half", es: "La mitad" }, why: { en: "Yes: with one zone dark, two are left to share all the traffic.", es: "Eso: con una zona apagada, quedan dos para repartirse todo el tráfico." } },
        { id: "all", text: { en: "All of it", es: "Todo" }, why: { en: "That is what each of two zones needs. With three, losing one leaves two to share it.", es: "Eso necesita cada una de dos zonas. Con tres, al perder una quedan dos para repartirlo." } },
      ],
      scene: { design: 2, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "A zone is a data centre that can go dark all at once: what lives in it goes dark with it.", es: "Una zona es un centro de datos que se puede apagar entero: lo que vive en ella se apaga con ella." },
        { en: "Spreading the servers over two zones does not help if they all need something that lives in one: that is a single point of failure.", es: "Repartir los servidores en dos zonas no sirve si todos necesitan algo que vive en una sola: eso es un punto único de falla." },
        { en: "Each zone must be able to carry on alone: with what it needs inside it, and with room for all the traffic.", es: "Cada zona tiene que poder seguir sola: con lo que necesita adentro y con espacio para todo el tráfico." },
      ],
      practice: "zone-loss",
      scene: { design: 2, from: 0, to: 40 },
    },
  ],
};

/** The numbers lesson 15's text quotes, computed from its three runs (one database, one in each zone, and room for everything). */
export function zoneFigures(lesson: Lesson, runs: RunResult[]) {
  const [one, each, room] = runs as [RunResult, RunResult, RunResult];
  const server = lesson.designs[0]!.nodes.b!, db = lesson.designs[0]!.nodes.db!;
  const fault = lesson.run.faults![0]!;
  const rps = (lesson.designs[0]!.nodes.client!.phases as { rps: number }[])[0]!.rps;
  const from = fault.atUs / 1_000_000, end = lesson.run.endS;
  // A request holds a server for its own work and for the call to the database it waits on.
  const holdUs = server.service.meanUs + db.service.meanUs;
  const capacity = (concurrency: number) => Math.round((concurrency * 1_000_000) / holdUs);
  const perS = (run: RunResult) => 1_000_000 / run.sampleUs;
  const tens = (x: number) => Math.round(x / 10) * 10;
  const concurrency2 = lesson.designs[2]!.nodes.b!.concurrency as number;
  return {
    rps,
    half: rps / 2,
    concurrency: server.concurrency as number,
    holdMs: holdUs / 1000,
    serverCapacity: capacity(server.concurrency as number),
    lossAt: from,
    endS: end,
    // The first two seconds after the zone goes dark settle the queues: the shares are from then on.
    served0: Math.round(servedShare(one, from + 2, end) * 100),
    served1: Math.round(servedShare(each, from + 2, end) * 100),
    bServed1: tens(avg(each, "b", from + 2, end, (s) => s.received - s.rejected) * perS(each)),
    concurrency2,
    serverCapacity2: capacity(concurrency2),
    served2: Math.round(servedShare(room, from + 2, end) * 100),
  };
}
