# ADR-008 · Sobre de replay, versionado del motor y servidor como autoridad

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-04, D-13, M9, P3, L4

## Contexto
Cualquier cambio del motor altera los resultados. Si un replay no guarda la versión con la que se hizo, deja de reproducirse; si la puntuación se calcula en el navegador, se puede manipular.

## Decisión
- Sobre de replay: versión del formato, versión del motor, modelo, escenario (con su versión), semilla y hash de la salida.
- Cada versión publicada del motor queda disponible para cargarse por número de versión, en el navegador y en el servidor.
- La puntuación oficial (Academy, Edu y cualquier evaluación futura) la calcula el servidor con la versión del motor del replay.
- Si un navegador produce un hash distinto al guardado, se muestra la salida registrada y se reporta el caso.

## Alternativas consideradas
- **Replay = topología + semilla:** es lo que hace Breakscale; se rompe al actualizar el motor.
- **Guardar el video de la corrida:** pesado e inútil para recalcular o comparar.

## Consecuencias
- Los links compartidos funcionan para siempre.
- Hay que mantener un registro de versiones del motor y su política de recalibración de escenarios.

## Cómo se verifica
Prueba: un replay grabado con la versión N se reproduce idéntico cuando la versión actual es N+1.
