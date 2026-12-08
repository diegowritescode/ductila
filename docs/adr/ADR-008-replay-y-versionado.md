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

## Enmiendas
- **2026-12-04 (registrada al documentar, [ADR-020](ADR-020-documentation-in-the-repository.md)):** el sobre no guarda la semilla. Guarda el escenario y su versión, que fijan el tráfico y la semilla, además de la versión del formato, la versión del motor, el modelo, la huella y si cumplió el objetivo (`packages/replay/src/envelope.ts`). Las fallas inyectadas viajan en el sobre solo en el sandbox. El resto de la decisión sigue igual.
- **2026-12-04 (registrada al documentar, [ADR-020](ADR-020-documentation-in-the-repository.md)):** cuando la huella no coincide, la página lo muestra con una insignia de estado, pero el caso no se reporta a ningún lado todavía. Los formatos tienen JSON Schema generado desde Zod (`packages/model/src/index.ts`), sin publicar aún.
- **2026-12-07, motor 0.9.2:** cuenta, por cola, los mensajes que bota sin guardar (`lost`) y, en cada muestra, los que vuelve a entregar (`redelivered`). No sortea ni agenda nada distinto: las huellas de los casos fijados no cambian. Se congeló como la duodécima versión. Una corrida de un motor anterior no tiene esos conteos, y el objetivo y el diagnóstico la leen como cero.
