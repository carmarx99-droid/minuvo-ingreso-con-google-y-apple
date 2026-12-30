# Movimiento y tiempo

Los valores están listos para usar en `snippets-animacion/motion-tokens.ts`. Todo va en segundos: 1 s son 60 cuadros a 60 y 30 cuadros a 30.

## Curvas

| Nombre | cubic-bezier | Para qué | Dura |
|---|---|---|---|
| `entra` | .22, 1, .36, 1 | Texto y piezas que llegan | 240–400 ms |
| `sale` | .55, 0, 1, .45 | Lo que se va de cuadro | 160–240 ms |
| `mueve` | .77, 0, .175, 1 | Cámara y cosas que cambian de sitio | 600–900 ms |
| `latigo` | .9, 0, .1, 1 | Cambio de escena | 280–420 ms |
| `hoja` | .32, .72, 0, 1 | Hojas y paneles, igual que en la app | 400 ms |

Lo que sale va más rápido que lo que entra. Entre elementos de una lista, 60 ms.

## Resortes

| Nombre | Frecuencia | Freno | Se pasa | Uso |
|---|---|---|---|---|
| `firme` | 2,4 Hz | .82 | 1 % | Letras y números |
| `vivo` | 2,8 Hz | .60 | 10 % | Botones, fichas, pila |
| `gelatina` | 3,0 Hz | .42 | 23 % | Cuerpo de Brote al caer |
| `hoja` | 2,1 Hz | .28 | 40 % | Hojas y accesorios sueltos |

Es una fórmula exacta: se le pide cualquier instante y siempre da lo mismo. Así el video se puede hacer por pedazos y a la vez.

## Caer y rebotar

`rebote(t, caida, pique)`: cada bote sube y dura menos.

| Material | Caída | Pique | Botes |
|---|---|---|---|
| Brote (silicona) | .42 s | .45 | 3 |
| Ficha o tarjeta | .36 s | .30 | 2 |
| Papel | .70 s, con vaivén de 8° | .10 | 0 o 1 |
| Cerámica o metal | .34 s | .22 | 2, muy cortos |

- Al tocar el piso: aplasta 22 % y se recupera en 400 ms (`golpe`).
- En el aire: estira hasta 20 %.
- El volumen no cambia: si baja de alto, crece de ancho (`aplasta`).

## Lo que llega tarde

1. Ojos: 120 ms antes que el cuerpo.
2. Anticipación: 180 ms en sentido contrario, 10 a 20 % del movimiento.
3. Cuerpo.
4. Hojas: 70 ms después.
5. Accesorios: 110 ms después.
6. Sombra: con el cuerpo, nunca tarde.

## Acelerar, frenar y congelar

`rampa([{ dura, vel }])` cambia el segundo del video por el segundo de la acción.

| Marcha | Velocidad | Cuándo | Dura |
|---|---|---|---|
| Látigo | 2 a 2,5 | Ir hacia lo importante | 200–350 ms |
| Normal | 1 | Contar | — |
| Lenta | .25 a .4 | El salto, el cambio de color, la ficha en el aire | 0,8–1,2 s |
| Congelada | 0 | Golpe de humor o dato | 50–100 ms (3 a 6 cuadros) |

- Entre dos marchas, 160 ms de cambio suave. La congelada entra y sale en seco.
- Una sola cámara lenta por video. Dos se anulan.
- La cámara lenta se calcula, no se estira: se piden más instantes de la acción.
- El sonido baja a −12 dB en la lenta y vuelve con el golpe.

## Ritmo de un video de 20 s

| Tramo | Cortes | Qué se siente |
|---|---|---|
| 0–3 s | Uno o dos | Sorpresa |
| 3–9 s | Cada 1 a 1,5 s | Avance |
| 9–12 s | Ninguno | Respiro: el plano más bonito |
| 12–17 s | Cada 1 a 1,5 s | Solución |
| 17–20 s | Uno | Calma y dirección |

## Cuadros por segundo

El motor del museo trabaja hoy a 30 (`FPS` en `motor.ts`). Pasar a 60 duplica el tiempo de hacer cada video. Se usa 60 en los nuevos, y se comprueba en el celular cómo lo muestra cada red después de subirlo, porque pueden bajarlo.

Desenfoque de movimiento: obturador de 180°, promedio de 4 a 8 instantes por cuadro, solo en látigos.
