# E-4 · Prototipos de motor: resultados

> Fecha: 2026-12-02. Código desechable en [experiments/e4-engine/](../../experiments/e4-engine/). Datos crudos en `study.json` y `results/` de esa carpeta.
> Pregunta: ¿eventos discretos o pasos de tiempo? ¿TypeScript puede ser determinista entre navegadores y arquitecturas? ¿Cuánto tráfico aguanta el navegador?
> Decide: ADR-002 (motor en TypeScript), ADR-003 (tiempo entero), ADR-004 (aleatorios por contador), ADR-005 (eventos discretos y escala), ADR-009 (worker) y ADR-010 (pruebas doradas).

---

## 1. Resumen

1. **TypeScript es determinista si se hace con disciplina.** El mismo código dio la misma huella en 12 combinaciones: Node, Chromium, Firefox y WebKit, en macOS arm64, Linux x86-64 y Linux arm64. **ADR-002 queda confirmado.**
2. **Las funciones nativas no sirven para esto, y ahora hay cifras.** Sobre 300.000 entradas, `Math.exp` del navegador difiere de nuestra versión en 0 casos (Firefox), 123 (Node en arm64) o unos 27.700 (Chromium y WebKit). Con las funciones nativas, un replay hecho en Firefox no se reproduciría igual en Chrome.
3. **El motor de eventos discretos coincide con la teoría.** La espera media queda entre 1 % y 4 % de la fórmula de Erlang C, con ocupaciones de 50 % a 98 %.
4. **El rendimiento sobra para el MVP.** Entre 2,3 y 4,6 millones de eventos por segundo según el navegador. Un escenario de 90 segundos con 14.000 solicitudes por segundo de base (10 veces el del prototipo) corre en menos de 6 segundos.
5. **Las "peticiones representativas" no funcionan como estaban planteadas.** Simular una de cada k solicitudes y dividir los servidores entre k distorsiona la latencia: el p99 sube 16 % con k = 2 y casi 400 % con k = 10. **ADR-005 se corrige:** se quita esa idea.
6. **El modelo de pasos de tiempo (fluido) acierta el orden y el colapso, pero no la latencia.** Reproduce qué políticas se recuperan y cuáles no, casi sin costo. No ve la espera por debajo de la saturación ni da percentiles. Sirve como modo de escala para respuestas gruesas, no como motor principal.
7. **Hallazgo de producto:** en el escenario de tormenta de reintentos, el backoff con jitter no evita el colapso; el presupuesto de reintentos sí. Es una lección concreta y poco intuitiva, buena para un nivel de Academy.

---

## 2. Qué se construyó

| Pieza | Archivo | Qué es |
|---|---|---|
| Matemáticas deterministas | `src/detmath.ts` | `exp` y `log` portados de fdlibm (netlib, aviso de Sun conservado) y una inversa de la normal. Solo suma, resta, multiplicación, división, `Math.sqrt` y operaciones de bits. |
| Aleatorios por contador | `src/rng.ts` | Cada sorteo es función pura de (semilla, propósito, entidad, contador). No hay estado secuencial compartido. |
| Prototipo A | `src/des.ts` | Eventos discretos, una entidad por solicitud, reloj en microsegundos enteros, desempate por (tiempo, secuencia). Colas, servidores, timeouts, trabajo huérfano, reintentos con backoff, jitter y presupuesto. |
| Prototipo B | `src/fluid.ts` | Pasos de 10 ms con flujo agregado. Solo valores medios. |
| Escenarios | `src/scenarios.ts` | Saturación (M/M/c), cadena de tres saltos y tormenta de reintentos con cuatro políticas. |
| Suite de determinismo | `src/suite.ts`, `browsers.mjs` | Corre lo mismo en Node y, dentro de un Web Worker, en tres navegadores. Compara huellas contra `golden.json`. |
| CI | `.github/workflows/e4-determinism.yml` | Repite la suite en Linux x86-64 y Linux arm64. |

---

## 3. Determinismo

Huella combinada esperada: `c025c2a4fba581f9`. Incluye 300.000 evaluaciones de `exp`, `log` e inversa normal, siete corridas del motor de eventos (hasta 5,7 millones de eventos) y dos del modelo fluido.

| Motor | macOS arm64 | Linux x86-64 | Linux arm64 |
|---|---|---|---|
| Node 24 | igual | igual | igual |
| Chromium 159 | igual | igual | igual |
| Firefox 159 | igual | igual | igual |
| WebKit 27.2 | igual | igual | igual |

**Diferencias de las funciones nativas frente a las nuestras** (casos sobre 300.000):

| Motor y plataforma | `Math.exp` | `Math.log` |
|---|---|---|
| Firefox (las tres plataformas) | 0 | 0 |
| Node, Linux x86-64 | 0 | 0 |
| Node, Linux arm64 | 123 | 0 |
| Node, macOS arm64 | 123 | 19 |
| Chromium (las tres plataformas) | 27.705 | 327 |
| WebKit, macOS | 27.709 | 324 |
| WebKit, Linux | 27.684 | 330 |

Lectura: las funciones nativas cambian entre motores, entre arquitecturas y hasta entre versiones del mismo motor (Node y Chromium usan V8 y no coinciden). Nuestra versión coincide en todas.

**Otros puntos verificados:**
- El motor corrió dentro de un Web Worker de un hilo, en páginas sin aislamiento entre orígenes (`crossOriginIsolated` en falso) y sin memoria compartida. ADR-009 es viable.
- El muestreo para las vistas no altera la corrida: la huella es la misma con o sin muestreo.
- Cambiar los servidores de la base de datos no cambia las llegadas (prueba automática). Es la base de los números aleatorios comunes.

**Límite de esta prueba:** no se probó en Windows ni en dispositivos móviles reales. El bundle del motor prototipo pesa 24 KB sin comprimir.

---

## 4. Fidelidad frente a la teoría

Un servicio con 10 servidores y 10 ms de servicio exponencial (M/M/c), 600 segundos simulados, promedio de 8 semillas. Espera media en cola:

| Ocupación | Erlang C | Eventos discretos | Error | Con k = 5 | Error con k = 5 | Fluido |
|---|---|---|---|---|---|---|
| 50 % | 0,1 ms | 0,1 ms | +2,1 % | 3,4 ms | +4.547 % | 0 ms |
| 70 % | 0,7 ms | 0,7 ms | +1,2 % | 9,6 ms | +1.203 % | 0 ms |
| 80 % | 2,0 ms | 2,1 ms | +1,1 % | 17,7 ms | +764 % | 0 ms |
| 90 % | 6,7 ms | 6,8 ms | +1,3 % | 41,6 ms | +523 % | 0 ms |
| 95 % | 16,5 ms | 16,7 ms | +1,4 % | 87,4 ms | +429 % | 0 ms |
| 98 % | 46,4 ms | 48,3 ms | +4,0 % | 226 ms | +387 % | 0 ms |

- El motor de eventos queda dentro del 4 % de la teoría.
- Con k = 5, dos servidores reemplazan a diez. La ocupación es la misma, pero la espera no: con menos servidores hay menos "economía de escala" en la cola. El error no es ruido, es estructural.
- El modelo fluido no ve espera mientras la capacidad media alcance. La espera por variabilidad, que es lo que domina por debajo de la saturación, no existe en un modelo de medias.

Cadena de tres saltos al 80 % de carga, latencia de extremo a extremo:

| k | p50 | p99 | Error en p50 | Error en p99 | Eventos |
|---|---|---|---|---|---|
| 1 | 15,1 ms | 58,8 ms | — | — | 333.206 |
| 2 | 17,7 ms | 68,4 ms | +17 % | +16 % | 166.196 |
| 5 | 24,5 ms | 116,4 ms | +62 % | +98 % | 67.456 |
| 10 | 38,3 ms | 293,1 ms | +153 % | +399 % | 33.317 |

---

## 5. Orden de alternativas: tormenta de reintentos

Cliente → API → base de datos (capacidad de 2.000 solicitudes por segundo). Carga al 70 %, pico al 150 % durante 10 segundos y vuelta al 70 %. Se mide la proporción de solicitudes exitosas en los últimos 30 segundos y cuánto tarda en recuperarse. Cinco semillas.

| Política | Eventos discretos: éxito final | Recuperación | Con k = 10 | Fluido: éxito final | Fluido: recuperación |
|---|---|---|---|---|---|
| Sin reintentos | 100 % | 2 s | 100 %, 1-2 s | 100 % | 1 s |
| 3 reintentos inmediatos | **0 %** | no se recupera | 0 %, no | 0 % | no |
| Backoff con jitter | **0 %** | no se recupera | 0 %, no | 0 % | no |
| Backoff + presupuesto del 10 % | 100 % | 2 s | 100 %, 2-3 s | 100 % | 2 s |

- Los tres modelos dan el mismo orden y el mismo veredicto de recuperación, en las cinco semillas.
- El colapso es metaestable: la carga vuelve al 70 % y el sistema sigue en cero, porque el trabajo huérfano y los reintentos mantienen saturada la base de datos.
- **El backoff con jitter no basta.** Retrasa los reintentos, pero no reduce su volumen. El presupuesto sí lo reduce. Esto coincide con la literatura sobre fallas metaestables citada en la Fase B.
- La comparación contra un sistema real con estos mismos parámetros está en [E-9](E-9-resultados.md).

---

## 6. Números aleatorios comunes

Comparación A/B: base de datos con 10 servidores frente a 11, cadena de tres saltos al 85 %, diferencia de p99, 30 pares de corridas.

| | Misma semilla | Semillas independientes |
|---|---|---|
| Desviación estándar de la diferencia | 1,0 ms | 1,5 ms |
| Veces que gana B | 30 de 30 | 30 de 30 |

La varianza de la diferencia baja 2,1 veces con la misma semilla. Es una mejora real pero modesta en este caso, porque las corridas son largas y la diferencia es grande (4,1 ms). El beneficio será mayor en corridas cortas y en diferencias pequeñas; hay que medirlo en el motor definitivo antes de prometer una cifra.

---

## 7. Rendimiento

Prototipo sin optimizar (eventos como objetos, montículo binario simple).

| Motor (macOS arm64) | Eventos por segundo |
|---|---|
| WebKit 27.2 | 4,6 millones |
| Chromium 159 | 3,9 millones |
| Node 24 | 3,8 millones |
| Firefox 159 | 2,3 millones |

| Escenario | Eventos | Tiempo (Node) | Segundos simulados por segundo real |
|---|---|---|---|
| Tormenta de reintentos (1.400 rps base, 90 s) | 1,4 millones | 0,3 s | 296 |
| La misma con 10 veces el tráfico (14.000 rps base) | 14,2 millones | 5,7 s | 16 |
| Fluido, 10 veces el tráfico | 18.000 pasos | 1 ms | 72.000 |

Lectura: para escenarios educativos (cientos o miles de solicitudes por segundo, uno o dos minutos) el motor de eventos responde en menos de un segundo. A 14.000 rps todavía corre 16 veces más rápido que el tiempo real. No se midió en móviles ni en laptops de gama baja.

---

## 8. Decisiones

| ADR | Resultado | Cambio |
|---|---|---|
| ADR-002 Motor en TypeScript | **Confirmado** | Ninguno. Rust/WASM deja de ser necesario como plan B por determinismo; solo volvería por rendimiento, y el rendimiento sobra. |
| ADR-003 Tiempo entero | **Confirmado** | Ninguno. |
| ADR-004 Aleatorios por contador | **Confirmado** | Medir la ganancia de los números aleatorios comunes en el motor definitivo. |
| ADR-005 Eventos discretos y escala | **Corregido** | Eventos discretos con una entidad por solicitud, sin factor k. El modo agregado queda como modo de escala para preguntas de orden y recuperación, con la advertencia de que no da latencias. |
| ADR-009 Worker sin memoria compartida | **Confirmado** | Ninguno. |
| ADR-010 Pruebas doradas | **Confirmado** | El flujo de CI del prototipo sirve de plantilla. Falta agregar Windows. |

---

## 9. Qué queda abierto

1. Rendimiento en móviles y laptops de gama baja, y en Windows.
2. Escenarios de Enterprise (cientos de nodos, decenas de miles de solicitudes por segundo durante horas): harán falta el modo agregado o el servidor. No es problema del MVP.
3. Un modo híbrido (eventos discretos en los nodos saturados y flujo agregado en el resto) podría dar latencias correctas a gran escala. Queda como idea para después del MVP.
4. El modelo fluido es burdo en los timeouts (todo o nada). Si se usa como modo de escala, hay que mejorarlo con distribuciones.
