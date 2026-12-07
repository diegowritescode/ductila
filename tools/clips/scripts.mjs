// What each clip says, by incident and language (07, section 5, experiment 3).
// Times are run seconds of the starting design, checked against its run. `pace` is run seconds per
// second of video, from a run second on; the replay of the break keeps the site's own pace.
// Every claim stays within the case: the public postmortem and what the model simplifies.
// `ready: false` keeps a clip out of the default run, with the reason.

export const CLIPS = {
  "square-2017": {
    pace: [{ from: 0, rate: 3.5 }, { from: 9.5, rate: 1.2 }, { from: 17, rate: 5 }, { from: 26, rate: 8 }],
    es: {
      kicker: "Incidente real · Square · 16 de marzo de 2017",
      hook: "El inicio de sesión de Square no pudo usar su almacén Redis durante casi dos horas, y los pagos se detuvieron.",
      captions: [
        { at: 0, text: "Tráfico normal. Multipass, el inicio de sesión, consulta su almacén en cada solicitud." },
        { at: 10, text: "El almacén se pone cuatro veces más lento, durante cinco segundos." },
        { at: 12.5, text: "Multipass reintenta sin esperar. Cada inicio de sesión se vuelve hasta 11 llamadas." },
        { at: 15.5, text: "El almacén ya es rápido otra vez. Pero los reintentos lo mantienen lleno." },
        { at: 26, text: "Y no se recupera solo." },
      ],
      question: "¿Qué cambiarías para que el almacén se recupere solo?",
      note: "Modelo simplificado del informe público de Square: aquí son 10 reintentos, no 500.",
    },
    en: {
      kicker: "Real incident · Square · March 16, 2017",
      hook: "Square's sign-in service could not use its Redis store for almost two hours, and payments stopped.",
      captions: [
        { at: 0, text: "Normal traffic. Multipass, the sign-in service, asks its store on every request." },
        { at: 10, text: "The store gets four times slower, for five seconds." },
        { at: 12.5, text: "Multipass retries without waiting. Each sign-in becomes up to 11 calls." },
        { at: 15.5, text: "The store is fast again. But the retries keep it full." },
        { at: 26, text: "And it does not recover on its own." },
      ],
      question: "What would you change so the store recovers on its own?",
      note: "A simplified model of Square's public report: 10 retries here, not 500.",
    },
  },
  "heroku-2013": {
    // No break card and no collapse: the dynos fill up only for moments, and only the p99 fails (H60).
    pace: [{ from: 0, rate: 2.5 }, { from: 20, rate: 6 }],
    es: {
      kicker: "Incidente real · Heroku · febrero de 2013",
      hook: "Durante años, clientes de Heroku vieron solicitudes lentísimas que sus cifras no explicaban. En 2013, Heroku contó por qué.",
      captions: [
        { at: 0, text: "Seis dynos, usados al 60 %. Cada uno atiende una solicitud a la vez." },
        { at: 6, text: "El router envía cada solicitud a un dyno al azar." },
        { at: 12, text: "A veces cae en un dyno ocupado y espera en su fila, mientras otro dyno está libre." },
        { at: 22, text: "Por eso una solicitud de cada cien tarda demasiado, aunque sobre capacidad." },
      ],
      question: "¿Cómo repartirías las solicitudes, sin pagar más dynos?",
      note: "Modelo simplificado de la explicación pública de Heroku.",
    },
    en: {
      kicker: "Real incident · Heroku · February 2013",
      hook: "For years, Heroku customers saw very slow requests that their figures did not explain. In 2013, Heroku told why.",
      captions: [
        { at: 0, text: "Six dynos, 60 % used. Each one serves one request at a time." },
        { at: 6, text: "The router sends each request to a dyno at random." },
        { at: 12, text: "Sometimes it lands on a busy dyno and waits in line, while another dyno is free." },
        { at: 22, text: "So one request in a hundred takes too long, even with capacity to spare." },
      ],
      question: "How would you share out the requests, without paying for more dynos?",
      note: "A simplified model of Heroku's public explanation.",
    },
  },
  "slack-2021": {
    pace: [{ from: 0, rate: 3.5 }, { from: 9.5, rate: 2 }, { from: 27, rate: 8 }],
    es: {
      kicker: "Incidente real · Slack · 4 de enero de 2021",
      hook: "El primer lunes laboral de 2021, el tráfico volvió a Slack de golpe. Su capa web todavía tenía el tamaño de las fiestas.",
      captions: [
        { at: 0, text: "Fin de las fiestas: poco tráfico, y la capa web se achicó a un servidor." },
        { at: 10, text: "Llega el lunes: casi siete veces más solicitudes, de un segundo a otro." },
        { at: 13, text: "La fila se llena y empiezan los rechazos. El autoescalado pide servidores." },
        { at: 18, text: "Pero cada servidor nuevo tarda 15 segundos en estar listo." },
        { at: 26, text: "Cuando llegan, ya se perdió buena parte de las solicitudes." },
      ],
      question: "¿Cómo harías que la capa web aguante el regreso?",
      note: "Modelo simplificado del informe público de Slack: aquí son segundos, no horas.",
    },
    en: {
      kicker: "Real incident · Slack · January 4, 2021",
      hook: "On the first working Monday of 2021, traffic came back to Slack all at once. Its web tier still had its holiday size.",
      captions: [
        { at: 0, text: "End of the holidays: little traffic, and the web tier shrank to one server." },
        { at: 10, text: "Monday arrives: almost seven times more requests, from one second to the next." },
        { at: 13, text: "The queue fills and requests are turned away. The autoscaler asks for servers." },
        { at: 18, text: "But each new server takes 15 seconds to be ready." },
        { at: 26, text: "By the time they arrive, many requests are already lost." },
      ],
      question: "How would you make the web tier hold the return?",
      note: "A simplified model of Slack's public report: seconds here, not hours.",
    },
  },
  "github-2026": {
    pace: [{ from: 0, rate: 3.5 }, { from: 9.5, rate: 1.2 }, { from: 14.5, rate: 5 }, { from: 26, rate: 8 }],
    es: {
      kicker: "Incidente real · GitHub · 17 de agosto de 2026",
      hook: "El 17 de agosto de 2026, un pico nuevo de tráfico dejó a GitHub con errores en issues, pull requests, Actions y Copilot durante casi ocho horas.",
      captions: [
        { at: 0, text: "Tráfico normal. Cada solicitud pasa por el gateway y por un sidecar antes del servicio de tokens." },
        { at: 10, text: "Llega un pico nuevo. El sidecar se llena: no crece con la carga." },
        { at: 12, text: "Las respuestas tardan más de un segundo. Los clientes reintentan sin esperar, hasta diez veces." },
        { at: 13.5, text: "Los balanceadores y el gateway se llenan detrás. Ninguna solicitud sale bien." },
        { at: 26, text: "Y el sistema se queda atrapado." },
      ],
      question: "¿Qué cambiarías para que el sistema se recupere del pico?",
      note: "Modelo simplificado del análisis público de GitHub: aquí es un minuto, no casi ocho horas.",
    },
    en: {
      kicker: "Real incident · GitHub · August 17, 2026",
      hook: "On August 17, 2026, a new peak in traffic left GitHub with errors on issues, pull requests, Actions and Copilot for almost eight hours.",
      captions: [
        { at: 0, text: "Normal traffic. Each request goes through the gateway and a sidecar before the token service." },
        { at: 10, text: "A new peak arrives. The sidecar fills up: it does not grow with the load." },
        { at: 12, text: "Answers take more than a second. The clients retry without waiting, up to ten times." },
        { at: 13.5, text: "The load balancers and the gateway fill up behind it. No request gets through." },
        { at: 26, text: "And the system stays caught." },
      ],
      question: "What would you change so the system recovers from the peak?",
      note: "A simplified model of GitHub's public analysis: one minute here, not almost eight hours.",
    },
  },
};

/** Words around the clips, by language. */
export const FRAME = {
  es: { simulated: "Así se ve en una simulación.", second: (s) => `Segundo ${s} de la simulación`, replay: "Otra vez, más despacio.", breakTitle: "Dónde se rompió primero", solve: "Resuélvelo en Ductila" },
  en: { simulated: "This is how it looks in a simulation.", second: (s) => `Second ${s} of the simulation`, replay: "Again, slower.", breakTitle: "Where it broke first", solve: "Solve it on Ductila" },
};
