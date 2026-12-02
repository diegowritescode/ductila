# ADR-005 · Eventos discretos con peticiones representativas y modo agregado

- **Estado:** Propuesto; lo confirma o corrige E-4
- **Fecha:** 2026-12-02
- **Relacionado:** R-04, D-14, E-4

## Contexto
Simular cada petición da percentiles exactos y modela bien timeouts y reintentos, pero el costo crece con el tráfico: 10 minutos a 50.000 peticiones por segundo con 6 saltos son unos 180 millones de eventos. Los escenarios educativos son chicos; los de Enterprise, grandes.

## Decisión
- Motor de eventos discretos con cola de prioridad y desempate determinista (tiempo, prioridad, número de secuencia).
- Cada entidad simulada representa k peticiones reales, con k elegido por el escenario o de forma adaptativa, para acotar el costo.
- Se reserva en la interfaz del motor un modo agregado (flujo por cohortes) para tráfico alto, que se implementa después del MVP si E-4 o los escenarios lo requieren.

## Alternativas consideradas
- **Solo pasos de tiempo con flujo agregado:** costo constante, pero pierde percentiles exactos y complica los timeouts por petición.
- **Una entidad por petición sin factor k:** exacta, pero inviable para escenarios grandes en el navegador.

## Consecuencias
- Percentiles fieles en escenarios educativos.
- Escenarios grandes posibles sin cambiar el formato de modelo ni el de escenarios.

## Cómo se verifica
E-4 mide eventos por segundo, fidelidad de percentiles frente a k = 1 y costo en una laptop de gama media.
