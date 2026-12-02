# ADR-009 · Motor en un Web Worker de un hilo, sin memoria compartida

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-04, D-15, L5

## Contexto
`SharedArrayBuffer` y WASM con hilos exigen las cabeceras COOP y COEP del sitio anfitrión, lo que rompe el embed en blogs, Notion, README y plataformas de terceros. Además, correr el motor en el hilo de la interfaz ata los resultados a la cadencia de dibujo, error que E-11 encontró en Breakscale.

## Decisión
- El motor corre en un Web Worker de un solo hilo, se comunica con `postMessage` y buffers transferibles, y avanza en pasos de tiempo simulado independientes del reloj de la pantalla.
- Toda lógica de control (autoescalado, evaluaciones periódicas, muestreo de métricas) es un evento programado en tiempo simulado.

## Alternativas consideradas
- **Hilos con memoria compartida:** más rendimiento, pero sin embed universal.
- **Motor en el hilo principal:** más simple, pero ata los resultados al dibujo.

## Consecuencias
- El reproductor se puede embeber en cualquier sitio.
- La animación siempre interpola sobre resultados ya calculados.

## Cómo se verifica
Prueba de invariancia: la misma corrida troceada en pasos distintos produce el mismo hash.
