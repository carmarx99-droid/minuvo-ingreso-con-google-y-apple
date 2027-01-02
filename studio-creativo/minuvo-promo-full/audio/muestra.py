"""Voz, música y efectos de la muestra de 14 s → public/muestra/audio.wav. Usa los instrumentos de mezcla.py."""
import asyncio, os, subprocess, wave
from pathlib import Path
import edge_tts, numpy as np
from faster_whisper import WhisperModel
R=Path(__file__).resolve().parents[1]; C=R/'.cache/muestra'; D=14.0
src=(R/'audio/mezcla.py').read_text()
cab=src[:src.index('# ---- música')].replace("TI=json.loads((R/'src/tiempos.json').read_text()); E={e['id']:e for e in TI['escenas']}; D=TI['dura']; ",'D=14.0; ')
exec(cab)
exec(src[src.index('def brinco('):src.index("for t,son,nota in M['sonidos']")])
# ---- voz: cada frase en su momento
FRASES=[(.15,'La procrastinación empuja.'),(3.55,'Y la pereza te atrapa.'),(6.05,'Brote salta. Vive en Minúvo.'),(8.75,'Hoy, lo que no te cabe, pasa para mañana.'),(11.75,'Y lo importante, se queda.')]
async def habla(): await asyncio.gather(*(edge_tts.Communicate(t,'es-CO-GonzaloNeural',rate='+8%',proxy=os.environ.get('HTTPS_PROXY')).save(str(C/f'f{i}.mp3')) for i,(_,t) in enumerate(FRASES)))
asyncio.run(habla())
pcm=lambda p,sr:np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-af','silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.08,areverse','-ar',str(sr),'-ac','1','-f','f32le','-']),np.float32)
m=WhisperModel('small',device='cpu',compute_type='int8'); v=np.zeros((N+SR*5,2))
for i,(t,txt) in enumerate(FRASES):
    x=pcm(C/f'f{i}.mp3',SR); a=int(t*SR); v[a:a+len(x)]+=x[:,None]
    s,_=m.transcribe(pcm(C/f'f{i}.mp3',16000),language='es'); sig=FRASES[i+1][0] if i+1<len(FRASES) else D
    print(f'{t:5.2f}–{t+len(x)/SR:5.2f} (límite {sig}) oído: {"".join(g.text for g in s).strip()}')
# ---- música alegre
b=.5; s=b/4; PROG=[[60,64,67,71],[55,59,62,67],[57,60,64,67],[65,69,72,76]]
MEL=[(0,79),(3,76),(6,79),(8,84),(11,83),(14,79),(16,81),(19,79),(22,76),(24,79),(28,74)]
for n in range(int((D-.6)/s)):
    t=n*s; k=n%16; ac=PROG[(n//16)%4]
    if k%4==0: put('bat',t,bombo(),.75)
    if k%8==4: put('bat',t,palma(),.4)
    put('bat',t,plato(),.06 if k%4 else .03,.25)
    if k in(0,3,6,8,11,14): put('bajo',t,bajo(ac[0]-24 if ac[0]>58 else ac[0]-12,s*1.8),.45)
    if k in(0,3,6,10,12): put('mus',t,acorde(list(ac),s*2.2,3000 if t<8.4 else 4600),.55)
    for q,x in MEL:
        if q==n%32: put('mus',t,marimba(x),.3,.12)
put('efx',D-.55,campana(84),.4)
# ---- efectos, en los mismos segundos que la animación de blender/muestra.py
for t in(.25,.95,1.75,5.35,6.25,7.35): put('efx',t,brinco(),.34)
for t in(.70,1.40,2.50,6.10,6.85): put('efx',t,cae(),.55)
for t in(1.2,1.55,1.9,2.35): put('efx',t,golpe(),.4)
put('efx',3.0,pop(76),.4); put('efx',3.6,aire(.4),.45); put('efx',4.15,aire(.8),.4); put('efx',5.3,pop(84),.5)
put('efx',7.55,aire(.6),.6); put('efx',8.4,golpe(),.5); put('efx',8.4,crash(),.2); sube(7.4,1.0)
for i in range(5): put('efx',8.62+i*.11,pop(72+i*2),.35)
for i in range(4): t=8.45+1.35+i; put('efx',t-.02,clic(),.7); put('efx',t+.05,aire(.3),.35); put('efx',t+.62,pop(74+i*3),.45)
def guarda(n,x):
    x=np.clip(x[:N],-1,1); w=wave.open(str(C/n),'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
mus=bus['bat']*.72+bus['bajo']*.5+fil(bus['mus'],'highpass',140)*1.1; mus=fil(mus,'highpass',36); mus/=np.percentile(np.abs(mus[:N]),99.8)
guarda('musica.wav',np.tanh(mus*1.05)*.8); guarda('efectos.wav',np.tanh(bus['efx']*.75)); guarda('voz.wav',v*.9)
VOZ='highpass=f=80,equalizer=f=3200:t=q:w=1:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2,loudnorm=I=-16:TP=-2:LRA=7,aresample=48000'
F=f'[2:a]{VOZ},asplit=2[v][k];[0:a]volume=0.62[m];[m][k]sidechaincompress=threshold=0.05:ratio=4:attack=12:release=260,asplit=2[md][medir];[md][1:a][v]amix=inputs=3:normalize=0:weights=1 .6 1.25,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[a]'
subprocess.run(['ffmpeg','-v','error','-y',*sum((['-i',str(C/n)] for n in('musica.wav','efectos.wav','voz.wav')),[]),'-filter_complex',F,'-map','[a]','-t',str(D),str(R/'public/muestra/audio.wav'),'-map','[medir]','-t',str(D),str(C/'md.wav')],check=True)
def lee(p):
    w=wave.open(str(p)); return np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float).reshape(-1,w.getnchannels()).mean(1)/32768
vz=subprocess.run(['ffmpeg','-v','error','-y','-i',str(C/'voz.wav'),'-af',VOZ+',volume=1.25',str(C/'vz.wav')],check=True)
a,bb=lee(C/'vz.wav'),lee(C/'md.wav'); h=4800; n=min(len(a),len(bb))//h
db=lambda x:20*np.log10(np.sqrt((x[:n*h].reshape(n,h)**2).mean(1))+1e-9); dv,dm=db(a),db(bb)
print('voz - música al hablar:',round(float(np.median((dv-dm)[dv>-30])),1),'dB')
