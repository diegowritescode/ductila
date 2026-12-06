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

## Enmiendas
- **2026-12-05, estilo Maqueta (decidió Diego; Claude propuso qué pieza va con cada componente):** la
  vista isométrica del editor deja las cajas de acero y toma el estilo que Diego eligió en el E-12
  (estilo A, [E-12](../experiments/E-12-ciudad-y-lecciones.md)): un tablero claro, cartulina blanca y
  color solo donde pasa algo. Diego decidió no esperar la prueba: la isométrica es identidad del editor,
  no una forma de enseñar, y el E-12 no la mide. Para que no se cuele en la prueba, el nivel del estudio
  ya no la ofrece ([ADR-025](ADR-025-the-e12-study-in-the-product.md)).
  - Una pieza por tipo, en [`iso-pieces.ts`](../../apps/web/components/iso-pieces.ts), con el kit de la
    ciudad de la lección 1: cliente = plaza, servicio = edificio, base de datos = archivo, caché =
    quiosco, cola = muelle de carga, worker = taller, balanceador = glorieta, gateway = peaje, CDN =
    sucursales, externo = edificio al otro lado del agua. Las conexiones son puentes (la asíncrona, una
    pasarela angosta sin barandas) y las llamadas, figuras que los cruzan.
  - Cambia cómo se codifican las cantidades. Ya no hay color de uso en todo el cuerpo. Un piso es una
    instancia (en un servicio con autoescalado, las que están arriba en el cursor; como máximo 10 pisos),
    y una ventana encendida es una petición en curso, en rojo desde el 97 % de uso. Los paquetes en los
    estantes de una cola son sus mensajes esperando. El quiosco muestra en su mostrador la parte de las
    respuestas que la caché guarda según el diseño. Las grietas y la inclinación siguen igual.
  - Lo que se pierde: la glorieta, el peaje, las sucursales, la plaza, el quiosco y el externo no
    tienen ventanas, y la base de datos y la caché ya no se llenan con su cola. Su estado queda en la
    etiqueta: el borde de "caliente" o "caído", y la cifra a mano como pide la decisión.
  - Las etiquetas muestran solo el nombre, para que la maqueta no quede tapada de texto (Diego lo pidió al
    ver un diseño de diez componentes). Las cifras aparecen con el puntero sobre la pieza o su etiqueta, con
    la pieza elegida, con el foco del teclado y en las piezas con problemas ("caliente" o "caída"). Un
    lector de pantalla las recibe siempre.
  - El tablero es claro en los dos temas, como la ciudad de la lección. La edición no cambia: clic para
    elegir, arrastrar para mover, "Conectar", y las etiquetas siguen siendo botones.
  - Sigue propuesto: la prueba E-3 de las dos vistas no se ha hecho.
