# ADR-007 · Formato de escenarios abierto, versionado y bilingüe

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-02, M4, L4, L5

## Contexto
Los escenarios son el contenido de Academy, las tareas de Edu, lo que se licencia en L5 y lo que aportará la comunidad. El contenido tiene que ser datos, no código.

## Decisión
Un escenario es un JSON con:
- `schemaVersion` y versión propia del escenario;
- arquitectura inicial opcional (en el formato del ADR-006);
- perfil de tráfico en el tiempo y agenda de caos en tiempo simulado;
- restricciones (presupuesto, componentes permitidos);
- condiciones de éxito como objetivos de servicio y regla de puntuación;
- textos por clave en inglés y español, nunca incrustados.

Cada escenario del repositorio trae una prueba automática que demuestra que tiene solución y que falla sin ella.

## Alternativas consideradas
- **Escenarios como código TypeScript:** más flexibles, pero cierran la puerta a autores externos y a licenciar la biblioteca.

## Consecuencias
- Agregar un nivel es escribir un archivo y su prueba.
- La biblioteca se puede licenciar y traducir sin tocar el motor.

## Cómo se verifica
Validación de esquema en CI y pruebas de solución por escenario.
