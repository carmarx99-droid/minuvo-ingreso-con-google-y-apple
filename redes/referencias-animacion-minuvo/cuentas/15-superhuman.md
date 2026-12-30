# Superhuman

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Correo muy rápido.

**Comprobado:**

- Su regla: nada tarda más de 100 ms, y apuntan a menos de 50 ([Superhuman](https://blog.superhuman.com/superhuman-is-built-for-speed/)).
- Con acompañamiento de una persona, más de 65 % de sus clientes nuevos se pasó del todo, más del doble que sin él ([First Round](https://review.firstround.com/superhuman-onboarding-playbook/)).

## 2. Por qué gusta

Vende cómo te vas a sentir. La velocidad se ve y no hace falta explicarla.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–1,5 s | Dos relojes corren a la vez. |
| 1,5–8 s | Uno termina; el otro sigue. |
| 8–13 s | El que terminó disfruta. |
| 13–16 s | Frase de una línea. |

## 4. Movimiento, cámara y tiempo

- Pantalla partida, línea de 6 px, mismo cronómetro.
- Transiciones de 100 ms o menos en el lado rápido.
- El lado lento conserva sus esperas reales.
- Luz fría contra luz cálida: 6500 K y 3000 K.

## 5. Sin sonido

Los cronómetros cuentan todo.

## 6. Hacerlo nuestro

A la izquierda, alguien arma el sistema perfecto; a la derecha, Brote ya hizo sus dos minutos y toma té. Sin nombrar ni imitar otra app. De abrir a tener una acción lista hay un toque: eso está probado y se puede mostrar.

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Dos `AbsoluteFill` de 540 px y un solo `t`.
- El reloj derecho se detiene en 02:00 con `golpe(t, .12)`.
- El accesorio es `cup`; el vapor sube con un seno de 0,4 Hz.
