# ADR-004 · Generador aleatorio por contador con subflujos

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-01, R-04, F-07, E-11

## Contexto
La promesa central es comparar alternativas (A frente a B) y mostrar sensibilidad. Para que la diferencia entre A y B refleje el diseño y no la suerte, ambas corridas deben recibir los mismos números aleatorios para el mismo propósito (números aleatorios comunes). Con un solo flujo, cambiar un parámetro desplaza todos los sorteos posteriores; la auditoría E-11 lo encontró en Breakscale.

## Decisión
- Generador basado en contador (familia Philox, Threefry o un hash entero equivalente), implementado solo con operaciones enteras.
- Cada sorteo se identifica por (semilla, propósito, entidad, número de sorteo). Propósitos: llegadas, tiempos de servicio, fallas, cache, ruteo y otros que se agreguen.
- Cada evento consume un número fijo de sorteos, aunque un parámetro esté desactivado.

## Alternativas consideradas
- **Un solo generador secuencial (mulberry32, xoshiro):** simple, pero imposibilita las comparaciones nítidas.
- **Generadores secuenciales separados por propósito:** mejor, pero el orden de consumo entre entidades sigue acoplando resultados.

## Consecuencias
- Comparaciones A/B y barridos de sensibilidad con varianza baja.
- Agregar un componente nuevo no altera los sorteos de los existentes.

## Cómo se verifica
Prueba: cambiar un parámetro de un nodo no cambia los sorteos de llegada ni los de otros nodos.
