# Strava

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Registra carreras y rutas, y las comparte.

**Comprobado:**

- Su resumen de 2026 trae cartas de colección que se ponen sobre las fotos de cada quien ([9to5Mac](https://9to5mac.com/2026/12/11/strava-revamps-its-annual-fitness-recap-with-new-insights-collectible-cards-more/)).
- Cada escena se puede mandar a Instagram o TikTok, y se puede quitar la foto y las comparaciones ([Strava](https://support.strava.com/en-us/articles/15401959-your-year-in-sport)).
- También hay quien se cansó de esos resúmenes ([columna](https://dasz.substack.com/p/nobody-cares-about-your-strava-year)).

## 2. Por qué gusta

Hace visible un esfuerzo que nadie vio. Publicarlo es decir «yo fui».

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–2 s | Una línea se dibuja sola. |
| 2–8 s | La línea resulta ser un recorrido con historia. |
| 8–14 s | Un dato y una foto. |
| 14–16 s | Carta final para compartir. |

## 4. Movimiento, cámara y tiempo

- Línea que se dibuja: 1,6 s, con punta brillante de 12 px.
- Vuelo de cámara a 30° del piso siguiendo la punta.
- Carta que gira 180° en 520 ms y brilla una vez.
- Foto con grano de 4 % y borde blanco de 24 px.

## 5. Sin sonido

Una cifra, una palabra y la línea.

## 6. Hacerlo nuestro

El recorrido es un camino de Crecer: cada paso es una piedra y al final se planta la flor con foto y nota, que es gratis. La cifra es «30 pasos», nunca días seguidos ni comparación con otras personas.

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Camino: `CatmullRomCurve3` con 30 piedras; cada una cae con `rebote(t, .3, .35)`.
- Cámara a 1,2 unidades detrás de Brote, mirando 0,8 adelante.
- Foto siempre de ejemplo e ilustrada, como la de la página.
