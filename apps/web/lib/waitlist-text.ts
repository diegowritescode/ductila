/* The words of the waitlist page (ADR-026): its four messages and its form, in each language. */
import type { Locale } from "./i18n";
import type { Variant } from "./waitlist";

export interface WaitlistMessage { eyebrow: string; title: string; lede: string; points: [string, string, string] }

export interface WaitlistText {
  /** The page's title in search results and tabs; the page itself is never indexed. */
  meta: { title: string; description: string };
  messages: Record<Variant, WaitlistMessage>;
  form: {
    title: string; text: string; email: string; consent: string; privacy: string; submit: string; sending: string;
    doneTitle: string; done: string; tryNow: string;
    errors: { email: string; consent: string; busy: string; other: string };
    unavailable: string;
  };
}

export const waitlistText: Record<Locale, WaitlistText> = {
  en: {
    meta: { title: "Join the waitlist", description: "Architecture exercises graded by running your design. Join the list to hear when the paid plan opens, with a founder's price." },
    messages: {
      judge: {
        eyebrow: "An architecture judge",
        title: "Design the system. The judge runs it and tells you whether it holds.",
        lede: "Architecture exercises graded by running your design under load. Every attempt says whether it passes, how much room it has left and where it broke first.",
        points: [
          "Graded on behaviour, not on boxes ticked.",
          "It explains why it failed: what filled up, when, and what fell after it.",
          "No passing by luck: your design has to hold across several variations of the traffic.",
        ],
      },
      incidents: {
        eyebrow: "Real outages, told in detail",
        title: "Fix the outages that took down Slack, Heroku and Square.",
        lede: "Every incident opens with its case: what was at stake, what the team saw and in what order. Then you replay it and look for the design that would have held.",
        points: [
          "Only what the public postmortems say, with the source cited.",
          "You watch the run second by second, up to the point where it breaks.",
          "It says what the model simplifies, so you know what is close to reality and what is not.",
        ],
      },
      simplest: {
        eyebrow: "Architecture without overdesign",
        title: "Find the simplest design that holds.",
        lede: "More servers do not always fix anything. Design, run the traffic, and see whether your design passes, what it costs and how much margin it has left.",
        points: [
          "Every component costs something: the judge favours the design that passes with less.",
          "You see where there is too much and where there is too little, component by component.",
          "From caches to queues, you learn what each piece is for by breaking it.",
        ],
      },
      interview: {
        eyebrow: "For the system design interview",
        title: "Prepare your system design round by running what you draw.",
        lede: "In the interview you draw boxes and arrows, and nobody tells you whether they would hold. Here you run them: you practise the same topics and see what happens to your design when the traffic arrives.",
        points: [
          "Load balancers, caches, queues, retries and failures, in short exercises.",
          "A clear verdict on every attempt, with what failed and why.",
          "Written in Spanish first, with the English terms you will be asked about.",
        ],
      },
    },
    form: {
      title: "Join the waitlist",
      text: "The exercises are open and free. Join to hear when the paid plan opens: whoever joins first gets a founder's price.",
      email: "Your email",
      consent: "I allow Ductila to keep my email to tell me when the paid plan opens, to offer me its founder's price and early access to what is new. I am 18 or older, and I can ask for it to be deleted at any time.",
      privacy: "How your data is handled",
      submit: "Join",
      sending: "Sending…",
      doneTitle: "Done, you are on the list.",
      done: "We will write to that address when the paid plan opens. If you change your mind, write to us and we will delete it.",
      tryNow: "Meanwhile, read the Square case and try the incident",
      errors: {
        email: "Write a valid email address.",
        consent: "To join, tick the authorization.",
        busy: "Too many requests right now. Try again in a few minutes.",
        other: "It could not be saved. Try again in a moment.",
      },
      unavailable: "The list is closed on this copy of the site.",
    },
  },
  es: {
    meta: { title: "Lista de espera", description: "Ejercicios de arquitectura que se califican corriendo tu diseño. Apúntate para saber cuándo abre el plan de pago, con precio de fundador." },
    messages: {
      judge: {
        eyebrow: "Juez de arquitectura, en español",
        title: "Diseña el sistema. El juez lo corre y te dice si aguanta.",
        lede: "Ejercicios de arquitectura que se califican corriendo tu diseño bajo carga. Cada intento dice si pasa, cuánto le sobra y dónde se rompió primero.",
        points: [
          "Califica por comportamiento, no por casillas marcadas.",
          "Te explica por qué falló: qué se llenó, cuándo y qué cayó después.",
          "No pasas por suerte: tu diseño tiene que aguantar en varias variaciones del tráfico.",
        ],
      },
      incidents: {
        eyebrow: "Caídas reales, contadas en detalle",
        title: "Arregla las caídas que tumbaron a Slack, Heroku y Square.",
        lede: "Cada incidente empieza con el caso: qué estaba en juego, qué vio el equipo y en qué orden. Después lo reproduces y buscas el diseño que lo habría aguantado.",
        points: [
          "Solo lo que dicen los informes públicos, con la fuente citada.",
          "Ves la corrida segundo a segundo, hasta el punto donde se rompe.",
          "Te dice qué simplifica el modelo, para que sepas qué se parece a la realidad y qué no.",
        ],
      },
      simplest: {
        eyebrow: "Arquitectura sin sobrediseño",
        title: "Encuentra el diseño más simple que aguanta.",
        lede: "Más servidores no siempre arreglan nada. Diseña, corre el tráfico y mira si tu diseño pasa, cuánto cuesta y cuánto margen le queda.",
        points: [
          "Cada componente cuesta: el juez premia el diseño que pasa con menos.",
          "Ves dónde sobra y dónde falta, componente por componente.",
          "Del caché a la cola, aprendes para qué sirve cada pieza rompiéndola.",
        ],
      },
      interview: {
        eyebrow: "Para la entrevista de diseño de sistemas",
        title: "Prepara tu ronda de diseño de sistemas corriendo lo que dibujas.",
        lede: "En la entrevista dibujas cajas y flechas, y nadie te dice si aguantarían. Aquí las corres: practicas los mismos temas y ves qué le pasa a tu diseño cuando llega el tráfico.",
        points: [
          "Balanceadores, cachés, colas, reintentos y fallas, en ejercicios cortos.",
          "Un veredicto claro en cada intento, con lo que falló y por qué.",
          "En español, con los términos en inglés que te van a preguntar.",
        ],
      },
    },
    form: {
      title: "Apúntate a la lista de espera",
      text: "Los ejercicios ya están abiertos y son gratis. Apúntate para saber cuándo abre el plan de pago: quien se apunta primero tiene precio de fundador.",
      email: "Tu correo",
      consent: "Autorizo a Ductila a guardar mi correo para avisarme cuando abra el plan de pago, ofrecerme su precio de fundador y acceso anticipado a lo nuevo. Tengo 18 años o más y puedo pedir que lo borren cuando quiera.",
      privacy: "Cómo se tratan tus datos",
      submit: "Apúntame",
      sending: "Enviando…",
      doneTitle: "Listo, estás en la lista.",
      done: "Te escribimos a ese correo cuando abra el plan de pago. Si cambias de idea, escríbenos y lo borramos.",
      tryNow: "Mientras tanto, lee el caso de Square y prueba el incidente",
      errors: {
        email: "Escribe un correo válido.",
        consent: "Para apuntarte, marca la autorización.",
        busy: "Hay demasiadas solicitudes ahora. Intenta en unos minutos.",
        other: "No se pudo guardar. Intenta de nuevo en un momento.",
      },
      unavailable: "La lista está cerrada en esta copia del sitio.",
    },
  },
};
