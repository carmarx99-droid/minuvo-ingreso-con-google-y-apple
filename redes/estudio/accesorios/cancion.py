"""Cuatro canciones originales con energía. Uso: musica3.py <video 5|6> <A|B>. Deja vid/<v><A|B>.wav"""
import numpy as np,json,sys,wave
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100; st='pop'; b=60/122; D=516/30; N=int(SR*D); rng=np.random.default_rng(7); DROP=4*b; FIN=30*b
bus={k:np.zeros((N+SR*4,2)) for k in('bat','bajo','mus','efx')}
f=lambda n:440*2**((n-69)/12); T=lambda d:np.arange(int(SR*d))/SR
def put(b,t,s,g=1,pan=0):
    i=int(round(t*SR))
    if i<0: s=s[-i:]; i=0
    s=s[:max(0,len(bus[b])-i)]
    if s.ndim==1: s=np.stack([s*np.sqrt((1-pan)/2),s*np.sqrt((1+pan)/2)],1)*1.4142
    bus[b][i:i+len(s)]+=s*g
def fil(x,tipo,fc,o=2): return sosfilt(butter(o,fc,tipo,fs=SR,output='sos'),x,axis=0)
adsr=lambda t,d,a=.005,r=.05:np.minimum(1,t/a)*np.clip((d-t)/r,0,1)
def saw(q,t,ph=0): # con parciales limitados: sin silbidos raros
    k=np.arange(1,min(40,int(16000/q))+1)[:,None]; return (np.sin(2*np.pi*k*(q*t+ph))/k).sum(0)*.6
def bombo(d=.34,p=52,g=1): t=T(d); return np.tanh(2.2*np.sin(2*np.pi*(p*t+7*(1-np.exp(-t*42)))) *np.exp(-t*9))*g+rng.standard_normal(len(t))*np.exp(-t*600)*.25
def palma():
    t=T(.24); e=sum(np.exp(-np.maximum(0,t-o)*(190 if i<3 else 24))*(t>=o) for i,o in enumerate((0,.011,.022,.031))); return fil(rng.standard_normal(len(t))*e,'bandpass',[900,5200])*.8
def caja(): t=T(.22); return np.sin(2*np.pi*190*t)*np.exp(-t*24)*.6+fil(rng.standard_normal(len(t)),'highpass',1800)*np.exp(-t*20)*.55
def plato(d=.05,dec=70): t=T(d); return fil(rng.standard_normal(len(t)),'highpass',7500)*np.exp(-t*dec)
def crash(): t=T(1.9); x=rng.standard_normal((len(t),2)); return fil(x,'highpass',4200)*np.exp(-t*2.6)[:,None]
def pisoton(): t=T(.4); return np.tanh(2.6*np.sin(2*np.pi*(62*t+5*(1-np.exp(-t*35))))*np.exp(-t*11))+fil(rng.standard_normal(len(t)),'lowpass',900)*np.exp(-t*28)*.9
def super_(notas,d,fc=5200):
    t=T(d); o=np.zeros((len(t),2))
    for n in notas:
        for j,dt in enumerate((-.12,-.05,0,.06,.13)):
            s=saw(f(n+dt),t,rng.random()); p=(j-2)*.42; o[:,0]+=s*(1-p)/2; o[:,1]+=s*(1+p)/2
    return fil(o,'lowpass',fc)*adsr(t,d,.008,.06)[:,None]/len(notas)
def lead(n,d,dec=2.2):
    t=T(d); vib=.12*np.sin(2*np.pi*5.5*t)*np.clip((t-.12)*6,0,1); q=f(n)*2**(vib/12); ph=np.cumsum(q)/SR
    return (np.sin(2*np.pi*ph)+.45*np.sin(4*np.pi*ph)+.28*np.sin(6*np.pi*ph)+.14*np.sin(10*np.pi*ph))*adsr(t,d,.008,.07)*np.exp(-t*dec*.4)
def cuerda(n,d=.9,brillo=.5): # guitarra pulsada
    p=int(SR/f(n)); x=rng.uniform(-1,1,p); x=np.convolve(x,[brillo,1-brillo],'same'); L=int(SR*d); o=np.empty(L+p); o[:p]=x
    for i in range(p,L+p,p):
        a=o[i-p:i]; b=np.roll(a,1); s=.996*(.5*a+.5*b); m=min(p,L+p-i); o[i:i+m]=s[:m]
    t=T(d)[:L]; return o[:L]*np.clip((d-t)/.05,0,1)[:L]
def bajo(n,d,duro=2.): t=T(d); return np.tanh(duro*(np.sin(2*np.pi*f(n)*t)+.35*saw(f(n),t)))*adsr(t,d,.004,.03)*np.exp(-t*1.6)*.75
def metal(notas,d): t=T(d); o=sum(saw(f(n),t,rng.random())*(1+.0) for n in notas)/len(notas); return fil(o,'lowpass',3800)*adsr(t,d,.018,.05)*(1-.35*np.exp(-t*20))
def marimba(n,d=.5): t=T(d);q=f(n); return (np.sin(2*np.pi*q*t)*np.exp(-t*7)+.5*np.sin(2*np.pi*q*4*t)*np.exp(-t*26)+.18*np.sin(2*np.pi*q*9.2*t)*np.exp(-t*60))*np.minimum(1,t*900)
def silbido(n,d): t=T(d);q=f(n)*(1+.006*np.sin(2*np.pi*5.8*t)); return (np.sin(2*np.pi*np.cumsum(q)/SR)+.05*fil(rng.standard_normal(len(t)),'bandpass',[1500,4000]))*adsr(t,d,.03,.05)
def voz(notas,d): # «¡ey!»: coro hecho con formantes
    t=T(d); o=sum(saw(f(n+x),t,rng.random()) for n in notas for x in(-.12,.09)); o=o+.5*rng.standard_normal(len(t))*np.exp(-t*30)
    return (fil(o,'bandpass',[420,750])*1.+fil(o,'bandpass',[1650,2300])*.8)*adsr(t,d,.012,.1)*np.exp(-t*5)
def sube(t0,d):
    t=T(d); x=rng.standard_normal(len(t)); k=t/d; put('efx',t0,fil(x,'bandpass',[1500,9000])*k**2.2*.34); ph=np.cumsum(220*2**(k*2.2))/SR; put('efx',t0,np.sin(2*np.pi*ph)*k**2*.1)
pump=[]
s16=b/4

F_,C_,Dm,Bb=[53,57,60,65],[52,55,60,64],[50,57,62,65],[50,53,58,62]
R={0:41,1:36,2:38,3:34}; pr=[F_,C_,Dm,Bb]
def chasquido(): t=T(.09); return fil(rng.standard_normal(len(t)),'bandpass',[1700,4200])*np.exp(-t*75)*1.6
def barrido(t0,d=.2): t=T(d); put('efx',t0-d,fil(rng.standard_normal(len(t)),'bandpass',[1200,8000])*(t/d)**2,.42)
def clic(t0): t=T(.03); [put('efx',t0+o,fil(rng.standard_normal(len(t)),'highpass',2500)*np.exp(-t*160),.8) for o in(0,.05)]
def boing(t0): t=T(.35); put('efx',t0,np.sin(2*np.pi*np.cumsum(260+420*np.exp(-t*9)+40*np.sin(2*np.pi*17*t))/SR)*np.exp(-t*9),.35)
# Gancho: chasquidos y bajo caminando; «$$$» cae en el 1 y se tacha en el 2
for k in range(16):
    u=k*s16
    if k%8==4: put('bat',u,chasquido(),.9)
    if k%4==0: put('bat',u,bombo(.25,56),.75)
    if k%2==0: put('bat',u,plato(),.2,.3)
    if k in(0,3,6,8,11,14): put('bajo',u,bajo([41,45,48,41,45,48][(0,3,6,8,11,14).index(k)],s16*1.7,2.4),.7)
    if k in(2,6,10): put('mus',u,metal([65,69,72],s16*1.1),.55)
boing(b); x=T(.16); put('efx',2*b,fil(rng.standard_normal(len(x)),'bandpass',[600,5000])*np.exp(-x*22),.8); put('mus',2*b,metal([53,60,65,69],.3),.7)
for k in range(4): put('bat',3*b+k*s16,caja(),.35+.13*k)
# Un accesorio cada dos tiempos: barrido, golpe de metales y melodía que sube
for i in range(6):
    t=(4+2*i)*b; c=pr[i%4]; r=R[i%4]; barrido(t)
    put('mus',t,metal([x+12 for x in c]+[c[0]+24],s16*2.4),.95); put('efx',t,crash(),.16 if i else .3)
    for k in range(8):
        u=t+k*s16
        if k%4==0: put('bat',u,bombo(.3,54),.95); pump.append(u)
        if k==4: put('bat',u,palma(),.7); put('bat',u,caja(),.45)
        put('bat',u,plato(.12,26) if k%4==2 else plato(),.3 if k%4==2 else .12,.25)
        if k in(0,2,3,5,6): put('bajo',u,bajo(r+(12 if k in(3,6) else 0),s16*.9,2.6),.6)
        if k in(3,6): put('mus',u,metal([x+12 for x in c],s16*.9),.55,-.25)
    for k,n in enumerate([[72,77,81,84],[72,76,79,84],[74,77,81,86],[74,77,82,86]][i%4]): put('mus',t+(1+k*2)*s16,marimba(n+(12 if i>3 else 0)),.42,.3)
    boing(t+.3)
# Cortes rápidos: ocho fotos, un clic por corte, y todo sube
for k in range(8):
    u=(16+k/2)*b; clic(u); put('bat',u,bombo(.2,58),.9); put('mus',u,super_([x+12 for x in pr[(k//2)%4]],s16*1.6,3000+500*k),.85); put('bajo',u,bajo(R[(k//2)%4],s16*1.6,2.6),.6)
    for j in range(2): put('bat',u+j*s16,caja(),.22+.05*k)
sube(18*b,2*b); put('efx',16*b,crash(),.3)
# La app: todo el ritmo; cada toque del dedo suena
mel=[(0,84),(2,81),(3,84),(6,86),(8,84),(11,81),(12,79),(14,77),(16,81),(18,82),(19,84),(22,81)]
for i in range(5):
    t=(20+2*i)*b; c=pr[i%4]; r=R[i%4]
    for k in range(8):
        u=t+k*s16
        if k%4==0: put('bat',u,bombo(.3,54),.95); pump.append(u)
        if k==4: put('bat',u,palma(),.7); put('bat',u,caja(),.4)
        put('bat',u,plato(.12,26) if k%4==2 else plato(),.3 if k%4==2 else .12,.25)
        if k in(0,2,3,5,6): put('bajo',u,bajo(r+(12 if k in(3,6) else 0),s16*.9,2.6),.6)
        if k in(0,3,6): put('mus',u,super_([x+12 for x in c],s16*1.7),.7)
for q_,n in mel: put('mus',20*b+q_*s16,lead(n,s16*2.2,3),.26); put('mus',20*b+q_*s16,marimba(n),.35,.2)
for k in(21.5,23,24.5): clic(k*b); put('efx',k*b,marimba(96,.3),.5)
put('efx',20*b,crash(),.3); put('efx',26*b,crash(),.34)
for k,c in enumerate(([53,60,65,69],[52,60,64,72],[50,62,65,74])): put('mus',(26+k)*b,metal([x+12 for x in c],b*.8),1.); put('efx',(26+k)*b,voz([c[1],c[2],c[3]],.35),.9)
for k in range(8): put('bat',28*b+k*b/4*1.0,caja(),.2+.06*k)
sube(28*b,2*b)
FINAL=30*b; put('bat',FINAL,bombo(.6,46),1.); put('bat',FINAL,palma(),.7); put('efx',FINAL,crash(),.4)
for k,n in enumerate((65,69,72,77,81,84)): put('mus',FINAL+k*s16*.8,marimba(n,.9),.6,(-1)**k*.3)
put('mus',FINAL,super_([53,60,65,69,72,77],1.7,4500)*np.exp(-T(1.7)*1.9)[:,None],1.1); put('bajo',FINAL,bajo(41,.8),.6)
u=FINAL+3*b; put('mus',u,metal([65,69,72,77],.28),.9); put('bat',u,palma(),.6); put('bat',u,bombo(.3,50),.8)
g=np.ones(len(bus['mus']))
for p in pump:
    i=int(p*SR); L=int(b*.8*SR); e=1-.35*np.exp(-np.arange(L)/SR*9); g[i:i+L]=np.minimum(g[i:i+L],e)
bus['mus']*=g[:,None]; bus['bajo']*=g[:,None]
t=T(1.); ir=fil(rng.standard_normal((len(t),2))*np.exp(-t*6)[:,None],'highpass',400); ir/=np.sqrt((ir**2).sum(0)); send=bus['mus']*.5+bus['efx']*.3+bus['bat']*.08
wet=np.stack([fftconvolve(send[:,c],ir[:,c])[:len(send)] for c in(0,1)],1)
M=bus['bat']*.8+bus['bajo']*.6+fil(bus['mus'],'highpass',140)*1.1+bus['efx']+wet*.26
M=fil(M,'highpass',38)[:N]; M=M+1.*fil(M,'highpass',1400,1); M/=np.percentile(np.abs(M),99.7); M=np.tanh(M*1.15)
M=np.clip(M*np.clip((D-np.arange(N)/SR)/.3,0,1)[:,None]*.86,-1,1)
w=wave.open('cancion.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((M*32767).astype('<i2').tobytes());w.close()
x=M.mean(1);F=np.abs(np.fft.rfft(x))**2;q=np.fft.rfftfreq(len(x),1/SR);B=np.array([F[(q>=a)&(q<z)].sum() for a,z in((30,150),(150,500),(500,2000),(2000,6000),(6000,16000))]);print((B/B.sum()*100).round(1),[float(round(20*np.log10(np.sqrt((x[int(i*SR):int((i+1)*SR)]**2).mean())+1e-9),1)) for i in range(17)])
