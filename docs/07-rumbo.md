# 07 · Rumbo: el juez de arquitectura en español

- **Estado:** decidido por Diego el 2026-12-05. Hechos los puntos 1 a 3 del orden (sección 4): el quiebre (#73),
  el caso (#74, #75) y la lista de espera ([E-13](experiments/E-13-lista-de-espera.md)). Del punto 4, las estrellas
  por calidad (#77), los intentos (#79) y "lo que sobra" (#80). El punto 5: el cambio del motor (0.9.1, #81), el
  quiebre en 2D (#82), y el derrumbe en la maqueta con la repetición del quiebre (#83). El punto 6: la biblioteca
  con temas, dificultad y filtros (#84), y los casos de los diez niveles y de los tres retos (#85). El orden está
  completo. Del experimento 6, el guion está en [E-14](experiments/E-14-prueba-del-juez.md); su parte con IA ya se
  corrió: pasó los 16 ejercicios al primer intento, así que pasar no prueba que alguien entendió. Del
  experimento 3, los clips y cómo publicarlos están en [E-15](experiments/E-15-clips-de-caidas.md); sus enlaces
  llevan al ejercicio y cuentan de dónde llega la gente ([ADR-027](adr/ADR-027-shared-exercise-links.md)). El
  cuarto clip pedía una caída reciente: GitHub, 17 de agosto de 2026, es el cuarto incidente (H63). Cómo se
  recorre todo, lección, nivel y caída real, está en [08](08-ruta.md).
- **Base:** la investigación [F-mercado-y-diferenciacion.md](research/F-mercado-y-diferenciacion.md), del mismo día, y las
  preguntas 1 y 2 que [06](06-correr-como-intento.md) dejó abiertas.
- **Propone:** Claude. **Decide:** Diego. La idea del caso (sección 3) es de Diego.

## 1. Lo que se decidió

1. **Rumbo:** Ductila es el juez de arquitectura en español. Los ejercicios se califican corriendo el diseño. Cada
   intento dice si pasa, cuánto sobra frente a la referencia y dónde se rompió primero. El mensaje central es "el
   diseño más simple que aguanta".
2. **Idiomas:** español primero e inglés desde el inicio, con los mismos escenarios. El contenido se escribe en
   español; no se traduce por máquina.
3. **Contenido estrella:** las caídas reales. Son los ejercicios que más enseñan y el material para darse a conocer.
4. **Público inicial:** quien desarrolla con 3 a 15 años de experiencia, en Latinoamérica y España, y nunca diseñó
   para escala. Se comunican dos usos: crecer en el trabajo y preparar la ronda de diseño de una entrevista. La
   entrevista es un uso, no la identidad.
5. **Fuera:** "valida tu arquitectura real" y calificar candidatos para contratar. Un plan de aula de autoservicio
   queda para una segunda fase, cuando al menos tres docentes lo pidan.
6. **Orden de trabajo:** cambia el de 06 (sección 4 de este documento).
7. **Experimentos de demanda:** empiezan ya, en paralelo (sección 5).
8. **El caso:** cada ejercicio abre con la historia y la situación en detalle (sección 3).

## 2. Lo que se deja de decir

La investigación encontró que otros ya tienen estas cosas. Siguen siendo requisitos internos, pero no son el mensaje:

| No decir | Por qué | Decir en su lugar |
|---|---|---|
| "Nadie califica corriendo el diseño" | Breakscale, HLDArena y otros ya lo hacen | "Califica por comportamiento y te explica por qué falló" |
| Determinismo y replay versionado | Breakscale, Loadsketch y HLDArena repiten corridas por semilla | "Tu puntaje es justo y se puede volver a ver" |
| Pasar en N de M variaciones | HLDArena tiene olas de prueba ocultas | Un detalle de calidad: "no pasas por suerte" |
| La maqueta enseña mejor | No está probado | Identidad visual y algo que se comparte |
| Tener lecciones e incidentes | Breakscale tiene 6 incidentes y una ruta de 48 pasos | La profundidad y la fidelidad del caso (sección 3) |

## 3. El caso

**Qué es.** Antes de reproducir la corrida y de ver los esquemas, el ejercicio cuenta una situación que se vive: quién,
dónde, qué está en juego y qué pasó, en orden. Hoy cada escenario abre con un `brief` de dos o tres frases (máximo 600
caracteres). El caso no lo reemplaza: el `brief` sigue como resumen, y el caso va antes, completo.

**Por qué.** Quien aprende dice que el contenido de arquitectura es abstracto y que "el dolor no se explica, se vive"
(F, sección "Quien aprende no pide más información"). Los competidores tienen incidentes de una línea con un enlace.
La profundidad de un caso bien contado, escrito en español, no la tiene nadie, y un modelo de lenguaje no la genera
con fidelidad.

**Partes de un caso.** No todas son obligatorias:

1. **La empresa y el momento:** qué hace, cuánta gente la usa, qué día es.
2. **Lo que está en juego:** quién se queda sin qué si esto falla. Por ejemplo, comercios que no pueden cobrar.
3. **La línea de tiempo:** horas o segundos, y lo que pasó en cada uno.
4. **Lo que veía el equipo,** y lo que no sabía todavía.
5. **Tu papel:** "estás de guardia", "te piden el diseño para la preventa".
6. **Lo que simplificamos:** qué cambió el modelo y por qué. Por ejemplo, 10 reintentos en vez de 500.

**Dos clases de caso:**

- **Incidentes reales** (Square 2017, Heroku 2013, Slack 2021, GitHub 2026 y los que vengan): solo lo que dice el postmortem
  público. Se cita la fuente, se marca lo que es inferencia y se dice qué simplifica el modelo.
- **Niveles:** empresas inventadas en situaciones locales. Por ejemplo: una boletería en la preventa de un concierto, una
  tienda en el Día sin IVA, una app de pagos en quincena. Ninguna empresa real se nombra ni se imita.

**Dónde vive.** En el ejercicio: es lo primero que se ve al abrirlo y se puede volver a leer desde ahí. La lección del
incidente lo enlaza. El nivel dentro del estudio E-12 no lo muestra, y la lección 1 no cambia: los dos siguen
congelados mientras el estudio corra.

**En el escenario.** Un campo nuevo y opcional en el texto de cada idioma (`case`), con las partes de arriba. Es un
cambio del esquema de escenarios, con sus pruebas. No toca el motor.

## 4. Orden de trabajo

Reemplaza la sección 8 de 06. Cada punto es un PR que se puede probar en el sitio antes del siguiente.

1. **El punto de quiebre** en el reporte, con su marcador y su frase en la línea de tiempo (06, sección 4).
2. **El caso** de los tres incidentes, y la pantalla que lo muestra.
3. **La lista de espera** con cuatro mensajes (sección 5).
4. **Intentos guardados con veredicto:** costo, margen y las estrellas nuevas (06, secciones 3 y 7).
5. **El cambio del motor** para la propagación, y las **animaciones de derrumbe** en 3D y 2D (06, secciones 4 y 5).
6. **La biblioteca de ejercicios** (06, sección 6), con el caso de cada nivel. Solo entran niveles verificados: pasan
   con la referencia y fallan si se ignora lo que enseñan.

## 5. Experimentos de demanda

Lo que se publica, dónde se comparte y lo que se cobra lo decide Diego. Claude prepara las piezas.

| # | Experimento | Qué hace falta | Cuándo |
|---|---|---|---|
| 1 | Página de lista de espera con cuatro mensajes: "juez de arquitectura", "aprende de caídas reales", "el diseño más simple que aguanta" y "prepara tu ronda de diseño", en español y en inglés | Una página sin índice ni enlace desde el inicio; cada visita recibe un mensaje al azar; correo con consentimiento (Ley 1581) y su finalidad en la política de privacidad; un conteo de visitas y registros por mensaje | Punto 3 del orden |
| 2 | Preventa con precio por país (USD 60 a 120 al año en Latinoamérica) | Un comerciante registrado que pague a Colombia (Polar o Paddle); cuenta y términos los acepta Diego | Cuando la lista tenga gente |
| 3 | Clips de caídas reales en comunidades hispanas | El caso y la reproducción de cada incidente; mejor con las animaciones. Los clips y los textos están en [E-15](experiments/E-15-clips-de-caidas.md) | Después del punto 2: ya se puede |
| 4 | Un directo o una charla: "rompe esta arquitectura" | Lo coordina Diego | Cuando Diego quiera |
| 5 | Diez conversaciones con docentes y líderes técnicos | Las hace Diego; Claude prepara las preguntas | Cuando Diego quiera |
| 6 | Prueba del juez con 5 a 8 personas | Los puntos 1 y 4 del orden; el guion está en [E-14](experiments/E-14-prueba-del-juez.md) | Después del punto 4: ya se puede |

Los umbrales para seguir o cambiar de rumbo están en F, sección "Seis experimentos baratos". Son propuestas, no
evidencia.

## 6. Lo que no cambia

- El estudio E-12: su nivel y la lección 1 siguen congelados. Diego puede reclutar cuando quiera.
- Las lecciones siguen sin enlaces desde el sitio hasta que E-12 termine.
- El sitio sigue sin indexar (`ALLOW_INDEXING` apagado).
- Las decisiones 3 a 6 de 06 (estrellas por calidad, costo en unidades de capacidad, derrumbe claro, E-12 congelado).
