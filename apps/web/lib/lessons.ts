/*
 * Lessons (E-12): short steps over one scene that the real engine runs. A step explains, asks for a
 * prediction before the scene shows the answer, or plays a stretch of the run. Every number in the
 * text is a placeholder filled from the runs (`lessonFigures`), so the text cannot drift from the
 * engine; test/lessons.test.ts pins the figures.
 *
 * A lesson has two versions with the same script and the same predictions (E-12): "2d" shows the
 * diagram throughout; "city" shows the scene as a maquette, then flattens it into the diagram, and
 * the last steps (the question that transfers and the summary) are on the diagram in both.
 */
import type { NodeSample, RunResult } from "@strukt/engine";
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
  run: { seed: number; endS: number };
  steps: Step[];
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
];

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id) ?? null;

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

/** The numbers lesson 1's text quotes, computed from its two runs (one instance, three instances). */
export function lessonFigures(lesson: Lesson, runs: RunResult[]) {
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

/** Fills {name} placeholders with the figures, written the way the locale writes numbers. */
export function fill(text: string, figures: Record<string, number>, locale: Locale): string {
  const nf = new Intl.NumberFormat(locale === "es" ? "es-CO" : "en-US", { maximumFractionDigits: 1 });
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in figures ? nf.format(figures[k]!) : m));
}
