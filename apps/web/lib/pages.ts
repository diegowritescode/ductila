/* Long-form text of the public pages. Interface text is in i18n.ts. */
import type { Locale } from "./i18n";
import type { EventName } from "./telemetry";

/** `id` gives the section an anchor other pages link to, like the waitlist's form. */
interface Section { title: string; intro?: string; items: string[]; id?: string }

export interface PagesText {
  home: {
    metaTitle: string; metaDescription: string;
    howTitle: string; how: { title: string; text: string }[];
    honestTitle: string; honest: string; modelLink: string; labLink: string;
  };
  model: { title: string; metaDescription: string; lede: string; sections: Section[]; closing: string; back: string };
  privacy: {
    title: string; metaDescription: string; lede: string; sections: Section[];
    analyticsTitle: string; analyticsIntro: (months: number) => string;
    events: Record<EventName, { name: string; purpose: string }>;
    rightsTitle: string; rights: string; contact: string;
    /** Who is responsible for the data, field by field; each field shows only when the server sets it. */
    ownerTitle: string; ownerIntro: string;
    ownerFields: { name: string; city: string; address: string; phone: string; email: string };
    /** How a query and a claim are answered (Ley 1581, articles 14 to 16). */
    procedure: string[];
    effective: string;
  };
  footer: { model: string; privacy: string; note: string };
}

export const pages: Record<Locale, PagesText> = {
  en: {
    home: {
      metaTitle: "Ductila: design a software architecture and watch it under load",
      metaDescription: "Draw an architecture, run it under traffic and failures, and see where it breaks. Levels and real incidents on retries, queues, caches and autoscaling. In your browser, free.",
      howTitle: "How it works",
      how: [
        { title: "You get an architecture that fails", text: "A service that saturates, a retry storm, a cache that comes back empty. The first thing you see is the failure, as it happens." },
        { title: "You change the design", text: "Add a queue, a cache or a circuit breaker. Set timeouts, retries and capacity. Every level limits what you can spend." },
        { title: "You run it and compare", text: "The same traffic, second by second, against your design. Compare two designs on the same random numbers and see which one holds, and why." },
      ],
      honestTitle: "Made to compare, not to predict",
      honest: "The numbers are illustrative. A simulation shows how a design behaves and which of two designs is better under the same conditions. It does not tell you how many servers to buy.",
      modelLink: "What the simulation models, and what it leaves out",
      labLink: "The engine against a real system: the Lab",
    },
    model: {
      title: "What the simulation models",
      metaDescription: "What Ductila's simulation represents well, what it simplifies and what it leaves out: queues, timeouts, retries, circuit breakers, caches, autoscaling and failures.",
      lede: "Ductila runs your design as a discrete-event simulation: every request is followed through every component, one event at a time. This page says what that represents well, what it simplifies and what it leaves out.",
      sections: [
        {
          title: "How a run works",
          items: [
            "Requests arrive at random at the rate each traffic phase states. Each component takes a random time to serve one, drawn from the distribution you set (constant, exponential or log-normal).",
            "A run is deterministic. The same design, level and seed give exactly the same result on any computer and any browser. A shared replay carries a fingerprint, so whoever opens it can check they see the same run.",
            "Comparisons use the same random numbers for both designs: the same requests arrive at the same instants. The difference you see comes from the design, not from luck.",
            "A design is also run on variations of the traffic and of the service times. The result reads \"holds in 9 of 10 variations\", not a single yes or no.",
          ],
        },
        {
          title: "What it represents well",
          intro: "These mechanisms are modelled directly. The queueing behaviour is checked against the Erlang C formula: mean waiting time within 10 % at 80 % and 90 % load.",
          items: [
            "Saturation and queues: what happens as load approaches capacity, bounded queues and rejections.",
            "Timeouts and orphaned work: a caller that gives up while the server keeps working on the request.",
            "Retries with backoff, jitter and a retry budget, and the retry storms that appear without them.",
            "Circuit breakers that open on errors and close again.",
            "Bulkheads: a limit on the calls one component has in flight to another, so a slow dependency cannot take every slot of its caller.",
            "Load balancing: round robin, least connections and weighted random.",
            "Autoscaling by utilization, with the time a new instance takes to be ready.",
            "Caches and CDNs as a hit ratio, including a cache that comes back empty and has to warm up.",
            "Asynchronous work: queues, workers and backlog.",
            "Message redelivery: a message whose consumer fails or crashes is handed out again, up to a number of deliveries, and then goes to the dead letters. Poison messages fail on every delivery.",
            "Rate limits at a gateway, and an external dependency with an error rate.",
            "Failures you inject: a component that goes down and loses its work in flight, or one that becomes slow. In the sandbox, also a whole zone that is lost, or cut off from the rest so that calls across its border are never answered.",
          ],
        },
        {
          title: "What it simplifies",
          items: [
            "Service times come from a distribution you choose, not from measurements of your system.",
            "Traffic is a sequence of phases, each with a constant rate. There are no daily patterns or individual users.",
            "A cache is a hit ratio. Keys, sizes and eviction are not modelled.",
            "A database is a component with a concurrency limit, a service time and, if you set them, contention and coherency: the two terms of the Universal Scalability Law, which make queries slower the more of them run together. Queries, locks and indexes are not modelled. Against a real PostgreSQL the law gets the shape of the curve and misses its bend by about 20 %: see the Lab.",
            "Read replicas are copies with the capacity of the primary. A share of requests you choose are reads and go to the replicas; the rest stay on the primary. Replication lag, the cost of applying writes on a replica and a replica failing on its own are not modelled.",
            "A connection limit on a database is a limit on the requests it holds at once, served or waiting. One over the limit is rejected at once.",
            "Garbage collection is a pause of fixed length at a fixed interval, on each instance of a service or a worker, each on its own clock. Why a real process pauses, and how that changes with memory and load, is not modelled.",
            "An autoscaler follows one signal, utilization, with one delay.",
            "The real incidents are simplified models of the mechanism their source describes. Their numbers are illustrative, not the company's figures.",
            "The cost of a design, behind its stars, is capacity units, not money: each component weighs by its kind (a database copy as three servers, a cache or an entry point as half of one) times its capacity in the level's own unit. It compares designs; it does not price them.",
          ],
        },
        {
          title: "What it leaves out",
          items: [
            "The network: latency between components, bandwidth and packet loss. A partition is all or nothing, around one zone.",
            "Ordering of messages in queues, a delay before a redelivery and duplicate processing: a failed message goes back to the end of the queue at once.",
            "Data: consistency, replication lag and correctness.",
            "Memory and CPU contention inside a process.",
            "Regions and geography. A zone is only a set of components that fail together: it has no distance and no cost.",
            "Cost.",
          ],
        },
      ],
      closing: "For these reasons a result here is an argument about a design, not a capacity plan. Use it to understand a mechanism and to compare alternatives. Measure your real system before you size it.",
      back: "Back to the levels",
    },
    privacy: {
      title: "Privacy",
      metaDescription: "What data Ductila keeps, why, for how long, and how to say no to usage measurement.",
      lede: "Ductila works without an account and without being measured. This page says what is kept in each case.",
      sections: [
        {
          title: "Without an account",
          items: [
            "Your progress, your designs, your attempts at each level and the cases you have read are saved in this browser (local storage). They do not leave it while you have no account.",
            "A link you share contains the design inside the link itself. It is not stored on the server.",
            "The hosting provider keeps technical request logs, as any web server does.",
          ],
        },
        {
          title: "With an account",
          items: [
            "Your email address, to sign you in. With GitHub sign-in, also your GitHub name and avatar address.",
            "Your progress and the designs you run, so they follow you to another device. When you create the account or sign in, the progress this browser kept goes to it, with the design of each level. Signing out removes it from this browser.",
            "The replays you store to get a short link. Anyone with the link can open them.",
            "A session cookie, needed to keep you signed in. It is not used for anything else.",
            "Your designs and replays are used to give you the service and for nothing else.",
          ],
        },
        {
          title: "In the lessons study, only if you take part",
          intro: "A test reached only by a link we send to the people who take part, to decide how lessons are made. It asks for your consent and that you are 18 or older before it stores anything.",
          items: [
            "How much you have programmed, the version of the lesson you got, your answers, the last design you ran in its level, how many runs and hints it took, and how long each part took.",
            "Not your name, email, account, IP address or browser. At the end you get a code; send it to us and we delete your answers.",
            "The answers are deleted 12 months after the test, or sooner when the analysis is done, and are used for this study only.",
          ],
        },
        {
          id: "waitlist",
          title: "On the waitlist, only if you join",
          intro: "A page reached by links we share, to learn which way of describing Ductila interests people. It asks for your authorization and that you are 18 or older before it stores your email.",
          items: [
            "Your email, the language, which of the page's messages you saw and, when the link carries it, where the link was shared (the name of a community, for example). Also the date and the version of the authorization you accepted.",
            "What for: to tell you when the paid plan opens, to offer you its founder's price and early access to what is new, and to learn which message interests people most. It is not sold or shared with anyone, and it is not used for advertising.",
            "The page also counts how many times each message was shown, with no identifier, no cookie and nothing stored in your browser. That count is not personal data.",
            "Your email is deleted when you ask, or 24 months after you joined.",
          ],
        },
        {
          id: "refs",
          title: "Exercise links that say where they were shared",
          items: [
            "Some links we share to an exercise end in ?ref= and the name of a place, such as a community. From those links the site counts four steps: the exercise was opened, an account was made, a design was run, the exercise was solved.",
            "Each count keeps only the place, the step, the exercise, the language and the date. No identifier, no cookie and nothing tied to your account. While the tab is open, your browser remembers which steps it already counted, so none counts twice: that goes when the tab closes and is never sent. It is not personal data.",
          ],
        },
        {
          title: "Who processes the data",
          items: [
            "The site and its database run on a server Ductila rents from Hostinger, in the United States.",
            "GitHub, only if you choose to sign in with it.",
            "No advertising or third-party analytics service receives anything.",
          ],
        },
      ],
      analyticsTitle: "Usage measurement, only if you say yes",
      analyticsIntro: (months) => `If you accept, the site records the events below, with the scenario they happened in and a random identifier created in your browser. It records no design, no email, no account, no IP address and no browser description. Events are deleted after ${months} months. If you say no, nothing is sent and no identifier is created.`,
      events: {
        comparisonRun: { name: "A comparison was run", purpose: "It is the main number we watch: whether the product is used to compare designs." },
        scenarioCompleted: { name: "A scenario was solved", purpose: "To see which scenarios are too hard or unclear." },
        replayShared: { name: "A run was shared", purpose: "To see whether sharing is how people find the product." },
      },
      rightsTitle: "Your rights",
      rights: "You can ask to see, correct or delete your personal data, and withdraw your consent at any time. The button above deletes the usage events recorded from this browser. With an account, you can delete it yourself from its page (\"Your account\" in the account menu): your email, your progress, your designs and your replays are deleted at once.",
      contact: "Write to:",
      ownerTitle: "Who is responsible for your data",
      ownerIntro: "The controller of the personal data Ductila keeps, under Colombia's Ley 1581 of 2012:",
      ownerFields: { name: "Name", city: "Domicile", address: "Address", phone: "Phone", email: "Email" },
      procedure: [
        "Queries, to know what data of yours we keep and how we use it: we answer within 10 business days. If we cannot, we tell you why and answer within 5 more business days.",
        "Claims, to correct, update or delete your data, or to withdraw your authorization: write your name or email, what you ask for and why. We answer within 15 business days, or within 8 more if we tell you why first.",
        "If you are not satisfied after that, you can go to Colombia's Superintendencia de Industria y Comercio.",
      ],
      effective: "This policy applies from 7 December 2026.",
    },
    footer: { model: "What the simulation models", privacy: "Privacy", note: "Values are illustrative: use them to compare, not to predict." },
  },
  es: {
    home: {
      metaTitle: "Ductila: diseña una arquitectura de software y mírala bajo carga",
      metaDescription: "Dibuja una arquitectura, córrela con tráfico y fallas, y mira dónde se rompe. Niveles e incidentes reales sobre reintentos, colas, cachés y autoescalado. En tu navegador, gratis.",
      howTitle: "Cómo funciona",
      how: [
        { title: "Recibes una arquitectura que falla", text: "Un servicio que se satura, una tormenta de reintentos, un caché que vuelve vacío. Lo primero que ves es la falla, mientras ocurre." },
        { title: "Cambias el diseño", text: "Agrega una cola, un caché o un circuit breaker. Ajusta timeouts, reintentos y capacidad. Cada nivel limita lo que puedes gastar." },
        { title: "Lo corres y comparas", text: "El mismo tráfico, segundo a segundo, contra tu diseño. Compara dos diseños con los mismos números aleatorios y mira cuál aguanta, y por qué." },
      ],
      honestTitle: "Sirve para comparar, no para predecir",
      honest: "Los valores son ilustrativos. Una simulación muestra cómo se comporta un diseño y cuál de dos diseños es mejor en las mismas condiciones. No te dice cuántos servidores comprar.",
      modelLink: "Qué modela la simulación y qué deja por fuera",
      labLink: "El motor frente a un sistema real: el Lab",
    },
    model: {
      title: "Qué modela la simulación",
      metaDescription: "Qué representa bien la simulación de Ductila, qué simplifica y qué deja por fuera: colas, timeouts, reintentos, circuit breakers, cachés, autoescalado y fallas.",
      lede: "Ductila corre tu diseño como una simulación de eventos discretos: sigue cada solicitud por cada componente, un evento a la vez. Esta página dice qué representa bien, qué simplifica y qué deja por fuera.",
      sections: [
        {
          title: "Cómo funciona una corrida",
          items: [
            "Las solicitudes llegan al azar, a la tasa que indica cada fase de tráfico. Cada componente tarda un tiempo aleatorio en atender una, tomado de la distribución que elijas (constante, exponencial o log-normal).",
            "Una corrida es determinista. El mismo diseño, nivel y semilla dan exactamente el mismo resultado en cualquier computador y navegador. Un replay compartido lleva una huella, así quien lo abre puede comprobar que ve la misma corrida.",
            "Las comparaciones usan los mismos números aleatorios para los dos diseños: las mismas solicitudes llegan en los mismos instantes. La diferencia que ves viene del diseño, no de la suerte.",
            "Un diseño también se corre con variaciones del tráfico y de los tiempos de servicio. El resultado dice \"aguanta en 9 de 10 variaciones\", no un solo sí o no.",
          ],
        },
        {
          title: "Qué representa bien",
          intro: "Estos mecanismos se modelan directamente. El comportamiento de las colas se comprueba contra la fórmula de Erlang C: el tiempo medio de espera queda dentro del 10 % con 80 % y 90 % de carga.",
          items: [
            "Saturación y colas: qué pasa cuando la carga se acerca a la capacidad, colas con límite y rechazos.",
            "Timeouts y trabajo huérfano: quien llama se rinde mientras el servidor sigue trabajando en la solicitud.",
            "Reintentos con backoff, jitter y presupuesto de reintentos, y las tormentas de reintentos que aparecen sin ellos.",
            "Circuit breakers que se abren con los errores y se vuelven a cerrar.",
            "Bulkheads: un límite a las llamadas que un componente tiene en curso hacia otro, para que una dependencia lenta no ocupe todos los cupos de quien la llama.",
            "Balanceo de carga: round robin, menos conexiones y aleatorio ponderado.",
            "Autoescalado por utilización, con el tiempo que tarda una instancia nueva en estar lista.",
            "Cachés y CDN como una tasa de aciertos, incluido un caché que vuelve vacío y tiene que calentarse.",
            "Trabajo asíncrono: colas, workers y trabajo acumulado.",
            "Reentrega de mensajes: un mensaje cuyo consumidor falla o se cae se entrega de nuevo, hasta un número de entregas, y después va a mensajes muertos. Los mensajes envenenados fallan en cada entrega.",
            "Límites de tasa en un gateway y una dependencia externa con tasa de error.",
            "Fallas que tú inyectas: un componente que se cae y pierde el trabajo en curso, o uno que se vuelve lento. En el sandbox, también una zona entera que se pierde, o que queda aislada del resto, de modo que las llamadas que cruzan su borde nunca reciben respuesta.",
          ],
        },
        {
          title: "Qué simplifica",
          items: [
            "Los tiempos de servicio salen de una distribución que eliges, no de mediciones de tu sistema.",
            "El tráfico es una secuencia de fases, cada una con tasa constante. No hay patrones diarios ni usuarios individuales.",
            "Un caché es una tasa de aciertos. No se modelan claves, tamaños ni expulsión.",
            "Una base de datos es un componente con límite de concurrencia, tiempo de servicio y, si los configuras, contención y coherencia: los dos términos de la Ley Universal de Escalabilidad, que hacen las consultas más lentas cuantas más corren a la vez. No se modelan consultas, bloqueos ni índices. Frente a un PostgreSQL real la ley acierta la forma de la curva y falla su codo en cerca de 20 %: mira el Lab.",
            "Las réplicas de lectura son copias con la capacidad de la primaria. Una proporción de solicitudes que tú eliges son lecturas y van a las réplicas; el resto se queda en la primaria. No se modelan el retraso de replicación, el costo de aplicar escrituras en una réplica ni la falla de una réplica sola.",
            "El límite de conexiones de una base de datos es un límite a las solicitudes que tiene a la vez, atendidas o en espera. Una por encima del límite se rechaza de inmediato.",
            "La recolección de basura es una pausa de duración fija a intervalo fijo, en cada instancia de un servicio o un worker, cada una con su propio reloj. No se modela por qué se pausa un proceso real ni cómo cambia eso con la memoria y la carga.",
            "Un autoescalador sigue una sola señal, la utilización, con una sola demora.",
            "Los incidentes reales son modelos simplificados del mecanismo que describe su fuente. Sus números son ilustrativos, no las cifras de la empresa.",
            "El costo de un diseño, detrás de sus estrellas, son unidades de capacidad, no dinero: cada componente pesa según su tipo (una copia de la base de datos como tres servidores, un caché o una entrada como medio) por su capacidad en la unidad del propio nivel. Sirve para comparar diseños, no para ponerles precio.",
          ],
        },
        {
          title: "Qué deja por fuera",
          items: [
            "La red: latencia entre componentes, ancho de banda y pérdida de paquetes. Una partición es todo o nada, alrededor de una zona.",
            "El orden de los mensajes en las colas, la espera antes de una reentrega y el procesamiento duplicado: un mensaje que falla vuelve de inmediato al final de la cola.",
            "Los datos: consistencia, retraso de replicación y corrección.",
            "Memoria y contención de CPU dentro de un proceso.",
            "Regiones y geografía. Una zona es solo un conjunto de componentes que fallan juntos: no tiene distancia ni costo.",
            "El costo.",
          ],
        },
      ],
      closing: "Por eso un resultado aquí es un argumento sobre un diseño, no un plan de capacidad. Úsalo para entender un mecanismo y comparar alternativas. Mide tu sistema real antes de dimensionarlo.",
      back: "Volver a los niveles",
    },
    privacy: {
      title: "Privacidad",
      metaDescription: "Qué datos guarda Ductila, para qué, por cuánto tiempo, y cómo decir que no a la medición de uso.",
      lede: "Ductila funciona sin cuenta y sin que te midan. Esta página dice qué se guarda en cada caso.",
      sections: [
        {
          title: "Sin cuenta",
          items: [
            "Tu progreso, tus diseños, tus intentos en cada nivel y los casos que ya leíste se guardan en este navegador (almacenamiento local). No salen de él mientras no tengas cuenta.",
            "Un link que compartes lleva el diseño dentro del propio link. No se guarda en el servidor.",
            "El proveedor de alojamiento guarda registros técnicos de las solicitudes, como cualquier servidor web.",
          ],
        },
        {
          title: "Con cuenta",
          items: [
            "Tu correo, para que puedas entrar. Si entras con GitHub, también tu nombre de GitHub y la dirección de tu avatar.",
            "Tu progreso y los diseños que corres, para que te sigan a otro dispositivo. Al crear la cuenta o entrar, el progreso que guardaba este navegador pasa a ella, con el diseño de cada nivel. Al salir, se borra de este navegador.",
            "Los replays que guardas para tener un link corto. Cualquiera que tenga el link puede abrirlos.",
            "Una cookie de sesión, necesaria para mantenerte dentro. No se usa para nada más.",
            "Tus diseños y replays se usan para prestarte el servicio y para nada más.",
          ],
        },
        {
          title: "En el estudio de las lecciones, solo si participas",
          intro: "Una prueba a la que solo se llega con un link que enviamos a quienes participan, para decidir cómo se hacen las lecciones. Pide tu consentimiento y que tengas 18 años o más antes de guardar nada.",
          items: [
            "Cuánto has programado, la versión de la lección que te tocó, tus respuestas, el último diseño que corriste en su nivel, cuántas corridas y pistas te tomó, y cuánto tardó cada parte.",
            "No tu nombre, correo, cuenta, dirección IP ni navegador. Al final recibes un código; envíanoslo y borramos tus respuestas.",
            "Las respuestas se borran 12 meses después de la prueba, o antes si el análisis termina, y solo se usan para este estudio.",
          ],
        },
        {
          id: "waitlist",
          title: "En la lista de espera, solo si te apuntas",
          intro: "Una página a la que se llega por links que compartimos, para saber qué forma de contar Ductila le interesa a la gente. Pide tu autorización y que tengas 18 años o más antes de guardar tu correo.",
          items: [
            "Tu correo, el idioma, cuál de los mensajes de la página viste y, si el link lo trae, dónde se compartió (por ejemplo, el nombre de una comunidad). También la fecha y la versión de la autorización que aceptaste.",
            "Para qué: avisarte cuando abra el plan de pago, ofrecerte su precio de fundador y acceso anticipado a lo nuevo, y saber qué mensaje le interesa más a la gente. No se vende ni se comparte con nadie, y no se usa para publicidad.",
            "La página también cuenta cuántas veces se mostró cada mensaje, sin identificador, sin cookie y sin guardar nada en tu navegador. Ese conteo no es un dato personal.",
            "Tu correo se borra cuando lo pidas, o 24 meses después de apuntarte.",
          ],
        },
        {
          id: "refs",
          title: "Links a un ejercicio que dicen dónde se compartieron",
          items: [
            "Algunos links que compartimos a un ejercicio terminan en ?ref= y el nombre de un lugar, por ejemplo una comunidad. Desde esos links el sitio cuenta cuatro pasos: se abrió el ejercicio, se creó una cuenta, se corrió un diseño, se resolvió el ejercicio.",
            "Cada conteo guarda solo el lugar, el paso, el ejercicio, el idioma y la fecha. Sin identificador, sin cookie y sin relación con tu cuenta. Mientras la pestaña está abierta, tu navegador recuerda qué pasos ya contó, para no contar ninguno dos veces: eso se borra al cerrar la pestaña y nunca se envía. No es un dato personal.",
          ],
        },
        {
          title: "Quién trata los datos",
          items: [
            "El sitio y su base de datos corren en un servidor que Ductila alquila a Hostinger, en Estados Unidos.",
            "GitHub, solo si eliges entrar con GitHub.",
            "Ningún servicio de publicidad ni de analítica de terceros recibe nada.",
          ],
        },
      ],
      analyticsTitle: "Medición de uso, solo si dices que sí",
      analyticsIntro: (months) => `Si aceptas, el sitio registra los eventos de abajo, con el escenario en que ocurrieron y un identificador aleatorio creado en tu navegador. No registra diseños, correo, cuenta, dirección IP ni descripción del navegador. Los eventos se borran a los ${months} meses. Si dices que no, no se envía nada y no se crea ningún identificador.`,
      events: {
        comparisonRun: { name: "Se corrió una comparación", purpose: "Es el número principal que miramos: si el producto se usa para comparar diseños." },
        scenarioCompleted: { name: "Se resolvió un escenario", purpose: "Para ver qué escenarios son demasiado difíciles o poco claros." },
        replayShared: { name: "Se compartió una corrida", purpose: "Para ver si compartir es la forma en que la gente encuentra el producto." },
      },
      rightsTitle: "Tus derechos",
      rights: "Puedes pedir conocer, corregir o borrar tus datos personales, y retirar tu consentimiento cuando quieras. El botón de arriba borra los eventos de uso registrados desde este navegador. Si tienes cuenta, puedes borrarla tú desde su página (\"Tu cuenta\" en el menú de la cuenta): tu correo, tu progreso, tus diseños y tus replays se borran de una vez.",
      contact: "Escribe a:",
      ownerTitle: "Quién es responsable de tus datos",
      ownerIntro: "El responsable del tratamiento de los datos personales que guarda Ductila, según la Ley 1581 de 2012:",
      ownerFields: { name: "Nombre", city: "Domicilio", address: "Dirección", phone: "Teléfono", email: "Correo" },
      procedure: [
        "Consultas, para saber qué datos tuyos guardamos y cómo los usamos: te respondemos en máximo 10 días hábiles. Si no alcanzamos, te decimos por qué y respondemos en máximo 5 días hábiles más.",
        "Reclamos, para corregir, actualizar o borrar tus datos, o retirar tu autorización: escribe tu nombre o tu correo, qué pides y por qué. Te respondemos en máximo 15 días hábiles, o en 8 días hábiles más si antes te decimos por qué.",
        "Si después de eso no quedas conforme, puedes acudir a la Superintendencia de Industria y Comercio.",
      ],
      effective: "Esta política rige desde el 7 de diciembre de 2026.",
    },
    footer: { model: "Qué modela la simulación", privacy: "Privacidad", note: "Los valores son ilustrativos: sirven para comparar, no para predecir." },
  },
};
