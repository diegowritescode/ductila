# Fase B — Análisis de pros y contras

> Estado: **aprobado** el 2026-12-01.
> Base: el mapa del producto completo ([01-producto-completo.md](01-producto-completo.md)), el contexto del fundador ([00-contexto-fundador.md](00-contexto-fundador.md)) y cinco insumos de investigación en [research/](research/):
> - [B-competencia.md](research/B-competencia.md)
> - [B-mercado-negocio.md](research/B-mercado-negocio.md)
> - [B-tecnico.md](research/B-tecnico.md)
> - [B-legal-ia-distribucion.md](research/B-legal-ia-distribucion.md)
> - [B-insumos-externos.md](research/B-insumos-externos.md)
>
> Cada afirmación de este documento remite a esos informes, que tienen las fuentes con URL y fecha. Este documento no propone soluciones; eso es la Fase C.

---

## 1. Veredicto

**La idea sigue siendo viable, pero su tesis original no sobrevive intacta.** Strukt no puede venderse como "el primero que simula arquitecturas", porque ya hay más de quince simuladores, varios gratuitos y open source. Tampoco puede venderse como "predice el rendimiento", porque la teoría y la práctica dicen que estos modelos aciertan al comparar alternativas, no al dar cifras absolutas.

Lo que sí sobrevive, y con respaldo:

- **El problema es real y caro.** El 57 % de las caídas graves cuesta más de USD 100.000, y las tormentas de reintentos sostienen más de la mitad de las fallas metaestables documentadas.
- **El enfoque "entender y comparar alternativas bajo supuestos explícitos" tiene respaldo académico directo.** Convierte una limitación en una postura profesional.
- **Nadie ha convertido la simulación en negocio.** Hay huecos claros sin dueño: calibración pública contra sistemas reales, revisión de diseño en equipo con simulación, evaluación calificada ejecutando el diseño, licencias institucionales, la metáfora civil explicable y el mercado en español.
- **El principio "un modelo, un motor, muchos productos" es la arquitectura correcta** frente a competidores que son productos de una sola vista.

**El valor de Strukt tiene que estar encima del motor, no en el motor.**

---

## 2. Cómo se hizo

- Cuatro investigaciones en paralelo con fuentes web fechadas: competencia, mercado y negocio, rigor técnico, y legal, IA y distribución. Cada una marca qué es hecho verificado, estimación de terceros o inferencia, con su nivel de confianza.
- Una revisión externa (otra IA) entró como hipótesis y se contrastó con la investigación.
- Las debilidades de los cinco insumos se consolidaron, se eliminaron duplicados y se reclasificaron con una escala común.

**Escala de severidad**

| Severidad | Significado |
|---|---|
| Crítica | Si no se resuelve, el proyecto no tiene razón de ser o no puede continuar. |
| Alta | Limita seriamente el negocio, la credibilidad o la capacidad de ejecutar. |
| Media | Afecta una parte del producto o del negocio; tiene salidas conocidas. |
| Baja | Molestia o brecha de información; no cambia decisiones. |

**Limitación declarada:** los cuatro agentes agotaron su presupuesto de búsquedas web antes de terminar. Los datos que quedaron sin verificar están en la sección 9.

---

## 3. Supuestos de la Fase A que cambian

| # | Supuesto de la Fase A | Qué dice la evidencia | Consecuencia |
|---|---|---|---|
| 1 | Strukt hace algo que nadie hace: simular arquitecturas. | Hay más de 15 simuladores lanzados en 2025-2026 que hacen eso. Breakscale (MIT, 2.609 estrellas) y Server Survival (MIT, 6.528 estrellas, 3D) verificados en GitHub. | El diferencial tiene que venir de lo que va encima del motor. |
| 2 | El motor (M2) es el activo central. | Hay motores equivalentes con licencia MIT: eventos discretos, WASM, replays por semilla, servidor MCP. | El activo defendible pasa a ser la calibración (T8), los escenarios (M4), la evaluación explicable (M5), la marca y la distribución. |
| 3 | Simular sirve para anticipar el comportamiento real. | Los modelos de colas proyectan mejor el rendimiento relativo que el absoluto (Lazowska et al.). Aun calibrados, fallan 5-10 % en throughput y 10-30 % en latencia. | Posicionar como "entender y comparar alternativas bajo supuestos explícitos". Nunca "predice". |
| 4 | La preparación de entrevistas es la línea B2C natural. | Es un gasto de paso: los líderes venden planes de por vida o pagos que no se renuevan. El precio de referencia de los simuladores es gratis o casi. | Probablemente es canal de adquisición, no negocio principal. Se decide en la Fase D. |
| 5 | Assess es una línea de ingresos. | Está regulado aun con un motor determinista (California, GDPR, Brasil, México, Colorado desde 2027). Con IA sería alto riesgo en la UE desde diciembre de 2027. El fraude con IA debilita las evaluaciones remotas. El canal lo dominan HackerRank, CodeSignal y Karat. | Posponer. Si vuelve, como herramienta para la entrevista en vivo o vía API, no como filtro remoto. |
| 6 | El 3D es la experiencia central. | La evidencia a favor del 3D en visualización de software es débil e indirecta, y tiene costos de usabilidad conocidos. Ningún estudio evalúa 3D para fallas dinámicas. La metáfora civil no la usa nadie. | Vista isométrica u ortográfica, cantidades en color, grietas y llenado, y una vista 2D animada de igual rango. Validar con una prueba A/B. |
| 7 | El nombre es Strukt. | strukt.app (devtool de IA) y strukt.ai (SaaS para equipos de ingeniería) están activos. Hay una marca STRUKT en EE. UU. en clase 9. | Decidir el nombre antes de construir marca. |
| 8 | Strukt ayuda a prevenir caídas. | La causa raíz más frecuente de las caídas de software es la gestión de cambios y configuración (62 %). El motor modela la amplificación, no esa causa. | El mensaje es "entender cómo se propaga una falla", no "prevenir caídas". |
| 9 | El asistente de IA (M11) diferencia. | Generar arquitecturas con IA ya es común. Un asistente generalista más Breakscale por MCP da "diseña y simula" gratis. Pero los modelos aciertan menos del 20 % de las relaciones entre componentes. | La IA es complemento. Hay un ángulo posible: Strukt como verificador de lo que diseña la IA. |

---

## 4. Fortalezas confirmadas

| Código | Fortaleza | Evidencia | Fuente |
|---|---|---|---|
| F-01 | Hay interés por la idea. | Más de 15 personas construyeron el concepto por su cuenta; dos repositorios tienen miles de estrellas. Ojo: la oferta abundante no prueba demanda que pague. | Competencia |
| F-02 | Los líderes de preparación no simulan, y hay disposición a pagar. | Hello Interview, ByteByteGo, DesignGurus, Aced y Codemia cobran de USD 47 a 1.467 sin ejecutar nada. En B2C se pagan USD 150-400 al año; en B2B, USD 14-20 por candidato. | Competencia, Mercado |
| F-03 | "Entender y comparar" tiene respaldo académico. | Lazowska et al. (1984), optimización ordinal (Ho et al., 1992), números aleatorios comunes, MiSim (2022). | Técnico |
| F-04 | El motor ataca algo que los seniors reconocen. | Los reintentos sostienen más del 50 % de 22 fallas metaestables reales (OSDI 2022), y simuladores simples los reproducen. | Técnico |
| F-05 | Lo que se critica de los modelos de colas se puede aproximar. | Pausas de GC, pools agotados, inanición de hilos, caches frías y contención se modelan con parámetros visibles y editables. | Técnico |
| F-06 | La viabilidad técnica está demostrada y el stack es maduro. | Breakscale y SysSimulator corren en el navegador. React Flow (MIT), ELK, three.js con vuelta automática a WebGL 2, instancing para miles de objetos. | Técnico |
| F-07 | El determinismo es alcanzable. | WASM con libm o TypeScript con funciones propias, PRNG sembrable, punto fijo y pruebas doradas entre navegadores. Las semillas además permiten comparaciones A/B nítidas. | Técnico |
| F-08 | El costo marginal es casi nulo. | El motor corre en el navegador del usuario. Una interacción con IA cuesta USD 0,001-0,05. | Mercado |
| F-09 | Licenciar el motor tiene precedente. | tldraw facturó cerca de USD 1 millón en el primer año licenciando su SDK; GoJS y React Flow venden licencias. | Mercado |
| F-10 | Un motor determinista es una ventaja regulatoria. | Probablemente queda fuera de la definición de IA de la UE y de la ley de Nueva York, y facilita explicar decisiones. | Legal |
| F-11 | Hay espacio como verificador de diseños hechos con IA. | En un benchmark de 2026 los modelos acertaron menos del 20 % de las relaciones entre componentes. | Legal/IA |
| F-12 | La entrevista vuelve a pedir criterio, en vivo. | El 69,3 % de las vacantes de software en EE. UU. pide perfil senior; la IA empuja a rondas en vivo o presenciales. | Mercado, Legal/IA |
| F-13 | El replay de un colapso se comparte solo. | Es el mismo tipo de artefacto que impulsó a Excalidraw y tldraw. | Legal/IA |
| F-14 | La arquitectura de producto es la correcta. | Los competidores son productos de una sola vista; el valor defendible está en lo que se monta sobre el motor. | Competencia |
| F-15 | Cobrar desde Colombia tiene solución. | Polar y Paddle pagan a Colombia; Paddle cobra en COP, MXN y BRL; exportar servicios está exento de IVA. | Legal |

---

## 5. Huecos que nadie ocupa

| Hueco | Situación actual | Módulos de Strukt |
|---|---|---|
| Calibración pública contra sistemas reales | StackMonkey valida contra fórmulas; nadie contra pruebas de carga reales. | T8 |
| Revisión de diseño en equipo con simulación adjunta | IcePanel tiene registros de decisión y Eraser revisiones con agente, sin simulación. | P4, M5, M9 |
| Evaluación calificada ejecutando el diseño | HackerRank califica a mano; Karat usa humanos. | P3, P9 |
| Gemelo digital calibrado con IaC y observabilidad | Cloudcraft tiene topología sin simulación; la investigación muestra que es viable. | P6, M10 |
| Verificación en CI ("este cambio no resiste el Black Friday") | No se encontró ningún producto (búsqueda poco profunda). | P6 |
| Licencias institucionales con panel docente y simulación | No se encontró ninguna. | P5 |
| Metáfora civil explicable con leyenda | El 3D existe como tower defense; la metáfora de edificio y puente, no. | M7 |
| Importar Terraform, Kubernetes o docker-compose | StackMonkey importa draw.io y fotos; nadie IaC. | M10 |
| Producto en español | Todos los competidores revisados están en inglés. | T6 |
| Negocio sostenible con simulación | Ninguno de los ~15 simuladores muestra ingresos relevantes. | — |

---

## 6. Registro de debilidades

44 debilidades en 12 dimensiones: **1 crítica, 18 altas, 21 medias y 4 bajas.** La columna "Fuente" remite al código del informe de investigación donde está la evidencia.

### 6.1 Resumen por dimensión

| Dimensión | Crítica | Alta | Media | Baja | Total |
|---|---|---|---|---|---|
| Problema y mercado | 0 | 0 | 4 | 0 | 4 |
| Metáfora | 0 | 0 | 3 | 0 | 3 |
| Rigor de la simulación | 0 | 2 | 2 | 0 | 4 |
| Viabilidad técnica | 0 | 2 | 3 | 1 | 6 |
| UX | 0 | 0 | 2 | 0 | 2 |
| Competencia y defensa | 1 | 2 | 2 | 0 | 5 |
| Negocio | 0 | 3 | 2 | 1 | 6 |
| Distribución | 0 | 2 | 0 | 1 | 3 |
| Equipo y ejecución | 0 | 2 | 0 | 0 | 2 |
| Legal y ética | 0 | 3 | 1 | 0 | 4 |
| Finanzas | 0 | 1 | 1 | 0 | 2 |
| Riesgo de la IA | 0 | 1 | 1 | 1 | 3 |
| **Total** | **1** | **18** | **21** | **4** | **44** |

### 6.2 Problema y mercado

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-01 | No hay cifras confiables de tamaño de mercado para los segmentos de Strukt. | Media | Los informes de consultoras difieren hasta 10 veces. La base real: ~36,5 M de desarrolladores profesionales, ~3,4 M en Sudamérica. Estimación de 1-4 M de personas al año preparando system design, con confianza baja. | MN-2 |
| D-02 | El motor no ataca la causa más frecuente de las caídas. | Media | La gestión de cambios y configuración causa el 62 % de las caídas de software. El motor modela la amplificación (sobrecarga, reintentos, cascadas). | MN-6, I-1.2 |
| D-03 | Casi no hay vacantes de entrada; el segmento más grande de edtech paga menos. | Media | Solo 4,5 % de los avisos de software en EE. UU. son de entrada; los avisos siguen 19-27 % por debajo de 2020. | MN-8 |
| D-04 | La tesis "el código se abarata y la arquitectura importa más" no está demostrada. | Media | Evidencia indirecta y mixta (DORA a favor; METR inestable). | IA-04 |

### 6.3 Metáfora

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-05 | Un edificio colapsado no se recupera; un sistema sobrecargado normalmente sí. | Media | Si la vista siempre "derrumba", enseña una dinámica falsa, salvo en los casos metaestables. | TEC-06 |
| D-06 | Los efectos visuales pueden restar aprendizaje. | Media | Meta-análisis de 58 estudios: los "detalles seductores" (interesantes pero irrelevantes) reducen el rendimiento, sobre todo junto a los diagramas relevantes. | TEC-15 |
| D-07 | "Materiales = lenguajes" y la analogía civil pueden alejar a los seniors. | Media | La investigación recomienda perfiles de runtime como parámetros, nunca juicios por lenguaje. Un sector de seniors desconfía de las analogías con obras civiles. | Técnico 2.7 y 4.1, propuestas |

### 6.4 Rigor de la simulación

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-08 | Las cifras absolutas serán inexactas sin calibración. | Alta | La exactitud no supera la de las entradas. Los servidores reales tienen colas de latencia peores que las de los modelos (Tales of the Tail, 2014). Un número que no cuadra puede hacer que un senior deje de creer en todo. | TEC-01, I-1.2 |
| D-09 | El listón de credibilidad ya está alto. | Media | StackMonkey publica tolerancias (~5 % en latencia media frente a la fórmula) y cita M/M/c/K y Erlang. Un motor de "heurísticas visuales" no alcanza. | B-COMP-8 |
| D-10 | Los valores por defecto del catálogo son fáciles de criticar. | Media | La capacidad de un "Postgres estándar" varía en órdenes de magnitud según la carga. | TEC-08 |
| D-11 | La calibración contra sistemas reales (T8) es cara si se promete completa. | Alta | Ni el equipo académico de MiSim lo logró con rigor. Para una persona, T8 completo es un proyecto de investigación de meses. | TEC-07 |

### 6.5 Viabilidad técnica

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-12 | El determinismo entre navegadores y servidor no viene gratis. | Alta | `Math.exp`, `log`, `pow` y `sin` dependen de la implementación, y `Math.random` no se puede sembrar. Si el motor los usa, los replays y las puntuaciones divergen. Barato de resolver al inicio, muy caro después. | TEC-03 |
| D-13 | Cada cambio del motor altera los replays y las puntuaciones antiguas. | Alta | M9 promete replays idénticos y P3 necesita puntuaciones comparables en el tiempo. | TEC-04 |
| D-14 | El costo de simular por eventos crece con el tráfico, y no se sabe el tamaño máximo viable en el navegador. | Media | Un escenario de 10 minutos a 50.000 rps con 6 saltos son ~180 millones de eventos. No hay mediciones públicas. | TEC-10 |
| D-15 | Embeber el motor en sitios de terceros choca con el aislamiento entre orígenes si usa memoria compartida. | Media | `SharedArrayBuffer` y WASM con hilos exigen COOP y COEP del sitio anfitrión. | TEC-11 |
| D-16 | La colaboración en tiempo real es cara para una persona. | Media | El costo real está en deshacer, permisos, invariantes del grafo y migraciones de esquema sobre CRDT. El ejemplo colaborativo de React Flow es de pago. | TEC-13 |
| D-17 | El layout automático es pesado y no garantiza estabilidad; WebGPU no es universal. | Baja | ELK pesa ~1,45 MB. WebGPU falla en Linux y Firefox Android; three.js vuelve solo a WebGL 2. | TEC-14, TEC-12 |

### 6.6 UX

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-18 | La evidencia a favor del 3D es débil y el 3D tiene costos de usabilidad. | Media (Alta si el 3D es la propuesta principal) | El 62 % de los estudios de visualización de software no tiene evaluación seria. Navegación, oclusión, selección y texto son problemas conocidos. La perspectiva distorsiona el tamaño, que M7 usa para la capacidad (Munzner). | TEC-05 |
| D-19 | Modelar una arquitectura puede sentirse como trabajo extra. | Media | Riesgo señalado en las propuestas; no hay evidencia directa. Pendiente de validar. | Propuestas |

### 6.7 Competencia y defensa

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-20 | **El núcleo de Strukt ya existe.** | **Crítica** | Más de 15 simuladores (StackMonkey, Breakscale, PRISM, SysSimulator, Server Survival y otros) diseñan un grafo, inyectan tráfico y fallas y muestran qué se rompe. Varios son deterministas, en WASM, gratuitos y MIT. | B-COMP-1 |
| D-21 | El motor no es un foso defensivo. | Alta | Breakscale (MIT) ofrece eventos discretos en el navegador, replays por semilla, tormentas de reintentos, 33 componentes y MCP. Cualquiera puede partir de ahí. | B-COMP-2, TEC-02 |
| D-22 | Los incumbentes de preparación pueden agregar simulación. | Alta | ByteByteGo (5 M+ usuarios autodeclarados), Aced (1 M+) y Hello Interview tienen audiencia, contenido y dinero; integrar un motor MIT les costaría poco. | B-COMP-5 |
| D-23 | Los diagramas se volvieron commodity y Eraser avanza hacia la evaluación de arquitecturas. | Media | Eraser ya tiene "what if this fails?", revisiones con agente, reglas, MCP y 5.000+ clientes. Cloudcraft es gratis dentro de Datadog. | B-COMP-7, MN-7 |
| D-24 | El 3D y el formato de juego ya están explorados. | Media | Server Survival (tower defense 3D con Three.js, 25 niveles), k8sgames, Uptime en Steam. La metáfora civil sigue libre pero no es protegible. | B-COMP-6 |

### 6.8 Negocio

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-25 | La preparación de entrevistas es un gasto de paso. | Alta | Los líderes venden planes de por vida o pagos que "nunca se renuevan". Cerca del 30 % de los suscriptores de apps cancela el primer mes. | MN-1, I-1.5 |
| D-26 | El precio de referencia en B2C es gratis o casi. | Alta | Casi todos los simuladores son gratis; PRISM cobra USD 13,19 al mes. Llegar a USD 1 M de ARR solo con B2C exigiría ~10.400 pagos activos y 210.000-350.000 usuarios gratuitos activos, renovados varias veces al año. | B-COMP-3, MN-3, MN 7.3 |
| D-27 | Nueve productos implican seis compradores con economías distintas. | Alta | Individuos, reclutadores, líderes de ingeniería, universidades, grandes empresas y plataformas que licencian: cada uno con su costo de adquisición y ciclo de venta. Al principio no se puede servir a públicos opuestos. | MN-11, I-1.3 |
| D-28 | Los canales institucionales se contraen. | Media | Matrículas de 2U −40 %, despidos en Pluralsight y Codecademy, capital de edtech en su mínimo de la década. Las universidades son estables pero lentas (USD 50-90 por estudiante). | MN-4 |
| D-29 | En Latinoamérica se paga menos y cobrar cuesta más. | Media | Referencia regional: Platzi, ~USD 400 al año por catálogo completo. Las comisiones fijas pesan 8-10 % en tickets de USD 15. | MN-9 |
| D-30 | Los precios de la IA cambian y la capa gratuita se puede abusar. | Baja | Hoy USD 0,08-1,56 por usuario activo al mes; Gemini Flash duplica precio en enero de 2027. Controlable con límites y modelos pequeños. | MN-10 |

### 6.9 Distribución

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-31 | Las señales de tracción de la categoría son débiles. | Alta | Los lanzamientos de simuladores sacaron de 1 a 6 puntos en Hacker News; incluso Server Survival (6,5k estrellas) tuvo 6. El plan de crecimiento viral está en duda hasta explicar por qué ninguno despegó. | B-COMP-4 |
| D-32 | La audiencia de system design la controlan creadores que venden preparación. | Alta | ByteByteGo, Gaurav Sen y Hello Interview. Sin presupuesto, Strukt depende de alianzas o de que los replays se vuelvan virales. | DIS-01 |
| D-33 | No hay evidencia fresca de cómo rinden Show HN y Product Hunt en 2025-2026. | Baja | Brecha de información. | DIS-02 |

### 6.10 Equipo y ejecución

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-34 | El alcance es enorme para una persona y existe el riesgo de quedarse planeando. | Alta | 29 módulos y 9 productos. Coincide con la revisión externa. | I-1.1 |
| D-35 | Fundador solo: dependencia de una persona, desgaste y sesgo de financiación. | Alta | Los fundadores solos reciben el 14,7 % del capital; su mediana empeoró 23 % en 2025, y los mejores resultados se concentran en B2B recurrente que vende desde el inicio. YC acepta fundadores solos pero recomienda cofundador. | EJE-02, EJE-03 |

### 6.11 Legal y ética

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-36 | El nombre "Strukt" está ocupado en devtools. | Alta | strukt.app ("structure for building with AI") y strukt.ai activos, verificados. strukt.com, .io y .dev responden. Marca STRUKT en EE. UU. clase 9. npm tomado. Cambiar el nombre es barato hoy y caro después. | MAR-01 |
| D-37 | Assess está regulado aunque el motor sea determinista. | Alta (si entra pronto) / Baja (si se pospone) | California (FEHA, desde 1-oct-2025), GDPR art. 22, LGPD, LFPDPPP y Colorado (desde 1-ene-2027) regulan decisiones automatizadas en contratación. Con un evaluador de IA, alto riesgo en la UE desde 2-dic-2027. | LEG-01, LEG-02, I-1.4 |
| D-38 | Assess tiene además problemas de validez y de canal. | Alta (para Assess) | El fraude con IA en evaluaciones remotas (38,5 % marcados según un proveedor) y el regreso a rondas presenciales. Canal dominado por HackerRank, CodeSignal y Karat. Venta consultiva. Puntuar con un modelo simplificado premia optimizar para el modelo (Goodhart). | IA-02, MN-5, B-COMP-9, TEC-09 |
| D-39 | Datos de candidatos y estudiantes con transferencias internacionales. | Media | Transferencias desde la UE y Brasil hacia Colombia, contratos de encargo, menores en Edu, y más adelante SOC 2 para Enterprise. | LEG-03, LEG-04 |

### 6.12 Finanzas

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-40 | Runway de unos 3 meses frente a un producto de años. | Alta, vigilada | El fundador indica que el tiempo de desarrollo no es una restricción y que el MVP se dimensiona por solidez, no por fecha. Queda registrado como el único riesgo cuya severidad depende solo de información que tiene el fundador. | EJE-01 |
| D-41 | Cobro y estructura societaria desde Colombia. | Media | Stripe no acepta empresas colombianas, Lemon Squeezy cierra el 31-mar-2027 y Stripe Managed Payments no admite Colombia. Una C-Corp en Delaware dirigida desde Medellín podría ser residente fiscal colombiana (sin convenio de doble imposición); requiere un contador. | PAG-01, PAG-02 |

### 6.13 Riesgo de la IA

| Código | Debilidad | Severidad | Evidencia | Fuente |
|---|---|---|---|---|
| D-42 | Generar arquitecturas con IA ya es común, así que el asistente propio no diferencia. | Alta | Hello Interview y Codemia ya dan retroalimentación con IA; Eraser genera y revisa. Un asistente generalista con Breakscale por MCP hace "diseña, simula y explica" gratis. | IA-01, B-COMP-10 |
| D-43 | Un asistente de IA puede resolver los desafíos por el usuario. | Media | Afecta la validez de certificados y puntuaciones en Academy y Assess. | IA-03 |
| D-44 | Si los agentes llegan a verificar diseños con sus propias herramientas, el motor de verificación también se vuelve commodity. | Baja | Horizonte de 2-3 años. | IA-05 |

---

## 7. Estado de las preguntas abiertas de la Fase A

| Módulo | Pregunta | Estado | Lo que dice la Fase B |
|---|---|---|---|
| M1 | ¿Cómo se migran modelos viejos cuando cambie el esquema? | Respondida | Grafo como mapas indexados por ID estable, versión de esquema dentro del documento, validar invariantes al leer. Facilita además pasar a CRDT después. |
| M2 | ¿Pasos de tiempo o eventos discretos? | Requiere experimento | Construir dos prototipos mínimos y medir costo, fidelidad de percentiles y determinismo. |
| M2 | ¿Qué fidelidad necesita para que un senior le crea? | Respondida | Comparar bajo supuestos visibles, resultados como rangos o sensibilidad, fórmulas consultables y T8 acotado a 3-5 experimentos que midan el acierto en el orden. |
| M2 | ¿Qué conceptos quedan fuera? | Respondida | Fuera: consistencia, carreras, consenso, corrupción de datos, seguridad real, efectos de sistema operativo y predicción absoluta sin calibración. Lista completa en Técnico 2.7. |
| M2 | ¿Hasta qué tamaño de grafo corre fluido en un navegador? | Requiere experimento | Sin datos públicos. Para 5-50 nodos educativos no debería haber problema; Enterprise puede necesitar servidor o modelo agregado. |
| M3 | ¿De dónde salen los números por defecto? | Respondida | Ilustrativos y editables, con procedencia citada. En Enterprise, solo calibrados con observabilidad propia. |
| M3 | ¿Nombres de lenguajes o modelos de concurrencia? | Inclinada | La evidencia apunta a parámetros de runtime (concurrencia, capacidad, perfil de GC). Los materiales pueden quedar como piel visual. Decide el fundador en la Fase C. |
| M4 | ¿Cómo evitar una única solución memorizable? | Respondida | Variantes por semilla, varias soluciones válidas, puntuar robustez con varias semillas y evaluar el proceso. |
| M4 | ¿Cómo versionar escenarios sin invalidar puntuaciones? | Respondida | Cada replay guarda versión del motor, modelo, escenario y semilla; se conservan los binarios de versiones anteriores. |
| M5 | ¿Cómo ponderar la puntuación sin que sea arbitraria? | Pendiente | Se define en la Fase E. |
| M6 | ¿Cómo lograr que modelar tome minutos? | Requiere experimento | Candidatos: plantillas, importación de IaC y draw.io, texto a modelo con IA. Medir con usuarios. |
| M7 | ¿3D completo o isométrico? | Inclinada | Munzner y Cockburn y McKenzie favorecen isométrico u ortográfico. Validar con prueba A/B frente a 2D animado. |
| M7 | ¿Qué estilo visual? | Inclinada | Los juegos esquemáticos rindieron mejor que los realistas o caricaturescos (Wouters et al., dato de terceros). Favorece un estilo de maqueta o plano. |
| M7 | ¿Rinde en laptops y móviles? | Parcial | WebGL 2 como base es viable; móvil para ver replays sí, para editar no. Falta medir con prototipo. |
| M10 | ¿DSL propio o uno existente? ¿Fidelidad de importar Terraform? | Pendiente | No se investigó en esta fase. |
| M11 | ¿Cuánto cuesta por uso? | Respondida | USD 0,001-0,05 por interacción; USD 0,08-1,56 por usuario activo al mes. |
| M11 | ¿Cómo evitar que resuelva los desafíos por el usuario? | Parcial | Variantes por semilla y evaluación del proceso. |
| P2 | ¿Qué hace el usuario después de conseguir el trabajo? | Respondida | Se va: el gasto es de paso (D-25). |
| P3 | ¿Predice desempeño? ¿Sesgo? ¿IA del candidato? ¿Normas? | Respondida | Regulado, con fraude y canal dominado. Posponer (D-37, D-38). |
| P7 | ¿FinOps es producto aparte o función? | Pendiente | Se decide en la Fase D. |
| P9 | ¿Convierte a competidores en clientes o les regala la tecnología? | Parcial | Hay precedente (tldraw) y compradores naturales, pero existe el riesgo. Requiere conversaciones con posibles licenciatarios. |

---

## 8. Preguntas que solo se responden con experimentos

La investigación de escritorio llegó a su límite en estas preguntas. La Fase C propondrá cómo responderlas.

| Código | Pregunta | Cómo se respondería |
|---|---|---|
| E-1 | ¿Por qué ninguno de los ~15 simuladores despegó? | Entrevistas con 3-4 autores (StackMonkey, Breakscale, PRISM, SysSimulator) y con usuarios suyos. |
| E-2 | ¿La gente paga más, o abandona menos, con simulación que con contenido estático? | Lista de espera y pruebas de precio (mensual, anual, de por vida). |
| E-3 | ¿El 3D mejora la comprensión de fallas frente a un 2D animado? | Prueba A/B con 10-20 desarrolladores. Podría ser un hallazgo publicable. |
| E-4 | ¿Eventos discretos o pasos de tiempo? ¿Qué tamaño de grafo aguanta el navegador? | Dos prototipos mínimos medidos. |
| E-5 | ¿Hay demanda B2B de "simular antes de construir"? | Entrevistas con líderes técnicos y arquitectos. |
| E-6 | ¿Las plataformas de preparación o evaluación licenciarían el motor? | Conversaciones con Hello Interview, Codemia, DesignGurus, HackerRank. |
| E-7 | ¿Qué tan bien le va a un modelo de IA de 2026 en los escenarios de Strukt? | Benchmark propio; sostiene o descarta el ángulo de "verificador de IA". |
| E-8 | ¿Cuánta demanda hay en español y a qué precio? | Encuesta, tamaño de comunidades, prueba de precio por paridad de poder adquisitivo. |
| E-9 | ¿Qué 3-5 experimentos de calibración demuestran mejor el acierto en el orden? | Diseño experimental con pruebas de carga reales (por ejemplo k6 sobre contenedores). |

**Nota sobre el proceso:** E-3, E-4, E-7 y E-9 necesitan prototipos pequeños y desechables. El proceso acordado dice "sin código hasta terminar la Fase D". La Fase C propondrá esos prototipos y el fundador decidirá si se permiten como experimentos antes de la Fase D.

---

## 9. Datos que quedaron sin verificar

Los agentes agotaron su presupuesto de búsquedas. Faltan:

- Precios de Codemia, Hava, Holori, Mermaid Chart, Educative y AWS Skill Builder.
- Tracción de Hello Interview y financiación de Eraser.
- Ingresos de Ardoq, Miro y Lucid, y precio de compra de LeanIX.
- Efecto de herramientas de trampa con IA (Cluely, Interview Coder) sobre Assess.
- Benchmarks de three.js y React Three Fiber en laptops de gama media y en móviles.
- Editores de grafos alternativos (JointJS, Rete.js, Cytoscape.js, AntV X6) y Loro.
- Rendimiento reciente de Show HN y Product Hunt como canales.
- Texto de dos publicaciones de marca en el Reino Unido y estado de la marca STRUKT en EE. UU.

Ninguno de estos datos cambia el veredicto. Algunos importarán en la Fase D (precios) y en la Fase E (editores de grafos).

---

## 10. Qué sigue: Fase C

La Fase C toma cada debilidad crítica y alta, y cada media que tenga una salida conocida, y le asigna:

1. Una propuesta de solución, o varias con una recomendada.
2. El módulo o la decisión que cambia.
3. Cómo se valida (experimento E-n, entrevista o decisión del fundador).
4. El riesgo residual después de la solución.

Se itera hasta que no quede ninguna debilidad crítica o alta sin respuesta. Las decisiones que dependen de gusto o contexto (nombre, materiales, mercado inicial, prototipos antes de la Fase D) se presentan con opciones para que decida el fundador.

Para revisar en esta fase:
1. ¿Algo del veredicto o de los supuestos que cambian te parece mal leído?
2. ¿Alguna severidad te parece exagerada o corta?
3. ¿Falta alguna debilidad que tú veas y la investigación no?
