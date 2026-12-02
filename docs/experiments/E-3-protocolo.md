# E-3 · Vista isométrica frente a vista 2D: prototipo y protocolo

> Fecha: 2026-12-02. Estado: **prototipo listo; falta la prueba con usuarios.**
> Prototipo: [artifact](https://claude.ai/artifact/67nrgADMytRYCTb3ktb4KC) · código en [experiments/e3-views/](../../experiments/e3-views/).
> Pregunta: ¿la vista isométrica ayuda a entender una falla dinámica mejor que una vista 2D animada? Decide el ADR-014 y la regla RD-4.

## Qué hay

Una página que corre el motor prototipo de E-4 en el navegador con el escenario de tormenta de reintentos, y muestra dos corridas lado a lado (A y B) con la misma semilla. Cada corrida se puede ver en 2D o en isométrico. Las dos vistas leen exactamente los mismos datos.

- **Isométrica:** cámara ortográfica. La base de datos es un tanque cuyo nivel es la cola. El color va de acero a rojo con la ocupación. Las grietas aparecen con la sobrecarga y se cierran al recuperarse. La torre se inclina solo en el colapso metaestable.
- **2D:** el mismo grafo con cajas, barra de cola, color de ocupación y puntos en movimiento.
- **Las dos:** cifras siempre visibles (llegadas, exitosas, llamadas a la base de datos con su factor de amplificación, cola), supuestos y huella de la corrida, gráfica de solicitudes exitosas con cursor de tiempo, y modo limpio sin humo.

No hay motor de física: los efectos son animaciones derivadas del estado, como dice el ADR-014.

## Protocolo de la prueba

**Participantes:** 10 a 20 desarrolladores, mitad con menos de 5 años de experiencia y mitad con más. Se pueden reclutar entre los entrevistados de la Ola 1.

**Diseño:** entre sujetos. La mitad ve solo la vista 2D y la otra mitad solo la isométrica, asignados al azar. Todos usan A = reintentos inmediatos y B = backoff con presupuesto.

**Procedimiento (15 minutos por persona):**
1. Un minuto de explicación: "es una simulación de un cliente, una API y una base de datos".
2. La persona reproduce la simulación completa una vez, sin ayuda.
3. Responde cuatro preguntas, pensando en voz alta. Se anota respuesta y tiempo:
   1. ¿Qué componente se satura primero?
   2. En el peor momento, ¿por cuánto se multiplica el tráfico hacia la base de datos?
   3. Cuando el tráfico vuelve a lo normal, ¿se recupera A? ¿Y B?
   4. ¿Qué cambiarías para que A se recupere?
4. Al final se le muestra la otra vista y se le pregunta cuál prefiere y por qué.
5. Al día siguiente, una pregunta por mensaje: "¿Qué recuerdas de lo que viste?".

**Medidas:**
- Aciertos en las preguntas 1 a 3 (0 a 3).
- Calidad de la respuesta 4 (menciona limitar reintentos o presupuesto: sí o no).
- Tiempo total.
- Preferencia.
- Recuerdo al día siguiente (menciona el colapso que no se recupera: sí o no).

**Cómo se decide:**
- Si la isométrica gana en aciertos o en recuerdo sin perder en tiempo, se mantiene como vista de igual rango y se invierte en ella.
- Si no hay diferencia, se aplica RD-4: la isométrica queda como identidad visual y la 2D pasa a ser la vista principal.
- Si la isométrica pierde, se reduce a replays compartidos y material de difusión.

Con 10 a 20 personas el resultado es una señal, no una prueba estadística. Si la diferencia es pequeña, se trata como "sin diferencia".
