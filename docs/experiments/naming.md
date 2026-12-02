# Sesión de naming — nombre público para "Strukt"

> Estado: **borrador para el fundador**, 2026-12-01.
> Base: decisión DF-1 y propuesta R-12 de [03-soluciones.md](../03-soluciones.md).
> Alcance: 87 nombres revisados en los registros de dominios, 40 en la tabla principal, 10 finalistas con búsqueda de conflictos.
> No se registró, compró ni reservó ningún dominio ni marca. Esto no es asesoría legal: las búsquedas de marca son públicas, parciales y deben confirmarse con una búsqueda formal.

---

## 1. Resumen

Lista corta recomendada, en orden. Los tres primeros son la recomendación final (sección 5).

1. **Riostra** — En español, la pieza que arriostra una estructura para que no colapse con cargas laterales. Tiene .dev y .io libres y no apareció ningún conflicto en software ni en el índice de marcas de EE. UU.
2. **Tensegra** — Viene de *tensegrity* (tensegridad): estabilidad por equilibrio de tensiones, donde una pieza que falla redistribuye la carga. Es la mejor metáfora del producto. Solo tiene .dev libre.
3. **Stresia** — Palabra acuñada a partir de *stress* o estrés. Es corta, pegajosa y está ligada a las pruebas de carga. Tiene .dev y .io libres y no tiene conflictos conocidos. Riesgo: suena a nombre de enfermedad.
4. **Fisurio** — Viene de *fisura*: la grieta que se propaga. Comparte con Cargalab el tener .com, .dev y .io libres. Riesgo: en español, "fisura" se asocia mucho con un término médico.
5. **Cargalab** — "Carga" más "lab". Tiene los tres dominios libres y la marca aparece libre en EE. UU. Riesgos: existe CargoLab, un planificador de carga en 3D, y en inglés se entiende menos.
6. **Struta** — Viene de *strut* (puntal) y evoca "estructura" en ambos idiomas. Tiene .dev y .io libres. Riesgo serio: está a una letra de Apache Struts, marca registrada de la ASF y conocida en devtools.
7. **Spanlab** — Juega con el *span* de un puente y el *span* de las trazas distribuidas. Tiene .dev y .io libres. Riesgos: es descriptivo y débil como marca, y el usuario de GitHub lo tiene un laboratorio de Stanford.

---

## 2. Criterios

Los seis criterios vienen de R-12 y del encargo de esta sesión.

| # | Criterio | Cómo se evaluó |
|---|---|---|
| C1 | Funciona en inglés y en español: fácil de pronunciar en ambos y sin significado malo en ninguno. | Juicio propio (opinión). |
| C2 | No choca con devtools ni con productos de software existentes. | Búsquedas web, usuarios u organizaciones de GitHub, paquetes de npm y PyPI. |
| C3 | Tiene .com o .dev disponible. Lo ideal es tener ambos, y .io suma. | Consultas RDAP a los registros oficiales. |
| C4 | La marca aparece libre en las clases de Niza 9, 41 y 42 en EE. UU., la UE y Colombia. | Índice público de marcas de EE. UU. (Trademarkia y Justia, que replican la USPTO). La UE y Colombia **no se pudieron verificar** de forma automática (ver abajo). |
| C5 | Corto (idealmente 8 letras o menos) y memorable. | Conteo de letras y juicio propio. |
| C6 | Ligado a estructura, carga, estrés, resiliencia o propagación de fallos. | Juicio propio. |

**Escala de puntaje.** Cada criterio va de 0 a 5, con un máximo de 30. Para C3 la regla es fija: los tres dominios libres valen 5; .dev y .io, 4; solo .dev, 3; solo .com, 3; solo .io, 1; ninguno, 0. Los demás puntajes son opinión, informada por los hechos de la sección 4.

**Método de dominios.** Las consultas se hicieron una tras otra, el 2026-12-01, contra los servidores RDAP de cada registro. Un HTTP 200 significa registrado y un 404, disponible:

- .com: `https://rdap.verisign.com/com/v1/domain/NOMBRE.com`
- .dev: `https://pubapi.registry.google/rdap/domain/NOMBRE.dev`
- .io: `https://rdap.identitydigital.services/rdap/domain/NOMBRE.io`

Como control se consultó un nombre aleatorio (`qzxvkwplmr7`), que dio 404 en los tres. Los cinco nombres que R-12 marcaba como tomados se repitieron y dieron los mismos resultados. Ningún resultado fue ambiguo, así que no hay "?" en las tablas.

**Límites de la búsqueda de marcas.** Las bases de la EUIPO (eSearch y TMview), la WIPO Global Brand Database y la SIC de Colombia (SIPI) son aplicaciones interactivas que no se pudieron consultar desde esta sesión. Para la UE y Colombia, C4 queda **pendiente**. La columna C4 refleja solo EE. UU., más lo que aparezca en búsquedas web generales.

---

## 3. Tabla completa de candidatos

Leyenda: **L** = libre (RDAP 404), **T** = tomado (RDAP 200). Todos los datos de dominio son del 2026-12-01.

| # | Nombre | Estilo | Significado EN | Significado ES | .com | .dev | .io | Notas rápidas |
|---|---|---|---|---|---|---|---|---|
| 1 | truss | Palabra real EN | Armadura, cercha | — | T | T | T | Descartado por dominios. |
| 2 | brace | Palabra real EN | Riostra, tirante | — | T | T | T | Descartado por dominios. |
| 3 | keystone | Palabra real EN | Dovela clave de un arco | — | T | T | T | Descartado por dominios. Además, "Keystone" es un componente conocido de OpenStack (opinión, no verificado aquí). |
| 4 | girder | Palabra real EN | Viga maestra | — | T | T | T | Descartado por dominios. |
| 5 | strut | Palabra real EN | Puntal | — | T | T | T | Descartado por dominios. |
| 6 | pylon | Palabra real EN | Pilón, torre | Pilón | T | T | T | Descartado por dominios. |
| 7 | loadpath | Compuesto EN | Trayectoria de cargas | — | T | T | T | Descartado por dominios. Era el concepto más preciso. |
| 8 | viga | Palabra real ES | — | Viga | T | T | T | Tomado (confirma R-12). |
| 9 | cascada | Palabra real ES | — (*cascade*) | Cascada | T | T | T | Tomado (confirma R-12). |
| 10 | plomada | Palabra real ES | — | Plomada | T | T | T | Tomado (confirma R-12). |
| 11 | carga | Palabra real ES | — (suena a *cargo*) | Carga | T | **L** | T | Solo .dev libre. Es una palabra genérica en español y débil como marca (opinión). Hay un usuario `carga` en GitHub. |
| 12 | arco | Palabra real ES | — (*arc*) | Arco | T | T | T | Descartado por dominios. |
| 13 | cimbra | Palabra real ES | — | Cimbra (estructura temporal para construir un arco) | T | T | T | Descartado por dominios. |
| 14 | **riostra** | Palabra real ES | — | Riostra (elemento de arriostramiento) | T | **L** | **L** | **Finalista.** |
| 15 | cercha | Palabra real ES | — | Cercha (armadura, término usado en Colombia) | T | **L** | **L** | En inglés la pronunciación es ambigua ("ser-cha" o "ker-cha"). Hay un usuario `cercha` en GitHub, creado en 2025 y sin repositorios. No quedó como finalista. |
| 16 | fisura | Palabra real ES | Cognado de *fissure* | Fisura, grieta | T | **L** | **L** | Descartado en la búsqueda de conflictos: hay una marca viva en EE. UU. y fisura.com es una tienda de regalos (sección 4.11). |
| 17 | firmitas | Latín | — | — (la *firmitas* de Vitruvio: solidez) | T | T | T | Descartado por dominios. |
| 18 | pondera | Latín o raíz común | Evoca *ponder* | "Pondera" (sopesa) | T | T | T | Descartado por dominios. |
| 19 | **tensegra** | Raíz griega y latina, acuñado | Evoca *tensegrity* | Evoca tensegridad | T | **L** | T | **Finalista.** |
| 20 | statika | Raíz griega | Evoca *statics* | Evoca estática | T | **L** | T | Descartado en conflictos: los paquetes `statika` de npm y PyPI ya existen (sección 4.11). |
| 21 | tekton | Griego | Constructor | — | T | T | T | Descartado por dominios. Además choca con Tekton, el sistema de CI/CD para Kubernetes (opinión, no verificado aquí). |
| 22 | fractio | Latín | Fractura (raíz) | Fractura (raíz) | T | **L** | T | Solo .dev libre. Suena médico y frío (opinión). No quedó como finalista. |
| 23 | spanlab | Compuesto EN | *Span* (luz de un puente, *span* de trazas) + lab | Se entiende entre desarrolladores | T | **L** | **L** | **Finalista.** Coincide con lo que R-12 ya sabía. |
| 24 | stresslab | Compuesto EN | Laboratorio de estrés | Se entiende entre desarrolladores | T | T | **L** | No cumple C3: no tiene .com ni .dev. |
| 25 | loadline | Compuesto EN | Línea de carga | — | T | T | T | Tomado (confirma R-12). |
| 26 | holdline | Compuesto EN | *Hold the line* | — | T | T | T | Tomado (confirma R-12). |
| 27 | **cargalab** | Compuesto ES-EN | Carga + lab (evoca *cargo*) | Laboratorio de carga | **L** | **L** | **L** | **Finalista.** Los tres dominios libres. |
| 28 | **tramolab** | Compuesto ES-EN | Evoca *tram* (tranvía) | Tramo (de un puente) + lab | T | **L** | **L** | **Finalista.** |
| 29 | sismolab | Compuesto ES-EN | Evoca *seismo-* | Laboratorio de sismos | T | **L** | **L** | Descartado en conflictos: lo usan muchos laboratorios de sismología (sección 4.11). |
| 30 | quakelab | Compuesto EN | Laboratorio de terremotos | Se entiende | T | **L** | **L** | Descartado en conflictos: QUAKE es marca viva de ZeniMax (sección 4.11). |
| 31 | failmap | Compuesto EN | Mapa de fallos | Se entiende entre desarrolladores | T | **L** | **L** | Descartado en conflictos: la organización `failmap` de GitHub es un proyecto de seguridad neerlandés (sección 4.11). |
| 32 | trussly | Acuñado (truss + -ly) | Evoca *truss* | — | T | **L** | T | Descartado en conflictos: está a una letra de TRUSTLY, marca viva en las clases 9 y 42 (sección 4.11). |
| 33 | strukto | Acuñado | Evoca *structure* | Evoca estructura | T | **L** | T | Descartado: es demasiado parecido a Strukt, justo el choque que DF-1 quiere evitar. |
| 34 | **tensia** | Acuñado | Evoca *tension* | Evoca tensión | T | **L** | T | **Finalista.** |
| 35 | **struta** | Acuñado | Evoca *strut* | Evoca estructura | T | **L** | **L** | **Finalista.** |
| 36 | **stresia** | Acuñado | Evoca *stress* | Evoca estrés | T | **L** | **L** | **Finalista.** |
| 37 | **fisurio** | Acuñado | Evoca *fissure* | Evoca fisura | **L** | **L** | **L** | **Finalista.** Los tres dominios libres. |
| 38 | resista | Palabra real ES | Evoca *resist* | "Resista" (del verbo resistir) | T | **L** | **L** | Descartado en conflictos: hay muchas marcas RESISTA vivas en EE. UU. y una organización `Resista` en GitHub (sección 4.11). |
| 39 | **cedenza** | Acuñado | Evoca *cadenza* (música) | Evoca cedencia (fluencia del material) | T | **L** | **L** | **Finalista.** |
| 40 | strainly | Acuñado (strain + -ly) | Evoca *strain* (deformación) | — | T | **L** | T | Solo .dev libre. En español no dice nada y el sufijo "-ly" está muy gastado (opinión). |

**Anexo: otros 47 nombres revisados en RDAP** (formato .com/.dev/.io):

- **Ningún dominio libre:** plumb, sismo, dovela, onus, fulcra, pondus, statera, portico, andamio, brecha, archly, loadlab, loadwise, tensyl, arcolab, tensora, strukta, rigora y spanwise. Todos T/T/T.
- **Solo .io libre (no cumplen C3):** puntal, tirante, pandeo y tasis.
- **.dev libre, sin .io:** trabe, mensula, tensio, tigna, tensara y cargora. Todos T/L/T.
- **.dev y .io libres:** estribo, faultpath (9 letras), tensilab, vigalab, dovelab, resilab, pondra, strukla, fractalab (9), strainmap (9), loadmap, stressly, stresso, strukio, ruptio, tensuro y pilastra. Todos T/L/L.
- **Los tres libres:** fallura. Suena a *failure* en tono de burla (opinión).

Notas sobre el anexo:

- **pondra:** ya es un producto de datos ("streamhouse") con paquetes en npm y PyPI.
- **loadmap:** tiene usuario en GitHub.
- **strukla y strukio:** son demasiado parecidos a Strukt.

---

## 4. Finalistas

Cada ficha separa los **hechos verificados** (con URL, consultados el 2026-12-01) de la **opinión** (puntajes y riesgos). Para GitHub, "repos" es el número de repositorios cuyo nombre contiene el término, según la API de búsqueda de GitHub.

### 4.1 Riostra

**Hechos verificados**

- **Dominios:** .com T, .dev L, .io L. riostra.com está registrado desde el 2013-09-13 con IONOS. Una petición HTTPS no devolvió ninguna página con título ([RDAP](https://rdap.verisign.com/com/v1/domain/riostra.com)).
- **GitHub, npm y PyPI:** no hay usuario ni organización `riostra` en GitHub (404), ni paquete en npm o PyPI (404). Hay 3 repos con el término: dos son programas de análisis de riostras estructurales (por ejemplo, `cbastianM/sistema-de-riostras`) y uno coincide solo por subcadena (`riostrategic`).
- **Web:** no apareció ningún software, app ni marca llamada Riostra (búsqueda web "Riostra" software OR app OR marca).
- **Marca en EE. UU.:** 0 resultados ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=riostra)).

**Puntaje:** C1 3 · C2 5 · C3 4 · C4 4 · C5 4 · C6 5 = **25/30**.

**Riesgos (opinión)**

- Es una palabra técnica: muchos hispanohablantes que no son ingenieros civiles no la conocen.
- En inglés se pronuncia bien ("ree-OSS-truh"), pero se escribe con cierta duda.
- No tiene .com. Habría que comprarlo al titular actual o usar .dev como dominio principal.
- Lo bueno: tiene identidad latinoamericana propia y un significado exacto (la pieza que evita que la estructura colapse ante cargas laterales).

### 4.2 Tensegra

**Hechos verificados**

- **Dominios:** .com T, .dev L, .io T. tensegra.com está registrado desde el 2025-09-24 con Namecheap. Su HTML muestra una sección `expired-banner`, que parece una página de dominio vencido o estacionado ([RDAP](https://rdap.verisign.com/com/v1/domain/tensegra.com)).
- **GitHub, npm y PyPI:** no hay usuario `tensegra` en GitHub (404), ni paquete en npm o PyPI (404). Hay 4 repos. Uno es una demo de gestión para consultorios de osteopatía ([nicholasdotto2-cyber/tensegra](https://github.com/nicholasdotto2-cyber/tensegra)) y otro está vacío, sin descripción ([JacobFV/tensegra](https://github.com/JacobFV/tensegra)).
- **Web:** no hay un producto llamado Tensegra. Solo aparecen herramientas académicas de *tensegrity*, como [NASA NTRT](https://software.nasa.gov/software/ARC-17093-1).
- **Marca en EE. UU.:** hay un registro, TENSEGRA (serie 76073102), de Tensegra, Inc., en la clase 10 (implantes médicos), **muerto/abandonado** desde 2003 ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=tensegra)).

**Puntaje:** C1 4 · C2 4 · C3 3 · C4 4 · C5 4 · C6 5 = **24/30**.

**Riesgos (opinión)**

- Solo tiene .dev libre. Si el .com vuelve al mercado, conviene vigilarlo.
- Tiene 8 letras, justo en el límite.
- La metáfora es la más fuerte de la lista: en una estructura de tensegridad, la falla de un elemento redistribuye la carga al resto. Es literalmente la propagación de fallos.
- Suena serio y técnico, lo que encaja con la capa de credibilidad de la tesis.

### 4.3 Stresia

**Hechos verificados**

- **Dominios:** .com T, .dev L, .io L. stresia.com está registrado desde el 2025-06-20 con Key-Systems, con servidores de nombres de simply.com. Una petición HTTPS no devolvió ninguna página con título.
- **GitHub, npm y PyPI:** no hay usuario en GitHub (404), ni paquete en npm o PyPI (404). Hay 0 repos.
- **Web:** no apareció ningún uso (búsqueda web "Stresia").
- **Marca en EE. UU.:** 0 resultados ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=stresia)).

**Puntaje:** C1 3 · C2 5 · C3 4 · C4 4 · C5 5 · C6 4 = **25/30**.

**Riesgos (opinión)**

- El final "-sia" recuerda nombres de condiciones médicas (amnesia, anestesia).
- "Estrés" tiene carga emocional negativa fuera del contexto de ingeniería.
- Un tercero registró el .com hace poco y podría estar planeando usarlo.
- Lo bueno: es corto, fácil de recordar y conecta directo con las pruebas de estrés.

### 4.4 Fisurio

**Hechos verificados**

- **Dominios:** .com L, .dev L, .io L. Junto con Cargalab, es el único finalista con los tres libres.
- **GitHub, npm y PyPI:** no hay usuario en GitHub (404), ni paquete en npm o PyPI (404). Hay 0 repos.
- **Web:** no apareció ningún uso. Los resultados cercanos son páginas médicas sobre "fisura anal", por ejemplo en [Lecturio](https://www.lecturio.com/es/concepts/fisura-anal).
- **Marca en EE. UU.:** 0 resultados para "fisurio" ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=fisurio)). Para la raíz "fisura" hay un registro **vivo**: FISURA. (serie 79430020), de Third Round S.L., en la clase 35 (publicidad y gestión), presentado en 2025 ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=fisura)).

**Puntaje:** C1 2 · C2 5 · C3 5 · C4 4 · C5 4 · C6 4 = **24/30**.

**Riesgos (opinión)**

- La asociación médica en español es fuerte y es justo el mercado latinoamericano.
- En inglés el sonido es raro ("fih-SOOR-ee-oh").
- La marca FISURA. viva no está en las clases 9, 41 ni 42, pero su número de serie 79… indica un registro internacional (Protocolo de Madrid). Puede tener extensión en la UE y otros países.

### 4.5 Cargalab

**Hechos verificados**

- **Dominios:** .com L, .dev L, .io L.
- **GitHub, npm y PyPI:** no hay usuario en GitHub (404), ni paquete en npm o PyPI (404). Hay 2 repos menores.
- **Web:** existe **CargoLab**, un planificador de carga en 3D gratuito para el navegador ([Product Hunt](https://www.producthunt.com/products/cargolab)), y **CargoLabs**, una fintech de logística de Virginia ([CB Insights](https://www.cbinsights.com/company/cargolabs)).
- **Marca en EE. UU.:** 0 resultados para "cargalab" y 0 para "cargolab" ([Trademarkia cargalab](https://www.trademarkia.com/search/trademarks?query=cargalab), [Trademarkia cargolab](https://www.trademarkia.com/search/trademarks?query=cargolab)).

**Puntaje:** C1 3 · C2 3 · C3 5 · C4 4 · C5 4 · C6 5 = **24/30**.

**Riesgos (opinión)**

- Está a una letra de CargoLab, que también es software y también trata de "carga", aunque de camiones.
- En inglés se lee como *cargo* y pierde el sentido estructural.
- "Lab" es genérico.
- Lo bueno: tiene los tres dominios libres y es claro en español.

### 4.6 Struta

**Hechos verificados**

- **Dominios:** .com T, .dev L, .io L. struta.com está registrado desde 2015 y usa los servidores de nombres de Afternic, un mercado de dominios. Eso suele indicar que está a la venta ([RDAP](https://rdap.verisign.com/com/v1/domain/struta.com)).
- **GitHub, npm y PyPI:** no hay usuario en GitHub (404), ni paquete en npm o PyPI (404). Hay 18 repos, casi todos de modelos de "strut-and-tie", que coinciden por subcadena.
- **Web:** no hay producto llamado Struta. Hay nombres cercanos como Structura, Structo y Strukt (app de productividad).
- **Apache Struts:** el sitio oficial dice: "Apache Struts, Struts, Apache… are trademarks of The Apache Software Foundation" ([struts.apache.org](https://struts.apache.org/)).
- **Marca en EE. UU.:** 0 resultados para "struta" ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=struta)). Las marcas STRUTTURA y STRUCTURA están canceladas ([Justia](https://trademark.justia.com/778/12/struttura-77812543.html)).

**Puntaje:** C1 4 · C2 2 · C3 4 · C4 4 · C5 5 · C6 4 = **23/30**.

**Riesgos (opinión)**

- "Struta" y "Struts" se diferencian en una letra y ambos son software para desarrolladores. Es un riesgo real de confusión y de oposición de marca, en el mismo mercado que DF-1 quiere evitar.
- Lo bueno: es muy corto, evoca "estructura" en ambos idiomas y el .com parece comprable.

### 4.7 Spanlab

**Hechos verificados**

- **Dominios:** .com T, .dev L, .io L. spanlab.com (registrado en 2000) redirige con un 301 a quelprix.immo, una app francesa de precios inmobiliarios.
- **GitHub:** el usuario `spanlab` existe (creado en 2011, 9 repos de neuroimagen y fMRI). Es el SPANlab de Stanford, Symbiotic Project on Affective Neuroscience ([GitHub](https://github.com/spanlab), [Stanford](https://web.stanford.edu/group/spanlab/People/people.html)).
- **npm y PyPI:** libres (404).
- **Web:** no hay un producto de software llamado Spanlab.
- **Marca en EE. UU.:** 0 resultados ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=spanlab)).

**Puntaje:** C1 4 · C2 3 · C3 4 · C4 3 · C5 5 · C6 4 = **23/30**.

**Riesgos (opinión)**

- "Span" es vocabulario estándar de observabilidad (trazas) y "lab" es genérico. Juntos forman una marca descriptiva, difícil de registrar y de defender.
- El nombre de GitHub no está disponible.
- Lo bueno: el doble sentido (luz de un puente y *span* de trazas) es inmediato para un ingeniero de software.

### 4.8 Tramolab

**Hechos verificados**

- **Dominios:** .com T, .dev L, .io L. tramolab.com está registrado desde el 2025-12-23 con Cloudflare.
- **GitHub, npm y PyPI:** no hay usuario en GitHub (404), ni paquete en npm o PyPI (404). Hay 0 repos.
- **Web:** no apareció ningún uso.
- **Marca en EE. UU.:** 0 resultados ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=tramolab)).

**Puntaje:** C1 3 · C2 5 · C3 4 · C4 4 · C5 3 · C6 3 = **22/30**.

**Riesgos (opinión)**

- En inglés se lee *tram* (tranvía).
- "Tramo" es una conexión estructural débil.
- Alguien registró el .com hace menos de un año.

### 4.9 Cedenza

**Hechos verificados**

- **Dominios:** .com T, .dev L, .io L.
- **GitHub, npm y PyPI:** no hay usuario en GitHub (404), ni paquete en npm o PyPI (404).
- **Web:** no hay producto llamado Cedenza. Hay nombres cercanos de software: Credenza, software de cumplimiento normativo ([Capterra](https://www.capterra.ca/software/1097107/Credenza)), y Cadenza, una plataforma de IA para organizaciones sin ánimo de lucro ([Gust](https://gust.com/companies/getcadenza)).
- **Marca en EE. UU.:** 0 resultados ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=cedenza)).

**Puntaje:** C1 4 · C2 3 · C3 4 · C4 4 · C5 4 · C6 4 = **23/30**.

**Riesgos (opinión)**

- Se confunde de oído con Cadenza y Credenza.
- La referencia a la cedencia (punto de fluencia) solo la entiende quien estudió materiales.

### 4.10 Tensia

**Hechos verificados**

- **Dominios:** .com T, .dev L, .io T. tensia.com usa los servidores de nombres de Afternic, un mercado de dominios, y vence el 2026-12-15 ([RDAP](https://rdap.verisign.com/com/v1/domain/tensia.com)).
- **GitHub:** la organización `tensia` existe (creada en 2017, 1 repo).
- **npm y PyPI:** libres (404).
- **Web:** existen Tensio, un SaaS ([SaaSBrowser](https://saasbrowser.com/en/saas/1040172/tensio)), y TensaStudio, software de diseño de velarias tensadas ([Capterra](https://www.capterra.co.uk/software/1109727/TensaStudio)).
- **Marca en EE. UU.:** hay un registro TENSIA cancelado en 2018 (BioCC OÜ) y una solicitud TENSIA **pendiente**, presentada el 2026-03-11 por Nordwise BioTech OÜ en las clases 1 y 5 ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=tensia)).

**Puntaje:** C1 4 · C2 3 · C3 3 · C4 3 · C5 5 · C6 4 = **22/30**.

**Riesgos (opinión)**

- Hay un titular activo de la marca, aunque en otras clases.
- Tiene vecinos muy parecidos en software (Tensio, TensaStudio).
- Solo tiene .dev libre.

### 4.11 Descartados en la búsqueda de conflictos

| Nombre | Dominios libres | Motivo (hecho verificado) |
|---|---|---|
| trussly | .dev | TRUSTLY, de Trustly Holding AB, tiene registros vivos en EE. UU. en las clases 9 y 42 (software) ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=trustly)). Existe además Trussle, un bróker hipotecario del Reino Unido ([Product Hunt](https://www.producthunt.com/products/trussle/launches)). |
| quakelab | .dev, .io | QUAKE, de ZeniMax Media Inc., es marca viva para "computer software games" ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=quake)). El paquete `quakelab` ya existe en [PyPI](https://pypi.org/pypi/quakelab/json). |
| sismolab | .dev, .io | El nombre lo usan muchos laboratorios: el de la Universidad Mariano Gálvez ([UMG](https://www.umg.edu.gt/en/in3/sismolab)), el SismoLab-3D del INGV ([INGV](https://www.sismolab3d.ingv.it)) y el paquete `seismolab` en [PyPI](https://pypi.org/project/seismolab/1.0.4/). Hay 19 repos en GitHub. |
| fisura | .dev, .io | FISURA. tiene un registro vivo en EE. UU. (serie 79430020, clase 35). fisura.com es una tienda de regalos y decoración ("Fisura: Productos Originales de Regalo y Decoración"). Domina la asociación médica. |
| resista | .dev, .io | Hay varias marcas RESISTA vivas en EE. UU. (CCA Global, HOPPE, Eisele) en otras clases ([Justia](https://trademarks.justia.com/774/98/resista-77498323.html)). La organización `Resista` existe en GitHub. |
| strukto | .dev | Es casi idéntico a Strukt, justo el choque que motiva DF-1. Existen además Strukta, un CRM ([Capterra](https://www.capterra.com/p/10048825/Strukta/)), y Strukt, una app de productividad ([mwm.ai](https://mwm.ai/apps/strukt-productivity-dashboard/6751095052)). |
| statika | .dev | El paquete `statika` ya existe en npm y en PyPI ([PyPI](https://pypi.org/project/statika/)), y la organización también en GitHub. |
| failmap | .dev, .io | La organización `failmap` de GitHub es Faalkaart, un proyecto neerlandés de seguridad web con 7 repos ([GitHub](https://github.com/failmap)). |
| pondra | .dev, .io | Pondra es una "streamhouse" con paquetes publicados en npm y PyPI ([npm](https://www.npmjs.com/package/pondra)). |

### 4.12 Tabla resumen de puntajes

| Nombre | C1 Bilingüe | C2 Sin choque | C3 Dominios | C4 Marca (EE. UU.) | C5 Corto | C6 Estructura | Total |
|---|---|---|---|---|---|---|---|
| Riostra | 3 | 5 | 4 | 4 | 4 | 5 | **25** |
| Stresia | 3 | 5 | 4 | 4 | 5 | 4 | **25** |
| Tensegra | 4 | 4 | 3 | 4 | 4 | 5 | **24** |
| Fisurio | 2 | 5 | 5 | 4 | 4 | 4 | **24** |
| Cargalab | 3 | 3 | 5 | 4 | 4 | 5 | **24** |
| Struta | 4 | 2 | 4 | 4 | 5 | 4 | **23** |
| Spanlab | 4 | 3 | 4 | 3 | 5 | 4 | **23** |
| Cedenza | 4 | 3 | 4 | 4 | 4 | 4 | **23** |
| Tramolab | 3 | 5 | 4 | 4 | 3 | 3 | **22** |
| Tensia | 4 | 3 | 3 | 3 | 5 | 4 | **22** |

---

## 5. Recomendación

Esta sección es opinión. Los puntajes están muy juntos: una diferencia de uno o dos puntos está dentro del margen de juicio. El orden pesa más C1, C2 y C6, que son los que no se pueden arreglar comprando un dominio.

1. **Riostra.** Es el nombre más limpio que encontré. No apareció ningún conflicto en web, GitHub, npm, PyPI ni en el índice de marcas de EE. UU., y tiene .dev y .io libres. El significado es exacto: la riostra es la pieza que impide que una estructura colapse cuando la empujan de lado, que es lo que mide una prueba de fuego. Además da al producto una identidad hispana, que es parte del diferencial (bilingüe desde el día 1, R-13), sin volverlo impronunciable en inglés. Su debilidad es que es un término técnico poco conocido y que no tiene .com.
2. **Tensegra.** Tiene la mejor metáfora para lo que hace el producto: en la tensegridad, cada pieza sostiene a las demás y la falla de una redistribuye la carga. Suena técnico y serio, lo que encaja con la capa de credibilidad. Queda segundo a pesar de tener un punto menos que Stresia porque su debilidad es de dominio (solo .dev), que se puede mejorar si el .com sale al mercado, mientras que las de Stresia son de significado.
3. **Stresia.** Es el más corto y fácil de recordar de los tres, y nombra directamente la prueba de estrés. Tiene .dev y .io libres y ningún conflicto encontrado. Los riesgos son de connotación: suena a enfermedad y "estrés" es negativo fuera de la ingeniería. Conviene probarlo con usuarios antes de elegirlo.

**Alternativas:**

- Si el .com es imprescindible, Fisurio y Cargalab tienen los tres dominios libres, con los riesgos ya descritos (connotación médica y la cercanía con CargoLab).
- No recomiendo Struta, a pesar de su sonido, por la cercanía con Apache Struts.

### Próximos pasos

1. **Prueba rápida de pronunciación y recuerdo.** Mostrar los tres nombres a 10 o 20 ingenieros, mitad en inglés y mitad en español. Medir si lo pronuncian bien, si lo recuerdan al día siguiente y qué les evoca. Puede ir dentro de la encuesta de E-8.
2. **Búsqueda formal de marca**, idealmente con un abogado de propiedad industrial, en las clases 9, 41 y 42:
   - **Colombia (SIC):** antecedentes marcarios en [SIPI](https://sipi.sic.gov.co/).
   - **EE. UU. (USPTO):** [Trademark Search](https://tmsearch.uspto.gov/) y estado de cada registro en TSDR. Esta sesión solo usó índices de terceros.
   - **UE (EUIPO):** [eSearch plus](https://euipo.europa.eu/eSearch/) y [TMview](https://www.tmdn.org/tmview/), que también cubre oficinas nacionales.
   - **Internacional:** [WIPO Global Brand Database](https://branddb.wipo.int/), sobre todo para ver si FISURA. u otros registros de Madrid tienen extensión a Colombia o a la UE.
   - Revisar también marcas parecidas por sonido, no solo idénticas. En particular: STRUTS frente a Struta, TRUSTLY frente a Trussly y CARGOLAB frente a Cargalab.
3. **Comprar dominios, una vez elegido el nombre** (no se hizo nada en esta sesión):
   - Volver a consultar RDAP el mismo día de la compra.
   - Comprar .dev y .io si están libres.
   - Evaluar comprar el .com al titular actual: riostra.com (IONOS, desde 2013), tensegra.com (registrado en 2025, parece vencido o estacionado) o stresia.com.
   - Considerar el .co para Colombia, que no se revisó.
4. **Revisar perfiles en redes:** X, LinkedIn, Bluesky, YouTube, Instagram, la organización de GitHub (`riostra`, `tensegra` y `stresia` dieron 404 como usuario), el scope de npm y las tiendas de apps.
5. **Registrar la decisión** como cierre de DF-1 en el documento de decisiones. Eso desbloquea la landing y la lista de espera (E-2 y E-8).

---

## 6. Fuentes

Todas consultadas el **2026-12-01**.

**Registros de dominios (RDAP)**

- Verisign (.com): `https://rdap.verisign.com/com/v1/domain/NOMBRE.com`. Por ejemplo, [riostra.com](https://rdap.verisign.com/com/v1/domain/riostra.com), [tensegra.com](https://rdap.verisign.com/com/v1/domain/tensegra.com), [struta.com](https://rdap.verisign.com/com/v1/domain/struta.com), [tensia.com](https://rdap.verisign.com/com/v1/domain/tensia.com) y [fisurio.com](https://rdap.verisign.com/com/v1/domain/fisurio.com).
- Google Registry (.dev): `https://pubapi.registry.google/rdap/domain/NOMBRE.dev`. Por ejemplo, [riostra.dev](https://pubapi.registry.google/rdap/domain/riostra.dev).
- Identity Digital (.io): `https://rdap.identitydigital.services/rdap/domain/NOMBRE.io`. Por ejemplo, [riostra.io](https://rdap.identitydigital.services/rdap/domain/riostra.io).

**Paquetes y código**

- API de GitHub, usuarios y organizaciones: `https://api.github.com/users/NOMBRE`. Búsqueda de repos: `https://api.github.com/search/repositories?q=NOMBRE+in:name`.
- npm: `https://registry.npmjs.org/NOMBRE`. PyPI: `https://pypi.org/pypi/NOMBRE/json`.
- https://github.com/spanlab
- https://github.com/failmap
- https://github.com/nicholasdotto2-cyber/tensegra
- https://github.com/JacobFV/tensegra
- https://www.npmjs.com/package/pondra
- https://pypi.org/project/statika/
- https://pypi.org/pypi/quakelab/json
- https://pypi.org/project/seismolab/1.0.4/

**Marcas (índices públicos de la USPTO replicados por terceros)**

- https://www.trademarkia.com/search/trademarks?query=riostra
- https://www.trademarkia.com/search/trademarks?query=tensegra
- https://www.trademarkia.com/search/trademarks?query=stresia
- https://www.trademarkia.com/search/trademarks?query=fisurio
- https://www.trademarkia.com/search/trademarks?query=fisura
- https://www.trademarkia.com/search/trademarks?query=cargalab
- https://www.trademarkia.com/search/trademarks?query=cargolab
- https://www.trademarkia.com/search/trademarks?query=struta
- https://www.trademarkia.com/search/trademarks?query=spanlab
- https://www.trademarkia.com/search/trademarks?query=tramolab
- https://www.trademarkia.com/search/trademarks?query=cedenza
- https://www.trademarkia.com/search/trademarks?query=tensia
- https://www.trademarkia.com/search/trademarks?query=trussly
- https://www.trademarkia.com/search/trademarks?query=trustly
- https://www.trademarkia.com/search/trademarks?query=quake
- https://www.trademarkia.com/search/trademarks?query=quakelab
- https://www.trademarkia.com/search/trademarks?query=sismolab
- https://trademarks.justia.com/774/98/resista-77498323.html
- https://markinton.com/trademark/resista-78190812
- https://trademark.justia.com/778/12/struttura-77812543.html

**Productos y organizaciones citados**

- https://struts.apache.org/
- https://www.producthunt.com/products/cargolab
- https://www.cbinsights.com/company/cargolabs
- https://www.producthunt.com/products/trussle/launches
- https://saasbrowser.com/en/saas/1040172/tensio
- https://www.capterra.co.uk/software/1109727/TensaStudio
- https://www.capterra.ca/software/1097107/Credenza
- https://gust.com/companies/getcadenza
- https://www.capterra.com/p/10048825/Strukta/
- https://mwm.ai/apps/strukt-productivity-dashboard/6751095052
- https://web.stanford.edu/group/spanlab/People/people.html
- https://software.nasa.gov/software/ARC-17093-1
- https://www.umg.edu.gt/en/in3/sismolab
- https://www.sismolab3d.ingv.it
- https://www.lecturio.com/es/concepts/fisura-anal
- https://quelprix.immo/ (destino de la redirección de spanlab.com)
- https://fisura.com (título de la página consultado)

**Bases de marcas para la búsqueda formal (no consultadas en esta sesión)**

- https://sipi.sic.gov.co/
- https://tmsearch.uspto.gov/
- https://euipo.europa.eu/eSearch/
- https://www.tmdn.org/tmview/
- https://branddb.wipo.int/
