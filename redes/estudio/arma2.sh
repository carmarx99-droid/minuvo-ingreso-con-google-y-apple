cd /tmp/claude-0/s/051668647228/scratchpad; v=$1; mkdir -p listos; venv/bin/python musica2.py $v
ffmpeg -v error -y -f concat -safe 0 -i vid/$v/l.txt -i vid/$v.wav -filter_complex "[0:v]fps=30,format=yuv420p[v];[1:a]loudnorm=I=-14:TP=-1.5:LRA=7[a]" -map "[v]" -map "[a]" -c:v libx264 -preset fast -threads 2 -crf 15 -profile:v high -r 30 -c:a aac -ar 48000 -b:a 192k -shortest -movflags +faststart listos/$v.mp4
ffmpeg -v error -y -i listos/$v.mp4 -vf "fps=1,scale=216:-1,tile=10x4" -frames:v 1 vid/h$v.png; echo $v $(ffprobe -v error -show_entries format=duration,size -of csv=p=0 listos/$v.mp4)
