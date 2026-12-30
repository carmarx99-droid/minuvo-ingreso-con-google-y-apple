# Slack

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Mensajes del trabajo en un solo lugar.

**Comprobado:**

- Mezcla su paleta viva y figuras simples con mensajes cortos ([DesignRush](https://www.designrush.com/best-designs/video/slack-video-design)).
- En «Animals» trató algo absurdo con total seriedad y ahí estuvo la gracia ([AWN](https://awn.com/print/news/nexus-directors-smith-foulkes-cut-some-slack)).
- Su equipo de diseño ve los sonidos y movimientos pequeños como una forma de hacer más humano el trabajo ([slack.design](https://slack.design/)).

## 2. Por qué gusta

Un mundo raro contado con cara seria. El sonido se vuelve parte de la marca.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–2 s | Una escena de oficina con algo imposible. |
| 2–8 s | Nadie lo comenta. |
| 8–14 s | El producto aparece de paso. |
| 14–16 s | Sonido propio y marca. |

## 4. Movimiento, cámara y tiempo

- Cámara fija de documental, lente de 35 mm.
- Movimiento de personajes a 12 poses por segundo dentro de un video a 60.
- Un solo sonido corto y reconocible, siempre igual.
- Colores planos con sombra de contacto suave.

## 5. Sin sonido

La rareza se ve. Subtítulo de una línea.

## 6. Hacerlo nuestro

Un comité de Brotes con corbatín, muy serio, decide si «lavar ropa» es hoy u otro día. Votan con las hojas. Gana «otro día». Nadie se siente mal.

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Seis `BroteRig` con tonos distintos; `Math.floor(t * 12) / 12` para el movimiento a saltos.
- Accesorios `bowtie`, `glasses` y `books`.
- Sonido propio: «brote» de `suena.py`, siempre en el mismo tono.
