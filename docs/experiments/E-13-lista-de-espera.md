# E-13 · Lista de espera con cuatro mensajes

- **Estado:** listo para correr desde el 2026-12-06. Falta tráfico: lo trae Diego.
- **Base:** [07, sección 5](../07-rumbo.md) (experimento 1) y [F, "Seis experimentos baratos"](../research/F-mercado-y-diferenciacion.md#seis-experimentos-baratos-deciden-si-vale-la-pena-seguir).
  Cómo está hecho: [ADR-026](../adr/ADR-026-the-waitlist-experiment.md).
- **Propone:** Claude. **Decide:** Diego, qué se comparte y dónde.

## 1. Qué decide

Cuál de las cuatro formas de contar Ductila hace que más gente se apunte, y en qué idioma:

| Id | Mensaje | Título en la página |
|---|---|---|
| `judge` | Juez de arquitectura | "Diseña el sistema. El juez lo corre y te dice si aguanta." |
| `incidents` | Aprende de caídas reales | "Arregla las caídas que tumbaron a Slack, Heroku y Square." |
| `simplest` | El diseño más simple que aguanta | "Encuentra el diseño más simple que aguanta." |
| `interview` | Prepara tu ronda de diseño | "Prepara tu ronda de diseño de sistemas corriendo lo que dibujas." |

Los textos completos, en español y en inglés, están en
[`lib/waitlist-text.ts`](../../apps/web/lib/waitlist-text.ts).

## 2. Señal para seguir

Fijada antes de medir: **un mensaje con al menos 1,5 veces los registros por visita de cada uno de los
otros, con 300 visitas o más por mensaje.** Es una propuesta, no evidencia (F). Con menos de 300 visitas
por mensaje, el reporte dice "not enough yet".

Si ningún mensaje gana, se mira por idioma y por comunidad (`ref`) antes de decidir. Si tampoco, el mensaje
central queda el de 07 ("el diseño más simple que aguanta") y la lista sirve para la preventa.

## 3. Cómo se comparte

- El link es `https://ductila.deviego.xyz/es/waitlist` (o `/en/waitlist`). Cada visita recibe un mensaje
  al azar.
- Para saber de dónde viene la gente, agrega `?ref=` con el nombre del lugar: `/es/waitlist?ref=sysarmy`,
  `/es/waitlist?ref=linkedin`. Solo letras minúsculas, números y guiones. Nombra un lugar, nunca una
  persona.
- **No compartas un link con `?m=`.** Ese parámetro fija el mensaje: sirve para ver cada versión, pero sus
  visitas no cuentan y sus registros salen aparte.

## 4. Cómo se lee

```bash
pnpm waitlist            # visitas, registros y tasa por mensaje, total y por idioma; refs; la señal
pnpm waitlist csv > lista.csv
pnpm waitlist delete ana@example.com   # cuando alguien pide que lo borren
```

## 5. Lo que se promete

La autorización dice para qué es el correo: avisar cuando abra el plan de pago, ofrecer su precio de fundador
y acceso anticipado a lo nuevo. Hasta el 2026-12-07 decía "cuando abra la biblioteca de ejercicios", que ya
abrió; la lista no tenía correos cuando cambió ([ADR-026](../adr/ADR-026-the-waitlist-experiment.md),
enmienda). A la lista solo se le escribe para eso. Nada envía correo todavía: se escribe a mano desde el
CSV. La política de privacidad tiene la sección "En la lista de espera"; el correo se borra cuando la
persona lo pide o a los 24 meses.
