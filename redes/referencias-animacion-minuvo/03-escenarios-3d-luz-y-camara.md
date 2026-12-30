# Escenarios, luz y cámara

Medidas para three.js, con el motor de `redes/museo`. Una unidad es la altura de Brote.

## Seis mundos

| Mundo | Fondo y piso | Para qué |
|---|---|---|
| Estudio infinito claro | Hueso #F4F7F5, piso curvo sin esquina | Mostrar la app |
| Estudio de noche | Carbón #0D1512, reflejo 12 % | Ganchos y saltos |
| Invernadero de noche | Vidrio, materas #C96A45, luna | El mundo propio de Minuvo |
| Escritorio al amanecer | Madera, taza, luz rasante | Historias cotidianas |
| Cuarto de noche | Azul #171C38, lámpara 2700 K | Cansancio, cierre del día |
| Del caos al orden | Papeles y cartón → superficie lisa | Antes y después |

El invernadero es el que nadie más tiene: es el fondo de la app. Se usa en al menos la mitad de los videos.

## Materiales

| Cosa | Roughness | Metal | Extra |
|---|---|---|---|
| Brote y botones (silicona) | .55–.75 | 0 | Sheen .35 |
| Tarjeta mate | .50 | 0 | Bisel de .04, grosor .06 |
| Vidrio esmerilado | .35 | 0 | Transmisión .9, grosor .2, índice 1,45 |
| Vidrio de invernadero | .02 | 0 | Opacidad .06, clearcoat 1 |
| Cerámica | .28 | 0 | Clearcoat 1, su aspereza .08 |
| Papel | .85 | 0 | Pliegues de .01, dos caras |
| Cartón | .95 | 0 | Canto ondulado visible |
| Titanio | .32 | 1 | Cepillado en un sentido |
| Cristal del celular | .05 | 0 | Reflejo máximo 8 % sobre la pantalla |

El reflejo nunca tapa el texto de la pantalla. La pantalla lleva material sin luz: sus colores no cambian.

## Color

| Uso | Color |
|---|---|
| Bloques de la app | Menta #C4E9CB, miel #FFD9A6, cielo #CBE6F4 |
| Bosque para botones | #17694A |
| Pila | Baja #C0703C, media #A87814, alta #2F855A |
| Tinta | #12211B |

Un color manda por video y otro acompaña. La pila es lo único que cambia de color por sí sola: así se nota.

## Tres luces

| Luz | Dónde | Intensidad | Color |
|---|---|---|---|
| Principal | 45° a un lado, 40° arriba, a 8 unidades | 210 (foco, penumbra .75) | #FFF1DC |
| Relleno | Lado contrario, baja | 25 % de la principal | #DCEBFF |
| Borde | Detrás, 150°, alta | 60–90 % | Miel de día, #BFE3FF de noche |

- Sombra: mapa de 2048, `normalBias` .02, borde suave.
- Sombra de contacto: mancha bajo el objeto, 28 % de opacidad apoyado y 8 % en el aire. Sin ella todo flota.
- Entorno a .5 para los brillos.

## Ángulos

| Plano | Lente (grados) | Altura | Para |
|---|---|---|---|
| Macro de ojos o botón | 18° | A la altura del objeto | Intriga |
| Normal | 28° | 1,2 | Contar |
| Contrapicado | 35° | .2, mirando 18° arriba | Volver heroico lo pequeño |
| Cenital | 24° | 6, recto hacia abajo | El día despejado |
| Hombro de Brote | 40° | 1,3 | Ver lo que Brote ve |

## Movimientos

- **Empujón de gancho:** 28° → 22° y 1,2 unidades adelante en 260 ms.
- **Órbita lenta:** 24° en 3 s, `mueve`.
- **Giro de 180°:** 600 ms con látigo en el centro; la cara trasera ya es la escena siguiente.
- **Vértigo:** la cámara avanza de 9 a 4 mientras el lente abre de 18° a 42°, 900 ms. Una vez por video.
- **Respirar:** ±.01 a 0,2 Hz en planos quietos, para que no parezca foto.

## Desenfoque de fondo

`enfoque` del motor: abertura 1,5 normal, 2,5 en macro. El foco cambia de sitio en 350 a 450 ms y siempre hacia lo que se nombra. Si hay texto de la app en cuadro, abertura máxima .6.
