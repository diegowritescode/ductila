# ADR-006 · Formato de modelo abierto

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-02, R-15, D-16, M1

## Contexto
El modelo de arquitectura es el centro de todo: editor, motor, reporte, replays, importación, colaboración futura y licencias. Si su forma obliga a migraciones destructivas o no admite edición concurrente, cada línea futura paga el costo.

## Decisión
- JSON con `schemaVersion` y una cadena de migraciones hacia adelante, probadas.
- Nodos, aristas y grupos como mapas indexados por ID estable (`Record<id, objeto>`), nunca como arreglos ordenados.
- Los invariantes del grafo (aristas que apuntan a nodos existentes, tipos válidos) se validan al leer, no se asumen al escribir.
- Esquema definido en Zod y publicado como JSON Schema con una especificación abierta.

## Alternativas consideradas
- **Arreglos ordenados:** más simples, pero chocan con la edición concurrente (CRDT) y con diffs estables.
- **Formato binario:** más compacto, pero cerrado y difícil de inspeccionar.

## Consecuencias
- Migrar a colaboración en tiempo real con Yjs más adelante es barato.
- El DSL, la importación de IaC y la IA generarán este mismo formato.

## Cómo se verifica
Pruebas de migración entre todas las versiones; prueba de que un modelo inválido se detecta al cargar.
