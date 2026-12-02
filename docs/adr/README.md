# Registro de decisiones de arquitectura (ADR)

Cada ADR documenta una decisión sin vuelta atrás del MVP: si se equivoca, corregirla obliga a reescribir el núcleo, invalidar datos guardados o romper a clientes. Las decisiones reversibles están en la sección 3 de [05-mvp.md](../05-mvp.md).

Estados posibles: **Propuesto** (en revisión), **Aceptado**, **Reemplazado por ADR-NNN**.

Formato de cada ADR: contexto, decisión, alternativas consideradas, consecuencias y cómo se verifica.

| ADR | Título | Estado |
|---|---|---|
| [001](ADR-001-monorepo-typescript.md) | Monorepo con TypeScript en todo el stack | Aceptado |
| [002](ADR-002-motor-typescript-determinista.md) | Motor en TypeScript puro y determinista | Aceptado (confirmado por E-4) |
| [003](ADR-003-tiempo-entero.md) | Tiempo simulado en microsegundos enteros | Aceptado |
| [004](ADR-004-prng-subflujos.md) | Generador aleatorio por contador con subflujos | Aceptado |
| [005](ADR-005-eventos-discretos-y-escala.md) | Eventos discretos, una entidad por solicitud | Aceptado (corregido por E-4) |
| [006](ADR-006-formato-modelo.md) | Formato de modelo abierto | Aceptado |
| [007](ADR-007-formato-escenarios.md) | Formato de escenarios abierto y bilingüe | Aceptado |
| [008](ADR-008-replay-y-versionado.md) | Sobre de replay, versionado del motor y servidor como autoridad | Aceptado |
| [009](ADR-009-worker-sin-memoria-compartida.md) | Motor en un Web Worker sin memoria compartida | Aceptado |
| [010](ADR-010-pruebas-doradas.md) | Pruebas doradas en cuatro motores y dos arquitecturas | Aceptado |
| [011](ADR-011-multi-tenant.md) | Organizaciones desde el día 1 | Aceptado |
| [012](ADR-012-i18n.md) | Inglés y español desde el día 1 | Aceptado |
| [013](ADR-013-cobro-merchant-of-record.md) | Cobro con merchant of record | Propuesto (espera al contador) |
| [014](ADR-014-vistas-isometrica-y-2d.md) | Vista isométrica y 2D de igual rango, sin motor de física | Propuesto (lo valida E-3) |
| [015](ADR-015-supuestos-visibles.md) | Ninguna cifra sin sus supuestos | Aceptado |
| [016](ADR-016-telemetria-y-privacidad.md) | Telemetría centrada en comparaciones y privacidad | Aceptado |
| [017](ADR-017-embed-licenciable.md) | Reproductor embebible con licenciamiento técnico | Aceptado |
| [018](ADR-018-licencia-motor-y-formatos.md) | Formatos abiertos, motor propietario | Propuesto (DF-8) |
