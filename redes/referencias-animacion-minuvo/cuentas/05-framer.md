# Framer

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Hacer y publicar páginas web sin programar.

**Comprobado:**

- Su mercado está lleno de plantillas que imitan el movimiento de una red social y celulares inclinados en 3D ([Framer Marketplace](https://www.framer.com/marketplace/components/)).

## 2. Por qué gusta

El movimiento es el producto. La gente mira por gusto y después se pregunta cómo se hizo.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–1,5 s | Una página plana se inclina y muestra que tiene grosor. |
| 1,5–4 s | Las piezas se separan en el aire. |
| 4–13 s | Cada pieza se mueve sola y vuelve. |
| 13–16 s | Todo encaja con un golpe. |

## 4. Movimiento, cámara y tiempo

- Explosión en Z: capas a 0, 80, 160 y 240 px en 700 ms, curva `latigo`, y 1,4 s flotando.
- Giro de cámara de −16° a 10° en 2,2 s.
- Vuelve en 380 ms: más rápido de lo que salió.
- Sombras que crecen con la altura: 20 + 0,16 × z px.

## 5. Sin sonido

Las piezas tienen título propio mientras flotan: «tu energía», «una cosa», «lo demás, otro día».

## 6. Hacerlo nuestro

Es la pantalla de Hoy la que se abre: tarjeta verde menta, pila color miel y hoja celeste, los tres colores de la interfaz nueva. Brote flota en medio, agarrado de una esquina, y al cerrar queda sentado encima.

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- `Placa` por pieza, con capturas reales recortadas a 3 veces su tamaño.
- Flotar: seno de 6 px a 0,35 Hz, desfasado 0,6 s por pieza.
- El foco sigue a la pieza de la que se habla: `mezcla(zA, zB, suave())` en 450 ms.
