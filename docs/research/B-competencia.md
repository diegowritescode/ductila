# Fase B — Competencia

> Fecha de la investigación: 2026-12-01. Todas las fuentes se consultaron ese día salvo que se indique otra cosa.
> Alcance: simuladores de arquitectura, preparación de entrevistas de system design, diagramación y modelado, evaluación técnica para contratación, arquitectura empresarial y salud de código, y herramientas de IA que generan o revisan arquitecturas.
> Convenciones: **[Hecho]** = dato verificado en la fuente citada (a menudo autodeclarado por la empresa, y se dice cuando lo es). **[Estimación]** = cifra de un tercero. **[Inferencia]** = conclusión mía. La confianza de cada hallazgo importante va como (confianza alta, media o baja).
> Limitación: el presupuesto de búsquedas web de la sesión se agotó antes de terminar. No pude verificar algunos datos: precios de Hava, Holori y Codemia; financiación de Eraser; tracción de Hello Interview; precio de AWS Skill Builder; herramientas de trampa en entrevistas como Cluely. Donde faltan, lo digo.

---

## 1. Resumen

- **El núcleo de Strukt ya existe, y repetido.** Encontré al menos 15 simuladores de system design lanzados entre 2025 y 2026. En todos se diseña un grafo de componentes, se le inyecta tráfico y se provocan fallas de forma interactiva. Varios son open source (MIT) y gratuitos, y tienen motores serios: simulación de eventos discretos en Rust o Go compilado a WebAssembly, ejecución determinista con semilla, percentiles medidos. Los más avanzados son StackMonkey, Breakscale, SysSimulator y PRISM. Diseñar y simular carga y fallas ya no es una idea nueva (confianza alta).
- **Nadie ha convertido la simulación en un negocio grande.** Casi todos son gratis, los publicó una sola persona y tuvieron poca tracción en sus lanzamientos: de 1 a 6 puntos en Hacker News. Las excepciones son por estrellas en GitHub: Server Survival, un tower defense 3D de arquitectura cloud, tiene 6.5k, y Breakscale tiene 2.6k. El único que cobra de forma clara es PRISM: USD 5.99 por 14 días o 13.19 al mes, con "2,300+ engineers" autodeclarados (confianza alta en el hecho, media en la interpretación).
- **La metáfora 3D y el formato de juego tampoco están libres.** Server Survival usa Three.js en 3D, con campaña de 25 niveles, sandbox y presupuesto. k8sgames enseña Kubernetes en 3D. En Steam hay simuladores de proveedor cloud con buenas reseñas, como Uptime: A Cloud Provider Sim, con 92 % positivas de 85. No encontré a nadie que use la metáfora de una estructura civil que se agrieta y colapsa (confianza media).
- **Los líderes de preparación de entrevistas no simulan, pero tienen la audiencia y el dinero.** ByteByteGo dice tener más de 5 millones de usuarios. Un tercero estima sus ingresos de 2024 en USD 3.5 M. Exponent, ahora Aced, dice tener más de 1 millón de candidatos. Hello Interview cobra 89 USD al año. DesignGurus llega a 1,467 USD por acceso de por vida. Todos enseñan con texto, video, pizarras y feedback de IA. Ninguno ejecuta una simulación. Integrar un motor MIT les costaría poco (confianza alta).
- **En contratación, el system design se califica a mano o con entrevistadores humanos.** HackerRank tiene preguntas de diagrama en draw.io que se califican manualmente. Karat usa entrevistadores humanos, con un precio estimado por terceros de 200 a 280 USD por entrevista. No encontré ninguna plataforma que califique el diseño ejecutándolo. Es un hueco real para Assess, aunque tiene barreras legales y de canal (confianza media).
- **En diagramación, la amenaza más cercana para Teams y Enterprise es Eraser.** Ya ofrece revisiones de arquitectura hechas por un agente, validación contra reglas y mapas donde se puede preguntar "what if this fails?" y reproducir flujos. Dice tener más de 5,000 clientes. IcePanel, Structurizr, LikeC4, Ilograph, Cloudcraft y Brainboard no simulan carga (confianza alta).
- **Nadie ha validado su simulador contra sistemas reales.** StackMonkey valida contra fórmulas de colas, con un error de alrededor de 5 % en la latencia media. Breakscale verifica que no se pierdan solicitudes y que la utilización quede en rango. La calibración pública contra pruebas de carga reales (T8) y el gemelo digital calibrado con observabilidad (P6) siguen sin dueño (confianza media).
- **La simulación determinista vale mucho en otro segmento.** Antithesis, que hace pruebas por simulación determinista sobre código real, levantó USD 105 M en diciembre de 2025 con una valoración de 525 M. Eso valida la categoría en enterprise, pero es otra capa y no compite con Strukt (confianza alta).

---

## 2. Tabla comparativa

Las cifras de tracción son autodeclaradas salvo que digan "est." (estimación de un tercero). "Sí" en la columna de simulación significa que el producto ejecuta un modelo con tráfico y fallas. "Parcial" significa que tiene algo parecido, como reproducir flujos o validar reglas, sin un motor de carga.

| Competidor | Categoría | Qué hace | ¿Simula? | Precio | Tracción | Fuente (fecha del dato) |
|---|---|---|---|---|---|---|
| StackMonkey | Simulador | Simulador de eventos discretos determinista (M/M/c/K, Erlang). Importa draw.io y fotos de pizarra con IA. Retos de entrevista puntuados y revisión con IA | Sí | Gratis hoy | No publica | stackmonkey.dev (2026-12-01) |
| Breakscale | Simulador open source | Eventos discretos con percentiles medidos y 33 componentes. Fallas de nodo y de conexión. "Can you break it?" busca el conjunto mínimo de fallas que rompe un objetivo. Funciona en el navegador, en VS Code y como servidor MCP | Sí | Gratis, MIT | 2.6k estrellas, 253 forks | github.com/workersio/breakscale (2026-12-01) |
| PRISM | Simulador + preparación de entrevistas | Simula tráfico. Modos Learn (61 arquitecturas), Fix (45 incidentes) y mock interview con IA en 4 rondas | Sí | 0 / 5.99 USD por 14 días / 13.19 USD al mes | "2,300+ engineers", "1,200+ designs" | prismhld.com (2026-12-01) |
| SysSimulator | Simulador | Eventos discretos en Rust a WASM, 18 tipos de componente, 56 plantillas, 28 escenarios de caos, costo AWS aproximado | Sí | Gratis | "1.2k+ simulations run". HN: 2 puntos | syssimulator.com; HN (≈may 2026) |
| System Designer | Juego educativo | 82 problemas, 41 lecciones, "día de tráfico" con picos y caídas, tabla de clasificación | Sí (modelo no explicado) | Gratis, MIT | 6 estrellas | systemdesigner.io; GitHub (2026-11-30) |
| Server Survival | Juego (tower defense 3D) | Infraestructura cloud contra tráfico y DDoS. 26 servicios, campaña de 25 niveles, sandbox, presupuesto y reputación | Sí (de juego) | Gratis, MIT | 6.5k estrellas, 725 forks. Show HN: 6 puntos | GitHub (2026-12-01); HN (2025-11-23) |
| Crucible | Simulador open source | Go/TinyGo a WASM en un Web Worker. 23 componentes, 9 reglas de lint, costo y SLO por nodo | Sí | Gratis, MIT | 1 estrella | github.com/Isidorsson/crucible (2026-12-01) |
| ServerSloth | Simulador | "212+ real components" (EC2, Aurora, Kafka...), fallas de zona | Sí | Gratis | 1 voto en Product Hunt | Product Hunt (≈nov 2026) |
| SysBreak | Simulador | Escenarios guiados ("Black Friday", "Shark Tank"), sandbox | Sí (profundidad no verificada) | No publica; exige registro | HN: 1 punto | hnshowcase (2026-10-28) |
| PaperDraw | Simulador | Lienzo con capacidad y latencia configurables, simulación de tráfico | Sí | No publica | HN: 2 puntos | HN (2026-03-02) |
| Loadsketch, robustdesign.io, System Design in Depth, ArchScope, SDSim, Sr. Architect | Simuladores menores | Variantes del mismo concepto. System Design in Depth trae 32 simuladores dentro de un currículo gratis | Sí | Gratis o no publica | 1 a 3 puntos en HN | HN y dev.to (dic 2025 a nov 2026) |
| System Design Sandbox | Práctica con IA | Arrastrar componentes y recibir feedback de IA (Gemini 2.5 Flash) | No | Gratis | 3 votos en Product Hunt | Product Hunt (2025) |
| k8sgames | Juego 3D | Simulación 3D de Kubernetes en el navegador | Sí (de juego) | Gratis, Apache-2.0 | 855 a 1.2k estrellas (fuentes en conflicto) | dev.co, ecosyste.ms (abr 2026) |
| Uptime: A Cloud Provider Sim | Juego (Steam) | Simulador en primera persona de un proveedor cloud: red, servicios, fallas que salen del modelo | Sí (de juego) | COL$ 26,999 | 92 % positivas de 85 reseñas | Steam (early access desde 2026-07-17) |
| AWS Cloud Quest / SimuLearn | Aprendizaje gamificado | Juego de roles en la nube con 9 roles. Clientes simulados con IA. Se construye en AWS real | No (laboratorios reales) | Acceso gratis limitado; completo con suscripción Skill Builder (precio no verificado) | No publica | aws.amazon.com (2026-12-01) |
| JMT (Java Modelling Tools) | Académico | Redes de colas y análisis what-if para planificación de capacidad | Sí (analítico) | Gratis, open source | Uso académico | Imperial College (paper) |
| Hello Interview | Preparación de entrevistas | 66 problemas de práctica guiada, entrevistas en vivo con IA calibradas contra más de 10,000 mocks humanos | No | 47 USD al mes / 89 USD al año / 299 USD de por vida | No publica | hellointerview.com/pricing (2026-12-01) |
| ByteByteGo | Preparación de entrevistas | Cursos de texto ilustrado, boletín, libros | No | No visible en la portada | "5 million+", boletín con 1.35M+ suscriptores. Est. USD 3.5 M de ingresos (2024) | bytebytego.com; GetLatka |
| DesignGurus (Grokking) | Preparación de entrevistas | Cursos. Los mocks con IA son solo de código | No | 165 USD al mes; 430 USD al año; 1,467 USD de por vida | No publica | designgurus.io/pricing (2026-12-01) |
| Codemia | Preparación de entrevistas | Pizarra interactiva, evaluación y coaching con IA, de 120 a 210 problemas de system design (cifras inconsistentes en su web) | No | No encontrado | "thousands of engineers" | codemia.io (2026-12-01) |
| Aced (antes Exponent) | Preparación de entrevistas | Cursos, mocks entre pares y con coach, asistente de IA "Ace" | No | Pro reportado en 72 USD al año (tercero) | "1 million+" candidatos, 40 universidades | Blog de Aced (≈ago 2026) |
| interviewing.io | Mocks con humanos | Mocks con ingenieros de FAANG. Entrevistador de system design con IA gratis | No | Desde 179 USD por sesión (est.) | No verificada | PracHub, noon.ai (oct 2026) |
| IGotAnOffer | Coaching | Coaches por créditos: 2 a 5 créditos por hora, cada crédito entre 40 y 50 USD | No | ≈80 a 250 USD por hora (mi cálculo) | No verificada | igotanoffer.com; PracHub (2026) |
| Educative | Cursos | Grokking propio y mocks con IA | No | Datos en conflicto: 59 USD al mes o 199.99 USD al año (terceros) | No verificada | Reseñas de terceros (2026) |
| Eraser | Diagramación + IA | Diagramas con IA, Eraserbot, agente que revisa arquitectura y seguridad, reglas, "what if this fails?", MCP | Parcial | 0; 45 USD por miembro al mes (pago anual); Enterprise a medida | "5,000+ customers" | eraser.io (2026-12-01) |
| IcePanel | Modelado C4 | Modelo C4, flujos, diseños de estado futuro, descripciones generadas con IA | No | 0; 40 y 80 USD por editor al mes | Respaldada por YC; logos (Cisco, BMW) | icepanel.io/pricing (2026-12-01) |
| Structurizr | Modelado C4 como código | DSL, versión local y servidor, exportación, servidor MCP | No | Licencia para la versión enterprise | No publica | structurizr.com (2026-12-01) |
| LikeC4 | Modelado open source | DSL inspirado en C4, diagramas vivos generados desde código | No | Gratis, MIT | 6.2k estrellas | GitHub (2026-12-01) |
| Ilograph | Diagramas interactivos | Diagramas con perspectivas, versión de escritorio y para Confluence | No | 0; Pro 18 a 22 USD; Team 25 a 30 USD por editor | No publica | ilograph.com/pricing (2026-12-01) |
| Cloudcraft (Datadog) | Diagramas de nube viva | Diagramas automáticos de cuentas AWS, Azure, GCP y OCI, con capas de Datadog | No | 0 con cualquier suscripción de Datadog | Base de clientes de Datadog | cloudcraft.co/pricing (2026-12-01) |
| Brainboard | Diseño visual a IaC | Diagrama a Terraform, CI/CD, detección de desvío | No | 0; Pro 99 USD por usuario al mes | No publica | brainboard.co/pricing (2026-12-01) |
| Multiplayer | Depuración | Giró hacia un agente que conecta agentes de código con producción para corregir bugs | No | No publica | Logos (IKEA, SAP) | multiplayer.app (2026-12-01) |
| Excalidraw+ | Pizarra | Pizarra con IA: texto a diagrama, MCP en beta | No | 0 (10 pedidos de IA al día); 6 USD por usuario al mes (100 al día) | No publica | plus.excalidraw.com (2026-12-01) |
| tldraw | Lienzo y SDK | SDK de lienzo. El experimento "Make Real" está archivado desde feb 2026 | No | SDK ≈6,000 USD al año (est.) | Serie A de USD 10 M (abr 2025) | tldraw.dev |
| Lucid (Lucidchart, Lucidscale) | Diagramación | Diagramas generados con IA. Lucidscale visualiza la nube | No | Desde 9 USD al mes (est.); Lucidscale con precio de ventas | No verificada | xpay, G2 (2026) |
| Miro | Pizarra | Créditos de IA y llamadas MCP | No | 8 y 20 USD por miembro al mes (pago anual) | No verificada | Terceros (feb a oct 2026) |
| HackerRank | Evaluación técnica | Preguntas de diagrama en draw.io (calificación manual), pizarra para system design, mock con IA | No | Starter 79 USD al mes (948 al año); Pro 419 USD al mes (est., fuentes en conflicto) | Líder del mercado | Centro de ayuda; PricingSaaS (ago 2026) |
| CodeSignal | Evaluación técnica | Entrevistador con IA, evaluaciones de código asistidas por IA | No (no encontré un marco de system design) | No publica | No verificada | codesignal.com (2025) |
| Karat | Entrevistas con humanos | Entrevistadores humanos, incluido system design | No | 200 a 280 USD por entrevista (est.); mediana de contrato 325k USD al año (est.) | No verificada | Terceros (2026) |
| CoderPad | Entrevistas en vivo | "Drawing Mode", pizarra compartida | No | No encontrado | No verificada | Documentación de CoderPad |
| Codility | Evaluación técnica | La biblioteca de tareas de su plan superior incluye system design | No | ≈1,200 USD al año por 120 invitaciones (est., fuentes en conflicto) | No verificada | codility.com, noon.ai (2026) |
| TestGorilla | Evaluación general | Biblioteca de pruebas. No encontré una prueba de system design | No | 1,620 a 4,800 USD al año (G2) | No verificada | G2 (abr 2026) |
| Ardoq | Arquitectura empresarial | Repositorio de arquitectura empresarial con agentes de IA, modelado de estado futuro, servidor MCP | No (impacto de cambios, sin carga) | No publica | 6 años como líder del Magic Quadrant de Gartner | ardoq.com (2026-12-01) |
| SAP LeanIX | Arquitectura empresarial | Gestión de arquitectura empresarial y de portafolio de aplicaciones, hub de agentes de IA, servidor MCP | No | Por número de aplicaciones, sin límite de usuarios | NPS de 60+ | leanix.net (2026-12-01) |
| CodeScene | Salud de código | Análisis de comportamiento del código y deuda técnica | No | ≈18 a 30 EUR por autor al mes (est.) | No verificada | Terceros (2026) |
| vFunction | Modernización | Contexto arquitectónico en ejecución para asistentes de IA y refactorización | No | No publica | USD 38.2 M levantados en 6 rondas | vfunction.com; CB Insights |
| Google Application Design Center | IA + diseño cloud | Lienzo con el agente de diseño de Gemini, exporta Terraform | No | Parte de Google Cloud | Disponibilidad general (después de abr 2025) | cloud.google.com |
| Antithesis | Simulación determinista (otra capa) | Pruebas por simulación determinista sobre código real | Sí (de software real, no de diseños) | Enterprise | Serie A de USD 105 M, valoración de 525 M (2025-12-03) | PR Newswire, Fortune |

---

## 3. Fichas de los competidores más relevantes

### 3.1 Simuladores que ya hacen el núcleo de Strukt

**StackMonkey** (stackmonkey.dev). Es el competidor que más se parece a la combinación de M2, M4, M5, M10 y M11.
- **Qué hace** [Hecho, 2026-12-01]: un motor de eventos discretos con reloj propio. La página afirma que el mismo diseño da el mismo resultado y muestra semillas como "#8192". Modela tráfico Poisson, tiempos de servicio fijos, exponenciales o lognormales, workers, cores, memoria y tamaño de cola. Incluye límites de conexión, rate limiting, timeouts, reintentos y circuit breakers. Mide p50, p95 y p99, colas, saturación, tasa de acierto de cache y pool de conexiones. Para inyectar fallas se puede detener un nodo, añadir retraso de red, perder un porcentaje de llamadas o cortar enlaces. Tiene botones de caos: pico de 2x, caída de cache y saturación de la base de datos.
- **Contenido**: 10 plantillas dimensionadas para una carga concreta (acortador de URLs a unas 20,000 solicitudes por segundo, chat para 50,000 usuarios...). 9 retos de entrevista en tres niveles, puntuados en 6 criterios: throughput, p99, sobrevivir a la falla, latencia durante la caída, componentes requeridos y presupuesto de máquinas. Escenarios con nombre como "The Retry Storm", "The Cache Goes Down" y "A Slow Provider".
- **Importación e IA**: lee archivos draw.io en el navegador y fotos de pizarra con un modelo de IA (Amazon Nova). La revisión con IA explica los resultados medidos, con un límite de 5 al día.
- **Validación**: dice que la latencia media queda a unos 5 % de la fórmula y la utilización a 2 puntos, pero aclara que eso cubre solo la parte de colas. No valida contra sistemas reales.
- **Precio y tracción**: gratis hoy, con registro de Google. No publica usuarios ni fecha de lanzamiento. No nombra al equipo.
- **Debilidades** [Inferencia]: sin modelo de ingresos visible, solo 2D, sin colaboración de equipo y sin capa educativa progresiva. Aun así, deja sin novedad casi todo el diferenciador técnico de Strukt.
- (Confianza alta en las funciones, que la página describe con detalle. Baja en su tracción.)

**Breakscale** (breakscale.tech, github.com/workersio/breakscale).
- **Qué hace** [Hecho]: simulación de eventos discretos donde cada solicitud es un objeto que viaja por la topología. Los percentiles salen de un buffer de latencias reales, no de multiplicar la media. Tiene 33 componentes: balanceadores, caches, réplicas, shards, autoescaladores, brokers de streams, gateways de WebSocket y funciones serverless. En fallas puede apagar, ralentizar o congelar nodos, y cortar conexiones, perder paquetes, duplicar entregas o perder respuestas. "Reset" repite las fallas en el mismo instante. "Can you break it?" busca fallas que rompen un objetivo y reduce el resultado al conjunto mínimo. Trae 24 ejemplos, 18 retos y 6 reconstrucciones de incidentes reales.
- **Distribución**: funciona en el navegador, como extensión de VS Code y como servidor MCP (`mcp.breakscale.tech`), así que un asistente de IA puede construir y medir diseños con él.
- **Tracción**: 2.6k estrellas y 253 forks el 2026-12-01. Fuentes anteriores daban unas 1.7k, lo que indica que sigue creciendo. Su post en HN (≈sep 2026) tuvo 2 puntos y 3 comentarios.
- **Negocio**: gratis y MIT, sin plan de pago visible. El repositorio aparece bajo la organización "workersio", lo que podría indicar una intención comercial [Inferencia, confianza baja].
- **Debilidades** [Inferencia]: no tiene capa de juego ni 3D, ni producto para equipos o instituciones. Pero su licencia MIT permite a cualquiera, incluidos los incumbentes, usar su motor gratis.

**PRISM** (prismhld.com). Es el único simulador que encontré con un modelo de cobro claro.
- **Qué hace** [Hecho]: simula tráfico a escala, dice qué componente cae primero y por qué, y puntúa cada ejecución. Muestra escenarios de punto único de falla, saturación de base de datos, cola desbordada, picos de latencia, retraso de réplicas y colapso de throughput. Tiene cuatro modos: Learn (61 arquitecturas que crecen por etapas), Practice, Fix (45 incidentes "inspired by real companies", con estrellas) e Interview (mock con IA en 4 rondas e informe escrito). Incluye una ruta de 30 temas y 93 subtemas.
- **Precio** [Hecho]: Explorer gratis con 5 evaluaciones de IA al mes. "Interview Ready" a 5.99 USD por 14 días. "Pro Bundle" a 13.19 USD al mes, con 30 evaluaciones de IA (la página es inconsistente sobre si se renueva). 7 días de Pro gratis.
- **Tracción** [Hecho, autodeclarado]: "2,300+ engineers", "1,200+ designs stress-tested", "500+ outage scenarios fixed".
- **Lectura** [Inferencia]: es casi una versión 2D de lo que Strukt imagina para Academy y la preparación de entrevistas. El precio deja claro que el mercado individual paga poco por este formato.
- (Confianza alta en precio y funciones. Media en las cifras de tracción, que son autodeclaradas.)

**Server Survival** (github.com/pshenok/server-survival). Es el más cercano a la experiencia que busca Strukt: 3D, juego y presupuesto.
- **Qué hace** [Hecho]: un tower defense en 3D con Three.js donde el jugador es "Cloud Architect". Tiene 26 servicios en cinco familias (entrada, cómputo, datos, asíncrono, operaciones), cada uno con costo, capacidad y mantenimiento por minuto. Hay 7 tipos de tráfico, cada uno con su recompensa, y uno de ellos es malicioso. El jugador pierde reputación por solicitudes fallidas. Incluye circuit breaker al 50 % de error, arranque en frío, degradación por carga, olas de DDoS y bancarrota. Modos: Survival, Campaign (25 niveles en 5 capítulos) y Sandbox. Tiene un juego hermano, Datacenter Survival, sobre la capa física.
- **Tracción**: 6.5k estrellas y 725 forks el 2026-12-01. Su Show HN del 2025-11-23 tuvo solo 6 puntos y 2 comentarios ("Factorio vibes. Raw but fun"). Aparece en listados chinos como HelloGitHub y Gitee, de modo que su tracción probablemente vino de GitHub y de comunidades fuera de HN [Inferencia].
- **Debilidades**: es un juego, no una herramienta de diseño. El modelo es de juego (recompensas, reputación) y no un simulador de colas explicable. No tiene métricas técnicas serias ni producto de pago.
- **Lectura** [Inferencia]: demuestra que un juego 3D de arquitectura cloud puede atraer miles de estrellas sin presupuesto. También demuestra que esas estrellas no se convierten solas en ingresos.

**SysSimulator, System Designer, Crucible, ServerSloth, SysBreak, PaperDraw y otros.** Todos repiten el patrón: lienzo, tráfico configurable, fallas y métricas en vivo. SysSimulator usa eventos discretos en Rust a WASM, con 56 plantillas y 28 escenarios de caos. System Designer es un juego gratuito con 82 problemas y 41 lecciones. Crucible usa Go/TinyGo a WASM e incluye un lint de 9 reglas. Ninguno tiene tracción visible: 1 a 6 estrellas o puntos, salvo lo ya dicho. Varios aparecieron en los últimos tres meses: Loadsketch (≈nov 2026), System Design in Depth (≈nov 2026), ServerSloth (≈nov 2026) y SysBreak (2026-10-28). El ritmo de lanzamientos se está acelerando [Inferencia, confianza media].

### 3.2 Juegos y aprendizaje gamificado de nube

- **Uptime: A Cloud Provider Sim** (Steam, early access desde 2026-07-17): simula un proveedor cloud con racks, cableado, red L2/L3 con BGP, servicios con plano de control y fallas que "follow from the model". Tiene 92 % de reseñas positivas sobre 85. Muestra que existe público para simuladores de infraestructura como entretenimiento. Su capa es física y operativa, no de diseño de software.
- **k8sgames**: simulación 3D de Kubernetes en el navegador, Apache-2.0, con 855 a 1.2k estrellas según la fuente (abr 2026).
- **AWS Cloud Quest y SimuLearn**: juego de roles con 9 roles cloud. Clientes simulados con IA para levantar requisitos y construcción guiada en AWS real. Acceso limitado gratis y completo con suscripción de Skill Builder (precio no verificado). No simula carga. Lo menciono porque AWS ya ocupa el espacio de "aprender arquitectura cloud jugando", con insignias oficiales.

### 3.3 Preparación de entrevistas de system design

- **Hello Interview**: 47 USD al mes, 89 USD al año (el plan más popular) y 299 USD de por vida. Incluye 66 problemas de práctica guiada con feedback por paso y entrevistas en vivo con IA que dan un veredicto de contratación, "calibrated against 10,000+ human-led mock interviews". No simula (hellointerview.com/pricing, 2026-12-01). No pude verificar su tracción.
- **ByteByteGo**: cursos de texto ilustrado, libros y boletín. Dice tener más de 5 millones de usuarios, más de 1 millón de suscriptores en YouTube y 1.35M+ en el boletín. GetLatka estima sus ingresos en USD 3.5 M (2024) y 2.5 M (2023) [Estimación]. No simula y no ofrece reembolsos.
- **DesignGurus (Grokking)**: 165 USD al mes, 430 USD al año, 345 USD por la ruta de system design de por vida y 1,467 USD por todo de por vida. Los mocks con IA son solo de código.
- **Aced (antes Exponent)**: se renombró en 2026. Un directorio fecha el anuncio el 2026-08-17, aunque otro no confirma la fecha. Dice tener más de 1 millón de candidatos y 40 universidades, y lanzó un asistente de IA llamado "Ace". Un tercero reporta su plan Pro en 72 USD al año [Estimación].
- **Codemia**: pizarra interactiva con evaluación y coaching de IA. Las cifras de problemas son inconsistentes (120+, 210+ o 40+). No encontré el precio.
- **interviewing.io**: mocks con humanos desde 179 USD por sesión según terceros (oct 2026). Su entrevistador de system design con IA es gratis.
- **IGotAnOffer**: coaching por créditos. Cada hora cuesta de 2 a 5 créditos y cada crédito entre 40 y 50 USD.
- **Lectura** [Inferencia]: el segmento está lleno y bien financiado, lo que confirma la observación I-1.5. Nadie simula, pero todos tienen un lienzo y feedback de IA. Agregar un motor les cuesta poco, sobre todo con motores MIT disponibles. Al mismo tiempo, son los candidatos naturales a comprar una API o un componente embebible (P9).

### 3.4 Diagramación y modelado

- **Eraser**: diagramas con IA, diagramas de código que se actualizan solos (Eraserbot), y un agente que hace revisiones de arquitectura y seguridad, modelos de amenazas y análisis de radio de impacto. Valida contra reglas ("3 rules met · 1 not met"). Sus mapas permiten preguntar "what if this fails?" y reproducir flujos. Publica sus reglas para agentes de código por MCP. Dice tener más de 5,000 clientes. Precio: gratis, 45 USD por miembro al mes (pago anual) o Enterprise a medida. No tiene motor de carga, pero es la herramienta de diagramas más cerca de "evaluar" una arquitectura (confianza alta).
- **IcePanel**: modelo C4 con flujos, diseños de estado futuro y registros de decisión. Gratis con 1 editor, Growth a 40 USD y Scale a 80 USD por editor al mes. Respaldada por Y Combinator. Sus IA generan descripciones y resúmenes. No simula. Como ya es un modelo y no un dibujo, sería relativamente fácil agregarle atributos de capacidad [Inferencia].
- **Cloudcraft (Datadog)**: diagramas automáticos y siempre actualizados de la nube real, gratis para clientes de Datadog, con capas de monitores, APM y costos. Junta topología viva con observabilidad, justo los dos ingredientes del gemelo digital de P6. No simula.
- **Brainboard**: del diseño visual a Terraform, con detección de desvío. Pro a 99 USD por usuario al mes.
- **Structurizr y LikeC4**: modelado C4 como código. LikeC4 tiene 6.2k estrellas y es MIT. Structurizr ya ofrece un servidor MCP. Son la referencia para el DSL de M10. Ninguno simula.
- **Excalidraw, tldraw, Lucid, Miro**: pizarras generales con IA de texto a diagrama. Ninguno simula.
- **Multiplayer**: dejó la documentación de arquitectura y ahora conecta agentes de código con producción para corregir bugs.
- No pude verificar Hava ni Holori; la página de precios de Holori no respondió.

### 3.5 Evaluación técnica para contratación

- **HackerRank**: tiene "Diagram Questions" en draw.io para flujos, ER, UML y arquitectura, y su centro de ayuda dice que se califican a mano. Tiene preguntas de pizarra para entrevistas de system design donde el entrevistador dibuja una arquitectura base, y un mock de system design con IA para candidatos. Los precios cambian según la fuente. PricingSaaS reporta Starter en 79 USD al mes (948 al año) y Pro en 419 USD al mes (5,028 al año) en agosto de 2026; otras fuentes dan cifras distintas.
- **Karat**: entrevistadores humanos. No publica precios. Terceros estiman 200 a 280 USD por entrevista y una mediana de contrato de 325k USD al año, esta última sobre solo 5 compradores [Estimación].
- **CodeSignal**: entrevistador con IA validado por psicólogos organizacionales (afirmación del propio proveedor) y evaluaciones de código asistidas por IA (mayo de 2025). No encontré un marco de system design.
- **CoderPad**: Drawing Mode. interviewing.io lo describe como insuficiente para system design y dice que muchas empresas terminan usando Excalidraw.
- **Codility**: su plan superior incluye tareas de system design en la biblioteca. No encontré cómo se califican.
- **TestGorilla**: no encontré una prueba de system design.
- **Señal adyacente**: Colare levantó USD 2.5 M pre-semilla en 2026 para evaluar ingenieros de hardware con simulaciones (startuphub.ai). Los inversores sí financian evaluaciones de contratación basadas en simulación, aunque en otro dominio.
- **Lectura** [Inferencia, confianza media]: nadie califica el system design ejecutando el diseño. Hoy el mercado resuelve esa parte con criterio humano: calificación manual, entrevistadores, pizarras.

### 3.6 Arquitectura empresarial y salud de código

Ardoq y SAP LeanIX son repositorios de arquitectura empresarial con agentes de IA, servidores MCP y modelado de estado futuro o de impacto de cambios. Ninguno simula carga ni fallas. Venden a empresas grandes con precios que no publican; LeanIX cobra por número de aplicaciones. CodeScene (≈18 a 30 EUR por autor al mes según terceros) analiza la salud del código. vFunction (USD 38.2 M levantados en 6 rondas según CB Insights) se reposicionó como proveedor de contexto arquitectónico para asistentes de IA. Son compradores o socios potenciales para P6, no competidores directos del núcleo.

### 3.7 Herramientas de IA que generan o revisan arquitecturas

- **Google Cloud Application Design Center**: ya en disponibilidad general, después de la vista previa de abril de 2025. Lienzo con el agente de diseño de Gemini Cloud Assist, que conserva el contexto del diseño y exporta Terraform.
- **Eraser Agent**: revisiones de arquitectura y seguridad generadas por IA, ya mencionadas.
- **Microsoft Architecture Review Agent**: ejemplo open source que convierte texto o un README en un diagrama de Excalidraw con lista de riesgos priorizada.
- **Archaic AI**: mapa de arquitectura vivo conectado a Claude Code por MCP. **Arqi AI**: genera planos de arquitectura a partir de una idea.
- **AWS Well-Architected Generative AI Lens**: abril de 2025, actualizado en re:Invent 2025. Es un cuestionario, no una simulación.
- **Investigación**: un paper de arXiv (2510.22787) usa agentes LLM para diseñar vistas C4. Otro (2506.11176, Krasnovsky, 2025) muestra que un grafo de dependencias descubierto desde trazas de Jaeger, con conteo de réplicas, "closely tracks" los resultados de inyección de fallas real en DeathStarBench, con error mediano cercano a cero cuando hay replicación. Es un solo sistema, una prueba por caso. Respalda que P6 es técnicamente viable.
- **Lectura** [Inferencia]: generar diagramas con IA ya es una función estándar. Revisar con IA está llegando a Eraser y a herramientas pequeñas. La combinación más peligrosa es un asistente generalista más un simulador gratuito expuesto por MCP, como Breakscale: le da al usuario individual "diseña y simula" sin pagar a nadie.

---

## 4. Mapa de huecos: lo que no encontré en nadie

| Hueco | Qué encontré | Confianza |
|---|---|---|
| **Calibración pública contra sistemas reales (T8)** | StackMonkey valida contra fórmulas de colas y Breakscale contra invariantes internos. Nadie publica "predijimos el colapso con un error de X % frente a una prueba de carga real". | Media |
| **Evaluación de contratación calificada por simulación (P3)** | HackerRank califica los diagramas a mano. Karat usa humanos. Ninguna plataforma de evaluación ejecuta el diseño del candidato. | Media |
| **Gemelo digital de diseño calibrado con IaC y observabilidad (P6)** | Cloudcraft tiene topología viva sin simulación. Eraser tiene "what if" sin motor de carga. La investigación (arXiv 2506.11176) muestra que es viable. | Media |
| **Verificación en CI del tipo "este cambio no resiste el Black Friday"** | No encontré ningún producto. | Baja (no busqué a fondo por falta de presupuesto) |
| **Revisión de diseño en equipo con simulación adjunta a RFC o ADR (P4)** | IcePanel tiene registros de decisión y Eraser tiene revisiones con agente, pero sin simulación. Los simuladores no tienen funciones de equipo. | Media |
| **Licencias institucionales con panel docente y LTI usando simulación (P5)** | No encontré ninguna. JMT es académico pero analítico y sin pedagogía de juego. Aced dice tener 40 universidades, pero con contenido, no simulación. | Baja |
| **Metáfora civil explicable (estructura que se agrieta y colapsa) con leyenda** | El 3D existe (Server Survival, k8sgames), pero como tower defense o visualización. La metáfora de edificio y puente no apareció. | Media |
| **Importar Terraform, Kubernetes o docker-compose a un simulador** | StackMonkey importa draw.io y fotos. No vi importación de IaC. | Baja |
| **Producto en español** | Todos los productos consultados estaban en inglés. No lo verifiqué de forma explícita. | Baja |
| **Negocio sostenible con simulación** | Ninguno de los ~15 simuladores muestra ingresos relevantes. PRISM cobra poco. | Media |

Lo que **no** es un hueco: el motor de colas determinista, las fallas inyectadas, los escenarios clásicos de entrevista, el feedback con IA, el contenido por niveles o incidentes (PRISM tiene 61 arquitecturas y 45 incidentes; Breakscale 24 ejemplos, 18 retos y 6 incidentes), el 3D en sí y el modo sandbox.

---

## 5. Amenazas de copia

| Quién | Qué tendría que agregar | Por qué le sería fácil o difícil | Probabilidad e impacto |
|---|---|---|---|
| **Cualquier desarrollador, con un fork de Breakscale, Crucible o Server Survival** | Nada: el motor ya existe con licencia MIT | El costo de copiar el núcleo es casi cero. La ola de lanzamientos de 2026 lo confirma. | Alta, impacto alto en el Sandbox |
| **Hello Interview, Codemia, Aced, PRISM** | Un motor detrás de su lienzo | Ya tienen lienzo, audiencia que paga, contenido y feedback de IA. Pueden integrar un motor MIT o construir uno simple en semanas [Inferencia]. | Media-alta, impacto alto en Academy |
| **Asistentes de IA generalistas (Claude, ChatGPT) con un simulador por MCP** | Nada: Breakscale ya expone un servidor MCP | El usuario individual obtiene "diseña, simula y explica" gratis en su asistente. | Media, impacto medio-alto en los productos B2C |
| **Eraser** | Un motor de carga bajo sus mapas de "what if this fails?" | Tiene el modelo, los flujos, las reglas, el agente de revisión, más de 5,000 clientes y canal enterprise. La simulación sería una función más. | Media, impacto alto en Teams y Enterprise |
| **IcePanel o Structurizr** | Atributos de capacidad y latencia en el modelo C4, más un motor | El modelo ya es formal, con niveles C4. | Baja-media, impacto medio |
| **Datadog (Cloudcraft)** | Capacidad what-if sobre la topología y las métricas reales | Tiene los datos de calibración que Strukt tendría que pedir prestados. Sus prioridades son otras [Inferencia]. | Baja, pero impacto muy alto en P6 si ocurre |
| **Google (ADC) o AWS** | Simulación en sus lienzos de diseño | Distribución enorme. Simular sería un complemento de venta de infraestructura. | Baja, impacto alto |
| **HackerRank o CodeSignal** | Un tipo de pregunta de system design con simulación, propio o con socio | Ya tienen el canal, el control antitrampa y los contratos. Podrían comprar o licenciar. | Baja-media, impacto alto en Assess. También podrían ser clientes de P9. |

---

## 6. Implicaciones para Strukt

### 6.1 Pros (lo que la competencia confirma a favor)

- **Hay interés por la idea.** Más de 15 personas construyeron por su cuenta el mismo concepto entre 2025 y 2026, y dos repositorios tienen miles de estrellas. La necesidad de "ejecutar el diagrama" se percibe (confianza media: la oferta abundante no prueba que haya demanda que pague).
- **Los líderes de preparación no simulan.** Hello Interview, ByteByteGo, DesignGurus, Aced y Codemia cobran de 47 a 1,467 USD sin ejecutar nada. Una simulación creíble y bien producida diferencia dentro de ese segmento, aunque no por mucho tiempo.
- **Huecos B2B reales.** Calificar diseños por simulación en contratación, revisar diseños en equipo con simulación adjunta, la calibración pública y el gemelo digital calibrado no tienen dueño (ver la sección 4).
- **La simulación determinista vale en enterprise.** Antithesis (USD 105 M, valoración de 525 M, dic 2025) y Colare (simulación para contratar en hardware, 2026) muestran que los inversores pagan por simulación aplicada a la confianza en el software y a la evaluación.
- **La arquitectura "un modelo, un motor, muchos productos" es la correcta frente a esta competencia.** Los simuladores existentes son productos de una sola vista. El valor defendible está en lo que se monta encima del motor (contenido, flujo de equipo, calificación, calibración), no en el motor [Inferencia].
- **Posibles clientes en lugar de rivales.** Los competidores de preparación y de evaluación son compradores naturales de P9 (API y componente embebible) si el motor de Strukt resulta mejor validado que las alternativas MIT.

### 6.2 Debilidades detectadas

| Código | Debilidad | Severidad sugerida | Por qué |
|---|---|---|---|
| B-COMP-1 | **El núcleo ya no es novedoso.** Al menos 15 simuladores hacen "diseña, inyecta tráfico y fallas, mira qué se rompe". Varios son deterministas, de eventos discretos, compilados a WASM y gratuitos. | **Crítica** | Invalida cualquier tesis de "somos los primeros" o "nadie simula". El Sandbox (P1) por sí solo no diferencia. La propuesta de valor debe venir de otra parte: calibración, flujo B2B, contenido, metáfora o calificación. |
| B-COMP-2 | **El motor no es un foso.** Hay motores serios con licencia MIT (Breakscale, Crucible, Server Survival), y una sola persona puede construir uno en Rust o Go a WASM. | **Alta** | La Fase A pone el motor (M2) como el activo central. La competencia muestra que se puede copiar o reemplazar. El foso tendría que ser la calibración publicada (T8), los datos de escenarios, la marca o la distribución. |
| B-COMP-3 | **El precio de referencia en B2C es gratis o casi.** Casi todos los simuladores son gratis. PRISM cobra 5.99 USD por 14 días o 13.19 USD al mes. Hello Interview cobra 89 USD al año con contenido humano y entrevistas con IA. | **Alta** | Limita lo que P1 y P2 pueden cobrar y empuja a buscar ingresos en B2B (Teams, Edu, Assess, P9), que tiene ciclos de venta más largos para un fundador solo. |
| B-COMP-4 | **Señales débiles de demanda o de distribución.** Los lanzamientos de simuladores en HN sacaron de 1 a 6 puntos. Incluso Server Survival, con 6.5k estrellas, tuvo 6 puntos en su Show HN. | **Alta** | Si la categoría no consigue atención en HN, el plan de crecimiento viral (replays compartibles, Reddit y HN) está en duda. También puede significar que la oferta saturó el canal. Hay que explicar por qué ninguno despegó antes de construir. |
| B-COMP-5 | **Incumbentes con distribución masiva pueden absorber la función.** ByteByteGo (5M+ autodeclarados), Aced (1M+) y Hello Interview tienen la audiencia, y hay motores MIT disponibles. | **Alta** | Si uno de ellos agrega "ejecuta tu diseño", Academy y la preparación de entrevistas pasan a ser una función de su producto. Strukt tendría que diferenciarse en profundidad o convertirlos en clientes (P9). |
| B-COMP-6 | **El 3D y el formato de juego ya están explorados.** Server Survival es 3D con Three.js, campaña y sandbox. k8sgames es 3D. Uptime está en Steam. | **Media** | La metáfora civil sigue sin usar, pero no es protegible. Ya hay referentes para comparar si el 3D aporta comprensión o es solo atractivo. El riesgo es invertir mucho en M7 para un diferenciador que otro puede imitar. |
| B-COMP-7 | **Eraser se mueve hacia la evaluación de arquitecturas.** Ya tiene "what if this fails?", reglas, revisiones con agente, MCP y más de 5,000 clientes. | **Media** | Amenaza directa a Teams (P4) y parte de Enterprise (P6). Hoy no tiene motor de carga, pero tiene todo lo demás y el canal. |
| B-COMP-8 | **El listón de credibilidad ya subió.** StackMonkey publica tolerancias de validación (≈5 % en latencia media) y cita M/M/c/K, Pollaczek-Khinchine y Erlang B. | **Media** | Strukt no puede lanzar con un motor de "heurísticas visuales". Necesita validación publicada desde el principio, como mínimo contra la teoría y después contra pruebas reales (T8). Es a la vez riesgo y oportunidad. |
| B-COMP-9 | **Assess compite con plataformas grandes con contratos enterprise y control antitrampa.** HackerRank, CodeSignal y Karat son dueños del canal con reclutadores. | **Media** | El hueco técnico existe, pero entrar exige un canal (integraciones con ATS, ventas) y cumplimiento legal, que la investigación legal está evaluando. Probablemente sea mejor entrar por API o asociación que de forma directa [Inferencia]. |
| B-COMP-10 | **La IA generalista con simuladores por MCP le resta valor al asistente propio (M11).** | **Media** | Texto a arquitectura y "explica el colapso" ya se pueden hacer con Claude o ChatGPT más Breakscale por MCP, gratis. M11 diferencia poco por sí solo. |
| B-COMP-11 | **La categoría está saturada de nombres parecidos.** SysSimulator, System Designer, SysBreak, StackMonkey, ServerSloth... | **Baja** | Complica el posicionamiento y el SEO. Un nombre y una metáfora distintos, como "Strukt" y las estructuras civiles, ayudan aquí. |

### 6.3 Preguntas abiertas

1. **¿Por qué ninguno de los ~15 simuladores despegó?** ¿Falta demanda que pague, falta distribución, o la calidad o la fidelidad no alcanzan? Se podría responder entrevistando a 3 o 4 de sus autores (StackMonkey, Breakscale, PRISM, SysSimulator) y a usuarios de ellos.
2. **¿Cuántos usuarios de pago tiene PRISM de verdad, y qué compran:** la simulación, las evaluaciones de IA o el mock de entrevista?
3. **¿Conviene construir el motor desde cero o partir de uno MIT,** como Breakscale, o colaborar con su autor? Si el motor no es foso, ¿dónde se gana el tiempo?
4. **¿Les interesaría a Hello Interview, Codemia, Aced o HackerRank licenciar un motor validado (P9)?** Si sí, Strukt puede ser proveedor de la categoría en lugar de un competidor más en B2C.
5. **¿Qué nivel de validación convence a un senior, y cuánto cuesta T8?** Ningún competidor lo tiene, y puede ser el diferenciador más defendible.
6. **¿El 3D y la metáfora civil mejoran la comprensión frente a un 2D bien hecho como el de StackMonkey o PRISM?** Se puede probar comparando con Server Survival como referencia de juego 3D.
7. **¿Hay demanda B2B de evaluaciones de system design calificadas automáticamente?** Habría que preguntar a reclutadores técnicos y a usuarios de HackerRank y Karat si la calificación manual es un problema que pagarían por resolver.
8. **¿El mercado hispanohablante es un hueco real o un nicho sin capacidad de pago?** Hay que verificar si algún competidor ofrece español y cuánto paga ese segmento.
9. **¿Qué hará Eraser con sus mapas de "what if"?** Hay que vigilar si agrega un motor de carga en 2027.
10. **Datos que faltan en esta investigación:** precios de Codemia, Hava y Holori; tracción de Hello Interview; financiación de Eraser; precio de AWS Skill Builder; impacto de herramientas de trampa con IA (Cluely, Interview Coder) sobre Assess. Se agotó el presupuesto de búsqueda de la sesión.

---

## 7. Fuentes

Todas consultadas el 2026-12-01. Entre paréntesis va la fecha del dato cuando la fuente la da.

**Simuladores y juegos**
- https://stackmonkey.dev/
- https://github.com/workersio/breakscale (antes github.com/xevrion/breakscale)
- https://breakscale.tech
- https://github.com/xevrion/breakscale/wiki (cifra anterior de ≈1.7k estrellas)
- https://community.vercel.com/t/breakscale-a-system-design-simulator-where-every-number-is-measured/49917
- https://news.ycombinator.com/item?id=49627109 (Breakscale en HN, ≈sep 2026)
- https://www.prismhld.com/
- https://syssimulator.com/
- https://dev.to/ronitdahiya/stop-drawing-system-design-diagrams-start-simulating-them-3m19
- https://astro-hackernews.pages.dev/stories/48000215 (SysSimulator en HN, ≈may 2026)
- https://systemdesigner.io/
- https://github.com/adityareddy-dev (instantánea 2026-11-30)
- https://github.com/pshenok/server-survival
- https://news.ycombinator.com/item?id=46020935 (Show HN Server Survival, 2025-11-23)
- https://news.ycombinator.com/item?id=46131439
- https://hellogithub.com/en/repository/pshenok/server-survival
- https://github.com/Isidorsson/crucible
- https://www.producthunt.com/products/server-sloth (≈nov 2026)
- https://hnshowcase.com/post/50275972/sysbreak-learn-system-design-by-watching-architectures-break (2026-10-28)
- https://hnshowcase.com/post/47218878/paperdraw-dev-a-system-design-simulator (2026-03-02)
- https://news.ycombinator.com/item?id=47218878
- https://news.ycombinator.com/item?id=50515813 (Loadsketch, ≈nov 2026)
- https://news.ycombinator.com/item?id=50563697 (System Design in Depth, ≈nov 2026)
- https://news.ycombinator.com/item?id=46135203 (robustdesign.io, ≈dic 2025)
- https://dev.to/irishcheezecake/introducing-archscope-visual-system-architecture-simulator-41m2
- https://peerlist.io/adityaojha/project/systemdesignsimulator
- https://github.com/000Sushant/system-design-simulator
- https://github.com/Sumit200531/system-design-simulator
- https://www.producthunt.com/posts/system-design-sandbox (2025)
- https://dev.co/devops/open-source/k8sgames (abr 2026)
- https://awesome.ecosyste.ms/projects/github.com%2Frohitg00%2Fk8sgames
- https://store.steampowered.com/app/4813880/Uptime_A_Cloud_Provider_Sim (early access desde 2026-07-17)
- https://aws.amazon.com/training/digital/aws-cloud-quest/
- https://www.doc.ic.ac.uk/~gcasale/content/pdfs/simutools09jmt.pdf (JMT)
- https://docs.bmc.com/docs/display/bhco222/Working+with+queuing+network+models

**Simulación adyacente e investigación**
- https://tools.prnewswire.com/en-us/live/20813/release/20251203EN37581 (Antithesis, 2025-12-03)
- https://cryptobriefing.com/antithesis-raises-105m-525m-valuation/
- https://fortune.com/2026/03/23/antithesis-janestreet-ethereum-will-wilson-foundationdb-software/
- https://www.businesswire.com/news/home/20230629773124/en/Causely-Raises-%248.8M-in-Seed-Funding-to-Deliver-IT-Industrys-First-Causal-AI-Platform (2023-06)
- https://www.startuphub.ai/ai-news/funding-round/2026/colare-raises-2-5m-to-test-hardware-engineers (2026)
- https://arxiv.org/abs/2506.11176 (2025-06-12, revisado 2025-09-30)
- https://arxiv.org/html/2510.22787v1

**Preparación de entrevistas**
- https://www.hellointerview.com/pricing
- https://bytebytego.com/
- https://getlatka.com/companies/bytebytego (estimación de ingresos 2023-2024)
- https://discover.buysellads.com/bytebytego
- https://www.designgurus.io/pricing
- https://codemia.io/
- https://www.tryexponent.com/blog/exponent-is-becoming-aced (redirige a aced.io)
- https://www.techinterview.org/bootcamp_directory/p/aced/
- https://prachub.com/resources/interviewing-io-pricing (oct 2026)
- https://www.noon.ai/blog/articles/441-interviewing-io-pricing-2026 (oct 2026)
- https://igotanoffer.com/en/coaching/system-design
- https://prachub.com/resources/igotanoffer-pricing
- https://javarevisited.blogspot.com/2026/11/is-educativeio-annul-subscription.html

**Diagramación y modelado**
- https://icepanel.io/pricing
- https://www.eraser.io/pricing
- https://www.eraser.io/
- https://www.cloudcraft.co/pricing
- https://www.brainboard.co/pricing
- https://www.ilograph.com/pricing.html
- https://structurizr.com/
- https://github.com/likec4/likec4
- https://www.multiplayer.app/
- https://plus.excalidraw.com/pricing
- https://tldraw.dev/blog/announcing-tldraw-series-a (abr 2025)
- https://tldraw.dev/faq
- https://gappsy.com/tools/tldraw/ (estimación del precio del SDK)
- https://www.xpay.sh/saas-pricing/lucidscale/ (2026-05-06)
- https://www.xpay.sh/saas-pricing/lucidchart/
- https://miro.com/pricing
- https://saascrmreview.com/miro-pricing/

**Evaluación técnica**
- https://hackerrank-knowledge-base.help.usepylon.com/articles/4376717308-diagram-questions
- https://hackerrank-knowledge-base.help.usepylon.com/articles/2578948087-creating-a-whiteboard-question
- https://hackerrank-community-knowledge-base.help.usepylon.com/articles/8813699799
- https://pricingsaas.com/companies/hackerrank/diffs/2026W34 (ago 2026)
- https://www.noon.ai/blog/articles/327-hackerrank-pricing-2026 (sep 2026)
- https://codesignal.com/newsroom/press-releases/codesignal-launches-ai-assisted-coding-assessments-and-interviews-redefining-technical-hiring-in-the-ai-era/ (mayo 2025)
- https://www.hireinsouth.com/post/karat-pricing (2026)
- https://www.vendr.com/marketplace/karat
- https://coderpad.io/resources/docs/interview/drawing-mode
- https://interviewing.io/blog/building-interviewing-ios-collaborative-replayable-whiteboard
- https://www.codility.com/request-pricing
- https://www.noon.ai/blog/articles/328-codility-pricing-2026
- https://www.g2.com/products/testgorilla/pricing (abr 2026)
- https://www.hackerearth.com/blog/talent-assessment/diagram-board/

**Arquitectura empresarial, salud de código y herramientas de IA**
- https://www.ardoq.com/
- https://www.leanix.net/en/
- https://vfunction.com/
- https://www.cbinsights.com/company/vfunction/financials
- https://frontdeskreview.com/software/code-quality/codescene/
- https://cloud.google.com/blog/products/application-development/application-design-center-now-ga/
- https://cloud.google.com/application-design-center/docs/overview
- https://techcommunity.microsoft.com/blog/educatordeveloperblog/stop-drawing-architecture-diagrams-manually-meet-the-open-source-ai-architecture/4496271
- https://www.producthunt.com/products/archaic-ai/reviews
- https://www.producthunt.com/products/arqi-ai/reviews
- https://aws.amazon.com/blogs/architecture/announcing-the-aws-well-architected-generative-ai-lens (abr 2025)
- https://aws.amazon.com/blogs/architecture/announcing-the-updated-aws-well-architected-generative-ai-lens (nov 2025)
