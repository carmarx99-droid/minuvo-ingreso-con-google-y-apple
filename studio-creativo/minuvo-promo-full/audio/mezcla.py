"""Música original, efectos, ambiente real de la app y voz → public/audio/maestra.wav. Uso: python audio/mezcla.py (después de voz.py)"""
import json, subprocess, wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
R=Path(__file__).resolve().parents[1]; APP=R/'../../public/audio'; C=R/'.cache/mezcla'; C.mkdir(parents=True,exist_ok=True)
TI=json.loads((R/'src/tiempos.json').read_text()); E={e['id']:e for e in TI['escenas']}; D=TI['dura']; SR=48000; N=int(SR*D); rng=np.random.default_rng(7)
ini=lambda i:E[i]['desde']; fin=lambda i:E[i]['desde']+E[i]['dura']; pal=lambda i,k:E[i]['desde']+E[i]['palabras'][k][1]
T=lambda d:np.arange(int(SR*d))/SR; f=lambda n:440*2**((n-69)/12)
bus={k:np.zeros((N+SR*5,2)) for k in('bat','bajo','mus','efx','amb')}
def put(b,t,s,g=1,pan=0):
    i=int(round(t*SR))
    if i<0: s=s[-i:]; i=0
    s=s[:max(0,len(bus[b])-i)]
    if s.ndim==1: s=np.stack([s*np.sqrt((1-pan)/2),s*np.sqrt((1+pan)/2)],1)*1.414
    bus[b][i:i+len(s)]+=s*g
fil=lambda x,t,c,o=2:sosfilt(butter(o,c,t,fs=SR,output='sos'),x,axis=0)
adsr=lambda t,d,a=.005,r=.05:np.minimum(1,t/a)*np.clip((d-t)/r,0,1)
ruido=lambda t:rng.standard_normal(len(t))
def saw(q,t,ph=0): k=np.arange(1,min(32,int(14000/q))+1)[:,None]; return (np.sin(2*np.pi*k*(q*t+ph))/k).sum(0)*.6
def bombo(d=.32,p=52): t=T(d); return np.tanh(2.1*np.sin(2*np.pi*(p*t+6.5*(1-np.exp(-t*42))))*np.exp(-t*9))+ruido(t)*np.exp(-t*600)*.2
def palma(): t=T(.24); e=sum(np.exp(-np.maximum(0,t-o)*(190 if i<3 else 24))*(t>=o) for i,o in enumerate((0,.011,.022,.031))); return fil(ruido(t)*e,'bandpass',[900,5200])*.8
def plato(d=.05,k=70): t=T(d); return fil(ruido(t),'highpass',7500)*np.exp(-t*k)
def crash(): t=T(1.9); return fil(rng.standard_normal((len(t),2)),'highpass',4200)*np.exp(-t*2.6)[:,None]
def acorde(ns,d,fc=3600):
    t=T(d); o=np.zeros((len(t),2))
    for n in ns:
        for j,x in enumerate((-.09,0,.1)): s=saw(f(n+x),t,rng.random()); p=(j-1)*.6; o[:,0]+=s*(1-p)/2; o[:,1]+=s*(1+p)/2
    return fil(o,'lowpass',fc)*adsr(t,d,.006,.05)[:,None]*np.exp(-t*3.2)[:,None]/len(ns)
def bajo(n,d): t=T(d); return np.tanh(2*(np.sin(2*np.pi*f(n)*t)+.3*saw(f(n),t)))*adsr(t,d,.004,.03)*np.exp(-t*1.6)*.75
def marimba(n,d=.5): t=T(d); q=f(n); return (np.sin(2*np.pi*q*t)*np.exp(-t*7)+.45*np.sin(8*np.pi*q*t)*np.exp(-t*26)+.15*np.sin(2*np.pi*q*9.2*t)*np.exp(-t*60))*np.minimum(1,t*900)
# efectos
def pop(n=76): t=T(.11); q=f(n)*(1+.9*np.exp(-t*70)); return np.sin(2*np.pi*np.cumsum(q)/SR)*np.exp(-t*38)
def clic(): t=T(.03); return fil(ruido(t),'bandpass',[1800,6000])*np.exp(-t*260)*.9+np.sin(2*np.pi*190*t)*np.exp(-t*150)
def aire(d=.38,sube=True): t=T(d); k=t/d; x=ruido(t); a=fil(x,'bandpass',[500,2200]); b=fil(x,'bandpass',[2200,8000]); m=k if sube else 1-k; return (a*(1-m)+b*m)*np.sin(np.pi*k)**1.6*.8
def golpe(): t=T(.55); return np.tanh(2.4*np.sin(2*np.pi*(46*t+5*(1-np.exp(-t*30))))*np.exp(-t*7))+fil(ruido(t),'lowpass',1400)*np.exp(-t*26)*.7
def campana(n=84): t=T(1.6); q=f(n); return sum(a*np.sin(2*np.pi*q*m*t)*np.exp(-t*k) for a,m,k in((1,1,3),(.5,2.01,5),(.25,3.02,8),(.12,5.4,14)))*.5*np.minimum(1,t*400)
def sube(t0,d): t=T(d); k=t/d; put('efx',t0,fil(ruido(t),'bandpass',[1500,9000])*k**2.4*.3)
# ---- música: 120 por minuto, cuatro acordes
b=.5; s=b/4; PROG=[[60,64,67,71],[57,60,64,67],[65,69,72,76],[55,59,62,67]]; MENOR=[[57,60,64,69],[57,60,64,69],[53,57,60,65],[52,56,59,64]]
MEL=[(0,79),(3,76),(6,79),(8,84),(11,83),(14,79),(16,76),(19,79),(22,81),(24,79),(28,76),(32,81),(35,84),(38,81),(40,79),(44,76),(48,74),(51,79),(54,83),(56,81),(60,79)]
#        bombo palma plato bajo acorde melodía filtro
PLAN={'gancho':(0,0,.5,0,0,0,900),'brote':(1,1,1,1,1,1,3800),'pila':(1,1,1,1,1,0,3200),'minimo':(1,.6,1,1,.8,1,2600),'enfoque':(0,0,.3,.5,.5,.5,1100),'salas':(1,1,1,1,1,1,4200),'crecer':(1,1,1,1,1,0,3800),'progreso':(.6,.4,1,.8,1,1,4400),'estricto':(1,0,.6,1,0,0,1200),'ademas':(1,1,1,1,1,1,5200),'conecta':(1,1,1,1,.8,0,3000),'planes':(1,1,1,1,1,1,3600),'cierre':(1,1,1,1,1,1,4200)}
premio=pal('estricto',len(E['estricto']['palabras'])-1); FINAL=fin('cierre')-1.5; pump=[]
for n in range(int(FINAL/s)):
    t=n*s; i=next(e['id'] for e in TI['escenas'] if t<e['desde']+e['dura']-1e-6); K,P,H,B,A,M,fc=PLAN[i]; k=n%16; c=(n//16)%4; estalla=i=='estricto' and t>=premio
    if estalla: K,P,H,B,A,M,fc=1,1,1,1,1,1,5200
    ac=MENOR[c] if i in('gancho','estricto') and not estalla else PROG[c]
    if i=='gancho':
        if k%4==0: put('bat',t,clic(),.5); put('bajo',t,bajo(33,.3),.32)
        if k%8==0: put('mus',t,acorde([45,52,57],.9,700),.5)
        continue
    if K and k%4==0: put('bat',t,bombo(),.92*K); pump.append(t)
    if P and k%8==4: put('bat',t,palma(),.58*P)
    if i=='ademas' and k%2==0: put('bat',t,palma(),.25,.3)
    if H: put('bat',t,plato(.11,30) if k%4==2 else plato(),(.26 if k%4==2 else .09)*H,.25)
    if B and k in(0,3,6,8,11,14): put('bajo',t,bajo(ac[0]-24 if ac[0]>58 else ac[0]-12,s*1.8),.5*B)
    if A and k in(0,3,6,10,12): put('mus',t,acorde([x for x in ac],s*2.2,fc),.62*A)
    if M:
        for q,x in MEL:
            if q==n%64: put('mus',t,marimba(x),.34*M,.12); put('mus',t,marimba(x+12,.3),.1*M,-.3)
for i in('brote','salas','ademas','cierre'): put('efx',ini(i),crash(),.2)
put('efx',premio,crash(),.34); sube(premio-1.5,1.5); sube(ini('brote')-1,1); sube(ini('ademas')-.5,.5)
put('bat',FINAL,bombo(.6,46)); put('bat',FINAL,palma(),.6); put('efx',FINAL,crash(),.25)
for x in(48,60,64,67,72,79): put('mus',FINAL,marimba(x,1.4),.3)
g=np.ones(N+SR*5)
for p in pump: a=int(p*SR); L=int(.4*SR); g[a:a+L]=np.minimum(g[a:a+L],1-.42*np.exp(-np.arange(L)/SR*9))
bus['mus']*=g[:,None]; bus['bajo']*=g[:,None]
# ---- efectos, atados a las palabras: los mismos momentos que mira la composición
for e in TI['escenas'][1:]: put('efx',e['desde']-.2,aire(.42),.42)
put('efx',pal('gancho',2),golpe(),.9); put('efx',pal('gancho',5),pop(60),.4); put('efx',pal('gancho',4),aire(.5,False),.4); put('efx',pal('gancho',10),golpe(),1.)
put('efx',pal('brote',3)-.1,aire(.35),.5); put('efx',pal('brote',3)+.35,golpe(),.35); put('efx',pal('brote',3),pop(72),.5)
for k in(7,9,10): put('efx',pal('brote',k),pop(76+k),.35)
put('efx',pal('brote',13),aire(.5),.55); put('efx',pal('brote',16),golpe(),.5)
for j in range(4): put('efx',pal('pila',5)+.35+j*.5,aire(.22),.3,(-.3+.25*j)); put('efx',pal('pila',5)+.58+j*.5,clic(),.75); put('efx',pal('pila',5)+.58+j*.5,pop(67+j*2),.3)
put('efx',pal('pila',18),golpe(),.7)
put('efx',pal('minimo',3),golpe(),.5); put('efx',pal('minimo',5)+.1,clic(),.9); put('efx',pal('minimo',8),campana(84),.45); put('efx',pal('minimo',8),pop(79),.5); put('efx',pal('minimo',13),aire(.6,False),.35); put('efx',pal('minimo',18),golpe(),.45)
for j in range(6): put('efx',pal('enfoque',2)+j*.2,clic(),.7); put('efx',pal('enfoque',2)+j*.2,pop(67+2*j),.22)
put('efx',fin('enfoque')-.75,campana(79),.4)
for j,k in enumerate((3,5,9)): put('efx',pal('salas',k),pop(72+4*j),.5,(-.4,.4,0)[j])
put('efx',pal('salas',13),campana(86),.28)
for k in(0,3,7): put('efx',pal('crecer',k),aire(.26),.35); put('efx',pal('crecer',k)+.12,pop(72+k),.35)
for j in range(5): put('efx',pal('crecer',15)+j*.09,pop(76+[0,4,7,12,16][j]),.3,-.4+.2*j)
for j in range(14): put('efx',pal('progreso',7)+j*.07,pop(60+2*j),.13,-.6+.09*j)
for k in(6,7,8,10): put('efx',pal('estricto',k),golpe(),.75)
put('efx',pal('estricto',14),clic(),1.); put('efx',premio,golpe(),1.1)
for j in range(6): put('efx',premio+j*.08,pop(72+[0,4,7,7,4,12][j]),.34,(-.6,-.4,-.15,.15,.4,.6)[j]); put('efx',premio+j*.08,clic(),.5)
cum=pal('estricto',10)+.33
for j in range(8): put('efx',cum+.1+j*.075,clic(),.55); put('efx',cum+.1+j*.075,pop(64+2*j),.18)
put('efx',cum+.72,campana(86),.3)
put('efx',premio+.25,campana(91),.3)
for j in range(12): put('efx',ini('ademas')+.5+j*.2,clic(),.6)
for j,k in enumerate((4,5,6,8)): put('efx',pal('conecta',k),clic(),.9); put('efx',pal('conecta',k),pop(70+3*j),.35)
put('efx',pal('conecta',9),aire(.3),.4); put('efx',pal('conecta',12),golpe(),.6); put('efx',pal('conecta',14),clic(),1.)
put('efx',pal('planes',0),pop(72),.42)
plus=pal('planes',2)-.1
for j in range(3): put('efx',plus+j*.07,aire(.22),.3); put('efx',plus+.1+j*.07,pop(72+4*j),.42); put('efx',plus+.1+j*.07,clic(),.6)
put('efx',pal('planes',17),campana(84),.28); put('efx',pal('cierre',0),pop(74),.4); put('efx',pal('cierre',4),clic(),1.); put('efx',pal('cierre',5),campana(88),.35)
# ---- lluvia, olas y río de la app, uno tras otro
def app(n,t,d,g):
    x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-ss','6','-t',str(d+.1),'-i',APP/f'{n}.m4a','-ar',str(SR),'-ac','2','-f','f32le','-']),np.float32).reshape(-1,2)[:int(d*SR)].copy()
    x/=np.sqrt((x**2).mean())+1e-9; r=int(.14*SR); x[:r]*=np.linspace(0,1,r)[:,None]; x[-r:]*=np.linspace(1,0,r)[:,None]; put('amb',t,x*.11,g)
q=[pal('enfoque',k) for k in(8,9,11)]; app('rain',ini('enfoque')+.3,q[1]-ini('enfoque')-.2,1.0); app('waves',q[1]-.1,.62,1.5); app('river',q[2]-.1,fin('enfoque')-q[2]+.1,1.25)
t=T(1); ir=rng.standard_normal((len(t),2))*np.exp(-t*6)[:,None]; ir=fil(ir,'highpass',400); ir/=np.sqrt((ir**2).sum(0))
manda=bus['mus']*.45+bus['efx']*.35; eco=np.stack([fftconvolve(manda[:,c],ir[:,c])[:len(manda)] for c in(0,1)],1)
def guarda(n,x):
    x=np.clip(x[:N],-1,1); w=wave.open(str(C/n),'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
mus=bus['bat']*.72+bus['bajo']*.5+fil(bus['mus'],'highpass',140)*1.1+eco*.25; mus=fil(mus,'highpass',36); mus/=np.percentile(np.abs(mus[:N]),99.8); guarda('musica.wav',np.tanh(mus*1.05)*.8); guarda('efectos.wav',np.tanh(bus['efx']*.75)); guarda('ambiente.wav',bus['amb'])
v=np.zeros((N+SR*5,2))
for e in TI['escenas']:
    x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',R/'.cache/voz'/f"{e['id']}.wav",'-ar',str(SR),'-ac','1','-f','f32le','-']),np.float32); i=int(e['voz']*SR); v[i:i+len(x)]+=x[:,None]
guarda('voz.wav',v*.9)
# la voz manda: la música y el ambiente se agachan solos cuando habla
F=('[3:a]highpass=f=80,equalizer=f=3200:t=q:w=1:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2,loudnorm=I=-16:TP=-2:LRA=7,aresample=48000,asplit=3[v][k1][k2];'
   '[0:a]volume=0.72[m];[m][k1]sidechaincompress=threshold=0.05:ratio=4:attack=12:release=260[md];[2:a][k2]sidechaincompress=threshold=.05:ratio=2.5:attack=20:release=200[ad];'
   '[md][1:a][ad][v]amix=inputs=4:normalize=0:weights=1 .5 1 1.25,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[a]')
(R/'public/audio').mkdir(exist_ok=True)
subprocess.run(['ffmpeg','-v','error','-y',*sum((['-i',C/n] for n in('musica.wav','efectos.wav','ambiente.wav','voz.wav')),[]),'-filter_complex',F,'-map','[a]','-t',str(D),'-c:a','pcm_s16le',R/'public/audio/maestra.wav'],check=True)
print('maestra',D,'s')
