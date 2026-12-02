# ADR-002 · Motor en TypeScript puro y determinista

- **Estado:** Aceptado (2026-12-02); confirmado por [E-4](../experiments/E-4-resultados.md)
- **Fecha:** 2026-12-02
- **Relacionado:** R-04, D-12, E-4, E-11

## Contexto
Los replays (M9), las puntuaciones oficiales y las licencias exigen que el mismo modelo, escenario y semilla den el mismo resultado en cualquier navegador y en el servidor. La especificación de JavaScript deja `Math.exp`, `log`, `pow`, `sin` y `cos` a criterio de cada implementación, y `Math.random` no se puede sembrar. La auditoría E-11 mostró que un motor en TypeScript con funciones matemáticas propias (port de fdlibm) logra portabilidad numérica con un costo de rendimiento bajo.

## Decisión
- El motor (`@strukt/engine`) se escribe en TypeScript puro, sin DOM, sin React y sin E/S.
- Todas las funciones transcendentes viven en `@strukt/detmath`, portadas desde la fuente original (fdlibm de netlib, msun de FreeBSD o `ieee754.cc` de V8), conservando sus avisos de licencia.
- Una regla de lint y una prueba que escanea el código prohíben `Math.exp`, `Math.log`, `Math.pow`, `Math.sin`, `Math.cos`, `Math.random` y el operador `**` dentro de `packages/engine` y `packages/detmath`.
- Solo se usan `+ − × ÷`, `Math.sqrt`, operaciones enteras y las funciones de `detmath`.

## Alternativas consideradas
- **Rust compilado a WASM con libm en software:** determinismo sólido y el mismo binario en todas partes, pero frontera JS/WASM, bundle más pesado y desarrollo más lento. Queda como plan B si E-4 muestra que TypeScript no alcanza el rendimiento.
- **Usar `Math.*` nativo:** descartado; rompe replays entre navegadores.

## Consecuencias
- Velocidad de desarrollo alta con el asistente de IA.
- La disciplina numérica es obligatoria y la vigilan pruebas, no la memoria.

## Resultado de E-4
El prototipo dio la misma huella en 12 combinaciones: Node, Chromium, Firefox y WebKit, en macOS arm64, Linux x86-64 y Linux arm64. Las funciones nativas difieren entre motores hasta en 27.700 de 300.000 entradas. El rendimiento (2,3 a 4,6 millones de eventos por segundo) hace innecesario Rust/WASM.

## Cómo se verifica
Pruebas bit a bit de `detmath` contra una referencia; barrido grande resumido en un hash; pruebas doradas del ADR-010.
