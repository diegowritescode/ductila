/* Interface text. Scenario text lives in the scenarios themselves; engine results are codes mapped here. */
export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export const isLocale = (x: string): x is Locale => (LOCALES as readonly string[]).includes(x);

const en = {
  tagline: "Design systems that bend without breaking.",
  intro: "Each level gives you an architecture that fails under load. Change it, run it, and compare.",
  levels: "Levels", level: "Level", play: "Open", back: "All levels",
  goal: "Goal", hints: "Hints", showHint: "Show a hint", lesson: "What to take away",
  run: "Run", running: "Running…", reset: "Reset design", compareStart: "Starting design",
  passed: "It held", failed: "It did not hold", notRun: "Not run yet",
  robustness: (p: number, t: number, r: number) => `Holds in ${p} of ${t} variations (needs ${r})`,
  check_successRatio: (v: number, l: number) => `Requests served: ${(v * 100).toFixed(1)} % (needs ${(l * 100).toFixed(0)} %)`,
  check_p99: (v: number, l: number) => `p99 latency: ${(v / 1000).toFixed(0)} ms (limit ${(l / 1000).toFixed(0)} ms)`,
  chartTitle: "Requests per second", arrivals: "Arriving", served: "Served", objectiveWindow: "Measured window",
  time: "Time", playTimeline: "Play", pauseTimeline: "Pause",
  design: "Design", addNode: "Add", remove: "Remove", locked: "Locked in this level", selectHint: "Select a component or a connection to edit it. Drag from one component's handle to another to connect them.",
  node: "Component", edge: "Connection", name: "Name",
  instances: "Instances", concurrency: "Concurrent requests per instance", queueLimit: "Queue limit", serviceMs: "Service time (ms)",
  rateLimit: "Rate limit (requests/s, 0 = none)", hitRatio: "Hit ratio (0 to 1)", warmupS: "Warm-up (s)", capacityMessages: "Capacity (messages)",
  timeoutMs: "Timeout (ms)", maxRetries: "Retries", backoffMs: "First backoff (ms)", jitter: "Jitter", budget: "Retry budget (0 to 1, 0 = none)",
  mode: "Mode", sync: "Waits for the reply", async: "Does not wait", breaker: "Circuit breaker", breakerFails: "Failures to open", breakerOpenMs: "Open time (ms)",
  clientPolicy: "How the client calls",
  view2d: "2D", viewIso: "Isometric", viewLabel: "View", isoNote: "Read-only view. Switch to 2D to edit.", isoUnsupported: "This browser cannot draw the isometric view. Use the 2D view.",
  isoKey: "Colour shows utilization. Tanks and troughs fill with the queue. Cracks appear under sustained overload and close when it eases. A tilted structure has been overloaded for several seconds.",
  util: "use", queue: "queue", calls: "calls/s", rejected: "rejected/s", capacity: "capacity",
  assumptions: (seed: number, engine: string) => `Assumptions: seed ${seed} · engine ${engine} · values are illustrative: use them to compare, not to predict.`,
  kinds: { source: "Client", cdn: "CDN", loadBalancer: "Load balancer", gateway: "Gateway", service: "Service", worker: "Worker", database: "Database", cache: "Cache", queue: "Queue", external: "External" },
  issues: {
    schema: "A value is missing or has the wrong type", unsupportedVersion: "Unsupported version", idMismatch: "Internal id mismatch", edgeEndpointMissing: "A connection points to a component that does not exist",
    groupMissing: "Unknown group", selfLoop: "A component calls itself", sourceHasInbound: "Nothing can call the client", syncCycle: "Synchronous calls form a loop", noSource: "There is no client", syncPolicyMissing: "A waiting connection needs a timeout",
    missingPolicy: "A waiting connection needs a timeout", balancerNeedsTarget: "The load balancer has no target", queueNeedsConsumer: "The queue has no consumer",
  } as Record<string, string>,
  violations: { lockedNodeChanged: "You changed a locked component", lockedNodeRemoved: "You removed a locked component", kindNotAllowed: "That kind of component is not allowed in this level", tooManyNodes: "Too many components", capacityOverLimit: "Capacity is over the limit of this level" } as Record<string, string>,
};

const es: typeof en = {
  tagline: "Diseña sistemas que ceden sin romperse.",
  intro: "Cada nivel te da una arquitectura que falla bajo carga. Cámbiala, córrela y compara.",
  levels: "Niveles", level: "Nivel", play: "Abrir", back: "Todos los niveles",
  goal: "Objetivo", hints: "Pistas", showHint: "Ver una pista", lesson: "Lo que te llevas",
  run: "Correr", running: "Corriendo…", reset: "Reiniciar diseño", compareStart: "Diseño inicial",
  passed: "Aguantó", failed: "No aguantó", notRun: "Sin correr",
  robustness: (p, t, r) => `Aguanta en ${p} de ${t} variaciones (necesita ${r})`,
  check_successRatio: (v, l) => `Solicitudes atendidas: ${(v * 100).toFixed(1)} % (necesita ${(l * 100).toFixed(0)} %)`,
  check_p99: (v, l) => `Latencia p99: ${(v / 1000).toFixed(0)} ms (límite ${(l / 1000).toFixed(0)} ms)`,
  chartTitle: "Solicitudes por segundo", arrivals: "Llegan", served: "Atendidas", objectiveWindow: "Ventana medida",
  time: "Tiempo", playTimeline: "Reproducir", pauseTimeline: "Pausar",
  design: "Diseño", addNode: "Agregar", remove: "Quitar", locked: "Bloqueado en este nivel", selectHint: "Selecciona un componente o una conexión para editarlo. Arrastra desde el borde de un componente hasta otro para conectarlos.",
  node: "Componente", edge: "Conexión", name: "Nombre",
  instances: "Instancias", concurrency: "Solicitudes simultáneas por instancia", queueLimit: "Límite de la cola", serviceMs: "Tiempo de servicio (ms)",
  rateLimit: "Límite de tasa (solicitudes/s, 0 = sin límite)", hitRatio: "Tasa de acierto (0 a 1)", warmupS: "Calentamiento (s)", capacityMessages: "Capacidad (mensajes)",
  timeoutMs: "Timeout (ms)", maxRetries: "Reintentos", backoffMs: "Primer backoff (ms)", jitter: "Jitter", budget: "Presupuesto de reintentos (0 a 1, 0 = sin presupuesto)",
  mode: "Modo", sync: "Espera la respuesta", async: "No espera", breaker: "Circuit breaker", breakerFails: "Fallas para abrir", breakerOpenMs: "Tiempo abierto (ms)",
  clientPolicy: "Cómo llama el cliente",
  view2d: "2D", viewIso: "Isométrica", viewLabel: "Vista", isoNote: "Vista de solo lectura. Cambia a 2D para editar.", isoUnsupported: "Este navegador no puede dibujar la vista isométrica. Usa la vista 2D.",
  isoKey: "El color muestra el uso. Los tanques y canales se llenan con la cola. Las grietas aparecen con la sobrecarga sostenida y se cierran cuando cede. Una estructura inclinada lleva varios segundos sobrecargada.",
  util: "uso", queue: "cola", calls: "llamadas/s", rejected: "rechazadas/s", capacity: "capacidad",
  assumptions: (seed, engine) => `Supuestos: semilla ${seed} · motor ${engine} · los valores son ilustrativos: sirven para comparar, no para predecir.`,
  kinds: { source: "Cliente", cdn: "CDN", loadBalancer: "Balanceador", gateway: "Gateway", service: "Servicio", worker: "Worker", database: "Base de datos", cache: "Cache", queue: "Cola", external: "Externo" },
  issues: {
    schema: "Falta un valor o tiene el tipo equivocado", unsupportedVersion: "Versión no soportada", idMismatch: "Identificador interno inconsistente", edgeEndpointMissing: "Una conexión apunta a un componente que no existe",
    groupMissing: "Grupo desconocido", selfLoop: "Un componente se llama a sí mismo", sourceHasInbound: "Nada puede llamar al cliente", syncCycle: "Las llamadas que esperan forman un ciclo", noSource: "No hay cliente", syncPolicyMissing: "Una conexión que espera necesita timeout",
    missingPolicy: "Una conexión que espera necesita timeout", balancerNeedsTarget: "El balanceador no tiene destino", queueNeedsConsumer: "La cola no tiene consumidor",
  },
  violations: { lockedNodeChanged: "Cambiaste un componente bloqueado", lockedNodeRemoved: "Quitaste un componente bloqueado", kindNotAllowed: "Ese tipo de componente no se permite en este nivel", tooManyNodes: "Demasiados componentes", capacityOverLimit: "La capacidad supera el límite de este nivel" },
};

export type Messages = typeof en;
export const messages: Record<Locale, Messages> = { en, es };
