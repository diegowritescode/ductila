# E-12 · Lecciones y ciudad: análisis en frío

- **Estado:** decidido el rumbo, 2026-12-04 (sección 0). Construida la lección 1 en sus dos versiones
  (paso 2 del plan): `/es/learn/why-apis-fall` en 2D y `/es/learn/why-apis-fall?v=city` en la maqueta,
  que se aplana en el diagrama antes de la pregunta de transferencia; sin enlace en el sitio
  ([ADR-023](../adr/ADR-023-lessons-run-the-engine.md)). Construida la prueba (paso 3) en
  `/es/study/e12` ([ADR-025](../adr/ADR-025-the-e12-study-in-the-product.md)); su protocolo y los
  umbrales de los criterios, aprobados por Diego el 2026-12-05, están en la sección 11. Falta reclutar:
  cuántas personas, los mensajes y qué se haría con cada resultado están en
  [E-12-reclutamiento.md](E-12-reclutamiento.md).
- **Decide:** Diego. El análisis es de Claude, con la evidencia verificada por un agente de investigación.
- **Exploración de estilo:** [experiments/e12-city](../../experiments/e12-city/) (página en
  `artifacts/experiments/e12-ciudad.html`, generada con `node gen.ts && node build.mjs`).

## 0. Decisiones de Diego (2026-12-04)

Diego estuvo de acuerdo con la recomendación de la sección 7 y contestó las preguntas de la sección 9:

| Pregunta | Decisión |
|---|---|
| Primer público | **Quien empieza: estudiantes y juniors.** Cambia la hipótesis de primer comprador de [04](../04-modelo-negocio.md) (ingeniero medio o senior que practica). Quien ya sabe sigue pudiendo saltarse las lecciones. |
| A quién se vende | Sin decidir. Primero a la persona; después, escalar a universidades e instituciones. |
| Prueba con personas | Diego puede reclutar, en uno a varios meses, pero necesita un producto construido para validarlo. Por eso la lección 1 se construye dentro del producto, en sus dos versiones, y la prueba ocurre sobre eso. |
| Estilo | **A · Maqueta.** "Me encantaron los modelos 3D, es justo lo que pensaba." |
| Lecciones | Sí. |
| Ciudad | Como prueba, no como apuesta: la lección 1 en ciudad que termina en 2D y en solo 2D; decide la prueba con criterios fijados antes de medir. |

## 1. La pregunta

Diego pensó Strukt (hoy Ductila) para la educación. Su imagen original tiene dos partes, que conviene
separar porque la evidencia las trata muy distinto:

1. **Lecciones.** Antes de jugar, una secuencia de diapositivas interactivas, como un video: una
   arquitectura con un problema, el problema explotando bajo carga, las piezas que lo resuelven y el
   mismo tráfico aguantando con los cambios. Muchas lecciones.
2. **La ciudad.** Un lenguaje visual de la vida real: casas, edificios de varios pisos, puentes,
   materiales. Que quien aprende reconozca de una vez la analogía.

Lo que disparó la pregunta: un usuario que llega al nivel 10 ve "Agregar: Cola, Cache" y no sabe qué es
ninguna de las dos, ni dónde va, ni para qué sirve. Hoy Ductila es un gimnasio para quien ya sabe; no
una escuela.

## 2. Qué está en juego

- **El público.** El modelo de negocio ([04](../04-modelo-negocio.md)) supone como primer comprador al
  ingeniero de nivel medio o senior que practica. El contexto fundador
  ([00](../00-contexto-fundador.md)) registra una inclinación hacia lo educativo, de donde vienen el 3D y
  los materiales. Lecciones y ciudad empujan hacia quien empieza. Eso cambia a quién se le vende, cuánto
  contenido hay que escribir y contra quién se compite.
- **La identidad.** La isométrica de hoy (cajas sobre una retícula oscura) se parece a Server Survival,
  el competidor 3D más visible. La metáfora civil es la única dirección visual sin dueño.
- **El costo.** Una lección por nivel son 10 lecciones en dos idiomas, más el reproductor. Una ciudad es
  arte procedural que hay que mantener para cada tipo de pieza nueva.

## 3. Lo que ya existe

| Hace falta | Ya está |
|---|---|
| Un "video" que muestre la arquitectura | Corridas deterministas del motor: una lección es una corrida con guion |
| 2D y 3D del mismo modelo | Lienzo 2D e isométrica, de igual rango ([ADR-014](../adr/ADR-014-vistas-isometrica-y-2d.md)) |
| La arquitectura con el problema | El diseño inicial de cada nivel, que siempre falla |
| Los cambios que la arreglan | La solución de referencia de cada nivel, como cambios sobre el inicial |
| El mismo tráfico con los cambios | Comparar A con B: mismo tráfico, mismos números aleatorios |
| Contar una historia que avanza | La landing: el nivel 1 en 3D, paso a paso, con cifras del motor |

## 4. Lo que dice la evidencia

Resumen del informe de investigación (2026-12-04). Las fuentes están en la sección 10.

**Lecciones: evidencia fuerte.**

| Principio | Qué dice | Efecto |
|---|---|---|
| Segmentación | Pasos cortos que avanza quien aprende, no un video corrido | d mediana 0,67 (Mayer); metaanálisis independiente: pequeño a medio |
| Pre-entrenamiento | Enseñar primero el nombre y la propiedad de cada pieza | d 0,78; sobre todo para quien sabe poco |
| Señalización | Resaltar lo esencial | d 0,70 (Mayer); 0,38 en un metaanálisis independiente |
| Contigüidad espacial | La etiqueta junto al objeto, no en una leyenda aparte | d 0,82 |
| Coherencia | Quitar lo que no enseña | d 0,86 |
| Predecir antes de ver | Comprometerse con una respuesta antes del resultado | Positivo en física (Crouch 2004, Brod 2018); un estudio con animaciones no encontró beneficio adicional |

Los efectos de Mayer salen sobre todo de su laboratorio: hay que planear con los números más bajos.
Texto impreso basta si quien aprende controla el ritmo; no hace falta voz.

**Ciudad: la evidencia más débil de todo lo analizado.**

- **A favor:** pasar de lo concreto a lo icónico y a lo abstracto ("concreteness fading", Fyfe y otros,
  2014) ayuda a transferir, en matemáticas y ciencias. Las analogías ayudan a novatos (Gentner). Las
  animaciones icónicas ganan algo más que las abstractas frente a imágenes fijas (Berney y Bétrancourt,
  2016). CodeCity logró 24 % más respuestas correctas en 12 % menos tiempo, pero sobre estructura de
  código y contra una base débil.
- **En contra:**
  - Los detalles atractivos pero irrelevantes bajan el aprendizaje (Rey 2012; Sundararajan y Adesope
    2020, 58 estudios), más aún cuando el ritmo lo pone el sistema, como en un video.
  - Lo perceptualmente rico ayuda dentro del ejemplo y perjudica la transferencia
    (Goldstone y Son 2005, 2009; Day y otros 2015). Lo que daña no es lo concreto: es lo concreto
    irrelevante.
  - El dominio base decide qué inferencias salen bien o mal (Gentner, "flowing waters or teeming
    crowds"). Una mala analogía enseña errores: enseñar una variable como "caja" produjo la idea de que
    guarda varios valores (Hermans 2018).
  - Estudiantes de computación evitaron vistas metafóricas por "infantiles" (Sibia, ICER 2026, 19
    personas). Riesgo con seniors.
  - En juegos serios, lo esquemático superó a lo caricaturesco y a lo realista (Wouters 2013).
  - En computación, la evidencia de concreteness fading es escasa y nadie ha probado una ciudad para
    fallas en tiempo de ejecución.

**Conclusión de la evidencia.** Las lecciones tienen respaldo fuerte. La ciudad no está probada: puede
ayudar a quien empieza si es esquemática, si cada elemento codifica algo y si termina en el diagrama;
puede estorbar si decora, si distrae o si se queda como la única representación.

## 5. La tensión de fondo: ¿para quién?

| | Quien practica (medio, senior) | Quien empieza (estudiante, junior, autodidacta) |
|---|---|---|
| Qué quiere | Precisión, velocidad, números | Entender qué es cada pieza y por qué |
| Lecciones | Las salta | Las necesita |
| Ciudad | Riesgo de "infantil" | Puente al vocabulario |
| Dónde paga | Preparación de entrevistas, equipos | Instituciones (universidades, bootcamps), suscripción |

No hay que elegir uno si el producto **va de lo concreto a lo abstracto**: la lección empieza en la
ciudad y termina en el diagrama 2D; el nivel se juega en 2D o en la isométrica; quien ya sabe salta la
lección. Pero el primer público sí hay que elegirlo, porque decide qué se construye primero.

## 6. Opciones

| | O1 · Lecciones en 2D | O2 · Lecciones que van de la ciudad al 2D | O3 · La ciudad en todo |
|---|---|---|---|
| Qué es | Diapositivas sobre el lienzo 2D animado | La lección empieza en la ciudad y se transforma en el diagrama; los niveles siguen en 2D e isométrica | La ciudad reemplaza las cajas en la isométrica, las lecciones y la landing |
| Evidencia | Fuerte | Fuerte para las lecciones; plausible, sin probar, para la ciudad | Débil; riesgo de distracción y de transferencia pobre |
| Costo | Bajo | Medio | Alto |
| Diferencia frente a la competencia | Baja | Alta | Alta |
| Riesgo principal | Producto correcto pero sin identidad | Que la ciudad no enseñe mejor y cueste | Apostar el producto a algo sin medir |

## 7. Recomendación preliminar

1. **Lecciones, sí.** Es lo que más falta y lo que más respaldo tiene.
2. **La ciudad, como prueba y no como apuesta: O2.** Construir la lección 1 con el mismo guion en dos
   versiones, ciudad y 2D animado, y medirla con personas antes de hacer las otras nueve.
3. **Estilo esquemático.** Maqueta (A) o plano (B). La opción C, de colores, es la más amable y la que más
   se acerca a lo caricaturesco que la evidencia desaconseja. Diego elige mirando la exploración.
4. **Reglas para cualquier lección, con o sin ciudad:**
   - Pasos cortos con "Continuar", nunca un video corrido.
   - Una diapositiva de pre-entrenamiento con cada pieza nueva, que se puede saltar.
   - Predecir antes de cada revelación ("¿qué falla primero?", "¿esto aguanta?").
   - Etiqueta y número sobre el objeto; resaltar lo que causa y atenuar lo demás.
   - Cada elemento visible codifica una variable, o se quita. Sin humo, autos ni clima.
   - Terminar cada lección transformando la escena en el diagrama 2D con la misma disposición, y
     evaluar sobre el diagrama.
   - Recuperable no es colapso: las grietas se cierran cuando baja la carga; solo el colapso
     metaestable (la tormenta de reintentos) se queda caído.

## 8. Reglas de la analogía, revisadas

Elegir cada correspondencia por su estructura, no por su aspecto: el objeto real tiene que comportarse
como la pieza en lo que la lección enseña.

| Pieza | Objeto | Por qué funciona | Dónde se rompe, y qué hacer |
|---|---|---|---|
| Servicio | Edificio; un piso por instancia | Más pisos, más capacidad, contable | Pisos siempre con número; nunca codificar capacidad por altura en perspectiva |
| Concurrencia | Ventanas por piso; encendida = ocupada | Discreto y contable | Con mucha concurrencia, una ventana representa varias: decirlo |
| Cola de un servicio | Fila en la puerta | Discreta, tiene largo máximo | — |
| Rechazo | Gente que se devuelve | Se ve el error que vive el usuario | — |
| Cola de mensajes | Muelle de carga con cajas en estantes | Se vacía al ritmo de quien consume | **No un tanque:** un tanque se vacía más rápido cuanto más lleno, una cola no |
| Base de datos | Archivo sobre cimientos | Guarda, es lenta, es grande | Sin techo de dos aguas: no debe parecer otra casa |
| Cache | Puesto junto a la puerta | Responde sin ir al archivo; vacío al abrir | — |
| Conexión | Puente | Lleva gente, tiene ancho | — |
| Autoescalado | Grúa que levanta un piso | Construir tarda: el retraso es la lección | Buena correspondencia |
| Sobrecarga | Grietas | Se ve el esfuerzo | Se cierran al bajar la carga; un edificio real no, y hay que decirlo |

## 9. Plan y criterios de decisión

1. **Estilo.** Diego mira la exploración y elige dirección (A o B), con los criterios de la página.
2. **Lección 1 en dos versiones.** "¿Por qué se cae una API?": la casa de un piso con 1.000 personas,
   después tres pisos. Mismo guion, mismas predicciones; una versión en la ciudad que termina en el 2D,
   otra solo en 2D. En producción, sin enlace en el sitio (el servidor propio no tiene vistas previas).
3. **Prueba con personas (E-3 rediseñado).** De 10 a 20 personas, la mitad con poca experiencia. Cada
   una ve una versión y luego resuelve un nivel nuevo **en el diagrama 2D** (transferencia), más tres
   preguntas de comprensión y una de preferencia.
4. **Criterios fijados antes de medir:**
   - La ciudad se queda en las lecciones si no es peor en transferencia y mejora la comprensión de
     quien empieza.
   - Si es peor en transferencia, las lecciones van en 2D y la ciudad queda, a lo sumo, para la landing.
   - Si ninguna versión ayuda a resolver el nivel, el problema es el guion, no el estilo.
5. **Después:** las nueve lecciones restantes con la forma ganadora, y la isométrica con el estilo
   elegido solo si la ciudad ganó.
   *Cambio del 2026-12-05:* Diego decidió llevar la isométrica del editor al estilo Maqueta sin
   esperar la prueba: es identidad del editor, no una forma de enseñar, y la prueba no la mide. Para
   que no se cuele en la prueba, el nivel del estudio ya no ofrece la vista isométrica
   ([ADR-025](../adr/ADR-025-the-e12-study-in-the-product.md)).

**Preguntas para Diego**

1. ¿Quién es el primer público: quien empieza o quien practica?
2. Si es quien empieza, ¿se le vende a la persona o a instituciones (universidades, bootcamps)?
3. ¿Puedes reclutar de 10 a 20 personas para la prueba, la mitad con poca experiencia?
4. ¿Cuánto tiempo estás dispuesto a dedicar al contenido de las lecciones antes de ver resultados?

## 10. Fuentes

- Mayer, R. E. (2021). *Multimedia Learning*, 3.ª ed. Cambridge University Press; tabla de efectos en
  Mayer (2023), "Research-based principles for designing multimedia instruction".
- Rey, G. D. y otros (2019). Metaanálisis de segmentación. *Educational Psychology Review*, 31, 389.
- Alpizar, D., Adesope, O. y Wong, R. (2020). Metaanálisis de señalización. *ETR&D*.
- Fyfe, E., McNeil, N., Son, J. y Goldstone, R. (2014). Concreteness fading. *Educational Psychology
  Review*, 26, 9–25. Críticas: Fyfe y Nathan (2019); *Educational Psychology Review* 33 (2021).
- Trory y otros (2024). Concreteness fading en enseñanza de redes a niños. VL/HCC.
- Tversky, B., Morrison, J. y Bétrancourt, M. (2002). Animation: can it facilitate? *IJHCS*, 57, 247.
- Höffler, T. y Leutner, D. (2007). Animación frente a imágenes fijas. *Learning and Instruction*, 17,
  722.
- Berney, S. y Bétrancourt, M. (2016). *Computers & Education*, 101, 150.
- Lowe, R. (2003). Procesamiento selectivo en gráficos dinámicos. *Learning and Instruction*, 13, 157.
- Rey, G. D. (2012). Detalles seductores. *Educational Research Review*, 7, 216.
- Sundararajan, N. y Adesope, O. (2020). *Educational Psychology Review*, 32, 707.
- Goldstone, R. y Son, J. (2005). *Journal of the Learning Sciences*, 14, 69. Son y Goldstone (2009),
  *Pragmatics & Cognition*, 17. Day, Motz y Goldstone (2015), *Frontiers in Psychology*.
- Gentner, D. y Gentner, D. R. (1983). Flowing waters or teeming crowds.
- Hermans, F. y otros (2018). Metáforas para variables. WiPSCE.
- Sibia y otros (2026). ICER.
- Wettel, R., Lanza, M. y Robbes, R. (2011). Software systems as cities: a controlled experiment. ICSE.
- Crouch, C., Fagen, A., Callan, J. y Mazur, E. (2004). *American Journal of Physics*, 72, 835.
  Brod, G. y otros (2018). *Learning and Instruction*, 55, 22.
- Wouters, P. y otros (2013). Metaanálisis de juegos serios. *Journal of Educational Psychology*, 105,
  249.
- Competencia: Server Survival (github.com/pshenok/server-survival), k8sgames, Uptime (Steam),
  Cloudcraft.

## 11. Protocolo de la prueba

Construido el 2026-12-05 ([ADR-025](../adr/ADR-025-the-e12-study-in-the-product.md)). Los umbrales
de abajo los propuso Claude y **Diego los aprobó el 2026-12-05** ("sí, aprobado todo"), antes de la
primera sesión. Desde ahí no se tocan.

### Qué hace cada persona

Un link: `https://ductila.deviego.xyz/es/study/e12` (`/en/study/e12` en inglés). Sin cuenta, unos
20 minutos, mejor en un computador: el nivel es un editor y en un teléfono queda apretado.

1. Lee qué se registra y qué no, dice cuánto ha programado y si había usado Ductila antes, y marca dos
   casillas: tener 18 años o más y aceptar participar. Nada se guarda antes.
2. Ve la lección 1 en la versión que le asigna el servidor. Contesta sus tres predicciones.
3. Contesta tres preguntas de comprensión, sin ver si acertó: capacidad a partir de concurrencia y
   tiempo de servicio, qué hace una cola cuando llega más de lo que se atiende, y qué cambio ayuda a un
   servicio saturado. Cada una tiene "No estoy seguro", que cuenta como error.
4. Resuelve el nivel 1 en el editor 2D, con la guía y las pistas de siempre (transferencia). Si no
   puede, sigue sin resolverlo.
5. Ve el mismo momento de la lección en las dos versiones y dice con cuál prefiere aprender.

Al final recibe un código de seis caracteres. Con ese código se borran sus respuestas.

### Cómo se asigna la versión

Por estrato, a la versión con menos sesiones; un empate, al azar. Los estratos son los de la sección
0: **empieza** (nunca ha programado, está aprendiendo, o trabaja hace menos de 2 años) y **sabe**
(trabaja hace 2 años o más). Así cada estrato queda partido casi por mitades sin que Diego asigne a
mano.

### Qué se mide

| Medida | Cómo |
|---|---|
| Transferencia | Si resuelve el nivel 1. Lo decide el servidor corriendo el último diseño |
| Comprensión | Aciertos en las tres preguntas (0 a 3), calculados en el servidor |
| Predicciones | Aciertos en las tres predicciones de la lección, con el tiempo de cada una |
| Esfuerzo | Corridas, pistas, estrellas y segundos en el nivel; segundos en la lección y en las preguntas |
| Preferencia | Diagrama, ciudad o "me da igual" |

Una sesión de la versión ciudad que se vio en 2D (navegador sin WebGL) queda fuera del análisis.
También queda fuera la de quien ya había usado Ductila: desde el 2026-12-07 las lecciones están enlazadas
en el sitio ([08](../08-ruta.md), sección 5), así que quien las vio llega sabiendo las respuestas. La
pregunta se agregó antes de la primera sesión, con 0 sesiones guardadas; los umbrales no cambian. Esas
sesiones tampoco cuentan para repartir las versiones.

### Criterios, en números

| Criterio de la sección 9 | Umbral |
|---|---|
| Mínimo para decir algo | 5 sesiones terminadas por versión |
| La ciudad **no es peor en transferencia** | La parte que resuelve el nivel con la ciudad es, como mucho, 10 puntos menor que con 2D |
| La ciudad **mejora la comprensión de quien empieza** | En el estrato "empieza", la media de la ciudad en las tres preguntas supera a la de 2D por 0,5 o más |
| **Ninguna versión ayuda** a resolver el nivel | Menos de la mitad de todas las personas lo resuelve |

Con 10 a 20 personas estos números describen, no prueban: una persona mueve 10 puntos con 10 por
versión. Por eso el umbral de transferencia es una tolerancia y no una diferencia que haya que ganar.
Las decisiones siguen la sección 9: la ciudad se queda si cumple las dos primeras; si es peor en
transferencia, las lecciones van en 2D; si ninguna ayuda, se revisa el guion.

### Cómo correr una sesión

- Mandar el link, o sentarse al lado con el link abierto. Si Diego observa, no ayuda durante la
  lección ni en las preguntas; en el nivel tampoco, salvo que la persona quiera rendirse, y entonces le
  señala el botón "No logro resolverlo: seguir".
- Pedir el código al final si se quieren cruzar notas de la conversación con los datos.
- Un mismo navegador retoma la sesión donde iba. Para que otra persona use el mismo computador,
  abrir una ventana privada.

### Cómo leer los resultados

En el servidor, desde la carpeta del despliegue ([deploy/README.md](../../deploy/README.md#the-e-12-study)):

- `report`: cada versión y cada estrato, y qué dicen los criterios.
- `csv`: una línea por sesión, para una hoja de cálculo.
- `delete <CÓDIGO>`: borra las respuestas de una persona que lo pide.

Las sesiones se borran solas a los 12 meses.
