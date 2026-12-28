i=$1; v=$(ls parejas/$i-VIDEO*.mp4 nuevos/$i-VIDEO*.mp4 2>/dev/null | head -1); p=$(ls parejas/$i-PORTADA*.jpg nuevos/$i-PORTADA*.jpg 2>/dev/null | head -1)
[ $i = 07 ] || [ $i = 09 ] && v=con-portada/$i.mp4
[ $i = 01 ] || [ $i = 02 ] && p=port/$i-nueva.jpg
ffmpeg -v error -y -i $v -i $p -filter_complex "[0:v][1:v]overlay=enable='lt(t,0.5)',format=yuv420p[v]" -map "[v]" -map 0:a -c:v libx264 -threads 2 -preset veryfast -crf 18 -r 30 -c:a copy -movflags +faststart tiktok-nuevos/$i.mp4 && ffmpeg -v error -y -i tiktok-nuevos/$i.mp4 -vf "select='eq(n,3)+eq(n,30)',scale=170:-1,tile=2x1" -fps_mode vfr -frames:v 1 port/v$i.png
