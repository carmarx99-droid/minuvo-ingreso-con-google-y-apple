"""Voz en off y tiempos por palabra. Uso: python audio/voz.py   (edge-tts + faster-whisper + ffmpeg)
Las escenas 3D duran lo fijado; las demás, lo que pida la frase."""
import asyncio, difflib, hashlib, json, math, os, subprocess, unicodedata
from pathlib import Path
import edge_tts
import numpy as np
from faster_whisper import WhisperModel
R=Path(__file__).resolve().parents[1]; C=R/'.cache'/'voz'; C.mkdir(parents=True,exist_ok=True)
SB=json.loads((R/'storyboard.json').read_text())
def dicho(s):
    for a,b in SB['voz']['dicho'].items(): s=s.replace(a,b)
    return s
def mp3(e): return C/f"{e['id']}-{hashlib.sha1((dicho(e['voz'])+SB['voz']['velocidad']).encode()).hexdigest()[:8]}.mp3"
async def habla(e):
    if mp3(e).exists(): return
    await edge_tts.Communicate(dicho(e['voz']),SB['voz']['nombre'],rate=SB['voz']['velocidad'],proxy=os.environ.get('HTTPS_PROXY')).save(str(mp3(e)))
async def todo(): await asyncio.gather(*(habla(e) for e in SB['escenas']))
asyncio.run(todo())
n=lambda s:''.join(c for c in unicodedata.normalize('NFD',s.lower()) if c.isalnum())
m=WhisperModel('small',device='cpu',compute_type='int8'); t=0.; out=[]
for e in SB['escenas']:
    w=C/f"{e['id']}.wav"; q='silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.06,areverse'
    subprocess.run(['ffmpeg','-v','error','-y','-i',mp3(e),'-af',f'{q},{q}','-ar','48000','-ac','1',w],check=True)
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',w]))
    ini=.1 if e.get('fija') else .3
    dura=e['dura'] if e.get('fija') else max(e['dura'],math.ceil((d+ini+.45)*5)/5)
    pcm=subprocess.check_output(['ffmpeg','-v','error','-i',w,'-ar','16000','-ac','1','-f','f32le','-'])
    s,_=m.transcribe(np.frombuffer(pcm,np.float32),language='es',word_timestamps=True,initial_prompt='Minuvo, Brote, Notion, Anki, Siri')
    s=list(s); oi=[(n(x.word),x.start,x.end) for g in s for x in g.words if n(x.word)]
    pal=e['voz'].split(); g=[n(p) for p in pal]; T=[None]*len(pal)
    for a,b,k in difflib.SequenceMatcher(None,g,[o[0] for o in oi],autojunk=False).get_matching_blocks():
        for i in range(k): T[a+i]=[oi[b+i][1],oi[b+i][2]]
    i=0
    while i<len(T): # lo que se oyó distinto se reparte entre sus vecinas
        if T[i] is None:
            j=i
            while j<len(T) and T[j] is None: j+=1
            a=T[i-1][1] if i else 0.; z=T[j][0] if j<len(T) else d; L=[len(p) for p in pal[i:j]]; u=a
            for k in range(i,j): v=u+(z-a)*L[k-i]/sum(L); T[k]=[u,v]; u=v
            i=j
        else: i+=1
    out.append({'id':e['id'],'desde':round(t,4),'dura':dura,'voz':round(t+ini,4),'vozDura':round(d,3),'palabras':[[p,round(a+ini,3),round(b+ini,3)] for p,(a,b) in zip(pal,T)]})
    print(f"{e['id']:9} {t:6.2f} +{dura:5.2f} voz {d:5.2f}{'  NO CABE' if d+ini>dura else ''}  | {' '.join(x.text.strip() for x in s)}"); t=round(t+dura,4)
(R/'src'/'tiempos.json').write_text(json.dumps({'dura':t,'escenas':out},ensure_ascii=False,indent=1)); print('total',t)
