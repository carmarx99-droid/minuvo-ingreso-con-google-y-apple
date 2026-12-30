# Notion Calendar

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Ver reuniones y tareas en un mismo calendario.

**Comprobado:**

- Nació de Cron, que Notion compró en 2022, y salió en enero de 2024 ([Engadget](https://www.engadget.com/notion-turns-its-cron-acquisition-into-an-integrated-calendar-app-215644220.html)).
- Su demostración usa algo cotidiano: ver la cita médica de un familiar y apartar la hora (misma fuente).

## 2. Por qué gusta

Una situación de la vida, no de oficina. Se entiende en una frase.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–2 s | Un hueco vacío en la semana. |
| 2–6 s | Algo encaja ahí. |
| 6–13 s | La semana se acomoda alrededor. |
| 13–15 s | Semana completa, tranquila. |

## 4. Movimiento, cámara y tiempo

- Bloque que encaja: pasa 6 px y vuelve, resorte `firme`.
- Los vecinos se corren con 30 ms de diferencia.
- Cámara cenital que baja a 35° en 1,2 s.
- Cuadrícula tenue: líneas a 8 %.

## 5. Sin sonido

Los nombres de los días y tres palabras.

## 6. Hacerlo nuestro

Son las tarjetas «Pasa a otro día» de Hoy: Mañana, Lunes, Martes. Cada día es una matera; la ficha cae adentro y la tierra se hunde un poco. «Si subes la pila, vuelven solas.»

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Siete materas de terracota #C96A45, `roughness .8`.
- Ficha que cae: `rebote(t, .36, .3)`; tierra: `golpe(t, .1)`.
- El calendario conectado es de Plus: no mezclarlo en este video.
