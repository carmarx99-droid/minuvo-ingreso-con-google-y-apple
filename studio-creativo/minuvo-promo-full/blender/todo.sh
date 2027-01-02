#!/bin/bash
# Todos los cuadros 3D, de lo que más se ve a lo que menos. Uso: PY=python blender/todo.sh   (salta lo que ya está)
cd "$(dirname "$0")/.."; PY=${PY:-python3}
saca() { [ -f "$1.ok" ] && return; "$PY" blender/brote.py "$2" "$3" - "$4" >/dev/null 2>&1 && touch "$1.ok" && echo "$2 $(date +%T)"; }
saca public/brote/campeon campeon 640 16
for i in headband moon lantern laurel mask telescope gold wings trophy; do saca public/premios/$i premio:$i 340 12; done
for a in cansado duerme; do saca public/brote/$a $a 480 14; done
for a in sky lilac rose; do saca public/brote/$a $a 440 14; done
saca public/brote/saluda saluda 560 16; saca public/brote/giro giro 640 16
