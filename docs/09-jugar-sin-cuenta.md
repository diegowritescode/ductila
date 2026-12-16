# 09 · Jugar sin cuenta

- **Estado:** decidida el 2026-12-07: Diego eligió C ("si, opción C"). Construida en H68 (sección 7).
  Enmendada el 2026-12-10: sin cuenta se abre una muestra, uno de cada tipo; el resto pide cuenta (sección 8,
  H102).
- **Pidió:** es la decisión que quedó abierta en [08](08-ruta.md), sección 6 ("Jugar sin cuenta es otra decisión,
  todavía abierta"), y en el análisis del proyecto del 2026-12-07.
- **Base:** [E-15](experiments/E-15-clips-de-caidas.md) (los clips y su señal), [ADR-027](adr/ADR-027-shared-exercise-links.md)
  (los enlaces con `?ref=`) y el código de hoy.
- **Propone:** Claude. **Decide:** Diego.

## 1. Por qué decidir ahora

El plan de los clips los publica el miércoles 9 de diciembre. Quien llega de un clip lee el caso completo y
puede ver las lecciones sin cuenta. Para correr el ejercicio, que es lo que Ductila tiene de distinto, tiene
que crear una cuenta con correo y contraseña.

Si la regla cambia después de publicar, las cifras de antes y de después no se comparan. Conviene decidir
antes del 9.

## 2. Lo que hay hoy

- **Una lección se ve sin cuenta; un ejercicio, no.** Sin sesión, `/play/<id>` muestra `LevelGate`: el caso,
  la meta, las lecciones de antes y los botones para entrar.
- **El motor corre en el navegador.** Una corrida sin cuenta no le cuesta nada al servidor.
- **El avance ya vive en el navegador.** `lib/progress.ts` lo guarda en `localStorage` y, con sesión, también
  en el servidor, que corre el diseño otra vez y lo califica. Al iniciar sesión conserva lo local; un nivel que
  solo estaba en el navegador se sube en su siguiente corrida. Las estrellas también se miden en el navegador.
- **Los intentos y las lecciones vistas** viven solo en el navegador, con cuenta o sin ella.
- **No hay correo saliente.** Quien olvida su contraseña no puede recuperarla.
- **`pnpm refs` cuenta cuatro pasos por lugar:** la visita, una cuenta creada en el camino, la primera
  corrida y el primer pase.

Abrir el juego es poco código: casi todo ya funciona sin sesión.

## 3. Las opciones

| | Qué cambia | A favor | En contra |
|---|---|---|---|
| A | Nada: la cuenta se pide para jugar | La regla de E-15 queda como se fijó. Cada cuenta es alguien con intención | Hay un muro entre el clip y lo distinto del producto. Una contraseña nueva, sin forma de recuperarla, es un costo alto para probar |
| B | Todo abierto. La cuenta solo guarda el avance entre navegadores | La menor fricción. Coincide con la ruta, cuyas lecciones ya son abiertas | Nada invita a crear cuenta: se pierde el contacto con quien juega |
| C | Abierto, y la cuenta se ofrece después del primer pase: "Guarda tu avance y tus estrellas" | La fricción llega después del valor. La cuenta sigue midiendo intención, ahora de alguien que ya jugó | Más trabajo que B: una tarjeta y su texto |

## 4. Recomendación: C, antes del 9

- **El ejercicio se abre sin cuenta.** El caso se abre primero, como hoy con cuenta (`CaseView`). Las lecciones
  de antes siguen arriba.
- **Después del primer pase sin sesión,** una tarjeta bajo el veredicto ofrece crear la cuenta para guardar el
  avance y las estrellas en cualquier navegador. Lleva `next` y `?ref=`, así que la cuenta sigue contándose para
  el lugar del enlace.
- **Al crear la cuenta, todo el avance del navegador se sube de una vez,** no nivel por nivel en la siguiente
  corrida.
- **No cambia:** la ruta, las lecciones, el Lab, los replays compartidos, el estudio E-12 (no usa cuenta) ni
  `/api/progress`, que sigue pidiendo sesión.

**La señal de E-15 no cambia: un lugar trae 100 cuentas.** Abrir el juego no la hace más fácil, sino más
difícil, porque nadie necesita una cuenta para probar. Una cuenta creada después de pasar un ejercicio dice
más que una creada para poder empezar. `pnpm refs` sigue mostrando además las corridas y los pases por lugar,
para ver dónde se pierde la gente.

## 5. Riesgos

- **Menos cuentas en números absolutos.** Es el costo de C. Las corridas y los pases por lugar dicen si la
  gente juega igual.
- **Avance perdido.** Quien juega sin cuenta y borra el navegador pierde su avance. La tarjeta lo dice.
- **Abuso.** Sin cuenta no se escribe nada en el servidor salvo lo que ya se cuenta sin identificador (eventos
  con consentimiento, `ref_step`). No se abre ninguna superficie nueva.

## 6. Si Diego elige C

Un PR antes del 9 con lo siguiente:

- el ejercicio sin la puerta (`LevelGate` se retira; el caso lo abre `CaseView`);
- la tarjeta después del primer pase;
- la subida del avance al crear la cuenta;
- sus pruebas de punta a punta;
- las enmiendas a ADR-027 y a E-15.

## 7. Lo construido (H68)

- **Sin puerta.** `/play/<id>` abre `Play` con o sin sesión. `LevelGate` y sus piezas (`GateLinks`, `RefVisit`,
  `CaseSeen`) se fueron; el caso lo abre `CaseView`, como antes con cuenta.
- **La tarjeta** (`SaveCard`) aparece bajo el veredicto cuando un nivel queda resuelto sin sesión: "Guarda tu
  avance y tus estrellas". Sus enlaces vuelven al mismo nivel, con `?ref=` si el enlace lo traía. No aparece en
  el sandbox ni en el estudio E-12.
- **La subida.** Un nivel jugado sin sesión queda marcado en el navegador. Al crear la cuenta o entrar, todos
  los marcados se suben de una vez y el servidor corre cada diseño otra vez, como siempre. Un nivel resuelto y
  después roto sube primero el diseño que pasó, tomado de los intentos, y después el último.
- **Al salir** se borra el avance del navegador: quien lo use después empieza de cero. El avance sigue en la
  cuenta.
- **Los pasos de `?ref=`** se cuentan una vez por pestaña, no por carga de página: la corrida y el pase después
  de crear la cuenta no cuentan otra vez. La pestaña recuerda qué pasos contó, sin identificador, y lo olvida
  al cerrarse. La página de privacidad lo dice.
- **Enmiendas:** [ADR-022](adr/ADR-022-accounts-with-a-password.md), [ADR-027](adr/ADR-027-shared-exercise-links.md)
  y [E-15](experiments/E-15-clips-de-caidas.md).

## 8. Enmienda del 2026-12-10: una muestra sin cuenta (H102)

Diego vio que, sin entrar, el menú lleva a todas las lecciones y a todos los ejercicios. Pidió bloquearlos o dejar
"el mejor nivel de cada uno" para probar Ductila sin cuenta, y pedir la cuenta para el resto, con un componente
bonito en la página.

**Qué se abre sin cuenta** ([`lib/open.ts`](../apps/web/lib/open.ts)), uno de cada tipo:

| Tipo | Abierto | Por qué ese |
|---|---|---|
| Lección | 1, "¿Por qué se cae una API?", y la 11, la de Square | El botón principal del landing abre la 1. La 11 cuenta la caída abierta |
| Nivel | 1, "Más tráfico que servidores" | Es el que cuenta la maqueta del landing y el final de la lección 1 |
| Caída real | Square 2017 | La lista de espera y el primer clip llevan ahí |
| Reto | 1, el acortador de URLs | El primero de la ronda de entrevista |
| Propuesta de IA | 1, "El checkout a prueba de fallos" (H106) | Es la primera de su tipo, y la idea se entiende sin haber visto nada más |
| Plantilla | 1, el monolito | El sandbox más simple |

**Lo demás pide cuenta.** Sin sesión, `/play/<id>` y `/learn/<id>` de algo cerrado muestran `Locked`: qué es (el
título y el resumen), una maqueta dibujada de un bloque cercado tras un portón con candado (`LockedArt`, en el
estilo de la página de entrar), qué abre una cuenta y una tarjeta con "Crear cuenta gratis", "Ya tengo cuenta" y lo
que se abre sin cuenta. Al entrar vuelve al mismo lugar, con el diseño compartido (`#d=`) y el `?ref=` si los traía.

**Las listas lo marcan.** En Ejercicios y en Lecciones, quien no tiene sesión ve "Sin cuenta" en lo abierto y un
candado con "Con cuenta" en lo demás, y en la columna de al lado cuántos se abren sin cuenta ("5 de 30", "2 de
21") con los botones para entrar. Lo que sigue se elige entre lo abierto.

*Cambio del 2026-12-10 (H104), pedido por Diego:* la marca chica no se notaba en el computador. Ahora lo abierto
resalta con borde verde y "Sin cuenta · Pruébalo"; lo cerrado se ve apagado, con borde punteado y un candado, y
vuelve a verse al pasar el cursor. El botón "Siguiente" de un nivel y las lecciones de antes llevan candado cuando
piden cuenta. Sin sesión, ni el menú ni el pie de página muestran "Ruta", que llevaba a la presentación (H105). Por lo
mismo, el enlace para volver de una página lleva a Ejercicios, y el del final de una lección, a Lecciones (H106).

**No cambia:** lo de la sección 7 para lo abierto (la tarjeta tras el pase, la subida del avance), el Lab, El
modelo, los replays compartidos (`/r/<id>`), el reproductor (`/embed`) ni el estudio E-12. Sin cuentas en el
servidor, todo sigue abierto.

**Lo que hay que saber:**

- **Los clips.** El de Square lleva a un ejercicio abierto. Los de Slack, Heroku y GitHub llevan a la puerta: ahí
  se cuenta la visita, y la cuenta creada desde ahí cuenta para el lugar ([E-15](experiments/E-15-clips-de-caidas.md)).
- **La puerta no es un secreto.** Decide qué muestra la página. Los archivos de los ejercicios siguen públicos en
  el repositorio y el motor corre en el navegador.
- **Enmiendas:** [ADR-022](adr/ADR-022-accounts-with-a-password.md), [ADR-027](adr/ADR-027-shared-exercise-links.md)
  y [E-15](experiments/E-15-clips-de-caidas.md).
