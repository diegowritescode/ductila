# ADR-014 · Vista isométrica y 2D de igual rango, sin motor de física

- **Estado:** Propuesto; lo valida E-3
- **Fecha:** 2026-12-02
- **Relacionado:** R-05, D-05, D-06, D-18

## Contexto
La evidencia a favor del 3D en visualización de software es débil, la perspectiva distorsiona tamaños y los efectos decorativos pueden restar aprendizaje. La metáfora civil sigue siendo un diferencial y una fuente de identidad.

## Decisión
- Dos vistas del mismo modelo y la misma corrida, de igual rango: 2D animada e isométrica con cámara ortográfica.
- Las cantidades se codifican en color, grietas y nivel de llenado, siempre con la cifra a mano.
- Lenguaje visual distinto para degradación recuperable y para colapso metaestable.
- Modo limpio sin escombros ni humo.
- No hay motor de física: los efectos son animaciones procedimentales deterministas derivadas de la semilla, para que el replay se vea igual.

## Alternativas consideradas
- **3D libre con perspectiva:** más espectacular, peor para leer cantidades.
- **Solo 2D:** pierde la identidad; queda como resultado posible si E-3 no muestra ventaja (RD-4).

## Consecuencias
- E-3 puede comparar ambas vistas sin construir nada extra.

## Cómo se verifica
E-3 (prueba A/B) y revisión de que ningún efecto tapa una métrica.
