# Fase A — Strukt: el producto completo

> Estado: **aprobado** el 2026-12-01.
> Propósito: describir Strukt como si todas sus fases ya estuvieran construidas. Este documento es la base sobre la que se hace el análisis de pros y contras (Fase B). Aquí no se decide qué se construye primero ni cómo se cobra; eso viene en las fases D y E.

## Cómo leer este documento

- Cada módulo tiene un código (M = núcleo y experiencia, P = producto o línea de negocio, T = plataforma transversal). Las fases siguientes usarán estos códigos para referirse a cada pieza.
- La etiqueta **Origen** dice de dónde sale cada pieza:
  - **[Whitepaper]**: aparece en el whitepaper "Análisis de STRUKT".
  - **[Propuestas]**: aparece en una o más de las cuatro propuestas (Gemini, ChatGPT, Grok, Claude).
  - **[Nuevo]**: no aparece en ningún documento; lo propongo yo.
- Las **preguntas abiertas** de cada módulo no se responden aquí. Son la materia prima de la Fase B.

---

## 1. Visión en una frase (provisional)

**Strukt es un motor de simulación de arquitectura de software: diseñas un sistema, lo ves como una estructura física y lo sometes a cargas y fallas para comprobar si resiste antes de construirlo.**

Principio rector del producto completo:

> **Un modelo, muchas vistas. Un motor, muchos productos.**

Todo Strukt se apoya en dos piezas: un **modelo** de arquitectura (un grafo) y un **motor** que simula ese modelo. El editor 2D, la ciudad 3D, los niveles educativos, las evaluaciones de contratación y el gemelo digital empresarial son formas distintas de crear, mirar y evaluar ese mismo modelo con ese mismo motor.

---

## 2. Mapa de capas

```mermaid
flowchart TB
  subgraph C0["Capa 0 — Núcleo"]
    M1["M1 Modelo de arquitectura"]
    M2["M2 Motor de simulación"]
    M3["M3 Catálogo de componentes"]
    M4["M4 Escenarios"]
    M5["M5 Integridad y evaluación"]
  end

  subgraph C1["Capa 1 — Experiencia"]
    M6["M6 Editor 2D"]
    M7["M7 Mundo 3D"]
    M8["M8 Vista de métricas"]
    M9["M9 Replays y compartir"]
    M10["M10 Strukt as Code e importación"]
    M11["M11 Asistente IA"]
  end

  subgraph C2["Capa 2 — Productos"]
    P1["P1 Sandbox"]
    P2["P2 Academy"]
    P3["P3 Assess"]
    P4["P4 Teams"]
    P5["P5 Edu"]
    P6["P6 Enterprise / Live"]
    P7["P7 FinOps"]
    P8["P8 Comunidad"]
    P9["P9 API y Embed"]
  end

  subgraph C3["Capa 3 — Plataforma transversal"]
    T["T1–T9: identidad, facturación, persistencia, telemetría, seguridad, i18n, infraestructura, calibración, contenido"]
  end

  C0 --> C1 --> C2
  C3 -. soporta .-> C0
  C3 -. soporta .-> C1
  C3 -. soporta .-> C2
```

---

## 3. Capa 0 — Núcleo

Estas cinco piezas no las ve el usuario como "producto", pero todo lo demás depende de ellas. Son las decisiones más difíciles de cambiar después.

### M1 — Modelo de arquitectura (Strukt Model)
**Origen:** [Propuestas] (ChatGPT: "el núcleo es un grafo + reglas") + [Nuevo] (versionado, niveles, formato abierto).

Representación formal de un sistema de software como un grafo tipado.

- **Nodos**: cliente, CDN, API gateway, balanceador, servicio, worker, base de datos SQL o NoSQL, cache, cola o stream, almacenamiento de objetos, servicio externo, etc.
- **Relaciones**: llamada síncrona, evento asíncrono, lectura, escritura, replicación.
- **Propiedades por nodo**: capacidad por instancia, número de instancias, autoescalado, timeouts, reintentos, circuit breaker, límites de conexiones, costo.
- **Agrupaciones**: zonas, regiones, dominios o bounded contexts.
- **Niveles de zoom** inspirados en el modelo C4 (contexto, contenedores, componentes).
- **Formato**: serializable (JSON con esquema), versionado, comparable entre versiones (diff).

**Preguntas abiertas:** ¿qué nivel de detalle es el mínimo útil sin volver el modelado tedioso? ¿Se adopta C4 tal cual o una variante propia? ¿Cómo se migran modelos viejos cuando el esquema cambie?

### M2 — Motor de simulación (Strukt Engine)
**Origen:** [Whitepaper] (motor de física, Loders, cargas estática, dinámica y corrupta) + [Propuestas] (Gemini: heurísticas de colas detrás del 3D; ChatGPT: score transparente) + [Nuevo] (separación total entre simulación y física visual, determinismo).

El motor que decide qué pasa con una arquitectura bajo carga. Su diseño es la decisión técnica más importante de Strukt.

- **No es un motor de física.** Es un simulador de colas y flujo sobre el grafo. La física (gravedad, colisiones, escombros) solo existe en la capa visual (M7).
- **Determinista**: mismo modelo + mismo escenario + misma semilla = mismo resultado, siempre y en cualquier máquina.
- **Sin interfaz (headless)**: corre igual en el navegador (Web Worker o WebAssembly) y en el servidor (evaluaciones, validación, procesos en lote, CI).
- **Qué simula**:
  - Tráfico de entrada variable en el tiempo (picos, rampas, patrones diarios).
  - Capacidad y utilización por nodo, colas, latencia (ley de Little), errores.
  - Propagación de latencia por cadenas síncronas, timeouts, tormentas de reintentos, fallas en cascada.
  - Absorción de picos por colas asíncronas (backpressure).
  - Patrones de resiliencia: reintento con backoff, circuit breaker, bulkhead, rate limiting, autoescalado con retraso, cache con tasa de acierto, réplicas de lectura.
  - Fallas inyectadas: caída de nodo, latencia degradada, partición de red, pérdida de una zona.
  - Carga maliciosa o corrupta ("Loders explosivos" del whitepaper): ataques, datos malformados.
  - Costo por hora de cada recurso.
- **Salida**: serie de tiempo de métricas por nodo y por relación, más una lista de eventos (falla, recuperación, saturación).

**Preguntas abiertas:** ¿simulación por pasos de tiempo o por eventos discretos? ¿Qué tan fiel tiene que ser para que un senior le crea, y cómo se demuestra? ¿Qué conceptos quedan fuera porque el modelo no los representa bien (consistencia eventual, condiciones de carrera)? ¿Hasta qué tamaño de grafo corre fluido en un navegador?

### M3 — Catálogo de componentes y perfiles
**Origen:** [Whitepaper] (materiales: madera, acero, adamantium) + [Propuestas] (advertencias sobre "Python = madera") + [Nuevo] (perfiles calibrados, extensibilidad).

Biblioteca de tipos de nodo con valores por defecto realistas.

- **Perfiles de componente**: "Postgres estándar", "Redis", "Kafka", "Lambda", etc., con capacidad, latencia y costo aproximados.
- **Perfiles de runtime**: modelo de concurrencia (event loop, hilos, procesos, actores), arranque en frío, rendimiento por instancia. Aquí es donde viven los "materiales": son la piel visual de un perfil de runtime con propiedades medibles, no un juicio sobre un lenguaje.
- **Extensible**: se pueden agregar tipos de nodo nuevos sin tocar el motor (sistema de plugins o definiciones declarativas).

**Preguntas abiertas:** ¿de dónde salen los números por defecto y cómo se justifican? ¿Se muestran nombres de lenguajes o solo modelos de concurrencia? ¿Quién mantiene el catálogo cuando las tecnologías cambian?

### M4 — Escenarios (Strukt Scenario)
**Origen:** [Whitepaper] (pruebas de fuego, desafíos con presupuesto) + [Propuestas] (3 escenarios: pico, caída de dependencia, latencia) + [Nuevo] (formato declarativo reutilizable por todos los productos).

Un escenario es un archivo declarativo que define una prueba:

- Arquitectura inicial (opcional; vacía en el Sandbox, rota a propósito en un nivel educativo).
- Perfil de tráfico en el tiempo.
- Eventos de caos programados ("en el minuto 3 cae la zona A").
- Restricciones: presupuesto, componentes permitidos, tiempo.
- Condiciones de éxito expresadas como objetivos de servicio (SLO): latencia p99 menor a X, tasa de error menor a Y, costo menor a Z.
- Regla de puntuación.

El mismo formato sirve para niveles de Academy, desafíos de entrevista, evaluaciones de Assess, tareas de Edu, pruebas de equipo en Teams y verificaciones en CI en Enterprise. **El contenido educativo y de evaluación se vuelve datos, no código.**

**Preguntas abiertas:** ¿cómo se evita que un escenario tenga una sola solución "correcta" memorizable? ¿Cómo se versiona un escenario sin invalidar puntuaciones anteriores?

### M5 — Integridad y evaluación (Reporte de Integridad Estructural)
**Origen:** [Whitepaper] (integridad estructural formalizada, propagación de antipatrones) + [Propuestas] (ChatGPT: Structural Integrity Score explicable, hallazgos y recomendaciones).

Combina dos análisis en un reporte explicable:

- **Análisis estático del grafo**: puntos únicos de falla, cadenas síncronas largas, ciclos de dependencia, exceso de dependencias de un nodo, acoplamiento.
- **Resultado dinámico**: qué pasó en la simulación, cuándo y por qué.
- **Salida**: puntuación con desglose, hallazgos priorizados y recomendaciones ("agrega una cola entre A y B", "este servicio necesita circuit breaker"). Cada hallazgo explica la regla que lo generó; nada es "magia".

**Preguntas abiertas:** ¿cómo se pondera la puntuación sin que sea arbitraria? ¿Quién valida que las recomendaciones sean correctas?

---

## 4. Capa 1 — Experiencia

### M6 — Editor 2D (lienzo técnico)
**Origen:** [Whitepaper] + [Propuestas] (todas).

Lienzo de arrastrar y soltar con notación técnica estándar. Conexiones, panel de propiedades, plantillas (monolito, tres capas, hexagonal, microservicios básicos), validación en vivo (avisos de conexiones inválidas) y zoom semántico por niveles C4.

**Preguntas abiertas:** ¿cómo se logra que modelar tome minutos y no horas? ¿Teclado y atajos para usuarios avanzados?

### M7 — Mundo 3D (vista civil)
**Origen:** [Whitepaper] (ciudad, edificios, Loders, colapso) + [Propuestas] (Claude sugería isométrico en lugar de 3D completo).

Traducción determinista del modelo a una estructura física:

- Disposición automática (layout) de edificios sin superposiciones.
- Reglas fijas y explicables: tipo de nodo → tipo de edificio; capacidad → tamaño; relaciones → puentes o calles; datos → cimientos; colas → tanques que se llenan.
- Representación de la simulación: Loders cayendo y acumulándose, grietas y deformación según la utilización, colapso cuando un nodo falla, escombros y humo.
- Leyenda siempre visible, para que el 3D sea un lenguaje y no decoración.
- Alternativa accesible para quien no puede o no quiere usar 3D (ver M8).

**Preguntas abiertas:** ¿3D completo o isométrico? ¿Estilo visual (low-poly, maqueta, blueprint)? ¿Rendimiento en laptops comunes? ¿Funciona en móvil para ver replays?

### M8 — Vista de métricas (modo técnico)
**Origen:** [Propuestas] (Claude: modo técnico frente a modo civil) + [Nuevo].

Paneles con las mismas cifras que produce el motor: latencia p50 y p99, throughput, errores, utilización y costo por nodo. Es para el ingeniero que quiere números, no metáforas, y para la accesibilidad.

### M9 — Replays y compartir
**Origen:** [Propuestas] (Gemini: URL pública como motor viral) + [Nuevo] (replays deterministas, embed).

- Un replay es modelo + escenario + semilla. Como el motor es determinista, el replay se reproduce idéntico sin guardar video.
- Link público, embebible en blogs, README de GitHub y Notion.
- Exportación a imagen, GIF y video.
- Galería pública de arquitecturas y colapsos.

### M10 — Strukt as Code e importación/exportación
**Origen:** [Propuestas] (Gemini: diagramas como código, Mermaid, PlantUML, D2; Docs: exportar a Terraform/Pulumi) + [Nuevo] (importación estática sin credenciales).

- **Lenguaje textual propio (DSL)** equivalente al editor visual, para quien prefiere escribir y versionar en git.
- **Importar** desde Mermaid, Structurizr/C4, docker-compose, manifiestos de Kubernetes y Terraform, leyendo los archivos sin pedir acceso a la nube.
- **Exportar** a imagen, Mermaid y un esqueleto de infraestructura como código (Terraform o Pulumi).

**Preguntas abiertas:** ¿DSL propio o adoptar uno existente? ¿Qué tan fiel puede ser una importación desde Terraform?

### M11 — Asistente IA (Strukt Copilot)
**Origen:** [Whitepaper] (IA generativa y modelos de mundo, como visión) + [Nuevo] (casos de uso concretos).

- Texto a arquitectura: "describe tu sistema" y la IA genera el modelo (vía el DSL de M10).
- Explicar un colapso en lenguaje natural usando el reporte de M5.
- Sugerir mejoras y comparar alternativas.
- Tutor socrático en Academy (pistas sin dar la respuesta).
- Generar escenarios nuevos.

**Preguntas abiertas:** costo por uso de los modelos de lenguaje; cómo evitar que la IA resuelva los desafíos por el usuario (sobre todo en Assess); qué pasa cuando la IA se equivoca.

---

## 5. Capa 2 — Productos y líneas de negocio

Cada producto es una combinación de piezas de las capas 0 y 1, más contenido y funciones propias.

### P1 — Strukt Sandbox
**Origen:** [Propuestas] (Gemini: Sandbox Comunitario).

Lienzo libre más escenarios estándar. Es la puerta de entrada al producto y la fuente principal de contenido compartible.

### P2 — Strukt Academy
**Origen:** [Whitepaper] (biomas: Valle del Monolito, Archipiélago de Microservicios, Data Foundry; "Efecto Froggy") + [Propuestas] (planetas, bosses conceptuales, preparación de entrevistas).

- Currículo progresivo organizado en mundos o biomas temáticos.
- Niveles construidos como escenarios (M4): una arquitectura rota que hay que reparar o un requisito que hay que cumplir con presupuesto limitado.
- "Bosses" conceptuales: escenarios difíciles que combinan varios conceptos.
- Ruta de preparación de entrevistas con casos clásicos (acortador de URLs, chat, feed, streaming de video, pagos).
- Progreso, rachas y certificados.

**Preguntas abiertas:** costo de producir y mantener el currículo; qué pasa con el usuario después de conseguir el trabajo (abandono).

### P3 — Strukt Assess
**Origen:** [Whitepaper] (prueba de puente para reclutamiento, reporte de integridad para empresas) + [Propuestas] (ChatGPT: segunda línea, riesgos éticos).

- Evaluaciones estandarizadas de diseño de sistemas para procesos de contratación.
- Tiempo límite, grabación del proceso de diseño (no solo del resultado), controles contra trampa.
- Reporte para el reclutador con puntuación calibrada y explicación.
- Integración con sistemas de seguimiento de candidatos (ATS) como Greenhouse o Lever.

**Preguntas abiertas:** validez de la prueba como predictor de desempeño; sesgo; uso de IA por parte del candidato; normativa sobre evaluaciones automatizadas en contratación.

### P4 — Strukt Teams
**Origen:** [Propuestas] (Claude: comunicación en equipos; Gemini: Team Fabricator; ChatGPT: B2B self-serve).

- Espacios de trabajo por equipo, colaboración en tiempo real y comentarios.
- Historial de versiones del modelo y comparación entre versiones.
- Flujo de revisión de diseño: adjuntar arquitectura y reporte de integridad a un RFC o ADR.
- Plantillas y catálogo propios de la organización.
- Modo lectura para personas no técnicas (PM, gerencia).

### P5 — Strukt Edu (instituciones)
**Origen:** [Propuestas] (licencias para bootcamps y universidades) + [Nuevo] (panel docente, LMS).

- Licencias para universidades y bootcamps.
- Panel docente: asignar escenarios, calificación automática, seguimiento del grupo.
- Integración con plataformas de aprendizaje (LTI: Canvas, Moodle).

### P6 — Strukt Enterprise / Live
**Origen:** [Whitepaper] (gemelo digital, sistema de gestión autónoma) + [Propuestas] (arquitectura viva, conexión a repositorios, health reports).

- Inicio de sesión corporativo (SSO/SAML), aprovisionamiento de usuarios (SCIM), auditoría.
- Sincronización con repositorios: lectura de IaC y manifiestos en CI para mantener el modelo actualizado.
- Calibración con observabilidad real (OpenTelemetry, Prometheus, Datadog): el modelo usa capacidades y latencias medidas, no supuestas. Eso lo convierte en un gemelo digital.
- Detección de desvío entre el diseño aprobado y la infraestructura real.
- Verificación en CI: "este cambio hace que la arquitectura no resista el escenario Black Friday".

### P7 — Strukt FinOps
**Origen:** [Whitepaper] (Cloudcraft, simulación de costos) + [Propuestas] (Gemini: cuantificación financiera del estrés).

- Costo por escenario y comparación costo frente a resiliencia.
- Precios de distintos proveedores de nube.

**Pregunta abierta:** ¿es un producto aparte o una función de Teams y Enterprise?

### P8 — Strukt Comunidad
**Origen:** [Propuestas] (galerías públicas, Reddit y Hacker News como canal) + [Nuevo] (creadores, desafíos semanales, duelos).

- Escenarios y plantillas creados por usuarios.
- Desafíos semanales y tablas de clasificación.
- Duelos "arquitecto contra caos": una persona diseña y otra configura el ataque.
- Programa para creadores de contenido de system design, con posible reparto de ingresos.

### P9 — Strukt API y Embed (licenciar el motor)
**Origen:** [Nuevo].

- API pública para correr simulaciones desde código o CI.
- Componente embebible para que otras plataformas educativas (cursos, blogs técnicos, plataformas de entrevistas) usen el motor dentro de su propio contenido.

**Pregunta abierta:** ¿convierte a competidores en clientes o les regala la tecnología?

---

## 6. Capa 3 — Plataforma transversal

| Código | Pieza | Qué cubre | Origen |
|---|---|---|---|
| T1 | Identidad y organizaciones | Usuarios, organizaciones (multi-tenant), roles y permisos | [Nuevo] |
| T2 | Facturación | Planes, asientos, licencias, impuestos internacionales | [Propuestas] (Stripe) |
| T3 | Persistencia y versionado | Proyectos, versiones del modelo, migraciones de esquema | [Nuevo] |
| T4 | Telemetría de producto | Eventos de uso, embudos, privacidad | [Nuevo] |
| T5 | Seguridad y cumplimiento | SOC 2 (Enterprise), GDPR, datos de candidatos (Assess) | [Propuestas] |
| T6 | Internacionalización | Español e inglés como mínimo | [Propuestas] (Grok) |
| T7 | Infraestructura y operación | Hosting, CDN para recursos 3D, simulación en servidor, costo de IA | [Nuevo] |
| T8 | Laboratorio de calibración | Arquitecturas de referencia reales sometidas a pruebas de carga reales (por ejemplo con k6) para contrastar y ajustar el motor; resultados publicados | [Nuevo] |
| T9 | Herramientas de contenido | Editor interno de escenarios y niveles, pruebas automáticas de que cada nivel tiene solución | [Nuevo] |

T8 merece atención especial: es la respuesta directa al mayor riesgo que señalan las cuatro propuestas (que la simulación no sea creíble). Si Strukt puede mostrar "nuestro motor predijo el colapso con un error de X% frente a una prueba de carga real", la credibilidad deja de ser una opinión.

---

## 7. Dependencias entre módulos

| Módulo | Depende de |
|---|---|
| M2 Motor | M1, M3 |
| M3 Catálogo | M1 |
| M4 Escenarios | M1, M2 |
| M5 Integridad | M1, M2, M4 |
| M6 Editor 2D | M1, M3 |
| M7 Mundo 3D | M1, M2 |
| M8 Vista de métricas | M2 |
| M9 Replays | M1, M2 (determinismo), M4 |
| M10 Strukt as Code | M1 |
| M11 Asistente IA | M1, M5, M10 |
| P1 Sandbox | M4, M6, M7, M8, M9 |
| P2 Academy | P1, M5, T9 (y M11 para el tutor) |
| P3 Assess | M2 en servidor, M4, M5, T5 |
| P4 Teams | M6, M9, T1, T3, colaboración en tiempo real |
| P5 Edu | P2, T1, lógica de calificación de P3 |
| P6 Enterprise / Live | M10, P4, T5, T8 |
| P7 FinOps | M2 (modelo de costos), M3 (precios) |
| P8 Comunidad | M4, M9, T1 |
| P9 API y Embed | M2, M4, M5, T1, T2 |

Lectura rápida: **M1 (modelo) y M2 (motor) sostienen todo**. Un error de diseño en cualquiera de los dos se propaga a los nueve productos. Por eso serán el centro de la Fase E.

---

## 8. Límites provisionales: lo que Strukt no es

Estos límites se validan o se corrigen en la Fase B.

- **No es una herramienta de monitoreo (APM).** Puede calibrarse con datos reales (P6), pero no reemplaza a Datadog o Grafana.
- **No es una herramienta de pruebas de carga.** No genera tráfico real contra sistemas reales; simula.
- **No es un diagramador genérico.** No compite en dibujar cualquier cosa; compite en evaluar arquitecturas.
- **No promete predicción exacta de rendimiento.** Promete detectar fragilidad estructural y comparar alternativas con reglas explícitas.

---

## 9. Glosario

| Término | Significado en Strukt |
|---|---|
| Modelo | El grafo que describe una arquitectura (M1). |
| Motor | El simulador determinista que evalúa el modelo bajo carga (M2). |
| Prueba de fuego | Ejecución de un escenario sobre un modelo. |
| Escenario | Definición declarativa de tráfico, caos, restricciones y condiciones de éxito (M4). |
| Loders | Representación visual de las unidades de tráfico que caen sobre la estructura en el mundo 3D. |
| Material | Piel visual de un perfil de runtime con propiedades medibles (M3). |
| Bioma / mundo | Agrupación temática de niveles en Academy. |
| Boss | Escenario difícil que combina varios conceptos. |
| Reporte de Integridad | Resultado explicable de evaluar un modelo: puntuación, hallazgos y recomendaciones (M5). |
| Replay | Reproducción exacta de una prueba de fuego a partir de modelo, escenario y semilla. |
| Calibración | Ajuste del motor contra mediciones de sistemas reales (T8). |

---

## 10. Qué viene después

Al aprobar este mapa, la **Fase B** analiza pros y contras de todo lo anterior en 12 dimensiones: problema y mercado, metáfora, rigor de la simulación, viabilidad técnica, UX, competencia y defensa, negocio, distribución, equipo y ejecución, legal y ética, finanzas, y riesgo de la IA. Cada debilidad tendrá código, severidad, probabilidad y evidencia con fuentes.

Para revisar en esta fase:
1. ¿Falta alguna pieza que tengas en mente?
2. ¿Sobra alguna que definitivamente no quieres en el producto completo?
3. ¿Estás de acuerdo con el principio "un modelo, muchas vistas; un motor, muchos productos"?
