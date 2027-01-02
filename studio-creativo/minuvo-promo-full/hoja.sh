#!/bin/bash
# Hoja de contactos: ./hoja.sh salida.png 60 400 …
o=$1; shift; i=(); for f in "$@"; do i+=(-i out/fotos/$(printf %04d $f).png); done; n=$#; c=$(( n<6?n:6 ))
ffmpeg -v error -y "${i[@]}" -filter_complex "$(for k in $(seq 0 $((n-1))); do echo -n "[$k]scale=330:-1,setsar=1[a$k];"; done)$(for k in $(seq 0 $((n-1))); do echo -n "[a$k]"; done)xstack=inputs=$n:layout=$(for k in $(seq 0 $((n-1))); do echo -n "$([ $k -gt 0 ] && echo '|')$((k%c*336))_$((k/c*592))"; done):fill=white" -frames:v 1 "$o"
