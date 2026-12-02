# Fase B — Investigación técnica: rigor de la simulación, validez de la metáfora y viabilidad web

> Fecha: 2026-12-01. Autor: investigador técnico (asistente IA) para la Fase B.
> Alcance: módulos M1, M2, M3, M7, M9, T8 y, de forma secundaria, M6, P3 y P4 del documento [01-producto-completo.md](../01-producto-completo.md).
> Convenciones: cada dato lleva su fuente entre corchetes con número (lista completa en la sección 8). Distingo **hecho verificado** (leí la fuente primaria), **dato de terceros** (lo afirma la fuente, no lo pude contrastar) e **inferencia** (razonamiento mío). La confianza de cada hallazgo importante se marca como alta, media o baja.
> Limitación del proceso: a mitad de la investigación se agotó el cupo de búsquedas web compartido entre agentes. Los temas 4 a 6 (viabilidad web, editores, colaboración) se completaron leyendo directamente documentación primaria conocida (MDN, especificación ECMAScript, three.js, React Flow, Yjs, etc.), sin búsquedas abiertas. Donde algo quedó sin verificar, lo digo.

---

## 1. Resumen

- **La teoría respalda el posicionamiento "entender y comparar", no "predecir".** El texto clásico de redes de colas (Lazowska et al., 1984) reporta errores típicos de 5 a 10 % en utilización y throughput y de 10 a 30 % en tiempo de respuesta *con modelos calibrados*, y afirma explícitamente que estos modelos "pueden proyectar el rendimiento relativo con mayor exactitud que el absoluto" [1]. La optimización ordinal (Ho et al., 1992) y la técnica de números aleatorios comunes formalizan por qué comparar es más fácil que estimar [6][7]. Confianza: alta.
- **Lo que Strukt quiere enseñar es justo lo que más tumba sistemas reales.** En el estudio de 22 fallas metaestables de 11 organizaciones (OSDI 2022), los reintentos sostienen más del 50 % de los incidentes, y al menos 4 de 15 grandes caídas de AWS en una década fueron metaestables [10]. Esos mecanismos (timeouts, trabajo abandonado, reintentos, desprendimiento de carga) se reproducen con simuladores simples [12][13][20]. Confianza: alta.
- **Hay fenómenos que un simulador de colas no captura bien, y hay que decirlo.** La latencia de cola real es peor que la que predicen los modelos de colas por interferencia del sistema operativo, el hardware y la planificación [17]. Las pausas de GC, los pools agotados, las caches frías y la contención se pueden *aproximar* con parámetros explícitos. La consistencia, las condiciones de carrera y el consenso quedan fuera. Confianza: alta.
- **Ya existe un simulador open source muy parecido al M2.** Breakscale (MIT, unas 2 600 estrellas a diciembre de 2026) corre en el navegador como simulador de eventos discretos, con replays deterministas por semilla, tormentas de reintentos, circuit breakers y 33 componentes [24][25]. Esto prueba que el motor es viable, pero también que **el motor por sí solo no es un foso defensivo**. Confianza: alta.
- **La evidencia a favor de la metáfora 3D existe, pero es débil e indirecta.** Los estudios de ciudades de código muestran mejoras en comprensión frente a líneas base flojas, como Eclipse con Excel [33][34][35]. El 62 % de las propuestas de visualización de software no tiene evaluación o solo una débil [36]. Y Munzner advierte que la perspectiva distorsiona justo el canal de tamaño, que M7 usa para la capacidad [38]. No encontré ningún estudio sobre visualización 3D de *fallas dinámicas* de arquitectura. Confianza: media.
- **La web de fines de 2026 aguanta el producto si el 3D se apoya en WebGL 2.** WebGPU ya funciona en Chrome, Edge y Safari 26, pero no de forma general en Linux ni en Firefox para Android [46][47][48]. El `WebGPURenderer` de three.js vuelve solo a WebGL 2 cuando no hay WebGPU [50]. Confianza: alta.
- **El determinismo entre navegadores no viene gratis.** La especificación ECMAScript define `Math.sin`, `Math.exp`, `Math.log` y `Math.pow` como "aproximados por la implementación" [53][54]. MDN advierte que dan resultados distintos entre navegadores e incluso entre sistemas operativos [55]. `Math.random` no se puede sembrar [53]. Se resuelve con decisiones tempranas: aritmética básica más funciones propias, o Rust/WASM con libm, más un PRNG propio y versionado del motor. Si no se toman desde el principio, es un riesgo alto para M9 y P3. Confianza: alta.
- **La colaboración en tiempo real (P4) es costosa para un desarrollador solo y no es núcleo.** Yjs es maduro (MIT) [64], pero el ejemplo colaborativo de React Flow es de pago (Pro) [61]. Conviene diseñar M1 para que sea compatible con CRDT y posponer la colaboración. Confianza: media.

---

## 2. Modelado de rendimiento y alcance defendible

### 2.1 Lo que dice la teoría clásica

**Leyes operacionales y ley de Little.** La relación L = λW (número medio en el sistema = tasa de llegada × tiempo medio en el sistema) está demostrada en general, sin supuestos de distribución [2]. Junto con la ley de utilización (U = X·S), es la base más sólida que puede tener M2. Un ingeniero senior no discute estos cálculos. Confianza: alta.

**Redes de colas: exactitud reportada.** El libro *Quantitative System Performance* (Lazowska, Zahorjan, Graham y Sevcik, 1984), que sus autores mantienen en línea, dice textualmente: "un gran cuerpo de experiencia indica que los modelos de redes de colas pueden ser exactos dentro de 5 a 10 % para utilizaciones y throughputs, y dentro de 10 a 30 % para tiempos de respuesta" [1, cap. 1]. El mismo libro advierte que "las medidas de rendimiento obtenidas del modelo solo pueden ser tan exactas como las intensidades de carga y demandas de servicio que se le dan como entrada" [1, cap. 1], y que la exactitud de las proyecciones "no puede ser mayor que la exactitud de las proyecciones de carga" [1, cap. 2]. Hecho verificado. Confianza: alta.

> Implicación (inferencia): esas cifras corresponden a modelos **parametrizados con mediciones del sistema real**. Strukt, con valores por defecto de catálogo (M3), no puede aspirar a ellas sin calibración. El error dominante no estará en las ecuaciones sino en los números de entrada.

**Variabilidad y saturación.** La fórmula de Kingman aproxima la espera media en una cola G/G/1 como E[W] ≈ (ρ/(1−ρ)) · ((cₐ² + cₛ²)/2) · E[S]. La espera crece de forma no lineal cuando la utilización ρ se acerca a 1 y es proporcional a la variabilidad de llegadas y servicio [3]. Es la intuición central que Strukt debería enseñar ("a 90 % de utilización, la espera es 9 veces el tiempo de servicio, multiplicada por la variabilidad"). Con distribuciones de cola pesada y varianza infinita, la aproximación deja de valer [4]. Confianza: alta.

**Amplificación por fan-out.** Dean y Barroso muestran que, si cada servidor responde en 10 ms pero tiene un p99 de 1 s, una petición que espera a 100 servidores en paralelo tarda más de 1 s en el 63 % de los casos [16]. Es aritmética de probabilidad (1 − 0,99¹⁰⁰) y un simulador la reproduce sin problema. Hecho verificado. Confianza: alta.

### 2.2 Herramientas académicas y su precisión reportada

| Enfoque | Qué es | Precisión reportada | Comentario |
|---|---|---|---|
| **Layered Queueing Networks (LQN, solver LQNS)**, Carleton | Redes de colas extendidas con "posesión anidada de recursos": un hilo que, mientras espera a la base de datos, sigue ocupando su lugar en el pool [8]. | No encontré una cifra de referencia contra sistemas de microservicios reales. Trabajos del Imperial College señalan que las densidades de tiempo de respuesta del solver "pueden ser menos exactas en LQN complejas, sobre todo con múltiples clases y alta contención" [9] (dato de terceros). | Es la referencia conceptual para modelar pools de hilos y conexiones. La resolución analítica es frágil (problemas de convergencia de la aproximación por defecto, según un artículo de ICPE 2022 [9b]). Un simulador de eventos discretos evita ese problema. |
| **Palladio Component Model**, KIT | Modelo de componentes que se transforma en simulación o en redes de colas. Versión 5.2.1 sobre Eclipse 2023-03 [19]. | El sitio solo dice "bien validado", sin cifras [19]. Extractos de búsqueda atribuyen al artículo original que la exactitud "es suficiente para evaluar decisiones de diseño arquitectónico", y a una disertación del KIT que el cuantil 90 se desvía cerca de 17 % con solo 10 % de error en la demanda especificada. **No pude verificar ninguno de los dos contra el original.** Confianza: baja. | Herramienta de escritorio pesada, orientada a investigación y consultoría. Lo útil es la idea de separar el modelo de componentes del modelo de uso y del modelo de despliegue. |
| **JMT (Java Modelling Tools)**, Politecnico di Milano | Suite GPL: JSIMgraph (simulación de redes de colas y redes de Petri), JMVA (análisis de valor medio), JABA (cuellos de botella), JWAT (caracterización de carga) y JMCH, una animación para enseñar teoría de colas. Versión 1.5.0, del 02-11-2026 [18]. | No aplica (herramienta genérica). | Prueba que hay un público académico que enseña teoría de colas con herramientas visuales. JMT es técnico y no tiene narrativa. Sirve como oráculo para validar el motor de Strukt (comparar resultados en casos simples). |
| **Simulación de eventos discretos (DES) genérica** | SimPy, DESMO-J, Ciw, etc. | Depende del modelo. | Flexible. Su costo crece con el número de eventos. Brooker la llama "una de las herramientas más útiles", pero "sensible a los supuestos del modelo" [14]. |

**Conclusión de 2.2 (inferencia, confianza media):** ninguna herramienta académica ofrece precisión absoluta "lista para usar". Todas dependen de calibrar las demandas de servicio. Ese es el nicho que T8 intenta llenar, y es caro (ver TEC-07).

### 2.3 Fallas metaestables, reintentos, circuit breakers y backpressure

**Bronson et al. (HotOS 2021)** definen la falla metaestable: un disparador lleva al sistema a un estado malo que **persiste aunque el disparador desaparezca**, porque un lazo de retroalimentación lo sostiene [11]. Marc Brooker (AWS) lo resume así: las colas crecen, los clientes agotan el tiempo de espera y el sistema sigue completando trabajo que nadie espera. El throughput se mantiene alto y el goodput cae a cero [11b]. Hecho verificado.

**Huang et al. (OSDI 2022), "Metastable Failures in the Wild"** [10], hechos verificados en el artículo:
- 22 fallas metaestables de 11 organizaciones. Al menos 4 de 15 grandes caídas de AWS en la última década fueron metaestables.
- Disparadores: cerca del 45 % son errores de ingeniería (configuración, despliegues, bugs latentes) y cerca del 35 % son picos de carga. El 45 % de los casos tiene más de un disparador.
- Efecto sostenedor: "por mucho, el más común es la política de reintentos, presente en más del 50 % de los incidentes". También aparecen el manejo de errores costoso, la **contención de locks** y la elección de líder repetida.
- Mitigación: el desprendimiento de carga directo (throttling, descartar peticiones) se usó en más del 55 % de los casos.
- Duración: entre 1,5 y 73,53 horas. Lo más común (35 %) fue entre 4 y 10 horas.
- El artículo amplía el modelo con dos tipos de disparador (pico de carga y **reducción de capacidad**) y dos tipos de amplificación (de carga y **de capacidad**, por ejemplo la **recolección de basura**). Lo comprueba con reproducciones a pequeña escala: un programa Java multihilo, MongoDB replicado y una cache look-aside.
- Afirman que las fallas metaestables "son difíciles de predecir" porque surgen de optimizaciones para el caso común.

**Trabajos 2025-2026 (estado del arte):**
- Isaacs, Alvaro et al. (AWS, HotOS 2025) proponen un conjunto de herramientas que va de cadenas de Markov en tiempo continuo a simulación de eventos discretos y emulación en la nube [12a]. El artículo compañero (arXiv, octubre de 2025) calibra con datos y afirma que su análisis cualitativo "captura y predice muchas instancias de metaestabilidad observadas en el campo" [12b] (dato de terceros, sin cifras de exactitud).
- Farahbakhsh, Alvisi, Haeberlen, Van Renesse et al. (arXiv, mayo de 2026) presentan **Nyx**, un lenguaje de dominio con intérprete y visualizador. Reproduce tormentas de reintentos **con pasos de tiempo discretos**: capacidad de 35 peticiones por paso, carga de 30 y timeout de 4 pasos. Un choque "inseguro" hace crecer la cola sin límite y el goodput colapsa, mientras que uno "seguro" solo causa una perturbación temporal. Hallazgos útiles para Strukt: el backoff exponencial o dar prioridad a las peticiones originales sobre los reintentos elimina la falla, pero **limitar el número de reintentos no basta** para eliminar la metaestabilidad. También critican los modelos de Markov sin memoria porque ignoran la memoria de la planificación [13]. Hecho verificado en el resumen y el cuerpo leído.

**Guía práctica de AWS (Builders' Library, 2019):**
- Brooker: en una cadena de 5 capas donde cada una reintenta 3 veces, la carga sobre la base de datos se multiplica por 243, "lo que hace poco probable que se recupere". La recomendación es reintentar en un solo punto de la pila y limitar los reintentos con un token bucket. Para el timeout, sugiere elegir una tasa aceptable de falsos timeouts (por ejemplo 0,1 %) y usar el percentil de latencia correspondiente (p99,9) [20].
- Yanacek: goodput es "el subconjunto del throughput que se atiende sin errores". Cuando la latencia supera el timeout del cliente, las peticiones fallan y el trabajo se desperdicia. Una buena prueba de carga muestra que el goodput se estabiliza cerca de la utilización completa [21].
- El artículo de 2015 "Exponential Backoff and Jitter" de Brooker compara estrategias de reintento **con una simulación simple** publicada como código abierto, y concluye que el backoff sin jitter es "el claro perdedor" [22] (dato tomado de extractos; no leí la página completa).

**Implicación (inferencia, confianza alta):** los mecanismos de M2 (timeouts, trabajo abandonado que sigue consumiendo capacidad, reintentos con y sin backoff y jitter, circuit breaker, desprendimiento de carga, colas asíncronas) se pueden modelar con reglas explícitas y producen los comportamientos cualitativos documentados. El requisito técnico clave es modelar **el trabajo huérfano**: la petición cuyo cliente ya agotó el timeout sigue ocupando al servidor. Sin eso no aparecen las tormentas de reintentos. Breakscale lo modela así [25].

### 2.4 Fenómenos reales que los modelos de colas suelen no capturar

| Fenómeno | ¿Lo captura un modelo de colas estándar? | ¿Un simulador simplificado puede aproximarlo? Cómo | Recomendación | Evidencia |
|---|---|---|---|---|
| **Pausas de recolección de basura (GC)** | No. Asume una tasa de servicio estable. | Sí, de forma burda: (a) "vacaciones del servidor", es decir pausas periódicas o probabilísticas en las que el nodo no atiende, con frecuencia y duración que crecen con la tasa de asignación (que se puede aproximar con la carga); (b) GC como **amplificador de capacidad**: bajo presión de memoria la capacidad efectiva cae y se puede entrar en metaestabilidad. | **Incluir como parámetro opcional del perfil de runtime (M3)**, con efecto visible en p99. No dar cifras por lenguaje. | Dean y Barroso nombran el GC entre las causas de variabilidad [16]. Huang et al. documentan el GC como amplificador metaestable [10]. |
| **Agotamiento del pool de conexiones** | Parcial. Las redes clásicas suponen que un trabajo usa un recurso a la vez. Las LQN sí modelan "recursos de software" [8]. | Sí, bien: el pool es un servidor múltiple con *c* = tamaño del pool, delante del recurso. Mientras una petición espera la respuesta de la base de datos, retiene su conexión (posesión simultánea). Un simulador de eventos lo resuelve sin aproximaciones analíticas. Un pool demasiado grande también perjudica: hay que combinarlo con contención en la base de datos (ver locks). | **Incluir.** Es de los conceptos más didácticos ("más conexiones no es más rápido"). | HikariCP cita una demostración de Oracle donde bajar el pool de 2048 a 96 conexiones redujo la respuesta de ~100 ms a ~2 ms, y da la fórmula mínima anti-deadlock: pool = Tn × (Cm − 1) + 1 [30]. |
| **Inanición del pool de hilos** | No de forma nativa. | Sí, aproximado: un pool finito de hilos donde las llamadas bloqueantes (síncronas) retienen el hilo durante la espera aguas abajo, más un "inyector" que agrega hilos lentamente (por ejemplo 1 o 2 por segundo). Lo distintivo es la firma: la latencia sube con la CPU muy por debajo del 100 %. | **Incluir como variante del modelo de concurrencia** (bloqueante frente a asíncrono) en M3. | Microsoft documenta que, en inanición, el pool crece rápido a 2-3 veces los núcleos y después 1-2 hilos por segundo, con la CPU muy por debajo del 100 % [31]. |
| **Latencia de cola (p99, p999) y distribuciones de cola pesada** | Las fórmulas cerradas dan medias o colas exponenciales. Con cola pesada y varianza infinita, Kingman no vale [4]. | Sí en simulación: muestrear tiempos de servicio de distribuciones lognormal, gamma o Pareto con media y coeficiente de variación configurables, y calcular percentiles sobre las peticiones simuladas (Breakscale usa gamma más un anillo de latencias [25]). **Pero** la cola real incluye efectos de sistema operativo y hardware que el modelo no ve. | **Incluir los percentiles con una advertencia visible**: "p99 bajo los supuestos de distribución X". Usarlos para comparar, no como predicción. | *Tales of the Tail* (SoCC 2014): los servidores reales "exhiben colas significativamente peores que las que predicen los modelos de colas" por procesos en segundo plano, reordenamiento, interrupciones, ahorro de energía y NUMA. Memcached ingenuo en un núcleo: p99,9 de 5 ms. Afinado en cuatro núcleos: 32 µs [17]. |
| **Vecinos ruidosos** | No. | Sí, como ruido: variación estocástica de la capacidad de un nodo (por ejemplo un proceso de reducción aleatoria de capacidad), o como evento de caos "nodo degradado". | **Incluir como evento de caos en M4** ("latencia degradada"), no como fenómeno modelado desde sus causas. | Dean y Barroso: recursos compartidos y demonios en segundo plano [16]. Li et al.: interferencia de procesos en segundo plano [17]. |
| **Caches frías y calentamiento** | No. Un modelo de colas usa una tasa de acierto fija. | Sí: tasa de acierto dinámica que empieza baja tras un reinicio o escalado y sube con el tráfico (llenado de la cache). Con una cache look-aside, una caída de la tasa de acierto multiplica la carga sobre la base de datos y puede volverse metaestable. | **Incluir** (en Strukt, "cache con tasa de acierto" pasa a ser dinámica). Es de alto valor didáctico. | Huang et al. reproducen metaestabilidad con una cache look-aside [10]. |
| **Contención de locks y en la base de datos** | No a nivel de locks individuales. | Sí, a nivel agregado: la Ley Universal de Escalabilidad (USL) de Gunther, X(N) = N / (1 + σ(N−1) + κN(N−1)), con σ para la contención y κ para la coherencia, produce curvas de throughput que se aplanan e incluso **retroceden** al agregar concurrencia [32]. | **Incluir como curva de capacidad de los nodos de datos** (parámetros σ y κ en el perfil). No modelar locks concretos. | Gunther (arXiv 2008) [32]. Huang et al. citan la contención de locks como efecto sostenedor [10]. |
| **Arranque en frío (serverless) y autoescalado con retraso** | No. | Sí: retraso de aprovisionamiento como parámetro, con capacidad que entra en escalón después del retraso. | **Incluir.** | MiSim reproduce la tendencia del autoescalado de TeaStore, con desfases por diferencias en la política [27]. |

**Lectura de la tabla (inferencia, confianza media-alta):** casi todo lo que la revisión externa I-1.2 señala como "no capturado" (GC, conexiones agotadas, latencias raras) **se puede aproximar** con parámetros explícitos. La condición es mostrarlos como supuestos editables y no como verdades. Lo que no se puede aproximar honestamente es el *valor absoluto* de la cola de latencia de un sistema concreto sin mediciones.

### 2.5 Exactitud relativa frente a absoluta

Pregunta: ¿los modelos de rendimiento ordenan mejor las alternativas ("A resiste más que B") de lo que predicen cifras absolutas?

**Evidencia a favor:**

1. **Lazowska et al. (1984), evidencia directa.** En el capítulo sobre cómo conducir un estudio, los autores concluyen: "cuando se usan en estudios de modificación de sistemas, los modelos de redes de colas pueden proyectar el rendimiento relativo con mayor exactitud que el absoluto". Su ejemplo: el modelo daba 4,8 s cuando se midieron 5,2 s (8 % de error absoluto), y para el sistema modificado proyectó una degradación del 4 % cuando la medida fue del 7,5 %. También señalan que "los efectos primarios de las modificaciones, que dominan el rendimiento, tienden a ser relativamente fáciles de anticipar" [1, caps. 1 y 2]. Hecho verificado. Confianza: alta.
2. **Optimización ordinal (Ho, Sreenivas y Vakili, 1992).** Propone concentrarse en encontrar diseños "buenos, mejores o los mejores" en lugar de estimar con exactitud su valor, porque el orden se determina mucho más rápido y de forma más robusta que el valor. Trabajos posteriores reportan convergencia exponencial para el orden [6]. Confianza: alta en la idea; media en el detalle de la convergencia (no leí el original completo).
3. **Números aleatorios comunes (CRN).** Si se simulan las alternativas A y B con los mismos números aleatorios, se induce correlación positiva y baja la varianza de la diferencia: Var(A−B) = Var(A) + Var(B) − 2Cov(A,B) [7]. **Esto encaja con Strukt:** la misma semilla para A y B da una comparación más nítida. Advertencias: la reducción no está garantizada, y no basta con reusar la semilla; hay que sincronizar cada número aleatorio con el mismo propósito en ambas corridas (flujos separados para llegadas, tiempos de servicio y fallas) [7]. Confianza: alta.
4. **Ingeniería de rendimiento de software (SPE, Connie Smith).** Usa cotas de mejor y peor caso con estimaciones gruesas para filtrar alternativas temprano: si el mejor caso no basta, se buscan alternativas; si el peor caso basta, se sigue adelante [5] (dato de terceros a partir de copias en academia.edu y ResearchGate). Confianza: media.
5. **MiSim (QRS 2022).** Sus autores no pudieron calibrar las demandas de servicio de TeaStore y declaran de antemano: "no esperamos cantidades de instancias similares […] pero sí escalado en momentos similares, es decir, la forma general de la curva". Concluyen que la simulación "predice correctamente la tendencia general", aunque no coincida en valores [27]. Hecho verificado. Confianza: alta.
6. **Práctica industrial.** Knoche y Hasselbring (2025) reportan, en un caso industrial, que "la facilidad de uso y la velocidad tienden a ser más importantes que la precisión" en análisis de tipo "qué pasaría si" [29]. Brooker (2022) pide herramientas centradas en **análisis de sensibilidad**, que muestren cómo varían las propiedades del sistema cuando cambian las entradas [14]. Agar (arXiv, octubre de 2026) propone predecir **cotas** en lugar de valores exactos [28]. Confianza: media.

**Matices (inferencia, confianza media-alta):**
- La ventaja relativa vale **cuando las alternativas difieren en efectos que el modelo representa**: más réplicas, una cola en medio, un circuit breaker. Si difieren en algo que el modelo omite (por ejemplo, dos runtimes con comportamiento de GC distinto, o dos bases de datos con patrones de locks distintos), el orden puede invertirse sin que el modelo lo note.
- Cerca de umbrales metaestables el sistema es biestable: dos alternativas parecidas pueden quedar en lados opuestos del umbral según parámetros inciertos. Ahí conviene mostrar **rangos y sensibilidad** ("A resiste en 9 de 10 variaciones razonables de parámetros; B, en 3") en lugar de un veredicto binario.
- No encontré estudios empíricos modernos que midan la **correlación de rangos** (por ejemplo Spearman) entre predicciones de modelos de colas y mediciones para conjuntos de arquitecturas alternativas. La evidencia es la clásica más casos aislados. Ese experimento podría ser un aporte propio de T8.

**Conclusión para el posicionamiento:** "entender y comparar alternativas bajo supuestos explícitos" tiene respaldo académico directo (Lazowska, Ho, CRN) y práctico (MiSim, SPE, Brooker). "Predecir" no lo tiene sin calibración por sistema.

### 2.6 ¿Pasos de tiempo o eventos discretos? (pregunta abierta de M2)

Esto es inferencia de ingeniería; no encontré estudios que comparen ambos enfoques para este caso de uso.

- **Eventos discretos por petición** (Breakscale [25], SysSimulator [26], MiSim [27], µqSim [23]): cada petición es un objeto, los percentiles son exactos sobre la muestra y es fácil modelar trabajo huérfano, reintentos y circuit breakers. El costo es proporcional a peticiones × saltos. SysSimulator dice simular unas 100 000 peticiones por segundo sobre más de 10 componentes, más rápido que el tiempo real, con un motor en Rust/WASM [26] (dato del autor, sin metodología). Un escenario de 10 minutos a 50 000 rps con 6 saltos son unos 180 millones de eventos: viable en servidor y dudoso en un móvil.
- **Pasos de tiempo con flujo agregado** (modelo de fluidos más ruido; Nyx usa pasos de tiempo [13]): el costo es independiente del volumen de tráfico y el determinismo es fácil. Pierde percentiles exactos (hay que aproximarlos con distribuciones por cohortes) y es más difícil modelar timeouts por petición.
- **Híbrido sugerido para prototipar:** eventos discretos con "peticiones representativas" (cada entidad simulada vale k peticiones reales, con k adaptativo) o pasos de tiempo con cohortes por edad de la petición. **Recomiendo construir dos prototipos mínimos de pocos días cada uno y medir** antes de decidir, porque la elección condiciona M2, M7 (qué se anima) y el determinismo.

### 2.7 Alcance defendible

**Conceptos que el motor puede representar bien** (confianza alta; en modelos calibrados, errores del orden de los que reporta Lazowska):
- Capacidad, utilización, cuellos de botella y saturación (leyes operacionales, ley de Little).
- Crecimiento no lineal de colas y latencia cerca de ρ → 1 y efecto de la variabilidad (Kingman).
- Propagación de latencia en cadenas síncronas y amplificación por fan-out.
- Timeouts, trabajo huérfano, diferencia entre goodput y throughput.
- Reintentos (inmediatos, con backoff, con jitter, con presupuesto o token bucket) y su amplificación multiplicativa entre capas.
- Tormentas de reintentos y metaestabilidad sostenida por reintentos (cualitativamente).
- Desprendimiento de carga, rate limiting, colas asíncronas que absorben picos (backpressure) y bulkheads como pools separados por dependencia.
- Circuit breaker como máquina de estados (cerrado, abierto, semiabierto).
- Caída de nodos o zonas, redundancia, puntos únicos de falla y failover.
- Autoescalado reactivo con retraso de aprovisionamiento.
- Réplicas de lectura y cache con tasa de acierto.
- Costo por hora como aritmética sobre recursos y tiempo.

**Con cuidado** (aproximaciones con supuestos visibles y editables):
- Percentiles p99 y p999 y distribuciones de cola pesada. Válidos para comparar; los valores absolutos dependen de la distribución supuesta y omiten efectos de sistema operativo y hardware [17].
- Pools de conexiones e hilos, inanición y deadlock por pool. Se modelan bien como servidores finitos, pero el tamaño óptimo real depende del hardware [30][31].
- Pausas de GC como "vacaciones" y amplificación de capacidad.
- Caches frías y calentamiento (tasa de acierto dinámica).
- Contención agregada en bases de datos mediante USL (σ, κ), sin locks concretos.
- Vecinos ruidosos y degradación como eventos de caos.
- Umbrales exactos de metaestabilidad. Son sensibles a los parámetros; mostrarlos con análisis de sensibilidad.
- Partición de red como pérdida de conectividad entre grupos de nodos, sin semántica de consistencia.
- Autoescalado predictivo y arranques en frío.
- "Loders explosivos": los ataques volumétricos se representan como picos o patrones de carga. Los "datos malformados" solo como una tasa de mensajes envenenados que fallan o bloquean a un consumidor, no por su contenido.
- Perfiles de runtime ("materiales"): como parámetros (modelo de concurrencia, capacidad por instancia, perfil de GC), nunca como juicios sobre lenguajes.

**Fuera de alcance** (decirlo explícitamente en el producto):
- Consistencia eventual, linealizabilidad y anomalías de aislamiento. Es el terreno de Jepsen y Maelstrom [39], y requiere modelar historias de operaciones, no flujos.
- Condiciones de carrera, deadlocks de código y errores de concurrencia en general.
- Consenso, elección de líder y split-brain (corrección de Raft o Paxos). Es el terreno de DSLabs o TLA+ [40].
- Corrupción de datos y errores lógicos o de configuración, salvo como eventos inyectados.
- Seguridad real (inyecciones, autenticación).
- Efectos de microarquitectura y sistema operativo: NUMA, interrupciones, estados de energía de la CPU [17].
- Predicción absoluta del rendimiento de un sistema concreto sin calibración con mediciones.

---

## 3. Simuladores open source existentes (cómo están hechos)

> **Corrección (2026-12-02):** la auditoría de código [E-11](../experiments/E-11-auditoria-breakscale.md) encontró que Breakscale sí resuelve el determinismo de las funciones transcendentes. Desde el PR #107 (2026-11-07) usa un port propio de fdlibm, con una prueba que prohíbe `Math.*` transcendentales. El repositorio vive en `workersio/breakscale` y su documentación en `xevrion/breakscale-docs`. La fila de Breakscale de esta tabla queda desactualizada en ese punto.

| Proyecto | Técnica | Qué modela | Determinismo | Limitaciones reportadas u observadas |
|---|---|---|---|---|
| **Breakscale** (github.com/xevrion/breakscale; la página del repositorio aparece hoy como `workersio/breakscale`), MIT, unas 2 600 estrellas y 373 commits [24][25] | Eventos discretos con cola de prioridad (montículo mínimo). Las peticiones son objetos. Tiempos de servicio con distribución gamma (media y coeficiente de variación). Cada componente tiene `capacity` × `instances`, más una cola FIFO con límite y descarte. El trabajo de clientes que agotaron el timeout sigue ocupando capacidad. Percentiles sobre un anillo de latencias. Motor sin React, DOM ni E/S [25]. | 33 componentes (balanceador, cache, BD, colas, CDN, rate limiter, circuit breaker, shards, autoescalador, serverless, bulkhead…). Fallas: caídas, lentitud, cortes, pérdida de paquetes, duplicados. 24 ejemplos, 18 desafíos, 6 incidentes reales reconstruidos y una ruta de 48 pasos. Navegador, extensión de VS Code y **servidor MCP** que lee un repositorio y dibuja su arquitectura [24][25]. | Sí: "misma semilla y topología se reproducen idénticas", con links de replay [25]. No documenta cómo maneja las funciones transcendentes entre navegadores. | Sin calibración ni validación contra sistemas reales. Las reconstrucciones se presentan como "diagramas didácticos". Lienzo 2D en SVG hecho a mano, sin 3D [25]. Publicado en el showcase de Vercel el 2026-09-29, con más de 1 200 estrellas en ese momento [24]. |
| **SysSimulator** (syssimulator.com), no es open source [26] | Eventos discretos en Rust compilado a WASM (wasm-pack). La interfaz llama a `step(tick_ms)` unas 60 veces por segundo. | 18 tipos de componente, 57 plantillas, 28 escenarios de caos. Dice alcanzar unas 100 000 rps simuladas [26]. | No se menciona. Usa un generador aleatorio para la tasa de acierto de la cache sin semilla documentada [26]. | El autor cita el costo de serializar entre JS y WASM, el manejo de errores en la frontera y el tamaño del bundle (~280 KB comprimido). Un comentarista reporta varios errores de interfaz [26]. |
| **system-design-sim.dev** (artículo en dev.to) [26b] | Pasos de tiempo de 100 ms en el hilo principal (`setInterval` desde Zustand), con React Flow. | Capacidad = `capacity × replicas`, rechazo por exceso, write-behind. | No: usa `Math.random()` para aciertos de cache, balanceo y fallas (inferencia a partir del código mostrado). | Sin validación. Ilustra los errores típicos: simulación en el hilo de la interfaz, aleatoriedad sin semilla y reintentos sin backoff. |
| **MiSim** (Universidad de Stuttgart y Hamburgo), Apache-2.0 [27] | Eventos discretos sobre DESMO-J (Java). Modelo de arquitectura liviano. | Circuit breaker, limitador de conexiones, reintentos, balanceador, autoescalador; muerte de instancias e inyección de latencia. Hasta 25 métricas. Extensión con Kubernetes (VALUETOOLS 2023). | Resultados reproducibles, con código y datos publicados [27]. | Los autores admiten: "no validamos rigurosamente la exactitud de los demás mecanismos de resiliencia contra mediciones" y "se necesitan más comparaciones con sistemas reales". Con TeaStore solo coincidió la forma de la curva de escalado [27]. |
| **µqSim** (Cornell, ISPASS 2019) [23] | Simulador de redes de colas por eventos para microservicios interactivos, a partir del grafo de dependencias y la plataforma. | Batching, conexiones bloqueantes, pipelining y fan-out ("tail at scale"). | No aplica. | Los autores dicen que "captura con exactitud throughput y latencia de cola" en grafos simples y complejos, sin cifras en el resumen. Requiere modelos detallados de cada microservicio [23] (dato de terceros). |
| **JMT** (Milán), GPL [18] | Simulación y análisis de valor medio de redes de colas, con animación didáctica (JMCH). | Teoría de colas general. | No aplica. | Interfaz técnica en Java de escritorio. Útil como oráculo de validación. |
| **Nyx** (Cornell y UPenn, arXiv 2026) [13] | Lenguaje de dominio con intérprete por pasos de tiempo y campos vectoriales construidos a partir de ejecuciones simuladas. | Metaestabilidad: tormentas de reintentos, un gestor de clúster que oscila. | No indicado. | Herramienta de investigación. Mil ejecuciones de 100 s (40 workers) tardaron unos 3 minutos. |
| **bhatti/simulators**, MIT [26c] | Python con Streamlit (SimPy en parte del proyecto). | Metaestabilidad con interruptor de backoff exponencial, CAP y PACELC, CRDT. | No indicado. | Sin sección de limitaciones. |
| **Maelstrom** (Jepsen), EPL [39] | Red simulada entre procesos que hablan JSON por stdin y stdout. Fallas: particiones, muertes, pausas. Verificación de historias con Jepsen y Elle. | **Corrección** (consistencia hasta serializabilidad estricta), no rendimiento. Más de 25 nodos simulados. | No aplica. | Complementario: cubre exactamente lo que Strukt deja fuera. |
| **DSLabs** (Universidad de Washington) [40] | Nodos como máquinas de estado y búsqueda exhaustiva sobre entregas de mensajes, con depurador visual. | Corrección de protocolos (Paxos, primario y respaldo, KV con sharding y 2PC). | Sí, por construcción. | El espacio de estados crece exponencialmente con la profundidad. No modela tiempos ni throughput. |

Otros proyectos que aparecieron en búsquedas y **no verifiqué**: Faultline, Crucible (github.com/Isidorsson/crucible) y SystemDesignSim (Go con Fyne, en etapa temprana).

**Lecciones técnicas para Strukt (inferencia, confianza media-alta):**
1. El patrón dominante en los simuladores web recientes es **eventos discretos con peticiones como objetos y tiempos muestreados de una distribución**. Funciona para lo didáctico.
2. **Nadie publica validación cuantitativa contra sistemas reales** en el segmento educativo. Ni siquiera MiSim, que es académico, validó rigurosamente sus mecanismos de resiliencia. Un T8 modesto pero honesto sería diferenciador.
3. Breakscale ya cubre el motor determinista con replays por semilla, los desafíos y la ruta de aprendizaje, y hasta la integración con IA vía MCP. **La diferenciación técnica de Strukt no puede ser "tener un motor de colas"**. Tendría que venir de la calibración (T8), la vista 3D (si se demuestra útil), el formato de escenarios reutilizable entre productos (M4) y la evaluación (M5 y P3). (La competencia comercial la analiza otro investigador.)
4. Los errores de los proyectos pequeños (simulación en el hilo de la interfaz, aleatoriedad sin semilla, reintentos sin backoff) muestran qué cuidar desde el día uno.

---

## 4. Evidencia sobre metáfora, 3D y gamificación

### 4.1 Ciudades de código y visualización 3D de software

- **CodeCity, experimento controlado (Wettel, Lanza y Robbes, ICSE 2011):** 41 participantes de la academia y la industria, en cuatro sedes de tres países. CodeCity produjo un aumento estadísticamente significativo en la corrección de las tareas y una reducción del tiempo **frente a Eclipse con Excel** [33]. No pude acceder al texto completo para confirmar los porcentajes que suelen citarse. Confianza: alta en la dirección del efecto; los porcentajes quedan sin verificar. Crítica (inferencia): la línea base (IDE más hoja de cálculo) es débil; no compara contra una visualización 2D buena.
- **Ciudad en VR frente a pantalla (Romano, Capece, Erra, Scanniello y Lanza, IST 2019):** la ciudad, tanto en pantalla como en VR inmersiva, mejoró significativamente la corrección frente a Eclipse, y en VR los participantes fueron más rápidos que en pantalla [34] (según el resumen; no verifiqué el tamaño de la muestra). Confianza: media.
- **ExplorViz (Fittkau, Krause y Hasselbring, VISSOFT 2015):** 29 participantes. La vista jerárquica de paisaje de software aumentó significativamente la corrección frente a una visualización plana, **sin diferencia significativa en tiempo** [35]. Confianza: media.
- **Calidad de la evidencia (Merino et al., JSS 2018):** de 181 artículos de SOFTVIS y VISSOFT, el 62 % (113) no incluye evaluación o incluye solo una débil (anécdotas, escenarios de uso), y solo el 29 % hizo experimentos [36]. Confianza: alta.
- **Problemas de usabilidad del 3D (Merino, Bergel y Nierstrasz, VISSOFT 2018):** las críticas principales al 3D en software son navegación, selección, oclusión y legibilidad del texto. Navegar con ratón y teclado se percibe como "significativamente más complejo" que en 2D. En su estudio (9 participantes, HoloLens), la realidad aumentada redujo la oclusión y facilitó la navegación, pero la selección y la legibilidad del texto siguieron sin resolverse [37]. Confianza: alta en la lista de problemas; baja en la generalización (muestra muy pequeña).
- **Revisión de ciudades de código en VR y AR (Koschke, Steinbeck y Kelter):** concluyen que "varias de las esperanzas puestas en VR/AR aún no se han cumplido" (según un extracto de búsqueda; no leí el texto) [37b]. Confianza: baja-media.
- **Memoria espacial en 2D frente a 3D (Cockburn y McKenzie, CHI 2002):** el desempeño **empeoró** en interfaces físicas y virtuales a medida que aumentaba la libertad de ubicar elementos en la tercera dimensión, y los usuarios las percibieron como más desordenadas [41]. Confianza: alta.
- **Munzner, "no unjustified 3D":** la oclusión oculta información y la perspectiva distorsiona todos los canales de tamaño; el 3D es legítimo para datos espaciales reales y requiere justificación cuidadosa para datos abstractos, sobre todo redes [38]. Confianza: alta.

**Brecha de evidencia importante:** todos estos estudios evalúan **comprensión de estructura de código** (clases, paquetes, métricas). No encontré estudios sobre visualización 3D de **comportamiento dinámico bajo carga** ni de fallas en cascada de arquitecturas, que es lo que haría M7. La evidencia existente no confirma ni refuta el valor de M7; solo dice que el 3D tiene costos de usabilidad conocidos.

**Implicaciones de diseño para M7 (inferencia, confianza media-alta):**
1. **"Capacidad → tamaño" choca con Munzner:** en perspectiva, la altura y el tamaño se leen mal. Opciones: cámara **ortográfica o isométrica** (la propuesta de Claude citada en M7), codificar cantidades en canales que la perspectiva no distorsiona (color, grietas, nivel de llenado de los tanques) y siempre con etiqueta numérica a mano (M8).
2. Mantener una vista 2D animada (el mismo grafo de M6 con flujo y colores) como **alternativa de igual rango**, no solo como opción de accesibilidad. Así se puede medir con usuarios qué vista ayuda más.
3. **Validez de la metáfora estructural:** la carga, la capacidad, el esfuerzo, la redundancia y la falla en cascada se mapean razonablemente. **Pero un edificio que colapsa no se recupera**, y un sistema sobrecargado normalmente sí se recupera cuando baja la carga, salvo en los casos metaestables. Si la vista siempre "derrumba", enseña algo falso sobre la dinámica de recuperación. Propuesta: distinguir visualmente la degradación recuperable (grietas que se cierran, humo que se disipa) del colapso metaestable (la estructura sigue caída aunque baje la carga). Convertido en lección, puede ser una ventaja.
4. Las críticas conocidas a la "metáfora de construcción" en software apuntan al *proceso* de desarrollo (planificación en cascada, rigidez) [42], no a la carga en tiempo de ejecución. No invalidan la metáfora de Strukt, pero un sector de seniors desconfía de las analogías con obras civiles; hay que anticiparlo con M8 siempre a un clic.

### 4.2 Gamificación y juegos de aprendizaje

- **Sailer y Homner (2020), meta-análisis de gamificación del aprendizaje:** efectos pequeños y positivos. En lo cognitivo, g = 0,49 (IC 95 %: 0,30–0,69; k = 19; N = 1 686), estable en los estudios de alto rigor. En lo motivacional, g = 0,36 (k = 16) y en lo conductual, g = 0,25 (k = 9), ambos menos estables. La ficción y la interacción social moderan el efecto conductual [43]. Confianza: alta.
- **Clark, Tanner-Smith y Killingsworth (2016), juegos digitales:** g = 0,33 frente a instrucción sin juego, y "el diseño importa más allá del medio" [44]. Confianza: alta.
- **Wouters et al. (2013), juegos serios:** mejor que la instrucción convencional en aprendizaje (d = 0,29) y retención (d = 0,36), **sin evidencia de que motiven más** (d = 0,26, según una revisión secundaria) [45]. Una nota secundaria indica que los juegos **esquemáticos** fueron más efectivos que los realistas o caricaturescos [45] (dato de terceros). Confianza: alta en el aprendizaje; media en la motivación y en lo esquemático frente a lo realista.
- **Gamificación en la enseñanza de ingeniería de software:** las revisiones de 2023 a 2025 coinciden en que puede subir la participación, pero la evidencia rigurosa es escasa, y la gamificación mal planteada "puede causar caídas significativas en desempeño y motivación" (estudio terciario, SBES 2023) [45b]. Un meta-análisis de 2026 en educación superior (22 estudios) encuentra evidencia "mixta y no concluyente" [45b]. No encontré un tamaño de efecto agregado específico para ingeniería de software. Confianza: media.
- **Detalles seductores:** Sundararajan y Adesope (2020), con 58 estudios y más de 7 500 estudiantes, encuentran que quienes aprenden con detalles interesantes pero irrelevantes rinden menos, y el efecto es peor cuando el detalle está junto a los diagramas relevantes [45c]. Confianza: media-alta. Implicación (inferencia): escombros, humo y física decorativa pueden **restar** aprendizaje si compiten con la información causal. Conviene un modo "limpio" y que el efecto visual nunca tape la métrica.
- **Flexbox Froggy y similares:** Thomas Park, que investigó interacción humano-computadora y educación en computación en Drexel, lo creó inspirado en Frogger, CSS Diner y Erase All Kittens. Es el juego más popular de Codepip, MIT, con 24 niveles [45d][45e]. No encontré estudios de eficacia ni declaraciones de diseño del autor. **Inferencia** sobre por qué funciona, a partir del juego mismo: (1) alcance mínimo (un concepto: flexbox); (2) el jugador escribe **la sintaxis real**, así que lo aprendido se transfiere directo al trabajo; (3) retroalimentación visual inmediata y sin ambigüedad; (4) progresión fina en niveles de minutos; (5) cero fricción (sin cuenta ni instalación). Para Strukt: cada nivel debería aislar un concepto, usar la notación técnica real (los nombres de M8: p99, timeout, backoff) y dar retroalimentación causal inmediata ("el p99 subió porque la cola del servicio B creció").

---

## 5. Viabilidad web a fines de 2026, incluido el determinismo

### 5.1 Gráficos: WebGPU, WebGL, three.js y React Three Fiber

- **Soporte de WebGPU:**
  - web.dev (25 de noviembre de 2025) anunció soporte en todos los navegadores principales: Chrome y Edge 113+ en Windows, macOS y ChromeOS; Chrome 121+ en Android 12+ con GPU Qualcomm o ARM; Firefox 141 en Windows y Firefox 145 en macOS Tahoe sobre ARM; Safari en macOS, iOS y iPadOS 26. **Linux no estaba soportado en ningún navegador** [46].
  - La tabla de implementación de gpuweb (editada el 2 de octubre de 2026) dice que Chrome en Linux funciona en Intel Gen12+ (desde la versión 144) y en NVIDIA con Wayland (desde la 147), con el resto detrás de una bandera. Firefox en Linux solo funciona en Nightly. Firefox para Android, detrás de una bandera. Mozilla espera Linux y Android en 2026 [47].
  - caniuse (estadísticas de octubre de 2026) estima un soporte global del 88,63 %. Marca Firefox de escritorio como "desactivado por defecto", lo que contradice a web.dev en Windows y macOS; probablemente refleja el soporte parcial por plataforma [48].
  - Confianza: alta en el estado general; media en los porcentajes.
- **three.js:** la última versión es r187 (30 de octubre) [49]. Según la documentación, `WebGPURenderer` "intenta usar WebGPU si el navegador lo soporta; si no, vuelve a un backend WebGL 2" [50]. TSL (el lenguaje de sombreado de three.js) genera WGSL o GLSL [50b]. **Implicación:** se puede escribir una vez y servir a ambos. Basta con WebGL 2 como objetivo; WebGPU sería un extra. Confianza: alta.
- **React Three Fiber (documentación oficial):** como mucho 1 000 llamadas de dibujo por cuadro, "idealmente unos cientos o menos". Con `<instancedMesh>` se pueden dibujar "cientos de miles de objetos en una sola llamada". Recomienda `frameloop="demand"` (renderizar solo cuando algo cambia), `PerformanceMonitor` para degradar la calidad si caen los cuadros por segundo, y resolución adaptativa. Advierte que crear 510 geometrías de texto de golpe causó ~1,5 s de bloqueo en un Apple M1 [51]. Confianza: alta.
- **Partículas y escombros (inferencia):** miles de "Loders" o escombros son viables con instancing y animación calculada en el shader o en un worker. **No hace falta un motor de física real**: como la física de M7 es decorativa, una animación procedimental determinista (trayectorias parabólicas precalculadas a partir de la semilla) es más barata, más predecible y reproducible en los replays. Rapier (WASM) es una opción si se quiere física de verdad. Su versión WASM es "totalmente determinista entre plataformas" si se mantienen la misma versión, las mismas condiciones iniciales y el mismo orden de inserción, pero advierte que "`Math.sin` y `Math.cos` no son deterministas entre plataformas" [52]. Confianza: media.
- **Laptops comunes y móviles:** no encontré benchmarks fiables de 2025-2026 de three.js o R3F en laptops de gama media ni en móviles (se agotaron las búsquedas). Inferencia: una escena con decenas a pocos cientos de edificios con geometría simple, instancing, sombras simplificadas y renderizado bajo demanda debería ir fluida en GPUs integradas recientes. En móvil, ver replays es razonable; editar en 3D no lo es. **Pregunta abierta: medir con un prototipo.**
- **Workers y OffscreenCanvas:** OffscreenCanvas tiene un 96,95 % de soporte global (Safari 17+, Firefox 105+, Chrome 69+) [56], así que se puede renderizar fuera del hilo principal. `SharedArrayBuffer` y la memoria WASM compartida **exigen aislamiento entre orígenes** (cabeceras COOP y COEP) [57]. Esto **complica el embed de M9 y P9** dentro de Notion, blogs o README: el documento anfitrión tendría que cooperar. Recomendación (inferencia): un motor de un solo hilo en un Web Worker que se comunica con `postMessage` y buffers transferibles, sin memoria compartida, para que el embed funcione en cualquier lado.

### 5.2 Determinismo numérico entre navegadores (crítico para M9 y P3)

**Hechos verificados:**
- La especificación ECMAScript (borrador vigente) define `Math.sin`, `cos`, `tan`, `exp`, `log`, `acos` y otras como devolviendo "un valor Number **aproximado por la implementación**". Recomienda, sin exigirlo, los algoritmos de fdlibm [53]. `Math.pow` delega en `Number::exponentiate`, que también devuelve "un valor aproximado por la implementación" [54].
- `Math.sqrt` está especificada como el valor exacto redondeado (𝔽 de la raíz real) [53]. Las operaciones `+ − × ÷` siguen IEEE 754 de doble precisión (inferencia a partir de la especificación de los tipos Number; confianza alta).
- `Math.random` usa "un algoritmo o estrategia definido por la implementación" [53] y no se puede sembrar desde JavaScript. V8 usa xorshift128+ desde 2015 [58].
- MDN: "Muchas funciones de `Math` tienen una precisión dependiente de la implementación. Distintos navegadores pueden dar resultados distintos. ¡Incluso el mismo motor en otro sistema operativo o arquitectura puede dar resultados distintos!" [55].
- WebAssembly: las fuentes de no determinismo documentadas son los patrones de bits y el signo de los NaN, el SIMD relajado, la memoria compartida entre hilos y el agotamiento de recursos [59]. Wasm no trae funciones transcendentes nativas. Si se compilan con una libm en software (como hace Rust), corren como aritmética IEEE determinista (inferencia apoyada en que Rapier logra determinismo entre plataformas en WASM [52]).

**Por qué importa (inferencia, confianza alta):** el motor necesita `exp` y `log` para muestrear distribuciones exponenciales, lognormales o gamma, y probablemente `pow` para el backoff exponencial. Una diferencia en el último bit de un `Math.exp` puede cambiar el orden de dos eventos, y con eso un circuit breaker que abre o no abre. En sistemas caóticos o metaestables, el resultado final puede divergir por completo. El replay de M9 se vería distinto en Firefox que en Chrome, y la puntuación de P3 calculada en el servidor (Node/V8) podría no coincidir con la que vio el candidato en Safari.

**Soluciones conocidas, de más a menos recomendadas para Strukt (inferencia, confianza media-alta):**
1. **Motor en Rust (o C) compilado a WASM**, con una libm en software, **un solo hilo** y sin SIMD relajado. El mismo binario `.wasm` corre en el navegador y en el servidor (Node o Wasmtime). Es la ruta que demuestra Rapier [52]. El costo es la frontera entre JS y WASM, que SysSimulator reporta como fricción [26].
2. **Motor en TypeScript** restringido a `+ − × ÷`, `Math.sqrt`, operaciones enteras (`Math.imul`, desplazamientos) y **funciones propias** de `exp`, `log` y `pow`, escritas solo con aritmética básica (por ejemplo, un port de fdlibm). Prohibir `Math.sin`, `exp`, `log`, `pow` y `random` en el núcleo con una regla de lint.
3. **Punto fijo con enteros** para el tiempo simulado (por ejemplo, microsegundos enteros) y para los contadores. Evita la acumulación de errores de flotante en la cola de eventos. Es recomendable incluso con las opciones 1 o 2.
4. **PRNG propio y sembrable** con operaciones enteras (familias xoshiro, PCG o sfc32), con **flujos separados por propósito** (llegadas, tiempos de servicio, fallas, cache). Esto también habilita los números aleatorios comunes al comparar A y B [7].
5. **Orden determinista:** desempate explícito en la cola de eventos (tiempo, prioridad, número de secuencia), iteración solo sobre estructuras con orden definido (los `Map` y `Set` de JS iteran en orden de inserción según la especificación) y ordenamientos estables.
6. **Pruebas doradas entre motores:** en CI, correr un conjunto de escenarios en Chromium, Firefox y WebKit (por ejemplo con Playwright) y en Node, y comparar un hash de la salida, al estilo del hash MD5 de la instantánea que propone Rapier [52].
7. **Versionado del motor:** el replay debe guardar `versión del motor + modelo + escenario + semilla`, y cada versión del motor debe seguir disponible para reproducir replays y puntuaciones antiguas. Rapier exige la misma versión para garantizar determinismo [52]. Esto se conecta con la pregunta abierta de M4 sobre versionar sin invalidar puntuaciones.
8. **Red de seguridad para M9:** guardar junto al replay un resumen compacto de la salida (eventos clave más un hash). Si algún navegador diverge, se detecta y se puede mostrar la salida registrada en lugar de recalcularla. Para P3, el servidor es la autoridad: la puntuación oficial siempre se calcula allí.

### 5.3 Tamaño de grafo y rendimiento del motor en el navegador

No encontré mediciones publicadas de cuántos nodos o cuántas peticiones por segundo aguanta un simulador así en el navegador, más allá de la cifra del autor de SysSimulator [26]. **Es una pregunta abierta que solo un prototipo responde.** Inferencia: para lo educativo (de 5 a 50 nodos) no debería haber problema. Para Enterprise (cientos de nodos y tráfico realista) probablemente hará falta el modelo agregado (2.6) o correr en el servidor.

---

## 6. Editores de grafos, layout automático y colaboración en tiempo real

### 6.1 Editores de grafos

- **React Flow (xyflow):** MIT, unas 39 200 estrellas. Paquetes `@xyflow/react`, `@xyflow/svelte` y `@xyflow/vue` [60]. La documentación actual habla de **React Flow 13, compilado con el React Compiler** (memorización automática). Sus advertencias de rendimiento: no leer el arreglo completo de nodos dentro de componentes, guardar el estado derivado en un store propio (Zustand o Redux) y simplificar los estilos con muchos nodos. No da umbrales numéricos de nodos [60b]. Se financia con suscripciones Pro y patrocinios. **El ejemplo colaborativo es Pro (licencia de pago)** y usa Yjs con y-websocket [61]. Confianza: alta. Inferencia: es la opción por defecto, madura y con buen ecosistema para M6. El riesgo de licencia es bajo (MIT), salvo por los ejemplos Pro.
- **tldraw:** el SDK exige licencia comercial para producción, con precio por valor (hay que pedir cotización), prueba de 100 días, descuento para startups y licencia gratuita solo para hobby no comercial [62]. Confianza: alta. Inferencia: es una dependencia cara y con riesgo de proveedor para un fundador solo; no lo recomiendo como base de M6.
- **Otras alternativas** (JointJS, Rete.js, Cytoscape.js, AntV X6, GoJS con licencia comercial): **no las verifiqué** por falta de cupo de búsqueda.

### 6.2 Layout automático

Comparación que publica React Flow [63]:

| Biblioteca | Tamaños dinámicos | Subflujos (grupos o zonas) | Enrutamiento de aristas | Tamaño del bundle (valor de la insignia) | Nota |
|---|---|---|---|---|---|
| dagre | Sí | Sí, con un problema abierto que impide hacerlo bien | No | ~40 KB | Rápido, poca configuración, recomendado para árboles. MIT, unas 5 900 estrellas. Solo el repositorio de la organización dagrejs recibe actualizaciones [63b]. |
| d3-hierarchy | No | No | No | ~15 KB | Exige una sola raíz y el mismo tamaño para todos los nodos. |
| d3-force | Sí | No | No | ~16 KB | Iterativo y más difícil de configurar. |
| **ELK (elkjs)** | Sí | **Sí** | **Sí** | **~1,45 MB** | "El más configurable" y también "el más complicado"; es asíncrono. Se genera con GWT a partir del Java de ELK. Soporta Web Workers de serie. Modularización deficiente es un problema conocido [63c]. Unas 2 900 estrellas. |

**Implicaciones (inferencia, confianza media):**
- Las agrupaciones de M1 (zonas, regiones, bounded contexts) piden subflujos, así que **ELK es casi obligatorio** pese a su peso. Conviene cargarlo de forma diferida en un worker.
- Para M7, reutilizar el layout 2D (ELK por capas) como **plano de la ciudad** da coherencia entre vistas y determinismo.
- Problema no resuelto por estas bibliotecas: **estabilidad del layout ante ediciones** (que agregar un nodo no reacomode toda la ciudad). Para la memoria espacial del usuario es importante. Se puede mitigar fijando las posiciones de nodos existentes o con layout incremental. No verifiqué el soporte de ELK para esto.

### 6.3 Colaboración en tiempo real (P4)

- **Yjs:** MIT, unas 23 100 estrellas. Proveedores: y-websocket, y-webrtc y y-indexeddb (persistencia local). Servidores: Hocuspocus (autoalojado, con SQLite), Y-Sweet (S3 o sistema de archivos, también en la nube), Liveblocks (alojado) y PartyKit [64]. Confianza: alta.
- **Automerge 3** (julio de 2025): usa el formato columnar comprimido también en memoria y reduce el uso de memoria "más de 10 veces". En un ejemplo, pegar Moby Dick bajó de ~700 MB a ~1,3 MB, y un documento que no cargaba en 17 horas cargó en 9 segundos. Son anécdotas, no benchmarks sistemáticos [65]. Confianza: media.
- **Liveblocks (precios vigentes en la página):** gratis hasta 500 salas activas al mes y 10 conexiones por sala. Pro, 30 USD al mes. Team, desde 600 USD al mes. Más uso medido aparte (por ejemplo 0,002 USD por minuto de colaboración) [66]. Confianza: alta en lo publicado.
- **Loro** (CRDT en Rust/WASM): no lo pude verificar (la página devolvió 403).

**Costo para un desarrollador solo (inferencia, confianza media):** la sincronización básica de un grafo con Yjs es abordable en días. El costo real está en lo de alrededor: deshacer y rehacer coherente entre usuarios, permisos por documento, **migraciones de esquema de M1 sobre documentos CRDT** (no hay "ALTER TABLE"; las versiones viejas del cliente conviven con las nuevas), validación de invariantes del grafo (un CRDT puede dejar una arista que apunta a un nodo borrado), presencia, cursores y operación del servidor de sincronización. Con un fundador solo, recomiendo **posponer P4** y, mientras tanto, diseñar M1 como mapas indexados por ID estable (nodos, aristas y grupos como `Map<id, objeto>`, no como arreglos ordenados), validar invariantes al leer y no al escribir, y versionar el esquema dentro del documento. Así migrar a Yjs más adelante es barato.

---

## 7. Implicaciones para Strukt

### 7.1 Pros (lo que la evidencia respalda)

1. **El posicionamiento "entender y comparar" tiene respaldo académico directo**: Lazowska et al. sobre exactitud relativa [1], optimización ordinal [6], números aleatorios comunes [7] y MiSim [27]. Strukt puede citar estas fuentes en su propia documentación. Esto convierte la limitación en una postura profesional.
2. **Valor didáctico alto y bien fundado.** Los mecanismos centrales de M2 (reintentos, timeouts, desprendimiento de carga, metaestabilidad) son la causa sostenedora más común de las grandes caídas documentadas [10], y Brooker señala que las herramientas formales no responden preguntas de latencia ni de sobrecarga [14]. Strukt ataca un hueco que reconocen ingenieros senior.
3. **La viabilidad técnica del motor en el navegador está demostrada** por proyectos existentes: Breakscale (eventos discretos, replays por semilla) [25] y SysSimulator (Rust/WASM) [26].
4. **El stack web es maduro**: React Flow (MIT) [60], ELK y dagre [63], three.js con vuelta automática a WebGL 2 [50], instancing para miles de objetos [51], OffscreenCanvas al 97 % [56].
5. **El determinismo es alcanzable con técnicas conocidas** (WASM con libm, PRNG propio, punto fijo, pruebas doradas) [52][59]. Además, la misma maquinaria de semillas habilita comparaciones A/B estadísticamente nítidas [7].
6. **Los fenómenos que critica la revisión externa I-1.2** (GC, pools, colas de latencia) **se pueden aproximar** con parámetros explícitos (tabla 2.4). Mostrarlos como supuestos editables convierte una debilidad en una lección ("¿qué pasa con tu diseño si el GC pausa 200 ms cada 10 s?").
7. **El hueco de validación del segmento es real**: ni los simuladores educativos ni MiSim publican validación cuantitativa de sus mecanismos de resiliencia [25][27]. Un T8 modesto y honesto sería diferenciador.

### 7.2 Debilidades detectadas

| Código | Debilidad | Severidad sugerida | Probabilidad | Por qué | Mitigación sugerida |
|---|---|---|---|---|---|
| **TEC-01** | Las cifras absolutas (latencias, rps, costos) serán inexactas sin calibración. Si un senior ve un número que no le cuadra, puede dejar de creerle a todo [1][17]. | **Alta** | Alta | Es inevitable con valores de catálogo; la teoría dice que la exactitud no supera la de las entradas [1]. | Posicionar como "comparar bajo supuestos". Panel de supuestos siempre visible. Mostrar resultados como rangos o sensibilidad. M8 con fórmulas consultables. T8 con pocos experimentos canónicos. |
| **TEC-02** | **El motor no es un foso defensivo.** Breakscale (MIT) ya ofrece eventos discretos en el navegador, replays deterministas, tormentas de reintentos, 33 componentes, desafíos y MCP [24][25]. | **Alta** | Alta (ya ocurrió) | Cualquier competidor puede partir de código abierto equivalente. | Diferenciar en calibración (T8), formato de escenarios reutilizable (M4), evaluación explicable (M5 y P3) y, si los tests lo confirman, la vista 3D. Revisar Breakscale a fondo antes de escribir M2. |
| **TEC-03** | **Determinismo entre navegadores y servidor.** `Math.exp`, `log`, `pow` y `sin` dependen de la implementación [53][54][55]. Si el motor los usa, los replays y las puntuaciones divergen. | **Alta** (crítica para P3 si se ignora) | Alta si no se diseña; baja si se diseña | Es barato de resolver al principio y muy caro de corregir después, porque invalida los replays guardados. | Opciones 1 a 8 de la sección 5.2. Decidir desde el día uno entre Rust/WASM con libm o TS restringido con funciones propias. Lint que prohíba `Math.*` transcendentes en el núcleo. |
| **TEC-04** | **Versionado del motor.** Cualquier cambio del motor (corrección de un bug, un parámetro) cambia los resultados de los replays y puntuaciones antiguos. | **Media-alta** | Muy alta | P3 necesita puntuaciones comparables en el tiempo y M9 promete replays idénticos. | Guardar la versión del motor en cada replay. Mantener los binarios de versiones anteriores (es fácil con WASM). Política explícita de recalibrar escenarios de P3 por versión. |
| **TEC-05** | **La evidencia a favor del 3D es indirecta y débil**, y el 3D trae costos de usabilidad conocidos (navegación, oclusión, selección, texto) [36][37][38][41]. "Capacidad → tamaño" en perspectiva se lee mal [38]. | **Media** (alta si el 3D es la propuesta de valor principal) | Media | Ningún estudio evalúa 3D para fallas dinámicas de arquitectura. Los estudios de ciudades de código usan líneas base débiles [33]. | Cámara isométrica u ortográfica. Cantidades codificadas en color, grietas y llenado. Vista 2D animada como alternativa de igual rango. Prueba A/B temprana con usuarios (podría ser un hallazgo publicable). |
| **TEC-06** | **Desajuste de la metáfora:** un edificio colapsado no se recupera; un sistema sobrecargado normalmente sí. | **Media** | Media | Puede enseñar una dinámica falsa (todo colapso es permanente) o hacer ver como "trampa" la recuperación. | Lenguaje visual que distinga degradación recuperable de colapso metaestable, y usarlo como lección. |
| **TEC-07** | **T8 (calibración) es caro.** Implica montar arquitecturas de referencia, pruebas de carga reales y análisis por cada mecanismo. Ni el equipo académico de MiSim lo hizo con rigor [27]. | **Alta** si se promete en el lanzamiento; media si se acota | Alta | Para un fundador solo, T8 completo es un proyecto de investigación de meses. | Acotar a 3-5 experimentos canónicos (saturación de un servicio, cadena síncrona con timeouts, tormenta de reintentos con y sin backoff, cola que absorbe un pico) y medir sobre todo el **acierto en el orden** de las alternativas, que es la promesa del producto. |
| **TEC-08** | **Valores por defecto del catálogo (M3):** la capacidad de "Postgres estándar" varía en órdenes de magnitud según la carga de consultas. Presentar cifras como realistas expone a críticas fáciles. | **Media** (alta para P6 y P7) | Alta | Es el error dominante, según la teoría clásica [1]. | Valores ilustrativos y editables, con su procedencia citada. Para Enterprise, solo valores calibrados con observabilidad propia. |
| **TEC-09** | **Assess puntuado por un modelo simplificado premia optimizar para el modelo** (aprender las peculiaridades del simulador en lugar del diseño real). | **Media-alta** | Media | Es la ley de Goodhart aplicada a una evaluación (inferencia). Agrava los riesgos de validez de P3. | Puntuar con varias semillas y variaciones de parámetros (robustez) en lugar de una sola corrida. Combinar con la explicación del candidato. Que no exista una sola configuración óptima memorizable. |
| **TEC-10** | **El costo de la simulación por eventos crece con el tráfico.** No hay datos públicos de tamaño máximo de grafo ni de rps en el navegador [26]. | **Media** | Media | Escenarios de Black Friday con tráfico realista pueden ser lentos en el navegador o en móvil. | Prototipar eventos discretos frente a pasos de tiempo agregados (2.6). Peticiones representativas. Servidor para escenarios grandes. |
| **TEC-11** | **Embed (M9 y P9) frente a aislamiento entre orígenes:** si el motor usa `SharedArrayBuffer` o WASM con hilos, el embed en sitios de terceros se complica [57]. | **Media** (baja si se decide temprano) | Media | COOP y COEP exigen cooperación del documento anfitrión. | Motor de un solo hilo en un worker, sin memoria compartida. |
| **TEC-12** | **WebGPU no es universal** (Linux, Firefox para Android, dispositivos viejos) [46][47]. | **Baja** | Alta | three.js vuelve solo a WebGL 2 [50]. | Apuntar a WebGL 2 como base. |
| **TEC-13** | **La colaboración en tiempo real es costosa** para un desarrollador solo: migraciones de esquema sobre CRDT, deshacer, permisos, invariantes. El ejemplo de React Flow es de pago [61][64]. | **Media** | Alta si se intenta temprano | Desvía meses del núcleo. | Posponer P4. Diseñar M1 con mapas por ID y versión de esquema para facilitar Yjs después. |
| **TEC-14** | **Layout:** ELK es pesado (~1,45 MB) y complejo, y ninguna biblioteca resuelve por sí sola la estabilidad del layout ante ediciones, que importa para la memoria espacial en 3D [63]. | **Baja-media** | Media | Afecta la experiencia de M6 y M7, no la viabilidad. | Carga diferida en un worker, posiciones fijadas o layout incremental, y el mismo plano para 2D y 3D. |
| **TEC-15** | **Detalles seductores:** escombros, humo y física decorativa pueden restar aprendizaje [45c]. | **Media** | Media | La evidencia de meta-análisis es consistente, aunque con efectos pequeños a moderados. | Modo limpio. Efectos que nunca tapen la métrica. Retroalimentación causal explícita. |

### 7.3 Preguntas abiertas

1. **¿Eventos discretos o pasos de tiempo agregados?** Se responde con dos prototipos medidos: costo por escenario, fidelidad de percentiles y facilidad para el determinismo (2.6).
2. **¿Rust/WASM o TypeScript restringido para el motor?** WASM da determinismo sólido y el mismo binario en servidor y navegador. TypeScript da velocidad de desarrollo con asistente de IA, pero exige disciplina con las funciones matemáticas. ¿Cuál le rinde más a un fundador solo?
3. **¿Cuál es el tamaño máximo de grafo y de tráfico** que corre fluido en una laptop de gama media y en un móvil? (No hay datos públicos.)
4. **¿El 3D mejora la comprensión de fallas dinámicas frente a un 2D animado?** No hay estudios. Una prueba A/B temprana con 10 a 20 desarrolladores daría la primera evidencia, y quizá contenido publicable.
5. **¿Qué 3-5 experimentos de T8** demuestran mejor el acierto *en el orden* de las alternativas? ¿Con qué infraestructura (k6 sobre contenedores) y a qué costo?
6. **¿Cómo se presenta la incertidumbre** sin abrumar al estudiante (rangos, bandas, "resiste en 9 de 10 variaciones")?
7. **¿Política de versionado del motor y de los escenarios para P3?** ¿Se recalibran las puntuaciones por versión del motor?
8. **¿Qué se aprende de Breakscale** (código MIT): cómo modela los componentes y si su determinismo sobrevive entre navegadores? Conviene auditarlo antes de diseñar M2.
9. **¿Cámara isométrica u ortográfica o 3D libre?** La evidencia (Munzner, Cockburn y McKenzie) se inclina hacia lo isométrico, pero falta probarlo con usuarios.
10. **¿Cuánto modelo de costos (P7) es defendible** sin precios de nube actualizados automáticamente? (No investigado aquí.)

---

## 8. Fuentes

Fecha de consulta de todas las fuentes: 2026-12-01, salvo que se indique otra cosa. Para los textos clásicos se indica el año de publicación.

**Teoría y modelado de rendimiento**
- [1] Lazowska, Zahorjan, Graham y Sevcik, *Quantitative System Performance*, Prentice-Hall, 1984. Capítulos en línea: https://homes.cs.washington.edu/~lazowska/qsp/ (cap. 1: https://homes.cs.washington.edu/~lazowska/qsp/Images/Chap_01.pdf ; cap. 2: https://homes.cs.washington.edu/~lazowska/qsp/Images/Chap_02.pdf ; cap. 12: https://homes.cs.washington.edu/~lazowska/qsp/Images/Chap_12.pdf)
- [2] Little, J. D. C., "A Proof for the Queuing Formula: L = λW", *Operations Research* 9(3), 1961. https://doi.org/10.1287/opre.9.3.383
- [3] Fórmula de Kingman: https://en.wikipedia.org/wiki/Kingman%27s_formula ; forma con coeficientes de variación: https://arxiv.org/pdf/1706.09440
- [4] Colas con servicio de cola pesada: https://ir.cwi.nl/pub/1188/1188D.pdf ; https://web.stanford.edu/~jblanche/papers/O-CBlanchetG09.pdf
- [5] Smith, C. U., ingeniería de rendimiento de software (cotas de mejor y peor caso): https://www.academia.edu/53805670/Software_performance_engineering ; https://researchgate.net/profile/Connie-Smith-10/publication/221224378_Introduction_to_Software_Performance_Engineering_Origins_and_Outstanding_Problems/links/627165d2107cae2919857b4c/Introduction-to-Software-Performance-Engineering-Origins-and-Outstanding-Problems.pdf
- [6] Ho, Sreenivas y Vakili, "Ordinal optimization of DEDS", *Discrete Event Dynamic Systems* 2, 1992. https://www.doi.org/10.1007/BF01797280
- [7] Números aleatorios comunes: https://en.wikipedia.org/wiki/Variance_reduction ; Glasserman y Yao: https://business.columbia.edu/sites/default/files-efs/pubfiles/4261/glasserman_yao_guidelines.pdf ; diapositivas FU Berlin: https://www.mi.fu-berlin.de/inf/groups/ag-tech/teaching/2012_SS/L_19540_Modeling_and_Performance_Analysis_with_Simulation/12.pdf
- [8] Layered Queueing Networks: https://en.wikipedia.org/wiki/Layered_queueing_network ; herramientas de Carleton: https://carleton.ca/rads/software/ ; Woodside, arquitectura de recursos de software: https://typeset.io/pdf/software-resource-architecture-and-performance-evaluation-of-1e1wb56gn7.pdf
- [9] Exactitud de solvers LQN (Imperial College): https://www.doc.ic.ac.uk/~gcasale/content/pdfs/tse24mdn.pdf ; https://www.doc.ic.ac.uk/~gcasale/content/pdfs/mascots21mdn.pdf
- [9b] Aproximaciones multiservidor en LQNS (ICPE 2022): https://research.spec.org/icpe_proceedings/2022/companion/p129.pdf
- [10] Huang et al., "Metastable Failures in the Wild", OSDI 2022. https://www.usenix.org/conference/osdi22/presentation/huang-lexiang ; PDF: https://www.usenix.org/system/files/osdi22-huang-lexiang.pdf
- [11] Bronson, Aghayev, Charapko y Zhu, "Metastable Failures in Distributed Systems", HotOS 2021. https://pure.psu.edu/en/publications/metastable-failures-in-distributed-systems/
- [11b] Brooker, M., comentario sobre metaestabilidad: https://brooker.co.za/blog/2021/05/24/metastable/
- [12a] Isaacs, Alvaro et al., "Analyzing Metastable Failures", HotOS 2025. https://cdn.amazon.science/a4/ff/894a054e485f9d80936e796fbd07/analyzing-metastable-failures.pdf ; seminario: https://sky.cs.berkeley.edu/?p=3314
- [12b] Alvaro, Isaacs et al., "Formal Analysis of Metastable Failures in Software Systems", arXiv, octubre de 2025. https://arxiv.org/abs/2510.03551
- [13] Farahbakhsh, Lu, Alvisi, Haeberlen y Van Renesse, "Characterizing Metastable Faults and Failures" (Nyx), arXiv, 31 de mayo de 2026. https://arxiv.org/html/2606.00942v1
- [13b] Majumdar et al., "Learning Metastable Dynamics", arXiv 2609.14712, septiembre de 2026 (solo metadatos leídos). https://arxiv.org/pdf/2609.14712
- [14] Brooker, M., "Formal Methods Only Solve Half My Problems" (2022): https://brooker.co.za/blog/2022/06/02/formal/ ; "Simple Simulations for System Builders" (abril de 2022): https://brooker.co.za/blog/2022/04/11/simulation/
- [16] Dean y Barroso, "The Tail at Scale", *CACM* 56, 2013. https://www.andrew.cmu.edu/user/gaurij/18-847F-Readings/tail_at_scale.pdf ; https://research.google/pubs/pub40801/
- [17] Li, Sharma, Ports y Gribble, "Tales of the Tail", SoCC 2014. https://syslab.cs.washington.edu/papers/latency-socc14.pdf
- [18] JMT, Java Modelling Tools (v1.5.0, 02-11-2026): https://jmt.sourceforge.net/
- [19] Palladio Simulator: https://www.palladio-simulator.com/ ; publicaciones del KIT (extractos no verificados): https://publikationen.bibliothek.kit.edu/1000036063/2859682 ; https://publikationen.bibliothek.kit.edu/1000009096/552498
- [20] Brooker, M., "Timeouts, retries, and backoff with jitter", AWS Builders' Library, 5 de diciembre de 2019. https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter
- [21] Yanacek, D., "Using load shedding to avoid overload", AWS Builders' Library, 5 de diciembre de 2019. https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload
- [22] Brooker, M., "Exponential Backoff And Jitter", AWS Architecture Blog, 2015 (leído solo en extractos). https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/
- [28] Deshpande, Yadwadkar y Arun, "Agar: What-If Analysis for Microservice Applications", arXiv, 27 de octubre de 2026. https://arxiv.org/abs/2610.36636
- [29] Knoche y Hasselbring, análisis "qué pasaría si" en migración a microservicios, arXiv, enero de 2025. https://arxiv.org/abs/2501.18230v1
- [30] HikariCP, "About Pool Sizing": https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing
- [31] Microsoft, "Debug ThreadPool Starvation" (actualizado el 4 de septiembre de 2025): https://learn.microsoft.com/en-us/dotnet/core/diagnostics/debug-threadpool-starvation
- [32] Gunther, N., "A General Theory of Computational Scalability Based on Rational Functions" (USL), arXiv, 2008. https://arxiv.org/pdf/0808.1431

**Simuladores**
- [23] Zhang, Gan y Delimitrou, µqSim/uqSim, ISPASS 2019. https://arxiv.org/abs/1911.02122 ; https://www.csl.cornell.edu/~delimitrou/papers/2019.ispass.qsim.pdf
- [24] Breakscale en Vercel Community, 29 de septiembre de 2026: https://community.vercel.com/t/breakscale-a-system-design-simulator-where-every-number-is-measured/49917
- [25] Breakscale, repositorio y wiki: https://github.com/xevrion/breakscale ; https://github.com/xevrion/breakscale/wiki
- [26] SysSimulator (Rust/WASM), dev.to (año no visible; probablemente 2026): https://dev.to/ronitdahiya/i-compiled-rust-to-webassembly-to-build-a-system-design-simulator-that-runs-entirely-in-your-3j1n
- [26b] system-design-sim.dev, dev.to: https://dev.to/code_sherpa/how-i-simulated-a-distributed-system-in-the-browser-40m4
- [26c] bhatti/simulators: https://github.com/bhatti/simulators
- [27] Frank, Wagner, Hakamian, Straesser y van Hoorn, "MiSim", QRS 2022 (preprint): https://dqualizer.github.io/files/QRS22-FrankWagnerHakamianStraesserVanHoorn2022MiSim-preprint-nodoi.pdf ; proyecto: https://awesome.ecosyste.ms/projects/github.com%2Fcambio-project%2Fmisim
- [39] Maelstrom (Jepsen): https://github.com/jepsen-io/maelstrom
- [40] DSLabs: https://github.com/emichael/dslabs
- Otros mencionados sin verificar: https://github.com/Isidorsson/crucible ; https://github.com/javanhut/SystemDesignSim ; https://github.com/Gbd199/Systemizer

**Visualización, metáfora y aprendizaje**
- [33] Wettel, Lanza y Robbes, "Software Systems as Cities: A Controlled Experiment", ICSE 2011. https://2011.icse-conferences.org/content/software-systems-cities-controlled-experiment.html
- [34] Romano et al., "On the use of virtual reality in software visualization: The case of the city metaphor", IST 2019. https://www.inf.usi.ch/faculty/lanza/PUBS/J/Roma2019a.pdf
- [35] Fittkau, Krause y Hasselbring, "Hierarchical Software Landscape Visualization for System Comprehension", VISSOFT 2015. https://oceanrep.geomar.de/id/eprint/29386/1/vissoft15main-mainid8-p-fca6e5d-25093-preprint.pdf ; datos: https://zenodo.org/records/18853
- [36] Merino, Ghafari, Anslow y Nierstrasz, "A Systematic Literature Review of Software Visualization Evaluation", JSS 2018. https://scg.unibe.ch/research/softvis-eval ; https://boris.unibe.ch/126936/8/Meri18a-postprint.pdf
- [37] Merino, Bergel y Nierstrasz, "Overcoming Issues of 3D Software Visualization through Immersive Augmented Reality", VISSOFT 2018. https://scg.unibe.ch/download/merino/Meri18c.pdf
- [37b] Koschke et al., revisión de ciudades de código en VR y AR (extracto): https://see.uni-bremen.de/wp-content/uploads/2021/03/Spatial-Orientation-in-VR-basedSoftware-Cities.pdf
- [38] Munzner, T., *Visualization Analysis and Design*, 2014, reglas prácticas: https://www.cs.ubc.ca/~tmm/courses/436V-20/slides/rulesofthumb.pdf ; https://cs.ubc.ca/~tmm/talks/vad/VAD-rules.pdf
- [41] Cockburn y McKenzie, "Evaluating the effectiveness of spatial memory in 2D and 3D physical and virtual environments", CHI 2002. https://courses.washington.edu/hcde511/a14/readings/cockburn-chi02.pdf
- [42] Críticas a la metáfora de construcción: https://www.jamesshore.com/v2/blog/2005/that-damned-construction-analogy ; https://agilepainrelief.com/blog/software-development-is-not-a-form-of-construction/ ; https://steveberczuk.substack.com/p/the-construction-metaphor-for-software
- [43] Sailer y Homner, "The Gamification of Learning: a Meta-analysis", *Educational Psychology Review* 32, 2020. https://link.springer.com/article/10.1007/s10648-019-09498-w
- [44] Clark, Tanner-Smith y Killingsworth, "Digital Games, Design, and Learning", *Review of Educational Research* 86(1), 2016. https://pmc.ncbi.nlm.nih.gov/articles/PMC4748544
- [45] Wouters et al., "A Meta-Analysis of the Cognitive and Motivational Effects of Serious Games", *J. Educational Psychology* 105(2), 2013. https://research-portal.uu.nl/en/publications/a-meta-analysis-of-the-cognitive-and-motivational-effects-of-seri/
- [45b] Gamificación en la enseñanza de ingeniería de software: https://arxiv.org/pdf/2405.05209 ; https://www.mdpi.com/2073-431x/13/8/196 ; https://ceur-ws.org/Vol-3844/paper04.pdf ; https://journals.sagepub.com/doi/10.1177/21582440261421375
- [45c] Sundararajan y Adesope, "Keep it Coherent" (detalles seductores), 2020: https://news.wsu.edu/press-release/2020/03/19/seductive-details-inhibit-learning ; https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/Keep-it-Coherent-A-Meta-Analysis-of/99900601155501842
- [45d] Thomas Park y Codepip (Mozilla Hacks, 20 de octubre de 2021): https://hacks.mozilla.org/2021/10/hacks-decoded-thomas-park-founder-of-codepip/
- [45e] Flexbox Froggy: https://codepip.com/games/flexbox-froggy/ ; https://thomaspark.co/?p=11108

**Web, gráficos y determinismo**
- [46] web.dev, "WebGPU is now supported in major browsers", 25 de noviembre de 2025. https://web.dev/blog/webgpu-supported-major-browsers
- [47] gpuweb, Implementation Status (editado el 2 de octubre de 2026): https://github.com/gpuweb/gpuweb/wiki/Implementation-Status
- [48] caniuse, WebGPU (estadísticas de octubre de 2026): https://caniuse.com/webgpu
- [49] three.js, versiones (r187, 30 de octubre): https://github.com/mrdoob/three.js/releases
- [50] three.js, documentación de WebGPURenderer: https://threejs.org/docs/pages/WebGPURenderer.html
- [50b] three.js, TSL (wiki editada el 24 de junio de 2026): https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language
- [51] React Three Fiber, "Scaling performance": https://r3f.docs.pmnd.rs/advanced/scaling-performance
- [52] Rapier, determinismo en JavaScript y WASM: https://rapier.rs/docs/user_guides/javascript/determinism
- [53] ECMAScript (borrador vigente), objeto Math: https://tc39.es/ecma262/multipage/numbers-and-dates.html
- [54] ECMAScript, `Number::exponentiate`: https://tc39.es/ecma262/multipage/ecmascript-data-types-and-values.html
- [55] MDN, objeto Math: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math
- [56] caniuse, OffscreenCanvas: https://caniuse.com/offscreencanvas
- [57] MDN, SharedArrayBuffer: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer
- [58] V8, "There's Math.random(), and then there's Math.random()", 17 de diciembre de 2015. https://v8.dev/blog/math-random
- [59] WebAssembly, no determinismo: https://github.com/WebAssembly/design/blob/main/Nondeterminism.md

**Editores, layout y colaboración**
- [60] xyflow (React Flow): https://github.com/xyflow/xyflow
- [60b] React Flow, rendimiento: https://reactflow.dev/learn/advanced-use/performance
- [61] React Flow, ejemplo colaborativo (Pro): https://reactflow.dev/examples/interaction/collaborative
- [62] tldraw, precios y licencia: https://tldraw.dev/pricing
- [63] React Flow, layouting: https://reactflow.dev/learn/layouting/layouting
- [63b] dagre: https://github.com/dagrejs/dagre
- [63c] elkjs: https://github.com/kieler/elkjs
- [64] Yjs: https://github.com/yjs/yjs
- [65] Automerge 3, julio de 2025: https://automerge.org/blog/automerge-3/
- [66] Liveblocks, precios: https://liveblocks.io/pricing
