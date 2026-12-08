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

## Enmienda 2026-12-08: lo que agrega el motor 0.10.0

El esquema sigue en la versión 1: cada campo nuevo es opcional y, sin él, el modelo da la misma corrida que antes.

- `edges.*.optional`: quien llama puede responder sin esa llamada. Si falla, después de sus reintentos, sigue sin
  ella y la solicitud cuenta como degradada. Solo vale en una llamada síncrona que un componente hace después de su
  propio trabajo; en la de un cliente, un balanceador o una cola no tiene efecto.
- `edges.*.idempotencyKey`: la llamada lleva una clave de idempotencia.
- `sideEffect` en servicio, worker, base de datos y servicio externo: cada solicitud que completa cambia algo que
  debe pasar una vez (un cobro, un correo). Hecho otra vez para la misma solicitud es un duplicado, salvo que la
  llamada lleve la clave: entonces lo hace una vez y responde de inmediato a una repetición ya hecha.
- `healthCheckUs` en el balanceador: cada cuánto revisa sus destinos. Deja de mandar a uno caído o fuera de alcance
  hasta que una revisión lo encuentra de vuelta.
- `edges.*.latencyUs` y `network` (`acrossZonesUs`, `acrossRegionsUs`): tiempo de red de ida y de vuelta, el de la
  llamada más el que hay entre dos zonas, o entre regiones cuando una de las dos puntas está en una región. Un
  componente sin grupo no suma nada.
