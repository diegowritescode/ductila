# E-15 · Clips de caídas reales

- **Estado:** preparado el 2026-12-06. Los clips de Square y de Slack están listos, en español y en los dos
  formatos. El de Heroku también, desde el arreglo del punto de quiebre (H60, sección 3): se graba con el sitio
  que ya lo tiene. El de GitHub 2026, la caída reciente, tiene guion y se graba después del despliegue de H63
  (sección 3). Falta que Diego los publique: dónde, cuándo y con qué texto lo decide él.
- **Desde el 2026-12-10** ([09](../09-jugar-sin-cuenta.md), sección 8): el ejercicio de Square se abre sin cuenta.
  Los de Slack, Heroku y GitHub piden cuenta: el clip lleva a la puerta, donde se cuenta la visita, y la cuenta
  creada ahí cuenta para el lugar. La señal no cambia.
- **Base:** [07, sección 5](../07-rumbo.md) (experimento 3) y
  [F, "Seis experimentos baratos"](../research/F-mercado-y-diferenciacion.md#seis-experimentos-baratos-deciden-si-vale-la-pena-seguir).
  Cómo se cuenta de dónde llega la gente: [ADR-027](../adr/ADR-027-shared-exercise-links.md).
- **Propone:** Claude. **Decide:** Diego, qué se publica, dónde y cuándo.

## 1. Qué decide

Si un clip corto de una caída real trae gente que entra a probar Ductila. Es la apuesta de 07: las caídas
reales son el contenido estrella y el material para darse a conocer.

## 2. Señal para seguir

Fijada antes de medir: **al menos un lugar trae 100 cuentas o más.** F la pone en registros de la lista de
espera. Aquí se cuenta en cuentas, porque el enlace lleva al ejercicio y no a la lista (ADR-027): quien
crea una cuenta vino a probar. Es una propuesta, no evidencia.

`pnpm refs` dice si se cumple. También muestra, por lugar, cuánta gente abrió el ejercicio, cuánta corrió
un diseño y cuánta lo resolvió. Así se ve dónde se pierde la gente.

## 3. Los clips

Uno por incidente, en dos formatos:

| Formato | Tamaño | Para |
|---|---|---|
| Vertical | 1080 × 1920 | Reels, Shorts, TikTok, historias |
| Horizontal | 1920 × 1080 | LinkedIn, X, YouTube, foros |

Duran unos 25 segundos y tienen cuatro partes:

1. **El gancho**, unos 3 segundos: la empresa, la fecha y una frase del caso. Por ejemplo: "El inicio de
   sesión de Square no pudo usar su almacén Redis durante casi dos horas, y los pagos se detuvieron".
2. **La corrida** del diseño inicial en la maqueta, con frases que siguen lo que pasa. Va despacio donde
   pasa algo y rápido donde no.
3. **La repetición del quiebre**, con la tarjeta "Dónde se rompió primero", en las mismas palabras que el
   sitio.
4. **El cierre**: la pregunta del ejercicio, "Resuélvelo en Ductila" y el dominio. Abajo, una línea con
   lo que simplifica el modelo. Por ejemplo: "aquí son 10 reintentos, no 500".

Las frases están en [tools/clips/scripts.mjs](../../tools/clips/scripts.mjs), en español y en inglés.
Cada frase sale del caso del ejercicio, que cuenta solo lo que dice el informe público, y se revisó contra
la corrida.

**Cómo se graban.** Con ffmpeg instalado, desde la raíz del repositorio:

```bash
node tools/clips/record.mjs                       # los tres, en español, en los dos formatos, en .clips/
node tools/clips/record.mjs --locale en           # en inglés
node tools/clips/record.mjs --only slack-2021 --format vertical
```

El guion abre el reproductor público del sitio (`/embed`) con el diseño inicial de cada incidente y lo
graba cuadro por cuadro. Por defecto usa el sitio en producción; `--base http://localhost:3000` usa otro.
Cada clip tarda menos de un minuto.

**El de Heroku no tiene tarjeta de quiebre.** Hasta H60, el punto de quiebre marcaba un dyno como lleno en el
segundo 0,9 y a los demás poco después, porque cada dyno atiende una solicitud a la vez y una fila corta
basta. La maqueta mostraba todos los dynos derrumbados desde el primer segundo, al revés de la historia:
capacidad de sobra, y una solicitud de cada cien que tarda demasiado. Ahora una saturación cuenta solo si se
sostiene 3 segundos ([06, sección 4](../06-correr-como-intento.md#4-el-punto-de-quiebre)). Los dynos se llenan
por momentos y nada se derrumba, como cuenta el caso. Un clip grabado antes del arreglo no sirve: hay que
grabarlo otra vez.

**El cuarto: GitHub 2026.** F pide cuatro clips: los tres incidentes y una caída reciente. La reciente es la
de GitHub del 17 de agosto de 2026 (H63): un pico nuevo llenó el sidecar de la malla, que no crecía con la
carga; la falla pasó a los balanceadores y al gateway, y los reintentos de los clientes multiplicaron las
solicitudes al servicio de tokens. Su ejercicio tiene caso con fuente y su guion está en
`tools/clips/scripts.mjs`. Se graba después del despliegue, y sale en una segunda tanda, una semana después
de los tres primeros.

## 4. Cómo se comparte

Cada publicación lleva el clip, un texto y un enlace al ejercicio con el lugar al final:

```text
https://ductila.deviego.xyz/es/play/square-2017?ref=linkedin
https://ductila.deviego.xyz/es/play/slack-2021?ref=sysarmy
```

- **Un nombre por lugar**, en minúsculas, con números y guiones: `linkedin`, `x`, `sysarmy`,
  `discord-backend`. El reporte separa por ejercicio, así que no hace falta poner el incidente en el
  nombre.
- **Nunca el nombre de una persona.**
- **No uses aquí el enlace de la lista de espera.** La lista queda para la preventa (experimento 2): promete
  avisar cuando abra el plan de pago.
- Quien abre el enlace sin cuenta ve el caso completo y puede crear una cuenta ahí mismo.

**Textos de ejemplo,** para ajustar a la voz de cada lugar:

> **Square, 2017.** El 16 de marzo de 2017, el inicio de sesión de Square no pudo usar su almacén Redis
> durante casi dos horas, y los pagos se detuvieron. Una ruta del código reintentaba hasta 500 veces, sin
> esperar. En Ductila lo puedes correr: el almacén se pone lento cinco segundos y los reintentos hacen el
> resto. ¿Qué cambiarías para que se recupere solo?

> **Heroku, 2013.** Durante años, clientes de Heroku vieron solicitudes lentísimas que sus cifras no
> explicaban. En 2013, Heroku contó por qué: su router repartía al azar, y un dyno con Rails atendía una
> solicitud a la vez. Seis dynos con capacidad de sobra, y aun así una solicitud de cada cien tarda
> demasiado. ¿Cómo repartirías las solicitudes, sin pagar más dynos?

> **Slack, 2021.** El 4 de enero de 2021, primer lunes laboral del año, el tráfico volvió a Slack de golpe.
> Su capa web se había achicado en las fiestas, y el servicio que prepara los servidores nuevos no dio
> abasto. ¿Cómo harías que la capa web aguante el regreso?

## 5. Cómo se lee

```bash
pnpm refs
```

Una línea por lugar con las visitas, las cuentas, las corridas y los ejercicios resueltos. Después, lo
mismo por lugar y ejercicio. Al final, si la señal se cumple. Los conteos no tienen datos personales.

Conviene esperar una semana después de cada publicación antes de leerla.

## 6. Lo que se cuida

- **Los nombres de las empresas** salen de sus informes públicos, como en el caso de cada ejercicio. Los
  clips no usan logos ni dan a entender que Ductila tiene relación con ellas.
- **Es una simulación.** El gancho lo dice ("Así se ve en una simulación"), y el cierre dice qué simplifica
  el modelo.
- **El estudio E-12 no se toca:** los clips no muestran el nivel 1 ni las lecciones.

## 7. Qué sigue según el resultado

- **Un lugar trae 100 cuentas o más:** ese canal funciona. Siguen más clips para ese canal, la caída
  reciente y, con la lista de espera, la preventa (experimento 2).
- **Ninguno llega:** se mira dónde se pierde la gente. Si casi nadie abre el enlace, el problema es el clip
  o el canal. Si abren y no crean cuenta, es la entrada al ejercicio. Si crean cuenta y no corren nada, es el
  ejercicio. Cada caso pide un cambio distinto antes de publicar otra vez.

## Enmienda, 2026-12-07: el ejercicio se juega sin cuenta

Diego eligió la opción C de [09](../09-jugar-sin-cuenta.md) antes de publicar: quien llega de un clip juega el
ejercicio sin cuenta, y la cuenta se ofrece después del primer pase. La señal de la sección 2 no cambia: un lugar
trae 100 cuentas o más. Es más difícil de cumplir que antes, porque nadie necesita una cuenta para probar.

Cambia el orden de los pasos y, con él, la lectura de la sección 7. `pnpm refs` muestra los mismos cuatro
conteos, pero ahora la gente abre, corre, resuelve y después crea la cuenta:

- Si abren y no corren nada, el problema es la entrada al ejercicio: el caso o el primer paso.
- Si corren y no resuelven, es el ejercicio.
- Si resuelven y no crean cuenta, es la oferta de guardar el avance.

Cada paso se cuenta una vez por pestaña ([ADR-027](../adr/ADR-027-shared-exercise-links.md), enmienda).
