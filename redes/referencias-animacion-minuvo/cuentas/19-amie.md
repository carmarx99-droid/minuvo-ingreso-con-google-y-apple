# Amie

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Calendario, tareas y correo con aire alegre.

**Comprobado:**

- Se presenta como una app de «productividad alegre» ([Product Hunt](https://www.producthunt.com/newsletters/archive/27252-joyful-productivity)).
- Su video de lanzamiento, con cámara en mano, se siente como un video musical y no como uno de producto ([Tella](https://www.tella.com/best-product-videos/amie)).

## 2. Por qué gusta

Alegría contagiosa. La interfaz parece un juguete que dan ganas de tocar.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–1 s | Música y movimiento desde el primer cuadro. |
| 1–6 s | Manos y objetos al ritmo. |
| 6–15 s | La interfaz baila con ellos. |
| 15–18 s | Sonrisa y corte. |

## 4. Movimiento, cámara y tiempo

- Arrastrar y soltar con inclinación según la velocidad: hasta 12°.
- Resorte `vivo`: se pasa 10 %.
- Cámara en mano y cortes en contratiempo.
- Colores pastel con saturación media y luz suave.

## 5. Sin sonido

Se ve la mano y se ve la respuesta.

## 6. Hacerlo nuestro

Video musical de Brotes: cada uno con su color y su prenda, bailan sobre las tarjetas de Hoy como si fueran una tarima. Los colores y la ropa se pueden poner en la app de verdad.

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Baile: cuatro poses por compás, `aplasta(.12 * Math.sin(...))`, hojas 70 ms tarde.
- Inclinación: velocidad en X × .012, con tope de 12°.
- Música original, una distinta por video.
