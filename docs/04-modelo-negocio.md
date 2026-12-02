# Fase D — Modelo de negocio del producto completo

> Estado: **aprobado** el 2026-12-02, incluidos el orden de desbloqueo, Academy como primer comprador sujeto a las reglas RD-1 a RD-6, los precios propuestos como punto de partida y el experimento E-12.
> Base: la tesis y las soluciones aprobadas en la Fase C ([03-soluciones.md](03-soluciones.md)), los datos de mercado y precios de [research/B-mercado-negocio.md](research/B-mercado-negocio.md) y [research/B-competencia.md](research/B-competencia.md), y el contexto del fundador ([00-contexto-fundador.md](00-contexto-fundador.md)).
> Supuesto de trabajo: el producto completo ya existe. Aquí se define cómo gana dinero ese producto, en qué orden se desbloquean sus líneas y qué supuestos hay que validar. El MVP se define en la Fase E.

---

## 1. Resumen

- **Strukt completo es un portafolio de seis líneas de ingreso sobre un solo motor y una sola biblioteca de escenarios.**
- **Hay dos motores de negocio.** Uno de adopción: Sandbox y Academy, gratis o de bajo precio, bilingües y compartibles. Otro de ingresos: licencias del motor, verificación por API, equipos e instituciones, todos B2B y recurrentes.
- **Hipótesis de primer comprador:** el ingeniero de nivel medio o senior que aprende y practica (Academy). Es la forma más barata de construir los activos que todas las demás líneas necesitan: motor, biblioteca de escenarios, reproductor embebible y metáfora. Además ataca la debilidad de distribución. El ingreso temprano B2B llega con **pilotos de licencia** que usan esos mismos activos, sin construir producto adicional.
- **La hipótesis puede cambiar con los experimentos.** Hay reglas explícitas (sección 6): por ejemplo, si las entrevistas B2B muestran dolor fuerte, Teams pasa a ser el primer comprador.
- **En un escenario ilustrativo de régimen estable, alrededor de dos tercios del ingreso vienen de líneas B2B recurrentes.** Es lo contrario de un negocio de preparación de entrevistas, y coincide con lo que hacen los fundadores solos de mejor desempeño.

---

## 2. Principios heredados de la Fase C

1. El valor está encima del motor: credibilidad, estándar, experiencia y flujo de trabajo.
2. La promesa es entender y comparar alternativas bajo supuestos explícitos. Nunca predecir.
3. Un comprador a la vez (R-07). El primero se elige con cinco criterios.
4. El ingreso principal no sale del B2C de bajo precio.
5. Bilingüe desde el día 1, con precios por paridad de poder adquisitivo.
6. Competidores que pueden ser clientes: el motor y los escenarios se licencian (R-09).
7. Assess no es una línea propia; si vuelve, va por licencia o como módulo de entrevista en vivo.

---

## 3. Líneas de ingreso

| Línea | Productos (Fase A) | Comprador | Qué compra | Modelo |
|---|---|---|---|---|
| L1 Sandbox | P1 | Cualquier ingeniero | Nada: es gratis | Adquisición |
| L2 Academy | P2, P8 | Ingeniero de nivel medio o senior | Aprender y practicar con escenarios, incidentes reales y preparación de entrevistas | Pase por temporada o plan anual |
| L3 Teams | P4, P7, M10 | Líder técnico de un equipo | Revisión de diseño con simulación adjunta, comparar alternativas, Strukt as code, verificación en CI | Por editor al mes; lectores gratis |
| L4 Edu | P5 | Universidad o bootcamp | Escenarios asignables, panel docente, calificación por el motor | Por estudiante al año o por curso |
| L5 Licencias | P9 | Plataforma de preparación, evaluación o educación; creador de contenido | Reproductor embebible, motor y biblioteca de escenarios calibrados | Licencia anual por niveles; reparto de ingresos con creadores |
| L6 API de verificación | P9, M10 | Equipos y desarrolladores que diseñan con agentes de IA | Someter un diseño a escenarios desde código, CI o un agente (servidor MCP) | Cuota gratuita y luego por uso |
| L7 Enterprise / Live | P6, P7 | Organización grande | Gemelo digital calibrado con su observabilidad, SSO, auditoría, cumplimiento | Contrato anual |

**Lo que no es una línea propia:**

- **FinOps (P7):** es una función de Teams y Enterprise (costo por escenario, costo frente a resiliencia). Responde la pregunta abierta de la Fase A.
- **Assess (P3):** se ofrece por licencia (L5) a plataformas de evaluación que cargan con el canal y el cumplimiento, o como módulo de entrevista en vivo dentro de Teams o Enterprise.
- **Comunidad (P8):** es motor de contenido y distribución. Su posible marketplace de escenarios queda como ingreso menor y tardío.

---

## 4. Precios propuestos

Son hipótesis para validar con E-2, E-6 y E-8. Las referencias vienen de la investigación de la Fase B.

| Línea | Precio global propuesto | Latinoamérica (paridad) | Referencias del mercado |
|---|---|---|---|
| L1 Sandbox | Gratis | Gratis | Casi todos los simuladores son gratis. |
| L2 Academy | Pase de preparación: USD 49 por 3 meses (pago único). Plan anual: USD 99. | ~50 %: USD 25 y USD 49, cobrados en COP, MXN o BRL | PRISM USD 13,19 al mes; Hello Interview USD 89 al año; DesignGurus USD 430 al año; Platzi ~USD 400 al año por catálogo completo. |
| L3 Teams | USD 29 por editor al mes (anual) o USD 35 (mensual). Lectores gratis. | Mismo precio en USD; descuento regional por solicitud | IcePanel USD 40-80 por editor; Eraser USD 45 por miembro; Ilograph USD 25-30. |
| L4 Edu | USD 40-60 por estudiante al año en EE. UU. y Europa. Docentes gratis. Primer semestre de piloto gratis. | USD 15-30 por estudiante al año | Licencias universitarias de USD 50-90 por estudiante. |
| L5 Licencias | Nivel creador: reparto de ingresos (20-30 % de lo atribuido). Nivel startup: USD 6.000-12.000 al año. Nivel plataforma: USD 25.000-60.000 al año (marca blanca, biblioteca completa, escenarios a medida, SLA). | Igual | tldraw: SDK de ~USD 6.000 al año y ~USD 1 M en su primer año de licencias; contratos de USD 50.000-100.000. |
| L6 API | Cuota gratuita (por ejemplo, 100 simulaciones al mes) y luego por uso; incluida en Teams hasta un límite. | Igual | Sin referencia directa. El precio se fija en la Fase E. |
| L7 Enterprise | Desde USD 25.000-50.000 al año | Igual | Contratos de arquitectura empresarial y evaluación técnica (CodeSignal promedia ~USD 24.000 al año). |

**Por qué un pase y no una suscripción en Academy:** la preparación de entrevistas es episódica (D-25). Un pago único por temporada cobra lo que el usuario necesita sin pelear contra el abandono. El plan anual queda para quien usa Strukt para aprender de forma continua.

---

## 5. Evaluación con los criterios de R-07

Criterios: **C1** paga de forma recurrente · **C2** acepta un producto hecho por una persona · **C3** se alcanza sin equipo de ventas · **C4** su uso alimenta al siguiente comprador · **C5** aprovecha un hueco sin dueño.

| Línea | C1 | C2 | C3 | C4 | C5 | Lectura |
|---|---|---|---|---|---|---|
| L2 Academy | Parcial | Sí | Sí | Sí | Sí | Construye los activos compartidos y la distribución. Ingreso modesto. |
| L3 Teams | Sí | Parcial | Sí | Sí | Sí | El mejor perfil de ingreso, pero su demanda no está probada (E-5) y exige credibilidad previa (Strukt Lab). |
| L4 Edu | Sí | Parcial | Parcial | Sí | Sí | Estable y con ventaja local en Colombia; ciclo de compra lento. |
| L5 Licencias | Sí | Sí | Parcial | Sí | Sí | Pocos acuerdos grandes, vendidos por el fundador. Exige motor y biblioteca creíbles. |
| L6 API | Sí | Sí | Sí | Parcial | Parcial | Barata de construir sobre el motor sin interfaz. Compite con simuladores gratuitos que ya tienen MCP. |
| L7 Enterprise | Sí | No | No | Parcial | Sí | No apta para una persona. Queda para el final. |

---

## 6. Orden de desbloqueo

| Etapa | Líneas | Objetivo | Por qué en este orden |
|---|---|---|---|
| **1 · Adopción y credibilidad** | L1 + L2 como producto. Pilotos de L5 y de L4 como desarrollo de negocio, usando los mismos escenarios y el mismo reproductor embebible. | Motor, biblioteca de escenarios, reproductor embebible, Strukt Lab publicado, comunidad bilingüe, primeros ingresos. | Son los activos que todas las líneas necesitan, y atacan la distribución, que es la debilidad más grave del negocio. |
| **2 · Ingreso B2B recurrente** | L5 formal, L6 y L4 formal | Licencias anuales, verificación por API, licencias institucionales. | Reutilizan el motor sin interfaz y la biblioteca. Pocos clientes, alto valor. |
| **3 · Equipos** | L3 | Revisión de diseño con simulación, Strukt as code, CI. | Necesita credibilidad acumulada, Strukt as code y espacios de trabajo. |
| **4 · Empresa** | L7 | Gemelo digital calibrado, SSO, cumplimiento. | Exige SOC 2, ventas largas y probablemente equipo. |

**El MVP sirve a un solo comprador:** en la Etapa 1, el ingeniero que aprende. Los pilotos de licencia e institucionales no agregan superficie de producto: usan el reproductor embebible que Academy ya necesita para compartir replays.

### Reglas de decisión

Los experimentos pueden cambiar este orden. Las reglas quedan escritas desde ahora:

| Regla | Si pasa esto… | …entonces |
|---|---|---|
| RD-1 | E-5 encuentra al menos 3 equipos con dolor activo y disposición a pagar, y E-1 indica que los simuladores fallaron por no integrarse al trabajo diario. | Teams pasa a la Etapa 1 como primer comprador. Academy queda como capa gratuita de adopción. |
| RD-2 | E-6 consigue un piloto pagado o una carta de intención. | L5 se adelanta y es la fuente principal de ingreso de la Etapa 1. |
| RD-3 | E-2 y E-8 muestran baja intención de pago en Academy. | Academy queda gratis, solo para adopción. El ingreso se busca en L5 y L4. |
| RD-4 | E-3 no muestra ventaja de la vista isométrica sobre el 2D animado. | El 3D se mantiene como identidad visual, pero baja su prioridad de inversión; el 2D animado pasa a ser la vista principal. |
| RD-5 | E-9 muestra que el motor no acierta el orden de las alternativas en algún experimento canónico. | Se corrige el modelo antes de vender licencias. La credibilidad es el producto. |
| RD-6 | E-12 (universidades) consigue al menos un piloto. | L4 avanza a formal en la Etapa 2 con ese caso como referencia. |

---

## 7. El volante

1. **Sandbox y Academy** atraen ingenieros: gratis o de bajo precio, en inglés y español, con replays que se comparten solos.
2. **Los replays y los incidentes reconstruidos circulan.** Los creadores embeben escenarios en su contenido con reparto de ingresos (L5, nivel creador).
3. **La comunidad y los socios agrandan la biblioteca de escenarios** (P8).
4. **Strukt Lab calibra el motor.** La credibilidad sube y hace vendibles las licencias (L5) y la API (L6).
5. **Los ingenieros llevan Strukt** a sus equipos (L3) y a sus universidades (L4).
6. **Los equipos generan demanda empresarial** (L7) y datos de calibración con observabilidad real.
7. **Todo vuelve a la biblioteca y al motor,** que mejoran para todas las líneas.

```mermaid
flowchart LR
  A["Sandbox y Academy<br/>(adopción bilingüe)"] --> B["Replays e incidentes<br/>compartidos"]
  B --> C["Creadores y socios<br/>embeben escenarios"]
  C --> D["Biblioteca de<br/>escenarios crece"]
  D --> E["Strukt Lab<br/>calibra"]
  E --> F["Licencias y API<br/>(L5, L6)"]
  A --> G["Equipos y universidades<br/>(L3, L4)"]
  G --> H["Enterprise (L7)<br/>+ datos reales"]
  H --> E
  F --> D
```

---

## 8. Economía del negocio

### Costos

- **Variables por usuario: casi nulos.** El motor corre en el navegador del usuario. El servidor solo simula para puntuaciones oficiales, la API y los escenarios grandes.
- **IA:** USD 0,08-1,56 por usuario activo al mes, controlable con límites, modelos pequeños y caché.
- **Cobro:** el merchant of record se queda con alrededor de 5 % más un cargo fijo; en tickets de USD 15 las comisiones pesan entre 5,6 % y 11 %.
- **Infraestructura:** hosting estático, un backend pequeño y almacenamiento de replays; Strukt Lab cuesta horas de nube por experimento.
- **Costo principal: el tiempo del fundador.** Después vienen el soporte y la venta de licencias.
- **Margen bruto esperado:** alto, probablemente superior al 80 % (inferencia).

### Adquisición por línea

| Línea | Canal principal | Costo de adquisición (cualitativo) |
|---|---|---|
| L2 Academy | Contenido, replays compartibles, comunidad en español, SEO, creadores | Bajo pero continuo, porque la base se renueva |
| L3 Teams | Ingenieros que vienen de Academy, Strukt as code en repositorios públicos | Bajo si el volante funciona |
| L4 Edu | Pilotos con universidades de Medellín y Colombia, docentes que usan Academy | Medio: venta institucional lenta |
| L5 Licencias | Venta directa del fundador a 10-20 plataformas | Alto por acuerdo, pocos acuerdos |
| L6 API | Documentación, servidor MCP, comunidad de desarrolladores que usan agentes | Bajo |
| L7 Enterprise | Equipos que ya usan Teams | Alto; queda para el final |

### Escenario ilustrativo de régimen estable

**No es una proyección.** Sirve para ver cuánto pesa cada línea en un negocio de alrededor de USD 1 millón de ingreso anual. Cada cifra es un supuesto.

| Línea | Supuesto | Ingreso anual |
|---|---|---|
| L5 Licencias | 8 clientes × USD 35.000 | USD 280.000 |
| L3 Teams | 120 equipos × 5 editores × USD 29 × 12 | USD 209.000 |
| L2 Academy | 4.000 pases al año × USD 45 de promedio (mezcla global y LatAm) | USD 180.000 |
| L4 Edu | 20 instituciones × 250 estudiantes × USD 25 | USD 125.000 |
| L7 Enterprise | 3 contratos × USD 40.000 | USD 120.000 |
| L6 API | Uso agregado | USD 50.000 |
| **Total** | | **≈ USD 964.000** |

Las líneas B2B recurrentes (L3, L5, L6 y L7) suman unos USD 659.000, alrededor del 68 %. Para comparar: llegar a USD 1 millón solo con B2C exigiría unos 10.400 pagos activos y entre 210.000 y 350.000 usuarios gratuitos activos, renovados varias veces al año (Fase B, D-26).

---

## 9. Métricas

**Métrica norte: comparaciones ejecutadas por semana.** Una comparación es correr dos o más alternativas con la misma semilla y ver el resultado. Mide exactamente la promesa del producto.

| Etapa | Métricas |
|---|---|
| 1 | Escenarios completados, replays compartidos, lista de espera por idioma, conversión a pase o plan anual, pilotos de licencia e institucionales en curso. |
| 2 | Ingreso anual por licencias, retención institucional, simulaciones por API. |
| 3 | Equipos activos por semana, editores pagos, retención neta de ingresos. |
| 4 | Contratos empresariales, tiempo de venta, uso de la calibración con datos reales. |

---

## 10. Supuestos y cómo se validan

| Código | Supuesto | Valida | Si falla |
|---|---|---|---|
| S-01 | Los ingenieros pagan por comparar alternativas simuladas. | E-2 | RD-3 |
| S-02 | Hay plataformas dispuestas a licenciar un motor calibrado en lugar de usar uno MIT. | E-6 | L5 se aplaza; el ingreso B2B temprano depende de L4. |
| S-03 | Hay equipos con dolor activo de "simular antes de construir". | E-5 | L3 se aplaza o se replantea. |
| S-04 | Los simuladores no despegaron por distribución y contenido, no por falta de demanda. | E-1 | Hay que revisar la tesis completa antes de la Fase E. |
| S-05 | Hay demanda en español que paga a precios por paridad. | E-8 | El español queda como diferencial de adopción, no de ingreso. |
| S-06 | El motor ordena las alternativas como la realidad. | E-9 | RD-5 |
| S-07 | La vista isométrica aporta comprensión. | E-3 | RD-4. Afecta la experiencia, no los ingresos. |
| S-08 | Los modelos de IA fallan lo suficiente como para que verificar tenga valor. | E-7 | L6 pierde prioridad. |
| S-09 | Las universidades de Medellín y de Colombia aceptan pilotos. | **E-12 (nuevo):** conversaciones con 3 universidades. | L4 se aplaza. |
| S-10 | Modelar toma minutos. | E-10 | Más inversión en importación y texto a modelo antes de lanzar Teams. |

**Nuevo experimento E-12:** conversaciones con tres universidades de Medellín o de Colombia (programas de ingeniería de sistemas) para medir interés en un piloto gratuito de un semestre. Responsable: el fundador. Va en la Ola 1.

---

## 11. Financiación

- **Etapa 1 con recursos propios.** El costo variable es casi nulo; el costo real es el tiempo del fundador.
- **Aceleradoras en 2027:** YC, Platanus, Start-Up Chile, 500 Global, Ruta N e iNNpulsa. Tiene sentido postular cuando haya una señal concreta: un piloto de licencia, uso sostenido de Academy o un piloto universitario.
- **Apoyos sin equity:** Start-Up Chile, subsidios regionales y programas de Medellín. Son la primera opción, porque no comprometen el modelo.
- **Capital de riesgo solo si acelera las líneas B2B** (L5, L3). Debe evitarse capital que empuje a escalar el B2C de bajo precio, que es la línea con peor economía.

---

## 12. Lo que esto le exige a la Fase E

El MVP sirve al ingeniero que aprende, pero debe dejar bien hechas desde el inicio las decisiones que las otras líneas necesitan:

| Decisión fundacional | Línea que la necesita después |
|---|---|
| Motor sin interfaz, determinista y embebible en cualquier sitio | L5, L6 |
| Formato de escenarios abierto y versionado | L4, L5, P8 |
| Identidad con organizaciones desde el inicio (multi-tenant) | L3, L4, L7 |
| Internacionalización de interfaz, contenido y escenarios | Todas |
| Licenciamiento técnico del reproductor embebible (dominios permitidos, claves) | L5 |
| Cobro con merchant of record, con planes por asiento e institucionales posibles | L3, L4 |
| Telemetría de comparaciones ejecutadas (métrica norte) | Todas |

---

## 13. Para revisar

1. ¿Te convence el portafolio de seis líneas y el orden de desbloqueo?
2. ¿Aceptas a Academy como primer comprador, sujeto a las reglas RD-1 a RD-6?
3. ¿Los precios propuestos te parecen razonables como punto de partida?
4. ¿Agregamos E-12 (universidades) a la Ola 1?
