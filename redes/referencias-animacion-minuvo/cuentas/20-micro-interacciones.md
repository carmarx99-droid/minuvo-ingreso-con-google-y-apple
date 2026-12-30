# Micro-interacciones (patrones generales)

> Esta ficha no es de ninguna cuenta: reúne patrones comunes de diseño para movimientos pequeños. Los valores son dirección propuesta y se ajustan mirando el resultado.

## 1. Qué es y para qué sirve

Un solo control que responde muy bien: un botón, una pila, un interruptor. Explica una función en segundos y se deja ver en bucle.

**Los seis patrones que más usamos:**

| Patrón | Qué hace | En Minuvo |
|---|---|---|
| Hundir y soltar | El control baja 3 a 9 px y vuelve | «Hecho» |
| Arrastrar con respuesta | El color y el texto cambian mientras se mueve | La pila de energía |
| Volar a su sitio | Una pieza viaja a su nuevo lugar y no desaparece | Tareas que pasan a otro día |
| Dibujar la marca | El visto se traza en 240 ms | Lista «Hecho hoy» |
| Florecer | El premio sale del mismo punto que se tocó | Materas y pétalos |
| Deshacer | Todo vuelve por el mismo camino | «Deshacer» |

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
