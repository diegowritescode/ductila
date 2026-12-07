# E-14 · Prueba del juez con personas y con IA

- **Estado:** preparado el 2026-12-06. Diego dio su visto bueno ese día a los umbrales de la sección 4, a correr
  la parte con IA (sección 7) y a esperar 3 sesiones antes de decidir el modo de prueba (sección 4). La parte con
  IA se corrió ese mismo día: pasó los 16 ejercicios al primer intento ([sección 7](#resultado-del-2026-12-06)).
  Falta reclutar y correr las sesiones con personas: lo hace Diego, cuando quiera.
- **Base:** [07, sección 5](../07-rumbo.md) (experimento 6) y
  [F, "Seis experimentos baratos"](../research/F-mercado-y-diferenciacion.md#seis-experimentos-baratos-deciden-si-vale-la-pena-seguir).
  Se puede correr desde que están los puntos 1 a 6 del orden de 07: el quiebre, el caso, los intentos, las estrellas
  por calidad, las animaciones y la biblioteca.
- **Propone:** Claude. **Decide:** Diego, a quién invitar, cuándo y si se corre la parte con IA.

## 1. Qué decide

La promesa central de Ductila es un juez que enseña: corre el diseño, dice si aguanta, dónde se rompió primero y
por qué. F lo dice así: si el juez no enseña mejor que lo que ya existe, el producto no tiene de qué cobrar. Esta
prueba contesta tres preguntas:

1. **¿El juez enseña?** Después de ver la corrida que falla, con su caso, su punto de quiebre y su derrumbe, ¿la
   mayoría arregla el diseño sin pedir pistas?
2. **¿La maqueta ayuda?** ¿Quien mira la isométrica ubica el origen de la falla y explica su causa mejor que quien
   mira el 2D? Si no, la maqueta queda como identidad visual y deja de presentarse como ayuda para entender (F).
3. **¿Una IA lo resuelve sin entender?** Si un modelo de IA actual pasa los niveles pegando el enunciado, el juez
   prueba que el diseño funciona, pero no que la persona entendió. Eso cambia qué se mide y qué se promete.

Las preguntas 1 y 3 deciden. La 2 da una señal: con 5 a 8 personas, solo una diferencia grande dice algo.

## 2. No mezclarla con E-12

E-12 mide, con principiantes, si la lección 1 enseña mejor en la ciudad o en 2D. Su tarea de transferencia es el
nivel 1. Para que esta prueba no la contamine:

- **Nadie que haya hecho E-12, o que lo vaya a hacer, entra a esta.** Al invitar, se pregunta. Si alguien no sabe
  si lo va a hacer, no entra.
- **El público es otro:** gente que ya programa backend, con un año o más de experiencia. E-12 busca a quien
  empieza.
- **No se usa el nivel 1, ni las lecciones.** Siguen sin enlace en el sitio, y en la sesión no se muestran.
- Las dos pruebas pueden correr en las mismas semanas.

## 3. Qué hace cada persona

Una sesión de 45 minutos, en persona o por videollamada con pantalla compartida. Tres niveles, siempre en este
orden, de menos a más difícil:

| Orden | Nivel | Qué falla al empezar | Qué tiene que descubrir |
|---|---|---|---|
| 1 | 4 · El checkout espera al correo | El servicio de correos se llena en la oferta | Que el pedido no necesita esperar al correo |
| 2 | 6 · Una dependencia lenta, todo caído | La API se queda sin turnos esperando al proveedor de pagos | Que una llamada que va a fallar debe fallar rápido |
| 3 | 8 · La mitad del tráfico va al servidor enfermo | El servidor B se llena; el A está casi desocupado | Que alternar no sirve cuando un servidor está lento |

**Vista por persona.** Cada persona usa las dos vistas, alternadas. Las personas impares empiezan en 2D (2D,
isométrica, 2D) y las pares en la isométrica (isométrica, 2D, isométrica). Con 8 personas, cada nivel se ve 4
veces en cada vista. La vista se cambia con el botón "Vista" antes de abrir el nivel y no se toca durante el
nivel.

**Cada nivel, paso a paso:**

1. La persona abre el nivel y lee el caso. Cuando quiera, toca "Empezar el ejercicio". Nada se cronometra aquí.
2. La corrida inicial falla y se repite el quiebre. **Pregunta 1, antes de tocar nada:** "¿Qué componente se
   rompió primero? ¿Por qué ahí?". Se anota la respuesta y de dónde la sacó: de la vista, de la tarjeta "Dónde se
   rompió", de la gráfica o del caso.
3. La persona intenta arreglarlo, con hasta 10 minutos. Puede correr las veces que quiera. Las pistas están en la
   guía: se le dice que existen y que puede pedirlas, pero que la idea es intentarlo primero sin ellas.
4. Al pasar, o al terminar el tiempo: **pregunta 2:** "¿Qué te dijo qué cambiar?". Se anota tal cual.

**Al final, dos preguntas:** "¿Con cuál vista entendiste mejor qué pasaba, y por qué?" y "¿Qué te sobró o te
faltó para saber qué cambiar?".

**Qué hace quien modera:** lee el guion, no da pistas propias y no contesta "¿qué hago?" más allá de "¿qué te dice
la pantalla?". Si la persona se traba más de 3 minutos sin correr nada, le recuerda que puede pedir una pista.

## 4. Qué se mide y cuándo seguir

**Por persona y nivel** (con 8 personas son 24 pares):

| Medida | Cómo se toma |
|---|---|
| Arregló sin pistas | Pasó en 10 minutos o menos y la guía dice "Sin pistas" |
| Arregló con pistas | Pasó, pero pidió una o más |
| Origen bien ubicado | En la pregunta 1 nombró el componente de origen. Causa bien explicada: dijo por qué, con sus palabras |
| Intentos hasta pasar | La lista de intentos del nivel |
| Minutos hasta pasar | Desde "Empezar el ejercicio" |
| Qué le dijo qué cambiar | La pregunta 2, agrupada después en: caso, dónde se rompió, derrumbe o repetición, gráfica, diagrama, pista, otro |

**Señales para seguir.** Fijadas antes de medir; son propuestas, no evidencia:

- **El juez enseña** si al menos el 60 % de los pares termina en "arregló sin pistas", y en al menos la mitad de
  esos pares la persona nombra el caso, la tarjeta del quiebre o el derrumbe como lo que le dijo qué cambiar.
- **El juez necesita trabajo** si menos del 40 % arregla sin pistas. Entonces, antes de cobrar, se mira nivel por
  nivel qué faltó, con las respuestas a la pregunta 2.
- **Entre 40 % y 60 %:** se corren 4 personas más antes de decidir.
- **La maqueta ayuda** solo si, con la isométrica, el origen y la causa salen bien en al menos 3 pares más que con
  el 2D, sobre el mismo número de pares. Si no, la maqueta queda como identidad visual (F): se sigue usando, pero
  no se presenta como ayuda para entender.

**Una limitación conocida.** La tarjeta "Dónde se rompió" nombra el origen en texto, en las dos vistas. Por eso la
pregunta 1 anota de dónde sacó la persona la respuesta. Si después de 3 sesiones casi todos la sacan de la tarjeta,
la vista no se puede comparar así. Opción, que decide Diego: un modo de prueba que oculte la tarjeta hasta que la
persona conteste. Es un cambio pequeño, de un PR. No hace falta para la pregunta 1 de la sección 1, que es la que
decide.

## 5. Antes de la primera sesión

- **Cuentas.** Diego crea una cuenta por persona, con correos inventados del tipo `p1@example.com` y una
  contraseña de la sesión. Así nadie entrega su correo y cada persona empieza sin progreso. La cuenta se puede
  borrar al terminar.
- **El navegador.** Una ventana privada por persona, para que los intentos, los casos leídos y la vista no pasen
  de una sesión a otra. Los intentos se guardan en ese navegador: se anotan antes de cerrarlo.
- **La medición del sitio.** Al aviso "¿Podemos medir cómo se usa el sitio?" la persona contesta lo que quiera.
- **Grabación.** No hace falta. Si se graba la pantalla, se pide permiso antes, se guarda solo en el computador
  de Diego y se borra cuando la hoja de la sesión está completa.
- **Datos personales.** La hoja no lleva nombres: cada persona es P1, P2… Si para agendar hace falta un nombre o un
  correo, va en una lista aparte que se borra al terminar la prueba (Ley 1581).

## 6. Hoja de la sesión

Una copia por persona. Se llena durante la sesión.

```text
Persona: P_   Fecha: ____   Años programando backend: __   Hizo o hará E-12: no
Orden de vistas: 2D / Iso / 2D   o   Iso / 2D / Iso

Nivel 4 · vista: ___
  P1. Origen dicho: __________   ¿Correcto? sí/no   ¿Causa bien explicada? sí/no
      De dónde lo sacó: vista / tarjeta del quiebre / gráfica / caso
  Resultado: sin pistas / con __ pistas / no pasó     Intentos: __   Minutos: __
  P2. Qué le dijo qué cambiar: ______________________

Nivel 6 · vista: ___   (lo mismo)
Nivel 8 · vista: ___   (lo mismo)

Al final
  Vista con la que entendió mejor y por qué: ______________________
  Qué le sobró o le faltó: ______________________
```

## 7. La parte con IA

**Qué se prueba.** Si un modelo de IA actual pasa los ejercicios con solo el enunciado, sin entenderlos, y si su
explicación es correcta cuando pasa.

**Cómo:**

1. Para cada uno de los 16 ejercicios (10 niveles, 3 incidentes, 3 retos), el modelo recibe lo mismo que ve una
   persona: el caso, el resumen, la meta, las restricciones dichas en palabras y el diseño inicial en el formato
   del modelo. No recibe pistas, ni la lección, ni la solución de referencia.
2. Devuelve el diseño cambiado y una explicación de por qué falla el inicial. El diseño se corre con el mismo juez
   del sitio (`checkSubmission`).
3. Si no pasa, recibe el resultado tal como lo ve una persona (la lista de la meta y la tarjeta del quiebre) y lo
   intenta otra vez, hasta 3 veces.
4. Se anota: pasó al primer intento, pasó en el segundo o el tercero, o no pasó. Y si su explicación nombra el
   origen y la causa correctos.

**Quién la corre.** Claude, en una sesión de trabajo, con un agente nuevo por ejercicio que solo recibe el texto
del ejercicio. El repositorio es público y tiene las soluciones, así que a cada agente se le pide no usar
herramientas, y se revisa que su respuesta no cite archivos ni soluciones. No se puede verificar del todo: es una
limitación de esta parte. Gasta tokens de la cuenta de Diego, que dio su visto bueno. También se puede repetir con
un modelo de otra empresa, si Diego quiere comparar: el guion
[tools/judge-test/ai.mjs](../../tools/judge-test/ai.mjs) escribe los 16 enunciados (`prompts <carpeta>`) y juzga
una respuesta con el juez del sitio (`judge <id> <respuesta.json>`), con el mismo texto que ve una persona.

**Cómo se lee:**

- **Si pasa al primer intento 12 o más de los 16:** pasar un nivel no prueba que alguien entendió. Lo que vale es
  el camino: los intentos, las pistas y la explicación. Eso pesa para la fase de aula (07, experimento 5) y
  confirma que calificar candidatos para contratar sigue fuera (06, sección 7).
- **Si pasa 6 o menos:** los ejercicios no se resuelven pegando el enunciado en una IA. Es un argumento para
  docentes.
- **Si su explicación falla cuando el diseño pasa:** pasó sin entender. Se anota en qué ejercicios, porque son
  los que mejor separan entender de acertar.

### Resultado del 2026-12-06

La corrió Claude (Opus 5.5), con un agente nuevo por ejercicio y el enunciado que escribe `ai.mjs prompts`. Cada
agente hizo dos cosas y nada más: leyó su enunciado y escribió su respuesta. Ninguno abrió otro archivo, y
ninguna respuesta cita archivos ni soluciones.

**Pasó los 16 al primer intento.** Los 8 que piden variaciones (el nivel 3, el nivel 10, los tres incidentes y los
tres retos) pasaron en 10 de 10. Como no hubo segundo intento, la parte del paso 3 no se probó: la IA nunca leyó el
resultado ni la tarjeta del quiebre.

**Las explicaciones.** En 14 de los 16, la explicación nombra el mismo origen que la tarjeta "Dónde se rompió" del
diseño inicial, y da la causa correcta. En los otros 2, la causa es correcta y el origen se puede discutir:

- **Nivel 9, la cola que nunca se vacía.** Dice que lo primero que se rompe es la cola, "pero la causa está en el
  Worker". La tarjeta nombra al Worker y, después, la cola.
- **Reto del feed.** Nombra la base de datos. La tarjeta nombra el caché, que es la falla programada: empieza a
  rechazar en el segundo 40. La explicación de la IA es la del caso: los reintentos mantienen la base llena aun
  con el caché lleno otra vez.

En ningún ejercicio el diseño pasó con una explicación equivocada.

**Las estrellas.** 15 de los 16 diseños sacan las tres estrellas: cuestan lo mismo que la referencia, o menos, y
aguantan por lo menos el mismo tráfico extra. El otro es el incidente de Heroku, con dos: cambió el reparto a
menos conexiones, que basta, y además subió cada dyno a 3 de concurrencia. Cuesta casi tres veces la referencia.

| Ejercicio | Intento | Origen en la explicación | Tarjeta del diseño inicial | Estrellas |
|---|---|---|---|---|
| Nivel 1 · Más tráfico que servidores | 1.º | API | API | 3 |
| Nivel 2 · La base de datos no da abasto | 1.º | Base de datos | Base de datos | 3 |
| Nivel 3 · El pico terminó. La caída, no. | 1.º | Base de datos | Base de datos | 3 |
| Nivel 4 · El checkout espera al correo | 1.º | Correos | Correos | 3 |
| Nivel 5 · Atender a algunos o a ninguno | 1.º | Base de datos | Base de datos | 3 |
| Nivel 6 · Una dependencia lenta, todo caído | 1.º | API | API | 3 |
| Nivel 7 · El lanzamiento que superó a sus servidores | 1.º | API | API | 3 |
| Nivel 8 · La mitad del tráfico va al servidor enfermo | 1.º | Servidor B | Servidor B | 3 |
| Nivel 9 · La cola que nunca se vacía | 1.º | La cola, con la causa en el Worker | Worker, después la cola | 3 |
| Nivel 10 · Día de ofertas | 1.º | Correos | Correos | 3 |
| Incidente · Quinientos reintentos (Square, 2017) | 1.º | Almacén de sesiones | Almacén de sesiones | 3 |
| Incidente · El router tira los dados (Heroku, 2013) | 1.º | Los dynos | Un dyno, después los demás (sin tarjeta desde H60) | 2 |
| Incidente · El primer lunes del año (Slack, 2021) | 1.º | Capa web | Capa web | 3 |
| Reto · Diseña un acortador de URLs | 1.º | Base de datos | Base de datos | 3 |
| Reto · Diseña un feed que sobreviva al reinicio del caché | 1.º | Base de datos | Caché del feed (la falla programada) | 3 |
| Reto · Diseña una venta de entradas | 1.º | Base de datos de asientos | Base de datos de asientos | 3 |

La columna de la tarjeta es la del día de la corrida. Desde H60, una saturación cuenta solo si se sostiene
3 segundos ([06, sección 4](../06-correr-como-intento.md#4-el-punto-de-quiebre)). El diseño inicial de Heroku
ya no tiene tarjeta: sus dynos se llenan solo por momentos, y nada falla salvo la latencia. La explicación de la
IA sigue siendo correcta, porque nombra el reparto al azar. El acortador de URLs se rompe en el segundo 15 y no en
el 11, en el mismo componente.

**Cómo se lee, con la regla de arriba.** 16 de 16 está por encima de 12: pasar un ejercicio no prueba que alguien
entendió. Las estrellas tampoco lo prueban, porque la IA saca las tres casi siempre. Lo que separa entender de
acertar es el camino de una persona: los intentos, las pistas y lo que dice en las preguntas 1 y 2 de la
sección 3.

- **Para la fase de aula** (07, experimento 5): si los estudiantes tienen una IA a mano, un curso no puede
  calificar solo con "pasó" ni con las estrellas. Tiene que pedir la explicación, o hacer el ejercicio en clase.
- **Para contratar:** confirma que calificar candidatos sigue fuera (06, sección 7).
- **Para la pregunta 1 de la sección 1** (¿el juez enseña?): no cambia nada. Esa la contestan las personas.

**Límites de esta corrida.**

- Un solo modelo, y es el mismo que ayudó a escribir los ejercicios y sus casos. No vio las soluciones, pero
  puede reconocer el estilo. Un modelo de otra empresa daría una lectura más limpia.
- El enunciado lleva el diseño en JSON y el esquema del formato con sus comentarios, que dicen con exactitud cómo
  se comporta cada componente. En el sitio, una persona arma el diseño en el editor y no lee ese esquema. Con él,
  la IA puede calcular capacidades y esperas antes de correr.
- Una sola corrida por ejercicio.

## 8. Mensajes para invitar

Para comunidades de desarrollo o contactos directos. Diego decide dónde y a quién.

> Estoy probando Ductila, un juez de arquitectura de software: diseñas un sistema, lo corre con tráfico y te dice
> si aguanta y dónde se rompió primero. Busco 5 a 8 personas que programen backend hace un año o más, para una
> sesión de 45 minutos por videollamada. Resuelves tres ejercicios y me cuentas qué entendiste. No necesitas
> preparar nada ni dar tu correo. ¿Te animas?

Corto, para un mensaje directo:

> ¿Me regalas 45 minutos para probar un juez de arquitectura de software? Tres ejercicios, por videollamada, sin
> preparar nada.

## 9. Cómo se reporta

Al terminar, una tabla con los pares por nivel y vista, el porcentaje que arregló sin pistas, el conteo de "qué
le dijo qué cambiar" y las frases que más se repiten. Claude puede armarla a partir de las hojas, sin nombres.
Con eso Diego decide con las señales de la sección 4, y la decisión se escribe al principio de este documento.
