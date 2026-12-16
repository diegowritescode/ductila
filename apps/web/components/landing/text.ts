// Every word on the landing page, in both languages. The figures are not typed in: they come from
// LandingFigures (lib/landing-figures.ts), so the text cannot drift from the engine or the Lab.
// Rules (brand book, brand/sistema/project/README.md): tuteo, cause · figure · consequence, no exclamation
// marks, no "predicts" or "guarantees", every figure with its source, examples marked as examples.
import type { Locale } from "@/lib/i18n";
import type { LandingFigures } from "./types";

export const formatter = (locale: Locale) => (n: number, digits = 0) =>
  n.toLocaleString(locale === "en" ? "en-US" : "es-CO", { minimumFractionDigits: digits, maximumFractionDigits: digits });

const NB = "\u00a0"; // a number and its % never part

/** What the Lab says, and whether each experiment agrees. */
export function labVerdicts(f: LandingFigures) {
  const s = f.saturation;
  const satAgrees = s.knee.real === s.knee.engine && s.breaking.real === s.breaking.engine;
  const tol = f.usl.tolerancePct;
  const miss = f.usl.rows.filter((r) => !r.fitted && Math.abs(r.errorPct) > tol).sort((a, b) => Math.abs(b.errorPct) - Math.abs(a.errorPct))[0];
  return { satAgrees, retryAgrees: f.retry.agrees, miss, tol };
}

/** A count at the start of a title reads better in words, from ten to twenty; past that, in figures. */
const SPELLED: Record<Locale, string[]> = {
  en: ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"],
  es: ["Diez", "Once", "Doce", "Trece", "Catorce", "Quince", "Dieciséis", "Diecisiete", "Dieciocho", "Diecinueve", "Veinte"],
};

export function landingText(locale: Locale, f: LandingFigures) {
  const n = formatter(locale);
  const L = f.level1;
  const B = L.before;
  const capacity = Math.round((L.concurrency * 1000) / L.serviceMs);
  const count = { level: f.tracks.level.length, incident: f.tracks.incident.length, challenge: f.tracks.challenge.length, proposal: f.tracks.proposal.length, sandbox: f.tracks.sandbox.length };
  const broken = count.level + count.incident + count.challenge + count.proposal;
  const brokenWords = SPELLED[locale][broken - 10] ?? n(broken);
  const v = labVerdicts(f);
  const s = f.saturation;
  const p = (x: number, d = 0) => `${n(x, d)}${locale === "en" ? "" : NB}%`;

  if (locale === "en") {
    return {
      meta: { title: "Ductila · Design systems that bend without breaking" },
      sections: "Pages",
      signIn: "Sign in",
      register: "Create account",
      hero: {
        eyebrow: "System design · in your browser",
        title: ["Design systems", "that bend without breaking."] as [string, string],
        body: "Ductila gives you an architecture that fails under load. You watch it give second by second, change it and run it again until it holds.",
        primary: "Start with the first lesson",
        secondary: "See how it works",
        chips: [`${count.level} levels`, `${count.incident} real incidents`, `${count.challenge} interview challenges`, "A free sandbox"],
        cue: "Scroll to watch it give",
      },
      moments: [
        { n: "01", kicker: "Level 1", title: `${n(capacity)} per second of capacity. *${n(L.rps)} arriving.*`, text: `Your API handles each request in about ${n(L.serviceMs)} ms and runs ${n(L.concurrency)} at a time. Marketing just sent ${n(L.rps)} requests per second. Every level starts like this: with a design that cannot keep up.` },
        { n: "02", kicker: "Where it gives", title: "The queue fills up. *Then it turns requests away.*", text: `The queue reaches its limit of ${n(L.queueLimit)}, and whatever keeps arriving is rejected. Over ${n(L.seconds)} seconds ${p(B.success, 2)} is served and the p99 climbs to ${n(B.p99ms)} ms. The level asked for ${p(L.goalPct)} and under ${n(L.goalP99ms)} ms.`, fine: `Figures from one engine run: level 1, seed ${L.seed}, ${n(L.seconds)} seconds.` },
        { n: "03", kicker: "Your change", title: "One more instance. *The same load.*", text: `Here the fix fits in one number: ${L.instancesAfter === 2 ? "two instances instead of one" : `${n(L.instancesAfter)} instances instead of one`}. Every level limits what you can spend, so the challenge is the right change, not the biggest.` },
        { n: "04", kicker: "Compare", title: "Before and after. *On the same numbers.*", text: "Both versions run on the same seed: the difference is your change, not luck.", fine: "Made to compare two designs, not to predict production." },
      ],
      compare: { before: "Before", after: "After", served: "served", p99: "p99", held: "It held", notHeld: "It did not hold" },
      labels: { clients: "Clients", perSec: "/s", api: "API", api2: "API · instance 2", busy: (k: number) => `${k} of ${L.concurrency} busy`, queue: "Queue", of: "of", rejected: "Rejected", served: "Served" },
      curve: {
        eyebrow: "The curve",
        title: "Up to 80% you barely notice. *Then it climbs at once.*",
        lede: `It is the lesson of level 1, and the reason behind many outages under load. The line is the queueing wait of a service like your API: ${n(L.concurrency)} at a time, ${n(L.serviceMs)} ms each.`,
        axisX: "Service utilization", axisY: "Mean wait in queue",
        steps: [
          { title: "With headroom", tag: "50% busy", body: "Half the time there is a free slot. Almost no request waits." },
          { title: "The knee", tag: "80% busy", body: "The wait starts to bend. Each extra request costs more than the one before." },
          { title: "No headroom", tag: "95% busy", body: "A small spike and the queue no longer drains. Capacity planning is about headroom, not averages." },
          { title: "Past 100%", tag: `${n(L.rps)} against ${n(capacity)}`, body: "No wait is long enough: the queue grows to its limit and the rest is rejected. That is level 1." },
        ],
        beyond: "no limit",
        capacity: `${n(capacity)}/s`, load: `${n(L.rps)}/s`,
        note: "Erlang C curve, the formula the engine is tested against.",
      },
      inside: {
        eyebrow: "What is inside",
        title: `${brokenWords} broken designs. *And a free canvas.*`,
        lede: "Each one starts with an architecture that fails. None has a single answer: the test is whether yours holds.",
        tracks: [
          { key: "level", title: "Levels", tag: `${count.level} levels`, body: "One idea each, in order: capacity, caching, retries, queues, load shedding, autoscaling." },
          { key: "incident", title: "Real incidents", tag: `${count.incident} incidents`, body: "Simplified models of failures that a company described in public. You get the design as it was that day." },
          { key: "challenge", title: "Interview challenges", tag: `${count.challenge} challenges`, body: "The classic system design questions, as designs you can run." },
          { key: "proposal", title: "The AI proposed this", tag: `${count.proposal} ${count.proposal === 1 ? "proposal" : "proposals"}`, body: "An assistant drew the design and explained it well. Run it and find what it missed." },
          { key: "sandbox", title: "Sandbox", tag: `${count.sandbox} templates`, body: "Start from a working design, raise the traffic, break a component and see what gives first." },
        ] as const,
      },
      lab: {
        eyebrow: "The Lab",
        title: "Measured against real systems. *Also when it does not match.*",
        lede: "A simulator is worth what its answers are worth. Each experiment runs twice, on real processes and on the engine, and both results are published.",
        real: "Real", engine: "Engine", agrees: "Agrees", differs: "Does not agree",
        steps: [
          { title: "Saturation of one service", agrees: v.satAgrees, body: v.satAgrees ? `The knee appears at ${n(s.knee.real)} requests per second and the break at ${n(s.breaking.real)}, on the real system and on the engine.` : `The knee appears at ${n(s.knee.real)} requests per second on the real system and at ${n(s.knee.engine)} on the engine; the break at ${n(s.breaking.real)} and ${n(s.breaking.engine)}.` },
          { title: "Retry storm", agrees: v.retryAgrees, body: v.retryAgrees ? "Four retry policies, best to worst: the engine gives the same order as the real system and agrees on which ones recover." : "Four retry policies, best to worst: the engine does not give the same order as the real system." },
          { title: "PostgreSQL under more clients", agrees: !v.miss, body: v.miss ? `With ${v.miss.n} clients the engine is ${n(Math.abs(v.miss.errorPct), 1)}% ${v.miss.errorPct < 0 ? "below" : "above"} the real database. The limit set before measuring was ${v.tol}%. It was missed, and it stays published.` : `On the points kept for testing, the engine stays within the ${v.tol}% set before measuring.` },
        ],
        satAxis: "Requests per second", satY: "p99 (ms)", knee: "knee", breaking: "break",
        policies: { none: "No retries", budget: "Retry budget", backoff: "Backoff with jitter", immediate: "3 immediate retries" } as Record<string, string>,
        order: "Best to worst", recovers: "Recovers", notRecovers: "Does not recover", tie: "tie",
        limit: `limit set beforehand: ${v.tol}%`,
        fitted: "Hollow points were used to fit the model. They are published too, also where they miss the limit.",
        uslAxis: "Clients", uslY: "Transactions per second",
        link: "See the whole Lab",
        miss: v.miss,
      },
      close: {
        title: "Every level starts broken. *Fix it.*",
        text: `Create your free account and open level 1: one API, ${n(L.rps)} requests per second and a queue that fills up.`,
        primary: "Create a free account",
        secondary: "I already have an account",
      },
      foot: { note: "Values are illustrative: use them to compare, not to predict.", model: "What the simulation models", privacy: "Privacy", lab: "Lab" },
    };
  }

  return {
    meta: { title: "Ductila · Diseña sistemas que ceden sin romperse" },
    sections: "Páginas",
    signIn: "Entrar",
    register: "Crear cuenta",
    hero: {
      eyebrow: "Diseño de sistemas · en tu navegador",
      title: ["Diseña sistemas", "que ceden sin romperse."] as [string, string],
      body: "Ductila te da una arquitectura que falla bajo carga. La ves ceder segundo a segundo, la cambias y la vuelves a correr hasta que aguante.",
      primary: "Empieza por la primera lección",
      secondary: "Ver cómo funciona",
      chips: [`${count.level} niveles`, `${count.incident} incidentes reales`, `${count.challenge} retos de entrevista`, "Un sandbox libre"],
      cue: "Baja para verlo ceder",
    },
    moments: [
      { n: "01", kicker: "El nivel 1", title: `${n(capacity)} por segundo de capacidad. *Llegan ${n(L.rps)}.*`, text: `Tu API atiende cada solicitud en unos ${n(L.serviceMs)} ms y procesa ${n(L.concurrency)} a la vez. Marketing acaba de mandar ${n(L.rps)} solicitudes por segundo. Así empieza todo nivel: con un diseño que no da abasto.` },
      { n: "02", kicker: "Dónde cede", title: "La cola se llena. *Y empieza a rechazar.*", text: `La cola llega a su límite de ${n(L.queueLimit)} y lo que sigue llegando se rechaza. En ${n(L.seconds)} segundos se atiende el ${p(B.success, 2)} y el p99 sube a ${n(B.p99ms)} ms. El nivel pedía ${p(L.goalPct)} y menos de ${n(L.goalP99ms)} ms.`, fine: `Cifras de una corrida del motor: nivel 1, semilla ${L.seed}, ${n(L.seconds)} segundos.` },
      { n: "03", kicker: "Tu cambio", title: "Una instancia más. *La misma carga.*", text: `Aquí el arreglo cabe en un número: ${L.instancesAfter === 2 ? "dos instancias en vez de una" : `${n(L.instancesAfter)} instancias en vez de una`}. Cada nivel limita lo que puedes gastar, así que el reto es encontrar el cambio justo, no el más grande.` },
      { n: "04", kicker: "Compara", title: "Antes y después. *Con los mismos números.*", text: "Las dos versiones corren con la misma semilla: la diferencia es tu cambio, no la suerte.", fine: "Sirve para comparar dos diseños, no para predecir producción." },
    ],
    compare: { before: "Antes", after: "Después", served: "atendidas", p99: "p99", held: "Aguantó", notHeld: "No aguantó" },
    labels: { clients: "Clientes", perSec: "/s", api: "API", api2: "API · instancia 2", busy: (k: number) => `${k} de ${L.concurrency} ocupadas`, queue: "Cola", of: "de", rejected: "Rechazadas", served: "Atendidas" },
    curve: {
      eyebrow: "La curva",
      title: `Hasta el 80${NB}% casi no se nota. *Después, sube de golpe.*`,
      lede: `Es la lección del nivel 1 y la razón de muchas caídas por carga. La línea es la espera en cola de un servicio como tu API: ${n(L.concurrency)} a la vez, ${n(L.serviceMs)} ms cada una.`,
      axisX: "Uso del servicio", axisY: "Espera media en cola",
      steps: [
        { title: "Con margen", tag: `50${NB}% de uso`, body: "La mitad del tiempo hay lugar libre. Casi ninguna solicitud espera." },
        { title: "El codo", tag: `80${NB}% de uso`, body: "La espera empieza a doblarse. Cada solicitud de más pesa más que la anterior." },
        { title: "Sin margen", tag: `95${NB}% de uso`, body: "Un pico pequeño y la cola ya no se vacía. Planear capacidad es dejar margen, no mirar promedios." },
        { title: `Más allá del 100${NB}%`, tag: `${n(L.rps)} contra ${n(capacity)}`, body: "Ninguna espera alcanza: la cola crece hasta su límite y el resto se rechaza. Es el nivel 1." },
      ],
      beyond: "sin límite",
      capacity: `${n(capacity)}/s`, load: `${n(L.rps)}/s`,
      note: "Curva de Erlang C, la fórmula contra la que se prueba el motor.",
    },
    inside: {
      eyebrow: "Qué hay adentro",
      title: `${brokenWords} diseños rotos. *Y un lienzo libre.*`,
      lede: "Cada uno empieza con una arquitectura que falla. Ninguno tiene una sola respuesta: la prueba es si la tuya aguanta.",
      tracks: [
        { key: "level", title: "Niveles", tag: `${count.level} niveles`, body: "Una idea cada uno, en orden: capacidad, caché, reintentos, colas, descarte de carga, autoescalado." },
        { key: "incident", title: "Incidentes reales", tag: `${count.incident} incidentes`, body: "Modelos simplificados de fallas que una empresa contó en público. Recibes el diseño como estaba ese día." },
        { key: "challenge", title: "Retos de entrevista", tag: `${count.challenge} retos`, body: "Las preguntas clásicas de diseño de sistemas, como diseños que puedes correr." },
        { key: "proposal", title: "La IA propuso esto", tag: `${count.proposal} ${count.proposal === 1 ? "propuesta" : "propuestas"}`, body: "Un asistente dibujó el diseño y lo explicó muy bien. Córrelo y encuentra lo que no vio." },
        { key: "sandbox", title: "Sandbox", tag: `${count.sandbox} plantillas`, body: "Parte de un diseño que funciona, sube el tráfico, rompe un componente y mira qué cede primero." },
      ] as const,
    },
    lab: {
      eyebrow: "El Lab",
      title: "Medido contra sistemas reales. *También cuando no coincide.*",
      lede: "Un simulador vale lo que valen sus respuestas. Cada experimento corre dos veces, en procesos reales y en el motor, y se publican los dos.",
      real: "Real", engine: "Motor", agrees: "Coincide", differs: "No coincide",
      steps: [
        { title: "Saturación de un servicio", agrees: v.satAgrees, body: v.satAgrees ? `El codo aparece a ${n(s.knee.real)} solicitudes por segundo y el quiebre a ${n(s.breaking.real)}, en el sistema real y en el motor.` : `El codo aparece a ${n(s.knee.real)} solicitudes por segundo en el sistema real y a ${n(s.knee.engine)} en el motor; el quiebre, a ${n(s.breaking.real)} y ${n(s.breaking.engine)}.` },
        { title: "Tormenta de reintentos", agrees: v.retryAgrees, body: v.retryAgrees ? "Cuatro políticas de reintento, de mejor a peor: el motor da el mismo orden que el sistema real y acierta cuáles se recuperan." : "Cuatro políticas de reintento, de mejor a peor: el motor no da el mismo orden que el sistema real." },
        { title: "PostgreSQL con más clientes", agrees: !v.miss, body: v.miss ? `Con ${v.miss.n} clientes el motor queda ${p(Math.abs(v.miss.errorPct), 1)} por ${v.miss.errorPct < 0 ? "debajo" : "encima"} de la base de datos real. El límite fijado antes de medir era ${p(v.tol)}. No se cumplió, y se queda publicado.` : `En los puntos reservados para probar, el motor queda dentro del ${p(v.tol)} fijado antes de medir.` },
      ],
      satAxis: "Solicitudes por segundo", satY: "p99 (ms)", knee: "codo", breaking: "quiebre",
      policies: { none: "Sin reintentos", budget: "Presupuesto de reintentos", backoff: "Backoff con jitter", immediate: "3 reintentos inmediatos" } as Record<string, string>,
      order: "De mejor a peor", recovers: "Se recupera", notRecovers: "No se recupera", tie: "empate",
      limit: `límite fijado antes: ${p(v.tol)}`,
      fitted: "Los puntos huecos se usaron para ajustar el modelo. También se publican, aunque se pasen del límite.",
      uslAxis: "Clientes", uslY: "Transacciones por segundo",
      link: "Ver el Lab completo",
      miss: v.miss,
    },
    close: {
      title: "Todo nivel empieza roto. *Arréglalo.*",
      text: `Crea tu cuenta gratis y abre el nivel 1: un API, ${n(L.rps)} solicitudes por segundo y una cola que se llena.`,
      primary: "Crear cuenta gratis",
      secondary: "Ya tengo cuenta",
    },
    foot: { note: "Los valores son ilustrativos: sirven para comparar, no para predecir.", model: "Qué modela la simulación", privacy: "Privacidad", lab: "Lab" },
  };
}

export type LandingText = ReturnType<typeof landingText>;
