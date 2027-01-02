"""Voz en off y tiempos por palabra. Uso: python audio/voz.py   (edge-tts + faster-whisper + ffmpeg)"""
import asyncio, json, os, re, subprocess, sys, unicodedata, difflib
from pathlib import Path
import edge_tts
import numpy as np
from faster_whisper import WhisperModel
R=Path(__file__).resolve().parents[1]; C=R/'.cache'/'voz'; C.mkdir(parents=True,exist_ok=True)
SB=json.loads((R/'storyboard.json').read_text())
def dicho(s):
    for a,b in SB['voz'].get('dicho',{}).items(): s=s.replace(a,b)
    return s
async def habla(e):
    if (C/f"{e['id']}.mp3").exists() and '--otra' not in sys.argv: return
    await edge_tts.Communicate(dicho(e['voz']),SB['voz']['nombre'],rate=SB['voz']['velocidad'],proxy=os.environ.get('HTTPS_PROXY')).save(str(C/f"{e['id']}.mp3"))
async def todo(): await asyncio.gather(*(habla(e) for e in SB['escenas']))
asyncio.run(todo())
n=lambda s:''.join(c for c in unicodedata.normalize('NFD',s.lower()) if c.isalnum())
m=WhisperModel('small',device='cpu',compute_type='int8'); t=0.; out=[]
for e in SB['escenas']:
    w=C/f"{e['id']}.wav"
    # sin los silencios que la voz deja al principio y al final
    f='silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.12,areverse'
    subprocess.run(['ffmpeg','-v','error','-y','-i',C/f"{e['id']}.mp3",'-af',f,'-ar','48000','-ac','1',w],check=True)
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',w]))
    pcm=subprocess.check_output(['ffmpeg','-v','error','-i',w,'-ar','16000','-ac','1','-f','f32le','-'])
    s,_=m.transcribe(np.frombuffer(pcm,np.float32),language='es',word_timestamps=True,initial_prompt='Minuvo, Brote, Notion, Anki, Siri')
    oi=[(n(x.word),x.start,x.end) for g in s for x in g.words if n(x.word)]
    pal=e['voz'].split(); g=[n(p) for p in pal]; T=[None]*len(pal)
    for a,b,k in difflib.SequenceMatcher(None,g,[o[0] for o in oi],autojunk=False).get_matching_blocks():
        for i in range(k): T[a+i]=[oi[b+i][1],oi[b+i][2]]
    ok=sum(x is not None for x in T)
    i=0
    while i<len(T): # lo que se oyó distinto (cifras) se reparte entre sus vecinas
        if T[i] is None:
            j=i
            while j<len(T) and T[j] is None: j+=1
            a=T[i-1][1] if i else 0.; z=T[j][0] if j<len(T) else d; L=[len(p) for p in pal[i:j]]; q=a
            for k in range(i,j): u=q+(z-a)*L[k-i]/sum(L); T[k]=[q,u]; q=u
            i=j
        else: i+=1
    dur=-(-(0.12+d+e['cola'])//.5)*.5  # cada cambio de escena cae en un golpe: 120 por minuto
    m0=e.get('minimo',0)  # la escena conserva su largo si la frase cabe
    if m0 and 0.12+d+0.03<=m0: dur=m0
    elif m0: print('  ojo:',e['id'],'no cabe en',m0,'voz',round(d,2))
    out.append({'id':e['id'],'desde':round(t,4),'dura':round(dur,4),'voz':round(t+.12,4),'vozDura':round(d,3),'palabras':[[p,round(a+.12,3),round(b+.12,3)] for p,(a,b) in zip(pal,T)]})
    print(f"{e['id']:9} {t:6.2f} +{dur:5.2f}  oídas {ok}/{len(pal)}"); t+=dur
(R/'src'/'tiempos.json').write_text(json.dumps({'dura':round(t,4),'escenas':out},ensure_ascii=False,indent=1)); print('total',round(t,2))
