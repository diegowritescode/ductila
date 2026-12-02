# ADR-010 · Pruebas doradas en cuatro motores y dos arquitecturas

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-04, D-12, E-11

## Contexto
El determinismo no se puede afirmar; hay que probarlo. Breakscale solo lo prueba en Node sobre x86-64 y nadie verificó Firefox.

## Decisión
En CI, desde el primer commit del motor:
- cada escenario corre en Chromium, Firefox y WebKit (vía Playwright) y en Node;
- en x86-64 y en arm64;
- y se compara un hash de la secuencia completa de salida contra el valor dorado guardado.

Un cambio que altera un hash exige subir la versión del motor (ADR-008).

## Alternativas consideradas
- **Probar solo en Node:** barato, pero deja sin detectar justo los casos que rompen replays.

## Consecuencias
- CI más lento; se compensa corriendo el set completo en ramas principales y un subconjunto en cada cambio.

## Cómo se verifica
El propio CI: cero diferencias de hash entre motores y arquitecturas.
