# Canva

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Diseñar sin saber diseñar.

**Comprobado:**

- Enseña a abrir con un gancho visual y a cuadrar los cortes con la música ([Escuela de Canva](https://www.canva.com/design-school/resources/design-on-trend-tiktoks)).
- Ofrece ganchos listos de menos de cinco segundos para formato vertical ([Ayuda de Canva](https://www.canva.com/help/video-building-blocks/)).

## 2. Por qué gusta

Antes y después. Da una victoria pequeña que cualquiera repite hoy.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–2 s | El «después» primero: el resultado. |
| 2–4 s | El «antes», feo. |
| 4–14 s | Tres pasos numerados. |
| 14–17 s | Otra vez el resultado. |

## 4. Movimiento, cámara y tiempo

- Cortina de antes y después: máscara que barre en 420 ms.
- Dedo o cursor de 90 px que avisa 120 ms antes de tocar.
- Número de paso grande en la esquina, fijo.
- Acercamiento a 1,8 al sitio exacto que se toca.

## 5. Sin sonido

Pasos con número y verbo: «1. Baja la pila».

## 6. Hacerlo nuestro

Tutorial real de 15 s: «Tu día se dañó. Tres toques.» 1, baja la pila. 2, mira qué pasó a otro día. 3, haz dos minutos. Brote señala con la hoja, como un cursor vivo.

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Grabar la app con `cap2.ts`; el dedo sale de `manoArrastra`.
- Máscara: `clipPath: inset(0 ${x}% 0 0)`.
- El plano del resultado abre y cierra: bucle.
