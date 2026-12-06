# Planeación de Strukt (fases A a E)

> **Registro histórico.** Este fue el índice del repositorio durante la planeación (2026-12-01 a
> 2026-12-02), cuando el proyecto se llamaba Strukt y no tenía código. Se conserva como estaba,
> sin los enlaces a páginas privadas. El índice actual de la documentación es
> [docs/README.md](README.md); cómo siguió el proyecto está en [history.md](history.md).

Motor de simulación de arquitectura de software: diseñas un sistema, lo ves como una estructura
física y lo sometes a cargas y fallas para comprobar si resiste antes de construirlo.

## Proceso

El trabajo avanzó por fases. Cada fase terminó con una revisión y aprobación del fundador antes de
pasar a la siguiente. Cada documento tiene una versión visual en HTML en `artifacts/` con el mismo
número.

| Fase | Contenido | Estado | Documento | Versión visual |
|---|---|---|---|---|
| A | Producto completo: todos los módulos, como si todo estuviera construido | Aprobada 2026-12-01 | [01-producto-completo.md](01-producto-completo.md) | [HTML](../artifacts/01-producto-completo.html) |
| B | Análisis exhaustivo de pros y contras en 12 dimensiones | Aprobada 2026-12-01 | [02-analisis-pros-contras.md](02-analisis-pros-contras.md) (evidencia en [research/](research/)) | [HTML](../artifacts/02-analisis-pros-contras.html) |
| C | Solución planificada para cada debilidad, hasta que no queden críticas | Aprobada 2026-12-01 | [03-soluciones.md](03-soluciones.md) | [HTML](../artifacts/03-soluciones.html) |
| D | Modelo de negocio del producto completo | Aprobada 2026-12-02 | [04-modelo-negocio.md](04-modelo-negocio.md) | [HTML](../artifacts/04-modelo-negocio.html) |
| E | MVP sin stoppers, derivado hacia atrás desde el producto completo | Aprobada 2026-12-02 | [05-mvp.md](05-mvp.md) y [adr/](adr/README.md) | [HTML](../artifacts/05-mvp.html) |
| — | Correr como intento: criterios de aceptación, puntaje con costo y margen, punto de quiebre, animaciones de rotura en 2D y 3D, biblioteca de ejercicios; competencia revisada | Propuesta 2026-12-05; todas sus preguntas decididas el mismo día | [06-correr-como-intento.md](06-correr-como-intento.md) | — |
| — | Mercado y diferenciación: competidores que ya simulan y califican, mercados vecinos, dolores de quien aprende, mercado hispano, comparables; posicionamientos con recomendación y seis experimentos | Investigación 2026-12-05 | [research/F-mercado-y-diferenciacion.md](research/F-mercado-y-diferenciacion.md) | — |
| — | Rumbo: el juez de arquitectura en español; lo que se deja de decir; el caso antes de cada ejercicio; nuevo orden de trabajo; experimentos de demanda | Decidido por Diego 2026-12-05 | [07-rumbo.md](07-rumbo.md) | — |

## Experimentos

| Documento | Estado al cerrar la planeación |
|---|---|
| [Guiones de entrevistas y encuesta (Ola 1)](experiments/guiones-entrevistas.md) | Listo para usar |
| [E-11 · Auditoría de Breakscale](experiments/E-11-auditoria-breakscale.md) | Hecha: DF-4 (motor propio) se mantiene; E-4 se inclina a TypeScript |
| [Sesión de naming (DF-1)](experiments/naming.md) | Lista corta para decidir |
| [E-4 · Prototipos de motor: resultados](experiments/E-4-resultados.md) | Hecho: TypeScript determinista confirmado en 12 combinaciones; ADR-005 corregido |
| [E-9 · Calibración contra un sistema real: resultados](experiments/E-9-resultados.md) | Hecho: el motor ordenó las cuatro políticas igual que el sistema real |
| [E-3 · Vistas: prototipo y protocolo](experiments/E-3-protocolo.md) | Prototipo listo; falta la prueba con usuarios |
| [E-12 · Lecciones y ciudad: análisis en frío](experiments/E-12-ciudad-y-lecciones.md) | Rumbo decidido: primer público quien empieza, lecciones, estilo maqueta; la ciudad se prueba contra 2D en la lección 1 |
| [E-12 · Reclutamiento y después](experiments/E-12-reclutamiento.md) | Cuántas personas hacen falta (al menos 10 principiantes que terminen), el ensayo en producción, mensajes para reclutar, `pnpm study` y qué se haría con cada resultado |
| [E-13 · Lista de espera con cuatro mensajes](experiments/E-13-lista-de-espera.md) | Lista para correr: falta tráfico; cómo compartir el link con `?ref=` y leer con `pnpm waitlist` |

## Decisiones del fundador

| Fecha | Decisión | Nota |
|---|---|---|
| 2026-12-01 | Nombre de trabajo: **Strukt** | La Fase B revisa marca, dominio y riesgo legal antes de fijarlo. |
| 2026-12-01 | Proceso en cinco fases (A a E) con aprobación entre fases | Sin código hasta terminar la Fase D. |
| 2026-12-01 | Documentos en Markdown con git y versiones HTML en carpeta propia | Exportación a otros formatos bajo demanda. |
| 2026-12-01 | Mercado: global en inglés y Latinoamérica en español | Implica internacionalización desde el inicio. |
| 2026-12-01 | Base de operación: Medellín, Colombia. Financiación propia, abierto a aceleradora | Ver [00-contexto-fundador.md](00-contexto-fundador.md). |
| 2026-12-01 | El tiempo de desarrollo no es una restricción: hacerlo bien pesa más que hacerlo rápido | El MVP se dimensiona por solidez, no por fecha. |
| 2026-12-01 | Inglés y español desde el día 1 | Decisión fundacional para la Fase E. |
| 2026-12-01 | DF-1: renombrar antes de cualquier presencia pública; "Strukt" queda como nombre clave interno | |
| 2026-12-02 | DF-1: nombre público favorito **Ductila** (ductila.com, .dev y .io libres al 2026-12-02) | Provisional hasta la búsqueda de marca en SIC, USPTO y EUIPO y la compra de dominios. |
| 2026-12-01 | DF-2: los materiales son piel visual de perfiles de runtime; los lenguajes solo como ejemplo | |
| 2026-12-01 | DF-3: se permiten prototipos desechables en `experiments/` antes de la Fase D | No fijan la arquitectura del producto. |
| 2026-12-01 | DF-4: motor propio, después de auditar Breakscale | Auditoría (E-11) hecha. |
| 2026-12-01 | DF-5: Assess fuera de la hoja de ruta inicial; si vuelve, para entrevista en vivo o por licencia | |
| 2026-12-01 | DF-6: seguir solo con 2-3 asesores, con la puerta abierta a un cofundador | |
| 2026-12-01 | DF-7: el fundador hace 15-25 conversaciones con guiones preparados por Claude | |
| 2026-12-04 | DF-8: licencia propietaria para todo el repositorio | [ADR-019](adr/ADR-019-proprietary-license.md). |

## Fuentes originales

Los análisis previos a la planeación (un whitepaper y cuatro propuestas estratégicas escritas con
asistentes de IA) no están en el repositorio. El contexto del fundador está en
[00-contexto-fundador.md](00-contexto-fundador.md).
