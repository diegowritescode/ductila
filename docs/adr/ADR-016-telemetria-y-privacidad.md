# ADR-016 · Telemetría centrada en comparaciones, con privacidad desde el diseño

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** Fase D (métrica norte), R-11, D-39

## Contexto
La métrica norte es "comparaciones ejecutadas por semana" y las reglas de decisión de la Fase D dependen de medir uso y conversión. A la vez, hay usuarios en la UE, Brasil y Colombia, con leyes de datos personales.

## Decisión
- Esquema de eventos propio y versionado desde el inicio: comparación ejecutada, escenario completado, replay compartido, conversión.
- Analítica solo con consentimiento; minimización de datos; retención definida.
- Los modelos y replays privados no se usan para nada distinto del servicio sin permiso explícito.

## Alternativas consideradas
- **Agregar analítica después:** se pierde la línea base de la beta, justo cuando más importa.

## Consecuencias
- Política de privacidad y aviso de datos listos antes de la beta (Ley 1581 de 2012, GDPR).

## Cómo se verifica
Cada evento del esquema tiene propósito declarado; prueba de que sin consentimiento no se envía analítica.

## Enmiendas
- **2026-12-04 (registrada al documentar, [ADR-020](ADR-020-documentation-in-the-repository.md)):** el esquema tiene tres eventos, no cuatro: comparación ejecutada, escenario completado y replay compartido (`apps/web/lib/telemetry.ts`). La conversión no se mide porque el cobro no existe ([ADR-013](ADR-013-cobro-merchant-of-record.md)).
- **2026-12-05 ([ADR-025](ADR-025-the-e12-study-in-the-product.md)):** el estudio E-12 guarda datos fuera de este esquema, en `study_session`, con su propio consentimiento explícito (mayor de edad y aceptar participar) y sin identificar a nadie. No es analítica de uso: en la página del estudio no se muestra el aviso de medición, y su nivel no envía eventos. La página de privacidad lo describe en su propia sección.
