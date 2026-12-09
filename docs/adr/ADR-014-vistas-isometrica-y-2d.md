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
- **2026-12-05, la maqueta gira y se acerca (lo pidió Diego):** la cámara sigue siendo ortográfica, pero ya
  no está fija en la esquina isométrica. Arrastrar el suelo la hace girar alrededor del tablero y cambia la
  inclinación, de casi cenital a rasante, nunca por debajo. Dos dedos de lado en un touchpad, o Mayús con la
  rueda, también la giran. Pellizcar, o Ctrl/Cmd con la rueda, acerca hacia el puntero; la rueda sola sigue
  desplazando la página. En una pantalla táctil se pellizca con dos dedos. Los botones de la esquina (girar
  90°, acercar, alejar, "Vista inicial") hacen lo mismo con el teclado. Las piezas tienen ventanas y grietas
  en los dos lados, para que desde cualquier esquina se vean. Arrastrar una estructura sigue moviéndola, y
  girar no cambia la selección ni el diseño.
- **2026-12-05, las cifras vuelven a las etiquetas (lo pidió Diego):** con solo el nombre no se podía
  comparar el uso de los componentes mientras corre, que es lo que se mira para resolver. Con una corrida,
  cada etiqueta es una línea: el nombre, una barra de uso con el color del lienzo 2D (alto desde el 70 %,
  crítico desde el 95 %) y "uso N %"; la cola solo cuando hay cola. La ficha completa sigue saliendo con el
  puntero, la pieza elegida, el foco del teclado y las piezas con problemas. El botón "Cifras" las apaga
  para mirar solo la maqueta.
- **2026-12-06, el quiebre en el lienzo 2D ([06](../06-correr-como-intento.md), sección 5; decisión 5 de su
  sección 7):** sale del punto de quiebre y del cursor de la línea de tiempo, así que un replay se ve igual.
  Desde el segundo en que se rompió, la caja de origen tiembla una vez y queda latiendo en rojo, con una
  grieta encima. Cada caja que alcanza la cascada se agrieta, con el borde rojo punteado. Cuando los dos
  extremos de una conexión ya se rompieron, una onda roja la recorre una vez, desde el que se rompió primero
  (casi siempre contra la flecha, del llamado a quien llama), y la conexión queda roja. Con movimiento
  reducido solo quedan los colores y la grieta: es el "modo limpio" de este ADR. La maqueta 3D viene después.
- **2026-12-06, el derrumbe en la maqueta y la repetición del quiebre ([06](../06-correr-como-intento.md),
  sección 5):** en la maqueta, desde el segundo en que se rompió, la pieza de origen se sacude, se hunde con
  sus pisos y suelta escombros que caen siempre igual (la semilla sale del id del componente). Cada pieza que
  alcanza la cascada se agrieta sobre una placa roja, y un pulso rojo cruza una vez cada puente entre dos
  piezas rotas, desde la que se rompió primero. Todo sale del tiempo del cursor, sin motor de física. Al
  terminar de reproducirse una corrida que falla, la línea de tiempo vuelve a un segundo antes del quiebre y
  lo repite a 2x durante unos 3,5 s, con la cámara en el origen en las dos vistas; "Saltar la repetición del
  quiebre" lleva al final, y mover la línea de tiempo también la corta. Con movimiento reducido no hay
  sacudida, derrumbe, escombros ni repetición: quedan las grietas, la placa roja y el puente rojo.
- **2026-12-06, ninguna etiqueta tapa a otra:** en el incidente de Heroku, la etiqueta del router tapaba la del
  dyno 2, y en el clip del experimento 3 se veía. Ahora las etiquetas de adelante, más abajo en la pantalla, se
  quedan en su sitio. Una de atrás que taparía a otra sube hasta quedar libre. El tamaño de cada etiqueta se
  vuelve a medir solo cuando cambia su texto.
- **2026-12-08, la maqueta por defecto (decidió Diego, H94):** los niveles y las lecciones abren en la vista
  isométrica. Las dos vistas siguen siendo de igual rango y el botón "2D" sigue a un clic. La elección es una sola
  para todo el sitio y queda en el navegador (`ductila.view.v1`, en [`lib/view-pref.ts`](../../apps/web/lib/view-pref.ts)):
  un nivel y una lección abren igual. Quedan en 2D el nivel y la lección del estudio E-12, que no ofrecen la
  isométrica ([ADR-025](ADR-025-the-e12-study-in-the-product.md)), la versión ciudad de la lección 1, cuya maqueta se
  aplana en el diagrama a propósito, y un navegador que no dibuja WebGL. Los tests e2e arrancan con 2D elegido,
  porque leen las cajas del diagrama; los del valor por defecto lo borran.
- **2026-12-08, de vuelta al 2D por defecto (decidió Diego, H95):** con las lecciones como escenario, Diego prefirió
  que el 2D sea el valor por defecto. Queda la elección única para todo el sitio (`ductila.view.v1`): quien elige la
  isométrica la mantiene en niveles y lecciones. Los tests e2e ya no necesitan arrancar con 2D elegido.
- **2026-12-09, la guía del nivel habla de lo que se ve (pidió Diego, H96):** dos pasos de la guía señalan el dibujo.
  En la isométrica, "Mira cómo falla" dice que un edificio con las ventanas en rojo está lleno y que la gráfica va
  bajo la maqueta, y "Cambia el diseño" dice que se hace clic en una estructura o en un puente, que se agrega un
  componente desde la barra de arriba de la maqueta y que "Conectar" une dos estructuras. En 2D las palabras siguen
  iguales (caja en rojo, lienzo), así que el nivel del estudio E-12, siempre en 2D, no cambia.
