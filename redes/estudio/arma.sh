cd /tmp/claude-0/s/051668647228/scratchpad; v=$1; mkdir -p listos; venv/bin/python musica.py $v
X=""; M="[1:a]loudnorm=I=-15:TP=-1.5[a]"; [ $v = 4 ] && X="-stream_loop -1 -i estudio/rain.m4a" && M="[1:a]volume=.7[m];[2:a]volume=1.1[r];[m][r]amix=2:duration=first:normalize=0,loudnorm=I=-15:TP=-1.5[a]"
ffmpeg -v error -y -f concat -safe 0 -i vid/$v/l.txt -i vid/$v.wav $X -filter_complex "[0:v]fps=30,format=yuv420p[v];$M" -map "[v]" -map "[a]" -c:v libx264 -preset fast -threads 2 -crf 17 -profile:v high -r 30 -c:a aac -ar 48000 -b:a 192k -shortest -movflags +faststart listos/$v.mp4
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 listos/$v.mp4); ffmpeg -v error -y -i listos/$v.mp4 -vf "fps=8/$d,scale=300:-1,tile=8x1" -frames:v 1 vid/h$v.png; echo $v $d
