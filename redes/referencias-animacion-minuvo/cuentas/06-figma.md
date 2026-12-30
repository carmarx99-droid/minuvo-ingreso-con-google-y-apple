# Figma

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Diseñar en equipo, en el mismo archivo y a la vez.

**Comprobado:**

- Un equipo de cuatro personas lleva todas sus redes y mete humor en los anuncios de funciones ([Milk Karten](https://www.milkkarten.net/p/how-figma-makes-designers-feel-seen)).
- Su marca renovada usa figuras de colores que se mueven y se juntan sobre negro, y tiene principios de movimiento propios ([It’s Nice That](https://www.itsnicethat.com/features/figma-brand-refresh-graphic-design-spotlight-160924)).

## 2. Por qué gusta

Hace que la persona se sienta vista: «esto me pasa a mí». Se comparte para decirlo sin decirlo.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–2 s | Un chiste de una frase que solo entiende quien lo vive. |
| 2–6 s | La situación exagerada, con figuras. |
| 6–12 s | La función lo resuelve en un gesto. |
| 12–14 s | Remate mudo. |

## 4. Movimiento, cámara y tiempo

- Figuras planas que se deforman una en otra: 8 puntos, 500 ms, `mueve`.
- Color a pantalla completa, un color por idea, cambio en seco.
- Pausa de 5 cuadros antes del remate.
- Escala de texto 1 → 1,06 en 100 ms cuando cae el chiste.

## 5. Sin sonido

El chiste vive en el texto y en la cara, nunca solo en la voz.

## 6. Hacerlo nuestro

Humor sin burla: «Mi lista de hoy» y caen 14 fichas encima de Brote; asoma una hoja. Baja la pila, las fichas se van a otro día y Brote queda igual que antes, un poco despeinado. Nunca se ríe de quien no pudo.

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Fichas con `rebote(t, .42, .4)` y retraso de `azar` entre 0 y 300 ms.
- Hoja que asoma: `resorte(t − 1.1, hoja)` y 26° de balanceo.
- Fondos: menta, miel y cielo de la app, cambiados en 0 cuadros.
