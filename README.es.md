<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/ductila-mark-dark.svg" />
  <img src="brand/ductila-mark.svg" width="76" alt="Ductila" />
</picture>

# Ductila

**Diseña sistemas que ceden sin romperse.**

Recibes una arquitectura de software que falla bajo carga. La ves ceder segundo a segundo, la
cambias y la vuelves a correr hasta que aguante. En el navegador, con cifras que puedes comprobar.

[![En vivo](https://img.shields.io/badge/en%20vivo-ductila.deviego.xyz-0F3B46)](https://ductila.deviego.xyz)
[![Motor](https://img.shields.io/badge/motor-0.9.2%20determinista-B8632B)](packages/README.md)
[![Pruebas](https://img.shields.io/badge/pruebas-311%20%2B%2061%20recorridos%20en%20navegador-3FA48F)](docs/repository.md)
[![Registros de decisión](https://img.shields.io/badge/registros%20de%20decisi%C3%B3n-22-0F3B46)](docs/adr/README.md)
[![Licencia](https://img.shields.io/badge/licencia-propietaria-555)](LICENSE)

[**En vivo**](https://ductila.deviego.xyz) · [Documentación](docs/README.md) ·
[Arquitectura](docs/architecture.md) · [Decisiones](docs/adr/README.md) ·
[Resultados del Lab](packages/lab/README.md) · [Read in English](README.md)

<img src="docs/assets/readme/social-preview.png" alt="Ductila: «Design systems that bend without breaking». Al lado, la escena 3D del nivel 1 rompiéndose bajo carga, el veredicto de esa corrida («It did not hold») y la comparación que prueba el arreglo con el mismo tráfico" width="100%" />

</div>

## Qué hace

Cada escenario empieza como un diseño que se rompe: una API que no da abasto, una caché que provoca
una estampida, reintentos que convierten un tropiezo en una caída. Dibujas el arreglo en un lienzo
(más instancias, una cola, un circuit breaker, backoff con presupuesto), lo corres, y el motor te
dice si ahora cumple el objetivo, con las solicitudes atendidas, la latencia y dónde se formó la
cola.

Lo que importa es la comparación, no la predicción. Dos diseños reciben exactamente el mismo
tráfico y los mismos números aleatorios, en varias semillas, así que "el tuyo es mejor" quiere decir que
el tuyo es mejor, no que tuvo más suerte. Cada cifra dice la versión del motor y los supuestos en que se
apoya.

| Qué hay | Qué enseña | Dónde |
|---|---|---|
| 17 niveles | Una idea cada uno, en orden: capacidad, caché, reintentos, colas, descarte de carga, autoescalado, perder una zona, demasiadas conexiones, mensajes que siempre fallan, réplicas de lectura, de qué puede prescindir una página, un reintento que cobra dos veces, un balanceador que revisa | `/play/<nivel>` |
| 4 incidentes reales | Modelos simplificados de fallas que una empresa contó en público | `/play/<incidente>` |
| 3 retos de entrevista | Preguntas clásicas de diseño de sistemas, como diseños que deben aguantar variaciones | `/play/<reto>` |
| 1 propuesta de IA | Un diseño que un asistente de IA dibujó y explicó muy bien, para correrlo, dudar y arreglarlo | `/play/<propuesta>` |
| Un sandbox | 5 diseños que funcionan, para cargar, romper y comparar libremente | `/play/<plantilla>` |
| Comparar | Tu diseño contra el inicial con el mismo tráfico, en 5 semillas | en cada escenario |
| Replays | Un link corto que vuelve a correr exactamente la misma simulación para cualquiera, con o sin cuenta | `/r/<id>` |
| Embed | El reproductor de replays en otro sitio, con atribución o con licencia | `/embed/...` |
| Strukt Lab | El motor frente a un sistema real, publicado coincida o no | [`/lab`](https://ductila.deviego.xyz/es/lab) |

## Cómo funciona

```mermaid
flowchart LR
    U((Jugador)) -->|dibuja| D["Diseño<br/>lienzo 2D o vista isométrica"]
    D --> M["Modelo JSON<br/>validado con Zod"]
    M --> W[["Web Worker<br/>motor de eventos discretos"]]
    S["Escenario<br/>tráfico, semilla, objetivo"] --> W
    W --> R["Corrida<br/>métricas por segundo"]
    R --> V{"¿Cumple el objetivo?"}
    V -->|no| D
    W -->|mismas semillas, A y B| C["Comparación<br/>gana en N de 5 semillas"]
    R --> E["Sobre del replay<br/>modelo + versión del escenario + versión del motor"]
    E --> SV["El servidor la vuelve a correr<br/>y revisa la huella"]
    SV --> L((Link corto, embed))
```

El motor simula cada solicitud como una entidad propia, en microsegundos enteros, con un generador
aleatorio por contador dividido en subflujos. El mismo modelo, la misma semilla y la misma versión
del motor dan la misma corrida, byte por byte, en todos los navegadores. Un replay guarda el diseño,
el escenario y su versión (que fijan el tráfico y la semilla), la versión del motor y la huella de
la corrida, así que el servidor puede correrlo de nuevo y rechazar uno alterado.

## Pantallas

<table>
  <tr>
    <td valign="top"><img src="docs/assets/readme/landing-queue.jpg" width="430" alt="La maqueta del nivel 1 en la página de inicio: la cola frente a la API está llena, las solicitudes rojas se rechazan y una etiqueta dice «It did not hold, 82.61 %, p99 251 ms»" /><br/><sub><b>La página de inicio.</b> El nivel 1 avanza con el scroll; sus cifras salen del motor, no de un texto.</sub></td>
    <td valign="top"><img src="docs/assets/readme/board.jpg" width="430" alt="El tablero de niveles: «Your levels, 0 of 16 solved», el siguiente nivel y tarjetas de los niveles 1 a 8" /><br/><sub><b>El tablero.</b> Qué jugar después, el progreso y una pestaña por tipo de escenario.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/assets/readme/level.jpg" width="430" alt="El nivel 1 en el editor 2D: un cliente envía 1.230 llamadas por segundo a una API con la cola llena; al lado, la guía, en el paso 1 de 4, dice «As it is, it does not hold», y el veredicto «It did not hold»" /><br/><sub><b>Un nivel.</b> El diseño inicial falla: 82,6 % atendido frente a una meta de 99 %. La guía dice qué hacer después.</sub></td>
    <td valign="top"><img src="docs/assets/readme/isometric.jpg" width="430" alt="El mismo nivel en la vista isométrica después del arreglo, con el veredicto «It held»" /><br/><sub><b>La vista isométrica.</b> El mismo modelo como maqueta; una segunda instancia y aguanta.</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/assets/readme/compare.jpg" width="205" alt="El panel de comparación: «Yours is better», gana en 5 de 5 variaciones, 82,9 % frente a 100,0 % atendido" /> <img src="docs/assets/readme/landing-phone.jpg" width="205" alt="La página de inicio en un teléfono" /><br/><sub><b>Comparar, y el teléfono.</b> El diseño inicial y el tuyo reciben el mismo tráfico; la página de inicio en una pantalla de 390 px.</sub></td>
    <td valign="top"><img src="docs/assets/readme/lab.jpg" width="430" alt="La página del Lab: «Lab: the engine against a real system», con el método y el primer experimento" /><br/><sub><b>Strukt Lab.</b> Cada experimento corre en procesos reales por HTTP y en el motor, con los mismos parámetros.</sub></td>
  </tr>
</table>

## Hecho para confiar en él

- **La misma corrida, siempre.** El tiempo es un número entero de microsegundos y el azar sale de
  subflujos con semilla, así que 11 corridas doradas dan la misma huella en Chromium, Firefox y
  WebKit, en macOS y en Linux ([ADR-003](docs/adr/ADR-003-tiempo-entero.md),
  [ADR-004](docs/adr/ADR-004-prng-subflujos.md), [ADR-010](docs/adr/ADR-010-pruebas-doradas.md)).
- **Los replays viejos siguen corriendo.** Cada versión del motor que salió queda congelada en
  `packages/engine-archive`, y un replay corre en la versión que lo hizo
  ([ADR-008](docs/adr/ADR-008-replay-y-versionado.md)).
- **Medido contra un sistema real, también cuando falla.** Strukt Lab publica los dos lados de cada
  experimento. La saturación y la tormenta de reintentos coinciden. El modelo de contención de la
  base de datos no: con 8 clientes el motor queda 19,4 % por debajo del sistema real, más allá del
  límite de 15 % fijado antes de medir, y la página del Lab lo dice. La misma página compara el motor
  con las fórmulas de teoría de colas (Erlang C, Pollaczek-Khinchine, M/M/c/K, ley de Little) en cuatro
  sistemas simples: queda dentro del 2 %.
- **Comparaciones justas.** A y B comparten sus números aleatorios, y el veredicto cuenta semillas
  ganadas, así que una corrida con suerte no decide.
- **Cada escenario está probado para fallar y para tener arreglo.** En cada uno, el diseño inicial
  falla y la solución de referencia pasa, en las pruebas (`packages/scenarios`).
- **Ninguna cifra sin sus supuestos.** Los resultados dicen sus semillas, la versión del motor y lo
  que el modelo deja por fuera ([ADR-015](docs/adr/ADR-015-supuestos-visibles.md)); `/model` lo
  explica.
- **Privado desde el diseño.** No se mide nada antes de un sí, y las dos respuestas pesan igual:
  tres eventos, un identificador aleatorio, sin dirección IP
  ([ADR-016](docs/adr/ADR-016-telemetria-y-privacidad.md)).

## En números

- **25 diseños rotos** por arreglar (17 niveles, 4 incidentes reales, 3 retos de entrevista, 1 propuesta
  de IA) y 5 plantillas de sandbox, cada uno en inglés y en español.
- **311 pruebas unitarias y de API**, y **61 recorridos en navegador** que corren en Chromium,
  Firefox y WebKit.
- **11 corridas doradas** comprobadas bit a bit en tres navegadores y dos sistemas operativos.
- **12 versiones del motor congeladas**, de la 0.3.0 a la 0.9.2.
- **22 registros de decisión**, cada uno con su contexto, las alternativas y quién decidió
  ([docs/adr](docs/adr/README.md)).
- **3 experimentos del Lab** contra un sistema real, con los datos crudos
  ([packages/lab/results](packages/lab/results)).

## Tecnología

![TypeScript](https://img.shields.io/badge/TypeScript_5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js_24-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black)
![React Flow](https://img.shields.io/badge/React_Flow_12-FF0072?style=flat-square)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)
![React Three Fiber](https://img.shields.io/badge/React_Three_Fiber_9-000000?style=flat-square)
![Framer Motion](https://img.shields.io/badge/Framer_Motion_12-0055FF?style=flat-square&logo=framer&logoColor=white)
![Zod](https://img.shields.io/badge/Zod_4-3E67B1?style=flat-square&logo=zod&logoColor=white)
![Better Auth](https://img.shields.io/badge/Better_Auth-000000?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest_2-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm_9-F69220?style=flat-square&logo=pnpm&logoColor=white)

## Repositorio

```
apps/web               App de Next.js: la página de inicio, los niveles, el editor y la vista
                       isométrica, comparar, replays, cuentas, la página del Lab, el embed, la API
packages/detmath       Matemática que da los mismos bits en todos los motores de JavaScript
packages/engine        El motor de eventos discretos, que corre en un Web Worker
packages/engine-archive  Cada versión del motor que salió, congelada para los replays viejos
packages/model         El formato del modelo: esquema de Zod y JSON Schema
packages/scenarios     Niveles, incidentes, retos y plantillas del sandbox, con sus pruebas
packages/replay        El sobre del replay y su huella
packages/report        Veredictos, comparaciones y la revisión del diseño
packages/lab           Strukt Lab: experimentos contra un sistema real y sus resultados
tools                  CI local, corridas doradas en tres navegadores, el archivo del motor
deploy                 Docker Compose y los scripts que corren producción en el servidor propio
brand                  Logo, símbolo y los archivos que los construyen
docs                   Arquitectura, flujos, API, base de datos, operación, seguridad, decisiones, historia
experiments            Prototipos desechables de la planeación (E-3, E-4, E-9), no son código del producto
```

## Correrlo

Node 24 y pnpm 9. Sin base de datos la app corre con las cuentas apagadas: el progreso queda en el
navegador. Detalles en [apps/web/README.md](apps/web/README.md).

```bash
pnpm install
pnpm dev                  # http://localhost:3000
```

Las pruebas, como corren antes de cada merge ([ADR-021](docs/adr/ADR-021-checks-run-locally.md)):

```bash
pnpm check                # tipos, lint, pruebas unitarias
pnpm ci:local             # todo: API, tres navegadores, corridas doradas, un contenedor Linux
```

## Documentación

La documentación del repositorio está en inglés ([ADR-020](docs/adr/ADR-020-documentation-in-the-repository.md)).

| Quiero | Leer |
|---|---|
| Entender qué es Ductila y cómo encajan sus partes | [Arquitectura](docs/architecture.md) |
| Seguir un nivel, una comparación o un replay compartido paso a paso | [Flujos](docs/flows.md) |
| Llamar la API | [Referencia de la API](docs/api.md) |
| Conocer cada tabla y quién la escribe | [Base de datos](docs/database.md) |
| Desplegar, operar o revertir | [Infraestructura y runbooks](docs/infrastructure.md) |
| Ver qué se protege y cómo | [Seguridad](docs/security.md) |
| Trabajar en el código | [Guía del repositorio](docs/repository.md) |
| Saber por qué algo es como es | [Registros de decisión](docs/adr/README.md) |
| Ver cómo llegó hasta aquí | [Historia](docs/history.md) |

<details>
<summary><b>Estado, hito por hito</b></summary>

La tabla de hitos (H0 a H13), cada uno con su pull request y su fecha, está en
[history.md](docs/history.md#milestones-at-a-glance). En resumen: el motor, los 21 escenarios,
comparar, los replays, la vista isométrica, las cuentas, el embed y Strukt Lab están en vivo en
[ductila.deviego.xyz](https://ductila.deviego.xyz). El inicio de sesión con contraseña, el tablero y
esta página de inicio están en una rama, sin merge todavía. El cobro no está construido
([ADR-013](docs/adr/ADR-013-cobro-merchant-of-record.md) está propuesto).

</details>

## De un plan a un producto

Ductila empezó el 1 de diciembre de 2026 como un plan, con el nombre clave Strukt: cinco fases,
desde el producto completo hasta un MVP sin stoppers, cada una aprobada antes de la siguiente
([planning.md](docs/planning.md)). El código vino después, por hitos, un pull request cada uno. El
nombre clave sigue en los nombres de los paquetes (`@strukt/*`). La [historia](docs/history.md)
cuenta cómo fue.

## Marca

El logo es la d que cede: una d minúscula con el asta doblada, en cobre, el metal dúctil. Archivos,
colores y reglas en [brand/README.md](brand/README.md).

## Licencia

Propietaria, todos los derechos reservados. El código es público para leerlo y evaluarlo, no para
reutilizarlo: ver [LICENSE](LICENSE) y [ADR-019](docs/adr/ADR-019-proprietary-license.md). Las
librerías y fuentes de terceros conservan sus propias licencias.
