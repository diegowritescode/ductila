/* Text of the site's frame: the navigation, the library of exercises, signing in and the footer. The landing page has its own (components/landing/text.ts). */
import type { Topic } from "@strukt/scenarios";
import type { Locale } from "./i18n";

export type TrackKind = "level" | "incident" | "challenge" | "proposal" | "sandbox";
/** The library's filters, as they appear in its address. */
export type Filter = "kind" | "topic" | "difficulty" | "progress";

export interface SiteText {
  nav: { path: string; lessons: string; levels: string; lab: string; model: string; signIn: string; register: string; signOut: string; menu: string; account: string; accountPage: string; language: string };
  board: {
    hello: string; progress: (done: number, total: number) => string; allDone: string;
    nextEyebrow: string; resumeEyebrow: string; open: string; resume: string; again: string;
    kinds: Record<TrackKind, string>;
    state: { new: string; started: string; solved: string };
    notes: Record<TrackKind, string>;
    filtersLabel: string;
    filter: Record<Filter, string>;
    all: Record<Filter, string>;
    progressFilter: { unsolved: string; started: string; solved: string };
    topics: Record<Topic, string>;
    difficulty: Record<1 | 2 | 3, string>;
    columns: { progress: string; exercise: string; topics: string; difficulty: string; stars: string; attempts: string };
    shown: (n: number, total: number) => string;
    none: string; reset: string;
  };
  /** The card after a level solved without an account (09). */
  save: { title: string; text: string; register: string; signIn: string };
  /** The path (08): the home page of someone signed in. */
  path: {
    title: string; lede: string; progress: (done: number, total: number) => string;
    nextEyebrow: string; doneAll: string; openLesson: string; openExercise: string;
    unit: (n: number) => string; final: string; finalName: string;
    units: Record<string, string>;
    lesson: (n: number) => string; outage: string; seen: string; solved: string;
    everything: string; exercises: string; lessons: string;
    /** How far, by kind of step, in the side column. */
    tally: { lessons: string; levels: string; incidents: string; challenges: string; proposals: string };
    /** On a level and on the page a visitor sees: the lessons that lead to it. */
    before: string;
    /** At the end of a lesson: the path, or the lessons for a visitor without an account. */
    back: string; backToLessons: string;
  };
  auth: {
    signInTitle: string; signInLede: string; registerTitle: string; registerLede: string;
    name: string; nameHint: string; email: string; password: string; passwordHint: (n: number) => string; show: string; hide: string;
    signIn: string; register: string; working: string; or: string; github: string;
    toRegister: string; toRegisterLink: string; toSignIn: string; toSignInLink: string;
    /** The title beside the form, its second part in the accent (H100). */
    panelTitle: [string, string]; panel: string[]; off: string; terms: string; privacy: string;
    /** The line over that title, and the labels of the maquette beside the form (H100). */
    eyebrowSignIn: string; eyebrowRegister: string;
    art: { clients: string; api: string; rise: string; held: string };
    errors: { credentials: string; exists: string; short: (n: number) => string; long: string; email: string; tooMany: string; other: string };
  };
  footer: { product: string; about: string; tagline: string; lessons: string };
  /** The wide frame's side column (H98): its list of sections, and the card of how far someone is. */
  frame: { toc: string; progress: string; goOn: string };
  /** The page for an address that leads nowhere (H99). */
  missing: { eyebrow: string; title: [string, string]; lede: string; home: string; art: string };
  /** A lesson or an exercise that opens with an account, and the marks in the lists (09, amendment of 2026-12-10). */
  locked: {
    tag: string; openTag: string;
    title: { lesson: string; exercise: string }; lede: { lesson: string; exercise: string };
    register: string; signIn: string; tryTitle: string;
    points: (n: { levels: number; incidents: number; challenges: number; proposals: number; lessons: number }) => string[];
    art: { you: string; open: string; locked: string };
    side: { title: string; text: (open: number, total: number) => string };
    /** In the lists (H104): an open item's mark, and the line a locked lesson ends with. */
    tryIt: { lesson: string; exercise: string }; cardCta: string;
  };
  accountPage: {
    title: string; lede: string; signedOut: string; signInLink: string;
    deleteTitle: string; deleteWhat: string[]; deleteKeeps: string; confirm: string; button: string; working: string;
    mismatch: string; failed: string; done: string; home: string;
    /** Where to go from the account page. */
    goTitle: string;
  };
}

export const site: Record<Locale, SiteText> = {
  en: {
    nav: { path: "Path", lessons: "Lessons", levels: "Exercises", lab: "Lab", model: "The model", signIn: "Sign in", register: "Create account", signOut: "Sign out", menu: "Menu", account: "Account", accountPage: "Your account", language: "Language" },
    board: {
      hello: "Exercises", progress: (d, t) => `${d} of ${t} solved`, allDone: "You solved everything. The sandbox has no end.",
      nextEyebrow: "Next", resumeEyebrow: "Where you left off", open: "Open", resume: "Continue", again: "Open again",
      kinds: { level: "Levels", incident: "Incidents", challenge: "Challenges", proposal: "AI proposals", sandbox: "Sandbox" },
      state: { new: "New", started: "Started", solved: "Solved" },
      notes: {
        level: "One idea each, in order. Every level starts with a design that fails.",
        incident: "Each one is a simplified model of a failure that a company described in public. Solve the levels first: these use what they teach.",
        challenge: "The classic system design questions, as designs you can run. There is more than one good answer: the test is whether yours holds.",
        proposal: "An AI assistant drew the design and explained why it is right. Run it, find what it missed and fix it. The answers were written for these exercises; they quote no product.",
        sandbox: "A free canvas. Start from a working design, then change the traffic, break a component and see what gives first. Nothing to solve.",
      },
      filtersLabel: "Filter the exercises",
      filter: { kind: "Kind", topic: "Topic", difficulty: "Difficulty", progress: "Progress" },
      all: { kind: "All kinds", topic: "All topics", difficulty: "Any difficulty", progress: "Any progress" },
      progressFilter: { unsolved: "Not solved", started: "Started", solved: "Solved" },
      topics: { capacity: "Capacity", caching: "Caching", retries: "Retries", queues: "Queues", admission: "Admission control", dependencies: "Dependencies", balancing: "Load balancing", scaling: "Autoscaling", availability: "Availability" },
      difficulty: { 1: "Easy", 2: "Medium", 3: "Hard" },
      columns: { progress: "Progress", exercise: "Exercise", topics: "Topics", difficulty: "Difficulty", stars: "Stars", attempts: "Attempts" },
      shown: (n, t) => (n === t ? `${t} exercises` : `${n} of ${t} exercises`),
      none: "No exercise matches these filters.", reset: "Clear the filters",
    },
    save: {
      title: "Keep your progress and your stars",
      text: "For now they live only in this browser. With a free account they are saved, and they follow you to any device.",
      register: "Create a free account", signIn: "I have one",
    },
    path: {
      title: "Your path", lede: "One idea per unit: a short lesson, a level to fix, and when there is one, a real outage that uses it.",
      progress: (d, t) => `${d} of ${t} steps`,
      nextEyebrow: "Continue here", doneAll: "You went through the whole path. The exercises and the sandbox have no end.",
      openLesson: "See the lesson", openExercise: "Open",
      unit: (n) => `Unit ${n}`, final: "The end", finalName: "The design round",
      units: { capacity: "Capacity", caching: "Caching", retries: "Retries", queues: "Queues", admission: "Saying no", dependencies: "Slow dependencies", scaling: "Autoscaling", balancing: "Balancing", backlog: "Queues that grow", together: "All together", availability: "Losing a zone", connections: "Too many at once", poison: "Messages that always fail", replicas: "Copies that only read" },
      lesson: (n) => `Lesson ${n}`, outage: "Real outage", seen: "Seen", solved: "Solved",
      everything: "Everything, in another order:", exercises: "every exercise, with filters", lessons: "every lesson",
      tally: { lessons: "Lessons seen", levels: "Levels solved", incidents: "Real outages solved", challenges: "Design challenges solved", proposals: "AI proposals fixed" },
      before: "Before:", back: "Back to your path", backToLessons: "Back to the lessons",
    },
    auth: {
      signInTitle: "Sign in", signInLede: "Your levels and your designs are where you left them.",
      registerTitle: "Create your account", registerLede: "Free. Your progress is saved and follows you to any device.",
      name: "Name", nameHint: "Optional", email: "Email", password: "Password", passwordHint: (n) => `At least ${n} characters.`, show: "Show", hide: "Hide",
      signIn: "Sign in", register: "Create account", working: "One moment…", or: "or", github: "Continue with GitHub",
      toRegister: "No account yet?", toRegisterLink: "Create one", toSignIn: "Already have an account?", toSignInLink: "Sign in",
      panelTitle: ["Design systems", "that bend without breaking."],
      eyebrowSignIn: "Your path is waiting", eyebrowRegister: "Free account",
      art: { clients: "Clients", api: "API", rise: "+1 instance", held: "Holds" },
      panel: ["Every level starts with an architecture that fails under load.", "You change the design and run it: the same traffic, second by second.", "Made to compare two designs, not to predict production."],
      off: "Accounts are not turned on in this installation. Everything is open, and your progress is saved in this browser.",
      terms: "An account stores your email, your progress and your designs.", privacy: "What is stored, and why",
      errors: {
        credentials: "That email and password do not match an account. If you made your account with GitHub, use the GitHub button.",
        exists: "There is already an account with that email. Sign in instead.",
        short: (n) => `The password needs at least ${n} characters.`, long: "The password is too long.", email: "That does not look like an email address.",
        tooMany: "Too many attempts. Wait a minute and try again.", other: "It did not work. Try again in a moment.",
      },
    },
    footer: { product: "Product", about: "About", lessons: "Lessons", tagline: "Design systems that bend without breaking." },
    frame: { toc: "On this page", progress: "Your progress", goOn: "Go on" },
    missing: { eyebrow: "Error 404", title: ["This page", "does not exist."], lede: "The address may be mistyped, or the page may have moved.", home: "Go home", art: "No destination" },
    locked: {
      tag: "With an account", openTag: "No account needed",
      title: { lesson: "This lesson opens with your account", exercise: "This exercise opens with your account" },
      lede: {
        lesson: "An account is free and takes a minute. Once in, you come back to this lesson.",
        exercise: "An account is free and takes a minute. Once in, you come back here, with the case ready to run.",
      },
      register: "Create a free account", signIn: "I have an account", tryTitle: "or try without an account",
      points: (n) => [`${n.levels} levels, ${n.incidents} real outages, ${n.challenges} interview challenges and ${n.proposals} AI ${n.proposals === 1 ? "proposal" : "proposals"} to fix.`, `${n.lessons} lessons that run the same engine as the exercises.`, "Your progress, your designs and your stars, on any device."],
      art: { you: "You", open: "No account", locked: "With your account" },
      side: { title: "An account opens everything", text: (open, total) => `Without an account you can open ${open} of ${total}. An account opens all of them and keeps your progress.` },
      tryIt: { lesson: "No account needed · Try it", exercise: "No account needed · Try it" }, cardCta: "Open it with your account",
    },
    accountPage: {
      title: "Your account", lede: "The account keeps your email, your progress and the designs you run, so they follow you to any device.",
      signedOut: "You are not signed in.", signInLink: "Sign in",
      deleteTitle: "Delete my account",
      deleteWhat: ["Your email and your sign-in methods.", "Your progress and the design you ran in every exercise.", "The replays you stored: their links stop working."],
      deleteKeeps: "It cannot be undone. The progress kept in this browser is cleared too. The anonymous counts the site keeps were never tied to your account, so there is nothing of yours left in them.",
      confirm: "Type your email to confirm", button: "Delete my account for good", working: "Deleting…",
      mismatch: "That is not this account's email.", failed: "The account could not be deleted now. Try again in a moment.",
      done: "Your account and everything kept for it were deleted.", home: "Back to the start", goTitle: "Where to go",
    },
  },
  es: {
    nav: { path: "Ruta", lessons: "Lecciones", levels: "Ejercicios", lab: "Lab", model: "El modelo", signIn: "Entrar", register: "Crear cuenta", signOut: "Salir", menu: "Menú", account: "Cuenta", accountPage: "Tu cuenta", language: "Idioma" },
    board: {
      hello: "Ejercicios", progress: (d, t) => `${d} de ${t} resueltos`, allDone: "Resolviste todo. El sandbox no se acaba.",
      nextEyebrow: "Sigue este", resumeEyebrow: "Donde lo dejaste", open: "Abrir", resume: "Continuar", again: "Abrir de nuevo",
      kinds: { level: "Niveles", incident: "Incidentes", challenge: "Retos", proposal: "Propuestas de IA", sandbox: "Sandbox" },
      state: { new: "Nuevo", started: "Empezado", solved: "Resuelto" },
      notes: {
        level: "Una idea cada uno, en orden. Todo nivel empieza con un diseño que falla.",
        incident: "Cada uno es un modelo simplificado de una falla que una empresa contó en público. Resuelve primero los niveles: estos usan lo que enseñan.",
        challenge: "Las preguntas clásicas de diseño de sistemas, como diseños que puedes correr. Hay más de una buena respuesta: la prueba es si la tuya aguanta.",
        proposal: "Un asistente de IA dibujó el diseño y explicó por qué está bien. Córrelo, encuentra lo que no vio y arréglalo. Las respuestas se escribieron para estos ejercicios; no citan a ningún producto.",
        sandbox: "Un lienzo libre. Parte de un diseño que funciona, cambia el tráfico, rompe un componente y mira qué cede primero. No hay nada que resolver.",
      },
      filtersLabel: "Filtrar los ejercicios",
      filter: { kind: "Tipo", topic: "Tema", difficulty: "Dificultad", progress: "Avance" },
      all: { kind: "Todos los tipos", topic: "Todos los temas", difficulty: "Cualquier dificultad", progress: "Cualquier avance" },
      progressFilter: { unsolved: "Sin resolver", started: "Empezados", solved: "Resueltos" },
      topics: { capacity: "Capacidad", caching: "Caché", retries: "Reintentos", queues: "Colas", admission: "Control de admisión", dependencies: "Dependencias", balancing: "Balanceo de carga", scaling: "Autoescalado", availability: "Disponibilidad" },
      difficulty: { 1: "Fácil", 2: "Media", 3: "Difícil" },
      columns: { progress: "Avance", exercise: "Ejercicio", topics: "Temas", difficulty: "Dificultad", stars: "Estrellas", attempts: "Intentos" },
      shown: (n, t) => (n === t ? `${t} ejercicios` : `${n} de ${t} ejercicios`),
      none: "Ningún ejercicio con esos filtros.", reset: "Quitar los filtros",
    },
    save: {
      title: "Guarda tu avance y tus estrellas",
      text: "Por ahora viven solo en este navegador. Con una cuenta gratis quedan guardados y te siguen a cualquier dispositivo.",
      register: "Crear cuenta gratis", signIn: "Ya tengo una",
    },
    path: {
      title: "Tu ruta", lede: "Una idea por unidad: una lección corta, un nivel por arreglar y, cuando la hay, una caída real que la usa.",
      progress: (d, t) => `${d} de ${t} pasos`,
      nextEyebrow: "Sigue aquí", doneAll: "Recorriste toda la ruta. Los ejercicios y el sandbox no se acaban.",
      openLesson: "Ver la lección", openExercise: "Abrir",
      unit: (n) => `Unidad ${n}`, final: "Al final", finalName: "La ronda de diseño",
      units: { capacity: "Capacidad", caching: "Cache", retries: "Reintentos", queues: "Colas", admission: "Decir que no", dependencies: "Dependencias lentas", scaling: "Autoescalado", balancing: "Balanceo", backlog: "Colas que crecen", together: "Todo junto", availability: "Perder una zona", connections: "Demasiadas a la vez", poison: "Mensajes que siempre fallan", replicas: "Copias que solo leen" },
      lesson: (n) => `Lección ${n}`, outage: "Caída real", seen: "Vista", solved: "Resuelto",
      everything: "Todo, en otro orden:", exercises: "todos los ejercicios, con filtros", lessons: "todas las lecciones",
      tally: { lessons: "Lecciones vistas", levels: "Niveles resueltos", incidents: "Caídas reales resueltas", challenges: "Retos de diseño resueltos", proposals: "Propuestas de IA arregladas" },
      before: "Antes:", back: "Volver a tu ruta", backToLessons: "Volver a las lecciones",
    },
    auth: {
      signInTitle: "Entrar", signInLede: "Tus niveles y tus diseños están donde los dejaste.",
      registerTitle: "Crea tu cuenta", registerLede: "Gratis. Tu progreso queda guardado y te sigue a cualquier dispositivo.",
      name: "Nombre", nameHint: "Opcional", email: "Correo", password: "Contraseña", passwordHint: (n) => `Mínimo ${n} caracteres.`, show: "Mostrar", hide: "Ocultar",
      signIn: "Entrar", register: "Crear cuenta", working: "Un momento…", or: "o", github: "Continuar con GitHub",
      toRegister: "¿Aún no tienes cuenta?", toRegisterLink: "Créala", toSignIn: "¿Ya tienes cuenta?", toSignInLink: "Entra",
      panelTitle: ["Diseña sistemas", "que ceden sin romperse."],
      eyebrowSignIn: "Tu ruta te espera", eyebrowRegister: "Cuenta gratis",
      art: { clients: "Clientes", api: "API", rise: "+1 instancia", held: "Aguanta" },
      panel: ["Cada nivel empieza con una arquitectura que falla bajo carga.", "Cambias el diseño y lo corres: el mismo tráfico, segundo a segundo.", "Sirve para comparar dos diseños, no para predecir producción."],
      off: "Las cuentas no están activadas en esta instalación. Todo está abierto, y tu progreso se guarda en este navegador.",
      terms: "Una cuenta guarda tu correo, tu progreso y tus diseños.", privacy: "Qué se guarda y para qué",
      errors: {
        credentials: "Ese correo y esa contraseña no corresponden a una cuenta. Si creaste tu cuenta con GitHub, usa el botón de GitHub.",
        exists: "Ya hay una cuenta con ese correo. Entra con ella.",
        short: (n) => `La contraseña necesita mínimo ${n} caracteres.`, long: "La contraseña es demasiado larga.", email: "Eso no parece un correo.",
        tooMany: "Demasiados intentos. Espera un minuto y vuelve a intentar.", other: "No funcionó. Intenta de nuevo en un momento.",
      },
    },
    footer: { product: "Producto", about: "Acerca de", lessons: "Lecciones", tagline: "Diseña sistemas que ceden sin romperse." },
    frame: { toc: "En esta página", progress: "Tu avance", goOn: "Sigue" },
    missing: { eyebrow: "Error 404", title: ["Esta página", "no existe."], lede: "Puede que la dirección esté mal escrita o que la página haya cambiado de lugar.", home: "Ir al inicio", art: "Sin destino" },
    locked: {
      tag: "Con cuenta", openTag: "Sin cuenta",
      title: { lesson: "Esta lección se abre con tu cuenta", exercise: "Este ejercicio se abre con tu cuenta" },
      lede: {
        lesson: "Crear una cuenta es gratis y toma un minuto. Al entrar vuelves a esta lección.",
        exercise: "Crear una cuenta es gratis y toma un minuto. Al entrar vuelves aquí, con el caso listo para correr.",
      },
      register: "Crear cuenta gratis", signIn: "Ya tengo cuenta", tryTitle: "o prueba sin cuenta",
      points: (n) => [`${n.levels} niveles, ${n.incidents} caídas reales, ${n.challenges} retos de entrevista y ${n.proposals} ${n.proposals === 1 ? "propuesta" : "propuestas"} de IA por arreglar.`, `${n.lessons} lecciones que corren el mismo motor que los ejercicios.`, "Tu avance, tus diseños y tus estrellas, en cualquier dispositivo."],
      art: { you: "Tú", open: "Sin cuenta", locked: "Con tu cuenta" },
      side: { title: "Con cuenta se abre todo", text: (open, total) => `Sin cuenta puedes abrir ${open} de ${total}. Con una cuenta se abren todos y tu avance queda guardado.` },
      tryIt: { lesson: "Sin cuenta · Pruébala", exercise: "Sin cuenta · Pruébalo" }, cardCta: "Ábrela con tu cuenta",
    },
    accountPage: {
      title: "Tu cuenta", lede: "La cuenta guarda tu correo, tu progreso y los diseños que corres, para que te sigan a cualquier dispositivo.",
      signedOut: "No has entrado.", signInLink: "Entrar",
      deleteTitle: "Borrar mi cuenta",
      deleteWhat: ["Tu correo y tus formas de entrar.", "Tu progreso y el diseño que corriste en cada ejercicio.", "Los replays que guardaste: sus links dejan de funcionar."],
      deleteKeeps: "No se puede deshacer. El progreso guardado en este navegador también se borra. Los conteos anónimos que guarda el sitio nunca estuvieron ligados a tu cuenta, así que no queda nada tuyo en ellos.",
      confirm: "Escribe tu correo para confirmar", button: "Borrar mi cuenta para siempre", working: "Borrando…",
      mismatch: "Ese no es el correo de esta cuenta.", failed: "No se pudo borrar la cuenta ahora. Intenta de nuevo en un momento.",
      done: "Se borraron tu cuenta y todo lo que se guardaba para ella.", home: "Volver al inicio", goTitle: "Para seguir",
    },
  },
};
