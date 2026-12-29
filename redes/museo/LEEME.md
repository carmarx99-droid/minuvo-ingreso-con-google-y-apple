# El Museo: motor de videos 3D + 2D

Hace los videos verticales de Minuvo (los 14 de la semana del 29 de diciembre de 2026 y los que siguen). No forma parte de la app: no se publica ni cambia nada de ella.

1. `node clips-a.ts nombre` (también `clips-b.ts` y `clips-c.ts`) graban la app real (hay que servir `dist` en el puerto 4311).
2. `npm install` aquí instala three.js solo para esta carpeta. `bash arma.sh` arma el motor.
3. `python3 -m http.server 4322` y `node render.mjs 01` hacen el video sin sonido. `--hoja 14` da una hoja de prueba y `--perfil alarma|guiada|silencio|aire` cambia la velocidad. `--final` rehace solo el cierre de un video que ya está en `salida/` y lo deja en `-arriba-mudo.mp4`.
4. `bash une.sh 01` crea música y efectos y los une al video.
   Regla: cada video lleva portada y música propias, acordes a su mensaje, y ninguna se repite.
   **Música:** `banda.py` tiene una canción por video, cada una de un género distinto, tocada con instrumentos reales grabados (FluidR3 GM, licencia MIT: `apt-get install fluidsynth fluid-soundfont-gm` y `pip install mido`). Tiene que motivar desde el primer segundo. `mide-parecido.py` las compara: ningún par debe pasar de 0.5. `pistas.py` es la versión anterior, hecha con sonidos sintéticos; ya no se usa.
   **Portada:** es el primer cuadro. En `src/portadas.ts` se elige a Brote grande delante de la pieza, unas veces con ropa (accesorios reales de la app, menos la capa, que es sorpresa) y otras con otra planta. `node render.mjs 01 --inicio` rehace solo el primer segundo y `bash termina.sh 01` une canción, efectos y video.
5. `python voz.py 01 grabacion.m4a` pone una voz grabada: recorta silencios, limpia y sincroniza, sin acelerarla.

`src/v-a.ts`, `src/v-b.ts` y `src/v-c.ts` tienen los guiones visuales; `plan/datos.py`, los textos para publicar.
Las rutas de `cap.ts`, `clips-b.ts` y `arma.sh` apuntan a la carpeta donde se trabajó: cámbialas si lo mueves.

**Videos viejos (01 a 13):** su canción está en `banda2.py` (id = 20 + número). `python banda2.py` calcula el ritmo según los cortes, `python suena.py 21` hace el audio y `mide-parecido-todos.py` compara las 28 canciones. Sus archivos y textos finales están en `plan/viejos-otra-vez.json`.

## Textura y calidad (pedido del 29 de diciembre de 2026)

Todo video nuevo lleva texturas, y cada tanda tiene que verse mejor que la anterior. Los ya aprobados se dejan como están: su número está en `LISOS` (`src/base.ts`).

- `src/textura.ts` hace las texturas con código propio, sin imágenes de nadie: yeso (paredes), mármol (piso), terrazo (pedestales), tela (sofá, cuerdas) y latón cepillado. Un material la lleva si tiene `userData.tx`. Un objeto nuevo debe salir ya con la suya.
- Las texturas no pueden quitarle lectura al título ni a la pantalla del teléfono.
- Primeros con textura: 04 «Tu energía» y 24 «Sin energía», grabados otra vez con la batería nueva (`clips-f.ts`, `cap2.ts`; `mano` guarda el dedo que arrastra y `manoArrastra` lo dibuja).
- Antes de cada tanda: grabar la app actual, comparar una hoja de prueba con el último video y anotar aquí qué mejoró.
- Siguiente paso: hacer un video de prueba con Blender en una sesión nueva (esta configuración ya lo instala) y compararlo. Solo se cambia de motor si se nota la mejora y la persona lo aprueba.
