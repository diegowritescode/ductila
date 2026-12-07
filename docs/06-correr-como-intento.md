# 06 · Correr como intento: criterios, puntaje, quiebre y animaciones

- **Estado:** propuesta, 2026-12-05; Diego decidió las preguntas 3 a 6 ese día (sección 7), y las 1 y 2 el mismo
  día, después de la investigación de mercado ([07](07-rumbo.md)). No hay código de esto todavía.
- **Pidió:** Diego, el 2026-12-05: que cada "Correr" sea un intento, que un diseño que falla muestre dónde
  se quiebra y cómo se propaga (rotura, explosión, en 2D y en 3D), un puntaje que mire si la solución es
  buena y no solo si pasa, y una biblioteca de ejercicios de arquitectura, "como un HackerRank o un
  LeetCode".
- **Propone:** Claude. **Decide:** Diego (sección 7).
- **Contexto:** Ductila está en desarrollo, nadie la conoce todavía, y se puede cambiar lo que haga falta.

## 1. Lo que ya existe

Los niveles ya se califican como en LeetCode: por lo que hace el diseño al correr, no por su forma. Cada
escenario ([`packages/scenarios/src/schema.ts`](../packages/scenarios/src/schema.ts)) tiene:

| Parte | Qué pide | Ejemplo |
|---|---|---|
| `objective` | % de solicitudes atendidas (en hasta cuatro tramos de tiempo), p99 máximo, rechazos máximos en un componente | Nivel 1: 99 % atendidas con p99 menor a 100 ms |
| `robustness` | Aguantar en N de M variaciones (otras semillas) | Nivel 10: 8 de 10 |
| `constraints` | Componentes bloqueados, tipos permitidos, máximo de componentes, tope de capacidad por componente ("para que agregar servidores no baste") | Nivel 10: la base de datos y el servicio de correos no se tocan |
| `solution` | Una solución de referencia, como cambios sobre el diseño inicial. Nunca se muestra | |

Quien borra todo y arma otro diseño que cumple, pasa. Es lo correcto, y conviene decirlo en la página: lo
que se prueba es el comportamiento.

Además:

- **Revisión del diseño** ([`findings.ts`](../packages/report/src/findings.ts)): 17 hallazgos que salen de leer
  el diseño sin correrlo, con sus cifras. Por ejemplo: sobrecarga en el pico, reintentos sin espera, timeout
  más corto que el trabajo, una cola que crece, un punto único de falla.
- **Sensibilidad** ([`sensitivity.ts`](../packages/report/src/sensitivity.ts)): correr el mismo diseño con más
  tráfico o con servicios más lentos.
- **Estrellas:** hoy dependen solo de las pistas usadas ([ADR-024](adr/ADR-024-level-flow-and-stars.md)).
- **Lo que el motor guarda de cada corrida:** cada 100 ms, por componente: ocupados, en cola, servidores,
  recibidas y rechazadas. Al final, por componente: totales, incluido el trabajo que terminó cuando quien
  llamaba ya se había ido. Los timeouts y reintentos no se guardan cada 100 ms, solo como totales.

## 2. Competencia, revisada el 2026-12-05

El análisis del 2026-12-01 ([02](02-analisis-pros-contras.md)) decía que nadie califica un diseño
corriéndolo. Hoy eso no es cierto:

| Producto | Qué hace | Fuente |
|---|---|---|
| **Breakscale** | "Build a system, load it until it breaks, and watch why." Simulación de eventos discretos en el navegador. 24 ejemplos y 18 retos con criterio de aprobación (tres corridas fijas de tráfico). Marca reintentos, pérdidas y colas llenas, y muestra tormentas de reintentos. Licencia MIT, unas 2.600 estrellas en GitHub. | [repositorio](https://github.com/xevrion/breakscale) |
| **HLD Design Simulator** | Simulación determinista; una revisión por reglas en 12 criterios; la solución de referencia se abre después de un intento. 10 retos. Proyecto pequeño. | [repositorio](https://github.com/Parker023/hld-design-simulator) |
| **SystemSim** | 35 problemas, modo entrevista con tiempo, simulación de tráfico animada. | [repositorio](https://github.com/Yash121l/system-design-simulator) |
| **HLDArena** | Según los resultados de búsqueda: 110 preguntas, 60 s de simulación, nota 60 % texto y 40 % simulación. La página daba 404 al revisarla; no confirmado. | [sitio](https://hldarena.vercel.app/) |
| **Codemia** | Más de 120 problemas, dibujo y comentarios de una IA. Sin simulación, según las fuentes. | [reseña](https://reactjava.substack.com/p/is-codemiaio-a-good-place-for-system) |

**Lo que cambia:** "calificar corriendo el diseño" ya no diferencia a Ductila, y Breakscale, gratis y
abierto, se acerca mucho. Lo que Ductila tiene y estos no muestran:

1. **Determinismo y replay versionado** ([ADR-008](adr/ADR-008-replay-y-versionado.md)): el mismo intento da
   siempre el mismo resultado, y se puede compartir y volver a ver. Hace justo un puntaje.
2. **Robustez:** pasar en N de M variaciones, no en una corrida con suerte.
3. **Lecciones atadas al motor** y **incidentes reales** (Square, Heroku, Slack) como ejercicios.
4. **La maqueta y el 2D de la misma corrida:** identidad visual.
5. **Español primero.**

La explicación del quiebre (sección 4) compite de frente con el "watch why" de Breakscale: tiene que ser
mejor que marcar colas llenas.

## 3. Cada "Correr" es un intento

- **Intento numerado y guardado:** el diseño, el resultado y una frase. Por ejemplo, "Intento 3: no aguantó.
  Pagos se saturó en el segundo 12". Una lista de intentos en el nivel, y volver a cualquiera.
- **Veredicto en tres capas:**
  1. **Pasa o no pasa:** los criterios de la sección 1. Son las "pruebas".
  2. **Qué tan buena es:**
     - *Costo:* la capacidad que usa el diseño frente a la referencia, por ejemplo "usa 1,8 veces la
       capacidad de la referencia".
     - *Margen:* cuánto tráfico extra aguanta antes de caer, con la sensibilidad que ya existe. Por ejemplo,
       "aguanta 1,4 veces el tráfico; la referencia, 1,3".
  3. **Lo que sobra:** componentes por los que no pasa tráfico, y capacidad que nunca se usa (menos del
     10 % en el pico). Como hallazgos nuevos de la revisión.
- **Un diseño distinto de la referencia no pierde puntos por ser distinto:** se mira el resultado, el
  costo y el margen, nunca la forma.

## 4. El punto de quiebre

Con lo que el motor ya guarda se puede encontrar, para cada corrida que falla:

- **El origen:** el primer componente que queda saturado con una cola que crece, o que empieza a rechazar,
  y en qué segundo.
- **La propagación:** los componentes que dependen de él y se degradan después, en orden de tiempo,
  siguiendo las conexiones.
- **La causa,** como código con cifras, igual que los hallazgos: saturación, cola llena, dependencia lenta o
  caída, tormenta de reintentos.

Para la propagación, el motor tiene que guardar los timeouts y reintentos cada 100 ms, no solo como
totales. Es un cambio del motor: nueva versión y pruebas doradas ([ADR-010](adr/ADR-010-pruebas-doradas.md)).
Lo demás sale del reporte, sin tocar el motor.

En pantalla: un marcador de "quiebre" en la línea de tiempo y una frase. Por ejemplo, "Pagos se saturó en el
segundo 12. Desde ahí Pedidos esperó y reintentó, y la entrada empezó a rechazar en el segundo 15".

**Cuándo cuenta una saturación** (agregado el 2026-12-06, H60). Un servidor que atiende una solicitud a la vez
se llena un momento cada vez que llegan dos seguidas, aunque le sobre capacidad. Con la regla de medio segundo,
el incidente de Heroku marcaba un dyno lleno en el segundo 0,9 y a los demás poco después. La tarjeta contaba una
cascada que no existió, y la maqueta derrumbaba todos los dynos desde el primer segundo. Ahora una saturación
cuenta si se sostiene **3 segundos** desde que empieza. También cuenta, desde su inicio, si antes termina
rechazando o si dura hasta el final de la corrida. Una fila que se vacía antes no es un quiebre. Así:

- **Heroku** no tiene punto de quiebre. Nada se rompe ni falla: solo la latencia de la solicitud más lenta de cada
  cien pasa el límite. No hay tarjeta, y el intento dice "no cumple la meta".
- **El acortador de URLs** se rompe en el segundo 15, cuando llega el tráfico viral, y no en el 11.
- **La tormenta de reintentos** (prueba del reporte) nombra a la API por sus llamadas que vencen, desde el
  segundo 21. Antes la nombraba por llenarse un segundo.

Los demás ejercicios dan el mismo origen y la misma propagación. Arreglado en el mismo cambio: una llamada que
venció en un momento tranquilo, mucho antes del origen, ya no oculta las que vencen en la cascada.

## 5. Animaciones de rotura, en 2D y en 3D

Todas salen de las muestras de la corrida y de la semilla, sin motor de física ([ADR-014](adr/ADR-014-vistas-isometrica-y-2d.md)):
un replay se ve igual. En orden:

1. **Tensión:** las ventanas pasan a rojo, la barra de uso sube y aparecen grietas (ya existe).
2. **Quiebre:**
   - *3D:* la pieza de origen se sacude, se abre y se derrumba (pisos que caen, escombros con semilla).
   - *2D:* la caja tiembla y late en rojo.
3. **Cascada:** una onda viaja por los puentes o las flechas hacia quien depende del origen, en el orden de
   la sección 4. Cada pieza que alcanza se agrieta.
4. **Al terminar el intento:** una repetición corta del quiebre, de 3 a 4 s, con la cámara yendo al
   origen. Se puede saltar.

Con movimiento reducido: sin sacudidas ni escombros, solo color, marcador y frase. ADR-014 pedía un "modo
limpio sin escombros ni humo". Cuánto espectáculo poner es una decisión (sección 7).

## 6. La biblioteca de ejercicios

Hoy hay 21 escenarios: 10 niveles, 3 desafíos, 3 incidentes y 5 plantillas, más 13 lecciones. Una página tipo
lista de problemas de LeetCode:

- filtros por concepto, dificultad y tipo;
- por ejercicio: resuelto o no, estrellas e intentos;
- su lección al lado, cuando la tiene.

Reemplazaría el tablero de niveles actual.

## 7. Decisiones para Diego

1. **Rumbo.** *Decidido:* el juez de arquitectura en español, con inglés desde el inicio ([07](07-rumbo.md)).
   Calificar candidatos para contratar (Assess) sigue fuera: está regulado ([04](04-modelo-negocio.md)).
2. **Frente a Breakscale.** *Decidido:* el español nativo, las caídas reales contadas como un caso completo, y "el
   diseño más simple que aguanta". Los puntos 1, 2 y 4 de la sección 2 quedan como requisitos internos, no como
   mensaje ([07](07-rumbo.md), sección 2).
3. **Estrellas.** *Decidido:* por calidad. Una por pasar, otra por un costo cercano al de la referencia y otra
   por el margen. Las pistas se muestran aparte ("sin pistas"). Cambia ADR-024.
4. **Costo.** *Decidido:* unidades de capacidad, instancias × concurrencia con un peso por tipo de
   componente. Nada de dólares inventados: el motor no sabe precios.
5. **Espectáculo.** *Decidido:* derrumbe claro. La pieza de origen se sacude, se agrieta y se derrumba, con
   pisos que caen y escombros, y una onda recorre la cascada. Sin explosión ni humo, para que se siga leyendo
   dónde empezó.
6. **E-12.** *Decidido:* el nivel dentro del estudio queda congelado como hoy, igual que con la isométrica en
   #67. Diego puede reclutar cuando quiera.

## 8. Orden propuesto, por partes

> Reemplazado el 2026-12-05 por el orden de [07](07-rumbo.md), sección 4: los intentos guardados van antes que las
> animaciones, y entran el caso y la lista de espera.

1. Punto de quiebre en el reporte, y su marcador y frase en la línea de tiempo.
2. Animaciones de quiebre y cascada en 3D y en 2D. Antes, el cambio del motor para la propagación.
3. Intentos guardados y el veredicto con costo y margen; estrellas nuevas si se decide.
4. La biblioteca de ejercicios.

Cada parte es un PR que se puede probar en el sitio antes de la siguiente.
