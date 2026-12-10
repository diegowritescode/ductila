# Fase E — MVP sin stoppers

> Estado: **aprobado** el 2026-12-02.
> Base: el producto completo (Fase A) con los cambios de la Fase C, el modelo de negocio aprobado (Fase D) y las auditorías y experimentos en [experiments/](experiments/).
> Propósito: definir el MVP para el primer comprador, al revés desde el producto completo, de modo que se pueda seguir construyendo sin rehacer nada. Las decisiones que no tienen vuelta atrás quedan como ADRs en [adr/](adr/).

---

## 1. Qué es el MVP

**Para quién:** el ingeniero de nivel medio o senior que quiere entender cómo se rompe una arquitectura y practicar diseño de sistemas, en inglés o en español (Academy, primer comprador de la Fase D).

**Qué promete:** "Diseña o repara una arquitectura, sométela a carga y fallas, y compara alternativas bajo supuestos explícitos, con un motor que publica cuánto acierta."

**Qué tiene que lograr:**

1. Validar los supuestos que deciden el orden del negocio: S-01 (se paga por comparar), S-04 (por qué no despegaron los simuladores), S-05 (demanda en español) y S-06 (el motor ordena como la realidad).
2. Construir los activos compartidos que todas las líneas necesitan: motor, formatos de modelo y escenarios, biblioteca de escenarios, reproductor embebible y Strukt Lab.
3. Dejar abiertas, sin construirlas, las puertas de las demás líneas: Teams, Edu, licencias, API y Enterprise.

---

## 2. El principio "sin stoppers"

Cada decisión del MVP se clasifica antes de construir:

- **Decisión sin vuelta atrás (puerta de una vía).** Si se equivoca, corregirla obliga a reescribir el núcleo, invalidar datos guardados o romper a clientes. Se decide con cuidado, se documenta como ADR y se protege con pruebas.
- **Decisión reversible (puerta de dos vías).** Se puede cambiar después con costo acotado. Se elige un valor por defecto razonable y se avanza sin debatir.

La regla: **el MVP puede tener poco alcance, pero no puede tener decisiones de una vía mal tomadas.** Todo lo que se deja fuera debe poder agregarse sin tocar los ADRs.

---

## 3. Decisiones sin vuelta atrás (ADRs)

| ADR | Decisión | Estado | Protege a |
|---|---|---|---|
| [ADR-001](adr/ADR-001-monorepo-typescript.md) | Monorepo con TypeScript en todo el stack | Propuesto | Todas las líneas |
| [ADR-002](adr/ADR-002-motor-typescript-determinista.md) | Motor en TypeScript puro, sin DOM, con funciones matemáticas propias | Aceptado; confirmado por E-4 | L5, L6, M9, P3 |
| [ADR-003](adr/ADR-003-tiempo-entero.md) | Tiempo simulado en microsegundos enteros | Propuesto | Replays, puntuaciones |
| [ADR-004](adr/ADR-004-prng-subflujos.md) | Generador aleatorio por contador, con subflujos por propósito y por entidad | Propuesto | Comparaciones A/B y sensibilidad |
| [ADR-005](adr/ADR-005-eventos-discretos-y-escala.md) | Eventos discretos, una entidad por solicitud; modelo agregado como modo de escala | Aceptado; corregido por E-4 | Escenarios grandes, Enterprise |
| [ADR-006](adr/ADR-006-formato-modelo.md) | Formato de modelo abierto: JSON con mapas por ID estable, versión de esquema y migraciones | Propuesto | Teams (CRDT), importación, licencias |
| [ADR-007](adr/ADR-007-formato-escenarios.md) | Formato de escenarios abierto, versionado y bilingüe | Propuesto | Academy, Edu, licencias, comunidad |
| [ADR-008](adr/ADR-008-replay-y-versionado.md) | Sobre de replay versionado; versiones del motor conservadas; el servidor es la autoridad | Propuesto | Replays, Edu, Assess, licencias |
| [ADR-009](adr/ADR-009-worker-sin-memoria-compartida.md) | Motor en un Web Worker de un hilo, sin memoria compartida | Propuesto | Embed en cualquier sitio |
| [ADR-010](adr/ADR-010-pruebas-doradas.md) | Pruebas doradas en Chromium, Firefox, WebKit y Node, en x86-64 y arm64 | Propuesto | Determinismo |
| [ADR-011](adr/ADR-011-multi-tenant.md) | Organizaciones desde el día 1: todo dato pertenece a una organización | Propuesto | Teams, Edu, Enterprise |
| [ADR-012](adr/ADR-012-i18n.md) | Inglés y español desde el día 1 en interfaz, contenido y escenarios | Propuesto | Todas |
| [ADR-013](adr/ADR-013-cobro-merchant-of-record.md) | Cobro con merchant of record que paga a Colombia | Propuesto; espera al contador | Todas las líneas pagas |
| [ADR-014](adr/ADR-014-vistas-isometrica-y-2d.md) | Vista isométrica y vista 2D animada de igual rango; efectos procedimentales, sin motor de física | Propuesto; lo valida E-3 | Experiencia, replays |
| [ADR-015](adr/ADR-015-supuestos-visibles.md) | Ninguna cifra sin sus supuestos; alcance del motor publicado | Propuesto | Credibilidad |
| [ADR-016](adr/ADR-016-telemetria-y-privacidad.md) | Telemetría centrada en comparaciones, con privacidad desde el diseño | Propuesto | Métrica norte, cumplimiento |
| [ADR-017](adr/ADR-017-embed-licenciable.md) | Reproductor embebible con licenciamiento técnico (dominios permitidos y claves) | Propuesto | Licencias (L5) |
| [ADR-018](adr/ADR-018-licencia-motor-y-formatos.md) | Formatos y datos de Strukt Lab abiertos; motor propietario | Reemplazado por [ADR-019](adr/ADR-019-proprietary-license.md) (2026-12-04): licencia propietaria para todo | Licencias, defensa |

> Nota del 2026-12-04: la columna de estado es la de la Fase E. El estado vigente de cada ADR, con su fecha y quién decidió, está en [adr/README.md](adr/README.md).

### Decisiones reversibles (valores por defecto)

| Tema | Valor por defecto | Por qué basta por ahora |
|---|---|---|
| Framework web | Next.js (App Router) | Renderizado en servidor para páginas públicas de replays y escenarios (SEO), rutas por idioma y API en el mismo proyecto. |
| Base de datos | Postgres administrado (Neon o Supabase) | Estándar, con aislamiento por organización. Cambiar de proveedor es una migración. |
| Acceso a datos | Drizzle ORM | Tipado y migraciones en SQL legible. |
| Autenticación | Better Auth con su plugin de organizaciones | Librería propia, sin costo por usuario; alternativa: Clerk. |
| Editor 2D | React Flow (xyflow, MIT) | Maduro y conocido. |
| Layout automático | ELK (elkjs) en un worker, cargado de forma diferida | Soporta agrupaciones (zonas). |
| 3D | three.js con React Three Fiber, cámara ortográfica, WebGL 2 como base | Vuelve solo a WebGL 2 si no hay WebGPU. |
| Estado de la interfaz | Zustand | Simple, fuera del árbol de React. |
| Validación de esquemas | Zod, generando JSON Schema publicable | Un solo origen para tipos y especificación abierta. |
| Estilos | Tailwind CSS | Rápido para una persona. |
| Hosting | Vercel (web) y almacenamiento de objetos para replays | Cero operación al inicio. |
| Errores y analítica | Sentry y PostHog | Estándar; PostHog con consentimiento. |
| Correo | Resend o similar | Reemplazable. |
| Página de inicio (sin sesión) | Una historia que avanza con el scroll: el nivel 1 en una maqueta isométrica dibujada en SVG, con el mismo kit de las páginas de entrada (hasta H101 era una escena 3D en perspectiva con React Three Fiber), y debajo la curva de espera, lo que hay adentro, el Lab y el cierre (Framer Motion y Lenis, solo en esta página). Las cifras se calculan: el nivel 1 corre en el motor con su semilla, y el Lab sale de los resultados publicados. Con movimiento reducido muestra imágenes fijas. | La perspectiva y el scroll animado son solo de esta página; las vistas del producto siguen ADR-014. Si las cifras cambian, cambia la página, y `apps/web/test/landing.test.ts` lo avisa antes. |

> Nota del 2026-12-04: varios valores por defecto de esta tabla no se usaron. El código usa `pg` con las migraciones de better-auth en lugar de Drizzle, CSS propio en lugar de Tailwind, estado de React en lugar de Zustand, analítica propia con consentimiento ([ADR-016](adr/ADR-016-telemetria-y-privacidad.md)) en lugar de PostHog, ningún servicio de reporte de errores todavía, los replays como `jsonb` en Postgres en lugar de almacenamiento de objetos, y Neon como base de datos. Lo vigente está en [architecture.md](architecture.md) e [infrastructure.md](infrastructure.md).

---

## 4. Alcance del MVP

### Dentro

| Área | Qué incluye | Módulos |
|---|---|---|
| Motor | Eventos discretos determinista. Catálogo v1 de 10 componentes: fuente de tráfico, CDN, balanceador, API gateway, servicio, worker asíncrono, base de datos con réplicas de lectura, cache look-aside con tasa de acierto dinámica, cola, dependencia externa. Comportamientos: timeouts, reintentos con backoff, jitter y presupuesto, circuit breaker, bulkhead, rate limiting, autoescalado con retraso, pool de conexiones, pausas de GC como parámetro de perfil, contención de base de datos (USL). Fallas: caída de nodo, lentitud, partición entre grupos, pérdida de zona, mensajes envenenados. | M2, M3 |
| Comparar | Comparación A/B con números aleatorios comunes. Sensibilidad básica: N semillas y variación de parámetros clave, con resultado tipo "A resiste en 9 de 10". | M2, M5 |
| Reporte | Hallazgos estáticos (punto único de falla, cadena síncrona larga, ciclos), resultado dinámico explicado y comparación de alternativas. Cada hallazgo muestra su regla. | M5 |
| Escenarios | Formato abierto v1 y 16 escenarios bilingües: 10 niveles de "Fundamentos de resiliencia" (un concepto por nivel), 3 incidentes reales reconstruidos y marcados como simplificados, 3 retos clásicos de entrevista, más el Sandbox con 4 plantillas. Prueba automática de que cada nivel tiene solución y falla sin ella. | M4, P1, P2, T9 |
| Editor | Lienzo 2D con plantillas, panel de propiedades, validación en vivo y atajos de teclado. Importar y exportar el modelo en JSON. | M6, M10 (parcial) |
| Vistas | Vista 2D animada y vista isométrica, de igual rango. Degradación recuperable distinta del colapso metaestable. Modo limpio. Panel de métricas con supuestos visibles. | M7, M8 |
| Replays | Sobre versionado, link público, página pública indexable, reproductor embebible. | M9 |
| Cuentas | Registro con correo o GitHub. Organización personal creada al registrarse; organizaciones de equipo existen en el modelo de datos pero no se exponen. | T1, T3 |
| Cobro | Pase de 3 meses y plan anual, con precio por paridad en Latinoamérica, vía merchant of record. | T2 |
| Telemetría | Eventos de comparaciones ejecutadas (métrica norte), escenarios completados, replays compartidos y conversión; con consentimiento. | T4 |
| Credibilidad | Strukt Lab v1 con 2 experimentos canónicos publicados (saturación y tormenta de reintentos). Documento público de alcance: qué representa bien el motor, qué con cuidado y qué queda fuera. | T8 |
| Idiomas | Inglés y español en todo, desde el primer commit. | T6 |

### Qué entra gratis y qué es pago

- **Gratis:** Sandbox, comparaciones (son la métrica norte y no se cobran), niveles 1 a 5, un incidente y replays públicos.
- **Pase o plan anual:** los 16 escenarios, los retos de entrevista, replays privados y sensibilidad avanzada.

### Fuera, con la puerta abierta

| Fuera del MVP | Línea | Qué deja listo el MVP para agregarlo sin rehacer |
|---|---|---|
| Colaboración en tiempo real y espacios de equipo | L3 Teams | Modelo como mapas por ID estable con versión de esquema (ADR-006); organizaciones en el modelo de datos (ADR-011). |
| Panel docente y LTI | L4 Edu | Organizaciones (ADR-011); escenarios asignables por formato (ADR-007); puntuación oficial en servidor (ADR-008). |
| API pública y servidor MCP | L6 API | Motor sin interfaz que corre igual en Node (ADR-002, ADR-009). |
| Licencias formales | L5 | Reproductor embebible con licenciamiento técnico (ADR-017); formatos abiertos (ADR-006, ADR-007). |
| Strukt as code (DSL) e importación de IaC | M10 | El DSL será otra vista del mismo formato JSON (ADR-006). |
| Asistente de IA | M11 | El formato JSON validado por Zod es lo que la IA generaría. |
| Gemelo digital, SSO, cumplimiento | L7 | Organizaciones, auditoría futura sobre datos ya aislados. |
| Assess | P3 | Puntuación en servidor y escenarios versionados (ADR-008). |
| Edición en móvil | — | Los replays se ven en móvil; editar queda para escritorio. |

---

## 5. Arquitectura

```mermaid
flowchart TB
  subgraph pkgs["packages/ (núcleo compartido)"]
    model["@strukt/model<br/>esquemas Zod, JSON Schema, migraciones"]
    math["@strukt/detmath<br/>funciones matemáticas deterministas, PRNG"]
    engine["@strukt/engine<br/>motor de eventos discretos, sin DOM"]
    report["@strukt/report<br/>análisis estático y comparativo"]
    scen["@strukt/scenarios<br/>contenido bilingüe y pruebas de solución"]
    player["@strukt/player<br/>reproductor embebible (web component)"]
  end
  subgraph apps["apps/"]
    web["web: Next.js<br/>editor, vistas, cuentas, cobro, páginas públicas"]
  end
  subgraph tools["tools/"]
    golden["golden: pruebas doradas<br/>Chromium, Firefox, WebKit, Node"]
    lab["lab: Strukt Lab<br/>k6 + contenedores + comparación"]
  end
  math --> engine
  model --> engine
  engine --> report
  model --> scen
  engine --> player
  engine --> web
  report --> web
  scen --> web
  player --> web
  engine --> golden
  scen --> golden
  engine --> lab
```

**Reglas de dependencia:**

- `@strukt/engine` no importa nada del navegador ni de React. Corre igual en un Web Worker, en Node y en las pruebas.
- `@strukt/detmath` es el único lugar con funciones matemáticas. Una regla de lint prohíbe `Math.exp`, `Math.log`, `Math.pow`, `Math.sin`, `Math.cos`, `Math.random` y `**` en `packages/engine` y `packages/detmath`.
- La animación (2D o isométrica) nunca decide nada: interpola sobre eventos que el motor ya calculó.
- La puntuación oficial siempre la calcula el servidor con la versión del motor guardada en el replay.

---

## 6. Plan de construcción

Las duraciones son estimaciones de baja confianza para una persona con asistente de IA. El tiempo no es la restricción; el orden sí.

| Hito | Contenido | Criterio para pasar al siguiente | Estimación |
|---|---|---|---|
| **H0 · Experimentos** | E-4 (dos prototipos de motor), E-9 (rebanada de calibración con tormenta de reintentos), E-3 (prototipo isométrico frente a 2D animado), E-10 (tiempo de modelado). Todo en `experiments/`, desechable. | ADR-002, ADR-005 y ADR-014 confirmados o corregidos con datos. | 2-4 semanas |
| **H1 · Fundaciones** | Monorepo, esquemas de modelo y escenarios, `detmath` portado desde fdlibm o V8, PRNG por contador, núcleo de eventos con 4 componentes, pruebas doradas en CI desde el primer día. | Mismo hash de salida en los 4 motores de JavaScript y en las 2 arquitecturas. | 3-4 semanas |
| **H2 · Motor v1** | Catálogo de 10 componentes, comportamientos y fallas, comparación con números aleatorios comunes, sensibilidad, reporte. | Los 5 experimentos canónicos de Strukt Lab corren en el motor; el orden coincide con la teoría en todos. | 4-6 semanas |
| **H3 · Experiencia 2D** | Editor, vista 2D animada, métricas con supuestos visibles, 16 escenarios en inglés y español con prueba de solución. | Un usuario nuevo llega a su primera comparación en menos de 5 minutos (prueba con 5 personas). | 4-5 semanas |
| **H4 · Isométrico y replays** | Vista isométrica, estados recuperable y metaestable, modo limpio, sobre de replay, página pública, reproductor embebible. | Un replay guardado se reproduce idéntico después de cambiar la versión del motor. | 3-4 semanas |
| **H5 · Plataforma** | Cuentas y organizaciones, persistencia, cobro, telemetría con consentimiento, páginas públicas indexables. | Compra de prueba de punta a punta en COP y en USD. | 3-4 semanas |
| **H6 · Credibilidad y beta** | Strukt Lab v1 publicado (2 experimentos), documento de alcance, beta cerrada con la lista de espera y las personas entrevistadas. | Criterios de salida de la sección 7 medidos. | 3-4 semanas |
| **H7 · Lanzamiento** | Lanzamiento público con el nombre definitivo, incidentes reconstruidos como contenido, comunidad en español. | — | — |

Total estimado: entre 6 y 8 meses hasta el lanzamiento público. La Ola 1 y la Ola 2 de experimentos (entrevistas, encuesta, landing) corren en paralelo desde ya.

---

## 7. Criterios de salida del MVP

Los umbrales de negocio son hipótesis iniciales: se ajustan con los datos de la Ola 1 y la Ola 2.

| Tipo | Criterio | Umbral |
|---|---|---|
| Técnico | Determinismo | 100 % de los escenarios con el mismo hash en Chromium, Firefox, WebKit y Node, en x86-64 y arm64. |
| Técnico | Replays | Todo replay guardado se reproduce idéntico tras una actualización del motor. |
| Técnico | Rendimiento | Objetivo de eventos por segundo y tamaño de grafo fijados por E-4 y cumplidos en una laptop de gama media. |
| Credibilidad | Strukt Lab | 2 experimentos publicados con datos, código y acierto en el orden de las alternativas. |
| Producto | Primer valor | Primera comparación en menos de 5 minutos para un usuario nuevo. |
| Producto | Contenido | 16 escenarios en inglés y español, todos con prueba de solución. |
| Negocio | Uso | Al menos 30 % de los usuarios registrados ejecuta una comparación. |
| Negocio | Pago | Conversión a pase o plan anual de al menos 3 % de los usuarios activos (referencia freemium: 3-5 %). |
| Negocio | B2B temprano | Al menos un piloto de licencia o universitario en curso. |
| Validación | Supuestos | S-01, S-04, S-05 y S-06 respondidos, y las reglas RD-1 a RD-6 aplicadas. |

---

## 8. Riesgos del MVP

| Riesgo | Mitigación |
|---|---|
| El motor tarda más de lo previsto en ser creíble. | H2 no termina hasta que los 5 experimentos canónicos coincidan con la teoría. Mejor menos componentes y bien hechos. |
| El contenido bilingüe consume demasiado tiempo. | Formato de escenarios con textos por clave; prueba de solución automática; escribir primero en un idioma y revisar el segundo con IA y lectura humana. |
| El isométrico no aporta (E-3). | ADR-014 ya prevé la vista 2D de igual rango; RD-4 baja la prioridad del 3D. |
| Nadie paga (S-01). | RD-3: Academy queda gratis y el ingreso se busca en licencias y universidades, con los mismos activos. |
| Alcance que crece. | Esta tabla de "dentro" y "fuera" es el contrato. Cualquier adición pasa por un ADR o espera a después del lanzamiento. |

---

## 9. Mapa del producto, versión 2

El mapa de la Fase A más los cambios de la Fase C (sección 7 de [03-soluciones.md](03-soluciones.md)) forman la versión 2 del mapa. El MVP construye, total o parcialmente, M2, M3, M4, M5, M6, M7, M8, M9, M10 (parcial), P1, P2, T1, T2, T3, T4, T6, T8 (v1) y T9 (parcial). Todo lo demás queda con la puerta abierta según la sección 4.

---

## 10. Decisiones pendientes del fundador

| Código | Decisión | Opciones | Recomendación |
|---|---|---|---|
| DF-1 | Nombre público | Riostra, Tensegra o Stresia (ver [experiments/naming.md](experiments/naming.md)) | Prueba de nombres en la encuesta E-8 antes de elegir. |
| DF-8 | Licencia del motor (ADR-018) | (a) Motor propietario; formatos y datos de Strukt Lab abiertos. (b) Motor source-available, como tldraw: gratis para uso no comercial y con licencia comercial. (c) Motor MIT. | **(a)** ahora. Abrir después es posible; cerrar algo que ya se abrió, no. Revisar (b) en la Etapa 2. |
| ADR-013 | Proveedor de cobro | Paddle o Polar | Decidir después de hablar con un contador colombiano. |

> Resueltas después: DF-1 con el nombre **Ductila** ([experiments/naming.md](experiments/naming.md)); DF-8 con una licencia propietaria para todo el repositorio, [ADR-019](adr/ADR-019-proprietary-license.md) (2026-12-04).

---

## 11. Qué sigue

1. Revisar esta fase: alcance, ADRs, plan y criterios de salida.
2. Resolver DF-1 y DF-8.
3. Con la Fase E aprobada termina la planificación. El siguiente paso es el H0: los experimentos con prototipos desechables que confirman los ADR-002, ADR-005 y ADR-014.
