# Fase B: legal y ética, riesgo de la IA, distribución y ejecución con un fundador solo

> Fecha de corte: 2026-12-01. Todas las páginas se consultaron entre el 2026-12-01 y el 2026-12-02.
> Alcance: dimensiones 8 (distribución), 9 (equipo y ejecución), 10 (legal y ética) y 12 (riesgo de la IA) de la Fase B, más pagos y constitución desde Colombia y aceleradoras alcanzables desde Medellín.
> **Aviso:** esto es investigación, no asesoría jurídica ni tributaria. Lo legal y lo tributario hay que validarlo con abogados y contadores habilitados en cada jurisdicción antes de decidir.

## Cómo leer este documento

- **[V] Hecho verificado:** lo leí en una fuente primaria (ley, regulador, página oficial de la empresa, consulta WHOIS o API de GitHub) o en varias fuentes secundarias que coinciden.
- **[T] Estimación o afirmación de terceros:** viene de un bufete, un medio, un blog o un proveedor con interés comercial. No lo pude contrastar con la fuente primaria.
- **[I] Inferencia mía:** conclusión que saco de los hechos. Puede estar equivocada.
- **Confianza** (alta, media o baja): qué tan seguro estoy del hallazgo, no qué tan importante es.
- **Limitación de método:** el presupuesto compartido de búsquedas web se agotó mientras investigaba la distribución (sección 6). Desde ese punto solo leí páginas cuya dirección ya conocía (páginas de producto, canales de YouTube, la API de GitHub). Por eso la sección 6 tiene menos historia de crecimiento verificada que las demás, y lo marco donde aplica.

---

## 1. Resumen

- **Un motor determinista probablemente no es un "sistema de IA" según la UE ni una "AEDT" según Nueva York, pero eso no saca a Assess del riesgo legal.** Las reglas de California (vigentes desde el 1 de octubre de 2025), el art. 22 del GDPR, el art. 20 de la LGPD brasileña, la nueva ley mexicana de 2025 y la ley de Colorado de 2026 regulan las *decisiones automatizadas* sin importar si hay aprendizaje automático. Si Strukt agrega un evaluador con IA, Assess pasa a ser casi seguro un sistema de **alto riesgo** en la UE, con obligaciones desde el **2 de diciembre de 2027** (aplazado por el Digital Omnibus). Confianza: media-alta.
- **El nombre "Strukt" está muy ocupado en software y en IA.** strukt.app es una herramienta open source para programar con agentes de IA (competencia directa en la categoría devtools), strukt.ai es un SaaS de IA para equipos de ingeniería registrado en enero de 2026, y strukt.dev es un estudio de software del Reino Unido. strukt.com, .io, .dev, .app, .ai, .co y getstrukt.com están registrados. Hay una marca STRUKT en EE. UU. (clase 9, de 2016, con estado dudoso) y dos publicaciones de 2026 en el boletín de marcas del Reino Unido que no pude abrir. Confianza: alta en la saturación, baja en el riesgo exacto de marca.
- **Desde Colombia no se puede abrir una cuenta de Stripe**: Stripe solo admite empresas de Brasil y México en Latinoamérica. Además, Lemon Squeezy dejó de aceptar vendedores y cierra el 31 de marzo de 2027. Las opciones reales son un merchant of record que pague a Colombia (Paddle y Polar sí lo hacen) o una C-Corp en Delaware con Stripe Atlas (USD 500). Exportar servicios de software desde Colombia está exento de IVA si se cumplen requisitos formales. Confianza: alta.
- **La IA comoditizó dibujar arquitecturas, pero no verificarlas.** En un benchmark de abril de 2026, los mejores modelos acertaron menos del 20% de las relaciones entre componentes (F1 de aristas < 0,2) y se inventaron infraestructura que nadie pidió. Otro estudio de julio de 2026 encontró que los agentes mejoran sus diseños cuando un entorno les da el ciclo de experimentar y medir. Esto le abre a Strukt la oportunidad de ser **el verificador** de diseños hechos por humanos y por IA. Confianza: media.
- **Las entrevistas cambiaron, y para Assess eso juega en contra.** Un proveedor reporta señales de trampa en el 38,5% de 19.368 entrevistas remotas (48% en roles técnicos). Google volvió a exigir al menos una ronda presencial y Meta prueba entrevistas donde la IA está permitida. Una evaluación remota y puntuada queda expuesta a ese fraude. Confianza: media.
- **La audiencia de system design ya tiene dueños con mucho alcance**: ByteByteGo tiene 1,44 M de suscriptores en YouTube y más de 1 M de lectores de su newsletter, Gaurav Sen 768 K, NeetCode 353 K y Hello Interview 277 K. roadmap.sh declara más de 3,2 M de usuarios registrados. Hay demanda, pero la distribución pasa por esos creadores o por artefactos virales propios. Confianza: alta en las cifras, media en la lectura.
- **Fundar solo es cada vez más común, pero el capital sigue prefiriendo equipos.** Los fundadores solos son el 36% de las startups nuevas en Carta y el 63% de las C-Corp de Atlas en el segundo trimestre de 2026, pero en 2024 recibieron solo el 14,7% del dinero de rondas con precio. YC acepta fundadores solos (cerca del 19% de un batch de 2026, según terceros) y aun así recomienda tener cofundador. Con unos 3 meses de runway, la ventana de aceleradoras importa: YC W27 ya cerró su plazo regular, y Start-Up Chile BIG13 cerró el 24 de noviembre. Confianza: alta.

---

## 2. Regulación de evaluaciones automatizadas en contratación

### 2.1 La pregunta central: ¿cambia algo que el motor sea determinista y sin aprendizaje automático?

Sí, en algunas jurisdicciones; no, en otras. Unas leyes definen su alcance por la **técnica** (exigen IA o aprendizaje automático); otras, por el **efecto** (cualquier proceso automatizado que influya en una decisión de empleo).

| Jurisdicción | Assess con motor determinista (reglas definidas por humanos) | Assess con asistente IA que evalúa o puntúa | Confianza |
|---|---|---|---|
| UE, AI Act | Probablemente fuera: las directrices de la Comisión excluyen sistemas basados en heurísticas clásicas, predicción simple y procesamiento básico de datos [V/I] | Probablemente **alto riesgo** (Anexo III, punto 4.a: "evaluar candidatos") desde el 2-dic-2027 [V/I] | Media |
| UE, GDPR art. 22 | **Aplica** si la puntuación decide o tiene un "papel determinante" en la decisión (doctrina SCHUFA) [V/I] | Aplica igual | Media-alta |
| Nueva York, LL 144 | Probablemente fuera: la definición exige técnicas donde la computadora identifica, al menos en parte, las variables y sus pesos [I, ver 2.4] | Probablemente dentro: el empleador necesita una auditoría anual de sesgo [I] | Media |
| California, reglas FEHA | **Dentro**: "sistema de decisión automatizada" incluye algoritmos y estadística, no solo IA [T] | Dentro | Media-alta |
| Colorado, SB 26-189 (desde el 1-ene-2027) | Posiblemente dentro: la definición de ADMT no exige IA [T/I] | Dentro | Media |
| Illinois, HB 3773 | Probablemente fuera: regula "IA" (definición amplia, pero de IA) [T/I] | Dentro: aviso obligatorio y prohibición de efecto discriminatorio | Media |
| Brasil (LGPD art. 20), México (LFPDPPP 2025) | **Dentro**: derecho a revisión u oposición frente a decisiones automatizadas, haya o no IA [V/T] | Dentro | Media |
| Colombia (Ley 1581 y SIC) | Sin regla específica vigente; hay una reforma en trámite que incluye decisiones automatizadas [T] | Igual, más las pautas de la SIC sobre IA (Circular 002 de 2024) | Baja-media |

**Lectura [I]:** el determinismo es una ventaja real frente a la UE y Nueva York, y facilita explicar cada puntuación. No es un salvoconducto. Lo que más reduce el riesgo es el **diseño del producto**: la puntuación de Assess debe ser un insumo explicable que un humano revisa, nunca un filtro que rechaza candidatos solo.

### 2.2 Unión Europea: AI Act y Digital Omnibus

- **Empleo es alto riesgo.** El Anexo III, punto 4.a, incluye los sistemas de IA destinados a reclutar o seleccionar personas, "en particular para… analizar y filtrar solicitudes y evaluar a los candidatos" [V, AI Act Service Desk]. Confianza: alta.
- **Educación también.** El Anexo III, punto 3, incluye los sistemas que evalúan resultados de aprendizaje. Esto afecta a **Edu (P5)** si la calificación la hace una IA [V/I]. Confianza: media-alta.
- **Aplazamiento.** El Digital Omnibus sobre IA se publicó en el Diario Oficial: las obligaciones de alto riesgo del Anexo III pasan del 2-ago-2026 al **2-dic-2027**. También crea la categoría "small mid-cap" (menos de 750 empleados) con obligaciones simplificadas [T, Orrick, 29-jul-2026; coincide con Pinsent Masons y con la propuesta de noviembre de 2025]. No vi el texto en el Diario Oficial directamente. Confianza: media-alta.
- **Excepción del art. 6(3).** Un sistema del Anexo III puede quedar fuera del alto riesgo si solo hace una tarea procedimental o preparatoria. Pero la excepción **no aplica si el sistema hace perfilado**, y las guías de la Comisión dicen que un sistema sigue siendo de alto riesgo si sus puntuaciones o rankings "influyen fuertemente" en quién avanza, aunque decida un humano [V, Service Desk; T, DLA Piper sobre el borrador de guías de 2026]. Confianza: media.
- **¿Qué es un "sistema de IA"?** Las directrices de la Comisión del 6-feb-2025 sobre el art. 3(1) dejan fuera, entre otros, los sistemas para mejorar la optimización matemática, el procesamiento básico de datos, las heurísticas clásicas y la predicción simple. Sus ejemplos incluyen un motor de ajedrez heurístico y predecir la temperatura de mañana con el promedio de la semana [T, CMS, Data Protection Report; el PDF oficial no se pudo extraer como texto]. Las directrices no son vinculantes y la última palabra la tiene el TJUE. Confianza: media.
- **Aplicación fuera de la UE [I, conocimiento del texto del AI Act]:** el AI Act cubre a proveedores de cualquier país que pongan un sistema en el mercado de la UE o cuya salida se use en la UE. Que Strukt opere desde Colombia no lo exime si vende Assess a empresas europeas.
- **Qué implicaría el alto riesgo [I, conocimiento general del AI Act]:** sistema de gestión de calidad, documentación técnica, gestión de riesgos, registros (logs), supervisión humana, exactitud y robustez, evaluación de conformidad, registro en la base de datos de la UE y marcado CE. Para una persona sola, eso es inviable en una primera versión.

### 2.3 GDPR: el art. 22 aplica sin importar la técnica

- El art. 22 prohíbe, salvo excepciones (contrato, ley o consentimiento explícito), las decisiones **basadas únicamente** en tratamiento automatizado que produzcan efectos jurídicos o significativos.
- En el caso SCHUFA (C-634/21, 7-dic-2023), el TJUE consideró que una **puntuación** ya es una "decisión automatizada" si el tercero que la usa le da un papel determinante. No importa que la decisión final la tome otro [V, CURIA y CMS]. Aplicado a selección de personal, se analiza caso por caso [T, CMS]. Confianza: media-alta.
- **Datos de candidatos [I]:** Strukt sería encargado del tratamiento de las empresas clientes. Necesita un contrato de encargo (DPA), retención limitada y un mecanismo para transferir datos desde la UE. Colombia no tiene decisión de adecuación de la UE (conocimiento previo, no verificado en esta sesión; confianza media), así que alojar los datos en la UE o usar cláusulas contractuales tipo sería lo prudente.

### 2.4 Estados Unidos

- **NYC Local Law 144.** Una AEDT es un proceso computacional "derivado de aprendizaje automático, modelado estadístico, analítica de datos o IA" que emite una puntuación, clasificación o recomendación y que "ayuda sustancialmente" a decidir o reemplaza la decisión [V/T]. La obligación (auditoría anual de sesgo independiente, aviso y resumen público) es del **empleador**; el FAQ del regulador dice que "el proveedor que creó la AEDT no es responsable de la auditoría" [V, FAQ de DCWP]. Las reglas de DCWP (6 RCNY §5-300) piden además que una computadora identifique, al menos en parte, las variables y sus pesos. Esto lo cito de conocimiento previo: no pude extraer el texto del PDF en esta sesión. Si es así, un motor con reglas y pesos fijados por humanos quedaría fuera [I]. Confianza: media. Contexto: la auditoría del Contralor del Estado (2-dic-2025) calificó la fiscalización de "ineficaz", y DCWP aceptó la mayoría de las recomendaciones, lo que anticipa más control [V].
- **Colorado.** La SB 24-205 se aplazó al 30-jun-2026 (SB 25B-004, agosto de 2025). En abril de 2026 un juez federal bloqueó su aplicación en una demanda de xAI, y el **14-may-2026 se derogó y reemplazó con la SB 26-189** ("ADMT Act"), vigente desde el **1-ene-2027** si el Fiscal General termina la reglamentación [T, Skadden, Holland & Knight, GT, JD Supra]. La ADMT se define como tecnología que "procesa datos personales y usa computación para generar predicciones…" (no exige IA) y se aplica a decisiones consecuentes, empleo incluido. El desarrollador debe entregar documentación a quien despliega el sistema y conservar registros 3 años. Quien despliega debe dar aviso, explicar resultados adversos en 30 días y ofrecer revisión humana. Solo el Fiscal General puede demandar (hasta USD 20.000 por infracción, con 60 días para subsanar hasta 2030) [T, Skadden]. Confianza: media.
- **Illinois HB 3773 (Ley Pública 103-0804), vigente desde el 1-ene-2026.** Reforma la ley de derechos humanos del estado: prohíbe usar IA que tenga *efecto* discriminatorio en reclutamiento, contratación o ascensos, prohíbe usar el código postal como sustituto de una clase protegida y exige avisar el uso de IA. No exige auditorías y no tiene excepciones por tipo de IA [T, Foley, ISBA]. No confirmé si las reglas de aviso del IDHR ya están finales. Confianza: media.
- **California (reglas FEHA del Civil Rights Council), vigentes desde el 1-oct-2025.** Un "sistema de decisión automatizada" es un proceso computacional que toma o facilita decisiones de empleo, y puede usar IA, aprendizaje automático, algoritmos o **estadística**. Los datos se conservan 4 años. Las pruebas antisesgo (o no haberlas hecho) cuentan para la defensa. El **proveedor** que filtra candidatos por cuenta del empleador puede considerarse su "agente" y responder como tal [V, CRD; T, Foley, Proskauer, Paul Hastings]. **Es la norma vigente que más claramente cubre un Assess determinista.** Confianza: media-alta.
- **Nivel federal y litigios.** La EEOC retiró su guía sobre IA en enero de 2025. La Orden Ejecutiva 14281 (23-abr-2025) ordena dejar de usar la teoría del impacto dispar "en la medida de lo posible", y la EEOC cerró las investigaciones de ese tipo antes del 30-sep-2025 [T, Cooley, Fisher Phillips, Seyfarth]. El Título VII y la jurisprudencia siguen vigentes, y el riesgo se trasladó a los litigios privados: en *Mobley v. Workday* hubo certificación preliminar de una acción colectiva por edad (mayo de 2025) y, en junio de 2026, el tribunal mantuvo las demandas bajo la ley de California contra el **proveedor** del software [T, H&K, Law360]. Hay además una orden ejecutiva de diciembre de 2025 que busca impugnar leyes estatales de IA. La cito de conocimiento previo, no verificado en esta sesión (confianza baja-media); el giro de Colorado se reportó con una "llamada de atención de la Casa Blanca" [T, JD Supra].

### 2.5 Latinoamérica

- **Brasil.** El art. 20 de la LGPD da derecho a pedir revisión de decisiones tomadas solo con base en tratamiento automatizado, incluidas las que definen perfiles profesionales. La ANPD hizo una consulta pública sobre IA y revisión de decisiones automatizadas (nov-2024 a ene-2025) y publicó la Nota Técnica n.º 12 [V/T]. El PL 2338/2023, marco de IA aprobado por el Senado, sigue en una comisión especial de la Cámara. Se esperaba votarlo a mediados de 2026, y no encontré confirmación de que se haya votado [T, Teletime, Congresso em Foco]. Confianza: media.
- **México.** La nueva LFPDPPP rige desde el 21-mar-2025. Agrega el derecho de **oponerse a decisiones automatizadas sin intervención humana** que afecten significativamente a la persona, y pasa la autoridad del INAI a la Secretaría Anticorrupción y Buen Gobierno [V, DOF/Cámara de Diputados; T, KPMG, Hogan Lovells]. Analistas señalan incertidumbre para la contratación laboral. Confianza: media-alta.
- **Colombia.** Rige la Ley 1581 de 2012. La SIC publicó la Circular Externa 002 (21-ago-2024) con pautas para tratar datos personales en sistemas de IA. El Gobierno radicó en agosto de 2025 una reforma (PLE 214 de 2025 Cámara) que incluye IA, decisiones automatizadas y perfilado, y aparece otro proyecto (282 de 2026 Cámara) cuyo estado no confirmé [V/T, MinCIT, SIC]. Confianza: baja-media en el estado legislativo.

---

## 3. Nombre y marca

Solo búsquedas públicas. No intenté registrar nada.

### 3.1 Dominios (WHOIS y sitio web, 2026-12-01)

| Dominio | Estado | Quién lo usa | Riesgo para Strukt |
|---|---|---|---|
| strukt.com | Registrado desde 2005, vence 23-feb-2027 | Strukt GmbH, agencia alemana de diseño y medios. Su web dice que **cerró en marzo de 2018** | Bajo como conflicto; es un posible candidato de compra [I] |
| strukt.io | Registrado en 2022 (con proxy de privacidad) | "Strukt Agency", agencia de crecimiento (estrategia, diseño, desarrollo) | Medio |
| strukt.ai | Registrado el 6-ene-2026 | "Strukt.ai — Your Team Talks. Strukt Updates.": automatización de flujos con IA. Crunchbase lo describe además como asistente de código con IA para ingenieros (Strukt Technologies) | **Alto**: software con IA para equipos técnicos |
| strukt.dev | Registrado (sin datos WHOIS públicos) | Strukt Software Engineering Limited, estudio del Reino Unido de full-stack e IA aplicada | Medio-alto |
| strukt.app | Registrado (sin datos WHOIS públicos) | "Strukt: structure for building with AI": **herramienta open source para programar con agentes de IA** | **Alto**: la misma categoría (devtools) y el mismo público |
| getstrukt.com | Registrado el 10-mar-2026 | Software para empresas de techado ("Built for Roofers") | Bajo |
| strukt.co | Registrado | "Strukt Co. - Building Solutions to Last" (parece del sector construcción) | Bajo |
| trystrukt.com | El WHOIS responde "No match": **aparenta estar libre** | — | — |

### 3.2 Otros usos del nombre

- **GitHub:** la organización `strukt` existe desde 2012 y enlaza a strukt.com. Hay bibliotecas llamadas Strukt (bitwalker/strukt en Elixir, 80 estrellas; Jire/Strukt en JVM, 78 estrellas). La búsqueda "strukt" en nombres de repositorios devuelve más de 16.000 resultados, en buena parte por la raíz alemana "Struktur" [V, API de GitHub].
- **Paquetes:** el nombre `strukt` ya está tomado en npm; en PyPI está libre [V].
- **Nombres parecidos en software:** StruSoft (Suecia, software de análisis estructural para construcción), Strukta (generación de leads), Straktur, AppStruct, KONSTRUKT, STRUCTUR y STRUXURE (marcas en EE. UU.) [T].

### 3.3 Marcas registradas

- **USPTO:** marca STRUKT, serie 86854476, registro 5008055, **clase 9** (software y aparatos), titular Runding Corporation (Sarasota, Florida), registrada el 26-jul-2016. Un agregador la muestra como registrada y otro como "dead". No pude abrir TSDR para confirmar [T]. Confianza: baja en el estado.
- **Reino Unido (UKIPO):** una búsqueda de "STRUKT" con clases 9 y 42 llevó a dos publicaciones de 2026 en el Trade Mark Journal: **UK00004341919** (6-mar-2026) y **UK00004378623** (22-may-2026). La página pidió captcha y no pude ver la marca exacta ni el titular. **Hay que revisarlas a mano** antes de decidir el nombre [T].
- **EUIPO, TMview y WIPO Brand Database:** el acceso automatizado fue rechazado. Sin resultados. Hay que buscar a mano.
- **Distintividad [I]:** "Strukt" se lee como una abreviatura de *structure* o *Struktur*. Eso lo hace descriptivo para software de arquitectura, una marca débil y difícil de posicionar en buscadores.

### 3.4 "Struck"

No encontré un devtool llamado "Struck". Aparece un titular "STRUCK INC." en un agregador de marcas, sin detalle. Como marca, "struck" es una palabra común en inglés (golpeado o impactado), así que la búsqueda queda dominada por otros sentidos [I]. Confianza: baja. No es una alternativa evidente.

---

## 4. Pagos y constitución desde Colombia (Medellín)

### 4.1 Stripe

- **Stripe no admite empresas colombianas.** Su página de disponibilidad global lista 51 países y, en Latinoamérica, solo **Brasil y México** [V, stripe.com/global]. Forbes Colombia reporta que Stripe tiene una función de pagos transfronterizos y algunos clientes en el país [T]. En marzo de 2026, Stripe agregó cuentas bancarias de Argentina y Colombia como **destino** de Global Payouts: eso sirve para recibir pagos de plataformas, no para cobrar a clientes [V, changelog de Stripe]. Confianza: alta.
- **Stripe Managed Payments** (el merchant of record de Stripe, operado por Lemon Squeezy LLC) solo acepta empresas con sede en EE. UU., Canadá, el EEE, Suiza, el Reino Unido, Australia, Hong Kong, Japón y Singapur. **Colombia no está en la lista.** Solo admite productos digitales totalmente automatizados y cubre IVA y sales tax en más de 80 países [V, documentación de Stripe]. Confianza: alta.

### 4.2 C-Corp en Delaware con Stripe Atlas

- **Costo:** USD 500 una vez (incluye los derechos de constitución y el primer año de agente registrado) y luego unos USD 100 al año de agente registrado [T, Rho, oct-2026]. Hay que sumar el **franchise tax** de Delaware (mínimo USD 175 por el método de acciones autorizadas o USD 400 por el de valor nominal asumido) y el reporte anual. La penalidad por mora es de USD 200 más 1,5% mensual [V/T, guías de Stripe]. Según terceros, Delaware cambió su tarifario el 1-ago-2026 (sin verificar). Hay que presupuestar además la cuenta bancaria en EE. UU. y la contabilidad.
- **Por qué importa:** Atlas acepta fundadores de cualquier país [V]. **YC solo invierte en sociedades de EE. UU., Cayman, Singapur y, según su página actual, Canadá**; las demás deben hacer un *flip* [V, ycombinator.com/deal. Betakit informó que Canadá salió de la lista en enero de 2026, lo que contradice la página: dato en conflicto]. Según el reporte anual de Stripe de 2025, el 25% de las corporaciones nuevas de Delaware se crean con Atlas, y en 2025 Atlas constituyó empresas de fundadores de 169 países [V].
- **Riesgos tributarios en Colombia [I, conocimiento previo, no verificado en esta sesión; confianza media]:**
  - **Sede efectiva de administración (art. 12-1 del Estatuto Tributario):** una sociedad extranjera cuyas decisiones se toman en Colombia puede considerarse residente fiscal colombiana. Una C-Corp de un solo fundador que la dirige desde Medellín encaja en ese riesgo.
  - **Régimen ECE (arts. 882 y siguientes del ET):** obliga al residente colombiano a declarar las rentas *pasivas* de entidades extranjeras que controla. Un artículo de Asuntos Legales (jul-2026) advierte que puede aplicar a quien constituye una LLC en EE. UU. [T].
  - **No hay convenio de doble imposición entre Colombia y EE. UU.** (conocimiento previo).
  - **Conclusión:** Delaware no es neutro para un residente colombiano. Hay que pagar una consulta con un contador colombiano con experiencia internacional antes de constituir.

### 4.3 Merchants of record que pagan a Colombia

| Opción | ¿Paga a Colombia? | Tarifa | Cobro en moneda local | Notas | Confianza |
|---|---|---|---|---|---|
| **Paddle** | Colombia no está en su lista de países excluidos (sí lo están Venezuela, Cuba, Nicaragua y Haití) | 5% + USD 0,50 | Sí: COP, MXN, BRL, ARS, CLP y PEN entre 33 monedas | Pago mensual por transferencia o Payoneer; en algunos países cobra USD 15 de SWIFT. No confirmé si acepta personas naturales o exige sociedad | Media-alta |
| **Polar** | **Sí**: Colombia aparece explícitamente (pagos vía Stripe Connect Express). Brasil no | Starter: 5% + USD 0,50. Pro (USD 20/mes): 3,8% + USD 0,40. +1,5% con tarjetas emitidas fuera de EE. UU. USD 15 por disputa | No lo verifiqué | Es open source y apunta a desarrolladores | Alta |
| **Dodo Payments** | Colombia aparece en su lista de pagos | 4% + USD 0,40 (según su publicidad) | COP **no** está en su moneda adaptativa | Lista de países actualizada en jul-2026 | Media |
| **Lemon Squeezy** | **No acepta vendedores nuevos y cierra el 31-mar-2027** | — | — | Remite a Stripe Managed Payments, que no admite Colombia | Alta |
| **Stripe Managed Payments** | No (exige empresa en un país admitido) | — | — | Viable solo con una C-Corp en EE. UU. | Alta |
| **dLocal "dMoRe"** | Posible (dLocal opera en la región) | No publicada | Sí: es especialista en métodos locales | Lanzado en agosto de 2026 para gaming y SaaS; el acceso parece pasar por ventas | Baja |

### 4.4 Impuestos colombianos sobre servicios digitales exportados

- **Exportación de servicios exenta de IVA (art. 481, literal c, del ET):** aplica a servicios prestados desde Colombia y usados **solo en el exterior** por empresas o personas sin negocios en Colombia. El parágrafo de la Ley 1607 de 2012 trata el **desarrollo de software** para el mercado internacional como exportación "sin importar que a ellos se pueda acceder desde Colombia" (el decreto reglamentario lo limita a software protegido por derechos de autor). Requisitos: inscribirse como exportador de servicios en el RUT, facturar con el código de exportación "2 - Servicios", cumplir el Decreto 1625 de 2016 y no tener vinculación económica con el cliente [V, conceptos DIAN 2020 y 2024]. Confianza: media-alta en el marco; no encontré doctrina específica sobre SaaS.
- **Ventas a clientes en Colombia:** la computación en la nube está **excluida de IVA** (art. 476, numeral 21, antes 24, del ET) si cumple las cinco características de la definición adoptada por la DIAN (las del NIST), un modelo de servicio y un modelo de implementación [V, conceptos DIAN 2019 y 2026; MinTIC]. Un SaaS como Strukt podría encajar [I]. Hay que confirmarlo con un contador.
- **Cuando el merchant of record vende [I]:** el MoR es quien le vende al cliente final y le paga al fundador como proveedor. Para la DIAN, el ingreso del fundador sería una venta o un servicio a una empresa extranjera (Paddle está en el Reino Unido, Polar en Suecia o EE. UU.), lo que podría calificar como exportación. Hay que confirmar la tipificación y la retención con un contador.
- **IVA de otros países:** el MoR lo resuelve. Como referencia, si Strukt vendiera directo: en la **UE** no hay umbral para un vendedor de fuera de la UE que presta servicios electrónicos a consumidores (IVA desde el primer euro, vía OSS no-UE); **México** cobra 16% a servicios digitales extranjeros vendidos a consumidores, con registro ante el SAT; **Colombia** cobra 19% a servicios digitales extranjeros, salvo exclusiones [T, Taxually, RSM, Kintsugi]. Un documento del CIAT de 2025 dice que en Colombia el software y la educación en línea estarían excluidos, y otros dicen lo contrario: dato en conflicto.

### 4.5 Cobrar en moneda local en Latinoamérica

- **Métodos dominantes:** PSE en Colombia, Pix y boleto en Brasil, OXXO en México [T]. En Colombia también existen Bre-B (pagos inmediatos) y pasarelas locales como Wompi, PayU, ePayco, Bold y Kushki [T].
- **Opciones:** (a) Paddle cobra en COP, MXN, BRL y otras monedas locales, aunque no confirmé que ofrezca PSE, Pix u OXXO; (b) Chargebee integrado con dLocal o EBANX permite cobrar en moneda local sin entidad en el país [T]; (c) Mercado Pago, para enfocarse en un país [T]; (d) una pasarela colombiana (Wompi u otra) con una SAS colombiana para el mercado nacional [I].
- **Lectura [I]:** para empezar basta un MoR en USD con precios regionales (por paridad de poder adquisitivo). Los métodos locales importan más en B2C (Academy) que en B2B (Teams), donde se paga con tarjeta corporativa o factura.

### 4.6 Rutas posibles [I]

| Ruta | Cómo es | A favor | En contra |
|---|---|---|---|
| A. Persona natural o SAS colombiana + MoR (Polar o Paddle) | El MoR cobra en el mundo y paga a una cuenta colombiana | Barata, rápida y sin entidad extranjera; el MoR maneja el IVA global | Comisión del 5% o más; no sirve para invertir con un SAFE de EE. UU.; Paddle revisa cada cuenta |
| B. C-Corp en Delaware (Atlas) + Stripe o Managed Payments | Empresa en EE. UU. con cuenta en EE. UU. | Compatible con YC y fondos de EE. UU.; Stripe Billing completo | Costo anual; riesgo de sede efectiva en Colombia y régimen ECE; contabilidad en dos países |
| C. Híbrida | Empezar por la A y hacer el *flip* a Delaware al entrar a una aceleradora | Pospone el costo hasta tener una señal de mercado | Migrar clientes y suscripciones entre sistemas de pago cuesta trabajo |

---

## 5. Riesgo y oportunidad de la IA

### 5.1 Cómo cambió la entrevista de system design (2025-2026)

- **Fraude:** Fabric, un proveedor de detección, analizó 19.368 entrevistas (jul-2025 a ene-2026) y marcó al **38,5%** de los candidatos por conductas de trampa, **48%** en roles técnicos. También reporta que la trampa asistida por IA en evaluaciones subió del 15% (jun-2025) al 35% (dic-2025) [T: dato de un proveedor, citado por terceros]. En la encuesta de Blind de abril de 2025, el 20% de 3.617 profesionales admitió haber usado IA en secreto durante entrevistas [V]. Según Karat, citado por terceros, el 71% de 400 líderes de ingeniería dice que la IA hace más difícil evaluar habilidades reales [T]. Herramientas como Cluely se promocionan para "hacer trampa en todo" [T]. Confianza: media.
- **Respuesta de las empresas:** Google volvió a exigir al menos una ronda presencial (2025) [T, Entrepreneur y otros]. Gartner prevé un modelo híbrido (primeras rondas virtuales, últimas presenciales) más que una vuelta total a lo presencial [T]. Un blog de 2026 dice que la ronda de system design presencial vuelve a ser en pizarra, defendiendo y corrigiendo el diseño ante objeciones [T, baja]. Confianza: media.
- **La otra dirección:** Meta prueba, por invitación, una ronda de código con asistente de IA integrado en CoderPad (desde oct-2025). Evalúa cómo el candidato aclara el problema y guía a la IA [T, 404 Media, CoderPad]. En una charla de SREcon (mar-2026), un equipo de Cisco ThousandEyes contó que pasó a ejercicios para llevar a casa que evalúan el razonamiento, no solo el resultado [T].
- **Competencia en preparación:** según un tercero, Hello Interview cerró las entrevistas simuladas con humanos el 31-may-2026 y quedó solo con práctica guiada por IA. No lo pude confirmar en su sitio [T, baja]. Codemia ofrece una pizarra con retroalimentación generada por IA [T].
- **Lectura [I]:** (1) en contratación, la parte remota pierde confianza y la presencial gana. Una evaluación remota y puntuada (Assess) carga con la sospecha de fraude; se defiende mejor como herramienta para **la ronda presencial o en vivo** (el entrevistador y el candidato usan el simulador juntos) que como filtro remoto automático. (2) Para la preparación, la IA ya es lo estándar: un tutor de IA no diferencia; un simulador que demuestra lo que falla, sí.

### 5.2 ¿Los agentes de IA ya diseñan arquitecturas de forma confiable?

- **R2ABench (arXiv, 8-abr-2026):** pide a modelos y agentes pasar de requisitos a diagramas de arquitectura. Resultados: casi todos generan diagramas válidos y aciertan componentes razonablemente (F1 de nodos 0,35 a 0,67; GPT-5 en modo directo, 0,67). Pero **el F1 de las relaciones nunca supera 0,2**: omiten conexiones, invierten flujos de datos y **se inventan infraestructura** que no se pidió. Los frameworks de agentes (MetaGPT, OpenHands) **agregan inestabilidad** en vez de mejoras consistentes [V, artículo]. Confianza: media (17 casos, un solo benchmark).
- **ArchBench (ICSA 2026):** sus autores señalan que no había un estándar para evaluar la IA en tareas de arquitectura, porque los benchmarks miden sobre todo si el código es correcto [V, resumen].
- **ArchEval v0.5 (arXiv, jul-2026; arquitectura de computadores):** los agentes **mejoran sus diseños cuando un entorno les da el ciclo de experimentar y medir**, pero de forma desigual [V, resumen].
- **Lectura [I]:** generar un diagrama ya es una función común. Lo difícil sigue siendo razonar sobre relaciones, flujos y consecuencias bajo carga, que es justo lo que simula el motor de Strukt (M2). Un simulador determinista puede ser el **verificador** que les falta a los agentes: "la IA propone, Strukt prueba". Eso le da más valor al M11 y sobre todo al P9 (API y Embed) como herramienta de evaluación para agentes y plataformas.

### 5.3 Herramientas de arquitectura "AI-native"

- Pasar de texto a diagrama ya es una función común: OpenArchFlow (AWS), el chatbot de Visual Paradigm, generadores gratuitos y modelos de propósito general que escriben Mermaid, PlantUML o draw.io [T]. Eraser.io muestra en su web diagramas de arquitectura con datos de costo por componente (consultado el 2026-12-01). No pude verificar cifras de crecimiento ni financiación de Eraser porque se agotaron las búsquedas.
- En preparación de entrevistas, Hello Interview y Codemia ya ofrecen retroalimentación con IA sobre diseños [T].
- **Lectura [I]:** el asistente "texto a arquitectura" (M11) no diferencia por sí solo; ya existe en todas partes. Lo que diferencia es **conectar la generación con la simulación**.

### 5.4 Tesis "el código se abarata y la arquitectura importa más"

**A favor:**
- DORA 2025 (casi 5.000 encuestados, 23-sep-2025): la IA es un **amplificador**. Ganan los equipos con **arquitecturas poco acopladas** y ciclos de retroalimentación rápidos; los sistemas muy acoplados ganan poco o nada. El 90% usa IA y el 30% confía poco o nada en el código que genera [V]. Confianza: alta.
- GitClear: en 2024, por primera vez, las líneas copiadas superaron a las movidas (su indicador de refactorización), y los bloques duplicados se multiplicaron por 8. El informe de 2026 dice que la refactorización de código antiguo cayó 74% desde 2023 [T: proveedor con interés comercial]. Thoughtworks incluye la "complacencia con el código generado por IA" en su Technology Radar [T]. Si el código se genera solo, la calidad del diseño pasa a ser el cuello de botella [I].
- Comentaristas de 2026 (O'Reilly, CIO, The New Stack) coinciden en que el rol humano se mueve hacia restricciones, compromisos de diseño y revisión [T, opinión].

**En contra o con matices:**
- METR (jul-2025): en tareas reales, los desarrolladores experimentados fueron **19% más lentos** con IA, aunque creían ir 20% más rápido. En su actualización de feb-2026, METR dice que probablemente ahora hay aceleración, pero que su estimación central "es un mal indicador" porque muchos desarrolladores ya no aceptan trabajar sin IA [V]. La evidencia sobre productividad es inestable.
- DORA 2025 también reporta **más inestabilidad** en las entregas con IA: más velocidad no significa mejores sistemas [V].
- Nadie ha medido directamente que "la arquitectura importa más". Es una inferencia razonable a partir de lo anterior, no un dato [I]. Confianza: media-baja.
- Riesgo de fondo [I]: si los agentes aprenden a verificar sus diseños con herramientas propias (simuladores, pruebas de carga automatizadas), la verificación también se puede comoditizar. A Strukt lo defenderían la calibración (T8) y el formato de escenarios (M4), no el motor por sí solo.

---

## 6. Distribución de devtools

> Nota: el presupuesto de búsquedas se agotó al empezar esta sección. Las cifras salen de lecturas directas (API de GitHub, páginas de producto y de YouTube) del 2026-12-01. Lo que viene de conocimiento previo va marcado.

### 6.1 Casos de referencia

| Caso | Dato verificado (2026-12-01) | Cómo creció | Modelo |
|---|---|---|---|
| **Excalidraw** | 136,7 K estrellas en GitHub; repositorio creado el 2-ene-2020 [V] | Una demo publicada por su creador en Twitter/X se hizo viral, y luego vino la comunidad open source [conocimiento previo, confianza media] | Open source gratuito + Excalidraw+ a USD 6 por usuario al mes [V] |
| **tldraw** | 51,7 K estrellas [V] | Demos en video en X del creador [conocimiento previo, confianza media] | Licencia comercial del SDK (prueba de 100 días, licencia anual y licencias gratuitas para hobby y descuentos para startups). Dice tener entre sus clientes a Google, Replit y ClickUp [V, tldraw.dev/pricing] |
| **roadmap.sh** | 373 K estrellas; "+3,2 M usuarios registrados"; 52 K miembros en Discord [V, su web]. El repositorio ahora está en `nilbuild/developer-roadmap` [V] | Contenido gratuito y abierto en GitHub; SEO [I] | Anuncios, Teams, cursos y tutor con IA (sin precios visibles) [V/I] |
| **system-design-primer** | 380 K estrellas (creado en feb-2017) [V] | Repositorio de referencia | Gratuito |
| **ByteByteGo** | 1,44 M de suscriptores en YouTube [V]; newsletter con "más de 1.000.000 de lectores" [V]; repositorio system-design-101 con 91,5 K estrellas [V] | Libros, newsletter, infografías en redes y YouTube [I] | Suscripción de pago y libros |
| **Flexbox Froggy (Codepip)** | Codepip cobra USD 6 al mes, USD 4 al mes en plan anual o USD 99 de por vida por los juegos premium; tiene planes para clases y equipos [V] | El juego gratuito se difundió como recurso educativo [conocimiento previo] | Juegos gratis como puerta de entrada y pago por juegos premium. Es el "efecto Froggy" del whitepaper |
| **Codemia** | Pizarra + retroalimentación con IA; precios en conflicto entre fuentes [T] | Sin datos verificados | Freemium |
| **Eraser** | Sin datos de crecimiento verificados (sin búsquedas disponibles) | — | — |

### 6.2 Audiencia de los creadores de system design (YouTube, 2026-12-01)

| Canal | Suscriptores |
|---|---|
| ByteByteGo | 1,44 M |
| Gaurav Sen | 768 K |
| NeetCode (algoritmos y entrevistas) | 353 K |
| Hello Interview | 277 K |
| Jordan has no life | 130 K |

Fuente: páginas públicas de cada canal [V].

### 6.3 Canales

- **Verificado:** los repositorios abiertos con material de system design acumulan cientos de miles de estrellas, lo que demuestra una demanda de contenido de referencia gratuito. Los creadores de video tienen audiencias de cientos de miles a más de un millón.
- **No verificado en esta sesión:** el efecto actual de Show HN y Product Hunt sobre devtools. Hay comentarios previos de que Product Hunt perdió peso, pero no tengo una fuente fechada [baja].
- **Lectura [I]:** los casos que crecieron sin presupuesto compartían un **artefacto visual que se comparte solo** (un dibujo de Excalidraw, una demo de tldraw, una infografía de ByteByteGo, un nivel de Froggy). En Strukt, el equivalente es el **replay de un colapso** (M9): un enlace o un GIF de "mi arquitectura se derrumbó en el minuto 3". Eso hace de M9 un componente central de distribución, no un accesorio. El otro canal es **asociarse** con los creadores de la tabla (P8 y P9 Embed) en vez de competir con ellos por audiencia.

---

## 7. Fundador solo con IA

### 7.1 Datos

- **Carta (Solo Founders Report, dic-2025):** la proporción de startups nuevas con fundador solo subió del 23,7% (2019) al **36,3%** (primer semestre de 2025). En 2024 eran el 30% de las startups fundadas, pero recibieron solo el **14,7% del dinero** de rondas con precio [V]. El Founder Ownership Report 2026 da cerca del 36% para 2025 [V]. Confianza: alta.
- **Stripe Atlas (blog del 28-may-2026):** el **63%** de las C-Corp constituidas en el segundo trimestre de 2026 tiene fundador solo, un máximo histórico. Pero la **mediana** de ingresos de los primeros 6 meses de las startups de fundador solo **cayó 23%** en 2025, mientras el decil superior subió 19%: el decil superior gana 61 veces la mediana (34 veces hace cuatro años). A los 24 meses, la mediana de un fundador solo B2B factura más de 4 veces la de uno B2C. Los mejores fundadores solos venden en 40 países a los 24 meses (la mediana, en 6), y el 51% de sus ingresos es internacional. En el decil superior, las startups con varios fundadores facturan un 53% más a los 24 meses [V]. Confianza: alta (solo cubre clientes de Atlas).
- **Atlas 2025 (18-dic-2025):** el 42% de los fundadores de Atlas construía startups de IA. El 20% consiguió su primer cliente en 30 días (8% en 2020) [V].

### 7.2 Postura de YC y aceleradoras

- **YC:** "Aceptamos regularmente fundadores solos. Dicho eso, nuestro consejo sigue siendo que las startups de una persona son difíciles y es más probable tener éxito con un cofundador" [V, FAQ]. Terceros estiman que **cerca del 19%** del batch de primavera de 2026 tiene fundador solo, y para W26 dan entre 11% y 17%; antes la cifra rondaba el 10% [T, cifras en conflicto]. Confianza: media.
- **a16z speedrun:** acepta fundadores solos, pero prefiere equipos complementarios [V, FAQ].
- **Antler:** varía según el país. En Brasil acepta fundadores solos para que encuentren cofundador en el programa; en Australia dice no invertir en fundadores solos [V/T].

### 7.3 Casos

- **Base44:** el israelí Maor Shlomo lo empezó solo en enero de 2025, sin inversión, y lo **vendió a Wix por USD 80 M en efectivo** (más pagos por metas hasta 2029) en junio de 2025, seis meses después. Para entonces ya tenía **8 empleados**, que recibieron USD 25 M en bonos de retención [V, TechCrunch 18-jun-2025]. Él mismo dijo que se sintió solo [T]. Confianza: alta.
- **Rork** facturó USD 100.000 en 5 días tras una publicación viral en X [V, Stripe]. No sé si tiene un solo fundador.
- No verifiqué cifras de otros casos conocidos de fundadores solos (por ejemplo Pieter Levels).

### 7.4 Riesgos típicos (síntesis)

1. **Capital:** recibe una parte del dinero muy inferior a su peso en número de startups (14,7% frente a 30%) [V].
2. **Resultados muy desiguales:** la mediana cae mientras la cima crece [V]. Planificar con la mediana, no con los casos famosos [I].
3. **Persona clave y desgaste:** si el fundador se enferma, se va o se agota, la empresa se detiene; la soledad es explícita incluso en casos de éxito [T/I].
4. **Dispersión:** el insumo I-1.1 ya advierte sobre 29 módulos, otros proyectos y la búsqueda de empleo. Los datos de Stripe premian a quien se concentra en B2B, ingresos recurrentes y venta internacional temprana [V/I].
5. **La IA no reemplaza la distribución:** construir es más barato para todos, así que la ventaja pasa a la distribución y al criterio de producto [I].

### 7.5 Aceleradoras alcanzables desde Colombia y Latinoamérica

Estado al 2026-12-01. Las fechas pasadas sirven para estimar la próxima ventana.

| Programa | Etapa | Términos | ¿Fundador solo? | Fechas | Confianza |
|---|---|---|---|---|---|
| **Y Combinator** | Desde idea hasta etapa temprana | USD 500 K: USD 125 K por 7% (SAFE post-money) + USD 375 K en SAFE sin tope con cláusula MFN. Exige sociedad de EE. UU., Cayman, Singapur o Canadá | Sí, "regularmente"; recomienda cofundador | W27: plazo regular cerrado el 2-nov-2026 (aún considera aplicaciones tardías sin garantía de respuesta); respuestas antes del 11-dic; programa de enero a marzo de 2027, presencial en San Francisco. Según terceros hay 4 batches al año, así que la próxima ventana sería a inicios de 2027 [I] | Alta |
| **Platanus (Chile)** | Fundadores técnicos de Latinoamérica | USD 200 K por 7%; 3 meses | No se especifica | En 2026, convocatoria en julio y programa en septiembre; fondo nuevo de USD 15 M y un club de ángeles (Kernel) [T, DF, may-2026]. Próxima fecha desconocida | Media |
| **Start-Up Chile (Corfo)** | Build (idea o prototipo), Ignite (MVP con tracción), Growth (ventas) | **Sin equity**: CLP 15 M (Build), 30 M o 50 M (Ignite, según la fuente) y 75 M (Growth). Incluye visa de 2 años para extranjeros | No se especifica | BIG13 cerró el 24-nov-2026 [V]. Hay que verificar si exige vivir en Chile durante el programa | Media |
| **500 Global LatAm** | Etapa temprana con potencial global | USD 300 K; 3 semanas en San Francisco; equity no publicado | No se especifica | La convocatoria de 2026 cerró el 31-jul-2026 [V]. Un aviso legal de su página dice que "no garantiza inversión" | Media-baja |
| **Ruta N, Medellín Next** | Startups de base tecnológica **constituidas en Medellín** | Aceleración gratuita con Endeavor; no publica inversión en efectivo | No se especifica | 2ª cohorte: cierre el 19 o 24-feb-2026. 3ª cohorte: convocatoria en jul-2026 con énfasis en deep tech [V, Alcaldía] | Media |
| **Ruta del Emprendimiento 2026 (Alcaldía de Medellín)** | Preincubación e incubación | 60 incentivos en especie de hasta COP 15 M; Ruta N regaló 300 licencias de herramientas de IA en un programa de preparación para inversión | — | Convocatorias de 2026 [V/T] | Media |
| **iNNpulsa Colombia** | Suele exigir negocios en marcha con ventas demostrables | No reembolsable, sin equity | — | No encontré una convocatoria oficial de 2026 para startups tecnológicas [T] | Baja |
| **Google for Startups Accelerator: Latinoamérica hispana** | De Seed a Serie A, con foco en IA | **Sin equity y sin dinero**: 10 semanas de mentoría y créditos | — | Postulaciones cerradas; sin fecha nueva [V] | Media |
| **Latitud Fellowship** | Preseed (de idea a MVP), equipos de 1 a 3 fundadores | USD 62.500 por 2,5% (SAFE) | **Sí** (equipos de 1 a 3) | Cohorte 2026: arranque virtual el 2-oct y semana en San Francisco el 2-nov (ya pasaron) [T] | Media |
| **Parallel18 (Puerto Rico)** | Etapa temprana | Generación 12: USD 40 K sin equity + USD 20 K en SAFE | No se especifica | Fecha actual desconocida [T] | Baja |
| **a16z speedrun** | Muy temprana (históricamente con foco en juegos, consumo e IA) | Hasta USD 1 M (USD 500 K por 10% + USD 500 K de seguimiento), según terceros | Sí puede aplicar, pero prefieren equipos | SR008 (feb-abr 2027): postulaciones cerradas el 1-nov-2026 [V/T] | Media |

**Lectura [I]:** con unos 3 meses de runway, ninguna aceleradora es un plan de financiación confiable. Casi todas las ventanas de 2026 ya cerraron, y aun entrando, el dinero llega semanas después. Lo realista es (1) preparar la postulación al próximo batch de YC (por lo que dicen terceros, sería a inicios de 2027) con tracción demostrable; (2) vigilar las convocatorias de Platanus y de Start-Up Chile en 2027; y (3) usar lo local de Medellín (Ruta N, Alcaldía), que no pide equity, como apoyo y no como fuente de caja. Constituir en Medellín es requisito para Medellín Next, y para YC hay que tener o pasar a una sociedad en EE. UU.

---

## 8. Implicaciones para Strukt

### 8.1 Pros

1. **Un motor determinista y explicable es una ventaja regulatoria.** Probablemente queda fuera de la definición de "sistema de IA" de la UE y de AEDT de Nueva York, y facilita cumplir las exigencias de explicación (GDPR, LGPD, Colorado). Los competidores que puntúan con un modelo de lenguaje cargan con más regulación [I, confianza media].
2. **Hay una oportunidad clara como verificador de diseños hechos con IA.** Los modelos fallan en las relaciones y se inventan componentes (R2ABench), y los agentes mejoran con un ciclo de experimentar y medir (ArchEval). Strukt puede ser ese ciclo (M2 + M4 + P9) [I, confianza media].
3. **La entrevista vuelve a pedir criterio, y en vivo.** Las rondas presenciales y la ronda de Meta con IA permitida premian razonar y defender compromisos de diseño, que es lo que entrena un simulador [I].
4. **Hay mucha demanda de contenido de system design**: 380 K estrellas del primer, 3,2 M de usuarios de roadmap.sh, 1,44 M de suscriptores de ByteByteGo [V].
5. **El replay de un colapso es un artefacto que se comparte solo**, como los que impulsaron a Excalidraw y tldraw. Encaja con M9 [I].
6. **Cobrar desde Colombia tiene solución:** Polar y Paddle pagan a Colombia, Paddle cobra en COP, MXN y BRL, exportar servicios está exento de IVA y la nube está excluida de IVA en el mercado nacional [V/I].
7. **El contexto favorece al fundador solo con IA:** el 20% de las startups de Atlas consigue su primer cliente en 30 días, YC acepta fundadores solos y hay casos como Base44 [V].
8. **Hay apoyo sin equity alcanzable** (Start-Up Chile, Google, el subsidio de Parallel18, programas de Medellín) [V/T].

### 8.2 Debilidades detectadas

| Código | Debilidad | Severidad sugerida | Por qué |
|---|---|---|---|
| **EJE-01** | Unos 3 meses de runway frente a un producto de años (29 módulos) y la prioridad declarada de "hacerlo bien antes que rápido" | **Crítica** | Si la caja se acaba antes de tener ingresos o financiación, el proyecto se detiene, sin importar la calidad. Las aceleradoras no llegan a tiempo (7.5). Hay que validar si existe otra fuente de ingresos (el insumo I-1 menciona una búsqueda de empleo) |
| **MAR-01** | El nombre "Strukt" está saturado en software y en IA: strukt.app (devtool de IA), strukt.ai (IA para equipos técnicos), strukt.dev; la marca STRUKT en EE. UU. (clase 9) tiene estado dudoso; hay dos publicaciones en el Reino Unido de 2026 sin revisar; npm está tomado | **Alta** | Riesgo de oposición o confusión de marca en la misma categoría. Es débil en buscadores y obligaría a usar un dominio secundario. Cambiar el nombre es barato hoy y caro después del lanzamiento |
| **LEG-01** | Assess con un evaluador de IA sería de alto riesgo en la UE (desde el 2-dic-2027) y estaría cubierto por Nueva York, Illinois, Colorado y California | **Alta** (si Assess entra pronto en la hoja de ruta); **baja** (si se pospone) | Las obligaciones del alto riesgo (calidad, documentación, conformidad, registro) no las puede asumir una persona sola. Confirma el insumo I-1.4 |
| **LEG-02** | Incluso con motor determinista, Assess cae bajo las reglas FEHA de California (con el proveedor como "agente"), el art. 22 del GDPR, el art. 20 de la LGPD, la LFPDPPP mexicana y la ADMT de Colorado | **Media** | El determinismo no exime de las normas sobre decisiones automatizadas. Se mitiga con diseño (revisión humana, explicación, no rechazar automáticamente) y con contratos. La demanda contra Workday muestra la exposición de los proveedores |
| **LEG-03** | Datos de candidatos y estudiantes: transferencias internacionales desde la UE y Brasil hacia Colombia; tratamiento por encargo; menores en Edu | **Media** | Exige contratos de encargo (DPA), alojamiento en la región o cláusulas tipo, políticas de retención y, más adelante, SOC 2 para Enterprise |
| **LEG-04** | Edu con calificación por IA: también es alto riesgo en la UE (Anexo III, punto 3) | **Media-baja** | Solo si la IA califica. Si califica el motor determinista, el riesgo baja |
| **PAG-01** | No hay Stripe directo en Colombia; Lemon Squeezy cierra el 31-mar-2027; Stripe Managed Payments no admite Colombia | **Media** | Se resuelve con Polar o Paddle (5% o más de comisión) o con una C-Corp en Delaware. Hay que decidirlo antes del primer cobro |
| **PAG-02** | Una C-Corp en Delaware dirigida desde Medellín podría considerarse residente fiscal colombiana (sede efectiva) y caer en el régimen ECE, sin convenio de doble imposición | **Media** | Riesgo de doble tributación y de cumplimiento. Requiere un contador antes de constituir. Es inferencia no verificada en esta sesión |
| **IA-01** | Generar arquitecturas con IA ya es común, y los competidores de preparación (Hello Interview, Codemia) ya dan retroalimentación con IA | **Alta** | M11 no diferencia por sí solo. Si Strukt se presenta como "IA que diseña", compite con todos. Su diferencia tiene que ser la simulación verificable |
| **IA-02** | El fraude con IA en evaluaciones remotas (38,5% marcados, según un proveedor) y la vuelta a rondas presenciales debilitan el valor de una evaluación remota y puntuada | **Alta** para Assess como filtro remoto | Las empresas confían menos en lo remoto; los controles antitrampa son caros y nunca son perfectos. Se podría reorientar Assess hacia la ronda en vivo |
| **IA-03** | Un asistente de IA (de Strukt o externo) puede resolver los desafíos de Academy y Assess por el usuario | **Media** | Afecta la validez de los certificados y las puntuaciones. Se mitiga con escenarios con varias soluciones válidas, variantes aleatorias por semilla y evaluación del proceso, no solo del resultado |
| **IA-04** | La tesis "la arquitectura importa más" no está demostrada; la evidencia es indirecta y mixta (DORA sí, METR inestable) | **Media** | Si el mensaje de venta depende de esa tesis, puede no convencer. Conviene vender un problema concreto (diseños que se caen) y no una tendencia |
| **IA-05** | Si los agentes llegan a verificar diseños con sus propias herramientas, el motor de verificación también se comoditiza | **Media-baja** (a 2-3 años) | La defensa está en la calibración publicada (T8), el formato de escenarios (M4) y la comunidad, no en el motor solo |
| **DIS-01** | La audiencia de system design la controlan creadores grandes (ByteByteGo, Gaurav Sen, Hello Interview), que además venden productos de preparación | **Alta** | Sin presupuesto, Strukt depende de alianzas con ellos o de que los replays se vuelvan virales. Competir de frente por la audiencia es caro. El insumo I-1.5 (mercado lleno) va en la misma línea |
| **DIS-02** | No hay evidencia fresca del rendimiento de Show HN, Product Hunt y otros canales en 2025-2026 | **Baja** (es una brecha de información) | Hay que investigarlo cuando haya presupuesto de búsqueda, o probarlo directamente |
| **EJE-02** | El fundador solo enfrenta sesgo de financiación (14,7% del dinero), dependencia de una persona y desgaste | **Alta** | Limita la opción de levantar capital y la continuidad. YC acepta, pero recomienda cofundador |
| **EJE-03** | La mediana de los fundadores solos empeora (-23% en 2025) y los resultados se concentran en el decil superior, que es B2B, recurrente y vende fuera desde el inicio | **Media** | Un plan centrado en B2C de preparación de entrevistas va contra lo que hacen los fundadores solos de mejor desempeño. Es insumo para la Fase D |

### 8.3 Preguntas que quedan abiertas

1. ¿La SB 26-189 de Colorado y las reglas FEHA de California cubren una puntuación determinista que solo "informa" la decisión? ¿Qué texto final adoptará el Fiscal General de Colorado antes del 1-ene-2027?
2. ¿Qué dicen exactamente las publicaciones UK00004341919 y UK00004378623? ¿Qué estado tiene la marca STRUKT 5008055 en TSDR? ¿Hay marcas "STRUKT" en EUIPO o WIPO en las clases 9, 41 y 42?
3. ¿Se puede comprar strukt.com (la agencia cerró en 2018)? ¿A qué precio? ¿Conviene un nombre nuevo antes de construir la marca?
4. ¿Paddle acepta personas naturales colombianas o exige una SAS? ¿Polar ofrece métodos locales (PSE, Pix, OXXO)?
5. ¿Cómo trata la DIAN el pago de un merchant of record extranjero: exportación de servicios o venta de software? ¿Qué retenciones aplican?
6. ¿Una C-Corp en Delaware dirigida desde Medellín activa la regla de sede efectiva (art. 12-1 del ET)? ¿Qué estructura recomienda un contador para alguien que quiere postularse a YC?
7. ¿Assess debería ser "evaluación remota puntuada" o "herramienta para la entrevista en vivo"? ¿Qué prefieren pagar los reclutadores en 2027?
8. ¿Qué tan bien le va a un modelo de 2026 en los escenarios de Strukt? Una prueba propia (estilo R2ABench, pero con simulación) diría si el ángulo de "verificador de IA" se sostiene.
9. ¿Qué creadores de system design aceptarían embeber escenarios de Strukt (P9) en su contenido, y con qué reparto de ingresos?
10. ¿Cuándo abren YC Spring 2027, Platanus y Start-Up Chile BIG14? ¿Start-Up Chile exige vivir en Chile?
11. ¿Cuál es el runway real considerando otros ingresos, y cuál es la fecha límite para validar ingresos antes de buscar empleo?

---

## 9. Fuentes

Fecha de consulta de todas las fuentes: 2026-12-01 o 2026-12-02. Entre paréntesis va la fecha de publicación cuando la conozco.

### Regulación
- https://www.orrick.com/ja-JP/Insights/2026/07/EU-AI-Act-Update-Digital-Omnibus-Finalizes-8-Compliance-Changes (29-jul-2026)
- https://www.pinsentmasons.com/out-law/news/rules-high-risk-ai-delayed-under-eu-omnibus-deal (2026)
- https://www.europarl.europa.eu/RegData/etudes/BRIE/2026/782651/EPRS_BRI%282026%29782651_EN.pdf (2026)
- https://www.cooley.com/news/insight/2025/2025-11-24-eu-ai-act-proposed-digital-omnibus-on-ai-will-impact-businesses-ai-compliance-roadmaps (24-nov-2025)
- https://www.euronews.com/2025/11/19/european-commission-delays-full-implementation-of-ai-act-to-2027 (19-nov-2025)
- https://ai-act-service-desk.ec.europa.eu/en/employment-0
- https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-3
- https://knowledge.dlapiper.com/dlapiperknowledge/globalemploymentlatestdevelopments/2026/eu-commission-publishes-draft-guidelines-on-high-risk-ai-in-employment (2026)
- https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-ai-system-definition-facilitate-first-ai-acts-rules-application (6-feb-2025)
- https://ai-act-service-desk.ec.europa.eu/sites/default/files/2025-08/commission_guidelines_on_the_definition_of_an_artificial_intelligence_system_established_by_regulation_eu_20241689_ai_actenglish_nf2skcqfrtjdfggjavcodopcwz4_112455.PDF
- https://cms.law/en/int/legal-updates/eu-commission-issues-guidelines-on-the-definition-of-ai-systems (2025)
- https://www.dataprotectionreport.com/2025/02/the-commissions-guidelines-on-ai-systems-what-can-we-infer/ (feb-2025)
- https://curia.europa.eu/jcms/jcms/p1_4213242/en (C-634/21, 7-dic-2023)
- https://cms.law/en/deu/legal-updates/impact-of-the-cjeu-s-schufa-judgment-on-the-use-of-ai-in-hr
- https://www.osc.ny.gov/state-agencies/audits/2025/12/02/enforcement-local-law-144-automated-employment-decision-tools (2-dic-2025)
- https://www.dlapiper.com/en/insights/publications/2026/01/critical-audit-of-nyc-ai-hiring-law-signals-increased-risk-for-employers (30-ene-2026)
- https://www.nyc.gov/assets/dca/downloads/pdf/about/DCWP-AEDT-FAQ.pdf (jun-2023)
- https://www.skadden.com/insights/publications/2026/06/colorado-repeals-and-replaces-its-ai-act (jun-2026)
- https://www.hklaw.com/en/insights/publications/2026/05/colorado-governor-signs-sb-189 (18-may-2026)
- https://www.gtlaw.com/en/insights/2026/5/colorado-repeals-and-replaces-the-colorado-ai-act (may-2026)
- https://www.jdsupra.com/legalnews/colorado-ai-law-in-flux-comprehensive-2107294/ (2026)
- https://www.jdsupra.com/legalnews/colorado-s-ai-reset-two-weeks-a-white-1874953/ (2026)
- https://www.akingump.com/en/insights/ai-law-and-regulation-tracker/colorado-postpones-implementation-of-colorado-ai-act-sb-24-205 (ago-2025)
- https://www.foley.com/insights/publications/2025/02/illinois-takes-aim-artificial-intelligence-employment/ (feb-2025)
- https://www.isba.org/node/97164
- https://calcivilrights.ca.gov/2025/06/30/civil-rights-council-secures-approval-for-regulations-to-protect-against-employment-discrimination-related-to-artificial-intelligence/ (30-jun-2025)
- https://www.foley.com/insights/publications/2025/10/california-leads-the-way-with-new-regulations-addressing-use-of-ai-in-employment/ (oct-2025)
- https://www.proskauer.com/insights/get-pdf/29113
- https://www.paulhastings.com/thought-leadership/new-california-regulations-on-employers-use-of-ai-to-make-decisions-go-into-effect-oct-1-2025 (2025)
- https://www.cooley.com/news/insight/2025/2025-02-21-gone-but-not-forgotten-federal-laws-still-apply-despite-guidance-disappearance-act (21-feb-2025)
- https://www.fisherphillips.com/print/v2/content/40688/new-executive-order-takes-on-disparate-impact-discrimination.pdf (2025)
- https://www.content.seyfarth.com/publications/EEOC-Initiated-Litigation-2026/30/ (2026)
- https://www.hklaw.com/en/insights/publications/2025/05/federal-court-allows-collective-action-lawsuit-over-alleged (27-may-2025)
- https://www.law360.com/employment-authority/articles/2492344/workday-can-t-knock-calif-law-claims-out-of-ai-bias-suit (22-jun-2026)
- https://www.gov.br/participamaisbrasil/tomada-de-subsidios-inteligencia-artificial-e-revisao-de-decisoes-automatizadas (nov-2024 a ene-2025)
- https://lefosse.com/noticias/inteligencia-artificial-anpd-publica-nota-tecnica-sobre-decisoes-automatizadas/embed/
- https://teletime.com.br/16/12/2025/pl-de-inteligencia-artificial-fica-para-fevereiro-de-2026/ (16-dic-2025)
- https://www.congressoemfoco.com.br/noticia/118309/relatorio-sobre-regulacao-da-ia-deve-ser-votado-na-camara-em-maio (2026)
- https://www25.senado.leg.br/web/atividade/materias/-/materia/157233
- https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf
- https://kpmg.com/mx/es/tendencias/2025/04/flash-nueva-ley-federal-de-proteccion-de-datos-personales-en-posesion-de-los-particulares.html (abr-2025)
- https://www.hoganlovells.com/es/publications/mexicos-new-federal-data-protection-law-what-it-means-for-companies (2025)
- https://www.mincit.gov.co/prensa/noticias/general/actualizar-normas-proteccion-datos-personales (28-ago-2025)
- https://sedeelectronica.sic.gov.co/sites/default/files/normativa/Circular%20Externa%20No.%20002%20del%2021%20de%20agosto%20de%202024.pdf (21-ago-2024)

### Nombre y marca
- Consultas WHOIS directas (2026-12-01): strukt.com, strukt.io, strukt.ai, getstrukt.com, trystrukt.com, strukt.dev, strukt.app
- https://strukt.com/ · https://www.strukt.io/ · https://strukt.ai/ · https://strukt.dev/ · https://strukt.app/ · https://getstrukt.com/ · https://strukt.co/
- https://www.crunchbase.com/organization/strukt-technologies
- https://github.com/strukt · API de búsqueda de repositorios de GitHub (2026-12-01)
- https://registry.npmjs.org/strukt · https://pypi.org/pypi/strukt/json
- https://trademarks.justia.com/868/54/strukt-86854476.html
- https://www.ipo.gov.uk/t-tmj/tm-journals/2026-010/UK00004341919.html (6-mar-2026; no se pudo abrir)
- https://www.ipo.gov.uk/t-tmj/tm-journals/2026-021/UK00004378623.html (22-may-2026; no se pudo abrir)
- https://strusoft.com/about · https://www.capterra.com/p/10048825/Strukta/

### Pagos y constitución
- https://stripe.com/global
- https://docs.stripe.com/changelog/dahlia/2026-03-25/cross-border-payouts-new-countries (25-mar-2026)
- https://forbes.co/tecnologia/hay-comercios-colombianos-que-estan-usando-stripe-rene-salazar-su-director-de-alianzas-en-latinoamerica
- https://global66.com/blog/stripe-colombia/
- https://docs.stripe.com/payments/managed-payments · https://docs.stripe.com/payments/managed-payments/eligibility
- https://stripe.com/gb/atlas · https://www.rho.co/blog/stripe-atlas-review (oct-2026)
- https://stripe.com/resources/more/delaware-incorporation-costs-and-fees-what-corporations-and-llcs-need-to-know
- https://edge-docs.stripe.com/atlas/business-taxes
- https://stripe.com/au/annual-updates/2025 (2026)
- https://stripe.com/blog/stripe-atlas-startups-in-2025-year-in-review (18-dic-2025)
- https://www.lemonsqueezy.com/ · https://www.lemonsqueezy.com/blog/2026-update (28-ene-2026)
- https://www.paddle.com/pricing · https://www.paddle.com/help/start/intro-to-paddle/which-countries-are-supported-by-paddle · https://www.paddle.com/help/start/intro-to-paddle/when-and-how-do-i-get-paid · https://developer.paddle.com/concepts/sell/supported-currencies
- https://polar.sh/docs/merchant-of-record/fees · https://polar.sh/docs/merchant-of-record/supported-countries
- https://docs.dodopayments.com/miscellaneous/accepted-countries-and-territories (modificada 29-jul-2026) · https://dodopayments.com/currency/cop
- https://www.dlocal.com/es/blog/press-releases/dlocal-launches-dmore-to-remove-operational-barriers-between-global-businesses-and-emerging-markets/ (ago-2026)
- https://chargebee.com/blog/master-subscription-payments-latin-america
- https://dev.to/cristiantalasanchez/payment-gateways-in-latam-2026-the-guide-you-need-before-collecting-your-first-dollar-1i1h (2026)
- https://legalytributarioenlinea.co.pwc.com/Repositorio%20PwC/PDF/Doctrina/DIAN/Conceptos/2024/CON-000987-24.pdf (2024)
- https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_905512_2020.htm (2020)
- https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_13566_2026.htm (2026)
- https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_26020_2019.htm (2019)
- https://mintic.gov.co/portal/inicio/Sala-de-prensa/Noticias/63377:Asi-es-la-reglamentacion-de-la-exclusion-de-IVA-en-software-y-servicios-de-educacion-virtual-para-el-desarrollo-de-contenidos-digitales
- https://www.asuntoslegales.com.co/analisis/claudio-felipe-petro-larrota-4320600/invertir-en-ee-uu-planear-importa-mas-que-el-entusiasmo-4320608 (26-jul-2026)
- https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_15498_2025.htm (nov-2025)
- https://rsmus.com/insights/services/business-tax/value-added-tax-compliance-latin-america-digital-businesses.html
- https://trykintsugi.com/sales-tax-guides/latam
- https://www.ciat.org/Biblioteca/DocumentosdeTrabajo/2025/WP_05_2025.pdf (2025)
- https://www.taxually.com/blog/eu-vat-oss-ioss-distance-selling-2026 (2026)
- https://europa.eu/youreurope/business/taxation/vat/one-stop-shop/indexamp_hr.htm

### Riesgo y oportunidad de la IA
- https://www.techinterview.org/post/3233477250/onsite-interviews-back-2026-remote-screening-broke/ (2026)
- https://blog.stackademic.com/38-of-candidates-are-cheating-with-ai-in-interviews-right-now-009969fb72ff
- https://shrm.org/labs/resources/when-candidates-can-fake-skills-real-time-assessment-design
- https://www.teamblind.com/blog/1-in-5-u-s-professionals-secretly-use-ai-during-job-interviews (abr-2025)
- https://builtin.com/articles/ai-job-interview-cheating-debate
- https://www.entrepreneur.com/business-news/google-mckinsey-reintroduce-in-person-interviews-due-to-ai/496041 (2025)
- https://www.techspot.com/news/109060-face-face-interviews-making-comeback-age-ai-hiring.html (2025)
- https://www.404media.co/meta-is-going-to-let-job-candidates-use-ai-during-coding-tests/ (jul-2025)
- https://coderpad.io/blog/hiring-developers/ai-in-the-interview-is-not-cheating-it-is-the-job-according-to-meta/
- https://www.usenix.org/conference/srecon26americas/presentation/hatch (mar-2026)
- https://newsletter.pragmaticengineer.com/p/tech-hiring-is-this-an-inflection
- https://prachub.com/resources/hellointerview-review-2026 (2026) · https://www.hellointerview.com/pricing · https://codemia.io/
- https://arxiv.org/html/2604.06683v1 (R2ABench, 8-abr-2026)
- https://arxiv.org/abs/2603.17833 (ArchBench, 2026)
- https://arxiv.org/pdf/2607.03601 (ArchEval v0.5, jul-2026)
- https://dora.dev/dora-report-2025/ · https://blog.google/technology/developers/dora-report-2025/ (23-sep-2025)
- https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ (10-jul-2025) · https://metr.org/blog/2026-02-24-uplift-update/ (24-feb-2026)
- https://www.gitclear.com/write_only_mode_ai_research (2026) · https://techcrunch.com/2025/02/21/report-ai-coding-assistants-arent-a-panacea (21-feb-2025)
- https://www.thoughtworks.com/radar/techniques/complacency-with-ai-generated-code
- https://www.oreilly.com/radar/software-in-the-age-of-ai · https://thenewstack.io/ai-agents-software-engineering/
- https://builder.aws.com/content/3BESrh76Eyuy1uMbXxniDRwqjvc/openarchflow-generate-aws-architecture-diagrams-from-natural-language-using-ai
- https://www.eraser.io/

### Distribución
- API de GitHub, repositorios: excalidraw/excalidraw, tldraw/tldraw, nilbuild/developer-roadmap, donnemartin/system-design-primer, ByteByteGoHq/system-design-101, karanpratapsingh/system-design, mermaid-js/mermaid, d2lang/d2 (2026-12-01)
- https://roadmap.sh/
- https://blog.bytebytego.com/about
- https://www.youtube.com/@ByteByteGo · https://www.youtube.com/@gkcs · https://www.youtube.com/@NeetCode · https://www.youtube.com/@hello_interview · https://www.youtube.com/@jordanhasnolife5163
- https://plus.excalidraw.com/pricing · https://tldraw.dev/pricing · https://codepip.com/

### Fundador solo y aceleradoras
- https://carta.com/data/solo-founders-report (dic-2025) · https://carta.com/data/founder-ownership-2026/ (2026)
- https://stripe.com/blog/top-solo-founder-traits (28-may-2026)
- https://www.ycombinator.com/faq · https://www.ycombinator.com/apply · https://www.ycombinator.com/deal
- https://betakit.com/y-combinator-website-no-longer-lists-canada-as-a-country-it-invests-in/ (ene-2026)
- https://www.extruct.ai/research/ycw26/ · https://getpancake.ai/blog/yc-w26-solo-founders · https://runtimewire.com/article/yc-solo-founders-startups-bits-atoms-2026 (2026)
- https://techcrunch.com/2025/06/18/six-month-old-solo-owned-vibe-coder-base44-sells-to-wix-for-80m-cash (18-jun-2025)
- https://platan.us/ · https://www.df.cl/df-lab/innovacion-y-startups/platanus-ventures-internacionaliza-sus-hackathones-lanza-club-de (may-2026)
- https://startupchile.org/ · https://startupchile.org/content/uploads/brochure-big-12-esp-1.pdf · https://www.emol.com/noticias/Economia/2026/11/04/1216042/startup-chile-convocatoria.html (4-nov-2026)
- https://500.co/latam · https://latam.aplica.500.co/
- https://www.medellin.gov.co/es/sala-de-prensa/noticias/ruta-n-abre-convocatoria-para-48-startups-de-medellin-que-busquen-acelerar-su-crecimiento-empresarial/ (2026)
- https://www.medellin.gov.co/es/sala-de-prensa/noticias/ruta-n-busca-las-mejores-50-empresas-de-base-tecnologica-de-medellin-para-llevarlas-al-siguiente-nivel-en-ventas-y-conexiones/ (jul-2026)
- https://www.medellin.gov.co/es/sala-de-prensa/noticias/el-distrito-abre-convocatoria-para-que-300-startups-se-preparen-para-recibir-herramientas-de-acceso-a-capital/ (2026)
- https://ecosistemastartup.com/?p=63987 (iNNpulsa; agregador)
- https://startup.google.com/intl/en/programs/accelerator/spanish-speaking-latin-america/
- https://fellowship.latitud.com · https://hub.causo.ai/guides/how-to-apply-to-latitud-fellowship-2026 (2026)
- https://www.sociable.co/business/parallel18-opens-applications-for-12th-cohort-offers-40000-equity-free-grant-20000-investment/amp
- https://speedrun.a16z.com/faq · https://a16z.com/applications-for-a16z-speedrun-sr008-are-now-open/ (oct-2026) · https://superscout.co/program/a16z-speedrun
- https://www.antler.co/brazil · https://antler.co/australia
