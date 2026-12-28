# hoja de contacto: hoja.sh salida clip...  (4 cuadros por clip)
o=$1; shift; rm -rf h; mkdir h; k=0; for c in "$@"; do n=$(ls clips/$c/*.jpg | wc -l); for i in 1 2 3 4; do j=$(( (n-1)*i/4 )); ffmpeg -v error -y -i clips/$c/$(printf %04d $j).jpg -vf scale=240:-1 h/$(printf %03d $k).jpg; k=$((k+1)); done; done
ffmpeg -v error -y -i h/%03d.jpg -vf "tile=8x$(( (k+7)/8 )):padding=6" -frames:v 1 $o
