# Guiones de entrevistas y encuesta (Ola 1)

> Fecha: 2026-12-01. Decisión DF-7: el fundador hace las conversaciones; Claude prepara los guiones.
> Cubre E-1, E-5, E-6, E-8 (encuesta) y E-12. Cada guion trae a quién buscar, mensaje de contacto, preguntas, señales que escuchar y criterio de éxito.

---

## Reglas para todas las conversaciones

1. **Hablar de su vida, no de tu idea.** El objetivo es aprender qué hacen hoy, no convencer a nadie.
2. **Preguntar por hechos pasados y concretos**, no por hipótesis futuras. "¿Cuándo fue la última vez que…?" sirve. "¿Usarías algo que…?" no sirve: todos dicen que sí.
3. **Escuchar el 80 % del tiempo.** Si la persona habla de algo que duele, profundizar con "¿qué pasó después?" y "¿cuánto les costó?".
4. **No mostrar el producto hasta el final**, y solo si queda tiempo. Al final se puede describir la idea en dos frases para ver la reacción.
5. **Pedir un compromiso al cierre:** presentar a otra persona, probar un piloto, firmar una carta de intención o unirse a una lista. Un compromiso vale más que un elogio.
6. **No usar el nombre "Strukt" en público** (DF-1). Decir "un proyecto de simulación de arquitecturas que estoy construyendo".
7. **Pedir permiso para tomar notas o grabar.** No se necesita acuerdo de confidencialidad.
8. **Escribir las notas en las 24 horas siguientes** con la plantilla del final.

---

## E-1 · Autores de simuladores y sus usuarios

**Pregunta que responde:** ¿por qué ninguno de los ~15 simuladores despegó: falta de demanda, de distribución o de fidelidad?
**Meta:** 4 autores y 5 usuarios.
**Criterio de éxito:** una causa principal señalada por al menos 3 fuentes.

### A quién buscar

| Simulador | Dónde contactar |
|---|---|
| Breakscale | Organización `workersio` en GitHub (discussions o issues), o el correo que aparezca en los commits o en el sitio breakscale.tech |
| StackMonkey | Formulario o correo en stackmonkey.dev |
| PRISM | Contacto en prismhld.com |
| SysSimulator | Su post en Hacker News o el sitio syssimulator.com |

**Usuarios:** personas que abrieron issues en esos repositorios, que comentaron en sus lanzamientos de Hacker News o Product Hunt, o que los mencionaron en Reddit (r/systemdesign, r/ExperiencedDevs).

### Mensaje de contacto (inglés)

> Hi [name], I'm a software engineer building in the architecture-simulation space, and I found [product]. I really liked [one concrete thing]. I'm trying to understand what people actually need from tools like this, and you know more than almost anyone. Would you be open to a 20-minute call? I'm happy to share everything I learn from other builders and users.

### Preguntas para autores

1. ¿Qué te llevó a construirlo? ¿Para quién lo pensaste?
2. ¿Cuánta gente lo usó? ¿Cuántos volvieron después de la primera vez?
3. ¿Qué canales te trajeron usuarios? ¿Cuál te sorprendió, para bien o para mal?
4. ¿Qué te pidieron los usuarios con más frecuencia?
5. ¿Alguien se ofreció a pagar o preguntó por un plan pago? ¿Quién era y para qué lo quería?
6. ¿Qué fue lo más difícil de modelar? ¿Dónde sentiste que el modelo dejaba de ser creíble?
7. ¿Qué harías distinto si empezaras hoy?
8. ¿Sigues trabajando en él? ¿Por qué sí o por qué no?
9. (Cierre) ¿Te interesaría colaborar o compartir aprendizajes más adelante?

### Preguntas para usuarios

1. ¿Cuándo fue la última vez que usaste [producto]? ¿Para qué?
2. ¿Qué estabas tratando de resolver ese día?
3. ¿Qué pasó después? ¿Volviste a usarlo?
4. ¿Qué usas ahora para eso?
5. ¿Qué te hizo dejarlo, si lo dejaste?
6. ¿Pagaste alguna vez por algo para preparar o practicar diseño de sistemas? ¿Por qué eso sí?

### Señales que escuchar

- "Lo usé una vez, fue divertido, y no volví": falta de razón para volver, no de demanda.
- "Nadie se enteró": problema de distribución.
- "Los números no me cuadraban": problema de credibilidad.
- "Me habría servido en el trabajo si…": pista de flujo de trabajo (Teams).

---

## E-5 · Líderes técnicos y arquitectos

**Pregunta que responde:** ¿hay equipos con dolor activo de "simular antes de construir", y pagarían?
**Meta:** 10 entrevistas.
**Criterio de éxito:** al menos 3 con dolor activo (un incidente reciente, una solución casera, presupuesto gastado) y disposición a pagar.

### A quién buscar

Líderes técnicos, arquitectos, staff engineers o CTOs de startups y scale-ups de 10 a 200 ingenieros. Fuentes: tu red, empresas de tecnología de Medellín y Colombia, comunidades locales, LinkedIn y ex compañeros. Mezclar empresas de Latinoamérica y de afuera.

### Mensaje de contacto (español)

> Hola [nombre], soy desarrollador full-stack y estoy investigando cómo los equipos de ingeniería toman y revisan decisiones de arquitectura. No te voy a vender nada: quiero aprender de tu experiencia. ¿Tendrías 20 minutos esta semana o la próxima para una llamada?

### Mensaje de contacto (inglés)

> Hi [name], I'm a full-stack engineer researching how engineering teams make and review architecture decisions. I'm not selling anything; I'd like to learn from your experience. Would you have 20 minutes for a call this week or next?

### Preguntas

1. Cuéntame de la última decisión de arquitectura importante que tomó tu equipo. ¿Cómo fue el proceso?
2. ¿Cómo compararon las alternativas? ¿Qué herramientas o documentos usaron?
3. ¿Quién tuvo que entender la decisión, además de los ingenieros? ¿Cómo se la explicaron?
4. ¿Cuál fue el último incidente serio por capacidad, reintentos, una dependencia lenta o una falla en cascada? ¿Qué pasó y cuánto les costó?
5. ¿Alguien había anticipado ese riesgo? ¿Por qué no se vio antes?
6. ¿Hacen pruebas de carga o de caos antes de construir o de cambiar algo? ¿Con qué? ¿Quién las mantiene?
7. ¿Dónde documentan las decisiones (ADR, RFC, Confluence, Notion)? ¿Alguien las lee?
8. ¿Qué herramientas de arquitectura o diagramación pagan hoy? ¿Cuánto? ¿Quién aprobó la compra?
9. (Al final, describir la idea en dos frases) ¿Dónde encajaría algo así en tu proceso, si encaja? ¿Qué tendría que demostrar para que lo pruebes?
10. (Cierre) ¿Conoces a otra persona con la que debería hablar? ¿Te interesaría probar un piloto cuando exista?

### Señales que escuchar

- **Dolor activo:** un incidente reciente con costo concreto; hojas de cálculo o scripts caseros para estimar capacidad; tiempo perdido en revisiones de diseño.
- **Disposición a pagar:** ya pagan IcePanel, Eraser, Lucid u otra herramienta similar; tienen a alguien con presupuesto propio.
- **Señal débil:** "sería interesante", "suena genial" sin un ejemplo concreto.

---

## E-6 · Plataformas que podrían licenciar el motor

**Pregunta que responde:** ¿pagarían por un motor calibrado y una biblioteca de escenarios en lugar de construir o usar uno MIT?
**Meta:** 4 a 6 conversaciones.
**Criterio de éxito:** al menos un interés concreto: un piloto o una carta de intención.

### A quién buscar

| Tipo | Ejemplos |
|---|---|
| Preparación de entrevistas | Hello Interview, Codemia, DesignGurus, Educative, Aced (antes Exponent) |
| Evaluación técnica | HackerRank, CodeSignal, CoderPad |
| Educación en español | Platzi y otras plataformas de la región |
| Creadores de contenido | Creadores de system design en YouTube y newsletters, en inglés y en español |

Contactar a quien decide producto o alianzas: fundadores, responsables de producto o de contenido. LinkedIn y correo directo funcionan mejor que los formularios.

### Mensaje de contacto (inglés)

> Hi [name], I'm building a deterministic simulator for software architectures: you design a system, inject traffic spikes and failures, and compare alternatives under explicit assumptions, with published calibration against real load tests. I think it could make [platform]'s system design content interactive without you building an engine. Would you be open to a 25-minute call to see whether there's a fit? No pitch deck; I mostly want to understand how you think about this.

### Mensaje de contacto (español)

> Hola [nombre], estoy construyendo un simulador determinista de arquitecturas de software: diseñas un sistema, le inyectas picos de tráfico y fallas, y comparas alternativas bajo supuestos explícitos, con calibración publicada contra pruebas de carga reales. Creo que podría volver interactivo el contenido de diseño de sistemas de [plataforma] sin que tengan que construir un motor. ¿Tendrías 25 minutos para ver si encaja? Sin presentaciones largas: quiero entender cómo lo piensan ustedes.

### Preguntas

1. ¿Cómo enseñan o evalúan diseño de sistemas hoy? ¿Qué funciona y qué no?
2. ¿Qué piden sus usuarios que todavía no les dan?
3. ¿Han pensado en simulación interactiva? ¿Lo intentaron? ¿Qué pasó?
4. Si lo hicieran, ¿lo construirían o lo comprarían? ¿Por qué?
5. ¿Qué tendría que cumplir un componente externo para que lo integren (marca blanca, SSO, rendimiento, soporte, datos)?
6. ¿Cómo deciden una compra así? ¿Quién participa y cuánto tarda?
7. ¿En qué rango de precio piensan para algo así: licencia anual, por usuario o reparto de ingresos?
8. (Cierre) ¿Les interesaría un piloto con 3 a 5 escenarios en su contenido? ¿Qué necesitarían ver primero?

### Señales que escuchar

- **Fuerte:** "lo intentamos y era difícil", "nuestros usuarios lo piden", un nombre concreto de quien decidiría, aceptar un piloto.
- **Débil:** "mándame información", sin un siguiente paso con fecha.
- **Riesgo:** "lo construiríamos nosotros con un motor open source". Preguntar qué los haría cambiar de opinión.

---

## E-8 · Encuesta para la comunidad en español

**Pregunta que responde:** ¿cuánta demanda hay en español y a qué precio?
**Meta:** al menos 150 respuestas de Latinoamérica y España.
**Criterio de éxito:** datos suficientes para dimensionar de abajo hacia arriba y fijar precios por paridad.

La encuesta puede salir en la Ola 1 sin el nombre del producto, como "estudio sobre cómo aprenden diseño de sistemas los desarrolladores hispanohablantes". La lista de espera con nombre va en la Ola 2.

**Dónde publicarla:** comunidades de desarrollo en español en Discord y Telegram, r/programacion, LinkedIn, X, y comunidades de Medellín y Colombia. Se puede pedir a creadores en español que la compartan.

### Texto de introducción

> Estoy investigando cómo aprenden diseño de sistemas y arquitectura de software los desarrolladores hispanohablantes. Son 10 preguntas, unos 3 minutos. Los resultados agregados los publico para la comunidad.

### Preguntas

1. ¿Cuál es tu rol? (Backend, full-stack, frontend, DevOps/SRE, líder técnico o arquitecto, estudiante, otro)
2. ¿Cuántos años de experiencia tienes? (0-2, 3-5, 6-10, más de 10)
3. ¿En qué país vives?
4. En los últimos 2 años, ¿te preparaste para una entrevista de diseño de sistemas? (Sí / No)
5. ¿Qué recursos usaste para aprender diseño de sistemas? (Libros, YouTube, cursos pagos, plataformas de práctica, documentación, ninguno, otro)
6. ¿Pagaste por alguno? ¿Cuánto en total, aproximadamente, y en qué moneda?
7. ¿En qué idioma prefieres aprender temas técnicos? (Español, inglés, me da igual)
8. ¿Qué tan útil te parecería un simulador donde diseñas una arquitectura, le aplicas carga y fallas, y comparas alternativas? (1 a 5)
9. Precio en tu moneda local para un pase de 3 meses (cuatro preguntas cortas):
   - ¿A qué precio te parecería tan barato que dudarías de su calidad?
   - ¿A qué precio te parecería una buena compra?
   - ¿A qué precio te parecería caro, pero lo considerarías?
   - ¿A qué precio no lo comprarías?
10. (Opcional) Si quieres recibir los resultados o probarlo cuando exista, deja tu correo.

**Aviso de datos (obligatorio si se pide correo):** "Tu correo se usa solo para enviarte los resultados o una invitación a probar el producto. No se comparte con terceros y puedes pedir que se borre en cualquier momento." Esto atiende la Ley 1581 de 2012 de Colombia sobre datos personales.

---

## E-12 · Universidades

**Pregunta que responde:** ¿las universidades de Medellín y de Colombia aceptarían un piloto gratuito de un semestre?
**Meta:** 3 universidades.
**Criterio de éxito:** al menos un piloto acordado.

### A quién buscar

Directores de programa y profesores de cursos de arquitectura de software, sistemas distribuidos o ingeniería de software, en programas de ingeniería de sistemas de Medellín (EAFIT, Universidad de Antioquia, Universidad Nacional sede Medellín, UPB, Politécnico Jaime Isaza Cadavid, ITM) y de otras ciudades.

### Mensaje de contacto (español)

> Profesor(a) [nombre], soy desarrollador de software en Medellín y estoy construyendo un simulador de arquitecturas para enseñar diseño de sistemas: los estudiantes diseñan un sistema, le aplican carga y fallas, y ven cómo se propaga el problema. Me gustaría conocer cómo enseñan hoy estos temas y explorar un piloto gratuito de un semestre. ¿Tendría 20 minutos para conversar?

### Preguntas

1. ¿Cómo enseñan arquitectura de software o sistemas distribuidos hoy? ¿Con qué herramientas?
2. ¿Qué les cuesta más entender a los estudiantes?
3. ¿Cómo evalúan esos temas? ¿Qué parte de la evaluación es manual?
4. ¿Han usado simuladores o laboratorios en estos cursos? ¿Cómo les fue?
5. ¿Qué tendría que cumplir una herramienta externa: idioma, plataforma de aprendizaje (Moodle, Canvas), protección de datos, aprobación institucional?
6. ¿Quién decide incorporar una herramienta y cuánto tarda?
7. (Cierre) ¿Le interesaría un piloto gratuito el próximo semestre con uno de sus cursos?

---

## Plantilla de notas

Una por conversación, en `docs/experiments/notas/AAAA-MM-DD-experimento-persona.md` (sin datos personales sensibles; usar iniciales o rol si se prefiere):

```markdown
# [Experimento] · [rol y tipo de organización] · [fecha]

- Contexto: cómo llegué a esta persona.
- Hechos concretos que contó (pasado, no opiniones):
- Dolor: ¿activo, latente o ninguno? Evidencia:
- Qué usan hoy y cuánto pagan:
- Citas textuales importantes:
- Señales fuertes:
- Señales débiles:
- Compromiso al cierre (presentación, piloto, carta, lista):
- Qué cambia en el plan, si algo:
```

## Registro

| Fecha | Experimento | Persona (rol, organización) | Estado | Compromiso | Nota |
|---|---|---|---|---|---|
| | | | Contactado / Agendado / Hecha / Sin respuesta | | |
