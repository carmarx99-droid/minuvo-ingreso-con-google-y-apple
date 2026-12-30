# Brote: cuerpo, actuación y variaciones

La versión 2D está en `snippets-animacion/brote-rig-2d.tsx`, con los mismos dibujos de la app.

## Medidas

En un lienzo de 100 × 102:

| Parte | Medida |
|---|---|
| Cuerpo | 64 de ancho × 55 de alto, achatado, de y 46 a 101 |
| Ojos | Cápsulas de 5,6 × 9, en x 38 y 62, y 73,7 |
| Boca | Ancho 14, trazo 3, centro en y 84 |
| Tallo | Grosor 4; sube 13, 17, 23, 29 o 35 según la etapa |
| Hojas | Dos arriba siempre; hasta cinco en la última etapa |

## Colores

| Parte | Color |
|---|---|
| Menta (base) | #A9D9B4 |
| Cielo, lila, rosa | #9CC7E8, #C3B3E6, #EDB1C3 |
| Durazno, miel | #F3BD98, #EBCB78 |
| Hojas y tallo | #4F9E70 |
| Cara | #16302A |
| Flor | #E9A25F |

Son los seis colores de la app. No se usan otros.

## Emociones

| Estado | Ojos | Boca | Hojas | Cuándo |
|---|---|---|---|---|
| calma | Cápsula | Sonrisa corta | Normales | Reposo |
| feliz | Cápsula | Sonrisa | Suben 7° | Algo hecho |
| orgullo | Arco | Abierta | Suben 16° | Meta cumplida |
| curioso | Grandes | Corta | Suben 9° | Mira la pantalla |
| concentrado | Cortos | Recta | Normales | Temporizador |
| sorpresa | Grandes | Redonda | Suben 23° | En el aire |
| sinEnergia | Cortos | Curva leve | Caen 46° | La pila está baja |
| descanso | Cerrados | Mínima | Caen 12° | Respira, noche |

**Regla de la casa:** `sinEnergia` acompaña a quien dijo que tiene poca energía. No aparece por no haber cumplido, y siempre termina en calma o feliz.

## Boca al hablar

Nueve formas: `sonrisa`, `MBP`, `A`, `E`, `I`, `O`, `U`, `FV`, `LS`.

- Cada forma dura mínimo 66 ms. Si el sonido es más corto, se salta.
- La boca se adelanta 40 ms al sonido.
- `MBP` siempre se cierra del todo: es la que delata un mal doblaje.
- Con la voz lista, los tiempos salen de la transcripción por palabra.

## Actuar

1. Mira lo que va a tocar (120 ms).
2. Se agacha (180 ms).
3. Actúa.
4. Rebota y las hojas lo alcanzan.
5. Se queda quieto al menos 300 ms. Sin quietud no hay gracia.

Parpadea cada 3 a 6 s, 120 ms. Respira: 1,5 % de alto en 6 s.

## Ropa y objetos

| Lugar | Opciones |
|---|---|
| Cabeza | Gorro, sombrero de paja, corona de flores |
| Cara | Gafas, gafas de sol |
| Cuello | Bufanda, corbatín, medalla |
| Al lado | Taza, regadera, libros |

Una prenda por lugar, máximo dos a la vez. La app tiene además una prenda sorpresa que no se muestra.

## Acompañantes

En la app los acompañantes son otros Brotes en una sala, cada uno con su color y su ropa, unidos por una línea de luz. No hay otras especies: no se inventan.

## En 3D

| Parte | Material |
|---|---|
| Cuerpo | `MeshPhysicalMaterial`, roughness .62, clearcoat 0, sheen .35 del mismo color más claro |
| Aire de silicona | Luz que se cuela en el borde: contorno cálido #FFE9CB a 18 %, más fuerte a contraluz |
| Hojas | Roughness .55, por los dos lados, 0,02 de grosor y nervadura en relieve |
| Ojos y boca | Roughness .25, hundidos 0,01, con un brillo de 3 px |
| Tela | `mat.tela()` del museo, sheen 1 |

El cuerpo se hace girando el perfil 2D (`LatheGeometry`, 64 lados) y aplastando el fondo 4 %. La cara va proyectada sobre la curva, no flotando.

## Personas reales

- Manos o rostro solo de quien dio permiso.
- No se les cambia el cuerpo, la cara ni la ropa.
- Si es actuación, no se presenta como cliente ni como testimonio.
- El celular muestra la pantalla de ejemplo.
- Brote comparte su luz: misma temperatura, misma dirección, sombra sobre la mano.
