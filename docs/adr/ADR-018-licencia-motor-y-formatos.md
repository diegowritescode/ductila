# ADR-018 · Formatos y datos de Strukt Lab abiertos; motor propietario

- **Estado:** Reemplazado por [ADR-019](ADR-019-proprietary-license.md) (2026-12-04). La propuesta no se adoptó: el fundador eligió una licencia propietaria para todo el repositorio. Abrir los formatos o los datos de Strukt Lab queda para un ADR futuro.
- **Fecha:** 2026-12-02
- **Relacionado:** R-02, R-03, R-09, L5

## Contexto
Los competidores tienen motores MIT. La defensa de Strukt está en la credibilidad, el estándar, la experiencia y el flujo de trabajo, no en el motor. Licenciar el motor (L5) requiere controlar su uso comercial. Abrir algo después es posible; cerrar algo que ya se abrió, no.

## Decisión
- **Abiertos:** la especificación de los formatos de modelo y escenarios (licencia permisiva), y la metodología, los datos y el código de Strukt Lab.
- **Propietario:** el código del motor y de la aplicación.
- Revisar en la Etapa 2 si conviene pasar el motor a source-available (como tldraw: gratis para uso no comercial, con licencia comercial).

## Alternativas consideradas
- **Motor source-available desde el inicio:** más adopción y confianza; menos control mientras el modelo de licencias no está probado.
- **Motor MIT:** máxima adopción, pero elimina la línea L5.

## Consecuencias
- El estándar abierto puede adoptarse sin depender del motor, lo que favorece a la capa "estándar".
- La credibilidad se apoya en Strukt Lab abierto, no en el código del motor.

## Cómo se verifica
Decisión del fundador registrada en el README como DF-8.
