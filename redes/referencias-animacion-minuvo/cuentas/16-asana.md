# Asana

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Repartir y seguir el trabajo de un equipo.

**Comprobado:**

- A veces cruza la pantalla un unicornio al terminar una tarea; que no salga siempre es lo que sorprende ([Google Design](https://design.google/library/asana-productivity-personality/)).
- Mucha gente pide que salga siempre ([Zapier](https://zapier.com/blog/asana-celebrations)).

## 2. Por qué gusta

Un premio que no esperabas. La sorpresa pesa más que el tamaño.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–2 s | Un gesto aburrido: marcar algo. |
| 2–3 s | Pausa. No pasa nada. |
| 3–6 s | Pasa todo. |
| 6–12 s | Otra vez, distinto. |

## 4. Movimiento, cámara y tiempo

- Pausa de 700 ms antes de la sorpresa.
- Cruce de pantalla en 900 ms, en arco, con estela de 5 copias.
- 24 pétalos con giro propio, caen en 1,8 s.
- Rampa: .3 en lo más alto del arco.

## 5. Sin sonido

Se ve el toque, la pausa y la fiesta.

## 6. Hacerlo nuestro

En la app, al tocar «Hecho» ya florecen las materas y caen pétalos. En el video esa fiesta sale del celular y llena un cuarto real en 3D. La acción que la prende es mínima: «Estira los brazos».

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Pétalos: `InstancedMesh` de 24, colores coral, lila, rosa y mostaza de la app.
- Disparo en el cuadro exacto del toque grabado; `SALTO_DE_PANTALLA` para el tiempo.
- Luz que sube de 40 a 210 en 500 ms cuando florece.
