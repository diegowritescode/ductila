# ADR-007 · Formato de escenarios abierto, versionado y bilingüe

- **Estado:** Aceptado (2026-12-02)
- **Fecha:** 2026-12-02
- **Relacionado:** R-02, M4, L4, L5

## Contexto
Los escenarios son el contenido de Academy, las tareas de Edu, lo que se licencia en L5 y lo que aportará la comunidad. El contenido tiene que ser datos, no código.

## Decisión
Un escenario es un JSON con:
- `schemaVersion` y versión propia del escenario;
- arquitectura inicial opcional (en el formato del ADR-006);
- perfil de tráfico en el tiempo y agenda de caos en tiempo simulado;
- restricciones (presupuesto, componentes permitidos);
- condiciones de éxito como objetivos de servicio y regla de puntuación;
- textos por clave en inglés y español, nunca incrustados.

Cada escenario del repositorio trae una prueba automática que demuestra que tiene solución y que falla sin ella.

## Alternativas consideradas
- **Escenarios como código TypeScript:** más flexibles, pero cierran la puerta a autores externos y a licenciar la biblioteca.

## Consecuencias
- Agregar un nivel es escribir un archivo y su prueba.
- La biblioteca se puede licenciar y traducir sin tocar el motor.

## Cómo se verifica
Validación de esquema en CI y pruebas de solución por escenario.

## Enmiendas

- **2026-12-06, temas y dificultad para la biblioteca ([06](../06-correr-como-intento.md), sección 6;
  [07](../07-rumbo.md), punto 6 del orden):** cada escenario lleva `topics`, de uno a tres temas de una lista
  fija (capacidad, caché, reintentos, colas, control de admisión, dependencias, balanceo, autoescalado,
  disponibilidad), el principal primero, y cada ejercicio una `difficulty` de 1 a 3. Una plantilla del
  sandbox no tiene dificultad, porque no hay nada que resolver. Son códigos estables: las etiquetas viven en
  los textos del sitio. No cambian ningún resultado, así que la versión de los escenarios no sube.
  La biblioteca solo admite ejercicios verificados: además de fallar como vienen y pasar con la referencia,
  comprar capacidad sola (cuatro veces las instancias de cada componente que se puede cambiar, o lo que
  permita su límite) tiene que fallar o ser rechazado. Las excepciones se nombran en la prueba, con su razón:
  el nivel 1, donde la lección es agregar capacidad; el 9, donde los trabajadores tienen que vaciar la cola;
  y Heroku 2013, donde más concurrencia por dyno fue uno de los dos arreglos reales.
- **2026-12-06, el tiempo de arranque es de la plataforma ([E-15](../experiments/E-15-clips-de-caidas.md), el
  cuarto clip):** las restricciones aceptan `minProvisionUs`, el menor tiempo que un servicio con autoescalado
  puede tardar en traer un servidor nuevo. Es cuánto tarda la plataforma, y quien juega no lo elige: sin este
  límite, bajar el arranque a un milisegundo resolvía GitHub 2026 sin tocar los reintentos. Un valor menor se
  rechaza con `provisionTooShort`. El campo es opcional, así que ningún escenario anterior cambia y la versión
  del formato no sube. Lo estrena el cuarto incidente, GitHub 2026 (17 de agosto de 2026): el sidecar de la malla
  no crecía con la carga, y los reintentos de los clientes multiplicaron las solicitudes al servicio de tokens.
- **2026-12-07, la referencia se muestra después de resolver ([10](../10-que-mas-construir.md), idea 4, pregunta 2
  de la sección 7):** Diego decidió ("sí a la referencia") que la solución de referencia deja de estar oculta
  para siempre. Cuando quien juega resuelve un ejercicio, en esa visita o antes en su versión actual, la página
  ofrece "Así lo resolvimos": qué cambia la referencia del diseño inicial, dicho componente por componente
  (`diffModels` en `packages/model`), lo que cuestan y aguantan las dos cuando hay calificación, y la comparación
  que ya existe con la referencia como uno de los lados. Se pide con un botón, para que quien busca la tercera
  estrella por su cuenta no la vea sin querer. Los nombres de los componentes que la referencia agrega viven en
  `text.<idioma>.names`, como los del diseño inicial. El juez no cambia: el servidor corre el diseño que recibe,
  así que conocer la referencia no permite falsificar un resultado. La versión de los escenarios no sube.
- **2026-12-07, las zonas del nivel no se esquivan ([10](../10-que-mas-construir.md), idea 9):** las
  restricciones aceptan `inZones`. Con él, el diseño conserva las zonas del diseño inicial (`zoneChanged` si
  falta una o deja de ser zona) y todo componente que trabaja vive en una de ellas (`outsideZones` si vive en
  ninguna o en una zona nueva). Sin esto, sacar la base de datos de toda zona, o ponerla en una zona C que nadie
  apaga, resolvía el nivel sin entenderlo. El balanceador, la CDN y el servicio externo no viven en zonas:
  representan un servicio del proveedor que las abarca (`ZONELESS_KINDS`). En un nivel con `inZones`, el editor
  ofrece solo las zonas del nivel y no "Sin zona". El campo es opcional, así que ningún escenario anterior
  cambia. Lo estrena el nivel 11, "Se apaga una zona": la zona A se apaga del segundo 15 al 30 y la zona B del
  40 al 55, así que pasar la base de datos a la zona B solo mueve el problema; hace falta que cada zona pueda
  seguir sola, con su base de datos y espacio para todo el tráfico. Un rechazo dice el nombre del componente,
  no su id.
- **2026-12-07, los mensajes perdidos y lo que pone el mundo ([10](../10-que-mas-construir.md), idea 10, las
  cartas muertas):** el objetivo acepta `maxLostAt`: cuántos mensajes puede botar cada cola sin guardarlos en
  ninguna parte (los cuenta el motor desde la 0.9.2; una carta muerta queda guardada y no cuenta). `maxCapacity`
  también limita el tamaño de una cola (`capacityMessages`), porque una cola enorme solo esconde el atraso. Y en
  un nivel, lo que hace el mundo no lo elige el diseño: cada cuánto falla un servicio externo (`errorRate`) y qué
  parte de los mensajes de una cola nadie puede procesar (`poisonRatio`) se quedan como en el diseño inicial, igual
  que el tráfico; cambiarlos se rechaza con `givenChanged`. En el sandbox siguen siendo de quien juega. Los campos
  son opcionales y ningún escenario anterior cambiaba esas propiedades, así que la versión del formato no sube. Lo
  estrena el nivel 13, "La factura que nunca pasa": con una entrega se botan facturas buenas, con 100 la cola se
  llena, y con unas pocas las malas quedan como mensajes fallidos.
- **2026-12-07, todo lo que da el nivel ([10](../10-que-mas-construir.md), las réplicas de lectura):** lo que da
  un nivel se rechaza al cambiarlo en todos los componentes del diseño inicial, no solo en los servicios externos y
  las colas: cuánto tarda su propio trabajo (`service`), y en una base de datos su contención, su coherencia y qué
  parte de sus consultas solo leen (`readRatio`). Se mantiene aunque el componente se vuelva de otro tipo: una base
  convertida en servicio perdería su contención, así que se rechaza; un servicio convertido en worker con el mismo
  trabajo no cambia nada de lo que da el nivel y se acepta. Hacía falta: hacer más rápido un componente pasaba los
  niveles 1, 7, 9 y 12 y el de Slack 2021, y quitarle la contención a la base pasaba el 12. Ninguna solución de
  referencia cambiaba esas propiedades y el formato no cambia, así que su versión no sube. El límite que queda:
  quitar un componente que no está bloqueado y poner otro nuevo, con otro id, no se compara con nada; lo frenan
  `locked`, `maxNodes` y `allowedKinds` de cada nivel. Lo estrena el nivel 14, "Todos buscando puesto", donde la
  base no puede crecer y la proporción de lecturas es parte del problema.
- **2026-12-08, el trabajo con el que empieza un nivel:** quitar llamadas pasaba ejercicios en vivo. Sin la
  conexión del cliente, el cliente no llama a nada y todas las solicitudes "salen bien" (nivel 1); una API que ya no
  consulta su base pasaba los niveles 2, 3 y 5; un pago que nunca se pide pasaba el 6; una redirección que ya no
  busca el enlace pasaba el reto del acortador. Ahora, en un nivel, ningún componente del inicio se puede sacar
  (`nodeRemoved`), y cada llamada del inicio tiene que seguir llegando a donde iba: directo, pasando por
  componentes nuevos, o a una copia del mismo tipo a la que el mundo trata igual (los mismos datos del problema)
  mientras alguien siga llegando a la original (`callRemoved`). Una cache o una cola en medio valen, y también la
  segunda base del nivel 11. Qué parte de las solicitudes hace una llamada (`probability`) también es parte de lo
  que da el nivel: una conexión la conserva, también si se vuelve a hacer entre los mismos componentes, y una
  llamada nueva la hacen todas las solicitudes. Con esto se cierra el límite que quedaba: quitar un componente y
  poner otro nuevo en su lugar es sacar un componente del inicio. El componente nuevo que se agrega alrededor sigue
  siendo del diseño, con su propio tiempo de servicio; lo limitan `maxNodes` y `allowedKinds`. Ninguna solución de
  referencia quitaba nada, y el formato no cambia.

## Enmienda 2026-12-08: el motor 0.10.0 y lo que el nivel da

El motor 0.10.0 trae llamadas opcionales, efectos secundarios con clave de idempotencia, health checks y tiempo de
red ([ADR-006](ADR-006-formato-modelo.md), enmienda del mismo día). En un nivel:

- **Una llamada opcional se rechaza (`optionalNotAllowed`)**, salvo que el nivel la nombre en
  `constraints.optionalCalls` (ids de llamadas del diseño inicial; vale también para una llamada nueva entre los
  mismos componentes). Seguir sin una llamada no es hacer su trabajo: sin esta regla, marcar como opcional el pago
  del nivel 6 lo pasaría. Un nivel sobre degradación nombra la llamada que se puede dejar.
- **El tiempo de red es parte de lo que da el nivel (`givenChanged`)**: el de cada llamada (`latencyUs`, que una
  llamada nueva entre los mismos componentes conserva y que una nueva de verdad no trae) y el que hay entre zonas o
  regiones (`network`).
- **Que el trabajo de un componente tenga un efecto secundario (`sideEffect`) también**: un cobro sigue siendo un
  cobro, también en una copia.
- Los health checks del balanceador y la clave de idempotencia son del diseño.

La auditoría (idea 15) suma la trampa `optional`: cada llamada síncrona del inicio que el nivel no nombra, hecha
opcional, no debe pasar. Ningún escenario de la biblioteca cambia de resultado.

## Enmienda 2026-12-08: cuánto puede salir degradado

El objetivo suma `maxDegradedRatio` (de 0 a 1, opcional): la parte más grande de las solicitudes que puede salir
sin una llamada opcional (el motor 0.10.0 las cuenta en `degraded`). El chequeo es `degraded`, sobre todas las
solicitudes de la corrida. Sin él, un nivel de degradación se pasaría cortando la llamada opcional casi siempre:
con un timeout de 1 ms, la página atiende a todos y ninguno ve sugerencias. Lo estrena el nivel 15, "La página que
espera sugerencias", con un tope de 0,6: la solución de referencia deja sin sugerencias al 52 %, todo el tiempo en
que el servicio de sugerencias está lento.

## Enmienda 2026-12-08: una llamada que se esperaba se sigue esperando

Cambiar una llamada síncrona del inicio a asíncrona pasaba 19 de los 21 ejercicios en vivo, el nivel 1 incluido: un cliente
que no espera su respuesta cuenta cada solicitud como atendida, y una API que no espera a su base responde antes de
tener los datos. La auditoría no lo veía porque no lo probaba. Ahora, en un nivel, quien esperaba una llamada al
inicio la sigue esperando (`callNotWaited`): su destino, o una copia nueva del mismo tipo a la que el mundo trata
igual, tiene que seguir alcanzándose por llamadas síncronas. Una cola en medio no cuenta, porque responde al tomar el
mensaje. Las entregas de una cola no se esperan ni al inicio, y quedan fuera. Una copia que el que llama ya esperaba
al inicio no cuenta: un balanceador que deja de esperar a uno de sus destinos le manda todo a los otros.

El nivel nombra en `constraints.asyncCalls` las llamadas que se pueden dejar de esperar (ids del diseño inicial):
el correo de los niveles 4 y 10, que es la lección de las colas. La auditoría suma la trampa `async`: cada llamada
síncrona del inicio que el nivel no nombra, hecha asíncrona, no debe pasar. Ninguna solución de referencia cambia de
resultado.

## Enmienda 2026-12-08: los cobros dobles, y un cliente bloqueado conserva cómo llama

El objetivo suma `maxDuplicates` (entero, opcional): el tope de efectos hechos otra vez para una solicitud que ya los
tenía, sumando todos los componentes (el motor 0.10.0 los cuenta en `duplicates`). Un cobro de más cuenta uno. Lo
estrena el nivel 16, "El cobro doble", con tope 0: en el inicio casi todo sale bien (98,5 % atendido) y hay unos 550
cobros de más; la clave de idempotencia en la llamada a la pasarela los deja en 0.

Un cliente bloqueado conserva su timeout y sus reintentos también en sus llamadas: una llamada que sale de él con una
política distinta de la suya se rechaza como `lockedNodeChanged`. Sin esto, el nivel 16 se pasaba poniéndole a la
llamada de la app una política sin reintentos. En la biblioteca no pasaba nada (los cuatro escenarios con el cliente
bloqueado fallan igual), pero la auditoría suma la trampa `calmerClient` para cada cliente bloqueado.

## Enmienda 2026-12-16: el tipo "propuesta"

`kind` suma `proposal` (idea 13 de [10](../10-que-mas-construir.md), H106): un ejercicio cuyo diseño inicial es el que
un asistente de IA podría proponer, con las buenas prácticas puestas y una falla que solo se ve al correrlo. Se juzga
como un reto: aguanta en al menos 8 de 10 variaciones. Su caso cumple lo mismo que el de un nivel (una empresa
inventada, sin delatar el arreglo) y dos cosas más, que las pruebas exigen:

- Una parte, "Lo que propuso la IA", cita la respuesta del asistente entre comillas.
- Lo primero de `simplified` dice que la respuesta se escribió para el ejercicio y no cita a ningún producto. Ningún
  texto nombra a un asistente real: el ejercicio es sobre el diseño, no sobre una marca.

Se hizo un tipo y no un reto más porque el filtro, la ruta y la página de inicio hablan de cada tipo, y porque la idea
("la IA dibuja, Ductila prueba") es lo que se comparte. Los escenarios que ya existían no cambian.

## Enmienda 2026-12-18: el trabajo que se entrega tiene que hacerse

Una llamada asíncrona a una cola no hace fallar la solicitud cuando la cola bota el mensaje. Por eso los niveles 4
y 10 pasaban con una cola de un solo mensaje: se perdían 2.070 de 5.619 correos en el 4 y 955 de 7.102 en el 10, y
cada pedido igual salía confirmado. También pasaban mandando el correo directo al servicio de correos, sin cola
(el servicio rechazaba lo que no podía tomar), y en el 10 con un cache delante del servicio de correos, que
"respondía" por el 95 % de los correos sin mandarlos. La auditoría no lo veía porque sus trampas parten del diseño
inicial, y este hueco está en lo que agrega la solución.

- **El objetivo suma `maxDropped` y `maxBacklog`** (enteros, opcionales). `maxDropped` es el tope de mensajes que
  botan todas las colas del diseño juntas, las que agrega el jugador incluidas, sin importar su id: los que rechazan
  llenas o caídas y los que pierden tras su única entrega fallida (`rejected` más `lost`). `maxBacklog` es el tope
  de mensajes que siguen esperando en todas las colas cuando termina la corrida (recibidos más reentregados, menos
  entregados y rechazados), para un worker tan lento que nunca se pone al día. Como miran cada cola del diseño,
  `evaluate` recibe el modelo que corrió y se niega a revisarlas sin él. No hace falta otro motor: salen de los
  totales que ya da el 0.10.0.
- **Un cache no puede tener detrás trabajo que tiene que hacerse** (`cacheInFront`): un worker, una cola o un
  componente con efecto secundario, directo o pasando por otros. Un cache responde de memoria, y ese trabajo nunca
  se haría. Vale para todo nivel, no para un sandbox. Ninguna solución ni ningún diseño inicial de la biblioteca
  tiene un cache así.
- **Los niveles que entregan una llamada (`asyncCalls`) cuentan lo que se pierde**: `maxDropped` y un tope de
  `maxRejectedAt` para el destino de cada llamada entregada. Las pruebas lo exigen. Los niveles 4 y 10 piden 0 de
  los dos (versiones 2 y 3), y su meta lo dice: sin perder ningún correo. Sus soluciones de referencia ya botaban 0
  y el servicio de correos rechazaba 0 en las 10 variaciones.
- **La auditoría suma cuatro trampas que parten de la solución**: `tinyQueue` (una cola que agrega, de un mensaje),
  `slowWorker` (un worker que agrega, con un solo hilo), `directAsync` (la llamada entregada directo a su destino,
  sin lo que la solución agregó para ella) y `cacheInFront` (un cache delante de cada worker, cola o efecto
  secundario). Ninguna debe pasar.

Los niveles 9 y 13 ya tenían topes sobre su cola, y su límite de componentes no deja agregar otra.
