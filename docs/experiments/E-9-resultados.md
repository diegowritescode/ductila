# E-9 · Calibración contra un sistema real: resultados

> Fecha: 2026-12-02. Código desechable en [experiments/e9-calibration/](../../experiments/e9-calibration/). Datos crudos en su carpeta `results/`.
> Pregunta: ¿el motor ordena las alternativas igual que un sistema real? Es el experimento canónico 3 de Strukt Lab (tormenta de reintentos) y valida el supuesto S-06 y la regla RD-5.

---

## 1. Resumen

1. **El motor prototipo ordenó las cuatro políticas igual que el sistema real,** y acertó cuáles se recuperan y cuáles no.
2. **Las cifras también quedaron cerca,** aunque esa no es la promesa: p50 de 46 ms real frente a 46 ms simulado, p99 de 432 a 470 ms frente a 424 a 455 ms, y entre 2.100 y 2.300 llamadas por segundo a la base de datos durante el colapso frente a entre 2.070 y 2.340 simuladas.
3. **El backoff con jitter no evitó el colapso en el sistema real.** El presupuesto de reintentos sí. Confirma el hallazgo de E-4.
4. **La primera ronda dio un resultado engañoso, y encontrarlo fue parte del valor.** El sistema real parecía recuperarse solo con backoff. La causa fue que la máquina se quedó sin puertos TCP, un efecto del banco de pruebas. La instrumentación lo mostró y la segunda ronda, ya corregida, coincidió con el motor.
5. **Alcance de esta evidencia:** un escenario, una máquina, tiempos de servicio sintéticos. Es una rebanada de Strukt Lab, no la calibración completa.

---

## 2. Montaje

Tres procesos reales de Node en una misma máquina, comunicados por HTTP:

| Proceso | Qué hace |
|---|---|
| Generador de carga | Llegadas de Poisson en lazo abierto, timeout de cliente de 1 s y reintentos según la política. |
| API | 400 trabajos concurrentes y cola de 2.000. Hace 2 ms de trabajo propio y llama a la base de datos con timeout de 500 ms y la misma política. Retiene su turno mientras espera. |
| Base de datos | 20 trabajos concurrentes y cola de 800. Servicio lognormal de 50 ms de media (capacidad: 400 solicitudes por segundo). Sigue trabajando aunque quien llamó ya no espere. |

Carga: 280 solicitudes por segundo (70 %), pico de 600 (150 %) entre los segundos 20 y 30, y vuelta a 280 hasta el segundo 70.

Lo real: procesos, red local, HTTP, temporizadores, colas y reintentos. Lo sintético: el tiempo de servicio, que es una espera con distribución lognormal. El motor recibió exactamente los mismos parámetros (`config.mjs`).

El plan decía k6. Usé un generador propio porque el presupuesto de reintentos se comparte entre todas las solicitudes del cliente, y eso en k6 no se puede expresar de forma directa.

---

## 3. Resultados (segunda ronda, banco corregido)

Éxito final: proporción de solicitudes exitosas en los últimos 20 segundos. Recuperación: segundos desde que termina el pico hasta volver al 95 % de éxito.

| Política | Real: éxito final | Real: recuperación | Motor: éxito final | Motor: recuperación |
|---|---|---|---|---|
| Sin reintentos | 100 % | 7 s, 7 s | 100 % | 6 a 7 s |
| 3 reintentos inmediatos | 0 % | no se recupera | 0 % | no se recupera |
| Backoff con jitter | 0 % | no se recupera | 0 % | no se recupera |
| Backoff + presupuesto del 10 % | 100 % | 12 s, 8 s | 100 % | 9 a 15 s |

Real: 2 repeticiones. Motor: 5 semillas.

| Latencia de extremo a extremo | Real | Motor |
|---|---|---|
| p50 | 46 a 47,5 ms | 45,7 a 46,8 ms |
| p99 | 432 a 470 ms | 424 a 455 ms |

Tasas internas durante el colapso con backoff (corrida instrumentada frente al motor):

| Por segundo | Real | Motor |
|---|---|---|
| Llamadas que recibe la base de datos | 2.090 a 2.290 | 2.070 a 2.340 |
| Rechazadas por cola llena | 1.670 a 1.900 | — (no se muestreó) |
| Atendidas (casi todas huérfanas) | 390 a 420 | 400 (capacidad) |
| Solicitudes que recibe la API | 1.090 a 1.200 | 970 a 1.330 |

La amplificación es la misma: 280 solicitudes por segundo de los clientes se convierten en unas 2.200 llamadas a una base de datos que atiende 400.

---

## 4. La primera ronda y lo que enseñó

En la primera ronda (3 repeticiones, en `results/run1-port-exhaustion/`), el sistema real con backoff se recuperó a los 22 segundos en las tres corridas, y una de las tres corridas con reintentos inmediatos también. El motor decía que ninguna se recuperaba.

La instrumentación por segundo mostró la causa: errores `EADDRNOTAVAIL`. El banco cerraba el socket en cada timeout. En una sola máquina eso agota los puertos efímeros (unos 16.000, con 30 segundos de espera antes de reutilizarlos). Cuando se acabaron, las llamadas empezaron a fallar antes de llegar a la base de datos, la cola se vació y el sistema "se recuperó".

Hasta ese momento, el sistema real y el motor coincidían: unas 2.300 llamadas por segundo a la base de datos frente a unas 2.200 simuladas.

Corrección: no cerrar el socket al agotar el timeout. El trabajo huérfano se conserva, que es lo que el modelo representa.

Qué deja esto:

- **Sin instrumentación, la conclusión habría sido "el motor está mal".** Strukt Lab necesita contadores por segundo en el sistema real desde el diseño, no como añadido.
- **El agotamiento de puertos es un fenómeno real de producción** que el motor no modela. Va a la lista de "fuera de alcance, dicho explícitamente", y es un buen caso para el documento público de alcance.
- **Publicar también las rondas fallidas** refuerza la credibilidad, que es el producto.

---

## 5. Consecuencias

| Tema | Resultado |
|---|---|
| Supuesto S-06 (el motor ordena como la realidad) | Se sostiene en este escenario. |
| Regla RD-5 (corregir el modelo antes de vender licencias) | No se activa. |
| Strukt Lab (R-03) | El experimento 3 ya tiene método, banco e instrumentación. Faltan los otros cuatro y repetirlo en contenedores separados o en la nube. |
| Motor (H2) | Hay que muestrear rechazos por nodo, que al prototipo le faltó para comparar una fila. |

## 6. Límites

- Una sola máquina: los tres procesos comparten CPU y red local.
- Tiempo de servicio sintético: no hay base de datos real, ni GC relevante, ni contención de locks.
- Dos repeticiones en la ronda corregida.
- Un solo escenario de los cinco canónicos.
