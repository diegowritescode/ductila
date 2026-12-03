/* Text of the Lab page: the engine against a real system (R-03). The numbers come from @strukt/lab, never from here. */
import type { Locale } from "./i18n";

export interface LabText {
  title: string; metaDescription: string; lede: string;
  checkTitle: string; check: string;
  setupTitle: string; setup: string[];
  version: (engine: string, from: string, to: string, reps: number, seeds: number) => string;
  real: string; engine: string; agrees: string; differs: string;
  saturation: {
    title: string; intro: string; load: string; served: string; chart: string;
    knee: (real: number | null, engine: number | null) => string; breaking: (real: number | null, engine: number | null) => string;
    error: (p50: string, p99: string) => string;
  };
  retry: {
    title: string; intro: string; policy: string; back: string; yes: string; no: string; recovery: string; never: string; dbCalls: string; chart: string;
    policies: Record<string, string>; order: (real: string, engine: string) => string; amplification: (real: string, engine: string) => string;
  };
  limitsTitle: string; limits: string[];
  lessonTitle: string; lesson: string;
  dataTitle: string; data: string; dataLinks: Record<string, string>;
  back: string; footer: string;
}

export const lab: Record<Locale, LabText> = {
  en: {
    title: "Lab: the engine against a real system",
    metaDescription: "The same experiment run twice: on real processes exchanging real HTTP requests, and on the Ductila engine with the same parameters. Both results, published.",
    lede: "A simulator is worth what its answers are worth. Here each experiment runs twice: on real processes that exchange real HTTP requests, and on the engine, with the same parameters. Both results are published, whether they agree or not.",
    checkTitle: "What is checked",
    check: "Ductila is made to compare designs. So the first question is about order: does the engine rank the alternatives as the real system does, and does it agree on which ones recover? The error in milliseconds comes second, and is shown as a range.",
    setupTitle: "The real system",
    setup: [
      "Each component is a Node process in its own container, on its own CPU. They talk HTTP over the container network.",
      "A component has a fixed number of slots and a bounded queue. It refuses a request when the queue is full, and it keeps working on a request after the caller stopped waiting.",
      "The load generator is open loop: requests arrive at random at the set rate, and do not slow down when the system does.",
      "What is synthetic: the service time. It is a timed wait drawn from a lognormal distribution, not a real database query.",
      "The engine receives exactly the same parameters, from the same file.",
    ],
    version: (engine, from, to, reps, seeds) => `Engine ${engine} · real runs of ${from === to ? from : `${from} to ${to}`} · ${reps} real runs and ${seeds} engine seeds per row · ranges show the lowest and the highest value.`,
    real: "Real", engine: "Engine", agrees: "The engine agrees with the real system", differs: "The engine does not agree with the real system",
    saturation: {
      title: "Saturation of one service",
      intro: "One service with 20 slots of 50 ms can serve 400 requests per second. It receives a constant load for 30 seconds, from 30 % to 110 % of that. The client waits one second and does not retry.",
      load: "Load (requests/s)", served: "Served", chart: "Median latency (p50) against load",
      knee: (r, e) => `The latency curve bends at ${r ?? "–"} requests per second in the real system and at ${e ?? "–"} in the engine (first load where p50 is 1.5 times the p50 at the lowest load).`,
      breaking: (r, e) => `Requests start to fail at ${r ?? "–"} requests per second in the real system and at ${e ?? "–"} in the engine (first load with less than 99 % served).`,
      error: (p50, p99) => `Across the loads, the engine's p50 differs from the real one by ${p50}, and its p99 by ${p99}.`,
    },
    retry: {
      title: "Retry storm",
      intro: "A database at 70 % of its capacity takes ten seconds at 150 %, then the traffic goes back to normal. The client and the API in front of the database retry by the same policy. The question is which policies let the system come back.",
      policy: "Retry policy", back: "Comes back", yes: "Yes", no: "No", recovery: "Seconds to recover", never: "never", dbCalls: "Calls to the database", chart: "Served per second",
      policies: { none: "No retries", immediate: "3 immediate retries", backoff: "Backoff with jitter", budget: "Backoff + 10 % retry budget" },
      order: (r, e) => `Order, best first. Real: ${r}. Engine: ${e}.`,
      amplification: (r, e) => `With immediate retries the same client traffic becomes ${r} times more calls to the database than without retries in the real system, and ${e} times in the engine.`,
    },
    limitsTitle: "Limits of this evidence",
    limits: [
      "One machine: the containers share its hardware and its local network.",
      "The service time is synthetic. There is no real database, no garbage collection that matters and no lock contention.",
      "Few repetitions. A load exactly at capacity is the noisiest point on both sides.",
      "The bench has its own noise. In one saturation run at 200 requests per second the load generator stalled for 0.4 seconds; that run is the high p99 in its row. It is kept, not removed.",
      "Two of the five experiments planned. A synchronous chain, a queue that absorbs a peak and a cache that goes down are still to come.",
      "A match here says the engine reproduces these mechanisms. It does not make the engine a capacity plan for your system.",
    ],
    lessonTitle: "A first round that misled",
    lesson: "In an earlier round of the retry storm, the real system seemed to recover by itself with backoff, and the engine said it would not. The per-second counters showed why: the bench closed a socket on every timeout and the machine ran out of TCP ports, so calls failed before reaching the database and its queue emptied. That is a real production failure, and the engine does not model it. With the bench corrected, both sides agreed. Without the counters the conclusion would have been that the engine was wrong.",
    dataTitle: "The data",
    data: "The summary behind every number on this page, as JSON:",
    dataLinks: { saturation: "Saturation", "retry-storm": "Retry storm" },
    back: "Back to the levels", footer: "Lab",
  },
  es: {
    title: "Lab: el motor frente a un sistema real",
    metaDescription: "El mismo experimento corrido dos veces: en procesos reales que intercambian solicitudes HTTP reales, y en el motor de Ductila con los mismos parámetros. Los dos resultados, publicados.",
    lede: "Un simulador vale lo que valen sus respuestas. Aquí cada experimento corre dos veces: en procesos reales que intercambian solicitudes HTTP reales, y en el motor, con los mismos parámetros. Se publican los dos resultados, coincidan o no.",
    checkTitle: "Qué se comprueba",
    check: "Ductila está hecho para comparar diseños. Por eso la primera pregunta es de orden: ¿el motor ordena las alternativas igual que el sistema real, y coincide en cuáles se recuperan? El error en milisegundos va después, y se muestra como rango.",
    setupTitle: "El sistema real",
    setup: [
      "Cada componente es un proceso de Node en su propio contenedor, con su propia CPU. Se comunican por HTTP sobre la red de contenedores.",
      "Un componente tiene un número fijo de cupos y una cola con límite. Rechaza una solicitud cuando la cola está llena, y sigue trabajando en una solicitud aunque quien llamó ya no espere.",
      "El generador de carga es de lazo abierto: las solicitudes llegan al azar a la tasa fijada, y no se frenan cuando el sistema se frena.",
      "Lo sintético: el tiempo de servicio. Es una espera cronometrada que sale de una distribución lognormal, no una consulta real a una base de datos.",
      "El motor recibe exactamente los mismos parámetros, del mismo archivo.",
    ],
    version: (engine, from, to, reps, seeds) => `Motor ${engine} · corridas reales del ${from === to ? from : `${from} al ${to}`} · ${reps} corridas reales y ${seeds} semillas del motor por fila · los rangos muestran el valor más bajo y el más alto.`,
    real: "Real", engine: "Motor", agrees: "El motor coincide con el sistema real", differs: "El motor no coincide con el sistema real",
    saturation: {
      title: "Saturación de un servicio",
      intro: "Un servicio con 20 cupos de 50 ms puede atender 400 solicitudes por segundo. Recibe una carga constante durante 30 segundos, del 30 % al 110 % de eso. El cliente espera un segundo y no reintenta.",
      load: "Carga (solicitudes/s)", served: "Atendidas", chart: "Latencia mediana (p50) según la carga",
      knee: (r, e) => `La curva de latencia se dobla a ${r ?? "–"} solicitudes por segundo en el sistema real y a ${e ?? "–"} en el motor (primera carga en que el p50 es 1,5 veces el p50 de la carga más baja).`,
      breaking: (r, e) => `Las solicitudes empiezan a fallar a ${r ?? "–"} solicitudes por segundo en el sistema real y a ${e ?? "–"} en el motor (primera carga con menos del 99 % atendido).`,
      error: (p50, p99) => `Entre todas las cargas, el p50 del motor difiere del real en ${p50}, y su p99 en ${p99}.`,
    },
    retry: {
      title: "Tormenta de reintentos",
      intro: "Una base de datos al 70 % de su capacidad recibe diez segundos al 150 %, y luego el tráfico vuelve a lo normal. El cliente y la API que está frente a la base de datos reintentan con la misma política. La pregunta es qué políticas dejan que el sistema vuelva.",
      policy: "Política de reintentos", back: "Vuelve", yes: "Sí", no: "No", recovery: "Segundos para recuperarse", never: "nunca", dbCalls: "Llamadas a la base de datos", chart: "Atendidas por segundo",
      policies: { none: "Sin reintentos", immediate: "3 reintentos inmediatos", backoff: "Backoff con jitter", budget: "Backoff + presupuesto de reintentos del 10 %" },
      order: (r, e) => `Orden, de mejor a peor. Real: ${r}. Motor: ${e}.`,
      amplification: (r, e) => `Con reintentos inmediatos, el mismo tráfico de clientes se vuelve ${r} veces más llamadas a la base de datos que sin reintentos en el sistema real, y ${e} veces en el motor.`,
    },
    limitsTitle: "Límites de esta evidencia",
    limits: [
      "Una sola máquina: los contenedores comparten su hardware y su red local.",
      "El tiempo de servicio es sintético. No hay base de datos real, ni recolección de basura que pese, ni contención de bloqueos.",
      "Pocas repeticiones. Una carga exactamente igual a la capacidad es el punto más ruidoso en los dos lados.",
      "El banco tiene su propio ruido. En una corrida de saturación a 200 solicitudes por segundo el generador de carga se detuvo 0,4 segundos; esa corrida es el p99 alto de su fila. Se conserva, no se quita.",
      "Dos de los cinco experimentos previstos. Faltan una cadena síncrona, una cola que absorbe un pico y una caché que se cae.",
      "Coincidir aquí dice que el motor reproduce estos mecanismos. No convierte al motor en un plan de capacidad para tu sistema.",
    ],
    lessonTitle: "Una primera ronda que engañó",
    lesson: "En una ronda anterior de la tormenta de reintentos, el sistema real parecía recuperarse solo con backoff, y el motor decía que no. Los contadores por segundo mostraron la causa: el banco cerraba un socket en cada timeout y la máquina se quedó sin puertos TCP, así que las llamadas fallaban antes de llegar a la base de datos y su cola se vaciaba. Es una falla real de producción, y el motor no la modela. Con el banco corregido, los dos lados coincidieron. Sin los contadores, la conclusión habría sido que el motor estaba mal.",
    dataTitle: "Los datos",
    data: "El resumen que respalda cada número de esta página, en JSON:",
    dataLinks: { saturation: "Saturación", "retry-storm": "Tormenta de reintentos" },
    back: "Volver a los niveles", footer: "Lab",
  },
};
