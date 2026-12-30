# Spotify

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Música para cada momento.

**Comprobado:**

- En 2025 armó el movimiento de Wrapped en Rive y luego le puso los datos reales de cada persona ([Rive](https://rive.app/blog/spotify-used-rive-for-spotify-wrapped-2025)).
- Los movimientos los hace el equipo de animación y no quien programa ([Spotify](https://engineering.atspotify.com/2024/1/exploring-the-animation-landscape-of-2023-wrapped)).
- El estudio Vucko hizo en 2021 el sistema de movimiento completo y su biblioteca de piezas (resumen de búsqueda; confirmar antes de citar).

## 2. Por qué gusta

Habla de quien mira, no de la marca. Es un espejo con ritmo y se comparte solo.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–1 s | Texto gigante que ya se está moviendo. |
| 1–4 s | Una pregunta sobre la persona. |
| 4–13 s | Tres datos, tres colores. |
| 13–16 s | Tarjeta final con todo. |

## 4. Movimiento, cámara y tiempo

- Letras de 220 a 420 px que se estiran a lo alto: escala Y 1 → 1,8 → 1 en 500 ms.
- Cambio de color a pantalla completa en cada golpe.
- Líneas de texto repetidas que corren en sentidos contrarios a 260 px por segundo.
- Todo cae en el compás: cortes de 0,5 o 1 s exactos.

## 5. Sin sonido

El texto es la imagen.

## 6. Hacerlo nuestro

Con «Tu año en colores» (Plus) y el resumen de la app. Los cuadros del año son fichas de cerámica; Brote camina por encima y las pinta. Los días sin marcar también se ven bonitos: «los días difíciles también son tuyos».

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- 365 cuadros con `InstancedMesh`, como `anio()` del museo.
- Letra: Gabarito 900, `transform-origin` abajo.
- Decir siempre «con Plus» cuando salga el año en colores.
