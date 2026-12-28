#!/bin/bash
# une.sh ID [sufijo]: sonido + video final listo para redes
set -e; i=$1; s=$2; ../venv/bin/python suena.py ${i%%-*} $( [[ $i == *-* ]] && echo --perfil ${i#*-} )
mkdir -p final; ffmpeg -v error -y -i salida/$i-mudo.mp4 -i salida/$i.wav -c:v copy -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart final/museo-$i.mp4
