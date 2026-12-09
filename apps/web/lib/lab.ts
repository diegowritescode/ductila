/* Text of the Lab page: the engine against a real system (R-03). The numbers come from @strukt/lab, never from here. */
import type { Locale } from "./i18n";

export interface LabText {
  title: string; metaDescription: string; lede: string;
  checkTitle: string; check: string;
  setupTitle: string; setup: string[];
  version: (engine: string, from: string, to: string, reps: number, seeds: number) => string;
  real: string; engine: string; agrees: string; differs: string;
  /** The same verdict, short, beside each experiment in the side column. */
  agreesShort: string; differsShort: string;
  saturation: {
    title: string; intro: string; load: string; served: string; chart: string;
    knee: (real: number | null, engine: number | null) => string; breaking: (real: number | null, engine: number | null) => string;
    error: (p50: string, p99: string) => string;
  };
  retry: {
    title: string; intro: string; policy: string; back: string; yes: string; no: string; recovery: string; never: string; dbCalls: string; chart: string;
    policies: Record<string, string>; order: (real: string, engine: string) => string; amplification: (real: string, engine: string) => string;
  };
  db: {
    title: string; intro: string; setup: string[]; clients: string; throughput: string; law: string; error: string; role: string; fitted: string; check: string; chart: string;
    fit: (alone: string, contention: string, coherency: string) => string;
    peak: (real: number, engine: number) => string;
    checks: (tolerance: number, worst: string, at: number) => string;
    engineVsLaw: (worst: string) => string;
    why: string; meaning: string;
    version: (engine: string, from: string, to: string, reps: number, postgres: string) => string;
  };
  theory: {
    title: string; intro: string; agrees: string; differs: string; load: string; formula: string; difference: string;
    families: Record<"mmc" | "md1" | "mmck" | "little", { name: string; measure: string }>;
    worst: (tolerance: number, worst: string, at: string) => string;
    meaning: string;
    version: (engine: string, seeds: number, sec: number) => string;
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
    real: "Real", engine: "Engine", agrees: "The engine agrees with the real system", differs: "The engine does not agree with the real system", agreesShort: "agrees", differsShort: "does not agree",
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
    db: {
      title: "A real database under more and more clients",
      intro: "In the engine, a database can lose throughput as more requests run together. The rule it uses is the Universal Scalability Law: with N requests in progress, each takes 1 + contention × (N − 1) + coherency × N × (N − 1) times its service time. This experiment asks whether a real database behaves like that.",
      setup: [
        "The real side is PostgreSQL in a container on two CPUs, with its data in memory. Nothing here is synthetic.",
        "The load is pgbench, the benchmark that ships with PostgreSQL, with its standard transaction: three updates, one select and one insert. It runs on two other CPUs.",
        "Each run has a fixed number of clients that send one transaction after another, without pause, for 15 seconds.",
        "The three parameters of the law are fitted on four of the seven levels. The other three are not used for the fit: they check the curve.",
        "The engine runs a database with those parameters and as many connections as clients, with more work than it can serve.",
      ],
      clients: "Clients", throughput: "Transactions per second", law: "Law", error: "Engine against real", role: "Used to", fitted: "fit", check: "check", chart: "Transactions per second against clients",
      fit: (alone, contention, coherency) => `Fitted parameters: ${alone} transactions per second with one client, contention ${contention}, coherency ${coherency}.`,
      peak: (r, e) => `Throughput is highest with ${r} clients in the real database and with ${e} in the engine.`,
      checks: (tol, worst, at) => `On the levels that were not used for the fit, the engine is off by up to ${worst} (with ${at} clients). The limit set for this experiment before running it was ${tol} %.`,
      engineVsLaw: (worst) => `The engine follows the law it was given: it differs from the formula by at most ${worst}. The gap is between the law and the database.`,
      why: "The law gets the shape: throughput rises, peaks and then falls as clients are added, and with many clients it matches the measurements closely. It misses the bend. This database scaled almost in a straight line up to four clients and then turned sharply; the law is a smooth curve with three parameters and cannot turn that fast. A fit on all seven levels still misses the level of four clients by about 20 %.",
      meaning: "What this means for a design in Ductila: contention and coherency show that a database stops scaling and can get worse with more connections, and roughly where. They do not tell you the throughput of your database at a given number of connections.",
      version: (engine, from, to, reps, postgres) => `Engine ${engine} · PostgreSQL ${postgres} · real runs of ${from === to ? from : `${from} to ${to}`} · ${reps} real runs per level · ranges show the lowest and the highest value.`,
    },
    theory: {
      title: "The engine against the formulas",
      intro: "For a few simple systems, queueing theory has exact answers. The engine is not written from them: it draws each arrival and each service time and follows every request. Where the formulas apply, its averages should land on them. Nothing real is measured here.",
      agrees: "The engine agrees with the formulas", differs: "The engine does not agree with the formulas",
      load: "Load", formula: "Formula", difference: "Difference",
      families: {
        mmc: { name: "10 slots, a random service time of 10 ms on average (M/M/c, Erlang C)", measure: "mean wait in the queue" },
        md1: { name: "1 slot, a service time of always 10 ms (M/D/1, Pollaczek-Khinchine)", measure: "mean wait in the queue" },
        mmck: { name: "10 slots and room for 10 in the queue (M/M/c/K)", measure: "share turned away" },
        little: { name: "Little's law, on the 10 slots", measure: "requests in the system on average, against arrivals per second times the time each one stays" },
      },
      worst: (tol, worst, at) => `The largest difference is ${worst} (${at}). The limit set before running it was ${tol} %.`,
      meaning: "What this shows: the engine's queues behave as queues do. What it does not show: these formulas hold only for one service with steady random arrivals. Retries, timeouts and what happens after a peak have no formula like these; that is what the experiments on a real system above are for.",
      version: (engine, seeds, sec) => `Engine ${engine} · ${seeds} seeds of ${sec} simulated seconds per row · the engine column shows the mean, and the lowest and the highest seed in brackets.`,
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
    dataLinks: { saturation: "Saturation", "retry-storm": "Retry storm", usl: "Database", theory: "Formulas" },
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
    real: "Real", engine: "Motor", agrees: "El motor coincide con el sistema real", differs: "El motor no coincide con el sistema real", agreesShort: "coincide", differsShort: "no coincide",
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
    db: {
      title: "Una base de datos real con cada vez más clientes",
      intro: "En el motor, una base de datos puede perder rendimiento cuando más solicitudes corren a la vez. La regla que usa es la Ley Universal de Escalabilidad: con N solicitudes en curso, cada una tarda 1 + contención × (N − 1) + coherencia × N × (N − 1) veces su tiempo de servicio. Este experimento pregunta si una base de datos real se comporta así.",
      setup: [
        "El lado real es PostgreSQL en un contenedor con dos CPU y los datos en memoria. Aquí nada es sintético.",
        "La carga es pgbench, el benchmark que viene con PostgreSQL, con su transacción estándar: tres updates, un select y un insert. Corre en otras dos CPU.",
        "Cada corrida tiene un número fijo de clientes que envían una transacción tras otra, sin pausa, durante 15 segundos.",
        "Los tres parámetros de la ley se ajustan con cuatro de los siete niveles. Los otros tres no se usan para el ajuste: comprueban la curva.",
        "El motor corre una base de datos con esos parámetros y tantas conexiones como clientes, con más trabajo del que puede atender.",
      ],
      clients: "Clientes", throughput: "Transacciones por segundo", law: "Ley", error: "Motor frente a real", role: "Se usa para", fitted: "ajustar", check: "comprobar", chart: "Transacciones por segundo según clientes",
      fit: (alone, contention, coherency) => `Parámetros ajustados: ${alone} transacciones por segundo con un cliente, contención ${contention}, coherencia ${coherency}.`,
      peak: (r, e) => `El rendimiento es máximo con ${r} clientes en la base de datos real y con ${e} en el motor.`,
      checks: (tol, worst, at) => `En los niveles que no se usaron para el ajuste, el motor se desvía hasta ${worst} (con ${at} clientes). El límite fijado para este experimento antes de correrlo era ${tol} %.`,
      engineVsLaw: (worst) => `El motor sigue la ley que recibió: difiere de la fórmula en ${worst} como máximo. La diferencia está entre la ley y la base de datos.`,
      why: "La ley acierta la forma: el rendimiento sube, llega a un máximo y luego baja al agregar clientes, y con muchos clientes coincide de cerca con lo medido. Falla en el codo. Esta base de datos escaló casi en línea recta hasta cuatro clientes y luego giró de golpe; la ley es una curva suave de tres parámetros y no puede girar tan rápido. Un ajuste con los siete niveles todavía falla el nivel de cuatro clientes en cerca de 20 %.",
      meaning: "Qué significa para un diseño en Ductila: contención y coherencia muestran que una base de datos deja de escalar y puede empeorar con más conexiones, y más o menos dónde. No te dicen el rendimiento de tu base de datos con un número dado de conexiones.",
      version: (engine, from, to, reps, postgres) => `Motor ${engine} · PostgreSQL ${postgres} · corridas reales del ${from === to ? from : `${from} al ${to}`} · ${reps} corridas reales por nivel · los rangos muestran el valor más bajo y el más alto.`,
    },
    theory: {
      title: "El motor contra las fórmulas",
      intro: "Para unos pocos sistemas simples, la teoría de colas tiene respuestas exactas. El motor no está escrito con ellas: sortea cada llegada y cada tiempo de servicio, y sigue cada solicitud. Donde las fórmulas aplican, sus promedios deberían caer encima. Aquí no se mide nada real.",
      agrees: "El motor coincide con las fórmulas", differs: "El motor no coincide con las fórmulas",
      load: "Carga", formula: "Fórmula", difference: "Diferencia",
      families: {
        mmc: { name: "10 cupos, un tiempo de servicio al azar de 10 ms en promedio (M/M/c, Erlang C)", measure: "espera media en la cola" },
        md1: { name: "1 cupo, un tiempo de servicio de 10 ms siempre (M/D/1, Pollaczek-Khinchine)", measure: "espera media en la cola" },
        mmck: { name: "10 cupos y espacio para 10 en la cola (M/M/c/K)", measure: "parte rechazada" },
        little: { name: "Ley de Little, en los 10 cupos", measure: "solicitudes en el sistema en promedio, contra llegadas por segundo por el tiempo que se queda cada una" },
      },
      worst: (tol, worst, at) => `La diferencia más grande es ${worst} (${at}). El límite fijado antes de correrlo era ${tol} %.`,
      meaning: "Qué muestra: las colas del motor se comportan como colas. Qué no muestra: estas fórmulas solo valen para un servicio con llegadas al azar y estables. Los reintentos, los timeouts y lo que pasa después de un pico no tienen una fórmula así; para eso están los experimentos con un sistema real de arriba.",
      version: (engine, seeds, sec) => `Motor ${engine} · ${seeds} semillas de ${sec} segundos simulados por fila · la columna del motor muestra el promedio, y entre paréntesis la semilla más baja y la más alta.`,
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
    dataLinks: { saturation: "Saturación", "retry-storm": "Tormenta de reintentos", usl: "Base de datos", theory: "Fórmulas" },
    back: "Volver a los niveles", footer: "Lab",
  },
};
