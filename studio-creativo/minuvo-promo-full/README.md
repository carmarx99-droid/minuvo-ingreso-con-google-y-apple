# Comercial completo de Minuvo

Vertical 1080 × 1920, 60 cuadros por segundo, 84.5 segundos. No toca la app: solo la graba.

1. `storyboard.json`: guion y tiempos.
2. `python audio/voz.py`: voz (`es-CO-GonzaloNeural`) y tiempo de cada palabra.
3. `node captura/uno.ts …`, `dos.ts`, `tres.ts`: graban la app real, en local. Luego cada clip pasa a cuadros `public/app/<clip>/NNN.jpg`.
4. `python blender/telefono.py` y `blender/todo.sh`: el teléfono, Brote y los 9 premios en 3D.
5. `python audio/mezcla.py`: música original, efectos y mezcla a −14 LUFS.
6. `npm install`, `node foto.mjs 60 400` (fotos de control) y `./final.sh` (video).

La música y los efectos se generan aquí; la lluvia, las olas y el río son los de la app. Los nombres de la sala son de ejemplo.
Python pide `bpy`, `numpy`, `scipy`, `edge-tts` y `faster-whisper`.
