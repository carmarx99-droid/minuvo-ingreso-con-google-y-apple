# Linear

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Ordena el trabajo de equipos de software sin que la herramienta estorbe.

**Comprobado:**

- Su paleta oscura le da unidad a todo lo que publica y combina bien con celulares en 3D ([análisis de su lanzamiento móvil](https://retroswork.substack.com/p/1-study-linear-mobile-launch)).
- En «Introducing Linear Initiatives» (junio de 2024) quien dirige producto habla desde una burbuja pequeña encima de la pantalla real ([Moonb](https://www.moonb.io/blog/product-launch-video)).

## 2. Por qué gusta

Promete calma y control. Se ve una sola cosa por plano, muy grande, y eso da sensación de precisión. El deseo no es la función: es trabajar así de limpio.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0,0–1,2 s | Macro de un solo botón sobre negro. La luz recorre el borde. |
| 1,2–3,0 s | El botón se oprime y la cámara retrocede: aparece la pantalla completa. |
| 3–12 s | Tres acciones, una por plano, de 2 a 3 s cada una. |
| 12–16 s | Pantalla ordenada, quieta 1 s, marca pequeña. |

## 4. Movimiento, cámara y tiempo

- Cámara de macro a general: escala 3,2 → 1 en 900 ms, curva `mueve` (.77, 0, .175, 1).
- Luz de borde que viaja: degradado de 180 px, opacidad 0 → .55 → 0 en 700 ms.
- Placas separadas en Z: 0, 60 y 140 px; perspectiva 1500 px; inclinación máxima 12°.
- Casi sin rebote: resorte `firme` (freno .82, se pasa 1 %).

## 5. Sin sonido

Un verbo por plano, en letra de 110 px o más, puesto junto a lo que se mueve. La acción se entiende porque el resto está a 25 % de opacidad.

## 6. Hacerlo nuestro

De la noche a una sola tarjeta verde menta: la tarjeta «ahora» de Hoy. Brote en miniatura camina por el borde iluminado y su sombra toca la tarjeta. Donde Linear es frío, aquí el final es tibio: amanece detrás del vidrio del invernadero.

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- `Placa` con `z` 40, 110 y 200; `foco` pasa de una a otra en 400 ms.
- Luz: `linear-gradient(100deg, transparent, #C4E9CB88, transparent)` movida con `tramo(t, .2, .9)`.
- En 3D: tarjeta `caja(1.6, .9, .06)` con `roughness .5`; luz de borde de 35 unidades a 150° de la cámara.
