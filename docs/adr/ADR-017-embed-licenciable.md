# ADR-017 · Reproductor embebible con licenciamiento técnico

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-09, L5, M9

## Contexto
Los replays compartibles y los pilotos de licencia usan el mismo componente. Si el reproductor nace sin control de uso, convertirlo después en producto licenciable obliga a romper los embeds existentes.

## Decisión
- El reproductor es un web component (`@strukt/player`) que carga un replay y corre el motor en su propio worker (ADR-009).
- Uso gratuito para replays públicos con atribución visible.
- Uso licenciado con clave por cliente y lista de dominios permitidos, que habilita marca blanca, escenarios privados y la biblioteca licenciada.

## Alternativas consideradas
- **Iframe sin control:** más simple, pero no permite licenciar ni medir.

## Consecuencias
- Los pilotos de licencia de la Etapa 1 no requieren producto adicional.

## Cómo se verifica
Prueba: una clave inválida o un dominio no permitido muestra solo el modo público con atribución.

## Enmiendas
- **2026-12-04 (registrada al documentar, [ADR-020](ADR-020-documentation-in-the-repository.md)):** el reproductor no es un paquete `@strukt/player`: es el web component `<ductila-player>` de `apps/web/public/player.js`, que abre un marco en `/embed/...` (`apps/web/app/embed/`).
