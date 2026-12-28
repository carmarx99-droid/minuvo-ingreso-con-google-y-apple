# bash termina.sh ID: canción + efectos + video final en listo/
set -e; cd "$(dirname "$0")"; i=$1; v=salida/$i-portada-mudo.mp4; [ -f $v ] || v=salida/$i-mudo.mp4
../venv/bin/python suena.py $i; ffmpeg -v error -y -i $v -i salida/$i.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart listo/museo-$i.mp4
ffmpeg -hide_banner -i listo/museo-$i.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E " I:|Peak:" | tail -2 | tr '\n' ' '; ffprobe -v error -show_entries format=duration -of csv=p=0 listo/museo-$i.mp4
