# UIUXGIFs

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Recopila interacciones pequeñas de diseño.

**Comprobado:**

- No encontré información pública de una cuenta con ese nombre exacto. La más parecida es @gifux, que junta animaciones de diseño ([Creative Bloq](https://www.creativebloq.com/features/20-uxui-instagram-accounts-you-must-follow)). **Falta confirmar el nombre de la cuenta.**

## 2. Por qué gusta

Un detalle perfecto, en bucle. Se mira cinco veces sin darse cuenta.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–0,5 s | El control quieto. |
| 0,5–2 s | El dedo lo toca y responde. |
| 2–4 s | Se asienta. |
| 4 s | Vuelve al inicio sin que se note. |

## 4. Movimiento, cámara y tiempo

- Un solo control, 60 % de la pantalla, fondo liso.
- Respuesta en menos de 100 ms desde el toque.
- Bucle de 4 s: posición y velocidad iguales en los dos extremos.
- Luz de borde y sombra que cambian con la altura.

## 5. Sin sonido

Es mudo por naturaleza.

## 6. Hacerlo nuestro

La pila de energía como juguete: silicona, vidrio y líquido que cambia de color. Brote es la burbuja que flota adentro. Sin texto hasta el último segundo.

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Bucle: mover con `Math.sin(2 * Math.PI * t / 4)`.
- Líquido: superficie inclinada según la velocidad, tope 14°, resorte `hoja`.
- Vidrio: `MeshPhysicalMaterial`, `roughness .02`, opacidad .16, `clearcoat 1`.
