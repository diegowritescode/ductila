# ADR-013 · Cobro con merchant of record

- **Estado:** Propuesto; espera la consulta con un contador colombiano
- **Fecha:** 2026-12-02
- **Relacionado:** R-14, D-41

## Contexto
Stripe no acepta empresas colombianas, Lemon Squeezy cierra el 31 de marzo de 2027 y una C-Corp en Delaware dirigida desde Medellín puede tener riesgo fiscal. Hay que cobrar en USD y en monedas latinoamericanas con precios por paridad.

## Decisión
- Cobrar con un merchant of record que pague a Colombia: Paddle o Polar.
- La aplicación habla con el proveedor a través de una interfaz propia de facturación, para poder cambiarlo.
- El modelo de planes soporta desde el inicio pases de pago único, suscripciones anuales y, más adelante, planes por asiento e institucionales.

## Alternativas consideradas
- **C-Corp en Delaware con Stripe:** solo si una aceleradora lo exige y con asesoría sobre sede efectiva.

## Consecuencias
- Comisiones de alrededor de 5 % más un fijo; el proveedor gestiona impuestos internacionales.

## Cómo se verifica
Compra de prueba de punta a punta en COP y en USD antes del lanzamiento (criterio del H5).
