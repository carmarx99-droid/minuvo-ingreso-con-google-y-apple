# Notion

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Junta notas, documentos y tareas en un mismo lugar.

**Comprobado:**

- Su comunidad vende y regala plantillas, y muchas de esas páginas enlazan a Instagram y TikTok ([galería de plantillas](https://www.notion.com/templates)).
- Una clase de Skillshare describe esos tableros «preciosos» como lo que la gente ve primero en redes ([Skillshare](https://www.skillshare.com/en/classes/notion-for-content-planning-build-a-system-that-fits-your-workflow/1518288078)).

## 2. Por qué gusta

Ver ordenarse un desorden ajeno relaja, y deja la idea de «yo también podría». La gente guarda el video porque siente que se lleva algo útil.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–2 s | Página en blanco y un cursor que parpadea. |
| 2–5 s | Se escribe una frase real y corta. |
| 5–14 s | Los bloques caen uno sobre otro y se acomodan. |
| 14–18 s | Vista completa y quieta para tomar captura. |

## 4. Movimiento, cámara y tiempo

- Bloques que entran desde 40 px abajo, opacidad 0 → 1 en 240 ms, uno cada 60 ms.
- Dibujo de línea: `strokeDashoffset` de 1 a 0 en 600 ms.
- Cámara cenital, sin giro. El orden se lee mejor desde arriba.
- Papel mate: `roughness .85`, sombra de 18 px muy suave.

## 5. Sin sonido

El texto escrito en pantalla es el guion. Máximo seis palabras por línea.

## 6. Hacerlo nuestro

Al revés que Notion: no se llena la página, se vacía. Empieza con siete papeles y Brote los empuja fuera hasta que queda una sola tarjeta con «Hecho» y «Iniciar 2 min».

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Papeles: `papel()` del museo o placas de 380 px con giro al azar de ±7° (`azar(4)`).
- Empujón: `resorte(t, vivo)` en X y 14° de giro; salen en 420 ms, uno cada 90 ms.
- Plano final sostenido 1,2 s: es el que se guarda.
