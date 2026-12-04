# ADR-005 · Eventos discretos, una entidad por solicitud; modo agregado para escala

- **Estado:** Aceptado (2026-12-02); corregido por [E-4](../experiments/E-4-resultados.md)
- **Fecha:** 2026-12-02
- **Relacionado:** R-04, D-14, E-4

## Contexto
Simular cada petición da percentiles exactos y modela bien timeouts y reintentos, pero el costo crece con el tráfico: 10 minutos a 50.000 peticiones por segundo con 6 saltos son unos 180 millones de eventos. Los escenarios educativos son chicos; los de Enterprise, grandes.

## Decisión
- Motor de eventos discretos con cola de prioridad y desempate determinista (tiempo, prioridad, número de secuencia).
- **Una entidad simulada por solicitud.** No se usan "peticiones representativas".
- Se reserva en la interfaz del motor un modo agregado (flujo por pasos de tiempo) para escenarios muy grandes. Responde preguntas de orden y de recuperación, no de latencia, y la interfaz debe decirlo.

## Corrección tras E-4
La versión original proponía que cada entidad representara k solicitudes, dividiendo tráfico y servidores entre k. E-4 mostró que eso distorsiona la latencia de forma estructural: el p99 sube 16 % con k = 2 y casi 400 % con k = 10, y la espera media se aleja de Erlang C entre 387 % y 4.547 %. El orden de las alternativas y la recuperación sí se conservan.

También mostró que no hace falta: el prototipo procesa entre 2,3 y 4,6 millones de eventos por segundo en el navegador, y un escenario con 14.000 solicitudes por segundo durante 90 segundos corre en menos de 6 segundos.

El modelo agregado acertó el orden y el colapso metaestable de las cuatro políticas de reintento casi sin costo, pero no ve la espera por debajo de la saturación.

## Alternativas consideradas
- **Solo pasos de tiempo con flujo agregado:** costo constante, pero pierde percentiles exactos y complica los timeouts por petición.
- **Peticiones representativas (factor k):** descartadas por E-4; distorsionan la latencia.
- **Híbrido** (eventos en los nodos saturados y flujo agregado en el resto): idea para después del MVP.

## Consecuencias
- Percentiles fieles en todos los escenarios del MVP.
- Los escenarios de Enterprise necesitarán el modo agregado o correr en el servidor, sin cambiar los formatos.

## Cómo se verifica
Prueba automática contra Erlang C (error menor al 10 %) y medición de eventos por segundo en cada versión del motor.

## Enmiendas
- **2026-12-04 (registrada al documentar, [ADR-020](ADR-020-documentation-in-the-repository.md)):** el desempate de la cola de eventos es (tiempo, número de secuencia), sin prioridad (`packages/engine/src/heap.ts`). Sigue siendo determinista: la secuencia es el orden en que se programaron los eventos.
