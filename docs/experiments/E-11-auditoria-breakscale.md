# E-11 — Auditoría de código de Breakscale

> Fecha: 2026-12-02. Autor: Claude (experimento E-11 del [plan de experimentos](../03-soluciones.md#6-plan-de-experimentos)).
> Objeto: `github.com/workersio/breakscale`, commit `3fc94defa9d2` (2026-11-26), licencia MIT. Metadatos de GitHub leídos el 2026-12-01.
> Método: lectura del código con `grep`, `find` y lectura de archivos. **No ejecuté nada**: no instalé dependencias, no corrí pruebas ni scripts. Los números de rendimiento o de pruebas que cito los afirman el código o los autores, no los medí.
> Convenciones: las rutas son relativas a la raíz del repositorio, con la forma `archivo:línea`. **Hecho** es lo que vi en el código o en los metadatos de GitHub. **Inferencia** es razonamiento mío y lo marco como tal. Lo que no verifiqué lo digo.
> Pregunta que responde: qué copiar como idea, qué evitar y cómo se compara Breakscale con los requisitos R-01 y R-04, para confirmar o revisar la decisión DF-4 (motor propio).

---

## 1. Resumen

- **Es un simulador serio de eventos discretos, no una animación.** Hecho: el motor (`src/sim`, unas 19 400 líneas sin contar ejemplos, más 12 500 de pruebas) es TypeScript puro, sin React, DOM ni E/S. Modela slots finitos, colas FIFO acotadas, tiempos de servicio gamma, trabajo abandonado que sigue consumiendo capacidad, reintentos con backoff y jitter, circuit breakers, autoescalado con retraso, 33 componentes y diez tipos de falla programables en tiempo simulado (siete de nodo y tres de enlace), más pérdida de paquetes por arista.
- **Resolvió el determinismo numérico entre navegadores, justo lo que la Fase B marcaba como riesgo.** Hecho: desde el 2026-11-07 (PR #107) el motor usa su propio port de fdlibm para `log`, `log2`, `exp`, `pow` y `cos`, con una prueba que falla si alguien vuelve a llamar a `Math.exp` y compañía, y hashes dorados de la salida. El PRNG (mulberry32) usa solo operaciones enteras. Esto **corrige** la tabla de [B-tecnico §3](../research/B-tecnico.md#3-simuladores-open-source-existentes-cómo-están-hechos), que decía que no estaba documentado.
- **Aun así, no cumple el contrato de replay de R-04.** Hecho: el tiempo es flotante en milisegundos. Hay un solo flujo aleatorio para todo (el propio código admite que "cualquier falla desplaza el flujo aleatorio"). El autoescalador decide en los bordes de cada cuadro de animación. Los replays no guardan versión del motor, y los links se decodifican contra los valores por defecto vigentes. En la CI, sus pruebas de determinismo corren solo en Node sobre x86-64.
- **No sirve para comparaciones A/B con números aleatorios comunes ni para sensibilidad.** Inferencia apoyada en hechos: con un solo flujo y sorteos condicionados a los parámetros, cambiar un parámetro de un nodo desincroniza todos los sorteos posteriores. Breakscale lo compensa con márgenes y varias semillas, no con CRN.
- **"Can you break it?" es la mejor idea para adoptar.** Hecho: es una búsqueda determinista de fallas (simples, pares y triples con un PRNG sembrado por la propia consulta) seguida de una reducción al estilo delta debugging, y cada ruptura se confirma en una segunda semilla contra la misma semilla sin fallas, con un margen del 10 %.
- **Validación interna fuerte, externa nula.** Hecho: hay 201 archivos de prueba con invariantes estrictas (conservación de peticiones, sin NaN, invariancia al troceo del avance). No hay ninguna comparación con teoría de colas (M/M/1, M/M/c) ni con sistemas reales, y el muestreador gamma no tiene prueba de momentos.
- **Proyecto joven con un solo autor.** Hecho: creado el 2026-08-23, 373 commits, 2 609 estrellas. `xevrion` firma 298 de los 344 commits humanos (87 %). Bus factor de 1. `engine.ts` tiene 5 699 líneas.
- **DF-4 se mantiene en (a), motor propio.** Lo que falta en Breakscale es arquitectónico (representación del tiempo, flujos aleatorios, planificación del control, versionado) y atraviesa el motor entero. La licencia MIT permite tomar todas las ideas. Cambia un matiz: el argumento técnico "nadie resuelve el determinismo entre navegadores" se debilita, y eso inclina E-4 hacia TypeScript con funciones matemáticas propias (sección 10).

---

## 2. Arquitectura general

**Lenguajes y herramientas (hecho).** TypeScript en todo el repositorio. React 19 y Vite 8 para la web, TypeScript `~7.0.2`, Bun como gestor y ejecutor de scripts, Vitest para pruebas, Playwright para regresión visual y oxlint (`package.json:25-54`). El lienzo es SVG hecho a mano y los gráficos se dibujan sin biblioteca (`README.md`, sección "Built with").

**Partes del repositorio (hecho).**

| Parte | Ruta | Qué es |
|---|---|---|
| Motor | `src/sim/` | Simulador puro: sin React, DOM ni E/S (`AGENTS.md:3-4`, `README.md`, "Run it locally"). |
| Aplicación web | `src/` (`App.tsx`, `components/`, `learn/`, `share/`, `content/`) | Lienzo, inspector, métricas, ruta de aprendizaje, glosario, enlaces compartidos. |
| Extensión de VS Code | `extension/` | Un webview que carga la misma aplicación (266 líneas en `extension/src/extension.ts`). |
| Servidor MCP | `mcp/` | Paquete npm `breakscale-mcp` (`mcp/package.json:2-3`), alojado también en `mcp.breakscale.tech`. Importa el motor directamente (`mcp/src/run.ts:1`). |
| Almacén de links | `worker/src/index.ts` | Cloudflare Worker con KV para links cortos. Los diseños llegan cifrados con una clave que viaja en el fragmento de la URL (`worker/src/index.ts:1-20`). |
| Herramientas | `tools/` | Genera las páginas de ejemplos del sitio de documentación y benchmarks (`tools/build-docs.ts:1-11`). |
| Documentación | repositorio aparte `xevrion/breakscale-docs` (MIT, Mintlify) | Guías y páginas de ejemplos generadas desde los presets. |

**Tamaño (hecho, conteo de líneas con `wc -l`).**

| Conjunto | Líneas |
|---|---|
| Todo el código TS/TSX sin pruebas (`src`, `mcp`, `extension`, `worker`, `tools`) | ≈ 82 400 |
| Motor sin pruebas (`src/sim`) | ≈ 25 000 |
| Motor sin pruebas ni datos de ejemplos (sin `presets.ts`, `challenges.ts`, `incidents.ts`, `annotations.ts`) | ≈ 19 400 |
| Pruebas del motor | ≈ 12 500 |
| Todas las pruebas (201 archivos) | ≈ 41 800 |
| CSS | ≈ 16 300 |

Archivos más grandes del motor: `engine.ts` (5 699), `presets.ts` (3 945), `types.ts` (1 934), `breakit.ts` (1 518), `oplog.ts` (1 339), `behaviour-messaging.ts` (1 145), `judge.ts` (1 016), `fdlibm.ts` (842).

**Cómo encaja (hecho).**

- `App.tsx` crea el `Engine` en el hilo principal (`src/App.tsx:1491-1503`) y lo avanza en un bucle de `requestAnimationFrame` con el tiempo real de cada cuadro, recortado a 100 ms (`src/App.tsx:1620-1638`, `MAX_FRAME_MS` en `src/App.tsx:618`). React vuelve a dibujar a unos 10 Hz.
- La búsqueda de "Can you break it?" corre en un Web Worker (`src/useBreakSearch.ts:166`, `src/breakit.worker.ts`), con un respaldo en el hilo principal por tramos (`src/useBreakSearch.ts:155`). Las comprobaciones de desafíos corren en el hilo principal por tramos (`src/useChallengeCheck.ts:164`).
- No hay `SharedArrayBuffer` ni `Atomics` en ningún lado (búsqueda en `src/`).
- El motor no conoce los tipos de componente. Cada tipo es un objeto de comportamiento registrado (`src/sim/behaviour.ts:1-18`) que solo puede tocar una interfaz estrecha, `BehaviourCtx` (`src/sim/engine-types.ts`). Agregar un componente no toca el bucle de eventos (`src/sim/behaviour.ts:10-12`).

---

## 3. Modelo del motor

### 3.1 Eventos discretos con avance por cuadros

**Hecho.** Es un simulador de eventos discretos sobre un montículo mínimo ordenado por `(time, seq)` (`src/sim/heap.ts:1`, `src/sim/heap.ts:68-70`). Hay 13 tipos de evento: llegada, fin de servicio, timeout, sondeo de worker, reintento, llegada por enlace con latencia, temporizador de comportamiento, fin de falla, pausas y manadas (`src/sim/engine.ts:139-162`).

La interfaz pública es `advance(deltaMs)`: procesa todos los eventos hasta `now + dt`, con `dt` recortado a 100 ms y un tope de 60 000 eventos por llamada (`src/sim/engine.ts:67-69`, `src/sim/engine.ts:2248-2283`). Al final de cada llamada integra la utilización, ejecuta los `onTick` de los componentes que lo declaran y registra la historia (`src/sim/engine.ts:2273-2276`). Es decir: **eventos discretos para las peticiones, pero con trabajo periódico atado a los bordes de `advance()`**. La sección 4 explica por qué importa.

### 3.2 Cómo viaja una petición

**Hecho.**

1. Un `client` genera llegadas de Poisson (huecos exponenciales) a `rps` peticiones por segundo, en lazo abierto (`src/sim/engine.ts:2943-2972`). Hay seis patrones: estable, rampa, pico, ciclo diario, ráfagas y manada (`src/sim/types.ts:1400-1401`). Cada petición lleva una clave de un espacio de 64 con sesgo Zipf opcional (`src/sim/keys.ts:13`, `src/sim/keys.ts:27-50`).
2. Al llegar a un nodo, si hay un slot libre (de `capacity × instances`) empieza el servicio; si no, espera en una cola FIFO; si la cola supera `queueLimit`, se descarta (`shed`) (`src/sim/engine.ts:3661`, `src/sim/engine.ts:4625`, `README.md`, "Finite server slots").
3. El tiempo de servicio propio se sortea de una gamma con media `serviceMs` y coeficiente de variación `serviceCv` (`src/sim/engine.ts:3631-3634`, `src/sim/random.ts:46-54`).
4. Al terminar su trabajo propio, el nodo llama a sus vecinos. El modo por defecto es `all`: llama a **todas** las aristas de salida en paralelo y espera a todas. La latencia del nodo es su trabajo propio más el máximo de los hijos (`src/sim/engine.ts:3199-3204`, `src/sim/engine.ts:4551`). Un balanceador usa el modo `one` y elige una sola arista (`src/sim/engine.ts:3173-3197`).
5. Un `service`, un `worker` o una `lambda` **retienen su slot mientras esperan** a sus dependencias (`blocksOnDownstream`, `src/sim/behaviour.ts:398-414`, `src/sim/engine.ts:3822-3834`). Así se modela el agotamiento del pool de hilos: una base de datos lenta llena los servidores que tiene delante.
6. Una arista puede tener `latencyMs` fija y `lossRate`. `bandwidthRps` está declarado pero el motor lo ignora (`src/sim/types.ts:677-706`).

Inferencia: el modo `all` en paralelo no representa llamadas **secuenciales** dentro de un mismo servicio (primero la cache, luego la base de datos). Se aproxima encadenando nodos, pero cambia la latencia y la retención de slots.

### 3.3 Mecanismos de resiliencia

**Hecho.**

- **Timeouts.** Cada nodo llamador tiene `timeoutMs`, que acota **cada intento**, no el total con reintentos (`src/sim/engine.ts:3446`, `src/sim/engine.ts:4229-4233`). El timeout **no cancela** el trabajo de abajo: la petición abandonada sigue ocupando su slot hasta terminar (`src/sim/engine.ts:4235-4240`). Así aparecen las tormentas de reintentos.
- **Reintentos.** `retries` por nodo llamador. El backoff es exponencial con jitter: 25 ms × 2^(n−1) × U(0,5; 1,5) (`src/sim/engine.ts:125`, `src/sim/engine.ts:4508-4520`). La base de 25 ms es una constante: no se puede configurar, no tiene tope y no existe un presupuesto de reintentos tipo token bucket. Hay además un componente `retryqueue` con redelivery estilo SQS (`src/sim/behaviour-resilience.ts:242`).
- **Circuit breaker.** Máquina de tres estados (cerrado, abierto, semiabierto), ventana de errores por cubetas, mínimo de 5 muestras para disparar y `halfOpenProbes` sondas (`src/sim/behaviour-edge.ts:340-450`). Las transiciones se evalúan **de forma perezosa, en la admisión, comparando marcas de tiempo simuladas**, porque hacerlo por tick "ataría la transición a la cadencia de cuadros y perdería determinismo" (`src/sim/behaviour-edge.ts:364-366`).
- **Rate limiter y load shedder.** Token bucket; el shedder reserva fichas para el tráfico prioritario (`src/sim/behaviour-edge.ts:176`, `src/sim/behaviour-resilience.ts:627`).
- **Bulkhead.** Concurrencia máxima con modo rechazar o esperar, cola de adquisición y timeout de adquisición (`src/sim/behaviour-resilience.ts:110`).
- **Autoescalado.** Controlador de seguimiento de objetivo sobre la utilización suavizada del nodo vigilado, con `cooldownMs`, paso porcentual, `warmupMs` de aprovisionamiento y bajada inmediata (`src/sim/behaviour-control.ts:125-300`). Se conecta por una arista de control que no transporta peticiones (`src/sim/types.ts:656-677`).
- **Caches.** Cada petición sortea un Bernoulli con `hitRate`, independiente en cada cache (`src/sim/behaviour.ts:416-438`). No hay claves, calentamiento ni vaciado tras una caída. El issue #31 lo señala (dos caches de 80 % en cadena multiplican sus fallos como si fueran independientes) y el PR #140, abierto, agrega claves con LRU, TTL y cache vacía tras reiniciar, apagado por defecto.
- **Base de datos.** Contención de escritura lineal: cada escritura espera `lockMs` por cada otra escritura en curso (`src/sim/behaviour-store.ts:380-430`). No es la ley universal de escalabilidad (USL) que propone [B-tecnico §2.4](../research/B-tecnico.md#24-fenómenos-reales-que-los-modelos-de-colas-suelen-no-capturar).
- **Idempotencia y corrección.** Hay claves de idempotencia (`src/sim/engine.ts:403-458`) y un registro de operaciones con tres verificadores: cobros duplicados, escrituras confirmadas y perdidas, y lecturas que no ven la propia escritura (`src/sim/oplog.ts:1-47`).

### 3.4 Fallas

**Hecho.** Siete fallas de nodo: `crash`, `crash-instance`, `slow` (factor), `errors` (tasa), `partition` (aristas), `restart` (tiempo caído) y `pause` (pausa tipo GC) (`src/sim/types.ts:1484-1536`). Tres de arista: cortar, duplicar con una tasa y perder las respuestas, cada una con su acción inversa (`src/sim/types.ts:1598-1610`). Además, `lossRate` es una propiedad fija de la arista, no una falla programada. Las fallas se programan en tiempo simulado (`atMs`) y el bucle de eventos las aplica después de todos los eventos de ese milisegundo, en orden de lista (`src/sim/engine.ts:2255-2258`, `src/sim/engine.ts:2290-2312`). Una falla que el usuario provoca con un clic se graba con la hora simulada del cuadro, así que se puede reproducir (`src/sim/engine.ts:1773`).

Frente a la lista de la tarea: caída, lentitud, congelamiento (`pause`), partición, pérdida y duplicación están todas.

### 3.5 Catálogo de componentes

**Hecho.** 33 tipos en `src/sim/types.ts:1-34`, con valores por defecto en `src/sim/presets.ts:56-460`. Todos comparten los parámetros base `capacity`, `instances`, `serviceMs`, `serviceCv`, `queueLimit`, `hitRate`, `errorRate`, `timeoutMs`, `retries` y `rps` (`src/sim/types.ts:37-92`). La tabla lista los parámetros propios.

| Grupo | Componente | Comportamiento | Parámetros propios (valor por defecto) | Mecanismo |
|---|---|---|---|---|
| Núcleo | `client` | `behaviour.ts:359` | `rps` 50, `timeoutMs` 1000, `traffic`, `trafficPeriodS`, `keySkew`, `burstSize`, `herdSize`, `herdSpreadMs` | Fuente de Poisson en lazo abierto. |
| | `lb` | `behaviour.ts:381` | capacidad 256, 0,5 ms | Menos cargado si los pesos son iguales (empate por índice); aleatorio ponderado si no. |
| | `service` | `behaviour.ts:398` | 8 slots, 25 ms, CV 0,6, cola 64 | Retiene el slot mientras espera; llama a todo. |
| | `cache` | `behaviour.ts:416` | `hitRate` 0,8, 3 ms | Bernoulli independiente. |
| | `queue` | `behaviour.ts:449` | `queueLimit` 5000 | Confirma de inmediato y guarda el mensaje. |
| | `worker` | `behaviour.ts:471` | 4 slots, 25 ms | Saca el mensaje más antiguo de todas sus colas. |
| | `db` | `behaviour-store.ts:438` | 6 slots, 30 ms, CV 0,7, `lockMs` 15, `readFraction`, `flushEveryMs` | Pool con contención de escritura; escritura no durable opcional. |
| Control | `autoscaler` | `behaviour-control.ts:157` | `targetUtil` 0,7, `minCapacity` 1, `maxCapacity` 12, `cooldownMs` 3000, `scaleStepPct` 0,5, `warmupMs` 4000 | Seguimiento de objetivo con retraso. |
| | `region` | `behaviour-control.ts:483` | `regions` 2, `activeRegion`, `failoverMs` 5000 | Conmutación con retraso de detección. |
| Borde | `cdn` | `behaviour-edge.ts:47` | `hitRate` 0,92, 2 ms | Cache de borde. |
| | `ratelimiter` | `behaviour-edge.ts:176` | `rateLimitRps` 100, `burst` 100 | Token bucket. |
| | `breaker` | `behaviour-edge.ts:369` | `errorThreshold` 0,5, `windowMs` 5000, `openMs` 3000, `halfOpenProbes` 3 | Tres estados, transiciones perezosas. |
| Datos | `replica` | `behaviour-data.ts:115` | `replicaCount` 3, `replicationLagMs` 50, `readFraction` 0,9, `freshReads` | Primario para escrituras; lecturas con retraso. |
| | `shard` | `behaviour-data.ts:473` | `shardCount` 4, `shardCapacity` 4, `hotKeyFraction` 0 | Particiones con clave caliente. |
| Almacenes | `objectstore` | `behaviour-store.ts:113` | 64 slots, 90 ms, `prefixRps` 150 | Límite por prefijo. |
| | `coldstorage` | `behaviour-store.ts:186` | 24 slots, 2800 ms | Restauraciones lentas. |
| | `searchindex` | `behaviour-store.ts:544` | `indexMs` 60, `indexLagMs` 1500 | Lecturas que no ven escrituras recientes. |
| | `timeseriesdb` | `behaviour-store.ts:614` | `rangeQueryFraction` 0,05, `rangeQueryMs` 120 | Consultas por rango costosas. |
| | `graphdb` | `behaviour-store.ts:669` | `traversalDepth` 2 | Costo que crece con la profundidad. |
| | `vectordb` | `behaviour-store.ts:724` | `indexSizeK` 1000, `recallTarget` 0,9 | Costo según índice y recall. |
| Mensajería | `streambroker` | `behaviour-messaging.ts:304` | `partitions` 4 | Un mensaje en vuelo por partición y grupo. |
| | `pubsub` | `behaviour-messaging.ts:443` | — | Amplificación: una entrega por suscriptor. |
| | `websocket` | `behaviour-messaging.ts:529` | 400 conexiones, `connectionMs` 30000 | Conexiones retenidas (ley de Little). |
| | `apigateway` | `behaviour-messaging.ts:674` | `rateLimitRps` 300, `burst` 300, `authFailRate` 0,01 | Límite y autenticación. |
| | `sidecar` | `behaviour-messaging.ts:781` | `timeoutMs` 500, `retries` 2, `outlierAfter` 5, `openMs` 3000 | Proxy con detección de atípicos. |
| | `lambda` | `behaviour-messaging.ts:936` | `coldStartMs` 350, `keepWarmMs` 12000, `maxConcurrency` 40 | Arranque en frío y concurrencia máxima. |
| | `cron` | `behaviour-messaging.ts:1077` | `intervalMs` 20000, `batchSize` 50 | Lotes periódicos. |
| Resiliencia | `bulkhead` | `behaviour-resilience.ts:110` | `bulkheadMax` 8, `bulkheadMode` reject/wait, `acquireQueueMax` 100, `acquireTimeoutMs` 1000 | Concurrencia acotada. |
| | `retryqueue` | `behaviour-resilience.ts:242` | `timeoutMs` 1000, `retries` 2, cola 2000 | Redelivery con DLQ. |
| | `transcoder` | `behaviour-resilience.ts:341` | `renditions` 3, 1200 ms | Trabajo por rendición. |
| | `edgecompute` | `behaviour-resilience.ts:408` | `edgeShare` 0,3, `cpuMsCap` 2 | Responde una parte en el borde. |
| | `writebehind` | `behaviour-resilience.ts:488` | `flushDelayMs` 200 | Confirma antes de escribir. |
| | `loadshedder` | `behaviour-resilience.ts:627` | `rateLimitRps` 300, `burst` 300, `lowPriorityShare` 0,3, `priorityReserve` 0,3 | Descarte por prioridad. |

Hay además 24 ejemplos, 18 desafíos y 6 incidentes reales reconstruidos (conteo de `id:` en `src/sim/presets.ts`, `src/sim/challenges.ts` y `src/sim/incidents.ts`). Hay un modo de proveedor de nube con precios citados, cuyos valores derivados se etiquetan como reglas empíricas, no como mediciones (`src/content/vendors/derive.ts:1-20`).

Una regla de contribución interesante: un componente nuevo necesita "una prueba que demuestre que se comporta distinto de todos los existentes", y uno que solo cambia valores por defecto no entra (`AGENTS.md:90-92`).

### 3.6 Percentiles

**Hecho.**

- **En vivo:** cada nodo tiene un anillo de 4096 latencias con su marca de tiempo. p50, p95 y p99 salen de una ventana de 5 s, ordenando como máximo 512 muestras: si el anillo tiene más, se toman con un paso fijo (`src/sim/engine.ts:96-100`, `src/sim/engine.ts:519-596`). El cuantil usa interpolación lineal entre rangos, como el tipo 7 de R (`src/sim/engine.ts:612-620`). Por encima de unas 820 peticiones por segundo el anillo cubre menos de 5 s (inferencia aritmética: 4096 / 5).
- **En verificaciones (desafíos y "break it"):** un registro (`tally`) guarda todas las latencias de la ventana y usa el rango más cercano exacto (`src/sim/engine.ts:631-700`, `src/sim/judge.ts:678-684`).
- **Solo cuentan los éxitos.** Las latencias se registran solo si la petición terminó bien (`src/sim/engine.ts:4406-4408`; `src/sim/judge.ts:129`, "percentiles de los éxitos de la ventana"). Inferencia: cuando las fallas crecen, el p99 puede *mejorar* porque las peticiones lentas fallan por timeout y salen de la muestra. Es un sesgo de supervivencia conocido. Breakscale lo mitiga mostrando la tasa de error al lado, pero el número del percentil no lo dice.

---

## 4. Determinismo

### 4.1 Veredicto

**Determinista y portable en el núcleo, cuando se avanza con pasos fijos. No cumple el contrato de replay de Strukt.**

- Para corridas sin interfaz con paso fijo (desafíos, "break it", scripts), los replays deberían ser idénticos en Chrome, Safari y Node. Los autores lo verificaron en Node arm64 y JavaScriptCore (PR #107). Firefox no aparece mencionado en ningún lado. Inferencia: debería cumplirse también, porque el código usa solo aritmética IEEE básica y operaciones enteras, pero nadie lo verificó.
- En la interfaz en vivo, el avance sigue al reloj de la pantalla. Los diseños con autoescalador (y todo lo muestreado por cuadro) dependen de la cadencia de cuadros. Los propios autores escriben que la cifra en vivo "se acerca a la del veredicto, sin ser igual" (`src/App.tsx:4017-4021`).
- Entre versiones del motor no hay ninguna garantía: un replay no guarda qué motor lo produjo.

### 4.2 Evidencia

| Aspecto | Qué hace Breakscale (hecho) | Evidencia | ¿Sirve entre navegadores? |
|---|---|---|---|
| PRNG | mulberry32: un estado de 32 bits, `Math.imul` y desplazamientos. Salida en [0,1) con resolución 2⁻³². | `src/sim/random.ts:15-29` | Sí. Operaciones enteras definidas por la especificación. Inferencia: periodo de 2³² sorteos, corto para corridas largas a mucho tráfico. |
| Semilla | Entero sin signo de 32 bits; se valida al entrar y se guarda con el diseño. Por defecto vale 1. | `src/sim/seed.ts:13-26`, `src/sim/engine.ts:1195-1197`, `src/sim/types.ts:727-735` | Sí. |
| Flujos | **Uno solo** por motor. Llegadas, servicio, enrutamiento, pérdidas, errores, aciertos de cache, claves y jitter salen del mismo `Rng`. | `src/sim/engine.ts:1006`, `src/sim/engine.ts:1197`; sorteos en `engine.ts:2969-2970`, `3043`, `3056`, `3118`, `3268`, `3341`, `3371`, `3633`, `4100`, `4110`, `4518`, `4595`; `ctx.roll()` en `behaviour.ts:428`, `behaviour-edge.ts:60`, `behaviour-data.ts:171`, `behaviour-store.ts:406` | Determinista, pero sin CRN. El propio código lo admite: "cualquier falla desplaza el flujo aleatorio del motor" (`src/sim/breakit.ts:42-45`). |
| Sorteos condicionados | Algunos sorteos ocurren solo si un parámetro es distinto de cero: `errorRate > 0`, `lossRate > 0`, duplicación activa, `serviceMs > 0`, `cv > 0,01`. El muestreador gamma por rechazo consume un número variable de sorteos. | `src/sim/engine.ts:4100`, `src/sim/engine.ts:3336-3341`, `src/sim/engine.ts:3366-3371`, `src/sim/engine.ts:3631-3634`, `src/sim/random.ts:49`, `src/sim/random.ts:57-79` | Determinista, pero cambiar un parámetro de A a B desincroniza todos los sorteos que siguen. Otros sorteos se hacen siempre, a propósito, para no desplazar el flujo (`src/sim/behaviour-store.ts:395-397`). La disciplina existe, pero no se aplica de forma uniforme. |
| Funciones transcendentes | Port línea por línea del fdlibm de V8 para `log`, `log2`, `exp`, `pow` y `cos`. | `src/sim/fdlibm.ts:1-27`; exportaciones en `fdlibm.ts:113`, `169`, `223`, `302`, `828`; usos en `random.ts:1`, `engine.ts:11`, `keys.ts:1` | Sí. Las pruebas comparan bits con una referencia x86-64 compilada con `-ffp-contract=off`: 15 casos conflictivos y un barrido de 20 000 entradas resumido en un SHA-256 (`src/sim/fdlibm.test.ts:47-68`, `103-120`). |
| Prohibición de `Math.*` | Una prueba recorre el código fuente del motor (sin comentarios) y falla si encuentra `Math.log`, `exp`, `pow`, `sin`, `cos`, `tan` y otras, o el operador `**`. | `src/sim/fdlibm.test.ts:215-233` | Sí. Verifiqué con `grep` que ningún archivo del motor fuera de pruebas llama a esas funciones (solo aparecen en comentarios). `Math.sqrt`, la única no elemental que queda, está especificada con redondeo exacto. |
| `Math.random` y reloj | No aparecen en el motor. `Math.random` solo está en código de interfaz (`src/savedDesigns.ts:66`, `extension/src/extension.ts:203`). | búsqueda en `src/sim` | Sí. |
| Tiempo | **Flotante, en milisegundos.** `now = 0` y `target = now + dt` con el `dt` de cada cuadro. Las fallas pueden caer en tiempos como 1234,5 ms. | `src/sim/engine.ts:1009`, `src/sim/engine.ts:2250-2273`; `src/sim/faults.test.ts:74` | Determinista con IEEE, pero no es tiempo entero (R-04 pide microsegundos enteros). |
| Desempate | `(time, seq)`, con `seq` monótono por inserción. Sin prioridad por tipo de evento. | `src/sim/heap.ts:68-70`, `src/sim/engine.ts:5278-5297` | Sí. Falta la prioridad explícita que pide R-04. |
| Orden de iteración | `Map` en orden de inserción. Ordenamientos estables o numéricos. El balanceador desempata por índice. El worker saca el mensaje más antiguo de todas sus colas. | `src/sim/engine.ts:3242-3264`, `src/sim/behaviour.ts:466-469`, `src/sim/engine.ts:5687` | Sí. |
| Lógica atada al cuadro | El autoescalador decide en `onTick`, que corre una vez por `advance()`, y lee una utilización suavizada que se integra solo al final de cada `advance()`. Lo mismo pasa con el reporte de ocupación de 6 almacenes, las réplicas y los shards (9 tipos con `onTick` en total). | `src/sim/engine.ts:2273-2276`, `src/sim/engine.ts:5141-5185`, `src/sim/behaviour-control.ts:197-201`, `src/sim/behaviour-control.ts:268`, `src/sim/behaviour-store.ts:220`, `460`, `571`, `635`, `690`, `745`, `src/sim/behaviour-data.ts:237`, `554` | **No**, en la interfaz en vivo. Ver 4.3. |
| Tope de eventos | Si se agotan los 60 000 eventos de una llamada, `now` salta igual a `target`, aunque queden eventos pendientes con tiempo menor. En la llamada siguiente el reloj retrocede a esos eventos. | `src/sim/engine.ts:2265`, `2268`, `2273`, `2277-2282` | Determinista para una misma secuencia de pasos, pero depende del tamaño del paso. No encontré pruebas de ese caso. |
| Hashes dorados | SHA-256 de la secuencia de snapshots de 5 ejemplos, a 60 fps durante 10 s con semilla 7. Se re-graban cuando cambia la semántica del motor. | `src/sim/faults.test.ts:90-130` (comentario en `96-106`) | Solo en Node x86-64: la CI corre en `ubuntu-latest` y `windows-latest` y excluye macOS a propósito (`.github/workflows/ci.yml:121-132`). La regresión visual usa solo Chromium (`ci.yml:82`). |
| Invariancia al troceo | Dos ejemplos (`load-balanced`, `circuit-breaker`) dan snapshots idénticos con pasos de 16 ms, 50 ms, 100 ms o irregulares, **excluyendo** los campos muestreados por cuadro. | `src/sim/faults.test.ts:26-44`, `65-70`, `333-347` | Sí para lo que prueba. El ejemplo con autoescalador no está incluido. |

### 4.3 El problema del cuadro, en detalle

**Hecho.** El comentario del autoescalador dice que "`dtMs` no se usa a propósito: cada decisión compara marcas de tiempo simuladas absolutas, así que el controlador se comporta igual a cualquier tasa de cuadros" (`src/sim/behaviour-control.ts:197-200`). Pero `onTick` solo corre al final de cada `advance()`, así que:

1. la decisión de escalar y el momento en que entra la capacidad nueva (`ctx.setScale`) caen en el borde del cuadro, no en `warmupDueMs` (`src/sim/behaviour-control.ts:234-238`);
2. la señal que lee, `utilizationOf()`, es un promedio exponencial actualizado solo en los bordes de cuadro con la ocupación instantánea de ese momento (`src/sim/engine.ts:5155-5170`, `src/sim/engine.ts:4783-4786`).

Los autores lo reconocen en otros lugares: "el autoescalador y los ticks de los pools disparan en los bordes de `advance`" (`src/speed.ts:7-9`), y las pruebas excluyen "utilización, perInstance, shardUtilization e historia" de la comparación de troceo porque "dependen del tamaño del cuadro" (`src/sim/faults.test.ts:26-40`). Un comentario de `src/App.tsx:202-207` afirma lo contrario ("una semilla determinista se reproduce igual con cualquier dt que sume el mismo total"), y el comentario de `src/sim/engine.ts:5174-5178` dice que ningún tipo declara `onTick`, cuando nueve lo hacen. Son comentarios desactualizados.

**Inferencia.** Un link de replay de un diseño con autoescalador, abierto en una pantalla de 60 Hz y en otra de 120 Hz, o con la pestaña bajo carga, no produce la misma corrida. Las corridas sin interfaz (desafíos a 1000/60 ms, "break it" a 100 ms) sí son reproducibles entre sí, pero no son iguales a lo que se ve en vivo. Para Strukt, donde la puntuación oficial la calcula el servidor y el replay de M9 tiene que coincidir con ella, este diseño no sirve.

### 4.4 Versionado

**Hecho.**

- No hay constante de versión del motor (búsqueda de `ENGINE_VERSION`, `SIM_VERSION` y similares: sin resultados).
- Un replay es la topología más la semilla y la lista de fallas (`src/share/replayLink.ts:6-20`). No incluye versión del motor ni hash de la salida.
- El formato compacto de links (generación 3) congela sus tablas de tipos y campos ("solo agregar, nunca reordenar"), pero **solo envía los valores que difieren de `defaultConfig(kind)` y al decodificar rellena con los valores por defecto actuales** (`src/share/wire.ts:41-45`, `src/share/wire.ts:766-790`, `src/share/wire.ts:1101-1102`). No encontré ninguna prueba que fije esos valores por defecto. Inferencia: si cambia un valor por defecto, los links viejos se abren con otra configuración sin avisar.
- Los hashes dorados se re-graban cuando cambia la semántica (por ejemplo, cuando los servicios pasaron a retener el slot: `src/sim/faults.test.ts:96-106`). Para no romper links, los autores congelan listas enteras: los incidentes "no son presets a propósito: ninguna de las dos listas se mueve" (`src/sim/incidents.ts:14-18`). Es versionar por congelamiento, no por número de versión.
- Los desafíos sí tienen versión. La clave de un veredicto es `id@versión:hash(diseño)` (`src/sim/challenge.ts:24-31`, `src/sim/judge.ts:583-597`), pero tampoco incluye la versión del motor.

### 4.5 Pruebas cruzadas entre plataformas

**Hecho.** El PR #107 (2026-11-07) explica la motivación: V8 en Apple silicon fusiona multiplicaciones y sumas dentro de `Math.log`, `exp` y `cos`, y Safari usa la libm del sistema. "Algunos resultados difieren en el último bit [...] y una corrida se separa desde ahí." El port "coincide con V8 x86 en 4,6 millones de entradas", "los hashes dorados fijados en x86 ahora pasan en arm64 con Node y con JavaScriptCore" y cuesta "alrededor de 3 % en los ejemplos pesados". Son datos de los autores; no los reproduje. El encabezado de `src/sim/fdlibm.ts:4-10` da las tasas de discrepancia de `Math.log`: unos 2 de cada 100 sorteos en arm64 y 1 de cada 12 en Safari.

---

## 5. Formato de modelo y escenarios

**Hecho.**

- **Modelo.** Un `Topology` es un objeto TypeScript con `nodes` (id, tipo, etiqueta, posición, `config`), `edges` (id, origen, destino, peso, control, latencia, pérdida), `annotations` (solo documentación), `faults` y `seed` (`src/sim/types.ts:640-736`). Todos los campos nuevos son opcionales para que los diseños viejos sigan valiendo: así evoluciona el formato.
- **Archivo `.breakscale`.** JSON con `app: "breakscale"`, `version: 1`, `savedAt`, `name` y `topology` (`src/designFile.ts:29`, `40`, `54`, `59-66`, `88-99`). Un lector acepta su versión y las anteriores, y rechaza las futuras con un mensaje claro (`src/designFile.ts:176-184`). Todo lo que entra se valida campo por campo como hostil.
- **Links.** Formato binario propio de generación 3, más corto que JSON comprimido (unos 1450 caracteres para los ejemplos más grandes), con codificación determinista y pruebas de entradas hostiles (`src/share/wire.ts:19-66`, `src/share/wire.test.ts:550-660`). Cifrado de extremo a extremo cuando pasa por el almacén.
- **Escenarios.** Hay tres niveles. (1) El patrón de tráfico es un parámetro del cliente (`traffic`, `trafficPeriodS`, etc.). (2) Las fallas son una lista con hora simulada (`FaultEvent`). (3) Un desafío es un preset más una carga, metas medibles (errorRate, p95, p99, escrituras perdidas, trabajos perdidos, cobros duplicados, lecturas viejas), fallas propias, presupuesto de slots, campos bloqueados, pistas y lección (`src/sim/challenge.ts:23-120`). Se juzga con tres semillas fijas, 1, 2 y 3, a pasos de 1000/60 ms (`src/sim/judge.ts:41-44`). Los incidentes agregan historia, fuente, nota de simplificación y subtítulos con hora (`src/sim/incidents.ts:12-50`).
- **Limitación.** Un replay no graba los cambios de parámetros durante la corrida: "una perilla girada a mitad de la corrida se reproduce como si estuviera desde el principio" (`src/share/replayLink.ts:16-19`). No hay línea de tiempo de cambios de carga salvo los patrones predefinidos.
- **Documentación.** La documentación del formato está repartida en los comentarios de tipos, en la herramienta `read_me` del servidor MCP, que se genera desde el código (`mcp/scripts/readme.ts`, `mcp/src/readme.ts`), y en las guías del repositorio de documentación. No encontré un JSON Schema ni una especificación independiente del formato (inferencia por ausencia, tras buscar en el repositorio).

Lectura para Strukt (inferencia): la separación entre topología, fallas con hora y desafíos con versión es buena. Lo que falta para R-04 es el sobre del replay: versión del motor, versión del formato, valores por defecto congelados por versión, hash de la salida y una línea de tiempo de eventos de escenario (cambios de carga y de parámetros), no solo de fallas.

---

## 6. "Can you break it?", MCP y VS Code

### 6.1 El algoritmo de "Can you break it?"

**Hecho** (`src/sim/breakit.ts`, con la API sin interfaz en `src/sim/verify.ts`).

1. **Línea base.** Corre el diseño sin fallas en tres semillas (la del diseño, +1 y +2). Si alguna ya incumple la meta, responde `alreadyBroken` (`breakit.ts:420-423`, `breakit.ts:1186-1194`).
2. **Objetivos.** Deriva del cableado qué se puede atacar y con qué fallas. Detecta los puntos únicos de falla (componentes por los que pasa toda petición) y por defecto no los tumba, no los hace fallar ni los corta: los reporta como hallazgo, aunque sí los ralentiza y les quita instancias (`breakit.ts:46-50`, `breakit.ts:701-840`).
3. **Rupturas recordadas.** Prueba primero las últimas cinco rupturas encontradas, fuera del presupuesto (`breakit.ts:1244-1257`).
4. **Simples.** Cada objetivo con cada tipo de falla en su versión más dura, empezando por los nodos más ocupados, hasta el 40 % del presupuesto (`breakit.ts:1279-1297`). Guarda las 12 de mayor puntaje como reserva (`breakit.ts:1299-1303`).
5. **Pares.** Todos los pares de la reserva, con la segunda falla a la vez o 2 s después; luego pares aleatorios ponderados por puntaje, con momento y severidad variados (`breakit.ts:1305-1334`).
6. **Triples.** Combinaciones aleatorias de 1 a 3 fallas hasta agotar el presupuesto (500 por defecto, 1000 en modo difícil) (`breakit.ts:1336-1360`, `breakit.ts:96-97`).
7. **Criterio de ruptura.** Una prueba se corre en la semilla del diseño; si rompe ahí, se corre en las otras dos, y cuenta como ruptura si al menos una de ellas también rompe. "Romper" exige superar la meta **y** la misma semilla sin fallas por un margen del 10 % (`breakit.ts:1032-1052`, `breakit.ts:629-636`, `breakit.ts:89`).
8. **Reducción.** Quita fallas una por una, después baja cada una por su escalera de severidad (factores de lentitud 20, 10, 5, 3, 2; tasas de error; caída total a caída de una instancia) y luego por su escalera de duración (sin fin, 10 s, 5 s, 2 s, 1 s, 0,5 s). Hasta tres pasadas y 80 pruebas. Al final comprueba si algún vecino de un paso todavía rompe para declararla mínima (`breakit.ts:1398-1449`, `breakit.ts:1451-1503`).
9. **Determinismo.** El PRNG de la búsqueda se siembra con un hash del diseño, la meta y las opciones (`breakit.ts:1199`). Los presupuestos se cuentan en esquemas probados y segundos simulados, nunca en tiempo real (`breakit.ts:28-35`). Los resultados se guardan en caché por clave canónica del esquema (`breakit.ts:395-397`). Las fallas caen entre los 10 y los 15 s, y la ventana medida va de 5 a 35 s (`breakit.ts:54-60`).

Inferencia: es una búsqueda aleatoria guiada con reducción al estilo de QuickCheck o Hypothesis, o del delta debugging. "Mínima" quiere decir mínima localmente (ningún vecino de un paso rompe), no la mínima global. El margen y la confirmación en otra semilla existen porque, sin CRN, cualquier falla mueve los sorteos y una falla inofensiva puede "romper" un diseño que estaba cerca de su meta (`breakit.ts:42-45`). Con números aleatorios comunes esa comparación sería mucho más nítida y barata.

### 6.2 Servidor MCP

**Hecho.** Cinco herramientas (`mcp/src/server.ts:100-290`):

| Herramienta | Qué hace |
|---|---|
| `read_me` | Devuelve el formato de diseño: componentes, parámetros, valores por defecto, reglas de enrutamiento y cómo mapear código real a componentes. |
| `create_view` | Valida un diseño, lo simula y devuelve métricas en texto y un link a breakscale.tech. En clientes con MCP Apps abre un lienzo vivo cuyos cambios vuelven al modelo. |
| `export_design` | Devuelve el texto de un archivo `.breakscale`. |
| `break_it` | Ejecuta la búsqueda de la sección 6.1 con un tope de presupuesto y, si rompe, devuelve un link de replay y la historia de la primera petición que violó la regla. |
| `open_design` | Abre un link compartido. |

Funciona por HTTP (alojado) o por stdio con `npx -y breakscale-mcp --stdio` (`README.md`). Los errores de validación se devuelven todos juntos, nombrando el nodo o la arista, para que el modelo los corrija en una sola vuelta (`mcp/src/design.ts:12-25`). El servidor no lee repositorios: eso lo hace el asistente, que después envía el diseño.

Un detalle relevante para el determinismo: `runDesign` simula 30 s con semilla 1, pero corta por **tiempo real** a los 3 s (`mcp/src/run.ts:37`, `mcp/src/run.ts:73`). Inferencia: en un servidor lento o cargado, la misma consulta puede simular menos tiempo y devolver otros números (lo reporta en `simulatedMs`, pero el resultado cambia).

### 6.3 Extensión de VS Code

**Hecho.** Un solo comando, `breakscale.open`, que abre un panel webview con la misma aplicación compilada con `vite.webview.config.ts`. Los diseños se guardan en `globalState` de VS Code (`extension/package.json:39-52`, `extension/src/extension.ts:22`, `38`, `87`, `111-133`). Funciona sin conexión. No agrega integración con el código del editor: la lectura de código pasa por el MCP.

---

## 7. Validación y calidad

### 7.1 Qué se valida

**Hecho.**

- **Invariantes del motor** (`src/sim/engine.test.ts:38-200`): misma semilla, misma salida; semillas distintas divergen; cada petición se contabiliza una sola vez; el desglose de fallas suma el total; utilización entre 0 y 1; colas nunca negativas; ningún NaN ni infinito en el snapshot; goodput nunca mayor que lo ofrecido; meseta de goodput en la capacidad.
- **Determinismo:** hashes dorados, invariancia al troceo para dos ejemplos, replay exacto de una corrida rota a mano y luego exportada (`src/sim/faults.test.ts:90-130`, `333-347`, `374-411`), y las pruebas bit a bit de fdlibm.
- **Mediciones con la ley de Little** para comprobar la retención de slots (`src/sim/blocking.test.ts:95-120`) y comprobación de la distribución de Zipf de las claves (`src/sim/keySkew.test.ts:82-91`).
- **Ejemplos:** estables a su carga por defecto, sin solapamientos, umbrales de los incidentes fijados por prueba (`src/sim/presets.annotations.test.ts`, `src/sim/incidents.test.ts`).
- **Escala:** 201 archivos de prueba y unas 1 940 llamadas `it`/`test`. El PR #140 reporta 3 426 casos pasando, con las expansiones de `it.each`. Dato de los autores.

### 7.2 Qué no se valida

**Hecho.**

- Ninguna prueba compara contra teoría de colas: no hay M/M/1, M/M/c, Erlang ni Kingman. Busqué esos términos en todas las pruebas; la ley de Little aparece solo como herramienta de medición.
- Ninguna prueba ejerce `serviceTime`, `gamma` ni `exponential` directamente: no se comprueba que la media y el CV sorteados sean los configurados.
- Ninguna validación contra sistemas reales. Los ejemplos de empresas se presentan como "diagramas didácticos, no conocimiento interno" (`README.md`, sección "Examples"), y los valores derivados de proveedores se etiquetan como reglas empíricas (`src/content/vendors/derive.ts:1-20`).
- La CI no corre las pruebas de determinismo en arm64, Firefox ni WebKit (`.github/workflows/ci.yml:121-132`).
- No hay prueba del tope de eventos por `advance()`.

### 7.3 Calidad del código

**Hecho.**

- **Comentarios abundantes y útiles.** Casi cada decisión explica su porqué, a menudo con el bug que la motivó. Es lo que hizo posible esta auditoría sin ejecutar nada.
- **Tipado.** TypeScript con uniones discriminadas. En el motor fuera de pruebas hay 1 uso de `any` y 8 de `as unknown as` (búsqueda con `grep`). `AGENTS.md` dice que el proyecto usa modo estricto, pero `tsconfig.app.json` no declara `strict`. No verifiqué qué valor por defecto aplica TypeScript `~7.0`.
- **Archivos muy grandes.** `engine.ts` mezcla bucle de eventos, fallas, métricas, historia, enrutamiento y pool de peticiones en 5 699 líneas.
- **Comentarios desactualizados que contradicen el código:** `src/sim/engine.ts:5174-5178` frente a nueve componentes con `onTick`, y `src/App.tsx:202-207` frente a `src/speed.ts:7-9`.
- **Seguridad de la cadena de suministro:** acciones fijadas por hash, permisos mínimos en la CI y CodeQL (`.github/workflows/ci.yml`, `.github/workflows/codeql.yml`).

### 7.4 Actividad y bus factor

**Hecho** (`gh api`, 2026-12-01).

| Métrica | Valor |
|---|---|
| Creado | 2026-08-23 (antes `xevrion/breakscale`, hoy en la organización `workersio`) |
| Último push | 2026-11-30 |
| Estrellas / forks | 2 609 / 253 |
| Commits | 373 (agosto 160, septiembre 68, octubre 12, noviembre 133) |
| Colaboradores | 21, incluido dependabot |
| Autor principal | `xevrion`, 298 commits: 87 % de los 344 humanos. El siguiente tiene 8. |
| Issues y PRs | 44 issues y 93 PRs en total; abiertos: 3 issues, 2 PRs de funcionalidad y 4 de dependabot |
| Versiones | app 0.1.0, MCP 0.1.1, extensión 0.1.1 |

Inferencia: bus factor de 1. El repositorio trae `AGENTS.md` y `CLAUDE.md` con instrucciones para asistentes de código, y unas 120 000 líneas en tres meses con un solo autor principal sugieren un desarrollo muy asistido por IA. Eso explica la consistencia y el volumen de comentarios, y también que conviva con comentarios desactualizados. El ritmo es irregular (casi parado en octubre, intenso en noviembre).

---

## 8. Comparación con los requisitos de Strukt

| Requisito (fuente) | Breakscale | Evidencia |
|---|---|---|
| Motor en TS restringido a aritmética básica con funciones propias, o Rust/WASM con libm (R-04) | **Cumple** | Port de fdlibm (`src/sim/fdlibm.ts`) y prueba que prohíbe `Math.*` transcendentales (`src/sim/fdlibm.test.ts:215-233`). |
| Tiempo simulado entero en microsegundos (R-04) | **No cumple** | Milisegundos flotantes (`src/sim/engine.ts:1009`, `2250-2273`). |
| PRNG propio y sembrable (R-04) | **Cumple** | mulberry32 con semilla u32 (`src/sim/random.ts:15-29`, `src/sim/seed.ts`). Periodo de 2³². |
| Flujos separados por propósito: llegadas, servicio, fallas, cache (R-04) | **No cumple** | Un solo `Rng` (`src/sim/engine.ts:1006`, `1197`); el código lo admite (`src/sim/breakit.ts:42-45`). |
| Desempate determinista por tiempo, prioridad y secuencia (R-04) | **Parcial** | Tiempo y secuencia; sin prioridad (`src/sim/heap.ts:68-70`). |
| Un solo hilo en un Web Worker, sin memoria compartida (R-04) | **Parcial** | Un hilo y sin SAB, pero la simulación en vivo corre en el hilo principal (`src/App.tsx:1491`, `1622-1638`); solo "break it" usa un Worker (`src/useBreakSearch.ts:166`). |
| Avance independiente de la cadencia de dibujo (implícito en R-04) | **No cumple** en vivo | El autoescalador y la utilización dependen de los bordes de cuadro (`src/speed.ts:7-9`, `src/sim/faults.test.ts:26-40`, `src/App.tsx:4017-4021`). |
| Pruebas doradas en CI en Chromium, Firefox, WebKit y Node con hash de salida (R-04) | **Parcial** | Hashes dorados, pero solo en Node x86-64 (`src/sim/faults.test.ts:107-115`, `.github/workflows/ci.yml:121-132`). |
| Replay = versión del motor + modelo + escenario + semilla + hash de salida, con binarios anteriores conservados (R-04) | **No cumple** | Replay = topología + semilla + fallas (`src/share/replayLink.ts:6-20`); sin versión de motor; decodifica con los valores por defecto vigentes (`src/share/wire.ts:1101-1102`). |
| Servidor como autoridad de la puntuación oficial (R-04) | **No cumple** | El juez corre en el cliente (`src/useChallengeCheck.ts`); no hay puntuación en servidor. |
| Escala: peticiones representativas o modelo agregado (R-04) | **No cumple** | Una entidad = una petición; topes de 200 000 peticiones vivas y 60 000 eventos por llamada (`src/sim/engine.ts:127`, `69`). |
| Ninguna cifra absoluta sola; supuestos a un clic (R-01.1) | **Parcial** | Glosario con definiciones al pasar el cursor; valores derivados etiquetados (`derive.ts:1-20`); notas de simplificación en incidentes (`incidents.ts:14-22`). No hay panel de supuestos (distribución, semilla) junto a cada cifra. |
| A/B con la misma semilla y números aleatorios comunes (R-01.2) | **No cumple** | Hay una "corrida fijada" para comparar a ojo (`src/components/PinBar.tsx`), pero un solo flujo con sorteos condicionados (`src/sim/engine.ts:4100`, `3341`). |
| Sensibilidad en vez de veredicto binario (R-01.3) | **No cumple** | Desafíos aprobado/reprobado en 3 semillas fijas (`src/sim/judge.ts:41-42`); "break it" con 3 semillas y margen. Sin barridos de parámetros. |
| Fórmulas y reglas consultables (R-01.5) | **Parcial** | Código abierto y glosario de unos 100 términos (`TODO.md`). No verifiqué si hay una vista técnica de fórmulas dentro de la app. |
| Documentación pública del alcance (R-01.6) | **Parcial** | Cada ejemplo dice qué modela y qué deja fuera (`README.md`); no encontré un documento global de alcance como el de [B-tecnico §2.7](../research/B-tecnico.md#27-alcance-defendible). |
| Calibración publicada contra sistemas reales (R-03, referencia) | **No cumple** | Sin validación externa (sección 7.2). |
| Retry storm con "sin backoff" frente a "backoff con jitter y presupuesto" (experimento 3 de R-03) | **No cumple** | Backoff fijo no configurable; sin presupuesto de reintentos (`src/sim/engine.ts:125`, `4508-4520`). |
| Cache con tasa de acierto dinámica y calentamiento (B-tecnico §2.4) | **No cumple** (en curso) | Bernoulli fijo (`src/sim/behaviour.ts:416-438`); PR #140 abierto con LRU y TTL. |

---

## 9. Qué aprender y qué evitar

### 9.1 Ideas que vale la pena adoptar (crédito: Breakscale, `xevrion` y colaboradores, MIT)

1. **Funciones matemáticas propias con tres redes de seguridad.** Port de fdlibm, pruebas bit a bit contra una referencia compilada sin FMA, un barrido grande resumido en un SHA-256 y una prueba que escanea el código fuente prohibiendo `Math.*` y `**` (`src/sim/fdlibm.ts`, `src/sim/fdlibm.test.ts:47-120`, `215-233`). Strukt debería tener las tres, más una regla de lint. Recomendación: portar desde la fuente original (fdlibm de netlib, msun de FreeBSD o `ieee754.cc` de V8) y no desde Breakscale, para que la cadena de licencias quede limpia (sección 9.3).
2. **Hashes dorados de la secuencia de salida por ejemplo** y **prueba de invariancia al troceo** (`src/sim/faults.test.ts:90-130`, `333-347`). Strukt debería extender ambas a todos los escenarios, a los cuatro motores de JS y sin excluir campos.
3. **Fallas como agenda en tiempo simulado, aplicadas dentro del bucle de eventos**, en lote por milisegundo y después de los eventos de ese milisegundo. Las fallas que provoca el usuario se graban con la hora simulada (`src/sim/engine.ts:2255-2258`, `2290-2312`, `1773`). Es la base correcta para el replay de M9.
4. **Disciplina de sorteos.** "No se sortea nada si el parámetro no está activo" y "un sorteo incondicional para que el replay no dependa del valor del control" (`src/sim/engine.ts:3336-3340`, `src/sim/behaviour-store.ts:395-397`). En Strukt esto se vuelve una regla del motor: cada propósito y cada entidad con su propio subflujo, y número fijo de sorteos por evento.
5. **Transiciones perezosas por marca de tiempo** en vez de ticks (breaker en `src/sim/behaviour-edge.ts:364-366`; buckets que se ponen al día con el tiempo simulado). Elimina la dependencia del cuadro.
6. **Detalles de modelado que enseñan:** slot retenido mientras se espera a las dependencias (`blocksOnDownstream`); trabajo abandonado que sigue consumiendo capacidad; timeout por intento; cola que confirma al encolar; taxonomía de motivos de falla atribuidos al nodo que se rindió (`src/sim/types.ts:1438-1480`, `src/sim/engine.ts:4251-4265`); goodput frente a throughput.
7. **Registro de comportamientos con un contexto estrecho** (`src/sim/behaviour.ts:1-18`) y la regla de que un componente nuevo debe demostrar con una prueba que se comporta distinto de todos los existentes (`AGENTS.md:90-92`). Sirve para mantener el catálogo de M3 honesto.
8. **"Can you break it?"**: búsqueda por fases con reducción, detección de puntos únicos de falla desde el cableado, rupturas recordadas, presupuesto en esquemas y segundos simulados, y PRNG sembrado por la consulta (sección 6.1). En Strukt, con CRN, la comparación contra la línea base sin fallas sería exacta por semilla y necesitaría menos repeticiones. Encaja con R-02 (capas encima del motor) y con P3.
9. **Verificadores de corrección operacional** (cobros duplicados, escrituras confirmadas y perdidas, leer lo propio) sobre un registro de operaciones que no altera la corrida (`src/sim/oplog.ts:1-47`). B-tecnico dejó la consistencia fuera del alcance; estos tres casos son operacionales y muy didácticos, así que son candidatos para una versión posterior.
10. **Honestidad en los números:** valores derivados etiquetados como tales (`derive.ts:1-20`), nota de simplificación en cada incidente (`incidents.ts:14-22`) y la regla de no mostrar una cifra plausible donde no hay medición (`AGENTS.md`, sección "Correctness"). Coincide con R-01 y con la insignia "calibrado en Strukt Lab" de R-03.
11. **Formato de intercambio:** tablas congeladas de solo agregar, codificación determinista, pruebas de bytes hostiles y links cifrados con la clave en el fragmento (`src/share/wire.ts:19-66`, `worker/src/index.ts:1-20`). Útil para M9 y para el embed.
12. **Versión por desafío** en la clave del veredicto (`src/sim/judge.ts:583-597`). Strukt debería agregar la versión del motor.
13. **MCP pensado para modelos:** una herramienta que devuelve el formato, errores todos juntos y con nombre, y un lienzo vivo cuyas ediciones vuelven al modelo (`mcp/src/server.ts`, `mcp/src/design.ts:12-25`). Encaja con R-10 (la IA como complemento y Strukt como verificador).

### 9.2 Qué evitar

1. **Avanzar el motor con el reloj de la pantalla y ejecutar lógica en los bordes de cuadro.** En Strukt, toda decisión de control (autoescalador, evaluaciones periódicas) debe ser un evento programado en tiempo simulado, y las métricas deben salir de eventos de muestreo, no del final de cada cuadro. El motor corre en un Worker con pasos fijos y la animación interpola sobre lo que el motor ya calculó.
2. **Un solo flujo aleatorio con sorteos condicionados.** Necesitamos subflujos por propósito y por entidad (por ejemplo, un generador basado en contador o subflujos derivados de forma determinista de la semilla y del id del nodo), para tener CRN real en A/B y en sensibilidad.
3. **Tiempo flotante.** Microsegundos enteros, como dice R-04.
4. **Replays sin versión del motor y links que dependen de los valores por defecto actuales.** El sobre del replay debe llevar versión del motor y del formato, valores por defecto congelados por versión y hash de la salida, y hay que conservar los binarios anteriores.
5. **Tope de eventos que adelanta el reloj y después lo hace retroceder** (`src/sim/engine.ts:2265-2273`). Si hay tope, el reloj se detiene en el último evento procesado.
6. **Percentiles solo de éxitos y submuestreados sin decirlo.** Strukt debe declarar la ventana y el método, y mostrar los percentiles con las fallas contabilizadas (o los dos), con la advertencia "p99 bajo los supuestos de distribución X" de B-tecnico.
7. **Constantes de comportamiento ocultas.** El backoff de 25 ms no se puede configurar y no hay presupuesto de reintentos. El experimento 3 de Strukt Lab necesita justo esas perillas.
8. **Cache como Bernoulli independiente** (issue #31). Usar claves y una tasa de acierto dinámica desde el principio.
9. **Archivos gigantes y comentarios que contradicen el código.** Mantener el núcleo en módulos chicos y probar las afirmaciones de los comentarios (por ejemplo, que el autoescalador es invariante al cuadro).
10. **Cortar por tiempo real en el servidor** (`mcp/src/run.ts:73`). Los presupuestos se cuentan en eventos o en tiempo simulado, como ya hace "break it".
11. **CI de determinismo en una sola plataforma.** Las pruebas doradas de R-04 deben correr en Chromium, Firefox, WebKit y Node, en x86-64 y arm64.
12. **Solo llamadas en paralelo.** Inferencia: conviene que Strukt distinga llamadas secuenciales de paralelas, porque cambian la latencia y la retención de recursos.

### 9.3 Licencia

**Hecho.** MIT, "Copyright (c) 2026 Breakscale contributors", idéntica en la raíz, en `mcp/` y en `extension/` (`LICENSE`, `mcp/LICENSE`, `extension/LICENSE`). Avisos de terceros:

- La fuente Caveat (`public/fonts/Caveat/`) está bajo SIL OFL 1.1, no MIT (`README.md`, sección "License"; `public/fonts/Caveat/OFL.txt`).
- `src/sim/fdlibm.ts:17-26` es un trabajo derivado de fdlibm (Sun Microsystems, 1993, permiso de copiar conservando el aviso) "modificado por el proyecto V8", bajo una licencia tipo BSD. El texto de la licencia BSD de V8 no está en el repositorio, solo la referencia.

Inferencia: para **tomar ideas** no hay ninguna restricción; las ideas no tienen copyright, y aun copiar código MIT solo exige conservar el aviso. Si Strukt copiara `fdlibm.ts`, tendría que conservar el aviso de Sun, el de Breakscale (MIT) y el de V8 (BSD). Por eso conviene portar directamente desde la fuente original. Nada en el repositorio impide inspirarse en la arquitectura, en el algoritmo de "break it" ni en el formato.

---

## 10. Implicaciones para la decisión DF-4 (motor propio)

**Respuesta corta: la recomendación (a), motor propio, se mantiene. Un argumento se debilita y otro se refuerza.**

**Lo que se debilita.** R-02 justificaba el motor propio diciendo que ningún motor existente garantiza en conjunto los requisitos de Strukt, y B-tecnico decía que Breakscale no documentaba cómo maneja las funciones transcendentes. Eso ya no es del todo así: desde noviembre, Breakscale resuelve la portabilidad numérica entre Chrome, Safari y Node con una solución probada, de unas 840 líneas y un costo declarado del 3 %. Además, su catálogo (33 componentes), "break it", los desafíos con versión, los incidentes y el MCP están más avanzados que el MVP que Strukt planea. Un fork daría, sin duda, unos tres meses de ventaja en amplitud.

**Por qué (a) sigue en pie.** Lo que falta no son funciones sueltas, sino decisiones de base que atraviesan todo el motor:

- el tiempo flotante está en cada `push` y en cada comparación de `engine.ts`;
- el flujo único se consume en una docena de lugares de `engine.ts` y en varios comportamientos a través de `ctx.roll()`; pasar a subflujos cambia todos los sorteos y rompe todos los hashes dorados;
- la lógica atada al cuadro está en nueve comportamientos y en la integración de la utilización;
- el versionado obliga a rediseñar el formato de links y de archivos.

Inferencia: adaptar Breakscale a R-04 equivale a reescribir el núcleo conservando su forma, sumando la deuda de un archivo de 5 700 líneas, un bus factor de 1 y un diseño pensado para animar en el navegador, no para puntuar en un servidor. Y como la licencia MIT permite tomar todas las ideas de la sección 9.1 sin heredar las decisiones de la 9.2, la opción (a) se queda con lo bueno del fork sin su costo.

**Lo que se refuerza.** D-21 ("el motor no es foso") queda todavía más confirmada: un proyecto de tres meses ya tiene un motor así. La diferenciación de Strukt tiene que estar donde Breakscale objetivamente no llega: comparaciones con CRN, sensibilidad, replays versionados con autoridad del servidor, escala con modelo agregado y calibración publicada (Strukt Lab).

**Cambios concretos que propongo** (inferencia; el fundador decide):

1. **E-4 cambia de foco.** La pregunta "¿puede TypeScript ser determinista entre navegadores?" ya tiene una prueba de existencia. Eso inclina la balanza hacia TypeScript con funciones propias frente a Rust/WASM, salvo que el rendimiento diga otra cosa. E-4 debería medir sobre todo tiempo entero, costo de los subflujos aleatorios, eventos por segundo, el modelo agregado y las pruebas doradas en los cuatro motores, incluido Firefox, que nadie verificó.
2. **R-02 debería contrastar cada capa con Breakscale.** "Break it" y los desafíos ya existen allí; la capa de Strukt tiene que ser cualitativamente distinta (CRN, sensibilidad, calibración) y no una copia.
3. **Corregir B-tecnico §3:** el repositorio está en `workersio/breakscale`, el determinismo transcendente está resuelto (PR #107, 2026-11-07) y la documentación vive en `xevrion/breakscale-docs`.
4. **E-1 puede aprovechar esta auditoría.** Al hablar con el autor, preguntar por qué eligió el avance por cuadros y el flujo único, si piensa versionar el motor y qué parte del uso viene del MCP.
