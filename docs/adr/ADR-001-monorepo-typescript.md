# ADR-001 · Monorepo con TypeScript en todo el stack

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-04, D-34, D-35

## Contexto
Un fundador solo, trabajando con un asistente de IA, mantiene un motor que debe correr idéntico en el navegador y en el servidor, más una aplicación web, un reproductor embebible y herramientas de calibración. Duplicar lógica entre lenguajes o repositorios multiplica errores y trabajo.

## Decisión
Un solo repositorio (pnpm workspaces y Turborepo) con TypeScript en todo: `packages/` para el núcleo compartido (modelo, matemáticas deterministas, motor, reporte, escenarios, reproductor), `apps/web` para la aplicación y `tools/` para pruebas doradas y Strukt Lab.

## Alternativas consideradas
- **Repositorios separados:** más ceremonia de versiones entre paquetes para una persona.
- **Motor en Rust y aplicación en TypeScript:** ver ADR-002.

## Consecuencias
- Un cambio en el formato de modelo se ve de inmediato en motor, aplicación y pruebas.
- Los paquetes del núcleo se pueden publicar después para licencias (L5) sin moverlos.

## Cómo se verifica
CI compila y prueba todos los paquetes en cada cambio; `packages/engine` no puede depender de `apps/`.

## Enmiendas
- **2026-12-04 (registrada al documentar, [ADR-020](ADR-020-documentation-in-the-repository.md)):** el monorepo usa solo pnpm workspaces, sin Turborepo. Strukt Lab quedó en `packages/lab`, no en `tools/`; `tools/` tiene la CI local, las corridas doradas y el congelado del motor ([tools/README.md](../../tools/README.md)).
