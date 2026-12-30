# Calm

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Dormir y calmarse.

**Comprobado:**

- Se hizo conocida con una página que retaba a no hacer nada durante dos minutos ([Failory](https://newsletter.failory.com/p/timer-go-viral)).
- En noviembre de 2020 patrocinó la noche electoral de CNN y subió en las tiendas de apps ([TechCrunch](https://techcrunch.com/2020/11/05/calms-hilarious-cnn-ad-campaign-sent-the-meditation-app-flying-up-app-store-charts/)).

## 2. Por qué gusta

Ofrece silencio donde todo grita. Y un reto tan pequeño que da pena no intentarlo.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–2 s | «No hagas nada por 10 segundos.» |
| 2–12 s | Paisaje casi quieto y un número que baja. |
| 12–15 s | «Ya. Eso contó.» |

## 4. Movimiento, cámara y tiempo

- Plano fijo; solo se mueven el agua, el polvo y la luz.
- Número de 260 px que cambia con fundido de 200 ms.
- Partículas: 40, de 2 a 5 px, a 12 px por segundo.
- Nada de golpes ni rampas: el valor está en no usarlas.

## 5. Sin sonido

El reto se lee y el número se ve. No necesita voz.

## 6. Hacerlo nuestro

Casa perfecto con «2 minutos bastan». «Quédate 10 segundos con Brote»: Brote cierra los ojos, llueve sobre el vidrio y le crece una hoja. Al final, el temporizador real en 2:00.

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Reloj: `Math.ceil(10 − t)`; sin tirón porque va por segundos.
- Etapa de `BroteRig` de 1 a 2 en el segundo 10 con `resorte(hoja)`.
- Lluvia 3D: `lluvia()` del museo, 150 gotas, opacidad .75.
