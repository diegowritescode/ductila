# Fase C — Soluciones a cada debilidad

> Estado: **aprobado** el 2026-12-01. El fundador eligió la opción (a) en las siete decisiones DF-1 a DF-7.
> Base: el registro de 44 debilidades de la Fase B ([02-analisis-pros-contras.md](02-analisis-pros-contras.md)) y su evidencia en [research/](research/).
> Propósito: dar a cada debilidad una respuesta planificada, decir cómo se valida y qué riesgo queda. Las decisiones de gusto o de contexto quedan como opciones para el fundador. El modelo de negocio no se decide aquí; eso es la Fase D.

---

## 1. Resultado en una mirada

| Severidad | Antes (Fase B) | Después (riesgo residual) |
|---|---|---|
| Crítica | 1 | 0 |
| Alta | 18 | 1 (aceptada por el fundador) |
| Media | 21 | 18 |
| Baja | 4 | 25 |

- **No queda ninguna debilidad crítica.**
- **La única alta que queda es D-40 (runway).** El fundador la acepta y se vigila; no dicta el diseño.
- **La mayoría de las 18 medias dependen de un experimento.** El riesgo baja cuando el experimento confirma la propuesta, o la propuesta cambia si no la confirma. Los experimentos se validan antes de cerrar la Fase E.

Las respuestas se agrupan en 15 soluciones (R-01 a R-15), porque muchas debilidades comparten causa. La sección 4 traza cada debilidad a su solución.

---

## 2. La nueva tesis

> **Strukt hace visible cómo se rompe una arquitectura y permite comparar alternativas bajo supuestos explícitos, con un motor determinista que publica cuánto acierta.**

El motor ya no es el diferencial. El valor vive en cuatro capas que los simuladores existentes no tienen. Ninguna basta sola; juntas sí.

| Capa | Qué es | Por qué defiende |
|---|---|---|
| **Credibilidad** | Calibración publicada contra sistemas reales (Strukt Lab), alcance declarado, supuestos visibles. | Nadie la tiene, y es lo primero que pide un senior. |
| **Estándar** | El modelo y los escenarios como formato abierto y documentado, con una biblioteca de escenarios calibrados. | El motor se puede copiar; un formato adoptado y su biblioteca, no. |
| **Experiencia** | Metáfora civil honesta, pedagogía de un concepto por nivel, bilingüe desde el día 1. | Nadie usa la metáfora civil, y todos los competidores están en inglés. |
| **Flujo de trabajo** | Strukt as code en git, revisión de diseño con la simulación adjunta, verificación en CI, servidor MCP para agentes de IA. | Mete a Strukt en el trabajo diario de equipos y agentes, no solo en la preparación de entrevistas. |

---

## 3. Soluciones

### R-01 · Posicionamiento: entender y comparar

**Atiende:** D-08, D-02, D-04.

**Propuesta.** La promesa pasa a ser "entiende cómo se propaga una falla en tu arquitectura y compara alternativas bajo supuestos explícitos". Nunca "predice" ni "previene caídas". Seis reglas de producto la sostienen:

1. Ninguna cifra absoluta aparece sola: sus supuestos (perfil, distribución, semilla) están a un clic.
2. La salida principal es comparativa: A frente a B con la misma semilla y flujos aleatorios sincronizados (números aleatorios comunes).
3. Cerca de un umbral se muestra sensibilidad en vez de un veredicto binario: "A resiste en 9 de 10 variaciones razonables; B, en 3".
4. El panel de supuestos está siempre visible y es editable.
5. Las fórmulas y reglas se pueden consultar en la vista técnica (M8).
6. Hay documentación pública del alcance: qué representa bien el motor, qué con cuidado y qué queda fuera.

El mensaje comercial vende el problema concreto (cascadas, tormentas de reintentos, puntos únicos de falla), no la tendencia de que la IA abarata el código.

**Validación:** E-2 y E-5. **Riesgo residual:** D-08 media (los números seguirán siendo criticables, pero ya no son la promesa), D-02 baja, D-04 baja.

### R-02 · Diferenciación encima del motor

**Atiende:** D-20, D-21, D-23, D-24 y parte de D-22.

**Propuesta.** Construir las cuatro capas de la sección 2. Además:

- **Motor propio, después de auditar Breakscale.** Los requisitos de Strukt (determinismo entre navegadores, versionado, números aleatorios comunes, formato de escenarios propio, calibración) no los garantiza en conjunto ningún motor existente. La auditoría (E-11) evita repetir errores y aprovecha lo que ya resolvieron. Decisión DF-4.
  - Alternativa descartada: hacer fork de Breakscale. Es más rápido al principio, pero hereda decisiones que chocan con R-04 y diluye la calibración como activo propio.
  - Alternativa descartada: usar Breakscale como dependencia. Pone el núcleo en manos de un tercero.
- **No competir en diagramación.** El lienzo es un medio, no el producto. Se vigila a Eraser: la señal de alerta sería que agregue un motor de carga.

**Validación:** E-1, E-2, E-5 y E-11. **Riesgo residual:** D-20 media (condicionada a que E-1, E-2 y E-5 confirmen que alguien paga por las capas de encima), D-21 media, D-23 media (vigilar), D-24 baja.

### R-03 · Strukt Lab: calibración acotada y publicada

**Atiende:** D-11, D-09, D-10, D-08, D-44.

**Propuesta.** T8 pasa a llamarse Strukt Lab y se acota a cinco experimentos canónicos sobre infraestructura real (contenedores en la nube con generación de carga, por ejemplo k6):

1. Saturación de un servicio: la curva de latencia contra carga hasta el codo.
2. Cadena síncrona de tres saltos con timeouts.
3. Tormenta de reintentos: sin backoff, frente a backoff con jitter y presupuesto de reintentos.
4. Cola asíncrona que absorbe un pico.
5. Caída de una cache look-aside y su efecto sobre la base de datos.

- **Métrica principal:** acierto en el orden de las alternativas, es decir, si el motor ordena A, B y C igual que la realidad. Es la promesa del producto. **Métrica secundaria:** error absoluto, reportado como rango.
- **Publicación:** metodología, datos y código abiertos, con resultados por versión del motor.
- **Catálogo (M3):** valores ilustrativos y editables, con su procedencia citada. La insignia "calibrado en Strukt Lab" se reserva para los perfiles medidos.
- **Costo:** unas horas de cómputo en la nube. El costo real es el tiempo de diseño experimental.

**Validación:** E-9. **Riesgo residual:** D-11 media (acotado sigue siendo trabajo serio), D-09 baja, D-10 baja, D-44 baja.

### R-04 · Núcleo determinista y versionado desde el día 1

**Atiende:** D-12, D-13, D-14, D-15.

**Propuesta.** Son decisiones fundacionales para la Fase E:

- **Lenguaje del motor:** Rust compilado a WASM con una libm en software, o TypeScript restringido a aritmética básica con funciones matemáticas propias. Se decide con E-4. Las dos opciones sirven si se cumplen las reglas siguientes.
- Tiempo simulado en enteros (microsegundos).
- Generador aleatorio propio, sembrable, con flujos separados por propósito: llegadas, tiempos de servicio, fallas y cache.
- Desempate determinista en la cola de eventos: tiempo, prioridad y número de secuencia.
- Un solo hilo en un Web Worker, sin memoria compartida, para que el embed funcione en cualquier sitio.
- Pruebas doradas en CI: los mismos escenarios en Chromium, Firefox, WebKit y Node, comparando un hash de la salida.
- Un replay guarda versión del motor, modelo, escenario, semilla y hash de salida. Se conservan los binarios de versiones anteriores.
- El servidor es la autoridad para cualquier puntuación oficial.
- Escala: eventos discretos con "peticiones representativas" o un modelo agregado para tráfico alto. E-4 lo mide.

**Validación:** E-4. **Riesgo residual:** D-12 baja, D-13 baja, D-15 baja, D-14 media (hasta medir).

### R-05 · Metáfora honesta, isométrica y con modo limpio

**Atiende:** D-05, D-06, D-07, D-18, D-24.

**Propuesta.**

- **Dos estados visuales distintos.** Degradación recuperable: grietas que se cierran y humo que se disipa cuando baja la carga. Colapso metaestable: la estructura sigue caída aunque baje la carga. La diferencia se convierte en lección.
- **Cámara isométrica u ortográfica por defecto.** Las cantidades se codifican en color, grietas y nivel de llenado, siempre con la etiqueta numérica a mano.
- **Vista 2D animada de igual rango:** el mismo grafo del editor, con flujo y color. El usuario elige la vista.
- **Modo limpio:** sin escombros ni humo. Los efectos nunca tapan una métrica.
- **Materiales como piel visual de perfiles de runtime medibles:** modelo de concurrencia, capacidad por instancia, perfil de GC. Los lenguajes aparecen como ejemplos, nunca como veredicto. Decisión DF-2.
- **Estilo esquemático, de maqueta o plano,** que la evidencia favorece sobre lo realista.

**Validación:** E-3. **Riesgo residual:** D-05 baja, D-06 baja, D-07 baja, D-18 media (hasta E-3), D-24 baja.

### R-06 · Modelar en minutos

**Atiende:** D-19.

**Propuesta.** Plantillas por patrón. Importación desde draw.io, Mermaid, docker-compose, Kubernetes y Terraform, leyendo archivos. Strukt as code, con el editor como una vista más del mismo modelo. Texto a modelo con IA a través del DSL. Editor con atajos de teclado.

**Validación:** E-10, con meta de menos de 10 minutos hasta el primer modelo útil. **Riesgo residual:** D-19 baja.

### R-07 · Un comprador a la vez

**Atiende:** D-27, D-25, D-26, D-34, D-35.

**Propuesta.**

- **Regla de enfoque:** el MVP sirve a un solo comprador. Los demás productos esperan y comparten el núcleo.
- **Criterios para elegir ese primer comprador,** que aplica la Fase D:
  1. Paga de forma recurrente.
  2. Acepta un producto hecho por una persona.
  3. Se alcanza sin equipo de ventas.
  4. Su uso alimenta al siguiente comprador.
  5. Aprovecha alguno de los huecos sin dueño de la Fase B.
- **Preparación de entrevistas como canal:** capa gratuita generosa. Si se cobra, un pase por temporada (pago único por unos tres meses) en lugar de pelear contra el abandono con una suscripción.
- **Ingreso principal fuera del B2C de bajo precio:** B2B self-serve, licencias o institucional. Lo decide la Fase D.
- **Fundador solo (D-35):** líneas recurrentes y self-serve, operación automatizada, comunidad, asesores y una aceleradora en 2027. Cofundador como opción abierta (DF-6).
- **Alcance (D-34):** las fases de planificación tienen límite y el MVP se define con la regla de enfoque.

**Riesgo residual:** D-27 media (se cierra en la Fase D), D-25 media, D-26 media, D-34 media, D-35 media (aceptada).

### R-08 · Distribución por artefactos, alianzas y español

**Atiende:** D-31, D-32, D-33, D-28.

**Propuesta.**

- **Primero, entender por qué los simuladores no despegaron (E-1).** Hipótesis: eran herramientas sin historia ni contenido, lanzadas solo en Hacker News, sin SEO, sin comunidad y todo en inglés.
- **Incidentes reales reconstruidos como replays jugables,** por ejemplo la cascada de AWS de octubre de 2025. Es contenido con valor noticioso que se comparte solo.
- **Creadores como canal y no como competencia:** escenarios embebibles en su contenido (P9), con reparto de ingresos.
- **Comunidad en español:** la audiencia hispanohablante está desatendida en system design.
- **SEO** con páginas públicas de replays y escenarios.
- **Pilotos con universidades de Medellín y de Colombia:** un canal institucional más estable que los bootcamps.
- **Probar canales en pequeño y medir** (D-33).

**Validación:** E-1 y E-8. **Riesgo residual:** D-31 media, D-32 media, D-33 baja, D-28 media.

### R-09 · Convertir competidores en clientes

**Atiende:** D-22, D-21, D-26, D-32.

**Propuesta.** P9 (API y embed) sube de prioridad. Se ofrece el motor y la biblioteca de escenarios a:

- plataformas de preparación de entrevistas;
- plataformas de evaluación técnica, que podrían tener preguntas calificadas por simulación cargando ellas con el canal y el cumplimiento legal;
- plataformas educativas.

El diferencial frente a los motores MIT es la calibración publicada, la biblioteca de escenarios, las garantías de determinismo y versionado, y el soporte. El precedente es tldraw.

**Validación:** E-6. **Riesgo residual:** D-22 media.

### R-10 · La IA como complemento y Strukt como verificador

**Atiende:** D-42, D-43, D-44, D-30, D-04.

**Propuesta.**

- **M11 deja de ser diferenciador.** Es una comodidad: texto a modelo y explicación de colapsos.
- **Ángulo nuevo:** Strukt como capa de verificación de arquitecturas diseñadas por IA, mediante un servidor MCP y una API que someten un diseño a escenarios y devuelven un reporte explicable.
- **Benchmark propio y publicable:** ¿qué tan bien diseñan los modelos de IA cuando un motor calibrado los pone a prueba? (E-7).
- **Antitrampa:** variantes por semilla, varias soluciones válidas, evaluación del proceso y justificación obligatoria.
- **Costos de IA:** límites por usuario, modelos pequeños y caché.

**Validación:** E-7. **Riesgo residual:** D-42 media, D-43 baja, D-44 baja, D-30 baja.

### R-11 · Assess fuera del inicio, y reconvertido

**Atiende:** D-37, D-38, D-39.

**Propuesta.** Assess sale de la hoja de ruta inicial (DF-5). Si vuelve, entra de una de dos formas:

- **Como herramienta para la entrevista en vivo:** el entrevistador corre escenarios con el candidato y decide una persona. No hay aprobado o rechazado automático.
- **Por licencia** a plataformas de evaluación que ya cargan con el canal y el cumplimiento.

Nunca con puntuación por IA.

Privacidad desde el diseño en todos los productos: minimización de datos, retención definida, plantillas de contrato de encargo, y sin datos de menores salvo en Edu con consentimiento institucional.

**Riesgo residual:** D-37 baja, D-38 baja, D-39 baja.

### R-12 · Nombre nuevo antes de cualquier presencia pública

**Atiende:** D-36.

**Propuesta.** "Strukt" queda como nombre clave interno. El nombre público se elige antes de la landing y la lista de espera, que son requisito de E-2 y E-8. Decisión DF-1.

Criterios para el nombre:

- funciona en inglés y en español;
- no choca con nada en devtools;
- tiene .com o .dev disponible;
- la marca está libre en las clases 9, 41 y 42 en EE. UU., la UE y Colombia;
- es corto y pronunciable;
- está ligado a estructura o a carga.

Muestra ya verificada con los registros de dominios:

- **Tomados en .com, .dev y .io:** viga, cascada, loadline, plomada, holdline.
- **Con algún dominio libre:** spanlab (.dev, .io), trussly (.dev), strukto (.dev), tensia (.dev), stresslab (.io).

Un dominio libre no implica marca libre. El proceso propuesto es una sesión de naming con 20 a 30 candidatos, filtro de dominios y búsqueda de marcas.

**Riesgo residual:** D-36 baja (después del cambio).

### R-13 · Bilingüe y LatAm, con datos propios

**Atiende:** D-29, D-03, D-01.

**Propuesta.**

- Internacionalización desde el día 1: interfaz, contenido y escenarios.
- Precios por paridad de poder adquisitivo, con monedas locales vía el merchant of record.
- Apuntar a perfiles de nivel medio y senior, no a juniors (D-03).
- Dimensionar el mercado de abajo hacia arriba con datos propios: lista de espera por idioma, tamaño de comunidades y encuesta (D-01).

**Validación:** E-8. **Riesgo residual:** D-29 baja, D-03 baja, D-01 media (hasta tener datos).

### R-14 · Cobro y estructura

**Atiende:** D-41, D-40.

**Propuesta.**

- Cobrar con un merchant of record que pague a Colombia (Paddle o Polar), operando al inicio como persona natural o como SAS colombiana.
- Consultar a un contador antes del primer cobro: régimen de exportación de servicios y retenciones.
- C-Corp en Delaware solo si una aceleradora lo exige, y con asesoría sobre sede efectiva.
- **D-40:** riesgo aceptado por el fundador y vigilado. La Fase D señalará qué líneas pueden dar ingreso temprano, como licencias piloto o pilotos institucionales.

**Riesgo residual:** D-41 baja, D-40 alta (aceptada y vigilada).

### R-15 · Colaboración y layout preparados, no construidos

**Atiende:** D-16, D-17.

**Propuesta.**

- M1 como mapas indexados por ID estable, con la versión de esquema dentro del documento. Así migrar a Yjs más adelante es barato.
- Teams empieza asíncrono (versiones, comentarios, links) antes que en tiempo real.
- ELK cargado de forma diferida en un worker, con posiciones fijadas o layout incremental para que el plano no se reacomode con cada edición.
- El mismo plano para 2D y 3D.
- WebGL 2 como base.

**Riesgo residual:** D-16 baja, D-17 baja.

---

## 4. Trazabilidad: cada debilidad y su solución

| Debilidad | Antes | Solución | Después | Depende de |
|---|---|---|---|---|
| D-01 Sin cifras de mercado | Media | R-13 | Media | E-8 |
| D-02 No ataca la causa más frecuente de caídas | Media | R-01 | Baja | — |
| D-03 Pocas vacantes de entrada | Media | R-13 | Baja | — |
| D-04 Tesis "la arquitectura importa más" | Media | R-01, R-10 | Baja | — |
| D-05 Edificio colapsado no se recupera | Media | R-05 | Baja | — |
| D-06 Efectos que restan aprendizaje | Media | R-05 | Baja | — |
| D-07 Materiales y analogía alejan seniors | Media | R-05 | Baja | DF-2 |
| D-08 Cifras absolutas inexactas | Alta | R-01, R-03 | Media | E-9 |
| D-09 Listón de credibilidad alto | Media | R-03 | Baja | E-9 |
| D-10 Valores por defecto criticables | Media | R-03 | Baja | — |
| D-11 Calibración cara | Alta | R-03 | Media | E-9 |
| D-12 Determinismo entre navegadores | Alta | R-04 | Baja | E-4 |
| D-13 Versionado del motor | Alta | R-04 | Baja | — |
| D-14 Costo de simular con tráfico alto | Media | R-04 | Media | E-4 |
| D-15 Embed y aislamiento entre orígenes | Media | R-04 | Baja | — |
| D-16 Colaboración en tiempo real cara | Media | R-15 | Baja | — |
| D-17 Layout y WebGPU | Baja | R-15 | Baja | — |
| D-18 Evidencia del 3D débil | Media | R-05 | Media | E-3 |
| D-19 Modelar como trabajo extra | Media | R-06 | Baja | E-10 |
| D-20 El núcleo ya existe | **Crítica** | R-02, R-03, R-08, R-09 | Media | E-1, E-2, E-5, E-11 |
| D-21 El motor no es foso | Alta | R-02, R-03, R-09 | Media | E-11 |
| D-22 Incumbentes pueden agregar simulación | Alta | R-09, R-02 | Media | E-6 |
| D-23 Diagramas commodity, Eraser | Media | R-02 | Media | Vigilar |
| D-24 3D y juego explorados | Media | R-05, R-02 | Baja | — |
| D-25 Preparación de entrevistas de paso | Alta | R-07 | Media | Fase D |
| D-26 Precio B2C gratis o casi | Alta | R-07, R-09 | Media | Fase D, E-2 |
| D-27 Nueve productos, seis compradores | Alta | R-07 | Media | Fase D |
| D-28 Canales institucionales en contracción | Media | R-08 | Media | — |
| D-29 LatAm paga menos | Media | R-13, R-14 | Baja | E-8 |
| D-30 Costos de IA | Baja | R-10 | Baja | — |
| D-31 Tracción débil de la categoría | Alta | R-08 | Media | E-1 |
| D-32 Audiencia en manos de creadores | Alta | R-08, R-09 | Media | E-6 |
| D-33 Sin datos frescos de canales | Baja | R-08 | Baja | — |
| D-34 Alcance enorme | Alta | R-07 | Media | — |
| D-35 Fundador solo | Alta | R-07 | Media (aceptada) | DF-6 |
| D-36 Nombre ocupado | Alta | R-12 | Baja | DF-1 |
| D-37 Assess regulado | Alta | R-11 | Baja | DF-5 |
| D-38 Validez y canal de Assess | Alta | R-11 | Baja | DF-5 |
| D-39 Datos de candidatos y estudiantes | Media | R-11 | Baja | — |
| D-40 Runway | Alta | R-14 | Alta (aceptada) | Fundador |
| D-41 Cobro desde Colombia | Media | R-14 | Baja | Contador |
| D-42 La IA ya genera arquitecturas | Alta | R-10 | Media | E-7 |
| D-43 La IA resuelve desafíos | Media | R-10 | Baja | — |
| D-44 Agentes verifican solos | Baja | R-10, R-03 | Baja | — |

---

## 5. Decisiones del fundador

| Código | Decisión | Opciones | Recomendación |
|---|---|---|---|
| DF-1 | Nombre público | (a) Renombrar antes de cualquier presencia pública, con "Strukt" como nombre clave. (b) Mantener Strukt con un modificador, por ejemplo "Strukt Lab": riesgo de confusión con strukt.app en devtools. (c) Mantener Strukt: riesgo de oposición de marca. | **(a)** |
| DF-2 | Materiales | (a) Piel visual de perfiles de runtime, con lenguajes solo como ejemplo. (b) Eliminar los materiales. (c) Mantener "lenguaje = material" como modo opcional dentro de Academy. | **(a)** |
| DF-3 | Prototipos antes de la Fase D | (a) Permitir prototipos desechables para E-3, E-4, E-7, E-9 y E-10, en una carpeta `experiments/`, sin que fijen la arquitectura del producto. (b) Esperar a la Fase E. | **(a)** |
| DF-4 | Motor | (a) Propio, después de auditar Breakscale. (b) Fork de Breakscale. (c) Breakscale como dependencia. | **(a)** |
| DF-5 | Assess | (a) Fuera de la hoja de ruta inicial y reconvertido para después. (b) Mantenerlo en el plan inicial. | **(a)** |
| DF-6 | Equipo | (a) Seguir solo y buscar 2-3 asesores (arquitectura, educación, ventas B2B). (b) Buscar cofundador. (c) Solo, sin asesores. | **(a)**, con la puerta abierta a (b) |
| DF-7 | Entrevistas | (a) El fundador hace 15-25 conversaciones con guiones que prepara Claude. (b) Solo encuestas. (c) Omitirlas. | **(a)** |

DF-7 importa más de lo que parece: E-1, E-5, E-6 y E-8 son conversaciones que solo el fundador puede tener, y de ellas dependen D-20, D-22 y D-31.

---

## 6. Plan de experimentos

| Código | Pregunta | Método | Criterio de éxito | Prototipo | Responsable | Requisito |
|---|---|---|---|---|---|---|
| E-1 | ¿Por qué ningún simulador despegó? | Contactar a los autores de StackMonkey, Breakscale, PRISM y SysSimulator, más 5 usuarios suyos. | Una causa principal señalada por al menos 3 fuentes. | No | Fundador (guion: Claude) | — |
| E-2 | ¿Se paga por comparar alternativas simuladas? | Landing con lista de espera y pruebas de intención de precio. | Intención de pago comparable o mayor que las referencias del sector (umbral fijado en la Fase D). | Solo landing | Fundador y Claude | DF-1 |
| E-3 | ¿El isométrico mejora la comprensión frente al 2D animado? | Prueba A/B con 10-20 desarrolladores y las mismas tareas. | Diferencia en aciertos o en tiempo. Sin diferencia, el 3D queda como experiencia y no como requisito. | Sí | Claude prototipa, fundador recluta | DF-3 |
| E-4 | ¿Eventos discretos o pasos de tiempo? ¿Rust/WASM o TypeScript? | Dos prototipos de pocos días; medir eventos por segundo, fidelidad de percentiles y determinismo entre navegadores. | Elección justificada con datos. | Sí | Claude | DF-3, E-11 |
| E-5 | ¿Hay demanda B2B de "simular antes de construir"? | 10 entrevistas con líderes técnicos y arquitectos. | Al menos 3 con dolor activo y disposición a pagar. | No | Fundador (guion: Claude) | — |
| E-6 | ¿Las plataformas licenciarían el motor? | Conversaciones con 4-6 plataformas de preparación, evaluación o educación. | Al menos un interés concreto: piloto o carta de intención. | No | Fundador | — |
| E-7 | ¿Qué tan bien diseñan los modelos de IA ante un motor calibrado? | 3-4 modelos diseñan para 10 escenarios; se corren en el motor prototipo. | Resultado publicable con diferencias claras. | Sí | Claude | E-4 |
| E-8 | ¿Cuánta demanda hay en español y a qué precio? | Encuesta en comunidades hispanas, lista de espera por idioma, precio por paridad. | Datos suficientes para dimensionar de abajo hacia arriba. | Solo landing | Fundador y Claude | DF-1 |
| E-9 | ¿El motor ordena las alternativas igual que la realidad? | Experimento canónico 3 (tormenta de reintentos) en contenedores con k6, frente al motor prototipo. | El orden de las alternativas coincide. | Sí | Claude | E-4 |
| E-10 | ¿Modelar toma minutos? | 5-10 usuarios modelan un sistema conocido. | Menos de 10 minutos hasta un modelo útil. | Sí | Claude prototipa, fundador recluta | DF-3 |
| E-11 | ¿Qué enseña Breakscale? | Leer su código MIT: modelado, determinismo, calidad. | Lista de qué aprender y qué evitar. | No | Claude | — |

**Orden propuesto**

| Ola | Experimentos | Condición |
|---|---|---|
| 1 · ya, sin código | E-11, E-1, E-5, E-6 y la sesión de naming | Ninguna |
| 2 · con nombre | E-2, E-8 | DF-1 resuelta |
| 3 · con prototipos | E-4, luego E-9 y E-7; E-3; E-10 | DF-3 = sí |

**La Fase D no espera a los experimentos.** Trabaja con la evidencia actual y marca sus supuestos; los experimentos los validan antes de cerrar la Fase E.

---

## 7. Cambios al mapa del producto

El mapa de la Fase A queda como registro aprobado. Estos cambios se consolidan en la Fase E:

| Módulo | Cambio | Origen |
|---|---|---|
| M2 Motor | Determinista por diseño; salida comparativa y de sensibilidad. | R-01, R-04 |
| M3 Catálogo | Perfiles de runtime; materiales como piel visual. | R-05, DF-2 |
| M4 Escenarios | Formato abierto y documentado. | R-02 |
| M5 Integridad | Reporte comparativo A/B con sensibilidad. | R-01 |
| M7 Mundo 3D | Isométrico u ortográfico; recuperable frente a metaestable; modo limpio. | R-05 |
| M8 Métricas | Mismo rango que M7. | R-05 |
| M10 Strukt as Code | Se agrega un servidor MCP. | R-10 |
| M11 Asistente IA | Comodidad, no diferenciador. | R-10 |
| P3 Assess | Pospuesto y reconvertido. | R-11 |
| P9 API y Embed | Sube de prioridad. | R-09 |
| T8 → Strukt Lab | Cinco experimentos canónicos publicados. | R-03 |
| Nuevo | Contenido de incidentes reales reconstruidos. | R-08 |

---

## 8. Qué sigue

**Fase D:** el modelo de negocio del producto completo, ya con la nueva tesis. Aplicará los criterios de R-07 para ordenar a los compradores y marcará qué supuestos validan los experimentos.

Para revisar en esta fase:

1. ¿Estás de acuerdo con la nueva tesis y las cuatro capas de valor?
2. Las siete decisiones DF-1 a DF-7: ¿aceptas las recomendaciones o eliges otra opción?
3. ¿Alguna solución te parece débil o te falta alguna?
