# Strukt

Motor de simulación de arquitectura de software: diseñas un sistema, lo ves como una estructura física y lo sometes a cargas y fallas para comprobar si resiste antes de construirlo.

Estado actual: **planificación**. No hay código todavía, a propósito.

## Proceso

El trabajo avanza por fases. Cada fase termina con una revisión y aprobación del fundador antes de pasar a la siguiente.

| Fase | Contenido | Estado | Documento | Artifact |
|---|---|---|---|---|
| A | Producto completo: todos los módulos, como si todo estuviera construido | Aprobada 2026-12-01 | [docs/01-producto-completo.md](docs/01-producto-completo.md) | [Mapa del producto Strukt](https://claude.ai/artifact/UfvkbjYLmf5zhwCvLYcd7a) |
| B | Análisis exhaustivo de pros y contras en 12 dimensiones | Aprobada 2026-12-01 | [docs/02-analisis-pros-contras.md](docs/02-analisis-pros-contras.md) (evidencia en [docs/research/](docs/research/)) | [Análisis de Strukt](https://claude.ai/artifact/AhWpshk6noBUW13CvnCYtJ) |
| C | Solución planificada para cada debilidad, hasta que no queden críticas | Aprobada 2026-12-01 | [docs/03-soluciones.md](docs/03-soluciones.md) | [Soluciones de Strukt](https://claude.ai/artifact/EPzKB8EcJXTnGgVuMoqvTN) |
| D | Modelo de negocio del producto completo | Aprobada 2026-12-02 | [docs/04-modelo-negocio.md](docs/04-modelo-negocio.md) | [Modelo de negocio Strukt](https://claude.ai/artifact/EMHAEE7XLbEYSmWw38mpvY) |
| E | MVP sin stoppers, derivado hacia atrás desde el producto completo | Aprobada 2026-12-02 | [docs/05-mvp.md](docs/05-mvp.md) y [docs/adr/](docs/adr/) | [MVP de Strukt](https://claude.ai/artifact/GV5YHGNqKbdGQCvcuFDPr3) |

## Experimentos

| Documento | Estado | Artifact |
|---|---|---|
| [Guiones de entrevistas y encuesta (Ola 1)](docs/experiments/guiones-entrevistas.md) | Listo para usar | [Guiones de entrevistas Strukt](https://claude.ai/artifact/5oAte6uXxnegSmifnVowQ7) |
| [E-11 · Auditoría de Breakscale](docs/experiments/E-11-auditoria-breakscale.md) | Hecha: DF-4 (motor propio) se mantiene; E-4 se inclina a TypeScript | — |
| [Sesión de naming (DF-1)](docs/experiments/naming.md) | Lista corta para decidir | — |

## Estructura del repositorio

```
docs/        Fuente de verdad en Markdown. Desde aquí se exporta a .docx, PDF u otros formatos.
artifacts/   Versión visual de cada documento como página HTML, publicada como Claude Artifact.
```

Convenciones:

- Cada documento tiene el mismo número en `docs/` y en `artifacts/` (por ejemplo `01-producto-completo`).
- Si cambia el contenido, se edita primero el Markdown y después se actualiza el artifact.
- Los artifacts son privados hasta que se compartan desde el menú Share de cada página.

## Decisiones tomadas

| Fecha | Decisión | Nota |
|---|---|---|
| 2026-12-01 | Nombre de trabajo: **Strukt** | La Fase B revisa marca, dominio y riesgo legal antes de fijarlo. |
| 2026-12-01 | Proceso en cinco fases (A a E) con aprobación entre fases | Sin código hasta terminar la Fase D. |
| 2026-12-01 | Documentos en Markdown con git y artifacts HTML en carpeta propia | Exportación a otros formatos bajo demanda. |
| 2026-12-01 | Mercado: global en inglés y Latinoamérica en español | Implica internacionalización desde el inicio. |
| 2026-12-01 | Base de operación: Medellín, Colombia. Financiación propia, abierto a aceleradora | Ver [docs/00-contexto-fundador.md](docs/00-contexto-fundador.md). |
| 2026-12-01 | El tiempo de desarrollo no es una restricción: hacerlo bien pesa más que hacerlo rápido | El MVP se dimensiona por solidez, no por fecha. |
| 2026-12-01 | Inglés y español desde el día 1 | Decisión fundacional para la Fase E. |
| 2026-12-01 | DF-1: renombrar antes de cualquier presencia pública; "Strukt" queda como nombre clave interno | Sesión de naming en curso. |
| 2026-12-01 | DF-2: los materiales son piel visual de perfiles de runtime; los lenguajes solo como ejemplo | |
| 2026-12-01 | DF-3: se permiten prototipos desechables en `experiments/` antes de la Fase D | No fijan la arquitectura del producto. |
| 2026-12-01 | DF-4: motor propio, después de auditar Breakscale | Auditoría (E-11) en curso. |
| 2026-12-01 | DF-5: Assess fuera de la hoja de ruta inicial; si vuelve, para entrevista en vivo o por licencia | |
| 2026-12-01 | DF-6: seguir solo con 2-3 asesores, con la puerta abierta a un cofundador | |
| 2026-12-01 | DF-7: el fundador hace 15-25 conversaciones con guiones preparados por Claude | |

## Fuentes originales

Los análisis previos viven fuera del repositorio, en `~/Documents`:

- `Análisis de STRUKT_ Innovación en Arquitectura de Software.docx` (whitepaper)
- `Strukt_ Propuestas  (1).docx` (cuatro propuestas estratégicas: Gemini, ChatGPT, Grok y Claude)
