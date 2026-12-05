/*
 * Lesson 13, "What happened at Slack in 2021?": its designs, its script and the numbers its text quotes.
 * The incident i03 (Slack's report on 2021-01-04), simplified as in the scenario: the web tier has its
 * holiday size, traffic comes back all at once on the first working Monday, and new servers take
 * fifteen seconds to be ready. The autoscaler works, late. Raising the minimum before a peak you can
 * see coming serves it. The real outage also had a saturated network, which the model leaves out.
 */
import type { RunResult } from "@strukt/engine";
import type { ModelDoc } from "../doc";
import { S, servedShare, type Lesson } from "./model.ts";

const mondayDesign = (min: number): ModelDoc => ({
  schemaVersion: 1, id: `lesson-13-min-${min}`, name: "Lesson 13",
  nodes: {
    client: { id: "client", name: "Clients", kind: "source", phases: [{ fromUs: 0, rps: 60 }, { fromUs: 10 * S, rps: 400 }], policy: { timeoutUs: 1 * S } },
    web: {
      id: "web", name: "Web tier", kind: "service", instances: min, concurrency: 10, queueLimit: 200, service: { dist: "lognormal", meanUs: 100_000, cv: 0.5 },
      autoscale: { min, max: 8, targetUtilization: 0.7, provisionUs: 15 * S },
    },
  },
  edges: { e1: { id: "e1", from: "client", to: "web", mode: "sync" } },
});

export const lesson: Lesson = {
  id: "what-happened-at-slack",
  order: 13,
  title: { en: "What happened at Slack in 2021?", es: "¿Qué le pasó a Slack en 2021?" },
  summary: {
    en: "Watch the first Monday of the year reach a web tier of holiday size whose new servers arrive late, as at Slack, and the change you make before it.",
    es: "Mira el primer lunes del año llegar a una capa web de tamaño de fiestas cuyos servidores nuevos llegan tarde, como en Slack, y el cambio que se hace antes.",
  },
  designs: [mondayDesign(1), mondayDesign(6)],
  designLabels: [{ en: "Holiday size, autoscaling", es: "Tamaño de fiestas, autoescalado" }, { en: "The minimum raised before Monday", es: "El mínimo subido antes del lunes" }],
  names: { client: { en: "Clients", es: "Clientes" }, web: { en: "Web tier", es: "Capa web" } },
  layout: { client: { x: 0, y: 0 }, web: { x: 300, y: 0 } },
  run: { seed: 7, endS: 50 },
  steps: [
    {
      kind: "slide", id: "intro",
      title: { en: "What happened at Slack in 2021?", es: "¿Qué le pasó a Slack en 2021?" },
      body: {
        en: "On 4 January 2021, the first working Monday after the holidays, traffic came back to Slack all at once and Slack went down. In this lesson you watch it in a simplified model, and the change that was in your hands. It takes about five minutes.",
        es: "El 4 de enero de 2021, primer lunes laboral después de las fiestas, el tráfico volvió a Slack de golpe y Slack se cayó. En esta lección lo ves en un modelo simplificado, y el cambio que estaba en tus manos. Toma unos cinco minutos.",
      },
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "watch", id: "calm",
      title: { en: "Holiday size", es: "Tamaño de fiestas" },
      body: {
        en: "Over the holidays {calmRps} requests per second arrive, and the web tier has shrunk to {minInst} server, which serves about {perInstance} per second. An autoscaler can take it to {maxInst}, but a new server takes {provisionS} s to be ready.",
        es: "En las fiestas llegan {calmRps} pedidos por segundo, y la capa web se redujo a {minInst} servidor, que atiende unos {perInstance} por segundo. Un autoescalador puede llevarla hasta {maxInst}, pero un servidor nuevo tarda {provisionS} s en estar listo.",
      },
      scene: { design: 0, from: 0, to: 10, play: true },
    },
    {
      kind: "predict", id: "predict-monday",
      title: { en: "Monday", es: "El lunes" },
      question: {
        en: "At second {mondayFrom} everyone comes back: {mondayRps} requests per second. When are there servers for all of them?",
        es: "En el segundo {mondayFrom} vuelve todo el mundo: {mondayRps} pedidos por segundo. ¿Cuándo hay servidores para todos?",
      },
      choices: [
        {
          id: "at-once",
          text: { en: "Right away: the autoscaler works.", es: "Enseguida: el autoescalador funciona." },
          why: {
            en: "It works, late: it notices the load after it arrives, and each new server takes {provisionS} s.",
            es: "Funciona, tarde: nota la carga después de que llega, y cada servidor nuevo tarda {provisionS} s.",
          },
        },
        {
          id: "later", correct: true,
          text: { en: "About {provisionS} seconds after it notices.", es: "Unos {provisionS} segundos después de que lo nota." },
          why: {
            en: "Yes. It notices at second {orderS} and the servers are ready at second {arriveS}.",
            es: "Eso. Lo nota en el segundo {orderS} y los servidores están listos en el {arriveS}.",
          },
        },
        {
          id: "never",
          text: { en: "Never: {maxInst} servers are not enough.", es: "Nunca: {maxInst} servidores no alcanzan." },
          why: {
            en: "{maxInst} servers serve about {maxCapacity} per second, more than the {mondayRps} that arrive.",
            es: "{maxInst} servidores atienden unos {maxCapacity} por segundo, más que los {mondayRps} que llegan.",
          },
        },
      ],
      scene: { design: 0, from: 0, to: 10 },
    },
    {
      kind: "watch", id: "monday",
      title: { en: "The servers arrive late", es: "Los servidores llegan tarde" },
      body: {
        en: "The autoscaler notices the load at second {orderS} and asks for servers; they are ready at second {arriveS}. From second {mondayFrom} to {arriveS}, {served0} % is served; then everything goes through.",
        es: "El autoescalador nota la carga en el segundo {orderS} y pide servidores; están listos en el {arriveS}. Del segundo {mondayFrom} al {arriveS} se atiende el {served0} %; después sale todo.",
      },
      scene: { design: 0, from: 8, to: 32, play: true, focus: ["web"] },
    },
    {
      kind: "predict", id: "predict-fix",
      title: { en: "You know the day", es: "Tú sabes qué día es" },
      question: {
        en: "You know which day everyone comes back. The autoscaler does not. What do you change?",
        es: "Tú sabes qué día vuelve todo el mundo. El autoescalador no. ¿Qué cambias?",
      },
      choices: [
        {
          id: "sensitive",
          text: { en: "A more sensitive autoscaler.", es: "Un autoescalador más sensible." },
          why: {
            en: "It would notice a second earlier, and the servers would still take {provisionS} s.",
            es: "Lo notaría un segundo antes, y los servidores igual tardarían {provisionS} s.",
          },
        },
        {
          id: "minimum", correct: true,
          text: { en: "Raise the minimum to {fixMin} servers before Monday.", es: "Subir el mínimo a {fixMin} servidores antes del lunes." },
          why: {
            en: "Yes. For a peak you can see coming, the capacity has to be there before it arrives.",
            es: "Eso. Para un pico que ves venir, la capacidad tiene que estar antes de que llegue.",
          },
        },
        {
          id: "queue",
          text: { en: "A longer queue.", es: "Una cola más larga." },
          why: {
            en: "The client waits {timeoutS} s: a longer queue would hold requests that give up before their turn.",
            es: "El cliente espera {timeoutS} s: una cola más larga guardaría pedidos que se rinden antes de su turno.",
          },
        },
      ],
      scene: { design: 0, from: 8, to: 32 },
    },
    {
      kind: "watch", id: "prescaled",
      title: { en: "Ready before Monday", es: "Listos antes del lunes" },
      body: {
        en: "With a minimum of {fixMin} servers from Friday on, Monday reaches a tier that already serves about {fixCapacity} per second: from second {mondayFrom} to {arriveS}, {served1} % is served.",
        es: "Con un mínimo de {fixMin} servidores desde el viernes, el lunes llega a una capa que ya atiende unos {fixCapacity} por segundo: del segundo {mondayFrom} al {arriveS} se atiende el {served1} %.",
      },
      scene: { design: 1, from: 8, to: 32, play: true, focus: ["web"] },
    },
    {
      kind: "slide", id: "report",
      title: { en: "What Slack wrote", es: "Lo que escribió Slack" },
      body: {
        en: "Slack's report lists two actions in this direction: ask for capacity before the next return from the holidays, and load-test the service that prepares new servers, which could not keep up. The real outage also had a saturated network, which this model leaves out.",
        es: "El informe de Slack lista dos acciones en esa dirección: pedir capacidad antes del próximo regreso de fiestas, y hacer pruebas de carga al servicio que prepara los servidores nuevos, que no dio abasto. La caída real también tuvo una red saturada, que este modelo deja fuera.",
      },
      scene: { design: 1, from: 0, to: 50 },
    },
    {
      kind: "predict", id: "transfer",
      title: { en: "Now you", es: "Ahora tú" },
      question: {
        en: "A new server takes 10 minutes to be ready, and you know that at 9:00 three times the traffic arrives. When do you raise the minimum?",
        es: "Un servidor nuevo tarda 10 minutos en estar listo, y sabes que a las 9:00 llega el triple de tráfico. ¿Cuándo subes el mínimo?",
      },
      choices: [
        { id: "nine", text: { en: "At 9:00", es: "A las 9:00" }, why: { en: "The servers would be ready at 9:10: ten minutes of overload.", es: "Los servidores estarían listos a las 9:10: diez minutos de sobrecarga." } },
        { id: "before", correct: true, text: { en: "Before 8:50", es: "Antes de las 8:50" }, why: { en: "Yes: ten minutes to start, plus a margin, so they are ready when the traffic arrives.", es: "Eso: diez minutos para arrancar, más un margen, para que estén listos cuando llegue el tráfico." } },
        { id: "alarm", text: { en: "When the autoscaler raises an alarm", es: "Cuando el autoescalador avise" }, why: { en: "The autoscaler reacts after the load arrives, and then it still takes ten minutes.", es: "El autoescalador reacciona después de que llega la carga, y después igual tarda diez minutos." } },
      ],
      scene: { design: 0, from: 0, to: 0, bare: true },
    },
    {
      kind: "end", id: "end",
      title: { en: "What you take away", es: "Lo que te llevas" },
      points: [
        { en: "Autoscaling reacts after the load arrives, and new capacity takes time to be ready.", es: "El autoescalado reacciona después de que llega la carga, y la capacidad nueva tarda en estar lista." },
        { en: "For a peak you can see coming, raise the minimum before it arrives.", es: "Para un pico que ves venir, sube el mínimo antes de que llegue." },
        { en: "Test what prepares new capacity too: at Slack, it could not keep up.", es: "Prueba también lo que prepara la capacidad nueva: en Slack, no dio abasto." },
      ],
      practice: "slack-2021",
      scene: { design: 1, from: 0, to: 50 },
    },
  ],
};

/** The numbers lesson 13's text quotes, computed from its two runs (holiday size, the minimum raised). */
export function slackFigures(lesson: Lesson, runs: RunResult[]) {
  const [holiday, raised] = runs as [RunResult, RunResult];
  const web = lesson.designs[0]!.nodes.web!;
  const as = web.autoscale as { min: number; max: number; provisionUs: number };
  const phases = lesson.designs[0]!.nodes.client!.phases as { fromUs: number; rps: number }[];
  const perInstance = Math.round((web.concurrency * 1_000_000) / web.service.meanUs);
  const monday = phases[1]!.fromUs / 1_000_000;
  const i = holiday.nodes.findIndex((n) => n.id === "web");
  const up = (row: RunResult["samples"][0]) => Math.round(row[i]!.servers / web.concurrency);
  // When the big batch of servers is ready: the first tenth with enough of them for Monday.
  const enough = Math.ceil(phases[1]!.rps / perInstance);
  const arrive = Math.round((holiday.samples.findIndex((row) => up(row) >= enough) * holiday.sampleUs) / 1_000_000);
  const fixMin = (lesson.designs[1]!.nodes.web!.autoscale as { min: number }).min;
  return {
    calmRps: phases[0]!.rps,
    mondayRps: phases[1]!.rps,
    mondayFrom: monday,
    minInst: as.min,
    maxInst: as.max,
    perInstance,
    maxCapacity: as.max * perInstance,
    provisionS: as.provisionUs / 1_000_000,
    timeoutS: (lesson.designs[0]!.nodes.client!.policy!.timeoutUs as number) / 1_000_000,
    orderS: arrive - as.provisionUs / 1_000_000,
    arriveS: arrive,
    served0: Math.round(servedShare(holiday, monday, arrive) * 100),
    fixMin,
    fixCapacity: fixMin * perInstance,
    served1: Math.round(servedShare(raised, monday, arrive) * 100),
  };
}
