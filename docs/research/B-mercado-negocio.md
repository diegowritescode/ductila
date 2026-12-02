# Fase B — Mercado, evidencia del dolor y economía del negocio

> Investigación para la Fase B de Strukt. Fecha de corte: 2026-12-01.
> Convenciones: **[Hecho]** = dato verificado en fuente primaria u oficial. **[Estimación]** = cifra de un tercero (consultora, rastreador, prensa) que no pude contrastar con la fuente primaria. **[Inferencia]** = conclusión o cálculo mío a partir de los datos. La confianza (alta, media, baja) se marca en los hallazgos importantes.
> Limitación del proceso: se agotó el presupuesto de búsquedas web al final de la investigación. Quedaron sin verificar el precio de compra de LeanIX por SAP, los ingresos de Ardoq, los ingresos oficiales de Miro y Lucid, los precios de Mermaid Chart y de Educative, y la lista oficial de países de Stripe. Se indica en cada caso.

---

## 1. Resumen

- **La base de usuarios potenciales es grande, pero el nicho que paga es mucho más chico de lo que sugieren los informes de "tamaño de mercado".** Hay unos 48,4 millones de desarrolladores en el mundo (SlashData, T3 2025), 36,5 millones profesionales, y unos 3,4 millones en Sudamérica. Las cifras de mercado de preparación de entrevistas, evaluación técnica y diagramación vienen casi todas de consultoras de informes genéricos que difieren entre sí hasta 10 veces y no sirven para planificar. Mi estimación de cuántos ingenieros preparan entrevistas de diseño de sistemas al año es de 1 a 4 millones, con confianza baja.
- **Las entrevistas de diseño de sistemas siguen vigentes y probablemente pesan más.** La IA hace más fácil fingir una prueba de código. Por eso las empresas vuelven a entrevistas en vivo o presenciales (Google, agosto de 2025) y buscan criterio y razonamiento. Las ofertas de software en EE. UU. se concentran en perfiles senior: 69,3 % de los avisos en el T1 2026, frente a 4,5 % de puestos de entrada. Ese es justo el público que enfrenta rondas de diseño de sistemas.
- **La preparación de entrevistas es un gasto episódico, y los competidores lo saben.** Codemia, ByteByteGo, DesignGurus y Hello Interview venden planes de por vida o pagos únicos, y Hello Interview avisa que su pago "nunca se renueva automáticamente". Esto confirma la hipótesis I-1.5: buena disposición a pagar (LeetCode cobra USD 159 al año, ByteByteGo entre 189 y 399 al año), pero un valor de vida del cliente (LTV) corto. No encontré datos públicos de abandono para este segmento.
- **El dolor existe y cuesta caro, pero solo una parte cae donde actúa el motor de Strukt.** 57 % de las organizaciones dice que su última caída grave costó más de USD 100.000 (Uptime, 2026). Las caídas de alto impacto tienen un costo mediano de USD 2 millones por hora (New Relic, 2025). 56 % de los profesionales reporta documentación de arquitectura desactualizada (vFunction, 2025). Sin embargo, las causas principales de caídas son energía, gestión de cambios y configuración, y procedimientos no seguidos. Las fallas en cascada y los reintentos amplifican el daño (AWS, octubre de 2025), pero rara vez son la causa raíz.
- **Licenciar el motor tiene precedente real.** tldraw facturó cerca de USD 1 millón en su primer año de licencias de su SDK y levantó USD 10 millones en abril de 2025. GoJS vende licencias perpetuas por desarrollador de USD 3.995 a 11.950. React Flow financia su librería abierta con suscripciones de empresas.
- **La economía unitaria del producto digital es favorable.** El motor corre en el navegador, así que cada simulación tiene un costo marginal cercano a cero. Una interacción típica de IA (explicar un colapso) cuesta entre USD 0,001 y 0,05 según el modelo (precios oficiales de diciembre de 2026). La infraestructura base de un SaaS pequeño cabe en decenas de dólares al mes. El costo variable más pesado en tickets bajos son las comisiones de pago: 5,6 % a 11 % de una suscripción de USD 15, según el proveedor.
- **Los canales institucionales se están encogiendo.** Los bootcamps cierran o se contraen: 2U reportó una caída de 40 % en matrículas antes de cerrar sus bootcamps; según un titular de febrero de 2026, Codecademy despidió a su equipo de currículo; Pluralsight despidió a 17 % de su personal. La inversión de capital de riesgo en edtech está en su nivel más bajo en una década. En evaluación técnica B2B, los precios ya rondan USD 14 a 20 por candidato con proveedores consolidados que incluyen entrevistadores de IA.
- **La debilidad económica más seria no es el tamaño del mercado sino la mezcla.** Nueve productos significan seis compradores distintos (individuos, reclutadores, líderes de ingeniería, universidades, grandes empresas, plataformas que licencian el motor). Cada uno tiene su propio precio, ciclo de venta y costo de adquisición. Para un fundador solo, eso obliga a elegir uno o dos.

---

## 2. Tamaño de mercado por segmento

### 2.1 Tabla resumen

Calidad de la fuente: **A** = fuente primaria, oficial o con metodología pública. **B** = rastreador o prensa especializada con método parcial. **C** = consultora de informes genéricos o agregador sin metodología verificable. Las cifras C se incluyen para mostrar su dispersión, no para usarlas.

| Segmento | Cifra | Año | Fuente | Calidad |
|---|---|---|---|---|
| Desarrolladores en el mundo | 48,4 millones | T3 2025 | [SlashData, Developer Population](https://www.slashdata.co/developer-population) | A (modelo de encuesta, no censo) |
| Desarrolladores en el mundo (profesionales) | 47,2 millones en total, 36,5 millones profesionales | Inicio de 2025 | [SlashData, Global developer population trends 2025](https://slashdata.co/post/global-developer-population-trends-2025-how-many-developers-are-there) | A |
| Cuentas de desarrollador en GitHub | Más de 225 millones (EE. UU. 38,3 M, India 32,0 M, Brasil 10,2 M) | Sept. 2026 | [GitHub Octoverse 2026](https://github.blog/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/) | A (son cuentas, no desarrolladores profesionales) |
| Desarrolladores en Sudamérica | De 1,7 a 3,4 millones (2022 → inicio de 2025) | 2025 | SlashData, citado por [ShiftMag](https://shiftmag.dev/there-are-47-million-developers-in-the-world-5200) y [Second Talent](https://www.secondtalent.com/resources/countries-with-most-software-developers/) | B (no vi la página regional de SlashData) |
| Cuentas GitHub en México, Colombia y Argentina | México más de 1,9 M; Colombia más de 1 M; Argentina más de 1,1 M | 2024 | [GitHub Octoverse 2024](https://github.blog/news-insights/research/octoverse-2024/) | A/B (no hallé cifras de 2026 para estos países) |
| Preparación de entrevistas ("interview preparation tools") | De USD 0,5 a 3,8 mil millones según el informe | 2025 | [Data Insights Reports](https://www.datainsightsreports.com/reports/interview-preparation-tool-market-294253), [The Business Research Company](https://www.thebusinessresearchcompany.com/report/interview-preparation-tool-market-report), [Verified Market Research](https://www.verifiedmarketresearch.com/product/interview-preparation-tool-market/) | C |
| Preparación de entrevistas de programación | USD 2,1 mil millones | 2025 | [Market Intelo](https://marketintelo.com/report/coding-interview-preparation-market) | C |
| Plataformas de entrevista técnica | USD 1,47 mil millones | 2025 | [Wise Guy Reports](https://www.wiseguyreports.com/reports/technical-interview-platform-market) | C |
| Software de evaluación pre-empleo | De USD 174 millones a 3,1 mil millones | 2025 | [The Insight Partners](https://www.theinsightpartners.com/reports/pre-employment-testing-software-market), [Market Research Future](https://marketresearchfuture.com/reports/pre-employment-testing-software-market-38305) | C |
| Software de diagramación | De USD 0,84 a 3,84 mil millones | 2025 | [The Business Research Company](https://www.thebusinessresearchcompany.com/report/diagramming-software-global-market-report), [Wise Guy Reports](https://www.wiseguyreports.com/reports/diagramming-software-market), [Global Growth Insights](https://www.globalgrowthinsights.com/market-reports/diagramming-software-market-114443) | C |
| Colaboración visual | De USD 5 a 17,6 mil millones | 2025 | [TechSci Research](https://www.techsciresearch.com/report/visual-collaboration-platform-software-market/18783.html), [Research Nester](https://www.researchnester.com/reports/cloud-based-collaboration-software-market/767) | C |
| Ancla real en colaboración visual: Miro | Unos USD 665 millones de ARR estimados | 2024 | [Sacra](https://www.sacra.com/c/miro) | B (estimación; Miro es privada) |
| Herramientas de arquitectura empresarial (EA) | De USD 0,7 a 1,7 mil millones | 2025 | [MarketResearch.com](https://www.marketresearch.com/Prof-Research-v4036/Enterprise-Architecture-Tools-Global-Insights-43011828) | C |
| Umbral para entrar al Cuadrante Mágico de Gartner de herramientas EA | Al menos USD 8 millones de ingresos por licencias, o 30 % de crecimiento anual | Oct. 2025 | [Resumen del Cuadrante Mágico de Gartner](https://www.gartner.com/en/documents/7015598), [SAP News](https://news.sap.com/2025/10/sap-leanix-a-leader-gartner-magic-quadrant-enterprise-architecture-tools/) | A/B |
| Educación técnica en línea: Coursera | USD 757 millones de ingresos (consumo USD 502 M, empresas USD 255 M) | 2025 | [Coursera, resultados de 2025](https://www.businesswire.com/news/home/20260205833497/en/coursera-reports-fourth-quarter-and-full-year-2025-financial-results/) | A |
| Educación técnica en línea: Udemy | USD 266 millones (−9 %) | 2025 | [Coursera, presentación 8-K](https://www.sec.gov/Archives/edgar/data/0001651562/000165156226000051/presentation_supplementa.htm) | A |
| Bootcamps de programación | USD 899 millones | 2023 | Verified Market Research, citado por [BestColleges](https://bestcolleges.com/news/rise-and-fall-of-coding-bootcamps) | C (contradice la ola de cierres) |
| Capital de riesgo en edtech (global) | USD 2,4 mil millones, el nivel más bajo desde 2015 | 2024 | [HolonIQ](https://holoniq.com/notes/edtech-vc-reached-2-4b-for-2024-representing-the-lowest-level-of-investment-in-a-decade) | A/B |
| Capital de riesgo en edtech, primer semestre | USD 1.000 millones (−26 % frente a USD 1.350 M del primer semestre de 2025) | 1.er sem. 2026 | [HolonIQ](https://www.holoniq.com/notes/1b-in-edtech-venture-capital-to-date-funding-falls-short-of-last-years-midpoint-asia-mena-buck-the-trend) | A/B |
| Herramientas de desarrollo de software | USD 6,41 mil millones (Mordor) frente a USD 16,8 mil millones (Dataintelo) | 2025 | [Mordor Intelligence](https://www.mordorintelligence.com/industry-reports/software-development-tools-market), [Dataintelo](https://dataintelo.com/report/global-software-development-tools-market) | C |

### 2.2 Lectura de la tabla

**Desarrolladores (confianza alta en el orden de magnitud).** SlashData es la referencia más usada. Su cifra más reciente es de 48,4 millones (T3 2025), con 36,5 millones de profesionales a inicios de 2025. Según la cobertura de su informe, el crecimiento se desaceleró hacia 10 % anual, y SlashData advierte que podría ser el inicio de una meseta. GitHub cuenta más de 225 millones de cuentas, pero esa cifra incluye estudiantes, cuentas inactivas y no programadores; no sirve como tamaño de mercado. **[Hecho]**

**Latinoamérica (confianza media).** Sudamérica pasó de 1,7 a 3,4 millones de desarrolladores entre 2022 e inicios de 2025, según SlashData citado por terceros. En GitHub, Brasil es el cuarto país del mundo (10,2 millones de cuentas en septiembre de 2026, con 3,28 millones nuevas en un año). No hallé cifras de 2026 para México, Colombia ni Argentina; las de 2024 son más de 1,9 M, más de 1 M y más de 1,1 M de cuentas. **[Hecho / Estimación]**

**Preparación de entrevistas, evaluación y diagramación (confianza baja en cualquier cifra).** Las cifras salen de consultoras de informes genéricos (Wise Guy Reports, Market Intelo, Verified Market Research, The Business Research Company, Market Research Future y similares). Para el mismo segmento y año difieren hasta 10 veces y usan definiciones vagas. Un ejemplo: la evaluación pre-empleo aparece valorada en USD 174 millones y en USD 3,1 mil millones. Ninguna sirve para planificar Strukt. **[Estimación de baja calidad]**

**Anclas más confiables para los segmentos de Strukt:**
- *Educación técnica en línea*: Coursera (USD 757 M en 2025) y Udemy (USD 266 M, cayendo 9 %) son empresas públicas y se fusionaron en mayo de 2026 ([Axios](https://axios.com/2026/05/11/coursera-udemy-ai-skills)). Que los dos líderes se fusionen mientras uno se encoge indica un mercado de consumo maduro y en consolidación. **[Hecho]**
- *Arquitectura empresarial*: el umbral de entrada al Cuadrante Mágico es de solo USD 8 millones en licencias, y hay 16 proveedores evaluados. Eso sugiere un mercado de proveedores medianos, no un mercado enorme. **[Inferencia, confianza media]**
- *Evaluación técnica*: los ingresos de HackerRank, CodeSignal y Codility no son públicos. Las estimaciones de rastreadores como GetLatka, Zippia y RocketReach difieren hasta 10 veces; para HackerRank van de USD 29 M a 221 M ([GetLatka](https://getlatka.com/companies/hackerrank), [Zippia](https://www.zippia.com/hackerrank-careers-1422354/revenue)). No las uso. **[Estimación de baja calidad]**

### 2.3 ¿Cuántos ingenieros preparan entrevistas de diseño de sistemas al año?

No encontré ninguna medición directa. No hay cifras públicas de usuarios de Hello Interview ni de Codemia, ni de ventas del libro de Alex Xu. **[Hecho: dato no disponible]**

Datos indirectos que sí encontré:
- LeetCode recibe unos 24,6 millones de visitas al mes (Similarweb, diciembre de 2025) y unos 26,3 millones de visitantes mensuales según [Wikipedia](https://en.wikipedia.org/wiki/LeetCode). Son visitas, no personas, e incluyen práctica de algoritmos. **[Estimación]**
- ByteByteGo dice tener más de 5 millones de personas aprendiendo en su plataforma y más de 1 millón de suscriptores en su boletín y en YouTube ([bytebytego.com](https://bytebytego.com/), consultado 2026-12-01). Son cifras del propio vendedor. **[Estimación]**
- En la encuesta de Stack Overflow 2025, 45,6 % de los desarrolladores no busca un cambio, 28,8 % lo considera un poco y 14,8 % lo considera seriamente ([Stack Overflow Developer Survey 2025](https://survey.stackoverflow.co/2025/work)). **[Hecho]**

**[Inferencia, confianza baja]** Supuestos de mi cálculo:
1. De 36,5 millones de profesionales, entre 10 % y 20 % participa al año en un proceso de selección real.
2. De ellos, entre 30 % y 50 % enfrenta una ronda de diseño de sistemas. Esas rondas son típicas en perfiles de nivel medio y senior y en empresas de producto.

Resultado: **entre 1 y 4 millones de personas al año**. La parte que paga por prepararse en inglés, con poder adquisitivo de EE. UU., Europa o India, es una fracción de eso. Este número se debe validar con datos propios: tráfico de búsqueda, tamaño de comunidades y una encuesta.

---

## 3. Evidencia del dolor

### 3.1 Documentación y comprensión compartida de la arquitectura

- **56 % de los profesionales reporta documentación de arquitectura desactualizada.** Además, casi 1 de cada 3 organizaciones reporta interrupciones de servicio ligadas a inconsistencias de arquitectura, y 63 % dice tener buenas prácticas de arquitectura aunque más de la mitad sufre retrasos y riesgos de seguridad. Encuesta a más de 600 profesionales de TI, publicada el 29 de abril de 2025 ([vFunction en BusinessWire](https://www.businesswire.com/news/home/20250429304389/en)). **[Hecho, con sesgo: vFunction vende observabilidad de arquitectura. Confianza media]**
- **La mitad de los desarrolladores pierde más de 10 horas por semana por ineficiencias organizacionales**, y 90 % pierde al menos 6 horas. Buscar información figura entre las principales fricciones. Encuesta a 3.500 desarrolladores y gerentes en seis países ([Atlassian, State of Developer Experience 2025](https://www.atlassian.com/teams/software-development/state-of-developer-experience-2025); desglose en [SD Times](https://sdtimes.com/ai/report-ai-productivity-gains-cancelled-out-by-friction-points-in-other-areas-that-slow-developers-down/)). **[Hecho, confianza media-alta]**
- **El problema es antiguo.** El estudio de Fraunhofer IESE (147 desarrolladores, 2014) ya encontró que la documentación de arquitectura suele estar desactualizada e inconsistente, y que los formatos únicos no sirven para tareas concretas ([PDF de Fraunhofer](https://www.iese.fraunhofer.de/content/dam/iese/dokumente/alte-dateien/study_software_architecture_documentation_for_developers_survey-en-fraunhofer_iese.pdf)). **[Hecho, antiguo]**
- **Incorporación de personas nuevas (onboarding):** no encontré ninguna encuesta de 2025-2026 que mida el tiempo de incorporación en función de la calidad de la documentación de arquitectura. **[Dato no disponible]**

### 3.2 Causas de caídas

- **La gestión de cambios y la configuración dominan las caídas de TI y software.** Fueron 62 % de las causas más comunes de caídas graves de sistemas y software, y 50 % de las caídas graves de red; les siguen fallas de proveedores de red externos (34 %) y de hardware (31 %). En errores humanos, "el personal no siguió el procedimiento" aparece en 58 % de los casos. Uptime Institute, informe 2025, citado por [Network World](https://www.networkworld.com/article/3980366/networking-errors-pose-threat-to-data-center-reliability.html) el 8 de mayo de 2025. **[Hecho vía prensa especializada; el informe es de pago. Confianza media-alta]**
- **El costo sube aunque la frecuencia baje.** 57 % de las organizaciones dice que su última caída grave costó más de USD 100.000, y 1 de cada 5 dice que superó USD 1 millón. La energía sigue siendo la causa principal, y crecen las caídas por fibra y conectividad. Uptime Institute, informe 2026, mayo de 2026 ([BusinessWire](https://www.businesswire.com/news/home/20260513289344/en/Uptime-Announces-Annual-Outage-Analysis-Report-2026), [TechRepublic](https://techrepublic.com/article/news-data-center-outages-decline-costs-rise/)). **[Hecho, confianza alta]**
- **Las caídas de alto impacto tienen un costo mediano de USD 2 millones por hora**, y el costo anual mediano es de USD 76 millones. Encuesta a 1.700 equipos en 23 países ([New Relic Observability Forecast 2025](https://newrelic.com/press-release/20250917), 17 de septiembre de 2025). **[Hecho, con sesgo: New Relic vende observabilidad. Confianza media]**
- **Ejemplo de cascada: AWS us-east-1, 19 y 20 de octubre de 2025.** Una condición de carrera en la automatización de DNS de DynamoDB dejó vacío un registro DNS. El efecto se propagó a EC2: el gestor de arrendamientos (DWFM) entró en "colapso congestivo" y se acumuló un atasco de propagaciones de estado de red. Siguieron fallas en los chequeos de salud del balanceador NLB, terminaciones de instancias y falta de capacidad en Lambda. El resumen oficial nombra unos 15 servicios afectados ([AWS, resumen posterior al evento](https://aws.amazon.com/message/101925/)). **[Hecho, confianza alta]**
- **Cómo se forman las cascadas.** La sobrecarga es la causa más común: al perder capacidad, los servidores restantes reciben más carga de la que aguantan. El libro de SRE de Google advierte que "los reintentos pueden desestabilizar un sistema" ([Google SRE Book, Addressing Cascading Failures](https://sre.google/sre-book/addressing-cascading-failures/)). Es una fuente clásica, sin fecha de 2025. **[Hecho]**

**[Inferencia, confianza media]** Lectura para Strukt: el motor modela muy bien el *mecanismo amplificador* (sobrecarga, reintentos, colas, puntos únicos de falla). Pero las *causas raíz* más frecuentes según Uptime son energía, cambios mal gestionados, configuración y procedimientos, y Strukt no las modela. El argumento "evita caídas" es más débil que "entiende cómo se propaga una falla y compara alternativas".

### 3.3 Costo de las malas decisiones de arquitectura

- No encontré ningún estudio de 2025-2026 que cuantifique el costo de decisiones de arquitectura en sí. **[Dato no disponible]**
- **La deuda técnica, el dato más cercano, desvía entre 10 % y 20 % del presupuesto de productos nuevos.** Es la estimación de directores de tecnología (CIO) de una encuesta de McKinsey de 2020, la cifra mejor documentada pero antigua ([McKinsey, Tech debt: Reclaiming tech equity](https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/tech-debt-reclaiming-tech-equity)). **[Hecho, antiguo]**
- **86 % de los ejecutivos dice que la deuda técnica ya limita sus resultados con IA** ([IBM Institute for Business Value](https://www.ibm.com/thought-leadership/institute-business-value/en-us/report/technical-debt-ai-roi)). **[Hecho, encuesta de un vendedor. Confianza media]**
- La cifra de CISQ sobre el costo de la mala calidad de software (2022) no tiene edición posterior y es un modelo de esfuerzo, no una medición ([análisis de Keyhole Software](https://keyholesoftware.com/technical-debt-statistics/)). **[Estimación]**

### 3.4 Mercado laboral tech 2025-2026 y entrevistas de diseño de sistemas

- **Las ofertas de software se recuperan sin volver a 2020.** En EE. UU., los avisos de desarrollo de software en Indeed seguían 27,5 % por debajo de febrero de 2020 a mediados de 2026, mientras el total de avisos ya estaba en su nivel previo. Desde fines de febrero de 2025 subieron casi 15 %, mientras el total bajó 7 % ([Indeed Hiring Lab, junio de 2026](https://hiringlab.indeed.com/blog/us-labor-market-snapshot-june-2026/); [CIO.com](https://www.cio.com/article/4195780/it-hiring-sees-a-boost-as-software-development-jobs-slowly-bounce-back.html)). La serie diaria de Indeed en [FRED](https://fred.stlouisfed.org/graph/?g=1X1Pw) (IHLIDXUSTPSOFTDEVE) marcaba unos 80,8 puntos el 23 de octubre de 2026 (febrero de 2020 = 100). **[Hecho, confianza alta]**
- **La contratación se inclina hacia los perfiles senior.** En el T1 2026, 69,3 % de los avisos de software eran senior y 4,5 % de entrada ([Indeed Hiring Lab, 23 de julio de 2026](https://hiringlab.indeed.com/2026/07/23/the-labor-market-is-tilting-toward-seniority/)). Entre mayo de 2025 y mayo de 2026, 71 % del aumento neto de avisos vino de puestos senior, y 37 % de puestos con "IA" en el título (Hiring Lab, citado por [CIO.com](https://www.cio.com/article/4195780/it-hiring-sees-a-boost-as-software-development-jobs-slowly-bounce-back.html)). **[Hecho, confianza alta]**
- **Despidos.** Layoffs.fyi registró entre 122.000 y 124.000 despidos en tecnología en 2025 ([Computerworld](https://www.computerworld.com/article/3816579/tech-layoffs-this-year-a-timeline.html)). En 2026 ya iban 128.536 al 10 de septiembre, más que todo 2025 ([Salesforce Ben](https://www.salesforceben.com/2026-tech-layoffs-already-exceed-the-2025-total/)). **[Hecho vía prensa, confianza media-alta]**
- **La IA está cambiando las entrevistas hacia el formato en vivo.** En una encuesta de Karat a 400 líderes de ingeniería (7 de enero de 2026), 62 % de las organizaciones prohíbe la IA en entrevistas técnicas y 71 % dice que la IA hace más difícil evaluar habilidades técnicas; las entrevistas técnicas en vivo las usa 79 % en EE. UU. ([Karat](https://karat.com/engineering-interview-trends-2026/)). En agosto de 2025, Google anunció al menos una ronda presencial para roles técnicos por el uso de IA para hacer trampa ([Axios](https://www.axios.com/2025/08/12/in-person-job-interview-artificial-intelligence)). En una encuesta de The Pragmatic Engineer, 81 % de los entrevistadores de grandes tecnológicas sospechó trampa con IA ([The Pragmatic Engineer](https://newsletter.pragmaticengineer.com/p/the-pulse-146)). **[Hecho, confianza media-alta]**
- **Las rondas de diseño de sistemas siguen y cambian de contenido.** Guías de 2026 reportan preguntas sobre sistemas que sirven modelos de lenguaje en entrevistas generales de ingeniería, no solo de ML ([Exponent](https://www.tryexponent.com/blog/system-design-interview-guide)). No encontré ninguna encuesta neutral que mida qué porcentaje de procesos incluye diseño de sistemas; las fuentes son blogs de empresas de preparación con interés comercial. **[Hecho parcial; prevalencia no medida. Confianza media en que la ronda persiste, baja en su peso exacto]**

**[Inferencia, confianza media]** Hay tres señales: contratación sesgada a perfiles senior, desconfianza en las pruebas de código asíncronas y preguntas de diseño más difíciles (sistemas con IA). Juntas favorecen la preparación de entrevistas de diseño de sistemas frente a la de algoritmos. El volumen total de contratación sigue por debajo de 2020, y casi no hay vacantes de entrada, el segmento que más consume educación técnica.

### 3.5 Contracción de bootcamps y educación técnica

- **Cierres y contracción de bootcamps.** 2U reportó una caída de 40 % en matrículas de bootcamps de programación antes de cerrar esa división en diciembre de 2024 ([Class Central](https://classcentral.com/report/2u-axes-trilogy-bootcamps-layoffs); [Inside Higher Ed](https://www.insidehighered.com/node/171116)). Epicodus, Codeup y otros también cerraron ([BestColleges](https://bestcolleges.com/news/rise-and-fall-of-coding-bootcamps)). **[Hecho, confianza media-alta]**
- **Despidos en plataformas de cursos.** Pluralsight despidió a cerca de 17 % de su personal en junio de 2025 ([Salt Lake Tribune](https://sltrib.com/news/business/2025/06/26/pluralsight-is-leaving-utah-after)). Skillsoft bajó su previsión de ingresos para el año fiscal 2026 ([Nasdaq](https://www.nasdaq.com/articles/skillsoft-reports-3-revenue-dip-q2)). Hay un titular sobre el despido del equipo de currículo de Codecademy en febrero de 2026 ([EdTech Innovation Hub](https://www.edtechinnovationhub.com/news/tag/Layoffs)); solo vi el titular. **[Hecho / Estimación]**

---

## 4. Precios, conversión y abandono

### 4.1 Precios B2C de aprendizaje y preparación para desarrolladores

| Producto | Precio | Modelo | Fuente y fecha | Confianza |
|---|---|---|---|---|
| LeetCode Premium | USD 35/mes o USD 159/año; promoción para escuelas USD 99 (grupos de 50+, ago-sep 2026) | Suscripción | [PracHub, oct. 2026](https://prachub.com/resources/leetcode-pricing); [LeetCode Discuss](https://leetcode.com/discuss/post/8465944/back-to-school-2026-schools-in-leets-on-v0tto/) | Media |
| ByteByteGo (cursos) | Anual USD 399 de lista, frecuentemente USD 189; de por vida USD 999 de lista, unos USD 499 en oferta | Anual y de por vida | [DesignGurus (competidor)](https://www.designgurus.io/answers/detail/grokking-vs-bytebytego-system-design-course-comparison); comentario de ByteByteGo en [su blog](https://blog.bytebytego.com/p/last-call-all-in-one-interview-prep/comments) | Media-baja |
| Codemia | Fuentes contradictorias: unos USD 31-39/mes; de por vida USD 159-183 en promociones | Suscripción y de por vida | [Toolmage](https://www.toolmage.com/en/tool/codemia/); [Javarevisited, ene. 2026](https://javarevisited.blogspot.com/2026/01/is-codemiaio-worth-it-for-faang-system.html?m=1) | Baja (página oficial sin precios visibles) |
| DesignGurus, Grokking System Design | USD 148 de por vida; USD 59 en promoción | Pago único | [DesignGurus](https://www.designgurus.io/pricing) | Media |
| Hello Interview Premium | Pago único que "nunca se renueva automáticamente"; USD 47 a 319 según el plan | Pago único | [Hello Interview](https://www.hellointerview.com/premium-new); [PracHub](https://prachub.com/resources/hellointerview-review-2026) | Media |
| Exponent (coaching) | USD 249 por sesión de 60 min | Servicio | [PracHub](https://prachub.com/resources/exponent-vs-hello-interview) | Baja |
| CodeSignal Learn, Cosmo+ | USD 24,99/mes | Suscripción | [CodeSignal Pricing](https://codesignal.com/pricing/), dic. 2026 | Alta |
| Coursera Plus | USD 59/mes o USD 399/año; promociones de USD 239/año | Suscripción | [Coursera Plus](https://www.coursera.org/courseraplus?hl=en) | Media-alta |
| Udemy Personal Plan | Unos USD 14/mes en plan anual | Suscripción | [OnlineCourseing, may. 2026](https://onlinecourseing.com/udemy-personal-plan/) | Media-baja |
| Platzi Expert (Latam) | Unos USD 400/año (4 cuotas de USD 100) | Suscripción anual | [Platzi](https://platzi.com/precios) | Baja |

**[Inferencia, confianza media]** El rango de precio aceptado en preparación de entrevistas es de USD 150 a 400 por año, o USD 150 a 500 de por vida. Que casi todos ofrezcan planes de por vida o pagos únicos indica dos cosas: la necesidad dura semanas o meses, y competir por precio es común. El precio de referencia en Latinoamérica (Platzi, unos USD 400 al año por un catálogo amplio) indica que un producto de nicho tendría que costar bastante menos ahí.

### 4.2 Conversión freemium

- **Puntos de referencia generales (B2B SaaS):** en freemium de autoservicio, 3-5 % es una buena conversión y 6-8 % es excelente. Con apoyo de ventas, 5-7 % y 10-15 %. En prueba gratuita con registro previo, 8-12 % y 15-25 %. Encuesta a más de 1.000 productos, del 1 de agosto de 2023 ([Lenny's Newsletter](https://www.lennysnewsletter.com/p/what-is-a-good-free-to-paid-conversion)). **[Hecho, confianza media-alta; dato de 2023]**
- **Los productos para desarrolladores convierten menos.** En esa misma fuente, la conversión mediana de empresas que venden a desarrolladores fue de 5 %, la mitad que en el resto. Agregadores menos confiables dan entre 1 % y 4 % para herramientas de desarrollo ([Monetizely](https://www.getmonetizely.com/articles/whats-the-right-ratio-of-free-to-paid-users-in-developer-saas)). **[Hecho / Estimación]**
- **Referencia de edtech de consumo: Duolingo.** Tenía 13,1 millones de suscriptores pagos al 30 de septiembre de 2026 ([10-Q del T3 2026](https://www.sec.gov/Archives/edgar/data/0001562088/000162828026069692/duol-20260930.htm)). Con 12,5 millones de pagos y 137,8 millones de usuarios activos mensuales (MAU) en el T1 2026 ([10-Q del T1 2026](https://www.sec.gov/Archives/edgar/data/0001562088/000162828026029976/duol-20260331.htm)), la proporción de pago es de unos 9,1 % según mi cálculo. Es el mejor caso del sector, no la norma. **[Hecho + Inferencia]**
- **Apps de suscripción (móvil):** cerca de 30 % de los suscriptores cancela en el primer mes en todas las categorías. Las apps de educación tardaron 79 días en llegar a USD 1.000 de ingreso mensual, frente a 60 días en promedio ([RevenueCat 2025](https://www.revenuecat.com/state-of-subscription-apps-2025); [Gigazine](https://wbgsv0a.gigazine.net/gsc_news/en/20250318-mobile-apps-subscriptions-revenue)). El informe 2026 dice que un muro de pago convierte unas 6 veces más que el freemium, con retención similar (27 % frente a 28 %) ([9to5Mac](https://9to5mac.com/2026/03/04/new-report-looks-into-the-sustainability-of-the-subscription-app-market-for-2026/)). **[Hecho, confianza media; es móvil, no web]**

### 4.3 Abandono y estacionalidad en preparación de entrevistas

- **No hay datos públicos de abandono ni de estacionalidad** para Codemia, LeetCode, ByteByteGo, Hello Interview ni similares. **[Dato no disponible]**
- **Las señales indirectas apuntan a abandono alto.** Los competidores priorizan pagos únicos y planes de por vida, y Hello Interview declara que su pago no se renueva. LeetCode hace promociones de regreso a clases (agosto y septiembre). Un análisis informal de entrevistas con estudiantes describe abandono tras cumplir la meta (por ejemplo, pasar la entrevista) ([bookdown, Retention & churn](https://bookdown.org/robertness/pitch/analyses/retention_and_churn.html)). **[Inferencia, confianza media]**
- **[Inferencia, confianza baja]** Ejemplo de LTV: si la preparación típica dura de 2 a 4 meses y el usuario vuelve cada 2 o 3 años, a USD 15/mes el LTV por ciclo queda entre USD 30 y 60. Un plan anual de USD 120-190 cobrado por adelantado captura más valor que el mensual, lo que explica por qué todos empujan planes anuales o de por vida.

### 4.4 ARPU típico

No encontré el ingreso promedio por usuario (ARPU) publicado por ningún producto de preparación de entrevistas. **[Inferencia, confianza baja]** Con los precios anteriores y una mezcla dominada por planes anuales, un ARPU efectivo de USD 8 a 15 por usuario pago al mes en EE. UU. y Europa parece razonable. En Latinoamérica sería de la mitad o menos si se aplica precio por paridad de poder adquisitivo.

### 4.5 Evaluación técnica B2B (por candidato, por asiento)

| Producto | Precio | Unidad | Fuente y fecha | Confianza |
|---|---|---|---|---|
| CodeSignal Hire, plan Build | USD 79/mes en plan anual (USD 99 mensual); 60 créditos al año | Por candidato (unos USD 15,8 por crédito) | [CodeSignal Pricing](https://codesignal.com/pricing/), dic. 2026 | Alta |
| CodeSignal Hire, plan Grow | USD 479/mes en plan anual (USD 599 mensual); 420 créditos al año | Por candidato (unos USD 13,7 por crédito); crédito adicional USD 20 | [CodeSignal Pricing](https://codesignal.com/pricing/) | Alta |
| CodeSignal (contratos reales) | Contrato promedio de USD 24.393 (38 contratos rastreados) | Contrato anual | [Vendr](https://www.vendr.com/marketplace/codesignal) | Media |
| HackerRank Starter | Bajó de USD 165/mes (USD 1.990/año, 120 intentos) a USD 82/mes (USD 990/año, 60 intentos) en julio de 2026 | Por intento | [PricingSaaS](https://pricingsaas.com/companies/hackerrank/diffs/2026W30) | Media-baja (otras fuentes difieren) |
| HackerRank Pro | Entre USD 375 y 449/mes según la fuente | Plan | [Capterra](https://www.capterra.com/p/143549/HackerRank/pricing/) | Baja |
| Codility Basic | USD 5.000/año | Plan | [Capterra](https://www.capterra.com/p/177457/Codility/pricing/) | Baja-media |
| TestGorilla | Core desde USD 215/mes; Plus desde USD 520/mes (anual); créditos por candidato | Cuenta y créditos | [TestGorilla Pricing](https://www.testgorilla.com/pricing/), dic. 2026 | Alta |
| Karat | No publica precios | Por entrevista | [G2](https://www.g2.com/products/karat/pricing) | — |

**[Inferencia, confianza media]** El precio de mercado por candidato evaluado ronda USD 14 a 20 en planes de autoservicio, y los contratos medianos se ubican en las decenas de miles de dólares al año. Los proveedores ya incluyen entrevistadores de IA y supervisión antitrampa con IA. Un nuevo actor tendría que competir en ese rango o justificar más precio por validez y profundidad en diseño de sistemas, algo que hoy nadie cubre bien.

### 4.6 Licencias educativas

| Producto | Precio | Fuente | Confianza |
|---|---|---|---|
| Codio (educación superior) | De USD 48 a 90 por estudiante; modelos institucionales, por departamento o pagados por el estudiante | [Codio, precios para universidades](https://www.codio.com/pricing/colleges-university-pricing) | Media-alta |
| zyBooks | De USD 69 a 90 por estudiante (paga el estudiante); unos USD 195 sin curso | [Soporte de zyBooks](https://support.zybooks.com/hc/en-us/articles/1260801584850-Payment-Cost-financial-aid-refunds-discounts-and-more) | Alta |
| CodeSignal Education | Precio a medida según el tamaño del programa | [CodeSignal Pricing](https://codesignal.com/pricing/) | Alta |
| GoJS Academic | Precio a medida, uso no comercial | [GoJS Pricing](https://gojs.net/latest/pricing) | Alta |

**[Inferencia]** El modelo de "paga el estudiante" (zyBooks, Codio) traslada el costo fuera del presupuesto institucional y acorta la compra. Para Strukt Edu, el precio de referencia es de USD 50 a 90 por estudiante por curso.

---

## 5. Modelos de ingreso de referencia

| Empresa | Cómo gana dinero | Datos verificables | Lección para Strukt |
|---|---|---|---|
| **Codemia** | Suscripción y plan de por vida para práctica de diseño de sistemas con retroalimentación de IA. Más de 120 problemas de diseño de sistemas y 20 de diseño orientado a objetos ([codemia.io](https://codemia.io/)). | Sin ingresos ni usuarios públicos; 2.195 seguidores en [LinkedIn](https://linkedin.com/company/get-codemia). | Es el competidor más cercano en formato ("LeetCode de diseño de sistemas"). No tiene simulación, y recurre a ofertas de por vida. |
| **ByteByteGo** | Libros (*System Design Interview*, volúmenes 1 y 2), plataforma de cursos (anual y de por vida), boletín en Substack con plan pago (artículo extra los miércoles) y patrocinios en el boletín ([About](https://blog.bytebytego.com/about); [kit de medios](https://discover.buysellads.com/bytebytego)). | Dice tener más de 1 millón de suscriptores al boletín y más de 5 millones de estudiantes. Ingresos estimados de USD 3,5 M en 2024 ([GetLatka](https://getlatka.com/companies/bytebytego), baja confianza). | La audiencia gratuita se monetiza con varias fuentes a la vez. Su ventaja es contenido y distribución, no producto interactivo. |
| **LeetCode** | Premium (USD 35/mes o USD 159/año), más productos para escuelas y empresas. | Unos 24,6 M de visitas al mes. Las estimaciones de ingresos van de USD 8 M a 250 M ([Wikipedia](https://en.wikipedia.org/wiki/LeetCode), [GetLatka](https://getlatka.com/companies/leetcode)) y no sirven. | Hay disposición a pagar por práctica repetible con un banco de problemas grande. |
| **Excalidraw** | Editor de código abierto (licencia MIT) y gratuito. Excalidraw+ cobra USD 6 por usuario al mes por escenas ilimitadas, nube, colaboración, más IA, API y SOC 2 ([Excalidraw+](https://plus.excalidraw.com/pricing)). | Sin ingresos públicos. | Lo abierto genera la adopción; lo pago es la capa alojada, de equipo y de cumplimiento normativo. |
| **tldraw** | SDK de lienzo con código visible. Desde la versión 4.0 (septiembre de 2025) exige clave de licencia en producción: prueba de 100 días, licencia gratuita para proyectos personales, descuento para startups y licencia comercial anual ([tldraw](https://tldraw.dev/pricing); [AlternativeTo](https://alternativeto.net/news/2025/9/tldraw-sdk-4-0-adds-five-new-starter-kits-cli-tool-and-enforces-licensing-changes)). En 2025 la licencia estándar costaba USD 6.000 al año para equipos de menos de 10 personas ([tldraw, actualización de licencia](https://tldraw.dev/blog/license-update-for-the-tldraw-sdk)); en diciembre de 2026 la página dice "precio basado en valor". | Cerca de USD 1 M en licencias en su primer año de ventas y USD 10 M de Serie A en abril de 2025. Clientes: ClickUp, Padlet, Craft, Jam ([tldraw, Serie A](https://tldraw.dev/blog/announcing-tldraw-series-a)). | Es el mejor precedente para P9: licenciar un motor visual a otras plataformas puede generar del orden de un millón de dólares al año con pocos clientes grandes. |
| **Eraser** | Freemium con créditos de IA y planes por asiento: Business USD 45 por miembro al mes en plan anual (USD 60 mensual); Business Plus USD 42 con mínimo de 10 asientos; Enterprise a medida. Incluye integración con repositorios Git ([Eraser Pricing](https://www.eraser.io/pricing), dic. 2026). | Ronda semilla de USD 4 M en 2021 ([Crunchbase](https://crunchbase.com/organization/eraser)); sin ingresos públicos. | Un equipo paga USD 40 a 45 por editor si la herramienta se conecta con el código. Es un techo de referencia para P4 Teams. |
| **GoJS** (Northwoods) | Licencia perpetua por desarrollador, sin regalías por uso: individual USD 3.995, equipo de 3 USD 6.990, grupo de 20 USD 11.950, empresa a medida; incluye 1 año de soporte ([GoJS Pricing](https://gojs.net/latest/pricing)). | Precios públicos. | Licenciar un motor de diagramas se sostiene desde hace años con ventas perpetuas por desarrollador. |
| **React Flow** (xyflow) | Librería MIT financiada por suscripciones Pro para empresas (precios contradictorios entre fuentes: de unos USD 129 a 289 al mes) ([React Flow Pro](https://reactflow.dev/pro); [atribución](https://reactflow.dev/attribution)). | Equipo pequeño en Berlín; dicen que la mayoría de los fondos viene de organizaciones. | Un modelo "núcleo abierto delgado" puede sostener a un equipo pequeño. |
| **draw.io** (JGraph) | Gratis en la web; se monetiza como app paga en el marketplace de Atlassian. | 59.375 instalaciones de la app de Confluence ([Atlassian Marketplace](https://marketplace.atlassian.com/plugins/com.mxgraph.confluence.plugins.diagramly/server/overview)). | Distribuirse en marketplaces de herramientas de equipo (Confluence, Notion, GitHub) es un canal B2B probado. |
| **Cloudcraft** (Datadog) | Hoy es gratis con cualquier suscripción de Datadog, sin cobro por asiento ([Cloudcraft](https://www.cloudcraft.co/pricing)). | — | Las plataformas de observabilidad están absorbiendo y regalando los diagramas de arquitectura. Es un riesgo de commoditización para P6 y P7. |
| **IcePanel** | Modelado con C4: gratis para 1 editor; Growth USD 40 por editor al mes; Scale USD 80 (mínimo 20); Enterprise a medida ([IcePanel](https://icepanel.io/pricing)). | — | Confirma un rango de USD 40 a 80 por editor para herramientas de arquitectura para equipos. |

---

## 6. Costos operativos

### 6.1 Infraestructura de un SaaS pequeño

No encontré un estudio independiente sobre el costo típico de infraestructura de un SaaS pequeño. **[Dato no disponible]** Precios de lista actuales (consultados 2026-12-01):

| Servicio | Precio | Fuente |
|---|---|---|
| Vercel Pro | USD 20/mes por asiento de desarrollador; 1 TB de transferencia incluido, luego desde USD 0,15/GB; funciones USD 0,60 por millón de invocaciones | [Vercel](https://vercel.com/pricing) |
| Supabase Pro | USD 25/mes; 100.000 usuarios activos mensuales, 8 GB de base de datos, 250 GB de egreso y USD 10 de cómputo incluidos | [Supabase](https://supabase.com/pricing) |
| Cloudflare R2 (recursos 3D) | USD 0,015 por GB al mes; egreso gratis; capa gratuita de 10 GB | [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/) |

**[Inferencia, confianza media]** Strukt tiene una ventaja estructural: el motor determinista corre en el navegador (Web Worker o WebAssembly), así que la simulación del usuario no consume servidor. Con un stack como el de la tabla, el costo fijo base cabe en unos USD 50 a 150 al mes hasta varios miles de usuarios activos. Los costos que escalan son la IA, las simulaciones en servidor (para Assess y CI) y el soporte.

### 6.2 Precios de las APIs de modelos de lenguaje (diciembre de 2026)

| Proveedor y modelo | Entrada (USD/M tokens) | Salida (USD/M tokens) | Notas | Fuente |
|---|---|---|---|---|
| Anthropic Claude Haiku 5.5 | 0,10 | 0,50 | Para prompts de hasta 100.000 tokens (más largos: 0,50 / 2,50) | [Anthropic Pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Anthropic Claude Sonnet 5.5 | 2,00 | 10,00 | Lectura desde caché a USD 0,10 (0,05×) | Ídem |
| Anthropic Claude Opus 5.5 | 4,00 | 20,00 | Lectura desde caché a USD 0,20 | Ídem |
| Anthropic, API por lotes | −50 % | −50 % | Se combina con el caché | Ídem |
| OpenAI gpt-5.4-nano | 0,20 | 1,25 | Entrada en caché a USD 0,02 | [OpenAI Pricing](https://developers.openai.com/api/docs/pricing) |
| OpenAI gpt-5.4-mini | 0,75 | 4,50 | Entrada en caché a USD 0,075 | Ídem |
| OpenAI gpt-6.2-sol | 2,00 | 10,00 | — | Ídem |
| OpenAI gpt-6.2-astra | 8,00 | 40,00 | Lotes a mitad de precio | Ídem |
| Google gemini-2.5-flash-lite | 0,10 | 0,40 | Tiene capa gratuita | [Google AI Studio Pricing](https://aistudio.google.com/docs/pricing) |
| Google gemini-3.1-flash-lite | 0,25 | 1,50 | — | Ídem |
| Google gemini-3.8-flash | 0,75 hasta el 31/12/2026; 1,50 desde el 1/1/2027 | 3,75; luego 7,50 | El precio se duplica en enero de 2027 | Ídem |
| Google gemini-3.1-pro-preview | 2,00 | 12,00 | Para prompts de hasta 200.000 tokens | Ídem |

Advertencia: en los modelos con razonamiento siempre activo (por ejemplo, Opus 5.5 y Sonnet 5.5), los tokens de razonamiento se cobran como salida y pueden multiplicar el costo de salida. Desde Claude 4.7, el tokenizador produce cerca de 30 % más tokens para el mismo texto (misma fuente de Anthropic). **[Hecho]**

### 6.3 Costo estimado por interacción típica

**[Inferencia, confianza media; supuestos explícitos]**

- **"Explicar un colapso":** entrada de 8.000 tokens (instrucciones de 2.000, modelo serializado de 4.000 y reporte de integridad de 2.000) y salida de 800 tokens, sin contar razonamiento.
- **"Tutor socrático":** sesión de 10 turnos con 12.000 tokens de entrada promedio y 300 de salida por turno.
- **"Texto a arquitectura":** 3.000 tokens de entrada y 3.000 de salida en DSL.

| Modelo | Explicar colapso | Tutor (sesión de 10 turnos) | Texto a arquitectura |
|---|---|---|---|
| Claude Haiku 5.5 | USD 0,0012 | USD 0,014 | USD 0,0018 |
| gemini-2.5-flash-lite | USD 0,0011 | USD 0,013 | USD 0,0015 |
| gpt-5.4-nano | USD 0,0026 | USD 0,028 | USD 0,0044 |
| gpt-5.4-mini | USD 0,0096 | USD 0,10 | USD 0,016 |
| gemini-3.8-flash (precio de 2027) | USD 0,018 | USD 0,20 | USD 0,027 |
| Claude Sonnet 5.5 sin caché | USD 0,024 | USD 0,27 | USD 0,036 |
| Claude Sonnet 5.5 con caché (75 % de la entrada) | unos USD 0,013 | unos USD 0,10 | — |
| Claude Opus 5.5 sin caché | USD 0,048 | USD 0,54 | USD 0,072 |

Por usuario activo al mes, con 20 explicaciones y 4 sesiones de tutor: unos USD 0,08 con modelos pequeños, unos USD 0,65 con Sonnet y caché, y unos USD 1,56 con Sonnet sin caché. Frente a un precio de USD 10 a 15 al mes, la IA cuesta entre menos de 1 % y unos 16 % del ingreso. Estos cálculos no incluyen el sobrecosto por escribir en caché (1,25 veces el precio de entrada) ni los tokens de razonamiento. El riesgo está en los usuarios gratuitos sin límite y en los cambios de precio, como la duplicación de Gemini Flash en enero de 2027.

### 6.4 Comisiones de pago

| Proveedor | Tarifa base | Extras relevantes | Fuente |
|---|---|---|---|
| Stripe (procesador; tú eres el comerciante registrado) | 2,9 % + USD 0,30 por tarjeta nacional de EE. UU. | +1,5 % por tarjeta internacional; +1 % por conversión de moneda; Stripe Billing 0,7 % del volumen recurrente; Stripe Tax 0,5 % por transacción | [Stripe Pricing](https://stripe.com/pricing) |
| Stripe Managed Payments (Stripe es el comerciante registrado) | +3,5 % sobre el total, además de la tarifa de procesamiento | Gestiona impuestos indirectos en más de 80 países; en beta desde abril de 2025 según Paddle | [Soporte de Stripe](https://support.stripe.com/questions/managed-payments-pricing); [Paddle](https://www.paddle.com/resources/stripe-managed-payments) |
| Paddle (comerciante registrado) | 5 % + USD 0,50 por transacción | Sin cargos mensuales; precio especial para productos de menos de USD 10 | [Paddle Pricing](https://www.paddle.com/pricing) |
| Polar (comerciante registrado) | Starter 5 % + USD 0,50; Pro (USD 20/mes) 3,8 % + USD 0,40; Growth (USD 100/mes) 3,6 % + USD 0,35; Scale (USD 400/mes) 3,4 % + USD 0,30 | +1,5 % por tarjeta no estadounidense; disputas USD 15; costos de pago al vendedor vía Stripe | [Polar Pricing](https://polar.sh/resources/pricing) |
| Lemon Squeezy (comerciante registrado, de Stripe desde 2024) | 5 % + USD 0,50 | Extras sin verificar; la fuente es un competidor | [Payhip, jun. 2026](https://payhip.com/blog/lemon-squeezy-alternatives/); [TechCrunch](https://techcrunch.com/2024/07/26/stripe-acquires-payment-processing-startup-lemon-squeezy/) |

**[Inferencia, cálculo propio]** Costo efectivo de cobrar:

| Escenario | USD 15/mes | USD 120/año |
|---|---|---|
| Stripe, tarjeta de EE. UU. con Billing | USD 0,84 (5,6 %) | USD 4,62 (3,9 %) |
| Stripe, tarjeta internacional con Billing | USD 1,07 (7,1 %) | USD 6,42 (5,4 %) |
| Stripe internacional con Managed Payments | unos USD 1,59 (10,6 %) | unos USD 10,6 (8,9 %) |
| Paddle | USD 1,25 (8,3 %) | USD 6,50 (5,4 %) |
| Polar Starter, tarjeta internacional | USD 1,48 (9,8 %) | USD 8,30 (6,9 %) |

En tickets bajos, el cargo fijo pesa mucho; los planes anuales reducen la comisión a la mitad o menos. Un comerciante registrado (Paddle, Polar, Lemon Squeezy o Stripe Managed Payments) resuelve el IVA y los impuestos sobre ventas internacionales, algo valioso para un fundador solo que vende en muchos países. Stripe no está disponible directamente en varios países de Latinoamérica. Fuentes de terceros dicen que opera en Brasil y México, que Chile está en vista previa y que Colombia no es oficial ([DEV Community, 2026](https://dev.to/cristiantalasanchez/payment-gateways-in-latam-2026-the-guide-you-need-before-collecting-your-first-dollar-1i1h)). No pude verificar la lista oficial. La elección depende de la jurisdicción de la empresa.

---

## 7. Implicaciones para Strukt

### 7.1 Pros

1. **Público objetivo amplio y bien ubicado.** Hay 36,5 millones de desarrolladores profesionales, la contratación se concentra en perfiles senior (69,3 % de los avisos de software en EE. UU.) y las entrevistas vuelven al formato en vivo, donde importa el razonamiento de diseño. Todo eso favorece a Academy frente a la práctica de algoritmos.
2. **Disposición a pagar probada en los dos extremos.** En B2C se pagan USD 150 a 400 al año por preparación. En B2B, USD 14 a 20 por candidato evaluado y contratos promedio de unos USD 24.000 al año (CodeSignal).
3. **Licenciar el motor tiene precedentes (P9).** tldraw (cerca de USD 1 M en su primer año de licencias), GoJS (licencias perpetuas) y React Flow muestran que un motor visual especializado puede venderse a otras plataformas.
4. **Costo marginal casi nulo.** El motor corre en el navegador y la IA puede funcionar con modelos pequeños por USD 0,001 a 0,01 por interacción. El margen bruto potencial del producto digital es alto.
5. **El dolor es real y caro.** 57 % de las caídas graves cuestan más de USD 100.000, y 56 % reporta documentación desactualizada. Las cascadas, como la de AWS en octubre de 2025, son fáciles de explicar con la metáfora visual de Strukt.
6. **Hay espacio sin cubrir.** Ningún competidor de preparación (Codemia, ByteByteGo, Hello Interview, DesignGurus) ni de evaluación (CodeSignal, HackerRank) ofrece simulación de carga y fallas sobre el diseño del candidato. Los competidores directos se analizan en otro informe.

### 7.2 Debilidades detectadas

| Código | Debilidad | Severidad sugerida | Por qué |
|---|---|---|---|
| MN-1 | **La demanda de preparación de entrevistas es episódica: mucho abandono y LTV corto.** | **Alta** | Academy es la línea B2C más natural. Los competidores ya renunciaron a la suscripción recurrente (planes de por vida, pagos únicos sin renovación), cerca de 30 % de los suscriptores de apps cancela en el primer mes y no hay datos públicos que lo contradigan. Confirma la hipótesis I-1.5. Lo atenúa que la gente vuelve a buscar trabajo cada pocos años y que el segmento puede servir de canal de adquisición. |
| MN-2 | **No hay cifras confiables de tamaño de mercado para los segmentos de Strukt.** | Media | Las consultoras difieren hasta 10 veces. Sin un tamaño de abajo hacia arriba no se puede calibrar la meta de ingresos. Mi estimación de 1 a 4 millones de personas al año que preparan diseño de sistemas tiene confianza baja. |
| MN-3 | **Presión de precio en B2C por competidores con contenido y distribución.** | Alta | ByteByteGo tiene más de 1 millón de suscriptores y libros; LeetCode, unos 24,6 millones de visitas al mes; DesignGurus vende a USD 59 en promoción. Para cobrar más, Strukt tiene que demostrar que simular aporta más que leer, y eso aún no está validado. |
| MN-4 | **Los canales institucionales se contraen (bootcamps, plataformas de cursos).** | Media para bootcamps; baja-media para universidades | Matrículas de 2U −40 % y cierres; despidos en Pluralsight y Codecademy; Udemy −9 %; capital de riesgo en edtech en su mínimo de la década. Las universidades son más estables, pero compran despacio (USD 50-90 por estudiante). |
| MN-5 | **Assess compite con proveedores consolidados en precio por candidato y exige una venta consultiva.** | Alta para un fundador solo | El rango de USD 14 a 20 por candidato ya incluye entrevistadores de IA. Vender a reclutamiento requiere ventas, integraciones con sistemas de seguimiento de candidatos y confianza. A esto se suma el riesgo legal, que se trata en otro informe. |
| MN-6 | **El motor de Strukt no ataca las causas raíz más frecuentes de las caídas.** | Media | Según Uptime, dominan la energía, la gestión de cambios y configuración, y los procedimientos. Strukt modela la amplificación (sobrecarga, reintentos, cascadas). Un argumento empresarial del tipo "previene caídas" se puede refutar con datos; "entiende la propagación y compara alternativas" sí se sostiene. |
| MN-7 | **Los diagramas de arquitectura se están volviendo commodity.** | Media | Cloudcraft es gratis dentro de Datadog, Excalidraw+ cuesta USD 6 por usuario y Eraser genera diagramas con IA. El techo para herramientas de arquitectura de equipo ronda USD 40 a 80 por editor (IcePanel, Eraser), y solo si se integran con código o modelo. Teams necesita la simulación como diferencial; el lienzo no basta. |
| MN-8 | **Depende del ciclo de contratación, y casi no hay vacantes de entrada.** | Media | Los avisos de software siguen entre 19 % y 27 % por debajo de 2020, los despidos de 2026 superan a los de 2025 y solo 4,5 % de los avisos son de entrada. El segmento junior, el más grande en edtech, tiene poca motivación para pagar. Academy debería apuntar a perfiles de nivel medio y senior. |
| MN-9 | **En Latinoamérica la disposición a pagar es menor y cobrar es más difícil.** | Media-baja | La referencia regional es Platzi (unos USD 400 al año por catálogo completo). Las comisiones fijas pesan entre 8 % y 10 % en tickets de USD 15. Stripe no opera directamente en varios países de la región. Exige precios por paridad de poder adquisitivo y un comerciante registrado. |
| MN-10 | **Los precios de la IA cambian y hay riesgo de abuso en la capa gratuita.** | Baja | Hoy el costo es bajo (de USD 0,08 a 1,56 por usuario activo al mes), pero los precios cambian (Gemini Flash se duplica en enero de 2027) y los tokens de razonamiento inflan la salida. Se controla con límites por usuario, caché y modelos pequeños. |
| MN-11 | **Nueve productos implican seis compradores con economías distintas.** | Alta | Individuos (precio bajo y alto abandono), reclutadores (venta consultiva), líderes de ingeniería (por asiento), universidades (por estudiante y ciclo lento), grandes empresas (SOC 2 y ventas largas) y plataformas que licencian (pocos acuerdos grandes). Cada uno tiene su propio costo de adquisición y ciclo de venta. Para un fundador solo, la economía obliga a elegir una o dos líneas. |

### 7.3 Ejemplo de escala

**[Inferencia, confianza baja; solo para ver órdenes de magnitud]** Llegar a USD 1 millón de ingresos recurrentes anuales (ARR) solo con B2C, con un ARPU neto de USD 8 al mes, requiere unos 10.400 usuarios pagos activos a la vez. Con una conversión de 3 % a 5 %, eso equivale a entre 210.000 y 350.000 usuarios gratuitos activos. Si además la preparación dura de 2 a 4 meses, esa base se renueva varias veces al año, y la adquisición tiene que ser continua y barata (contenido, comunidad, replays compartibles). Con licencias, en cambio, bastarían entre 10 y 20 clientes con contratos de USD 50.000 a 100.000 al año, a la manera de tldraw, pero con ciclos de venta largos.

### 7.4 Preguntas abiertas

1. **¿Cuál es la conversión real y el abandono mensual de un producto de preparación de diseño de sistemas?** No hay datos públicos. Se pueden obtener con una lista de espera y pruebas de precio (mensual frente a anual frente a por vida).
2. **¿Cuántas personas preparan diseño de sistemas al año, y cuántas en español?** Se necesitan datos propios: Google Trends, tamaño de comunidades y una encuesta corta.
3. **¿La simulación interactiva vale más que el contenido?** Hay que medir si los usuarios pagan más (o abandonan menos) con escenarios simulados que con guías estáticas.
4. **¿Hay demanda B2B de "simular antes de construir" en equipos de ingeniería?** El 90 % de vFunction que dice que "mejoraría" sus prácticas viene de un vendedor. Se necesitan entrevistas con líderes técnicos.
5. **¿Quién compraría una licencia del motor (P9)?** Plataformas de preparación (Educative, DesignGurus, ByteByteGo, Hello Interview), cursos universitarios o herramientas de diagramación. ¿Pagarían en el rango de tldraw o GoJS, o lo verían como regalar ventaja a un competidor?
6. **¿Qué precio por paridad de poder adquisitivo funciona en Latinoamérica?** ¿Conviene que Latinoamérica sea el mercado inicial o un mercado secundario de un producto en inglés?
7. **¿Qué proveedor de pagos es viable** según la jurisdicción de la empresa del fundador: Stripe directo o un comerciante registrado?
8. **¿Qué parte del ingreso se iría en IA** cuando haya datos reales de uso, y qué límite poner a la capa gratuita?
9. **Datos que faltan por el límite de búsquedas:** precio de compra de LeanIX, ingresos de Ardoq, ingresos oficiales de Miro y Lucid, precios de Mermaid Chart y de Educative, y lista oficial de países de Stripe.

---

## 8. Fuentes

Todas consultadas el 2026-12-01, salvo que se indique otra fecha. La fecha entre paréntesis es la de publicación del dato cuando se conoce.

**Población de desarrolladores y mercado laboral**
- https://www.slashdata.co/developer-population (T3 2025)
- https://slashdata.co/post/global-developer-population-trends-2025-how-many-developers-are-there (2025)
- https://shiftmag.dev/there-are-47-million-developers-in-the-world-5200 (2025)
- https://www.secondtalent.com/resources/countries-with-most-software-developers/ (2026)
- https://github.blog/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/ (28 oct. 2026)
- https://github.blog/news-insights/research/octoverse-2024/ (2024)
- https://survey.stackoverflow.co/2025/work (2025)
- https://hiringlab.indeed.com/blog/us-labor-market-snapshot-june-2026/ (jun. 2026)
- https://hiringlab.indeed.com/2026/07/23/the-labor-market-is-tilting-toward-seniority/ (23 jul. 2026)
- https://www.cio.com/article/4195780/it-hiring-sees-a-boost-as-software-development-jobs-slowly-bounce-back.html (2026)
- https://fred.stlouisfed.org/graph/?g=1X1Pw (serie IHLIDXUSTPSOFTDEVE, oct. 2026)
- https://www.computerworld.com/article/3816579/tech-layoffs-this-year-a-timeline.html (2025-2026)
- https://www.salesforceben.com/2026-tech-layoffs-already-exceed-the-2025-total/ (sept. 2026)
- https://karat.com/engineering-interview-trends-2026/ (7 ene. 2026)
- https://www.axios.com/2025/08/12/in-person-job-interview-artificial-intelligence (12 ago. 2025)
- https://newsletter.pragmaticengineer.com/p/the-pulse-146 (2025)
- https://interviewing.io/blog/how-is-ai-changing-interview-processes-not-much-and-a-whole-lot (oct. 2025)
- https://www.tryexponent.com/blog/system-design-interview-guide (2026)

**Tamaño de mercado**
- https://www.datainsightsreports.com/reports/interview-preparation-tool-market-294253
- https://www.thebusinessresearchcompany.com/report/interview-preparation-tool-market-report
- https://www.verifiedmarketresearch.com/product/interview-preparation-tool-market/
- https://marketintelo.com/report/coding-interview-preparation-market
- https://www.wiseguyreports.com/reports/technical-interview-platform-market
- https://www.theinsightpartners.com/reports/pre-employment-testing-software-market
- https://marketresearchfuture.com/reports/pre-employment-testing-software-market-38305
- https://www.thebusinessresearchcompany.com/report/diagramming-software-global-market-report
- https://www.wiseguyreports.com/reports/diagramming-software-market
- https://www.globalgrowthinsights.com/market-reports/diagramming-software-market-114443
- https://www.techsciresearch.com/report/visual-collaboration-platform-software-market/18783.html
- https://www.researchnester.com/reports/cloud-based-collaboration-software-market/767
- https://www.sacra.com/c/miro
- https://www.marketresearch.com/Prof-Research-v4036/Enterprise-Architecture-Tools-Global-Insights-43011828
- https://www.gartner.com/en/documents/7015598 (6 oct. 2025)
- https://news.sap.com/2025/10/sap-leanix-a-leader-gartner-magic-quadrant-enterprise-architecture-tools/ (oct. 2025)
- https://www.businesswire.com/news/home/20260205833497/en/coursera-reports-fourth-quarter-and-full-year-2025-financial-results/ (5 feb. 2026)
- https://www.sec.gov/Archives/edgar/data/0001651562/000165156226000051/presentation_supplementa.htm (2026)
- https://axios.com/2026/05/11/coursera-udemy-ai-skills (11 may. 2026)
- https://bestcolleges.com/news/rise-and-fall-of-coding-bootcamps
- https://holoniq.com/notes/edtech-vc-reached-2-4b-for-2024-representing-the-lowest-level-of-investment-in-a-decade (ene. 2025)
- https://www.holoniq.com/notes/1b-in-edtech-venture-capital-to-date-funding-falls-short-of-last-years-midpoint-asia-mena-buck-the-trend (2026)
- https://www.mordorintelligence.com/industry-reports/software-development-tools-market
- https://dataintelo.com/report/global-software-development-tools-market
- https://getlatka.com/companies/hackerrank
- https://www.zippia.com/hackerrank-careers-1422354/revenue
- https://en.wikipedia.org/wiki/LeetCode

**Evidencia del dolor**
- https://www.businesswire.com/news/home/20250429304389/en (29 abr. 2025)
- https://www.atlassian.com/teams/software-development/state-of-developer-experience-2025 (2025)
- https://sdtimes.com/ai/report-ai-productivity-gains-cancelled-out-by-friction-points-in-other-areas-that-slow-developers-down/ (2025)
- https://www.iese.fraunhofer.de/content/dam/iese/dokumente/alte-dateien/study_software_architecture_documentation_for_developers_survey-en-fraunhofer_iese.pdf (2014)
- https://www.networkworld.com/article/3980366/networking-errors-pose-threat-to-data-center-reliability.html (8 may. 2025)
- https://www.businesswire.com/news/home/20260513289344/en/Uptime-Announces-Annual-Outage-Analysis-Report-2026 (13 may. 2026)
- https://techrepublic.com/article/news-data-center-outages-decline-costs-rise/ (6 ago. 2026)
- https://newrelic.com/press-release/20250917 (17 sept. 2025)
- https://www.helpnetsecurity.com/2025/09/23/high-impact-it-outages-costs/ (23 sept. 2025)
- https://aws.amazon.com/message/101925/ (oct. 2025)
- https://sre.google/sre-book/addressing-cascading-failures/
- https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/tech-debt-reclaiming-tech-equity (2020)
- https://www.ibm.com/thought-leadership/institute-business-value/en-us/report/technical-debt-ai-roi
- https://keyholesoftware.com/technical-debt-statistics/ (2026)
- https://classcentral.com/report/2u-axes-trilogy-bootcamps-layoffs (2024)
- https://www.insidehighered.com/node/171116
- https://sltrib.com/news/business/2025/06/26/pluralsight-is-leaving-utah-after (26 jun. 2025)
- https://www.nasdaq.com/articles/skillsoft-reports-3-revenue-dip-q2 (sept. 2025)
- https://www.edtechinnovationhub.com/news/tag/Layoffs (feb. 2026)

**Precios, conversión y abandono**
- https://prachub.com/resources/leetcode-pricing (oct. 2026)
- https://leetcode.com/discuss/post/8465944/back-to-school-2026-schools-in-leets-on-v0tto/ (ago. 2026)
- https://www.designgurus.io/answers/detail/grokking-vs-bytebytego-system-design-course-comparison
- https://blog.bytebytego.com/p/last-call-all-in-one-interview-prep/comments
- https://www.toolmage.com/en/tool/codemia/
- https://javarevisited.blogspot.com/2026/01/is-codemiaio-worth-it-for-faang-system.html?m=1 (ene. 2026)
- https://www.designgurus.io/pricing
- https://www.hellointerview.com/premium-new
- https://prachub.com/resources/hellointerview-review-2026 (2026)
- https://prachub.com/resources/exponent-vs-hello-interview (2026)
- https://codesignal.com/pricing/
- https://www.coursera.org/courseraplus?hl=en
- https://onlinecourseing.com/udemy-personal-plan/ (may. 2026)
- https://platzi.com/precios
- https://www.lennysnewsletter.com/p/what-is-a-good-free-to-paid-conversion (1 ago. 2023)
- https://www.getmonetizely.com/articles/whats-the-right-ratio-of-free-to-paid-users-in-developer-saas
- https://www.sec.gov/Archives/edgar/data/0001562088/000162828026069692/duol-20260930.htm (T3 2026)
- https://www.sec.gov/Archives/edgar/data/0001562088/000162828026029976/duol-20260331.htm (T1 2026)
- https://www.revenuecat.com/state-of-subscription-apps-2025 (mar. 2025)
- https://wbgsv0a.gigazine.net/gsc_news/en/20250318-mobile-apps-subscriptions-revenue (18 mar. 2025)
- https://9to5mac.com/2026/03/04/new-report-looks-into-the-sustainability-of-the-subscription-app-market-for-2026/ (4 mar. 2026)
- https://bookdown.org/robertness/pitch/analyses/retention_and_churn.html
- https://www.vendr.com/marketplace/codesignal
- https://pricingsaas.com/companies/hackerrank/diffs/2026W30 (jul. 2026)
- https://www.capterra.com/p/143549/HackerRank/pricing/
- https://www.capterra.com/p/177457/Codility/pricing/
- https://www.testgorilla.com/pricing/
- https://www.g2.com/products/karat/pricing
- https://www.codio.com/pricing/colleges-university-pricing
- https://support.zybooks.com/hc/en-us/articles/1260801584850-Payment-Cost-financial-aid-refunds-discounts-and-more

**Modelos de ingreso de referencia**
- https://codemia.io/
- https://linkedin.com/company/get-codemia
- https://bytebytego.com/
- https://blog.bytebytego.com/about
- https://discover.buysellads.com/bytebytego
- https://getlatka.com/companies/bytebytego
- https://getlatka.com/companies/leetcode
- https://plus.excalidraw.com/pricing
- https://tldraw.dev/pricing
- https://tldraw.dev/blog/license-update-for-the-tldraw-sdk (2025)
- https://tldraw.dev/blog/announcing-tldraw-series-a (9 abr. 2025)
- https://alternativeto.net/news/2025/9/tldraw-sdk-4-0-adds-five-new-starter-kits-cli-tool-and-enforces-licensing-changes (sept. 2025)
- https://www.eraser.io/pricing
- https://crunchbase.com/organization/eraser
- https://gojs.net/latest/pricing
- https://reactflow.dev/pro
- https://reactflow.dev/attribution
- https://marketplace.atlassian.com/plugins/com.mxgraph.confluence.plugins.diagramly/server/overview
- https://www.cloudcraft.co/pricing
- https://icepanel.io/pricing

**Costos operativos**
- https://vercel.com/pricing
- https://supabase.com/pricing
- https://developers.cloudflare.com/r2/pricing/
- https://platform.claude.com/docs/en/about-claude/pricing
- https://developers.openai.com/api/docs/pricing
- https://aistudio.google.com/docs/pricing
- https://stripe.com/pricing
- https://support.stripe.com/questions/managed-payments-pricing
- https://www.paddle.com/resources/stripe-managed-payments
- https://www.paddle.com/pricing
- https://polar.sh/resources/pricing
- https://payhip.com/blog/lemon-squeezy-alternatives/ (jun. 2026)
- https://techcrunch.com/2024/07/26/stripe-acquires-payment-processing-startup-lemon-squeezy/ (26 jul. 2024)
- https://dev.to/cristiantalasanchez/payment-gateways-in-latam-2026-the-guide-you-need-before-collecting-your-first-dollar-1i1h (2026)
