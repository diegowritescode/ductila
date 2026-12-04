/* Text of the site's frame: the navigation, the list of levels, signing in and the footer. The landing page has its own (components/landing/text.ts). */
import type { Locale } from "./i18n";

export type TrackKind = "level" | "incident" | "challenge" | "sandbox";

export interface SiteText {
  nav: { levels: string; lab: string; model: string; signIn: string; register: string; signOut: string; menu: string; account: string; language: string };
  board: {
    hello: string; progress: (done: number, total: number) => string; allDone: string;
    nextEyebrow: string; resumeEyebrow: string; open: string; resume: string; again: string;
    tabs: Record<TrackKind, string>; tabsLabel: string;
    state: { new: string; started: string; solved: string };
    notes: Record<TrackKind, string>;
  };
  gate: { title: string; text: string; goal: string; register: string; signIn: string; back: string };
  auth: {
    signInTitle: string; signInLede: string; registerTitle: string; registerLede: string;
    name: string; nameHint: string; email: string; password: string; passwordHint: (n: number) => string; show: string; hide: string;
    signIn: string; register: string; working: string; or: string; github: string;
    toRegister: string; toRegisterLink: string; toSignIn: string; toSignInLink: string;
    panelTitle: string; panel: string[]; off: string; terms: string; privacy: string;
    errors: { credentials: string; exists: string; short: (n: number) => string; long: string; email: string; tooMany: string; other: string };
  };
  footer: { product: string; about: string; tagline: string };
}

export const site: Record<Locale, SiteText> = {
  en: {
    nav: { levels: "Levels", lab: "Lab", model: "The model", signIn: "Sign in", register: "Create account", signOut: "Sign out", menu: "Menu", account: "Account", language: "Language" },
    board: {
      hello: "Your levels", progress: (d, t) => `${d} of ${t} solved`, allDone: "You solved everything. The sandbox has no end.",
      nextEyebrow: "Next", resumeEyebrow: "Where you left off", open: "Open", resume: "Continue", again: "Open again",
      tabs: { level: "Levels", incident: "Incidents", challenge: "Challenges", sandbox: "Sandbox" }, tabsLabel: "What to play",
      state: { new: "New", started: "Started", solved: "Solved" },
      notes: {
        level: "One idea each, in order. Every level starts with a design that fails.",
        incident: "Each one is a simplified model of a failure that a company described in public. Solve the levels first: these use what they teach.",
        challenge: "The classic system design questions, as designs you can run. There is more than one good answer: the test is whether yours holds.",
        sandbox: "A free canvas. Start from a working design, then change the traffic, break a component and see what gives first. Nothing to solve.",
      },
    },
    gate: { title: "Sign in to play this one", text: "Levels are played with an account, so your progress and your designs are saved.", goal: "Goal", register: "Create a free account", signIn: "Sign in", back: "See everything" },
    auth: {
      signInTitle: "Sign in", signInLede: "Your levels and your designs are where you left them.",
      registerTitle: "Create your account", registerLede: "Free. Your progress is saved and follows you to any device.",
      name: "Name", nameHint: "Optional", email: "Email", password: "Password", passwordHint: (n) => `At least ${n} characters.`, show: "Show", hide: "Hide",
      signIn: "Sign in", register: "Create account", working: "One moment…", or: "or", github: "Continue with GitHub",
      toRegister: "No account yet?", toRegisterLink: "Create one", toSignIn: "Already have an account?", toSignInLink: "Sign in",
      panelTitle: "Design systems that bend without breaking.",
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
    footer: { product: "Product", about: "About", tagline: "Design systems that bend without breaking." },
  },
  es: {
    nav: { levels: "Niveles", lab: "Lab", model: "El modelo", signIn: "Entrar", register: "Crear cuenta", signOut: "Salir", menu: "Menú", account: "Cuenta", language: "Idioma" },
    board: {
      hello: "Tus niveles", progress: (d, t) => `${d} de ${t} resueltos`, allDone: "Resolviste todo. El sandbox no se acaba.",
      nextEyebrow: "Sigue este", resumeEyebrow: "Donde lo dejaste", open: "Abrir", resume: "Continuar", again: "Abrir de nuevo",
      tabs: { level: "Niveles", incident: "Incidentes", challenge: "Retos", sandbox: "Sandbox" }, tabsLabel: "Qué jugar",
      state: { new: "Nuevo", started: "Empezado", solved: "Resuelto" },
      notes: {
        level: "Una idea cada uno, en orden. Todo nivel empieza con un diseño que falla.",
        incident: "Cada uno es un modelo simplificado de una falla que una empresa contó en público. Resuelve primero los niveles: estos usan lo que enseñan.",
        challenge: "Las preguntas clásicas de diseño de sistemas, como diseños que puedes correr. Hay más de una buena respuesta: la prueba es si la tuya aguanta.",
        sandbox: "Un lienzo libre. Parte de un diseño que funciona, cambia el tráfico, rompe un componente y mira qué cede primero. No hay nada que resolver.",
      },
    },
    gate: { title: "Entra para jugar este", text: "Los niveles se juegan con una cuenta, así tu progreso y tus diseños quedan guardados.", goal: "Meta", register: "Crear cuenta gratis", signIn: "Entrar", back: "Ver todo" },
    auth: {
      signInTitle: "Entrar", signInLede: "Tus niveles y tus diseños están donde los dejaste.",
      registerTitle: "Crea tu cuenta", registerLede: "Gratis. Tu progreso queda guardado y te sigue a cualquier dispositivo.",
      name: "Nombre", nameHint: "Opcional", email: "Correo", password: "Contraseña", passwordHint: (n) => `Mínimo ${n} caracteres.`, show: "Mostrar", hide: "Ocultar",
      signIn: "Entrar", register: "Crear cuenta", working: "Un momento…", or: "o", github: "Continuar con GitHub",
      toRegister: "¿Aún no tienes cuenta?", toRegisterLink: "Créala", toSignIn: "¿Ya tienes cuenta?", toSignInLink: "Entra",
      panelTitle: "Diseña sistemas que ceden sin romperse.",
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
    footer: { product: "Producto", about: "Acerca de", tagline: "Diseña sistemas que ceden sin romperse." },
  },
};
