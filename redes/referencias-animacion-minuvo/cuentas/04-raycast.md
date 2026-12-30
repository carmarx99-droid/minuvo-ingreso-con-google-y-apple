# Raycast

> Comprobado es lo que tiene enlace. Lo demás es dirección propuesta para nosotros: no es una medición de su cuenta. Se toma la idea, nunca su personaje, sus textos ni sus imágenes.

## 1. Qué es y qué problema resuelve

Abre y hace cosas en el computador sin soltar el teclado.

**Comprobado:**

- Su película «Raycast Agents» dura unos dos minutos y usa cuadros de la interfaz real, transiciones entre comandos y sonidos, sin metáforas abstractas ([AIUX Playground](https://aiuxplayground.com/inspirations/raycast-agents)).
- Un trabajo de movimiento para la marca buscaba algo más áspero y rítmico que el anuncio tecnológico brillante ([Steve Lemuel](https://contra.com/p/llNMeeMX-raycast-kinetic-product-motion)).

## 2. Por qué gusta

Sensación de poder: una tecla, un resultado. El ritmo de los sonidos hace que se vea otra vez.

## 3. Estructura para trabajar

| Tiempo | Qué pasa |
|---|---|
| 0–0,8 s | Una tecla baja en macro. Clic seco. |
| 0,8–3 s | La pantalla explota en resultados. |
| 3–13 s | Tecla, resultado, tecla, resultado, cada vez más rápido. |
| 13–16 s | Silencio y una sola tecla. |

## 4. Movimiento, cámara y tiempo

- Tecla: baja 9 px en 60 ms y sube en 140 ms con resorte `firme`.
- Vidrio esmerilado: desenfoque de 24 px y borde blanco a 16 %.
- Rampa: 1 → 2,4 → .3; pausa de 6 cuadros en el último golpe.
- Corte en el golpe de la música: a 120 por minuto, cada 500 ms.

## 5. Sin sonido

El dibujo de la tecla está siempre en pantalla: se ve qué se oprime y qué pasa.

## 6. Hacerlo nuestro

En lugar de una tecla, el botón «Hecho» de la app, de silicona, del tamaño de la pantalla. Brote salta encima, el botón se hunde y el invernadero florece. El ritmo son días: un golpe, una flor.

## 7. Cómo construirlo (1080 × 1920, 60 cuadros por segundo)

- Botón: `caja(1.5, .42, .3, r .2)` en `MeshPhysicalMaterial`, `roughness .6`; escala Y .78 al hundirse.
- Golpe: `aplasta(golpe(t, .22))` para el botón y, 70 ms después, para las hojas.
- Efectos: `suena.py` con «golpe» y «brote» en el mismo cuadro.
