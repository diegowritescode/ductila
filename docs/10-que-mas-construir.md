# 10 · Qué más construir

- **Estado:** decidido el 2026-12-07: Diego aprobó el orden de la sección 6 ("si, ese orden"). El punto 1, el teléfono,
  está en H70. El punto 2 está en H71 (el diagnóstico con
  números, idea 1) y H72 (las reglas ligadas al quiebre y cuatro reglas nuevas, idea 2). Pregunta 2: Diego dijo que
  sí a mostrar la referencia después de resolver; la idea 4 está en H73 y "¿hasta dónde aguanta?" (idea 5) en H74. Pregunta 3: Diego dijo que se puede saltar; el
  punto 4, predecir antes de correr (idea 7), está en H75. El punto 5 empezó con la unidad de disponibilidad (idea
  9) en H76: la lección 15 y el nivel 11, sin caída real todavía. Siguió con la idea 10 en H77: el límite de
  conexiones de la base, con la lección 16 y el nivel 12. Después, las cartas muertas en H78, con la lección 17 y el
  nivel 13: Diego eligió hacerlas aunque pedían el motor 0.9.2, que solo cuenta los mensajes perdidos y las
  reentregas por muestra. Las pausas (GC) quedaron descartadas: con los cupos compartidos del modelo, una pausa solo
  pide más capacidad. Siguieron las réplicas de lectura en H79, con la lección 18 y el nivel 14, que el motor ya
  simulaba y nadie enseñaba; de paso, lo que da un nivel (el tiempo de servicio, la contención de la base, la
  proporción de lecturas) se rechaza al cambiarlo en todos los componentes. Lo que quedaba de la idea 10 no encaja
  en el motor de hoy (el bulkhead pide llamadas opcionales; la CDN, que el nivel fije su tasa de aciertos), y Diego
  eligió el 2026-12-08 pasar al punto 6: el juez dejó de aceptar quitar llamadas (H80), y la auditoría de escenarios
  está en H81, con la página interna en H82. El 2026-12-08 Diego pidió un bloque grande sobre varios puntos, que
  Claude fusiona y despliega por partes: el punto 7 empezó con el motor 0.10.0 en H83 (llamada opcional, efectos
  dobles con clave de idempotencia, health checks y tiempo de red), su interfaz en H84 (el inspector, el lienzo y dos reglas de revisión), y la degradación en H85, con la lección 19 y el nivel 15. Al diseñar el cobro doble apareció un hueco del juez: cambiar una llamada a asíncrona pasaba 19 de 21 ejercicios; se cerró en H86 (`callNotWaited`). El cobro doble está en H87, con la lección 20 y el nivel 16, y la región aislada en H88, con la lección 21 y el nivel 17: con eso, el punto 7 tiene sus tres niveles. El punto 8 empezó el 2026-12-16 con la idea 13 en H106: el tipo "Propuesta de IA" y la primera, "El checkout a prueba de fallos". Al diseñar la segunda apareció otro hueco del juez: una cola que bota mensajes no hace fallar la solicitud, y los niveles 4 y 10 pasaban con una cola de un mensaje; se cerró en H107 (`maxDropped`, `maxBacklog`, `cacheInFront`). La segunda, "¿Dónde va mi pedido?", está en H108. De la higiene, borrar la cuenta (idea 24) está en H89, y la comparación del motor con las fórmulas de teoría de colas (idea 23), como una sección del Lab, en H90. Pregunta 5: Diego eligió
  GitHub 2018 el 2026-12-18; el ejercicio, "43 segundos", está en H109, con la investigación en
  [research/incidents/github-2018.md](research/incidents/github-2018.md), y todavía no tiene lección propia.
- **Pidió:** Diego, el 2026-12-07: analizar todo lo que hay y la visión, y evaluar qué más se le puede meter al
  producto que agregue valor. "Tenemos tiempo, no hay afán, me gustaría hacer un buen producto."
- **Base:** [F](research/F-mercado-y-diferenciacion.md) (mercado), [07](07-rumbo.md) (rumbo), [08](08-ruta.md) (ruta),
  [09](09-jugar-sin-cuenta.md) (jugar sin cuenta), la visión original ([01](01-producto-completo.md),
  [04](04-modelo-negocio.md), [05](05-mvp.md)) comparada con lo construido, una revisión del motor y del contenido, y
  una prueba de un ejercicio en un teléfono. Todo con el código de `ae9f638`.
- **Propone:** Claude. **Decide:** Diego.

## 1. En corto

El núcleo está: la ruta, 14 lecciones, 17 ejercicios con su caso, el juez con estrellas por calidad, el quiebre con
su animación y el juego sin cuenta. Lo que más valor agrega ahora no es más espectáculo. Son cinco cosas:

1. **Que el juez diga por qué falló, con números.** Hoy dice dónde y cuándo se rompió, no por qué. Es la queja más
   repetida de quien aprende con un simulador (F) y donde Breakscale falla.
2. **Que se pueda saber si alguien entendió.** Una IA pasó los 16 ejercicios al primer intento (E-14). Pasar no
   prueba nada.
3. **Un banco más ancho.** La disponibilidad no tiene ni un ejercicio. Seis cosas que el motor ya simula no las
   enseña nadie. Hay 4 caídas reales, y son el contenido estrella.
4. **El teléfono.** Quien llegue de un clip abre el ejercicio en el teléfono, y ahí se juega mal.
5. **Algo que se comparta.** La difusión es lo que les falta a todos los competidores, no las funciones (F).

Una advertencia de F que sigue en pie: a los competidores no les faltan funciones, les faltan usuarios. Por eso
cada idea de abajo se mide por si enseña mejor, si trae o retiene gente, o si se puede cobrar. Una función que no
hace ninguna de las tres no entra.

## 2. Cómo se evalúa cada idea

| Criterio | Pregunta |
|---|---|
| Aprendizaje | ¿Quien la usa entiende algo que antes no? ¿Se puede medir? |
| Difusión | ¿Trae gente nueva o hace que vuelva? |
| Cobro | ¿Es parte de lo que se pagaría (F: la práctica verificada, el banco completo, el historial, la explicación)? |
| Costo | En PR de tamaño normal, para una persona con Claude |
| Riesgo | Qué puede salir mal o qué decisión anterior toca |

## 3. Lo que hay y lo que falta, según la revisión

**Lo que funciona bien:** el motor determinista (versión 0.9.1, congelado por versión), con reintentos, backoff,
jitter, presupuesto de reintentos, cortacircuitos, bulkheads, autoescalado, réplicas de lectura, límite de
conexiones, colas con mensajes venenosos y cartas muertas, y fallas por componente, por zona y por partición. El
juez, con N de M variaciones, costo frente a la referencia y margen. Los dos idiomas.

**Lo que falta en el juez:**

- El quiebre dice dónde y cuándo. El porqué está en 17 reglas de revisión, pero esas reglas están plegadas en "Más
  herramientas", no miran la corrida que falló y nadie las ve. Las pistas son texto fijo.
- La solución de referencia nunca se muestra, ni después de resolver (`packages/scenarios`, "Never shown to the
  player"). Al pasar se ve el costo y el margen frente a ella, pero no cómo es.
- La latencia solo existe para la corrida entera. Un derrumbe lento, que sigue atendiendo pero tarde, no se ve en
  el tiempo.

**Lo que falta en el contenido:**

| Tema | Ejercicios | Lecciones |
|---|---|---|
| Disponibilidad | 0 | 0 |
| Dependencias | 1 | 1 |
| Admisión | 2 | 1 |
| Reintentos (el más denso) | 6 | 3 |

El motor ya simula y nadie enseña: el bulkhead, las réplicas de lectura, el límite de conexiones de la base (con la
contención de la ley de escalabilidad universal), las cartas muertas y los mensajes venenosos, las pausas de GC, y
las fallas de zona y de partición (solo están en el sandbox). La CDN se permite en un reto, pero su referencia usa
una cache.

**Lo que el motor no simula y aparece en entrevistas y caídas reales** (de la revisión, con su costo aproximado):

| Falta | Costo en el motor de hoy |
|---|---|
| Una llamada que puede fallar sin tumbar el pedido (degradación, respuesta de respaldo) | Bajo |
| Que el balanceador deje de mandar a un destino caído (health checks) | Bajo |
| Contar efectos dobles cuando se reintenta algo no idempotente (el cobro doble) | Bajo |
| Latencia de red entre componentes y entre zonas | Bajo |
| p99 por ventana de tiempo | Bajo |
| Llamadas en paralelo (fan-out) | Medio |
| Prioridades al rechazar y límites por cliente | Medio |
| Claves calientes y particiones | Medio |
| Estampida en la cache, retraso de réplicas | Medio, como aproximación |
| Consistencia real, invalidación de cache, consenso | Otro tipo de modelo |

**En el teléfono** (iPhone 13, Square 2017): el caso se lee bien. Al empezar, la primera pantalla es el aviso de
medición, los botones y la barra de componentes. El lienzo queda abajo, con las cajas a una letra diminuta, y la
guía aparece después del lienzo y de la gráfica. Se puede jugar, pero cuesta. [05](05-mvp.md) dejó fuera editar en
el teléfono a propósito; con los clips, ese supuesto cambió.

## 4. Las ideas

### 4.1 Que el juez explique el porqué

**1. El diagnóstico con números.** Bajo el veredicto de una corrida que falla, una frase con cifras de esa
corrida. Por ejemplo, con cifras inventadas: "A la base le llegan 2.000 llamadas por segundo y atiende unas 500
(4 copias, una llamada a la vez, 8 ms cada una). De las que llegan, 1.500 son reintentos." Sale de las muestras que ya existen: lo que llega a
cada componente, lo que puede atender (copias × concurrencia ÷ tiempo de servicio), el uso, y cuánto multiplican
los reintentos. Señala la perilla que importa sin dar la respuesta.
*Aprendizaje: alto, es la promesa central. Cobro: F pone la explicación entre lo que se paga. Costo: 2 PR (el
cálculo en `packages/report`, con pruebas por ejercicio; la tarjeta). Riesgo: una frase equivocada en un caso
raro; se prueba contra los 17 ejercicios.*

**2. Las reglas de revisión ligadas a la corrida.** Si una regla toca el componente donde empezó el quiebre (por
ejemplo, reintentos sin backoff en la llamada que lo llenó), sale junto al quiebre y no plegada. Las demás siguen
en "Más herramientas". Faltan reglas obvias: backoff sin jitter, dependencia externa sin bulkhead ni
cortacircuitos, base en una sola zona, cola que entrega una sola vez a un consumidor que falla.
*Aprendizaje: medio. Costo: 1 PR.*

**3. La latencia en el tiempo.** El p99 por ventana en la gráfica, para que un derrumbe lento se vea. Cambia lo
que entrega el motor: es una versión nueva, con su archivo congelado.
*Aprendizaje: medio. Costo: 1 o 2 PR.*

### 4.2 Después de pasar

**4. La referencia, después de pasar.** "Así lo resolvimos": la referencia al lado del diseño del jugador, con el
costo y el margen de las dos, en la comparación que ya existe. Solo aparece después de resolver.
*Aprendizaje: alto, sobre todo si el jugador pasó con un diseño caro. Costo: 1 PR. Riesgo: cambia una regla del
esquema ("nunca se muestra"); las referencias circularían, pero el juez corre el diseño igual. Decide Diego.*

**5. ¿Hasta dónde aguanta?** Después de pasar, un botón sube el tráfico hasta que el diseño se rompe y dice dónde
y con cuánto. Hace visible el margen, que hoy es un número, y enseña cuál es el siguiente cuello de botella.
*Aprendizaje: alto. Difusión: es un buen clip. Costo: 1 o 2 PR.*

**6. Cómo lo resolvieron otros.** "Tu diseño es más simple que el de 7 de cada 10 que lo resolvieron." Los datos ya
están en el servidor (el costo y la calificación de cada cuenta). Necesita unas 30 personas por ejercicio para no
mentir, así que va después.
*Difusión y cobro: medios. Costo: 1 PR.*

### 4.3 Saber si se entendió

**7. Predecir antes de correr.** Como en las lecciones, pero en el ejercicio: antes de la primera corrida del
jugador, "¿dónde crees que se rompe ahora?", con los componentes del diseño como opciones. Después de correr, se
compara. Obliga a pensar antes de probar al azar, y deja una medida de comprensión que una IA no falsea igual.
*Aprendizaje: alto. Le sirve a E-14. Costo: 1 o 2 PR. Riesgo: que moleste; se puede saltar.*

**8. Explicar el arreglo.** Al resolver, una pregunta corta: "¿por qué funcionó?", con la causa entre tres
opciones. Acertar da una marca de "entendido" aparte de las estrellas.
*Aprendizaje: medio. Cobro: le da valor a un certificado (idea 18). Costo: 1 PR más las preguntas de cada
ejercicio.*

### 4.4 El banco

**9. La unidad de disponibilidad.** Zonas, partición, réplicas y punto único de falla. El motor ya lo simula y la
ruta no lo tiene. Una lección, un nivel con su caso y, si hay un postmortem que sirva, una caída real.
*Aprendizaje: alto, es un tema clásico de entrevista. Costo: 2 o 3 PR. Sin cambios en el motor.*

**10. Niveles para lo que el motor ya hace.** Uno por idea: el bulkhead (que una dependencia lenta no se lleve todo),
las cartas muertas, el límite de conexiones de la base, la CDN. Cada uno con su caso de empresa inventada.
*Aprendizaje: alto. Costo: 1 PR por nivel. Sin cambios en el motor.*

**11. El primer lote del motor.** Las cuatro faltas baratas de la sección 3: la llamada opcional con respaldo, los
health checks, el conteo de efectos dobles con la opción de clave de idempotencia, y la latencia entre zonas. Abren
temas nuevos: degradación elegante, el cobro doble de una pasarela de pagos (muy cercano en Latinoamérica) y la
caída de una región.
*Aprendizaje: alto. Costo: 2 o 3 PR (motor 0.10, archivo congelado, pruebas), y después el contenido.*

**12. Más caídas reales.** Candidatas con postmortem público que el modelo podría contar. Hay que verificar cada
fuente antes de escribir nada:
- Slack, 2022-02-22: una cache que perdió nodos y una estampida contra la base. Usa el calentamiento de cache que
  ya existe.
- GitHub, 2018-10-21: una partición corta entre centros de datos y una conmutación de la base que duró un día.
  Sirve para la unidad de disponibilidad.
- Cloudflare, 2019-07-02: una expresión regular que llevó la CPU al 100 % en todo el mundo. Un servicio que se
  vuelve lento de golpe.
- Pokémon GO, 2016: un lanzamiento con mucho más tráfico del estimado. Capacidad y autoescalado.
- Facebook, 2010-09-23: una configuración inválida que hizo que los clientes golpearan la base en bucle.

No encontré caídas de empresas latinoamericanas con postmortem técnico público; las que hubo (por ejemplo, tiendas
en el Día sin IVA) solo salieron en la prensa. Siguen sirviendo para los casos inventados de los niveles.
*Aprendizaje y difusión: altos. Costo: 2 PR por caída (escenario con caso, lección), más la investigación.*

**13. "La IA propuso esto."** Ejercicios cuyo diseño inicial es una respuesta típica de un asistente de IA, que se
ve bien y no aguanta. El jugador encuentra la falla y la arregla. Es solo contenido, y prueba el mensaje secundario
de F: "la IA dibuja, Ductila prueba".
*Aprendizaje: medio. Difusión: alta como tema. Costo: 1 PR por ejercicio.*

**14. Más retos de entrevista.** Hoy hay tres: acortador, feed y boletería. Faltan chat, pagos y notificaciones.
Pagos necesita la idea 11.
*Cobro: medio, es el uso de la entrevista. Costo: 1 PR por reto.*

**15. Una herramienta para escribir ejercicios.** Una página interna que carga un escenario y dice si cumple lo que
se exige (pasa con la referencia, falla si se ignora lo que enseña, las cifras del caso coinciden con la corrida)
y muestra las corridas. F dice que el banco es el cuello de botella; esto abarata cada ejercicio que venga.
*Costo: 2 PR. Valor indirecto y grande.*

### 4.5 El teléfono

**16. Jugar bien en el teléfono.** En pantalla angosta: la guía antes del lienzo, el lienzo más alto y con letra
legible, el panel de un componente como una hoja que sube desde abajo, "Correr" fijo abajo y el aviso de medición
más corto. Lo mínimo (el orden, el botón fijo, el aviso) cabe en 1 PR; el resto, en otro.
*Difusión: alta, porque ahí llegan los clips. Costo: 1 o 2 PR. Riesgo: el editor 2D con el dedo tiene límites; se
prueba en un teléfono real.*

### 4.6 Lo que se comparte

**17. La tarjeta de resultado.** Al pasar, una imagen para LinkedIn o WhatsApp con el ejercicio, las estrellas, y
"más simple que la referencia" cuando lo es. Usa lo que ya hace las imágenes de los replays.
*Difusión: media. Costo: 1 PR.*

**18. Reto a alguien.** Un enlace que dice "lo resolví con costo 12; ¿lo haces más simple?". Abre el ejercicio con
esa meta a la vista. Frontend Mentor creció porque su gente compartía soluciones (F).
*Difusión: alta si funciona. Costo: 1 PR.*

**19. La caída de la semana.** Un ejercicio destacado cada semana, y una caída real nueva pocos días después de una
grande con postmortem público. Es más un proceso que código.
*Difusión: alta. Costo: casi solo contenido.*

### 4.7 Cobro, solo cuando haya señal

**20. Planes y cobro.** Lo gratis y lo pago, la página de pago con el comerciante (Polar o Paddle) y los precios
por país. F: gratis las lecciones y el primer ejercicio de cada idea; pago el banco completo, el historial y la
explicación. Necesita la cuenta de comerciante, que es de Diego, y la señal de los experimentos 1 a 3.
*Costo: 2 o 3 PR.*

**21. El historial de intentos en la cuenta.** Hoy vive solo en el navegador. Sirve en varios dispositivos y es
parte de lo que se paga.
*Costo: 1 PR.*

**22. Un certificado o perfil público** con lo resuelto, para LinkedIn. En Latinoamérica pesa (Platzi lo usa). Sin
la idea 8 vale poco, porque una IA lo saca.
*Costo: 1 o 2 PR.*

### 4.8 Confianza

**23. Cómo sabemos que el motor no inventa.** Una página que compara el motor con las fórmulas de teoría de colas,
como hace Loadsketch. Le habla a quien tiene experiencia y desconfía.
*Costo: 1 PR.*

**24. Borrar mi cuenta.** Hoy se pide por correo, como dice la página de privacidad. Un botón que lo haga es lo
esperable y lo pide el espíritu de la Ley 1581.
*Costo: 1 PR.*

## 5. Lo que no recomiendo ahora

| Idea | Por qué no |
|---|---|
| Aula, equipos, colaboración en vivo | 07: segunda fase, cuando tres docentes la pidan. El experimento 5 no ha corrido |
| Validar arquitecturas reales, importar Terraform | Descartado en F y 07 |
| Calificar candidatos para contratar | Fuera por riesgo (03, 07) |
| Ranking o rating público | HLDArena lo tiene con 37 personas: no trae gente. Y alimenta el miedo a que el diseño se vuelva otro LeetCode |
| Un asistente de IA que califica | Nadie confía en la IA como juez (F); el valor es justo lo contrario |
| Más maqueta 3D | E-14 todavía no dice si ayuda a entender |
| Costo en dinero | 06 lo dejó en unidades de capacidad, sin precios inventados |
| Modo agregado, API, MCP, plugins | Sin demanda medida |

## 6. Recomendación: un orden

Cada punto es un PR o dos, que se prueba en el sitio antes del siguiente.

**Primero: el juez que enseña.**

1. El teléfono, lo mínimo (idea 16). Antes de los clips del 9 si Diego los publica ese día.
2. El diagnóstico con números y las reglas ligadas a la corrida (ideas 1 y 2).
3. La referencia después de pasar y "¿hasta dónde aguanta?" (ideas 4 y 5).
4. Predecir antes de correr (idea 7).

**Después: el banco, de forma continua.**

5. La unidad de disponibilidad (idea 9) y los niveles de lo que el motor ya hace (idea 10).
6. La herramienta para escribir ejercicios (idea 15).
7. El primer lote del motor (idea 11) y lo que abre: degradación, cobro doble, caída de una región.
8. Una caída real nueva al mes, verificada (idea 12), y alguno de "la IA propuso esto" (idea 13).

**En paralelo, lo que se comparte:** la tarjeta de resultado y el reto (ideas 17 y 18) cuando lleguen los primeros
datos de los clips.

**Solo con señal de pago:** planes, historial en la cuenta y certificado (ideas 20 a 22).

**Higiene, cuando haya un hueco:** borrar la cuenta y la página de validación (ideas 23 y 24).

Por qué este orden: lo primero mejora lo que ya existe para cada persona que llegue, y responde a las dos dudas
que más pesan (¿enseña?, ¿se entiende?). El banco es la defensa a largo plazo, pero un ejercicio más no sirve si el
juez no explica. El cobro espera a que alguien muestre que pagaría.

## 7. Qué decide Diego

1. ¿Este orden, otro, o solo algunas ideas?
2. ¿Se muestra la referencia después de pasar (idea 4)? Cambia la regla de que nunca se muestra.
3. ¿Predecir antes de correr se puede saltar, o es parte del ejercicio (idea 7)?
4. ¿El teléfono va antes del 9 (idea 16)?
5. ¿Qué caídas reales se investigan primero (idea 12)? *Respondida el 2026-12-18: GitHub 2018 (H109).*
