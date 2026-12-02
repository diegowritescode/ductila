# ADR-003 · Tiempo simulado en microsegundos enteros

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-04, E-11

## Contexto
Sumar tiempos en punto flotante acumula error y hace que dos eventos cambien de orden según cómo se acumularon. Breakscale usa milisegundos flotantes y la auditoría E-11 lo señala como una de sus fallas estructurales.

## Decisión
El reloj del motor y todas las marcas de tiempo son enteros en microsegundos. Las duraciones muestreadas de distribuciones continuas se redondean a microsegundos con una regla fija al crear el evento.

## Alternativas consideradas
- **Milisegundos flotantes:** descartado por acumulación de error.
- **Nanosegundos enteros:** más precisión de la necesaria; acerca los valores al límite de enteros seguros de JavaScript en escenarios largos.

## Consecuencias
- El orden de eventos es exacto y reproducible.
- Un escenario de horas simuladas cabe holgado en enteros seguros (2^53 microsegundos son unos 285 años).

## Cómo se verifica
Prueba de propiedades: ningún evento tiene tiempo no entero; pruebas doradas del ADR-010.
