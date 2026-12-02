# ADR-015 · Ninguna cifra sin sus supuestos

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-01, D-08, ADR-008

## Contexto
La credibilidad es el producto. Una cifra absoluta que no le cuadra a un senior hace que deje de creer en todo lo demás. La promesa es comparar bajo supuestos explícitos, no predecir.

## Decisión
- Toda cifra mostrada (latencia, throughput, costo, puntuación) lleva a un clic sus supuestos: perfil del componente, distribución, semilla y versión del motor.
- Las comparaciones y la sensibilidad son la salida principal; las cifras absolutas son secundarias.
- Se publica un documento de alcance: qué representa bien el motor, qué con cuidado y qué queda fuera.
- Los valores del catálogo se marcan como ilustrativos con su procedencia, salvo los medidos en Strukt Lab.

## Alternativas consideradas
- **Mostrar solo resultados limpios:** más simple, pero vulnerable a la crítica fácil.

## Consecuencias
- La interfaz necesita un panel de supuestos y etiquetas en cada cifra desde el diseño inicial.

## Cómo se verifica
Revisión de diseño: ninguna pantalla muestra una cifra sin su acceso a supuestos.
