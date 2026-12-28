# El Museo: motor de videos 3D + 2D

Hace los videos verticales de Minuvo (los 14 de la semana del 29 de diciembre de 2026 y los que siguen). No forma parte de la app: no se publica ni cambia nada de ella.

1. `node clips-a.ts nombre` (también `clips-b.ts` y `clips-c.ts`) graban la app real (hay que servir `dist` en el puerto 4311).
2. `npm install` aquí instala three.js solo para esta carpeta. `bash arma.sh` arma el motor.
3. `python3 -m http.server 4322` y `node render.mjs 01` hacen el video sin sonido. `--hoja 14` da una hoja de prueba y `--perfil alarma|guiada|silencio|aire` cambia la velocidad. `--final` rehace solo el cierre de un video que ya está en `salida/` y lo deja en `-arriba-mudo.mp4`.
4. `bash une.sh 01` crea música y efectos y los une al video.
   Regla: cada video lleva portada y música propias, acordes a su mensaje, y ninguna se repite. `pistas.py` tiene una composición distinta por video (estilo, melodía e instrumentos); para un video nuevo se agrega otra. `mide-parecido.py` compara todas las pistas entre sí: ningún par debe pasar de 0.5.
   La portada es el primer cuadro: usa un color de sala y un objeto que no haya usado otro video (colores en `motor.ts`).
5. `python voz.py 01 grabacion.m4a` pone una voz grabada: recorta silencios, limpia y sincroniza, sin acelerarla.

`src/v-a.ts`, `src/v-b.ts` y `src/v-c.ts` tienen los guiones visuales; `plan/datos.py`, los textos para publicar.
Las rutas de `cap.ts`, `clips-b.ts` y `arma.sh` apuntan a la carpeta donde se trabajó: cámbialas si lo mueves.
