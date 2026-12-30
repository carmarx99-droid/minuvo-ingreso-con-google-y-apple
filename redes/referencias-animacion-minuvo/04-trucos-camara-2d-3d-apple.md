# Trucos entre la pantalla y el mundo

El salto y la placa están hechos en `snippets-animacion/micro-interacciones-base.tsx`.

## 1. Profundidad por capas

| Capa | Z | Se mueve |
|---|---|---|
| Fondo | −400 px | .3 × la cámara |
| Celular | 0 | 1 × |
| Tarjetas | 40 a 260 px | 1,2 × |
| Brote | hasta 850 px | 1,6 × |
| Hojas o pétalos cercanos | 1000 px | 2,2 ×, desenfocados |

Perspectiva 1500 px. Con menos de 900 se deforma; con más de 2500 se ve plano.

## 2. Salto de la pantalla (3,2 s)

| Video | Acción | Velocidad |
|---|---|---|
| 0–0,45 s | Brote vive dentro de la app. Mira a la cámara | 1 |
| 0,45–0,7 s | Se agacha | 1 |
| 0,7–1,0 s | Se lanza | 2,4 |
| 1,0–2,1 s | Rompe el borde. La tarjeta se despega con él | .3 |
| 2,1–2,2 s | Congelado, 6 cuadros | 0 |
| 2,2–3,2 s | Cae, se aplasta, las hojas lo alcanzan | 1,15 |

Lo que lo vuelve creíble:

- Su sombra cruza la pantalla antes que él.
- El borde del celular lo tapa por un instante y luego él tapa el borde.
- El celular retrocede 18 % y gira de −16° a 10°.
- Al salir gana volumen: primero sombra propia, luego luz de borde, luego brillo en los ojos. Son 200 ms.
- El foco sigue a Brote y al caer pasa a la tarjeta.

En 3D completo: el Brote plano y el de silicona ocupan el mismo sitio por 4 cuadros, y ahí se cambian.

## 3. Entrar a la pantalla

1. Cámara a 6 unidades, de frente al celular.
2. Avanza en 420 ms, curva `latigo`, hacia la pila o el botón.
3. Cuando ese elemento llena el 70 % del cuadro, corta a la grabación plana.
4. Empatan: posición (error menor a 4 px), color y velocidad.
5. La grabación sigue avanzando 120 ms y frena.

## 4. Cortes que empatan

| De | A | Qué empata |
|---|---|---|
| Sol del invernadero | Botón redondo | Círculo y sitio |
| Pila de la app | Batería de vidrio en la mesa | Forma y color |
| Marca de hecho | Hoja que se abre | Trazo |
| Tarjeta que gira | Puerta que abre | Eje y velocidad |
| Pétalo que cae | Papel que cae | Trayectoria |
| Ojo de Brote | Túnel oscuro | Color #16302A |

## 5. Interfaz con grosor

- Cada pieza se recorta de una captura real a 3 veces su tamaño.
- Grosor .06, bisel .04, canto un tono más oscuro.
- Se separan de adentro hacia afuera, 60 ms entre una y otra.
- Nunca se le agrega un botón, un número o una palabra que la app no tenga.

## 6. Errores que lo dañan

- Girar tanto el celular que no se lea la pantalla: máximo 16° mientras hay texto.
- Todo flotando sin sombra.
- Cámara lenta sin un golpe antes.
- Dos cosas en foco.
- Trucos seguidos. Uno grande por video basta.
