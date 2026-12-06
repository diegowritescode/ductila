# E-12 · Reclutamiento y después

- **Estado:** listo para reclutar, 2026-12-05. La prueba se ensayó en producción ese día y quedó en 0
  sesiones. Recluta Diego; los mensajes de abajo son para copiar y ajustar.
- **Protocolo y criterios:** [E-12, sección 11](E-12-ciudad-y-lecciones.md#11-protocolo-de-la-prueba).
  Nada de esta página los cambia.
- **Decide:** Diego. Los mensajes, la cuenta y el plan de la sección 5 son propuestas de Claude.

## 1. Cuántas personas hacen falta

El reporte no dice nada de un criterio hasta tener **5 sesiones terminadas por versión**
(`CRITERIA.minPerVersion` en [`lib/study.ts`](../../apps/web/lib/study.ts)). El criterio de
comprensión mira solo el estrato **empieza**, así que pide 5 terminadas en 2D y 5 en ciudad **entre
quienes empiezan**: al menos 10 principiantes que terminen. El servidor parte cada estrato por mitades,
así que esos 10 quedan 5 y 5.

El plan de la sección 9 dice "de 10 a 20 personas, la mitad con poca experiencia". Con 10 personas
habría unos 5 principiantes, y el criterio de comprensión se quedaría en "insuficiente". Los
principiantes también cubren los criterios sobre todos, porque cuentan en su versión.

| Quién | A cuántos invitar | Para qué |
|---|---|---|
| Empieza (nunca ha programado, está aprendiendo, o trabaja hace menos de 2 años) | Unos 15, para que terminen al menos 10 | Los tres criterios |
| Sabe (trabaja hace 2 años o más) | De 4 a 6 | Describe cómo le va a quien ya sabe. No cambia ningún criterio |

Cuántos de los que abren el link terminan no se sabe todavía: ver el reporte después de las primeras
cinco personas y ajustar.

## 2. Antes de mandar el link

- **Ensayo en producción, 2026-12-05.** Dos sesiones del estrato empieza, con un navegador
  automatizado. La primera quedó en ciudad y se dibujó como ciudad; la segunda, en 2D, por el reparto.
  Las dos terminaron con su código, y `report` y `csv` las leyeron. Después se borraron con
  `delete` y el estudio volvió a 0 sesiones.
- Si vuelves a probar tú, apunta el código del final y bórralo: `pnpm study delete <CÓDIGO>`. Una
  sesión de prueba que se queda cuenta en el reparto y en los criterios.

## 3. Mensajes

Qué decir y qué no:

- Decir: es corto (unos 20 minutos), mejor en computador, sin cuenta y anónimo, y al final hay un
  código para borrar las respuestas.
- **No decir que hay dos versiones**, ni que se compara una ciudad con un diagrama, ni qué se espera
  que gane. Quien lo sabe antes puede cambiar cómo responde. La última pregunta muestra las dos
  versiones; eso basta.
- No prometer nada a cambio que no esté decidido.

**WhatsApp o mensaje directo, a alguien que conoces:**

> Hola, ¿me ayudas con algo de 20 minutos? Estoy construyendo Ductila, una herramienta para aprender
> cómo se comportan los sistemas de software cuando les llega mucha gente. Necesito que personas reales
> prueben una lección corta y un nivel. No hace falta cuenta y es anónimo. Mejor desde un computador:
> https://ductila.deviego.xyz/es/study/e12
> Al final te da un código; si después quieres que borre tus respuestas, me lo mandas.

**Publicación en LinkedIn o en una comunidad (estudiantes, bootcamps, grupos de programación):**

> Busco personas que estén aprendiendo a programar, o que lleven poco tiempo trabajando, para probar
> una lección de Ductila: una herramienta para entender por qué un sistema se cae cuando le llega más
> gente de la que puede atender. Son unos 20 minutos, sin cuenta y anónimo, mejor en computador.
> Si ya llevas años programando, también me sirve tu opinión.
> https://ductila.deviego.xyz/es/study/e12

**A un profesor o a quien coordina un curso o bootcamp:**

> Hola, [nombre]. Estoy construyendo Ductila, una herramienta para aprender cómo se comportan los
> sistemas de software bajo carga, y estoy probando una lección con personas que empiezan. ¿Podrías
> compartir este link con tus estudiantes? Son unos 20 minutos, en computador, sin cuenta y anónimo;
> no se guarda nombre, correo ni dirección IP: https://ductila.deviego.xyz/es/study/e12
> Con gusto te cuento los resultados cuando termine la prueba.

Para personas que no hablan español existe `https://ductila.deviego.xyz/en/study/e12`.

## 4. Seguimiento

Desde la raíz del repositorio, en tu computador:

```bash
pnpm study              # el reporte: cada versión y estrato, cuántas sesiones faltan, y los criterios
pnpm study csv > e12.csv
pnpm study delete K7P2QX
```

Lo mismo en una página, sin terminal: `https://ductila.deviego.xyz/es/study/e12/results`, con la sesión
iniciada en tu cuenta. Solo la ven las cuentas a las que diste acceso, una vez, con
`pnpm study grant <tu correo>`; para cualquier otra persona la página no existe.

El reporte dice cuántas sesiones terminadas faltan entre quienes empiezan, y cuántas personas más
supone eso. Cuando dice "Enough finished sessions for every criterion", cada criterio ya responde sí
o no, y se puede dejar de reclutar o seguir para tener números más estables.

## 5. Después del E-12

Lo que cambió desde la sección 9: las lecciones 2 a 13 ya existen en 2D, y la lección 1 en las dos
versiones. Todas siguen sin enlace en el sitio hasta que la prueba termine. La sección 9 decide el
estilo; las acciones de cada fila son la propuesta de Claude.

| Resultado del reporte | Qué dice la sección 9 | Qué se haría |
|---|---|---|
| "Neither version helps": sí | El problema es el guion, no el estilo | Revisar el guion de la lección 1 con las respuestas (predicciones, preguntas, dónde se quedó cada persona en el nivel), y si el problema se repite en las otras, también esas. Las lecciones siguen sin enlace. Pasa antes que cualquier otra fila |
| La ciudad no es peor en transferencia y mejora la comprensión de quien empieza | La ciudad se queda en las lecciones | Enlazar las lecciones desde el sitio, con la lección 1 en ciudad. Agregar la ciudad a las demás una por una; Diego elige el orden |
| La ciudad es peor en transferencia | Las lecciones van en 2D; la ciudad, a lo sumo, en la landing | Enlazar las lecciones desde el sitio, todas en 2D |
| La ciudad no es peor, pero no mejora la comprensión | La ciudad se queda solo si cumple las dos | Igual que la fila anterior: 2D, que ya existe y cuesta menos |

"Enlazar desde el sitio" sería: enlazar desde el inicio la página que lista las lecciones,
`/es/learn`, que ya existe sin enlace, y en cada nivel un enlace a su lección antes de jugarlo.
Diego decidió el 2026-12-05 esperar al fin del E-12 para hacerlo: las lecciones enseñan lo que la
prueba mide, y quien las vea antes llega sabiendo las respuestas. Que los buscadores las indexen es otra decisión de Diego.
