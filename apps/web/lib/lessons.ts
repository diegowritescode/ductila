/*
 * Lessons (E-12): short steps over one scene that the real engine runs. A step explains, asks for a
 * prediction before the scene shows the answer, or plays a stretch of the run. Every number in the
 * text is a placeholder filled from the runs (`lessonFigures`), so the text cannot drift from the
 * engine; test/lessons.test.ts pins the figures.
 *
 * Lesson 1 has two versions with the same script and the same predictions (E-12): "2d" shows the
 * diagram throughout; "city" shows the scene as a maquette, then flattens it into the diagram, and
 * the last steps (the question that transfers and the summary) are on the diagram in both. The other
 * lessons are in 2D only until the test decides which form they take (E-12, section 9).
 */
import type { Fault, NodeSample, RunResult } from "@strukt/engine";
import type { Locale } from "./i18n";
import type { ModelDoc } from "./doc";

export type Text = Record<Locale, string>;

export const VERSIONS = ["2d", "city"] as const;
export type Version = (typeof VERSIONS)[number];
export const isVersion = (x: unknown): x is Version => (VERSIONS as readonly unknown[]).includes(x);

/** How the city counts: each walking figure, and each figure in a queue, stands for this many requests. */
export const CITY = { perFigure: 40, queuePerFigure: 2 };

/** What the scene shows during a step: one of the lesson's designs, and a stretch of its run in seconds. */
export interface Scene {
  design: number;
  /** Plays from `from` to `to`. Without `play`, the scene stands still at `to`. */
  from: number;
  to: number;
  play?: boolean;
  /** No numbers on the boxes: the diagram alone. */
  bare?: boolean;
  /** The components the step is about; the rest are dimmed. */
  focus?: string[];
  /** City version: the maquette flattens into the diagram during this step. */
  morph?: true;
  /** City version: this step is on the diagram. Every step after a `morph` must say so. */
  diagram?: true;
}

export interface Choice { id: string; text: Text; correct?: true; why: Text }

interface Common {
  id: string;
  /** A step of one version only. */
  only?: Version;
  /** What the city version says instead, where the maquette needs its own words. */
  city?: { title?: Text; body?: Text };
}

export type Step = Common & (
  | { kind: "slide"; title: Text; body: Text; scene: Scene; /** An introduction to a piece, which a learner who knows it can skip. */ primer?: true }
  | { kind: "watch"; title: Text; body: Text; scene: Scene }
  | { kind: "predict"; title: Text; question: Text; choices: Choice[]; scene: Scene }
  | { kind: "end"; title: Text; points: Text[]; practice: string; scene: Scene });

export interface Lesson {
  id: string;
  order: number;
  title: Text;
  summary: Text;
  designs: ModelDoc[];
  /** What each design is, shown over the scene. */
  designLabels: Text[];
  /** The components' names in each language. */
  names: Record<string, Text>;
  layout: Record<string, { x: number; y: number }>;
  /** The run of every design: the same seed, length and injected faults, so the designs differ only in themselves. */
  run: { seed: number; endS: number; faults?: Fault[] };
  steps: Step[];
  /** It has its city version too (E-12). Without it, `?v=city` shows the 2D one. */
  city?: true;
}

const S = 1_000_000;
const PHASES = [{ fromUs: 0, rps: 200 }, { fromUs: 8 * S, rps: 1000 }, { fromUs: 24 * S, rps: 200 }];
const apiDesign = (instances: number): ModelDoc => ({
  schemaVersion: 1, id: `lesson-1-${instances}`, name: "Lesson 1",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: PHASES, policy: { timeoutUs: 1 * S } },
    api: { id: "api", name: "API", kind: "service", instances, concurrency: 4, queueLimit: 60, service: { dist: "exp", meanUs: 9000, cv: 1 } },
  },
  edges: { e1: { id: "e1", from: "client", to: "api", mode: "sync" } },
});

const CALM: Scene = { design: 0, from: 0, to: 8, play: true };

// Lesson 2: a shop's API reads from a database that serves fewer reads than arrive. Most reads ask
// for the same popular items, so a cache in front of the database answers them; it starts empty.
const READS = [{ fromUs: 0, rps: 500 }];
const shopDesign = (cache: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-2-${cache ? "cache" : "direct"}`, name: "Lesson 2",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: READS, policy: { timeoutUs: 1 * S } },
    api: { id: "api", name: "API", kind: "service", instances: 1, concurrency: 400, queueLimit: 200, service: { dist: "const", meanUs: 2000 } },
    ...(cache ? { cache: { id: "cache", name: "Cache", kind: "cache", instances: 1, concurrency: 200, queueLimit: 200, service: { dist: "const", meanUs: 1000 }, steadyHitRatio: 0.8, warmupUs: 10 * S } } : {}),
    db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 10, queueLimit: 50, service: { dist: "exp", meanUs: 30000, cv: 1 } },
  },
  edges: cache
    ? { e1: { id: "e1", from: "client", to: "api", mode: "sync" }, e2: { id: "e2", from: "api", to: "cache", mode: "sync", policy: { timeoutUs: 800_000 } }, e3: { id: "e3", from: "cache", to: "db", mode: "sync", policy: { timeoutUs: 700_000 } } }
    : { e1: { id: "e1", from: "client", to: "api", mode: "sync" }, e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 800_000 } } },
});

// Lesson 3: an API retries its calls to the database at once, up to three times. A spike overloads the
// database, the retries multiply its load, and it stays down after the spike; a retry budget lets it recover.
const RETRY_PHASES = [{ fromUs: 0, rps: 280 }, { fromUs: 10 * S, rps: 600 }, { fromUs: 20 * S, rps: 280 }];
const retryDesign = (budget: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-3-${budget ? "budget" : "retries"}`, name: "Lesson 3",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: RETRY_PHASES, policy: { timeoutUs: 1 * S } },
    api: { id: "api", name: "API", kind: "service", instances: 4, concurrency: 100, queueLimit: 2000, service: { dist: "lognormal", meanUs: 2000, cv: 0.5 } },
    db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 20, queueLimit: 800, service: { dist: "lognormal", meanUs: 50000, cv: 0.7 } },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "api", mode: "sync" },
    e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 500_000, maxRetries: 3, ...(budget ? { budgetRatio: 0.1 } : {}) } },
  },
});

// Lesson 4: a shop confirms each purchase only after the confirmation email is sent. A sale outruns the
// mailer and the purchases fail with it; a queue takes the emails and the shop answers at once.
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

// Lesson 5: a client floods the system. The database keeps a long queue, so everything waits longer than its
// caller and nothing is served; a rate limit at the gateway turns the excess away at once.
const FLOOD = [{ fromUs: 0, rps: 200 }, { fromUs: 10 * S, rps: 1500 }, { fromUs: 30 * S, rps: 200 }];
const floodDesign = (limit: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-5-${limit ? "limit" : "open"}`, name: "Lesson 5",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: FLOOD, policy: { timeoutUs: 1 * S } },
    gw: { id: "gw", name: "Gateway", kind: "gateway", instances: 1, concurrency: 5000, queueLimit: 5000, service: { dist: "const", meanUs: 1000 }, ...(limit ? { rateLimitRps: 350 } : {}) },
    api: { id: "api", name: "API", kind: "service", instances: 1, concurrency: 2000, queueLimit: 2000, service: { dist: "const", meanUs: 2000 } },
    db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 20, queueLimit: 3000, service: { dist: "lognormal", meanUs: 50000, cv: 0.5 } },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "gw", mode: "sync" },
    e2: { id: "e2", from: "gw", to: "api", mode: "sync", policy: { timeoutUs: 900_000 } },
    e3: { id: "e3", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 800_000 } },
  },
});

// Lesson 6: one request in five calls a payments provider that becomes a hundred times slower. Those calls hold
// the API's slots until their timeout, and nobody else gets one; a short timeout and a circuit breaker free them.
const payDesign = (breaker: boolean): ModelDoc => ({
  schemaVersion: 1, id: `lesson-6-${breaker ? "breaker" : "waits"}`, name: "Lesson 6",
  nodes: {
    client: { id: "client", name: "Client", kind: "source", phases: [{ fromUs: 0, rps: 200 }], policy: { timeoutUs: 1 * S } },
    api: { id: "api", name: "API", kind: "service", instances: 1, concurrency: 60, queueLimit: 200, service: { dist: "const", meanUs: 2000 } },
    db: { id: "db", name: "Database", kind: "database", instances: 1, concurrency: 50, queueLimit: 500, service: { dist: "lognormal", meanUs: 10_000, cv: 0.5 } },
    pay: { id: "pay", name: "Payments", kind: "external", service: { dist: "lognormal", meanUs: 50_000, cv: 0.5 }, errorRate: 0 },
  },
  edges: {
    e1: { id: "e1", from: "client", to: "api", mode: "sync" },
    e2: { id: "e2", from: "api", to: "db", mode: "sync", policy: { timeoutUs: 500_000 } },
    e3: { id: "e3", from: "api", to: "pay", mode: "sync", probability: 0.2, policy: breaker ? { timeoutUs: 300_000, breaker: { failureThreshold: 5, openUs: 2 * S } } : { timeoutUs: 2 * S } },
  },
});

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

export const LESSONS: Lesson[] = [
  {
    id: "why-apis-fall",
    order: 1,
    title: { en: "Why does an API go down?", es: "¿Por qué se cae una API?" },
    summary: {
      en: "Watch an API hold, fall behind in a traffic spike and hold again after one change.",
      es: "Mira una API aguantar, quedarse corta en un pico de tráfico y volver a aguantar con un cambio.",
    },
    designs: [apiDesign(1), apiDesign(3)],
    designLabels: [{ en: "One instance", es: "Una instancia" }, { en: "Three instances", es: "Tres instancias" }],
    names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" } },
    layout: { client: { x: 0, y: 0 }, api: { x: 270, y: 0 } },
    run: { seed: 7, endS: 32 },
    city: true,
    steps: [
      {
        kind: "slide", id: "intro",
        city: { body: {
          en: "An API receives requests and answers them. Here you see it as a model: a house that people walk to from a square. You watch it hold, fall behind when traffic spikes, and hold again after one change. At the end, the model turns into the diagram the levels use. It takes about five minutes.",
          es: "Una API recibe pedidos y los responde. Aquí la ves como una maqueta: una casa a la que llega gente desde una plaza. La ves aguantar, quedarse corta cuando llega un pico de tráfico y volver a aguantar con un cambio. Al final, la maqueta se convierte en el diagrama de los niveles. Toma unos cinco minutos.",
        } },
        title: { en: "Why does an API go down?", es: "¿Por qué se cae una API?" },
        body: {
          en: "An API receives requests and answers them. In this lesson you watch one hold, fall behind when traffic spikes, and hold again after one change. It takes about five minutes.",
          es: "Una API recibe pedidos y los responde. En esta lección la ves aguantar, quedarse corta cuando llega un pico de tráfico y volver a aguantar con un cambio. Toma unos cinco minutos.",
        },
        scene: { design: 0, from: 0, to: 0, bare: true },
      },
      {
        kind: "slide", id: "primer-client", primer: true,
        city: {
          title: { en: "The piece: the client, a square", es: "La pieza: el cliente, una plaza" },
          body: {
            en: "The client stands for the people and apps that send requests. In the model it is the square: each figure that crosses the bridge stands for {perFigure} requests per second. Right now they send {calmRps} per second, and the label gives the number.",
            es: "El cliente representa a las personas y apps que mandan pedidos. En la maqueta es la plaza: cada figura que cruza el puente son {perFigure} pedidos por segundo. Ahora mandan {calmRps} por segundo, y la etiqueta da el número.",
          },
        },
        title: { en: "The piece: the client", es: "La pieza: el cliente" },
        body: {
          en: "The client stands for the people and apps that send requests. Right now they send {calmRps} per second. The number on the box says how many arrive each second.",
          es: "El cliente representa a las personas y apps que mandan pedidos. Ahora mandan {calmRps} por segundo. El número en la caja dice cuántos llegan cada segundo.",
        },
        scene: { design: 0, from: 0, to: 5, focus: ["client"] },
      },
      {
        kind: "slide", id: "primer-api", primer: true,
        city: {
          title: { en: "The piece: the API, a house", es: "La pieza: la API, una casa" },
          body: {
            en: "The API is the house. Each floor is an instance, and this one has one floor. Each window is a request it serves at once: {concurrency} windows, and a lit window is busy. Each request takes about {serviceMs} ms, so its ceiling is about {capacity1} requests per second. Whoever arrives while every window is busy waits in the queue at the door: there is room for {queueLimit}, and each figure in it stands for {queuePerFigure}. When the queue is full, a newcomer walks back, in red: that is an error.",
            es: "La API es la casa. Cada piso es una instancia, y esta tiene un piso. Cada ventana es un pedido que atiende a la vez: {concurrency} ventanas, y una ventana encendida está ocupada. Cada pedido le toma unos {serviceMs} ms, así que su techo es de unos {capacity1} pedidos por segundo. Quien llega con todas las ventanas ocupadas espera en la cola de la puerta: caben {queueLimit}, y cada figura de la cola son {queuePerFigure}. Si la cola está llena, el que llega se devuelve, en rojo: es un error.",
          },
        },
        title: { en: "The piece: the API", es: "La pieza: la API" },
        body: {
          en: "The API works on up to {concurrency} requests at once, and each takes it about {serviceMs} ms. That gives it a ceiling of about {capacity1} requests per second. Requests that arrive while it is busy wait in a queue with room for {queueLimit}. When the queue is full, a new request is rejected: for whoever sent it, that is an error.",
          es: "La API atiende hasta {concurrency} pedidos a la vez, y cada uno le toma unos {serviceMs} ms. Eso le da un techo de unos {capacity1} pedidos por segundo. Los que llegan cuando está ocupada esperan en una cola con {queueLimit} puestos. Si la cola está llena, el pedido nuevo se rechaza: para quien lo mandó, es un error.",
        },
        scene: { design: 0, from: 0, to: 5, focus: ["api"] },
      },
      {
        kind: "watch", id: "calm",
        city: { body: {
          en: "At {calmRps} requests per second the API uses about {calmUtil1} % of what it can: some windows are dark most of the time. There is no queue and nobody walks back.",
          es: "Con {calmRps} pedidos por segundo, la API usa cerca del {calmUtil1} % de lo que puede: casi siempre hay ventanas apagadas. No hay cola y nadie se devuelve.",
        } },
        title: { en: "A normal day", es: "Un día normal" },
        body: {
          en: "At {calmRps} requests per second the API uses about {calmUtil1} % of what it can do. The queue is empty and nobody gets an error.",
          es: "Con {calmRps} pedidos por segundo, la API usa cerca del {calmUtil1} % de lo que puede. La cola está vacía y nadie recibe errores.",
        },
        scene: CALM,
      },
      {
        kind: "predict", id: "predict-spike",
        title: { en: "The spike arrives", es: "Llega el pico" },
        question: {
          en: "At second 8, {spikeRps} requests per second start arriving: more than twice the API's ceiling of about {capacity1}. What happens?",
          es: "En el segundo 8 empiezan a llegar {spikeRps} pedidos por segundo: más del doble del techo de la API, que es de unos {capacity1}. ¿Qué pasa?",
        },
        choices: [
          {
            id: "slower",
            text: { en: "It answers everything, only a bit slower.", es: "Responde todo, solo que un poco más lento." },
            why: {
              en: "It cannot: its ceiling is about {capacity1} per second. What goes over the ceiling is not served more slowly; it piles up.",
              es: "No puede: su techo es de unos {capacity1} por segundo. Lo que pasa del techo no se atiende más lento: se acumula.",
            },
          },
          {
            id: "rejects", correct: true,
            text: { en: "The queue fills up and it starts rejecting requests.", es: "La cola se llena y empieza a rechazar pedidos." },
            why: {
              en: "Yes. What arrives above the ceiling piles up in the queue. With room for {queueLimit} it fills in a fraction of a second, and from then on every extra request is an error.",
              es: "Eso. Lo que llega por encima del techo se acumula en la cola. Con {queueLimit} puestos se llena en una fracción de segundo, y desde ahí cada pedido de más es un error.",
            },
          },
          {
            id: "off",
            text: { en: "It shuts down and stops answering.", es: "Se apaga y deja de responder." },
            why: {
              en: "It does not shut down: it keeps working at its maximum, about {capacity1} per second. The trouble is the requests that do not fit.",
              es: "No se apaga: sigue atendiendo a su máximo, unos {capacity1} por segundo. El problema son los pedidos que no caben.",
            },
          },
        ],
        scene: { design: 0, from: 0, to: 8 },
      },
      {
        kind: "watch", id: "spike",
        city: { body: {
          en: "Every window is lit, in red. The queue is full ({queueLimit}) and about {rejected1} requests per second walk back. During the spike only {spikeServed1} % is served. The cracks mark overload that lasts. Those that get in wait in the queue: over the whole run, the slowest 1 % took {p99a} ms.",
          es: "Todas las ventanas están encendidas, en rojo. La cola está llena ({queueLimit}) y unos {rejected1} pedidos por segundo se devuelven. Durante el pico solo se atiende el {spikeServed1} %. Las grietas marcan la sobrecarga que dura. Los que sí entran esperan en la cola: en toda la corrida, el 1 % más lento tardó {p99a} ms.",
        } },
        title: { en: "The spike", es: "El pico" },
        body: {
          en: "The API works at 100 %, the queue is full ({queueLimit}) and it rejects about {rejected1} requests per second. During the spike only {spikeServed1} % is served. Those that get in wait in the queue: over the whole run, the slowest 1 % took {p99a} ms.",
          es: "La API trabaja al 100 %, la cola está llena ({queueLimit}) y rechaza unos {rejected1} pedidos por segundo. Durante el pico solo se atiende el {spikeServed1} %. Los que sí entran esperan en la cola: en toda la corrida, el 1 % más lento tardó {p99a} ms.",
        },
        scene: { design: 0, from: 8, to: 24, play: true, focus: ["api"] },
      },
      {
        kind: "watch", id: "after-spike",
        city: { body: {
          en: "When traffic goes back to {calmRps}, the queue empties, nobody else walks back and the cracks close. Here the model stops being like a real building: an overloaded API recovers by itself when the load drops. It did not break; it fell short while the spike lasted.",
          es: "Cuando el tráfico vuelve a {calmRps}, la cola se vacía, nadie más se devuelve y las grietas se cierran. Aquí la maqueta deja de parecerse a un edificio real: una API sobrecargada se recupera sola cuando baja la carga. No se rompió: se quedó corta mientras duró el pico.",
        } },
        title: { en: "The spike passes", es: "Pasa el pico" },
        body: {
          en: "When traffic goes back to {calmRps}, the queue drains and the errors stop. The API did not break: it fell short while the spike lasted.",
          es: "Cuando el tráfico vuelve a {calmRps}, la cola se vacía y los errores paran. La API no se rompió: se quedó corta mientras duró el pico.",
        },
        scene: { design: 0, from: 24, to: 32, play: true },
      },
      {
        kind: "predict", id: "predict-fix",
        title: { en: "What fixes it?", es: "¿Qué lo arregla?" },
        question: {
          en: "We want to serve the whole spike. Which change does it?",
          es: "Queremos atender el pico completo. ¿Qué cambio lo logra?",
        },
        choices: [
          {
            id: "bigger-queue",
            text: { en: "A bigger queue, with room for 600.", es: "Una cola más grande, de 600 puestos." },
            why: {
              en: "It delays the errors but does not prevent them: {spikeRps} come in and about {capacity1} go out, so the queue keeps filling. And whoever waits in a long queue waits longer.",
              es: "Retrasa los errores, pero no los evita: entran {spikeRps} y salen unos {capacity1}, así que la cola se sigue llenando. Y quien espera en una cola larga espera más.",
            },
          },
          {
            id: "three-instances", correct: true,
            text: { en: "Three instances of the API instead of one.", es: "Tres instancias de la API en vez de una." },
            why: {
              en: "Yes. Each instance adds its own ceiling: three give about {capacity3} per second, more than the {spikeRps} of the spike.",
              es: "Eso. Cada instancia suma su propio techo: tres dan unos {capacity3} por segundo, más que los {spikeRps} del pico.",
            },
          },
          {
            id: "retries",
            text: { en: "Have the client retry the rejected requests.", es: "Que el cliente reintente los pedidos rechazados." },
            why: {
              en: "It makes things worse: each retry is one more request against an API that is already short.",
              es: "Empeora: cada reintento es un pedido más contra una API que ya no da abasto.",
            },
          },
        ],
        scene: { design: 0, from: 8, to: 24 },
      },
      {
        kind: "watch", id: "fixed",
        city: { body: {
          en: "With three instances the house is a building of three floors, {concurrency} windows on each, and the ceiling is about {capacity3} per second. During the same spike {spikeServed3} % is served, and over the whole run the slowest 1 % took {p99b} ms. There is almost no queue.",
          es: "Con tres instancias, la casa es un edificio de tres pisos, con {concurrency} ventanas cada uno, y el techo es de unos {capacity3} por segundo. En el mismo pico se atiende el {spikeServed3} %, y en toda la corrida el 1 % más lento tardó {p99b} ms. La cola casi no se usa.",
        } },
        title: { en: "With three instances", es: "Con tres instancias" },
        body: {
          en: "With three instances the ceiling is about {capacity3} per second. During the same spike {spikeServed3} % is served, and over the whole run the slowest 1 % took {p99b} ms. The queue is barely used.",
          es: "Con tres instancias el techo es de unos {capacity3} por segundo. En el mismo pico se atiende el {spikeServed3} %, y en toda la corrida el 1 % más lento tardó {p99b} ms. La cola casi no se usa.",
        },
        scene: { design: 1, from: 8, to: 24, play: true, focus: ["api"] },
      },
      {
        kind: "slide", id: "to-diagram", only: "city",
        title: { en: "From the model to the diagram", es: "De la maqueta al diagrama" },
        body: {
          en: "The model flattens into the diagram, in the same arrangement. The square is the Client box and the house is the API box: ×3 is its three floors. The use bar is the lit windows, and the queue bar is the queue at the door. The levels are played on this diagram, so from here on we stay on it.",
          es: "La maqueta se aplana en el diagrama, con la misma disposición. La plaza es la caja Cliente y la casa es la caja API: ×3 son sus tres pisos. La barra de uso son las ventanas encendidas, y la barra de cola es la cola de la puerta. Los niveles se juegan en este diagrama, así que desde aquí seguimos en él.",
        },
        scene: { design: 1, from: 8, to: 24, morph: true },
      },
      {
        kind: "predict", id: "transfer",
        title: { en: "Now you", es: "Ahora tú" },
        question: {
          en: "Another API serves up to 500 requests per second per instance. 1,200 per second arrive. How many instances does it need, at least?",
          es: "Otra API atiende hasta 500 pedidos por segundo por instancia. Llegan 1.200 por segundo. ¿Cuántas instancias necesita, como mínimo?",
        },
        choices: [
          { id: "two", text: { en: "2", es: "2" }, why: { en: "Two give 1,000 per second, less than the 1,200 that arrive: 200 per second would pile up.", es: "Dos dan 1.000 por segundo, menos que los 1.200 que llegan: se acumularían 200 por segundo." } },
          { id: "three", correct: true, text: { en: "3", es: "3" }, why: { en: "Yes: three give 1,500 per second, above the 1,200 that arrive.", es: "Eso: tres dan 1.500 por segundo, por encima de los 1.200 que llegan." } },
          { id: "twelve", text: { en: "12", es: "12" }, why: { en: "It would hold, but three are enough: each one serves 500 per second.", es: "Aguantaría, pero bastan tres: cada una atiende 500 por segundo." } },
        ],
        scene: { design: 1, from: 0, to: 0, bare: true, diagram: true },
      },
      {
        kind: "end", id: "end",
        title: { en: "What you take away", es: "Lo que te llevas" },
        points: [
          { en: "An API has a ceiling: requests at once divided by the time each one takes.", es: "Una API tiene un techo: pedidos a la vez divididos por lo que tarda cada uno." },
          { en: "What goes over the ceiling piles up in the queue; when the queue is full, it becomes errors.", es: "Lo que pasa del techo se acumula en la cola; cuando la cola se llena, son errores." },
          { en: "More instances raise the ceiling. A bigger queue does not.", es: "Más instancias suben el techo. Una cola más grande, no." },
        ],
        practice: "saturation",
        scene: { design: 1, from: 0, to: 32, diagram: true },
      },
    ],
  },
  {
    id: "what-a-cache-does",
    order: 2,
    title: { en: "What does a cache do?", es: "¿Qué hace una cache?" },
    summary: {
      en: "Watch a database fall short, a cache take most of its load, and what happens while the cache fills.",
      es: "Mira una base de datos quedarse corta, una cache quitarle casi toda la carga, y lo que pasa mientras la cache se llena.",
    },
    designs: [shopDesign(false), shopDesign(true)],
    designLabels: [{ en: "Without a cache", es: "Sin cache" }, { en: "With a cache", es: "Con cache" }],
    names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, cache: { en: "Cache", es: "Cache" }, db: { en: "Database", es: "Base de datos" } },
    layout: { client: { x: 0, y: 0 }, api: { x: 230, y: 0 }, cache: { x: 460, y: 0 }, db: { x: 690, y: 0 } },
    run: { seed: 7, endS: 30 },
    steps: [
      {
        kind: "slide", id: "intro",
        title: { en: "What does a cache do?", es: "¿Qué hace una cache?" },
        body: {
          en: "Most apps read far more than they write, and every read can end in a database, which is slow. In this lesson you watch a database fall short, a cache take most of its load, and what happens while the cache is still empty. It takes about five minutes.",
          es: "Casi todas las apps leen mucho más de lo que escriben, y cada lectura puede terminar en una base de datos, que es lenta. En esta lección ves una base de datos quedarse corta, una cache quitarle casi toda la carga, y lo que pasa mientras la cache sigue vacía. Toma unos cinco minutos.",
        },
        scene: { design: 0, from: 0, to: 0, bare: true },
      },
      {
        kind: "slide", id: "primer-database", primer: true,
        title: { en: "The piece: the database", es: "La pieza: la base de datos" },
        body: {
          en: "The database keeps the data, here the shop's products. It serves up to {dbConcurrency} reads at once, and each takes it about {dbMs} ms: a ceiling of about {dbCapacity} reads per second. Like the API in lesson 1, reads that arrive while it is busy wait in a queue, here with room for {dbQueue}, and when the queue is full a new read is rejected. A bigger database is expensive and slow to get, so in this lesson it stays as it is.",
          es: "La base de datos guarda los datos, aquí los productos de la tienda. Atiende hasta {dbConcurrency} lecturas a la vez, y cada una le toma unos {dbMs} ms: un techo de unas {dbCapacity} lecturas por segundo. Como la API de la lección 1, las lecturas que llegan cuando está ocupada esperan en una cola, aquí con {dbQueue} puestos, y si la cola está llena la lectura nueva se rechaza. Una base de datos más grande es cara y tarda en llegar, así que en esta lección se queda como está.",
        },
        scene: { design: 0, from: 0, to: 0, bare: true, focus: ["db"] },
      },
      {
        kind: "watch", id: "no-cache",
        title: { en: "Every read goes to the database", es: "Cada lectura va a la base de datos" },
        body: {
          en: "{reads} reads per second arrive, and the API sends each one to the database, which can do about {dbCapacity}. It works at 100 %, its queue is full ({dbQueue}) and it rejects about {rejected0} reads per second: only {served0} % is served. The API uses only {apiUtil0} % of what it can: the trouble is not there.",
          es: "Llegan {reads} lecturas por segundo, y la API manda cada una a la base de datos, que puede con unas {dbCapacity}. Trabaja al 100 %, su cola está llena ({dbQueue}) y rechaza unas {rejected0} lecturas por segundo: solo se atiende el {served0} %. La API usa apenas el {apiUtil0} % de lo que puede: el problema no está en ella.",
        },
        scene: { design: 0, from: 0, to: 10, play: true, focus: ["db"] },
      },
      {
        kind: "predict", id: "predict-fix",
        title: { en: "What helps?", es: "¿Qué ayuda?" },
        question: {
          en: "Most reads ask for the same popular products: {hitIn10} of every 10 reads ask for something someone asked for a moment ago. The database cannot grow. Which change helps?",
          es: "Casi todas las lecturas piden los mismos productos populares: {hitIn10} de cada 10 piden algo que alguien pidió hace un momento. La base de datos no puede crecer. ¿Qué cambio ayuda?",
        },
        choices: [
          {
            id: "more-api",
            text: { en: "Two more instances of the API.", es: "Dos instancias más de la API." },
            why: {
              en: "The API is not what falls short: it uses {apiUtil0} %. With more instances, the same {reads} reads per second still reach the database.",
              es: "La API no es la que se queda corta: usa el {apiUtil0} %. Con más instancias, las mismas {reads} lecturas por segundo siguen llegando a la base de datos.",
            },
          },
          {
            id: "cache", correct: true,
            text: { en: "Keep the answers to repeated reads in memory, in front of the database: a cache.", es: "Guardar en memoria las respuestas a las lecturas repetidas, delante de la base de datos: una cache." },
            why: {
              en: "Yes. The cache answers the repeated reads, and only the other {missIn10} of every 10 reach the database: about {missRps} per second, well under its ceiling of {dbCapacity}.",
              es: "Eso. La cache responde las lecturas repetidas, y a la base de datos solo llegan las otras {missIn10} de cada 10: unas {missRps} por segundo, muy por debajo de su techo de {dbCapacity}.",
            },
          },
          {
            id: "bigger-queue",
            text: { en: "A bigger queue in the database, with room for 500.", es: "Una cola más grande en la base de datos, de 500 puestos." },
            why: {
              en: "It delays the rejections but does not prevent them: {reads} come in and about {dbCapacity} go out, so the queue keeps filling. And whoever waits in a long queue waits longer.",
              es: "Retrasa los rechazos, pero no los evita: entran {reads} y salen unas {dbCapacity}, así que la cola se sigue llenando. Y quien espera en una cola larga espera más.",
            },
          },
        ],
        scene: { design: 0, from: 0, to: 10 },
      },
      {
        kind: "slide", id: "primer-cache", primer: true,
        title: { en: "The piece: the cache", es: "La pieza: la cache" },
        body: {
          en: "A cache keeps recent answers in memory. When a read finds its answer there, a hit, the cache answers in about {cacheMs} ms without going to the database. When it does not, a miss, the read goes on to the database, and the answer is kept for the next one. Once full, this cache hits {hitIn10} of every 10 reads: it does not keep everything.",
          es: "Una cache guarda en memoria las respuestas recientes. Cuando una lectura encuentra ahí su respuesta, un acierto, la cache responde en {cacheMs} ms, sin ir a la base de datos. Cuando no, un fallo, la lectura sigue a la base de datos, y la respuesta queda guardada para la próxima. Ya llena, esta cache acierta {hitIn10} de cada 10 lecturas: no lo guarda todo.",
        },
        scene: { design: 1, from: 0, to: 0, bare: true, focus: ["cache"] },
      },
      {
        kind: "predict", id: "predict-cold",
        title: { en: "The cache starts empty", es: "La cache arranca vacía" },
        question: {
          en: "The cache has just started, so it holds nothing yet. What happens in the first seconds?",
          es: "La cache acaba de arrancar, así que todavía no tiene nada guardado. ¿Qué pasa en los primeros segundos?",
        },
        choices: [
          {
            id: "fine",
            text: { en: "All is well from the first second: the cache is already there.", es: "Todo bien desde el primer segundo: la cache ya está ahí." },
            why: {
              en: "An empty cache has nothing to answer with: every read is a miss and goes on to the database.",
              es: "Una cache vacía no tiene con qué responder: cada lectura es un fallo y sigue a la base de datos.",
            },
          },
          {
            id: "cold", correct: true,
            text: { en: "The database gets almost all the traffic, with errors until the cache fills.", es: "La base de datos recibe casi todo el tráfico, con errores hasta que la cache se llena." },
            why: {
              en: "Yes. Empty, the cache misses almost every read; as it fills it hits more, and the database gets less and less.",
              es: "Eso. Vacía, la cache falla casi todas las lecturas; a medida que se llena acierta más, y la base de datos recibe cada vez menos.",
            },
          },
          {
            id: "cache-rejects",
            text: { en: "The cache rejects reads until it fills.", es: "La cache rechaza lecturas hasta que se llena." },
            why: {
              en: "A cache does not reject a read for being empty: it passes it on to the database. What falls short is the database.",
              es: "Una cache no rechaza una lectura por estar vacía: la deja pasar a la base de datos. La que se queda corta es la base de datos.",
            },
          },
        ],
        scene: { design: 1, from: 0, to: 0, bare: true },
      },
      {
        kind: "watch", id: "cold",
        title: { en: "While the cache fills", es: "Mientras la cache se llena" },
        body: {
          en: "At first the cache misses almost everything, and the database rejects reads as before. The cache takes about {warmupS} seconds to fill: each second it hits more and the database gets less. The errors stop after {coldS} seconds, once less than the database's ceiling reaches it. In those first {coldS} seconds, {coldServed} % is served.",
          es: "Al principio la cache falla casi todo, y la base de datos rechaza lecturas como antes. La cache tarda unos {warmupS} segundos en llenarse: cada segundo acierta más y a la base de datos le llega menos. Los errores paran a los {coldS} segundos, cuando ya le llega menos que su techo. En esos primeros {coldS} segundos se atiende el {coldServed} %.",
        },
        scene: { design: 1, from: 0, to: 10, play: true, focus: ["cache", "db"] },
      },
      {
        kind: "watch", id: "warm",
        title: { en: "With the cache full", es: "Con la cache llena" },
        body: {
          en: "Full, the cache answers {hitIn10} of every 10 reads. About {warmDbRps} reads per second reach the database, which works at {warmDbUtil} %, and {warmServed} % is served. The database is the same: what changed is how much reaches it.",
          es: "Llena, la cache responde {hitIn10} de cada 10 lecturas. A la base de datos le llegan unas {warmDbRps} lecturas por segundo, trabaja al {warmDbUtil} %, y se atiende el {warmServed} %. La base de datos es la misma: lo que cambió es cuánto le llega.",
        },
        scene: { design: 1, from: 10, to: 30, play: true, focus: ["db"] },
      },
      {
        kind: "predict", id: "transfer",
        title: { en: "Now you", es: "Ahora tú" },
        question: {
          en: "Another database serves up to 200 reads per second, and 500 per second arrive. A cache in front of it, once full, hits 7 of every 10 reads. How many reads per second reach the database?",
          es: "Otra base de datos atiende hasta 200 lecturas por segundo, y llegan 500 por segundo. Le ponen delante una cache que, ya llena, acierta 7 de cada 10. ¿Cuántas lecturas por segundo llegan a la base de datos?",
        },
        choices: [
          { id: "miss", correct: true, text: { en: "150", es: "150" }, why: { en: "Yes: only the misses reach it, 3 of every 10. That is 150 per second, under its ceiling of 200.", es: "Eso: solo le llegan los fallos, 3 de cada 10. Son 150 por segundo, menos que su techo de 200." } },
          { id: "hits", text: { en: "350", es: "350" }, why: { en: "350 are the hits: the cache answers those. What reaches the database are the misses, 3 of every 10: 150.", es: "350 son los aciertos: esas las responde la cache. A la base de datos le llegan los fallos, 3 de cada 10: 150." } },
          { id: "all", text: { en: "500", es: "500" }, why: { en: "That is without a cache, or with one that has just started. Full, only the misses reach it: 150.", es: "Eso pasa sin cache, o con una que acaba de arrancar. Ya llena, solo le llegan los fallos: 150." } },
        ],
        scene: { design: 1, from: 0, to: 0, bare: true },
      },
      {
        kind: "end", id: "end",
        title: { en: "What you take away", es: "Lo que te llevas" },
        points: [
          { en: "A cache answers repeated reads; only the misses reach the database.", es: "Una cache responde las lecturas repetidas; a la base de datos solo le llegan los fallos." },
          { en: "It helps as much as reads repeat. With reads that never repeat, it takes almost no load.", es: "Ayuda tanto como se repitan las lecturas. Si nunca se repiten, casi no quita carga." },
          { en: "It starts empty: until it fills, the database gets all the traffic. Remember that when a cache restarts.", es: "Arranca vacía: hasta que se llena, la base de datos recibe todo el tráfico. Recuérdalo cuando una cache se reinicie." },
        ],
        practice: "read-cache",
        scene: { design: 1, from: 0, to: 30 },
      },
    ],
  },
  {
    id: "why-outages-stay",
    order: 3,
    title: { en: "Why doesn't the outage end with the spike?", es: "¿Por qué la caída no termina con el pico?" },
    summary: {
      en: "Watch retries turn a short spike into an outage that outlives it, and a retry budget let the system recover.",
      es: "Mira cómo los reintentos convierten un pico corto en una caída que lo sobrevive, y cómo un presupuesto de reintentos deja que el sistema se recupere.",
    },
    designs: [retryDesign(false), retryDesign(true)],
    designLabels: [{ en: "Retries at once", es: "Reintentos inmediatos" }, { en: "Retries with a budget", es: "Reintentos con presupuesto" }],
    names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, db: { en: "Database", es: "Base de datos" } },
    layout: { client: { x: 0, y: 0 }, api: { x: 270, y: 0 }, db: { x: 540, y: 0 } },
    run: { seed: 7, endS: 40 },
    steps: [
      {
        kind: "slide", id: "intro",
        title: { en: "Why doesn't the outage end with the spike?", es: "¿Por qué la caída no termina con el pico?" },
        body: {
          en: "In lesson 1 the API fell short during a spike and recovered when it passed. Sometimes a system does not recover: the spike ends and the outage goes on. In this lesson you watch how that happens, and what lets it recover. It takes about five minutes.",
          es: "En la lección 1 la API se quedó corta durante un pico y se recuperó cuando pasó. A veces un sistema no se recupera: el pico termina y la caída sigue. En esta lección ves cómo pasa eso, y qué lo deja recuperarse. Toma unos cinco minutos.",
        },
        scene: { design: 0, from: 0, to: 0, bare: true },
      },
      {
        kind: "slide", id: "primer-retry", primer: true,
        title: { en: "The piece: a retry", es: "La pieza: un reintento" },
        body: {
          en: "When a call to the database fails, or takes longer than {timeoutMs} ms, the API stops waiting and tries again: here up to {retries} more times, at once. With a one-off failure that helps, because the next try usually works. Each request can then reach the database up to {attempts} times.",
          es: "Cuando una llamada a la base de datos falla, o tarda más de {timeoutMs} ms, la API deja de esperar y la intenta otra vez: aquí hasta {retries} veces más, de inmediato. Con una falla suelta eso ayuda, porque el siguiente intento suele salir bien. Así, cada pedido puede llegar a la base de datos hasta {attempts} veces.",
        },
        scene: { design: 0, from: 0, to: 0, bare: true, focus: ["api", "db"] },
      },
      {
        kind: "watch", id: "calm",
        title: { en: "A normal day", es: "Un día normal" },
        body: {
          en: "{calmRps} requests per second arrive. The database can do about {dbCapacity} and works at {calmUtil} %. Almost nothing fails, so almost nothing is retried.",
          es: "Llegan {calmRps} pedidos por segundo. La base de datos puede con unos {dbCapacity} y trabaja al {calmUtil} %. Casi nada falla, así que casi nada se reintenta.",
        },
        scene: { design: 0, from: 0, to: 10, play: true },
      },
      {
        kind: "predict", id: "predict-spike",
        title: { en: "A short spike", es: "Un pico corto" },
        question: {
          en: "At second {spikeFrom}, {spikeRps} requests per second arrive for {spikeS} seconds, more than the database's {dbCapacity}. Then they are {calmRps} again. What happens when the spike ends?",
          es: "En el segundo {spikeFrom} llegan {spikeRps} pedidos por segundo durante {spikeS} segundos, más que los {dbCapacity} de la base de datos. Después vuelven a ser {calmRps}. ¿Qué pasa cuando termina el pico?",
        },
        choices: [
          {
            id: "recovers",
            text: { en: "It recovers by itself, like the API in lesson 1.", es: "Se recupera sola, como la API de la lección 1." },
            why: {
              en: "That is what anyone would expect, but the retries prevent it: every call that fails comes back up to {retries} more times.",
              es: "Es lo que cualquiera esperaría, pero los reintentos lo impiden: cada llamada que falla vuelve hasta {retries} veces más.",
            },
          },
          {
            id: "stays", correct: true,
            text: { en: "It stays down, even though traffic is back to normal.", es: "Sigue caída, aunque el tráfico ya volvió a lo normal." },
            why: {
              en: "Yes. During the spike the calls fail and are retried, so the database gets several times the traffic. When the spike ends, the retries are still there.",
              es: "Eso. Durante el pico las llamadas fallan y se reintentan, así que la base de datos recibe varias veces el tráfico. Cuando el pico termina, los reintentos siguen ahí.",
            },
          },
          {
            id: "slower",
            text: { en: "It answers everything, only slower, until the spike passes.", es: "Responde todo, solo que más lento, hasta que pasa el pico." },
            why: {
              en: "It cannot answer everything: more arrives than its ceiling of {dbCapacity}. What goes over piles up in its queue, and the calls that wait there fail.",
              es: "No puede responder todo: llega más que su techo de {dbCapacity}. Lo que sobra se acumula en su cola, y las llamadas que esperan ahí fallan.",
            },
          },
        ],
        scene: { design: 0, from: 0, to: 10 },
      },
      {
        kind: "watch", id: "storm",
        title: { en: "The retries pile on", es: "Los reintentos se suman" },
        body: {
          en: "The database fills its queue. Its calls take longer than {timeoutMs} ms, fail, and the API retries them: about {stormCalls} calls per second reach it, {stormX} times what the clients send.",
          es: "La base de datos llena su cola. Sus llamadas tardan más de {timeoutMs} ms, fallan, y la API las reintenta: le llegan unas {stormCalls} llamadas por segundo, {stormX} veces lo que mandan los clientes.",
        },
        scene: { design: 0, from: 10, to: 20, play: true, focus: ["db"] },
      },
      {
        kind: "watch", id: "after",
        title: { en: "The spike is over. The outage is not", es: "El pico terminó. La caída, no" },
        body: {
          en: "The clients send {calmRps} per second again, but about {afterCalls} calls per second still reach the database, above its ceiling of {dbCapacity}, and {afterServed} % is served. Worse: with its queue full, each call waits about {queueWaitS} s, and the API stops waiting after {timeoutMs} ms. The database works at 100 % on calls nobody is waiting for anymore.",
          es: "Los clientes vuelven a mandar {calmRps} por segundo, pero a la base de datos le siguen llegando unas {afterCalls} llamadas por segundo, más que su techo de {dbCapacity}, y se atiende el {afterServed} %. Peor: con la cola llena, cada llamada espera unos {queueWaitS} s, y la API deja de esperar a los {timeoutMs} ms. La base de datos trabaja al 100 % en llamadas que ya nadie espera.",
        },
        scene: { design: 0, from: 20, to: 40, play: true, focus: ["db"] },
      },
      {
        kind: "predict", id: "predict-fix",
        title: { en: "What gets it out?", es: "¿Qué la saca de la caída?" },
        question: {
          en: "The database cannot grow. Which change lets the system recover after the spike?",
          es: "La base de datos no puede crecer. ¿Qué cambio deja que el sistema se recupere después del pico?",
        },
        choices: [
          {
            id: "backoff",
            text: { en: "Wait a little between retries (backoff).", es: "Esperar un poco entre reintentos (backoff)." },
            why: {
              en: "It puts the retries off but does not cut how many there are: each failing call still reaches the database {attempts} times. It helps together with something else, not alone.",
              es: "Aplaza los reintentos, pero no reduce cuántos son: cada llamada que falla sigue llegando {attempts} veces a la base de datos. Ayuda junto con otra cosa, no sola.",
            },
          },
          {
            id: "budget", correct: true,
            text: { en: "A budget: retries may be at most {budgetPct} % of the calls.", es: "Un presupuesto: los reintentos pueden ser como mucho el {budgetPct} % de las llamadas." },
            why: {
              en: "Yes. With a cap, the retries no longer multiply the load: the database gets about what the clients send, drains its queue and answers in time again.",
              es: "Eso. Con tope, los reintentos ya no multiplican la carga: la base de datos recibe más o menos lo que mandan los clientes, vacía su cola y vuelve a responder a tiempo.",
            },
          },
          {
            id: "more-retries",
            text: { en: "More retries, up to 5, so more requests get through.", es: "Más reintentos, hasta 5, para que salgan más pedidos." },
            why: {
              en: "It makes things worse: each failing call would reach the database 6 times instead of {attempts}.",
              es: "Empeora: cada llamada que falla llegaría 6 veces a la base de datos en vez de {attempts}.",
            },
          },
        ],
        scene: { design: 0, from: 20, to: 40 },
      },
      {
        kind: "watch", id: "fixed",
        title: { en: "With a retry budget", es: "Con un presupuesto de reintentos" },
        body: {
          en: "With a budget of {budgetPct} %, the same spike overloads the database, but when it ends about {fixedAfterCalls} calls per second reach it. It drains its queue and recovers {recoverS} seconds after the spike. From second {fixedFrom} on, {fixedServed} % is served.",
          es: "Con un presupuesto del {budgetPct} %, el mismo pico satura la base de datos, pero cuando termina le llegan unas {fixedAfterCalls} llamadas por segundo. Vacía su cola y se recupera {recoverS} segundos después del pico. Desde el segundo {fixedFrom} se atiende el {fixedServed} %.",
        },
        scene: { design: 1, from: 10, to: 40, play: true, focus: ["db"] },
      },
      {
        kind: "predict", id: "transfer",
        title: { en: "Now you", es: "Ahora tú" },
        question: {
          en: "An API gets 1,000 requests per second and retries each failed call up to 3 times, at once. The service it calls is down and every call fails. How many calls per second reach that service?",
          es: "Una API recibe 1.000 pedidos por segundo y reintenta cada llamada que falla hasta 3 veces, de inmediato. El servicio al que llama está caído y todo falla. ¿Cuántas llamadas por segundo le llegan a ese servicio?",
        },
        choices: [
          { id: "one", text: { en: "1,000", es: "1.000" }, why: { en: "That is only the first try. Each one that fails comes back 3 more times: 4,000 per second.", es: "Ese es solo el primer intento. Cada uno que falla vuelve 3 veces más: 4.000 por segundo." } },
          { id: "three", text: { en: "3,000", es: "3.000" }, why: { en: "Those are the retries alone. With the first try, each request is 4 calls: 4,000 per second.", es: "Esos son solo los reintentos. Con el primer intento, cada pedido son 4 llamadas: 4.000 por segundo." } },
          { id: "four", correct: true, text: { en: "4,000", es: "4.000" }, why: { en: "Yes: the first try plus 3 retries, 4 calls per request. 4,000 per second, against something that is already down.", es: "Eso: el primer intento más 3 reintentos, 4 llamadas por pedido. 4.000 por segundo, contra algo que ya está caído." } },
        ],
        scene: { design: 0, from: 0, to: 0, bare: true },
      },
      {
        kind: "end", id: "end",
        title: { en: "What you take away", es: "Lo que te llevas" },
        points: [
          { en: "A retry helps with a one-off failure. In an overload it multiplies the load just when the dependency is weakest.", es: "Un reintento ayuda con una falla suelta. En una sobrecarga, multiplica la carga justo cuando la dependencia está más débil." },
          { en: "With its queue full, the dependency works for callers that stopped waiting, and stays down even when traffic is normal again.", es: "Con la cola llena, la dependencia trabaja para quien ya dejó de esperar, y sigue caída aunque el tráfico vuelva a lo normal." },
          { en: "Backoff puts retries off; a budget caps them, and that is what lets the system drain and recover.", es: "El backoff aplaza los reintentos; un presupuesto les pone tope, y eso es lo que deja que el sistema se vacíe y se recupere." },
        ],
        practice: "retry-storm",
        scene: { design: 1, from: 0, to: 40 },
      },
    ],
  },
  {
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
  },  {
    id: "why-saying-no-helps",
    order: 5,
    title: { en: "Why does saying no help?", es: "¿Por qué ayuda decir que no?" },
    summary: {
      en: "Watch a flood leave a system serving nobody, and a limit at the door let it serve some.",
      es: "Mira una inundación dejar a un sistema sin atender a nadie, y un límite en la entrada dejar que atienda a algunos.",
    },
    designs: [floodDesign(false), floodDesign(true)],
    designLabels: [{ en: "Everything gets in", es: "Todo entra" }, { en: "A limit at the gateway", es: "Un límite en la entrada" }],
    names: { client: { en: "Client", es: "Cliente" }, gw: { en: "Gateway", es: "Entrada" }, api: { en: "API", es: "API" }, db: { en: "Database", es: "Base de datos" } },
    layout: { client: { x: 0, y: 0 }, gw: { x: 230, y: 0 }, api: { x: 460, y: 0 }, db: { x: 690, y: 0 } },
    run: { seed: 7, endS: 50 },
    steps: [
      {
        kind: "slide", id: "intro",
        title: { en: "Why does saying no help?", es: "¿Por qué ayuda decir que no?" },
        body: {
          en: "When more arrives than a system can do, accepting everything sounds generous. In this lesson you watch a flood leave a system serving nobody, and how turning part of it away lets it serve the rest. It takes about five minutes.",
          es: "Cuando llega más de lo que un sistema puede hacer, aceptar todo suena generoso. En esta lección ves una inundación dejar a un sistema sin atender a nadie, y cómo rechazar una parte deja atender al resto. Toma unos cinco minutos.",
        },
        scene: { design: 0, from: 0, to: 0, bare: true },
      },
      {
        kind: "slide", id: "primer-gateway", primer: true,
        title: { en: "The piece: the gateway", es: "La pieza: la entrada" },
        body: {
          en: "The gateway gets every request before the API does. It can let a request through, or turn it away at once, in about a millisecond: a quick “no”. Here, for now, it lets everything through.",
          es: "La entrada (gateway) recibe cada pedido antes que la API. Puede dejarlo pasar, o rechazarlo al instante, en un milisegundo: un “no” rápido. Aquí, por ahora, deja pasar todo.",
        },
        scene: { design: 0, from: 0, to: 0, bare: true, focus: ["gw"] },
      },
      {
        kind: "watch", id: "calm",
        title: { en: "A normal day", es: "Un día normal" },
        body: {
          en: "{calmRps} requests per second arrive. The database serves about {dbCapacity} per second and has a long queue, with room for {dbQueue}. At {calmRps} it has room to spare and there is no queue.",
          es: "Llegan {calmRps} pedidos por segundo. La base de datos atiende unos {dbCapacity} por segundo y tiene una cola larga, de {dbQueue} puestos. Con {calmRps} le sobra, y no hay cola.",
        },
        scene: { design: 0, from: 0, to: 10, play: true },
      },
      {
        kind: "predict", id: "predict-flood",
        title: { en: "The flood", es: "La inundación" },
        question: {
          en: "At second {floodFrom} a client floods the system: {floodRps} requests per second for {floodS} seconds. The database still serves {dbCapacity} per second. How much is served during the flood?",
          es: "En el segundo {floodFrom} un cliente inunda el sistema: {floodRps} pedidos por segundo durante {floodS} segundos. La base de datos sigue atendiendo {dbCapacity} por segundo. ¿Cuánto se atiende durante la inundación?",
        },
        choices: [
          {
            id: "capacity",
            text: { en: "About {dbCapacity} per second: what the database can do.", es: "Unos {dbCapacity} por segundo: lo que la base de datos puede." },
            why: {
              en: "It works at that pace, but what it finishes helps nobody: with its queue full, each request waits about {queueWaitS} s, and the API stops waiting after {timeoutMs} ms.",
              es: "Trabaja a ese ritmo, pero lo que termina ya no le sirve a nadie: con la cola llena, cada pedido espera unos {queueWaitS} s, y la API deja de esperar a los {timeoutMs} ms.",
            },
          },
          {
            id: "none", correct: true,
            text: { en: "Almost nothing, though the database works at 100 %.", es: "Casi nada, aunque la base de datos trabaja al 100 %." },
            why: {
              en: "Yes. The long queue accepts everything, and everything waits longer than its caller does. The database finishes requests nobody is waiting for.",
              es: "Eso. La cola larga acepta todo, y todo espera más de lo que espera quien llamó. La base de datos termina pedidos que ya nadie espera.",
            },
          },
          {
            id: "all-slow",
            text: { en: "Everything, only slower.", es: "Todo, solo que más lento." },
            why: {
              en: "There is not enough: {floodRps} come in and {dbCapacity} go out. The rest piles up until the queue is full.",
              es: "No alcanza: entran {floodRps} y salen {dbCapacity}. El resto se acumula hasta llenar la cola.",
            },
          },
        ],
        scene: { design: 0, from: 0, to: 10 },
      },
      {
        kind: "watch", id: "flood",
        title: { en: "Working for nobody", es: "Trabajar para nadie" },
        body: {
          en: "The database's queue fills ({dbQueue}) and each request waits about {queueWaitS} s, while the API waits {timeoutMs} ms. During the flood {floodServed0} % is served: the database works at 100 % for nobody.",
          es: "La cola de la base de datos se llena ({dbQueue}) y cada pedido espera unos {queueWaitS} s, mientras la API espera {timeoutMs} ms. Durante la inundación se atiende el {floodServed0} %: la base de datos trabaja al 100 % para nadie.",
        },
        scene: { design: 0, from: 10, to: 30, play: true, focus: ["db"] },
      },
      {
        kind: "watch", id: "after",
        title: { en: "The flood is over", es: "Termina la inundación" },
        body: {
          en: "The flood ends, but the queue is still full of requests nobody waits for. The database takes {recoverS0} seconds to empty it, and meanwhile the new requests fail too.",
          es: "La inundación termina, pero la cola sigue llena de pedidos que ya nadie espera. La base de datos tarda {recoverS0} segundos en vaciarla, y mientras tanto los pedidos nuevos también fallan.",
        },
        scene: { design: 0, from: 30, to: 50, play: true, focus: ["db"] },
      },
      {
        kind: "predict", id: "predict-fix",
        title: { en: "What helps?", es: "¿Qué ayuda?" },
        question: {
          en: "The database cannot change. Which change gets something served during the flood?",
          es: "La base de datos no puede cambiar. ¿Qué cambio hace que durante la inundación salga algo?",
        },
        choices: [
          {
            id: "bigger-queue",
            text: { en: "An even longer queue in the database.", es: "Una cola todavía más larga en la base de datos." },
            why: {
              en: "More queue is more waiting: each request would wait even longer than the {timeoutMs} ms its caller allows.",
              es: "Más cola es más espera: cada pedido esperaría todavía más que los {timeoutMs} ms que aguanta quien llama.",
            },
          },
          {
            id: "limit", correct: true,
            text: { en: "Have the gateway let through at most {limit} per second and turn the rest away at once.", es: "Que la entrada deje pasar como mucho {limit} por segundo y rechace el resto al instante." },
            why: {
              en: "Yes. Less than it can serve reaches the database, its queue stays short and what it accepts leaves in time. The rest gets a quick “no” instead of a slow error.",
              es: "Eso. A la base de datos le llega menos de lo que puede atender, su cola queda corta y lo que acepta sale a tiempo. El resto recibe un “no” rápido en vez de un error lento.",
            },
          },
          {
            id: "more-api",
            text: { en: "More instances of the API.", es: "Más instancias de la API." },
            why: {
              en: "The API uses {apiUtil0} % of what it can; what falls short is the database, and the same requests would reach it.",
              es: "La API usa el {apiUtil0} % de lo que puede; la que no da abasto es la base de datos, y le llegarían los mismos pedidos.",
            },
          },
        ],
        scene: { design: 0, from: 10, to: 30 },
      },
      {
        kind: "watch", id: "fixed",
        title: { en: "With a limit at the door", es: "Con un límite en la entrada" },
        body: {
          en: "With the limit, the gateway turns away about {shedRps} requests per second in a millisecond, and {limit} reach the database. During the flood {floodServed1} % is served, and when it ends everything is back at once.",
          es: "Con el límite, la entrada rechaza unos {shedRps} pedidos por segundo en un milisegundo, y a la base de datos le llegan {limit}. Durante la inundación se atiende el {floodServed1} %, y cuando termina todo vuelve enseguida.",
        },
        scene: { design: 1, from: 10, to: 50, play: true, focus: ["gw", "db"] },
      },
      {
        kind: "predict", id: "transfer",
        title: { en: "Now you", es: "Ahora tú" },
        question: {
          en: "A database serves 300 requests per second, and its queue, with room for 2,400, is full. Whoever calls waits 1 second. How long does the last request in the queue wait?",
          es: "Una base de datos atiende 300 pedidos por segundo, y su cola, de 2.400 puestos, está llena. Quien llama espera 1 segundo. ¿Cuánto espera el último pedido de la cola?",
        },
        choices: [
          { id: "under", text: { en: "Less than 1 second", es: "Menos de 1 segundo" }, why: { en: "2,400 ahead of it at 300 per second is 8 seconds: far more than the 1 second its caller waits.", es: "2.400 delante a 300 por segundo son 8 segundos: mucho más que el segundo que espera quien llama." } },
          { id: "eight", correct: true, text: { en: "About 8 seconds: nobody at the back gets there in time", es: "Unos 8 segundos: nadie al fondo de la cola llega a tiempo" }, why: { en: "Yes: 2,400 ÷ 300 = 8 seconds. A queue longer than its callers wait only stores work for nobody.", es: "Eso: 2.400 ÷ 300 = 8 segundos. Una cola más larga de lo que esperan quienes llaman solo guarda trabajo para nadie." } },
          { id: "one", text: { en: "Exactly 1 second", es: "Exactamente 1 segundo" }, why: { en: "1 second is how long its caller waits, not how long the queue takes: 2,400 ÷ 300 = 8 seconds.", es: "1 segundo es lo que espera quien llama, no lo que tarda la cola: 2.400 ÷ 300 = 8 segundos." } },
        ],
        scene: { design: 0, from: 0, to: 0, bare: true },
      },
      {
        kind: "end", id: "end",
        title: { en: "What you take away", es: "Lo que te llevas" },
        points: [
          { en: "A queue longer than its callers wait only piles up work for nobody.", es: "Una cola más larga de lo que esperan quienes llaman solo acumula trabajo para nadie." },
          { en: "Under overload, turning the excess away at the door lets the system finish in time what it accepts.", es: "Bajo sobrecarga, rechazar el exceso en la entrada deja que el sistema termine a tiempo lo que acepta." },
          { en: "A quick “no” beats a slow error, and the system recovers as soon as the load drops.", es: "Un “no” rápido es mejor que un error lento, y el sistema se recupera apenas baja la carga." },
        ],
        practice: "load-shedding",
        scene: { design: 1, from: 0, to: 50 },
      },
    ],
  },
  {
    id: "why-slow-hurts",
    order: 6,
    title: { en: "Why does a slow dependency take everything down?", es: "¿Por qué una dependencia lenta tumba todo?" },
    summary: {
      en: "Watch a slow payments provider take down requests that never call it, and a timeout and a circuit breaker protect them.",
      es: "Mira un proveedor de pagos lento tumbar pedidos que ni lo llaman, y un tiempo de espera y un circuit breaker protegerlos.",
    },
    designs: [payDesign(false), payDesign(true)],
    designLabels: [{ en: "The API waits up to 2 s", es: "La API espera hasta 2 s" }, { en: "A short timeout and a breaker", es: "Espera corta y breaker" }],
    names: { client: { en: "Client", es: "Cliente" }, api: { en: "API", es: "API" }, db: { en: "Database", es: "Base de datos" }, pay: { en: "Payments", es: "Pagos" } },
    layout: { client: { x: 0, y: 0 }, api: { x: 270, y: 0 }, db: { x: 540, y: -120 }, pay: { x: 540, y: 120 } },
    run: { seed: 7, endS: 50, faults: [{ node: "pay", kind: "slow", atUs: 10 * S, untilUs: 40 * S, factor: 100 }] },
    steps: [
      {
        kind: "slide", id: "intro",
        title: { en: "Why does a slow dependency take everything down?", es: "¿Por qué una dependencia lenta tumba todo?" },
        body: {
          en: "A service that is down answers at once with an error. A slow one makes you wait, and while you wait you hold on to what you have. In this lesson you watch a slow payments provider take down requests that never call it, and what protects them. It takes about five minutes.",
          es: "Un servicio caído responde al instante con un error. Uno lento te hace esperar, y mientras esperas retienes lo que tienes. En esta lección ves un proveedor de pagos lento tumbar pedidos que ni lo llaman, y qué los protege. Toma unos cinco minutos.",
        },
        scene: { design: 0, from: 0, to: 0, bare: true },
      },
      {
        kind: "slide", id: "primer-external", primer: true,
        title: { en: "The piece: an outside service", es: "La pieza: un servicio externo" },
        body: {
          en: "The payments provider belongs to another company: you cannot change it. It answers in about {payMs} ms. One request in {payOneIn} needs it, the ones that pay; the rest only read from the database.",
          es: "El proveedor de pagos es de otra empresa: no lo puedes cambiar. Responde en unos {payMs} ms. Uno de cada {payOneIn} pedidos lo necesita, los que pagan; el resto solo lee de la base de datos.",
        },
        scene: { design: 0, from: 0, to: 0, bare: true, focus: ["pay"] },
      },
      {
        kind: "watch", id: "calm",
        title: { en: "A normal day", es: "Un día normal" },
        body: {
          en: "{rps} requests per second arrive. The API works on up to {apiConcurrency} at once, and each request holds its slot while it waits for the database and, if it pays, for the provider. Everything goes through.",
          es: "Llegan {rps} pedidos por segundo. La API atiende hasta {apiConcurrency} a la vez, y cada pedido ocupa su turno mientras espera a la base de datos y, si paga, al proveedor. Todo sale.",
        },
        scene: { design: 0, from: 0, to: 10, play: true },
      },
      {
        kind: "predict", id: "predict-slow",
        title: { en: "The provider slows down", es: "El proveedor se pone lento" },
        question: {
          en: "At second {slowFrom} the provider becomes {slowFactor} times slower: each payment takes about {slowS} s, and the API waits for it up to {timeoutS} s. What happens to the requests that do not pay?",
          es: "En el segundo {slowFrom} el proveedor se pone {slowFactor} veces más lento: cada pago tarda unos {slowS} s, y la API lo espera hasta {timeoutS} s. ¿Qué pasa con los pedidos que no pagan?",
        },
        choices: [
          {
            id: "fine",
            text: { en: "Nothing: they do not call the provider.", es: "Nada: no llaman al proveedor." },
            why: {
              en: "They share the API with those that do: if the payments hold every slot, there is none left for anyone.",
              es: "Comparten la API con los que sí: si los pagos ocupan todos los turnos, no queda turno para nadie.",
            },
          },
          {
            id: "all-fail", correct: true,
            text: { en: "Almost all of them fail too, though they need no payment.", es: "Fallan casi todos también, aunque no necesitan pagos." },
            why: {
              en: "Yes. {payRps} payments arrive each second and each holds a slot for {timeoutS} s: that needs {slotsHeld} slots, and the API has {apiConcurrency}.",
              es: "Eso. Llegan {payRps} pagos por segundo y cada uno ocupa un turno {timeoutS} s: harían falta {slotsHeld} turnos, y la API tiene {apiConcurrency}.",
            },
          },
          {
            id: "payments-only",
            text: { en: "Only the payments fail.", es: "Solo fallan los pagos." },
            why: {
              en: "The payments do not fail fast: they wait up to {timeoutS} s holding a slot, and those slots are the same ones everyone else needs.",
              es: "Los pagos no fallan rápido: esperan hasta {timeoutS} s ocupando un turno, y esos turnos son los mismos que necesitan todos.",
            },
          },
        ],
        scene: { design: 0, from: 0, to: 10 },
      },
      {
        kind: "watch", id: "slow",
        title: { en: "Everyone waits for payments", es: "Todos esperan a los pagos" },
        body: {
          en: "The API works at {apiUtil0} % and requests queue up for it, but almost all of it is waiting: the database works at {dbUtil0} %. While the provider is slow, {served0} % is served, of the requests that do not pay as well.",
          es: "La API trabaja al {apiUtil0} % y se le forma cola, pero casi todo es espera: la base de datos trabaja al {dbUtil0} %. Mientras el proveedor está lento se atiende el {served0} %, también de los pedidos que no pagan.",
        },
        scene: { design: 0, from: 10, to: 40, play: true, focus: ["api", "pay"] },
      },
      {
        kind: "predict", id: "predict-fix",
        title: { en: "What protects the rest?", es: "¿Qué protege al resto?" },
        question: {
          en: "The provider cannot change. Which change protects the requests that do not pay?",
          es: "El proveedor no puede cambiar. ¿Qué cambio protege a los pedidos que no pagan?",
        },
        choices: [
          {
            id: "retry",
            text: { en: "Retry the payments that time out.", es: "Reintentar los pagos que pasan del tiempo de espera." },
            why: {
              en: "Each retry holds another slot for up to {timeoutS} s more: it makes things worse.",
              es: "Cada reintento ocupa otro turno hasta {timeoutS} s más: empeora.",
            },
          },
          {
            id: "breaker", correct: true,
            text: { en: "Wait for the provider at most {fixTimeoutMs} ms and, after {breakerFailures} failures in a row, stop calling it for {breakerOpenS} s (a circuit breaker).", es: "Esperar al proveedor como mucho {fixTimeoutMs} ms y, tras {breakerFailures} fallas seguidas, dejar de llamarlo por {breakerOpenS} s (un circuit breaker)." },
            why: {
              en: "Yes. The payments fail fast instead of holding slots, and the API stays free for the rest.",
              es: "Eso. Los pagos fallan rápido en vez de ocupar turnos, y la API queda libre para el resto.",
            },
          },
          {
            id: "queue",
            text: { en: "A bigger queue in the API.", es: "Una cola más grande en la API." },
            why: {
              en: "More queue is more waiting: the requests would wait for slots that stay taken.",
              es: "Más cola es más espera: los pedidos esperarían turnos que siguen ocupados.",
            },
          },
        ],
        scene: { design: 0, from: 10, to: 40 },
      },
      {
        kind: "slide", id: "primer-breaker", primer: true,
        title: { en: "The piece: a circuit breaker", es: "La pieza: un circuit breaker" },
        body: {
          en: "A circuit breaker counts the failures in a row of one call. After {breakerFailures}, it opens: for {breakerOpenS} s the API does not even call the provider and fails at once. Then it tries again; if the call works, it closes.",
          es: "Un circuit breaker cuenta las fallas seguidas de una llamada. Después de {breakerFailures}, se abre: durante {breakerOpenS} s la API ni siquiera llama al proveedor y falla al instante. Después prueba de nuevo; si la llamada sale bien, se cierra.",
        },
        scene: { design: 1, from: 0, to: 0, bare: true, focus: ["api", "pay"] },
      },
      {
        kind: "watch", id: "fixed",
        title: { en: "With a short timeout and a breaker", es: "Con espera corta y breaker" },
        body: {
          en: "With a {fixTimeoutMs} ms timeout and the breaker, the payments fail fast while the provider is slow, and the API stays free: {served1} % is served, everything that does not pay. When the provider recovers, the payments come back by themselves, and {after1} % is served.",
          es: "Con una espera de {fixTimeoutMs} ms y el breaker, los pagos fallan rápido mientras el proveedor está lento, y la API queda libre: se atiende el {served1} %, todo lo que no paga. Cuando el proveedor se recupera, los pagos vuelven solos, y se atiende el {after1} %.",
        },
        scene: { design: 1, from: 10, to: 50, play: true, focus: ["api", "pay"] },
      },
      {
        kind: "predict", id: "transfer",
        title: { en: "Now you", es: "Ahora tú" },
        question: {
          en: "An API has 100 slots. 50 requests per second call a service that is down, and each waits 3 s before giving up. How many slots do they hold?",
          es: "Una API tiene 100 turnos. Llegan 50 pedidos por segundo que llaman a un servicio caído, y cada uno espera 3 s antes de rendirse. ¿Cuántos turnos ocupan?",
        },
        choices: [
          { id: "fifty", text: { en: "50", es: "50" }, why: { en: "Each one stays 3 seconds, so 3 seconds' worth are there at once: 50 × 3 = 150.", es: "Cada uno se queda 3 segundos, así que hay 3 segundos de pedidos a la vez: 50 × 3 = 150." } },
          { id: "all", correct: true, text: { en: "150: more than there are", es: "150: más de los que hay" }, why: { en: "Yes: 50 per second × 3 s = 150 slots, and there are 100. Nobody else gets one.", es: "Eso: 50 por segundo × 3 s = 150 turnos, y hay 100. Nadie más consigue uno." } },
          { id: "three", text: { en: "3", es: "3" }, why: { en: "3 is the seconds each one waits. Slots held = arrivals per second × seconds each waits: 150.", es: "3 son los segundos que espera cada uno. Turnos ocupados = llegadas por segundo × segundos que espera cada uno: 150." } },
        ],
        scene: { design: 0, from: 0, to: 0, bare: true },
      },
      {
        kind: "end", id: "end",
        title: { en: "What you take away", es: "Lo que te llevas" },
        points: [
          { en: "A slow dependency is worse than a dead one: whoever waits for it holds on to its slots.", es: "Una dependencia lenta es peor que una caída: quien la espera retiene sus turnos." },
          { en: "Slots are shared: the slowness of a few leaves everyone without one.", es: "Los turnos se comparten: lo lento de unos deja sin atención a todos." },
          { en: "A short timeout caps the wait; a circuit breaker stops calling what is going to fail.", es: "Un tiempo de espera corto limita la espera; un circuit breaker deja de llamar lo que va a fallar." },
        ],
        practice: "slow-dependency",
        scene: { design: 1, from: 0, to: 50 },
      },
    ],
  },
  {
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
  },
  {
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
  },
];
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id) ?? null;

/** The version a lesson can show: the city only where it has one. */
export const versionFor = (lesson: Lesson, asked: Version): Version => (asked === "city" && lesson.city ? "city" : "2d");

/** The steps a version shows, in order. */
export const stepsFor = (lesson: Lesson, version: Version) => lesson.steps.filter((s) => !s.only || s.only === version);

/** A step's title and body as a version says them. */
export function wordsFor(step: Step, version: Version): { title: Text; body?: Text } {
  const body = step.kind === "slide" || step.kind === "watch" ? step.body : undefined;
  if (version !== "city" || !step.city) return { title: step.title, body };
  return { title: step.city.title ?? step.title, body: step.city.body ?? body };
}

/**
 * What each component did over the last second up to `tick`: a tenth of a second is noisy, and the
 * text quotes averages. The scenes show this, in the diagram and in the city alike.
 */
export function lastSecond(run: RunResult, tick: number): Record<string, NodeSample> | null {
  const now = run.samples[tick];
  if (!now) return null;
  const per = 1_000_000 / run.sampleUs;
  const rows = run.samples.slice(Math.max(0, tick - per + 1), tick + 1);
  const out: Record<string, NodeSample> = {};
  run.nodes.forEach((n, i) => {
    const mean = (f: (s: NodeSample) => number) => rows.reduce((sum, row) => sum + f(row[i]!), 0) / rows.length;
    out[n.id] = { busy: mean((s) => s.busy), queued: mean((s) => s.queued), servers: now[i]!.servers, received: mean((s) => s.received), rejected: mean((s) => s.rejected) };
  });
  return out;
}

/** Averages a node's per-tick value over [fromS, toS). */
function avg(run: RunResult, node: string, fromS: number, toS: number, f: (s: RunResult["samples"][0][0]) => number): number {
  const i = run.nodes.findIndex((n) => n.id === node);
  const per = 1_000_000 / run.sampleUs;
  const rows = run.samples.slice(Math.round(fromS * per), Math.round(toS * per));
  return rows.reduce((sum, row) => sum + f(row[i]!), 0) / Math.max(1, rows.length);
}

/** Share of requests that arrived in [fromS, toS) and were served. */
export function servedShare(run: RunResult, fromS: number, toS: number): number {
  const per = 1_000_000 / run.windowUs;
  const ws = run.windows.slice(Math.round(fromS * per), Math.round(toS * per));
  return ws.reduce((s, w) => s + w.ok, 0) / Math.max(1, ws.reduce((s, w) => s + w.arrivals, 0));
}

/**
 * The numbers a lesson's text quotes, computed from the runs of its designs, in order. Kept out of
 * `Lesson` itself: a lesson goes from the server page to the player as plain data.
 */
export function lessonFigures(lesson: Lesson, runs: RunResult[]): Record<string, number> {
  const figures = FIGURES[lesson.id];
  if (!figures) throw new Error(`lesson ${lesson.id} has no figures`);
  return figures(lesson, runs);
}

/** The numbers lesson 1's text quotes, computed from its two runs (one instance, three instances). */
export function apiFigures(lesson: Lesson, runs: RunResult[]) {
  const [before, after] = runs as [RunResult, RunResult];
  const api = (d: number) => lesson.designs[d]!.nodes.api!;
  const client = lesson.designs[0]!.nodes.client!;
  const capacity = (d: number) => (api(d).instances * api(d).concurrency * 1_000_000) / api(d).service.meanUs;
  const phases = client.phases as { fromUs: number; rps: number }[];
  return {
    calmRps: phases[0]!.rps,
    spikeRps: phases[1]!.rps,
    concurrency: api(0).concurrency,
    serviceMs: api(0).service.meanUs / 1000,
    queueLimit: api(0).queueLimit,
    capacity1: Math.round(capacity(0)),
    capacity3: Math.round(capacity(1)),
    calmUtil1: Math.round(avg(before, "api", 1, 8, (s) => s.busy / s.servers) * 100),
    // Rejected per tick, times ticks per second, rounded to tens: the text says "about".
    rejected1: Math.round((avg(before, "api", 10, 24, (s) => s.rejected) * (1_000_000 / before.sampleUs)) / 10) * 10,
    spikeServed1: Math.round(servedShare(before, 8, 24) * 100),
    spikeServed3: Math.round(servedShare(after, 8, 24) * 100),
    p99a: Math.round(before.latency.p99Us / 1000),
    p99b: Math.round(after.latency.p99Us / 1000),
    perFigure: CITY.perFigure,
    queuePerFigure: CITY.queuePerFigure,
  };
}

/** The numbers lesson 2's text quotes, computed from its two runs (without a cache, with one). */
export function cacheFigures(lesson: Lesson, runs: RunResult[]) {
  const [direct, cached] = runs as [RunResult, RunResult];
  const node = (d: number, id: string) => lesson.designs[d]!.nodes[id]!;
  const db = node(0, "db"), cache = node(1, "cache"), client = node(0, "client");
  const reads = (client.phases as { rps: number }[])[0]!.rps;
  const hit = cache.steadyHitRatio as number;
  const perS = (run: RunResult) => 1_000_000 / run.sampleUs;
  const tens = (x: number) => Math.round(x / 10) * 10;
  // The last second that had errors while the cache was filling, counted from the start.
  const perW = 1_000_000 / cached.windowUs;
  const filling = cached.windows.slice(0, Math.round((cache.warmupUs as number) / cached.windowUs));
  const lastError = filling.map((w) => w.failed > 0).lastIndexOf(true);
  return {
    reads,
    dbConcurrency: db.concurrency,
    dbMs: db.service.meanUs / 1000,
    dbQueue: db.queueLimit,
    dbCapacity: Math.round((db.instances * db.concurrency * 1_000_000) / db.service.meanUs),
    cacheMs: cache.service.meanUs / 1000,
    hitIn10: Math.round(hit * 10),
    missIn10: Math.round((1 - hit) * 10),
    missRps: Math.round(reads * (1 - hit)),
    warmupS: (cache.warmupUs as number) / 1_000_000,
    rejected0: tens(avg(direct, "db", 5, lesson.run.endS, (s) => s.rejected) * perS(direct)),
    served0: Math.round(servedShare(direct, 5, lesson.run.endS) * 100),
    apiUtil0: Math.round(avg(direct, "api", 5, lesson.run.endS, (s) => s.busy / s.servers) * 100),
    coldS: Math.round((lastError + 1) / perW),
    coldServed: Math.round(servedShare(cached, 0, (lastError + 1) / perW) * 100),
    warmDbRps: tens(avg(cached, "db", 15, lesson.run.endS, (s) => s.received) * perS(cached)),
    warmDbUtil: Math.round(avg(cached, "db", 15, lesson.run.endS, (s) => s.busy / s.servers) * 100),
    warmServed: Math.round(servedShare(cached, 15, lesson.run.endS) * 100),
  };
}

/** The numbers lesson 3's text quotes, computed from its two runs (retries at once, retries with a budget). */
export function retryFigures(lesson: Lesson, runs: RunResult[]) {
  const [storm, budget] = runs as [RunResult, RunResult];
  const db = lesson.designs[0]!.nodes.db!;
  const policy = lesson.designs[0]!.edges.e2!.policy!;
  const phases = lesson.designs[0]!.nodes.client!.phases as { fromUs: number; rps: number }[];
  const end = lesson.run.endS, spikeEnd = phases[2]!.fromUs / 1_000_000;
  const capacity = Math.round((db.instances * db.concurrency * 1_000_000) / db.service.meanUs);
  const calls = (run: RunResult, from: number, to: number) => avg(run, "db", from, to, (s) => s.received) * (1_000_000 / run.sampleUs);
  const round = (x: number, to: number) => Math.round(x / to) * to;
  // The first second after the spike in which nearly everything that arrives is served again.
  const perW = 1_000_000 / budget.windowUs;
  const back = budget.windows.findIndex((w, i) => i >= spikeEnd * perW && w.ok >= 0.9 * w.arrivals);
  const stormCalls = round(calls(storm, phases[1]!.fromUs / 1_000_000 + 2, spikeEnd), 100);
  return {
    calmRps: phases[0]!.rps,
    spikeRps: phases[1]!.rps,
    spikeFrom: phases[1]!.fromUs / 1_000_000,
    spikeS: spikeEnd - phases[1]!.fromUs / 1_000_000,
    dbCapacity: capacity,
    calmUtil: Math.round(avg(storm, "db", 1, phases[1]!.fromUs / 1_000_000, (s) => s.busy / s.servers) * 100),
    retries: policy.maxRetries as number,
    attempts: (policy.maxRetries as number) + 1,
    timeoutMs: policy.timeoutUs / 1000,
    stormCalls,
    stormX: Math.round(stormCalls / phases[1]!.rps),
    afterCalls: round(calls(storm, spikeEnd + 5, end), 100),
    afterServed: Math.round(servedShare(storm, spikeEnd + 5, end) * 100),
    queueWaitS: (db.queueLimit as number) / capacity,
    budgetPct: Math.round((lesson.designs[1]!.edges.e2!.policy!.budgetRatio as number) * 100),
    fixedAfterCalls: round(calls(budget, spikeEnd + 10, end), 10),
    recoverS: Math.round(back / perW - spikeEnd),
    fixedFrom: spikeEnd + 10,
    fixedServed: Math.round(servedShare(budget, spikeEnd + 10, end) * 100),
  };
}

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

/** The numbers lesson 5's text quotes, computed from its two runs (the gateway lets everything in, or limits it). */
export function shedFigures(lesson: Lesson, runs: RunResult[]) {
  const [open, limited] = runs as [RunResult, RunResult];
  const db = lesson.designs[0]!.nodes.db!;
  const phases = lesson.designs[0]!.nodes.client!.phases as { fromUs: number; rps: number }[];
  const from = phases[1]!.fromUs / 1_000_000, end = phases[2]!.fromUs / 1_000_000;
  const capacity = Math.round((db.instances * db.concurrency * 1_000_000) / db.service.meanUs);
  const limit = lesson.designs[1]!.nodes.gw!.rateLimitRps as number;
  // The first second after the flood in which nearly everything that arrives is served again.
  const back = (run: RunResult) => run.windows.findIndex((w, i) => i * run.windowUs >= end * 1_000_000 && w.ok >= 0.9 * w.arrivals) * run.windowUs / 1_000_000 - end;
  return {
    calmRps: phases[0]!.rps,
    floodRps: phases[1]!.rps,
    floodFrom: from,
    floodS: end - from,
    dbCapacity: capacity,
    dbQueue: db.queueLimit as number,
    timeoutMs: lesson.designs[0]!.edges.e3!.policy!.timeoutUs / 1000,
    queueWaitS: (db.queueLimit as number) / capacity,
    // The first two seconds of the flood fill the queue: the shares are from then on.
    floodServed0: Math.round(servedShare(open, from + 2, end) * 100),
    apiUtil0: Math.round(avg(open, "api", from + 3, end, (s) => s.busy / s.servers) * 100),
    recoverS0: Math.round(back(open)),
    limit,
    shedRps: phases[1]!.rps - limit,
    floodServed1: Math.round(servedShare(limited, from + 2, end) * 100),
    recoverS1: Math.round(back(limited)),
  };
}

/** The numbers lesson 6's text quotes, computed from its two runs (the API waits for payments, or a breaker stops it). */
export function slowFigures(lesson: Lesson, runs: RunResult[]) {
  const [waits, breaker] = runs as [RunResult, RunResult];
  const api = lesson.designs[0]!.nodes.api!, pay = lesson.designs[0]!.nodes.pay!;
  const e3 = lesson.designs[0]!.edges.e3!, fixed = lesson.designs[1]!.edges.e3!.policy!;
  const fault = lesson.run.faults![0]!;
  const rps = (lesson.designs[0]!.nodes.client!.phases as { rps: number }[])[0]!.rps;
  const from = fault.atUs / 1_000_000, until = fault.untilUs / 1_000_000;
  const payRps = Math.round(rps * (e3.probability as number));
  const timeoutS = e3.policy!.timeoutUs / 1_000_000;
  return {
    rps,
    payOneIn: Math.round(1 / (e3.probability as number)),
    payRps,
    apiConcurrency: api.concurrency as number,
    payMs: pay.service.meanUs / 1000,
    slowFrom: from,
    slowUntil: until,
    slowFactor: fault.factor as number,
    slowS: (pay.service.meanUs * (fault.factor as number)) / 1_000_000,
    timeoutS,
    slotsHeld: Math.round(payRps * timeoutS),
    served0: Math.round(servedShare(waits, from + 5, until) * 100),
    apiUtil0: Math.round(avg(waits, "api", from + 5, until, (s) => s.busy / s.servers) * 100),
    dbUtil0: Math.round(avg(waits, "db", from + 5, until, (s) => s.busy / s.servers) * 100),
    fixTimeoutMs: fixed.timeoutUs / 1000,
    breakerFailures: fixed.breaker!.failureThreshold,
    breakerOpenS: fixed.breaker!.openUs / 1_000_000,
    served1: Math.round(servedShare(breaker, from + 5, until) * 100),
    after1: Math.round(servedShare(breaker, until + 2, lesson.run.endS) * 100),
  };
}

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

const FIGURES: Record<string, (lesson: Lesson, runs: RunResult[]) => Record<string, number>> = {
  "why-apis-fall": apiFigures,
  "what-a-cache-does": cacheFigures,
  "why-outages-stay": retryFigures,
  "what-a-queue-is-for": queueFigures,
  "why-saying-no-helps": shedFigures,
  "why-slow-hurts": slowFigures,
  "why-scaling-lags": scaleFigures,
  "what-a-balancer-decides": balanceFigures,
};

/**
 * Fills {name} placeholders with the figures, written the way the locale writes numbers. A number and
 * its "%" are kept on one line ("0 %" broke between the two).
 */
export function fill(text: string, figures: Record<string, number>, locale: Locale): string {
  const nf = new Intl.NumberFormat(locale === "es" ? "es-CO" : "en-US", { maximumFractionDigits: 1 });
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in figures ? nf.format(figures[k]!) : m)).replace(/(\d) %/g, "$1\u00a0%");
}
