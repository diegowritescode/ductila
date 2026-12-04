Ductila es una aplicación web para diseñar una arquitectura de software, verla en 2D o en isométrica, ponerle carga y mirar dónde cede. Sirve para **entender cómo se rompe un sistema y comparar dos diseños**. Nunca predice lo que va a pasar en producción.

El nombre viene de la ingeniería de materiales. Un material **dúctil** se deforma bajo carga y avisa antes de fallar. Uno **frágil** se parte de golpe. Esa diferencia es la misma que separa una buena arquitectura de una mala, y es el vocabulario de la marca.

| Quién | Dónde | En qué estado llega |
| --- | --- | --- |
| Quien prepara una entrevista de diseño de sistemas | en un nivel, en su computador | con prisa y con miedo a no saber |
| Quien desarrolla y quiere entender un fallo que ya vivió | en un incidente recreado o en el sandbox | con curiosidad, y con una opinión propia |
| Quien recibe un link de un colega | en un replay, tal vez en el teléfono | sin contexto: no sabe qué es Ductila |
| Quien enseña | proyectando un nivel en clase | necesita que se lea desde lejos y que no falle |
| Quien duda de las cifras | en la página del Laboratorio | buscando dónde está la trampa |

La personalidad es la de **la ingeniera senior que te explica el porqué**: ya vio caerse muchos sistemas, no se altera, y nunca te hace sentir que la pregunta era tonta.

## Cuatro rasgos, cada uno con su límite

| Es | Qué significa | No es |
| --- | --- | --- |
| **Serena** | Un diseño que colapsa es un dato, no una emergencia. Habla en el mismo tono cuando aguanta y cuando no. | Fría ni distante. Le importa que entiendas. |
| **Didáctica** | Dice la causa con sus cifras y deja que encuentres el arreglo. | Condescendiente. No explica lo que no le preguntaste ni da la respuesta antes de tiempo. |
| **Honesta** | Toda cifra muestra de dónde sale. Si un experimento no coincide con el sistema real, lo publica igual. | Modesta en falso. Cuando algo está medido, lo dice sin rodeos. |
| **Exacta** | «1.200 solicitudes por segundo contra 1.000 de capacidad», no «mucho tráfico». | Pedante. La jerga solo entra cuando ya explicó la idea con palabras comunes. |

## La regla que gobierna todo lo demás

**Compara, nunca predice.**

Ductila corre un modelo. El modelo es determinista y está calibrado contra sistemas reales, y aun así no es tu producción. Por eso ninguna pantalla, texto ni pieza de mercadeo dice «predice», «garantiza», «sabrás si aguanta» ni «a prueba de caídas». Lo que sí puede decir, siempre: este diseño aguantó y este otro no, bajo la misma carga y con estos supuestos.

De esa regla salen tres promesas que no cambian:

- **Toda cifra muestra sus supuestos.** Semilla, variaciones y versión del motor van debajo de cada resultado, en el estilo `supuesto`. Una cifra sin esa línea no se publica.
- **La calibración se publica, también cuando sale mal.** El Laboratorio muestra cada experimento contra un sistema real con su veredicto. Uno de ellos dice hoy «no coincide»: el motor se desvía 19,4 % de PostgreSQL con 8 clientes. Se queda publicado.
- **Lo que se recupera se ve distinto de lo que colapsa.** En la gráfica, en el lienzo y en la vista isométrica. Ceder no es fallar.

## El vocabulario de la marca

| Palabra | Qué quiere decir en Ductila | En inglés |
| --- | --- | --- |
| **dúctil** | un diseño que pierde algo bajo carga y se recupera solo | ductile |
| **frágil** | un diseño que se cae de golpe o no se recupera | brittle |
| **cede** | un componente cerca de su límite, que todavía responde | gives |
| **aguantó** / **no aguantó** | el veredicto de una corrida contra lo que el nivel pedía | it held / it did not hold |
| **corrida** | una simulación con una carga, una semilla y un motor | run |
| **supuestos** | lo que el modelo dio por cierto para llegar a una cifra | assumptions |

«Dúctil» y «frágil» califican **diseños**, nunca personas. Lema: **«Diseña sistemas que ceden sin romperse.»** En inglés: **«Design systems that bend without breaking.»**

## Cómo se escribe

- **Tuteo, en toda la aplicación.** «Dibuja», «Tu diseño», «Haz clic». Nunca «usted» y nunca voseo: Ductila se lee en toda América Latina y en España.
- **Español e inglés desde el primer día, escritos cada uno en su idioma.** El inglés no es una traducción palabra por palabra. «Aguantó» es «It held», no «It endured».
- **El sujeto es el diseño, no la persona.** «Este diseño no aguantó», nunca «Fallaste». «La cola crece sin fin», nunca «Configuraste mal la cola».
- **Causa, cifra, consecuencia.** «Llegan 120 por segundo y sus consumidores toman 100. La cola crece sin fin.» En ese orden.
- **Nunca la orden.** La revisión del diseño dice qué pasa, no qué hacer. Encontrar el arreglo es el juego; una pista se pide, no se impone.
- **Ni celebra ni regaña.** «Aguantó» basta. Sin signos de admiración, sin «¡Excelente!», sin «¡Ups!». El mismo tono en los dos casos.
- **Toda cifra con unidad y con separador de miles.** «1.200 por segundo», «41 ms», «99,6 %». En inglés, «1,200 per second» y «99.6%».
- **Un botón es un verbo.** «Correr», «Comparar», «Crear link», «Copiar». Nunca «OK» ni «Aceptar».
- **Sin emoji y sin jerga de mercadeo.** Nunca «revoluciona», «impulsado por IA», «sin esfuerzo», «irrompible», «cero caídas».
- **La palabra técnica llega después de la idea.** Primero «una sobrecarga aquí puede mantenerse sola»; el nombre «colapso metaestable» va en la lección, para quien quiera buscarlo.

| Situación | Ductila dice | Ductila no dice |
| --- | --- | --- |
| Titular | Diseña sistemas que ceden sin romperse. | La plataforma definitiva de resiliencia. |
| El diseño no aguantó | No aguantó. Entre los segundos 50 y 70 atendió el 52,4 % (pedía 95 %). | ¡Ups! Tu sistema colapsó. Inténtalo de nuevo. |
| El diseño aguantó | Aguantó. 9 de 10 variaciones. | ¡Felicidades! Eres un experto en escalabilidad. |
| Cedió y se recuperó | Cedió y se recuperó. Así se ve un sistema dúctil. | Casi lo logras. |
| Una causa | Reintenta hasta 3 veces sin esperar entre intentos. | Tus reintentos están mal configurados. |
| Un replay que cambió | El nivel cambió desde que se hizo este replay. El resultado puede variar. | Error: versión incompatible. |
| Un experimento que no coincide | No coincide: el motor se desvía 19,4 % del sistema real con 8 clientes. | Resultados aproximados. |
| Navegador sin WebGL | Este navegador no puede dibujar la vista isométrica. Usa la vista 2D. | Error de WebGL. |

Textos que ya hablan así y se quedan: «El pico terminó. La caída, no.» · «Quien lo abra corre la misma simulación y obtiene el mismo resultado.» · «Pasado su mejor punto, más conexiones atienden menos.» · «El trabajo del fondo de la cola se hace para nadie.»

## Color

Los nombres vienen del taller y de la obra: cal, pizarra, salvia, petróleo, cobre, acero. Cada token dice en su nota cómo se llama hoy en el código.

- `cal` es el fondo de toda página y `capa` la superficie de tarjetas, lienzo y gráficas. Se separan con `linea`. **No hay sombras en Ductila**: nada flota.
- `petroleo` es el color de la marca y **el único color de acción**: botón principal, vista elegida, enlace, curva de lo atendido. Texto encima en `sobre-petroleo`. Un botón principal por pantalla.
- `cobre` es el metal dúctil y **marca dónde está la atención**: foco del teclado, componente elegido, cursor del tiempo, número del nivel, diseño A de una comparación. No es un color de acción ni de estado. Mide 4,1:1 sobre `cal` en el tema claro: sirve para trazos, anillos y cifras de 24 px o más, y no para texto pequeño.
- Tres colores de estado, y solo de estado: `aguanto` (aguantó, holgado, cumplido), `cede` (cerca del límite, aviso) y `fragil` (no aguantó, sobrecargado, fallo inyectado). **Un estado nunca es un botón**, y nunca viaja solo en el color: lleva una palabra o una cifra al lado.
- `llegadas` y `acero` son de las visualizaciones: la curva punteada de lo que llega y el cuerpo de las estructuras isométricas. Solo trazo y relleno, nunca texto.
- Hay dos temas, `claro` y `oscuro`, y la aplicación sigue el del sistema de quien la abre. En oscuro, `petroleo` sube a un verde agua para conservar el contraste.
- Texto sobre fondo pasa AA en los dos temas; la medida está en la nota de cada token. Las dos excepciones conocidas están en «Lo que falta decidir».

## Tipografía

- Una sola familia: **Outfit**, en tres pesos. 600 para títulos, nombres y el veredicto; 400 para todo lo que se lee; 300 queda cargado y hoy no se usa.
- Outfit es geométrica y de curvas suaves, con esquinas apenas redondeadas: serena sin ser infantil. No hay una segunda familia para el texto ni una monoespaciada.
- El logotipo es la palabra en minúsculas en Outfit 600 con `letter-spacing: -0.02em`.
- Los títulos de sección van en `rotulo`: 13 px, mayúsculas, en `pizarra`. La jerarquía la hacen el tamaño y el peso, no el color.
- **Toda cifra que se compara va con `font-variant-numeric: tabular-nums`**: barras de uso, tablas de comparación, totales.
- El texto de lectura es de 15 px con interlínea 1,5. Los supuestos van a 12 px en `pizarra`: pequeños, y siempre presentes.

## Formas y espacio

- **Esquinas apenas redondeadas.** `radio-chico` (4) para barras, `radio-control` (6) para botones y campos, `radio-tarjeta` (10) para superficies. No hay píldoras ni círculos: una barra de acero doblada no es una burbuja.
- **El borde lleva el significado.** 1 px separa, 1,5 px marca un estado en el veredicto y las insignias, 2 px dice cómo va un componente. Nunca un relleno de color para decir un estado.
- Espacios: `espacio-2` entre controles, `espacio-3` entre tarjetas, `espacio-4` de margen lateral.
- La pantalla de juego tiene dos columnas: el lienzo y la gráfica a la izquierda, y a la derecha un panel de `panel` (360 px) con veredicto, inspector y resultados. En pantallas angostas el panel baja.
- Foco del teclado: anillo de 2 px en `cobre`, a 2 px del borde, en todo lo que se toca.

## Movimiento

- **El movimiento es el dato.** Lo único que se mueve es la corrida: las llamadas por las vigas, el uso que sube, la cola que se llena. Nada se anima para decorar.
- No hay transiciones de entrada, ni confeti, ni indicadores giratorios.
- Con `prefers-reduced-motion` la corrida no se reproduce sola: se muestra en su último instante y el tiempo se recorre a mano con el control.

## Logotipo

**La d que cede.** Diego la eligió el 3 de diciembre de 2026 entre tres propuestas, con una condición que la define: **junto a la palabra, el símbolo es la primera letra.** No hay un símbolo y después «ductila»; la d del símbolo ocupa el lugar de la d y sigue «uctila».

- La letra d, con la punta del tallo doblada. Un tallo frágil se habría partido; este cedió. El doblez es de `cobre`, el metal dúctil; el resto, de `petroleo`.
- **Dos formas del mismo dibujo.** Dentro de la palabra la d toma el grosor de las letras de Outfit 600, el pie recto y la altura de la l. Sola, como símbolo, es más fina y de puntas redondas, y se lee a 16 px.
- Dos tintas, y no se intercambian. Sobre fondo oscuro, la versión `-dark`: verde agua y cobre claro. Sobre `petroleo`, la palabra en `cal` y el doblez en cobre claro.
- El símbolo solo va donde la palabra no cabe: favicon, ícono, avatar. El ícono es el símbolo al 60 % sobre un cuadrado `petroleo` de esquinas redondas.
- Margen mínimo alrededor: el alto de la x de la palabra. Logotipo, mínimo 20 px de alto; símbolo, mínimo 16 px.
- No se deforma, no se inclina, no lleva sombra ni degradado, y nunca se escribe «ductila» con una fuente al lado del símbolo.
- Los archivos están en Assets, grupo Logos, con la palabra en curvas: no dependen de tener Outfit instalada.

Las otras dos propuestas quedan en el mismo grupo, como registro:

| Propuesta | Idea | Por qué no |
| --- | --- | --- |
| A · La viga | Una viga sobre dos apoyos cede bajo una carga. | A 16 px los apoyos se pierden; puede leerse como una cara o una balanza. |
| C · La curva de fluencia | La curva de carga contra deformación de un material dúctil. | Puede leerse como una gráfica de crecimiento cualquiera. |

## Lo que falta decidir

- **Llevar el logotipo a la aplicación.** Favicon, barra superior e imagen de vista previa. Hoy la aplicación escribe «ductila» con la fuente y no tiene favicon.
- **Probar el logotipo con gente.** A tamaños chicos la d doblada puede leerse como una «a». Vale mostrarlo a cinco personas sin contexto y preguntar qué dice.
- **El nombre.** «Ductila» es provisional: falta la búsqueda formal de marca (clases 9, 41 y 42) en Colombia, Estados Unidos y la Unión Europea, y el dominio definitivo.
- **`cede` y `cobre` son hoy el mismo color.** Un color que marca la atención no debería ser también un estado. Vale medir un ámbar propio para `cede`.
- **El cobre como texto pequeño.** Las insignias de aviso lo usan a 13,5 px sobre `capa`: 4,3:1, por debajo de 4,5:1. Este sistema ya las muestra con texto en `tinta`; falta llevarlo a la aplicación.
- **El borde de campos y botones.** `linea` mide 1,3:1 sobre `cal`, y un control pide 3:1. Falta un token de borde de control más oscuro.
- **La altura de lo que se toca.** Los botones miden 34 px y los de la barra de herramientas 27 px, por debajo de 44 px. Importa si el replay se abre en el teléfono.
- **El peso 300 de Outfit** se descarga y no se usa. O se usa para el texto de entrada, o se deja de cargar.
- **Personaje.** No hay, y la recomendación es que no haya: el protagonista es la estructura que cede o se parte.
