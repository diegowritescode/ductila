# ADR-011 · Organizaciones desde el día 1

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-07, L3, L4, L7

## Contexto
Teams, Edu y Enterprise venden a organizaciones. Agregar organizaciones a un esquema que asumió "un usuario es dueño de todo" obliga a migrar cada tabla y cada permiso.

## Decisión
- Todo dato (modelos, replays, suscripciones, progreso) pertenece a una organización.
- Al registrarse, cada usuario recibe una organización personal. El MVP no expone organizaciones de equipo, pero el esquema y los permisos ya las soportan.
- El aislamiento entre organizaciones se aplica en la capa de datos, no solo en la interfaz.

## Alternativas consideradas
- **Usuario como dueño de todo:** más simple hoy, migración cara mañana.

## Consecuencias
- Activar Teams o Edu es exponer funciones, no rehacer datos.

## Cómo se verifica
Pruebas de acceso: un usuario nunca lee datos de una organización a la que no pertenece.

## Enmiendas
- **2026-12-04 (registrada al documentar, [ADR-020](ADR-020-documentation-in-the-repository.md)):** la organización personal no se crea al registrarse sino en el primer uso que la necesita (`whoAmI` en `apps/web/lib/server/session.ts`, con un candado para que no se cree dos veces). El efecto para el usuario es el mismo.
