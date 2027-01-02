#!/bin/bash
# Video final por tramos, para poder seguir si se corta. Uso: ./final.sh [cuadros por tramo]
set -e; cd "$(dirname "$0")"; N=6702; P=${1:-390}; mkdir -p out/t
[ -d out/web ] || npx remotion bundle src/video.tsx --out-dir out/web >/dev/null
for ((a=0;a<N;a+=P)); do b=$((a+P-1)); [ $b -ge $N ] && b=$((N-1)); o=out/t/$(printf %04d $a).mp4
  [ -f $o.ok ] || { npx remotion render out/web MinuvoPromo $o --frames=$a-$b --muted --concurrency=${C:-4} --timeout=120000 --log=error; touch $o.ok; echo "$b $(date +%T)"; }
done
for f in out/t/*.mp4; do echo "file '$PWD/$f'"; done > out/t/l.txt
ffmpeg -v error -y -f concat -safe 0 -i out/t/l.txt -i public/audio/maestra.wav -map 0:v -map 1:a -vf scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p -c:v libx264 -preset medium -crf 19 -maxrate 12M -bufsize 24M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 256k -ar 48000 -t 111.7 -movflags +faststart minuvo-promo-full.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt,nb_frames:format=duration,size -of compact minuvo-promo-full.mp4
