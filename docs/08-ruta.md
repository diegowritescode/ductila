# 08 · La ruta: aprender primero, el juez dentro

- **Estado:** decidido y construido el 2026-12-07. Diego aprobó la idea y la salida 1 para E-12 ese día
  ("opción 1 para E-12"), la vio construida y la aprobó (#93). El punto 4 del orden, la página del nivel
  ordenada, va en H65; el punto 5, la lección de GitHub 2026, en H66. Con eso el orden de trabajo está completo.
- **Pidió:** Diego, el 2026-12-07: el sitio se siente partido, con muchas funciones que no se conectan entre sí. La
  parte educativa es la más potente y está desconectada: el inicio lleva a resolver de una, sin el flujo
  educativo antes. Los incidentes reales famosos le gustan mucho.
- **Base:** [07](07-rumbo.md) (el juez en español, las caídas reales como contenido estrella),
  [F](research/F-mercado-y-diferenciacion.md) (quien aprende pide sentir la consecuencia; la explicación sola no
  cobra, la práctica verificada sí) y [E-12](experiments/E-12-ciudad-y-lecciones.md).
- **Propone:** Claude. **Decide:** Diego.

## 1. Por qué el sitio se siente partido

1. **Las lecciones están escondidas a propósito.** Las 13 viven en `/learn`, sin enlace desde el sitio. Se decidió
   el 2026-12-05 para no contaminar E-12, porque enseñan lo que pregunta su cuestionario. E-12 tiene 0 sesiones:
   la parte educativa está desconectada por un estudio que no corre.
2. **Los enlaces van en un solo sentido.** La lección N termina en el nivel N; el nivel nunca vuelve a su lección.
   Un incidente no dice qué conviene saber antes.
3. **Tres ideas de usuario apiladas.** [05](05-mvp.md) pensó en alguien con experiencia que compara alternativas
   (comparar, Lab, el modelo, sandbox). E-12 pensó en quien empieza (las lecciones, la ciudad). 07 pensó en un juez
   tipo LeetCode (la tabla de ejercicios, las estrellas, los intentos). Cada PR entregó una pieza buena, y ninguna
   pieza era dueña del recorrido.
4. **El inicio es la tabla.** Quien crea una cuenta llega a 22 filas mezcladas: niveles, incidentes, retos y sandbox.
5. **La página del nivel muestra doce tarjetas a la vez,** sin decir cuál importa ahora.

## 2. Lo que se propone

**Una sola ruta.** La entrada al producto es aprender, y el juez está dentro de cada paso. Cada unidad es una idea:

1. **La lección:** unos minutos, predices antes de ver qué pasa.
2. **El nivel:** el mismo problema en una empresa inventada, con su caso, calificado por el juez.
3. **La caída real,** cuando la hay: la lección del incidente y el incidente. Es el cierre de la unidad, porque usa
   lo que se acaba de aprender.

Esto no es educación en lugar del juez. F encontró que la explicación sola se desploma y la práctica verificada
cobra. La lección engancha; el juez es lo que vale; la caída real es el clímax y lo que se comparte.

## 3. Las unidades

Todo el contenido existe. La lección de GitHub 2026, la última que faltaba, es la 14 (H66).

| # | Idea | Lección | Nivel | Caída real |
|---|---|---|---|---|
| 1 | Capacidad | 1 · ¿Por qué se cae una API? | 1 | |
| 2 | Caché | 2 · ¿Qué hace una cache? | 2 | |
| 3 | Reintentos | 3 · ¿Por qué la caída no termina con el pico? | 3 | Lección 11 y Square 2017 |
| 4 | Colas | 4 · ¿Para qué sirve una cola? | 4 | |
| 5 | Decir que no | 5 · ¿Por qué ayuda decir que no? | 5 | |
| 6 | Dependencias | 6 · ¿Por qué una dependencia lenta tumba todo? | 6 | |
| 7 | Autoescalado | 7 · ¿Por qué el autoescalado llega tarde? | 7 | Lección 13 y Slack 2021; lección 14 y GitHub 2026 (escala y reintentos) |
| 8 | Balanceo | 8 · ¿Qué decide un balanceador? | 8 | Lección 12 y Heroku 2013 |
| 9 | Colas que crecen | 9 · ¿Por qué se llena una cola? | 9 | |
| 10 | Todo junto | 10 · ¿Por qué un incidente tiene más de una causa? | 10 | |
| Final | La ronda de diseño | | | Los tres retos y las propuestas de IA (H106, H108) |

Square va en la unidad 3 porque su lección es reintentos sin espera. Heroku va en la 8 porque es un router que
reparte mal. Slack y GitHub van en la 7: los dos son capacidad que no llegó a tiempo, y GitHub suma reintentos (unidad
3). Los retos van al final, como la ronda de diseño de una entrevista.

GitHub 2018 (H109) va en la unidad 17, la última: la base principal quedó al otro lado del país y las réplicas no
alcanzaron en el pico. Usa las zonas (unidad 11), las réplicas (unidad 14) y las regiones (unidad 17). Todavía no
tiene lección propia.

## 4. Cómo se ve

- **El inicio, con sesión: "Tu ruta".** Arriba, una tarjeta grande con el siguiente paso: una lección o un ejercicio.
  Debajo, las unidades con su avance: la lección vista, el nivel con sus estrellas, la caída real resuelta.
- **La tabla pasa a "Ejercicios"** (`/ejercicios` en el menú, `/<idioma>/exercises`). Es para quien solo quiere
  practicar o preparar una entrevista. Un enlace viejo con filtros (`/es?kind=incident`) sigue abriendo la tabla.
- **El menú:** "Ruta" y "Ejercicios". Lab y El modelo pasan al pie de página: son la parte de credibilidad, no el
  recorrido. *Cambio del 2026-12-08 (H91), pedido por Diego:* toda página que se puede abrir sola va en el menú: "Ruta",
  "Lecciones", "Ejercicios", "Lab" y "El modelo". La ruta sigue primero. El landing enlaza las mismas cuatro páginas en
  su propia barra.
- **El landing:** el botón principal es "Empieza por la primera lección". La lección se ve sin cuenta; la cuenta se pide
  para jugar el nivel, como hoy.
- **La lección:** al final, además de "Ahora prueba el nivel", vuelve a la ruta. Una lección vista queda marcada en
  este navegador.
- **El nivel:** arriba, "Antes: la lección" con su título. Al pasar, el botón "Siguiente" lleva al siguiente paso de
  la ruta, que puede ser una caída real o la lección de la unidad siguiente.
- **La caída real:** dice qué lecciones conviene ver antes. A quien llega desde un clip le ofrece la lección del
  incidente sin bloquearle el ejercicio.
- **La página del nivel, ordenada:** primero el caso, la guía, el veredicto y el quiebre. Lo demás va plegado.
  *Cambio del 2026-12-09 (H97), pedido por Diego:* "← Tu ruta" va en una línea arriba del título, junto al número
  del nivel, y el título empieza donde empieza el lienzo. En pantalla ancha la columna derecha se queda a la vista
  bajo la barra y se desplaza sola, así que no alarga la página ni deja un hueco al lado del lienzo. "Más
  herramientas" muestra una herramienta a la vez, en pestañas: Comparar, Compartir, Revisión y Archivo. El nivel del
  estudio E-12 queda como estaba.
- **El marco ancho, en todo el sitio** (*cambio del 2026-12-09, H98, pedido por Diego:* "reestructura todo usando
  como referencia este estilo"): cada página de la app ocupa hasta 1760 px, igual que la barra y el pie. Arriba va un
  título grande. Debajo, una columna principal y, a su lado, una columna que se queda a la vista y se desplaza sola. En
  la ruta, esa columna lleva el siguiente paso, el avance por tipo de paso y los otros órdenes. En los ejercicios lleva
  el siguiente ejercicio, el avance y los filtros. En las lecciones, la primera lección sin ver y el avance. En el
  Lab, el modelo y la privacidad lleva las secciones de la página, con la que se está leyendo marcada; en el Lab,
  cada experimento lleva su veredicto. En el modelo y la privacidad cada sección es una tarjeta, en dos columnas. En
  un teléfono hay una sola columna. La página de presentación para visitantes y el estudio E-12 no cambian.
  *Cambio del 2026-12-09 (H99), pedido por Diego:* "estas vistas te faltaron", con el caso de un nivel. El caso que
  abre cada ejercicio toma el ancho del nivel: las partes de la historia son tarjetas, dos lado a lado si caben, y al
  lado va la columna que se queda a la vista, con tu papel primero, luego lo que pasó en orden, lo que simplifica el
  modelo y la fuente. El botón para empezar queda abajo en la pantalla. Una corrida compartida toma la columna lateral
  del nivel, y una dirección que no existe tiene su propia página, en el marco del sitio y en su idioma.
  *Cambio del 2026-12-09 (H100), pedido por Diego:* entrar, crear cuenta y la página que no existe se veían
  provisionales al lado de la presentación. Ahora llevan su estilo: un título grande que termina en la letra cursiva,
  una maqueta isométrica de dibujo que se mueve y la tarjeta del formulario flotando. Al crear cuenta, la maqueta cuenta
  el nivel 1: el API se llena, sube una segunda instancia y la carga aguanta. La página que no existe muestra una
  calle que termina en una barrera, antes de un lote vacío con el "404" encima.
  *Cambio del 2026-12-09 (H101), pedido por Diego:* la animación de entrar se veía mucho mejor que la escena 3D de la
  presentación. La maqueta de la presentación ahora se dibuja con el mismo kit isométrico, y sigue el mismo relato con
  el scroll y las mismas cifras de las corridas del nivel 1: llega el tráfico, la cola se llena y rechaza, sube una
  segunda instancia y la carga aguanta. Las solicitudes siguen moviéndose aunque la página esté quieta, y al llegar la
  maqueta se arma. La escena 3D y React Three Fiber salen de la presentación; las vistas del producto no cambian.
  *Cambio del 2026-12-10 (H102), pedido por Diego:* sin cuenta se abre una muestra, uno de cada tipo: las lecciones 1
  y 11, el nivel 1, Square 2017, el reto 1 y la plantilla del monolito. El resto muestra una puerta dibujada con la
  forma de entrar ([09](09-jugar-sin-cuenta.md), sección 8). La ruta no cambia: empieza por lo abierto.

## 5. E-12 sigue, con una pregunta más

Salida 1, elegida por Diego el 2026-12-07:

- Al empezar, la sesión pregunta: "¿Habías usado Ductila antes de hoy, sus lecciones o sus ejercicios?".
- Quien diga que sí hace la sesión completa, pero queda fuera de los criterios, como hoy quien vio la ciudad en 2D
  por falta de WebGL. El reporte dice cuántas quedaron fuera por eso.
- La versión se sigue asignando por estrato, contando solo las sesiones que entran en el análisis.
- E-12 tenía 0 sesiones, así que cambiar el protocolo ahora no rompe ningún dato. Los umbrales no cambian.
- El nivel del estudio y la ciudad de la lección 1 siguen congelados.

Con esto, las lecciones se enlazan desde el sitio desde ya.

## 6. Lo que no cambia

- Los escenarios, el motor y el juez.
- El sitio sigue sin indexar (`ALLOW_INDEXING` apagado).
- El nivel del estudio E-12 no muestra la ruta, ni el caso, ni los enlaces nuevos.
- Jugar un nivel sigue pidiendo cuenta. Jugar sin cuenta es otra decisión, todavía abierta.

## 7. Orden de trabajo

1. E-12 con la pregunta; las lecciones enlazadas.
2. La ruta: las unidades en un archivo, la página "Tu ruta", la tabla en `/exercises`, el menú, y los enlaces entre
   lección, nivel e incidente.
3. El landing lleva a la primera lección.
4. La página del nivel ordenada.
5. La lección de GitHub 2026.

Los puntos 1 a 3 van juntos, para que Diego vea la ruta completa antes de decidir. Si no lo convence, no se fusiona.

## 8. Cómo se sabe si funciona

Sin gente todavía, no hay datos. Cuando lleguen visitas desde los clips ([E-15](experiments/E-15-clips-de-caidas.md)),
se miran tres cosas con lo que ya se cuenta: cuántas cuentas nuevas resuelven el nivel 1, cuántas llegan a la
primera caída real, y si quien llega a un incidente desde un clip abre su lección.
