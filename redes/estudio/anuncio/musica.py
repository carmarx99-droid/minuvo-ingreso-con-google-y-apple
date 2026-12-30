"""Cuatro canciones originales con energía. Uso: musica3.py <video 5|6> <A|B>. Deja vid/<v><A|B>.wav"""
import numpy as np,json,sys,wave
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100; v,ver=sys.argv[1],sys.argv[2]; st={'6A':'house','6B':'palmas','5A':'disco','5B':'perreo','10-anuncioA':'house'}[v+ver]
D=json.load(open(f'vid/{v}/t.json'))['dur']; taps=json.load(open(f'vid/{v}/t.json'))['taps']; N=int(SR*(D+.08)); rng=np.random.default_rng(sum(map(ord,st)))
DROP={'6':2.2,'5':1.9,'10-anuncio':1.9}[v]; FIN=D-2.8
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
BPM={'house':126,'palmas':116,'disco':120,'perreo':98}[st]; b=60/BPM; s16=b/4
# El último golpe cae poco antes del final; el remate suena con el logo.
t0=DROP; total=int((D-1.0-t0)/b); FINAL=t0+total*b
def compases():
    i=0
    while t0+i*4*b<FINAL-1e-6: yield i,t0+i*4*b; i+=1
ok=lambda t:t<FINAL-.02
if st=='house':
    prog=[[57,61,64,69],[52,56,59,64],[54,57,61,66],[50,54,57,62]]; mel=[(0,76),(3,73),(6,76),(8,78),(11,76),(14,73),(16,71),(19,68),(22,71),(24,76),(28,71),(32,73),(35,69),(38,73),(40,76),(43,73),(46,69),(48,74),(51,73),(54,69),(56,71),(60,73)]
    for k in range(int(DROP/(s16*2))+1):
        t=DROP-(k+1)*s16*2
        if t>=-.01: put('mus',t,super_([x+12 for x in prog[3]],s16*1.6,900+2600*max(0,1-(DROP-t)/DROP)),.42); put('bat',t,palma(),.16+.3*(1-(DROP-t)/DROP))
    for i,t in compases():
        c=prog[i%4]
        for k in range(16):
            u=t+k*s16
            if not ok(u): break
            if k%4==0: put('bat',u,bombo(),.95); pump.append(u)
            if k%8==4: put('bat',u,palma(),.62)
            if k%4==2: put('bat',u,plato(.12,28),.3,.2)
            put('bat',u,plato(),.1,-.25)
            if k%4!=0: put('bajo',u,bajo(c[0]-24 if k%4!=3 else c[0]-12,s16*.95),.5)
            if k in(0,3,6,8,11,14): put('mus',u,super_([x+12 for x in c],s16*2.1),.6)
        for q,n in mel:
            if q//16==i%4 and ok(t+(q%16)*s16): put('mus',t+(q%16)*s16,lead(n+12 if i>=4 else n,s16*3),.24,.1)
    fin_=[57,64,69,73,76,81]
elif st=='palmas':
    prog=[[55,59,62,67],[50,54,57,62],[52,55,59,64],[48,52,55,60]]; mel=[(0,74),(4,79),(8,78),(10,76),(12,74),(16,74),(20,76),(24,74),(26,71),(28,69),(32,71),(36,74),(40,76),(44,79),(48,78),(52,76),(56,74),(60,72)]
    n=int(DROP/b)
    for k in range(1,n+1):
        u=DROP-k*b; put('bat',u,pisoton() if k%2==0 else palma(),.75)
        for j,x in enumerate(prog[0]): put('mus',u+j*.012,cuerda(x,.6),.3,(-.4,-.1,.1,.4)[j])
    put('efx',DROP-b,voz([55,62,67],.4),1.1)
    for i,t in compases():
        c=prog[i%4]
        for k in range(16):
            u=t+k*s16
            if not ok(u): break
            if k in(0,6,8): put('bat',u,pisoton(),.9)
            if k in(4,12): [put('bat',u+o,palma(),.55,p) for o,p in((0,-.4),(.012,.4))]
            if k%2==0: put('bat',u,plato(.05,60),.16,.3)
            else: put('bat',u,plato(.04,90),.08,.3)
            if k in(0,3,6,8,10,12,14):
                for j,x in enumerate(c if k%4==0 else c[::-1]): put('mus',u+j*.009,cuerda(x+(12 if j==0 else 0),.45,.65),.27,(-.5,-.2,.2,.5)[j])
            if k in(0,8,14): put('bajo',u,bajo(c[0]-12 if c[0]>50 else c[0]-12,s16*(5 if k<14 else 2),1.4),.55)
        if ok(t+12*s16): put('efx',t+12*s16,voz([c[0],c[2],c[3]],.38),1.0)
        for q,n in mel:
            if q//16==i%4 and ok(t+(q%16)*s16): put('mus',t+(q%16)*s16,silbido(n+12,s16*3.4),.17,-.05)
    fin_=[43,55,59,62,67,71,79]
elif st=='disco':
    prog=[[52,55,59,62],[57,61,64,67],[50,54,57,61],[55,59,62,66]]; mel=[(0,71),(2,74),(4,76),(7,74),(10,71),(16,73),(18,76),(20,79),(23,76),(26,73),(32,74),(34,78),(36,81),(39,78),(42,74),(48,79),(51,78),(54,74),(58,71),(60,74)]
    for k in range(int(DROP/s16)):
        u=DROP-(k+1)*s16; q=(-k-1)%16
        if q%4==0: put('bat',u,bombo(.25),.7)
        if q%2==0: put('bat',u,plato(.05,60),.22)
        if q in(12,14,15): put('bat',u,caja(),.5)
        if q%4!=1: put('bajo',u,bajo(40+(12 if q%4==2 else 0),s16*.8,2.6),.42)
    for i,t in compases():
        c=prog[i%4]; r=c[0]-12
        for k in range(16):
            u=t+k*s16
            if not ok(u): break
            if k%4==0: put('bat',u,bombo(.28,56),.9); pump.append(u)
            if k%8==4: put('bat',u,caja(),.6);put('bat',u,palma(),.4)
            put('bat',u,plato(.16,18) if k%4==2 else plato(),.27 if k%4==2 else .1,.25)
            if k in(0,2,3,6,8,10,11,14): put('bajo',u,bajo(r+(12 if k in(2,6,10,14) else 0),s16*.85,2.8),.5)
            if k in(1,2,4,7,9,10,12,15):
                for j,x in enumerate(c): put('mus',u+j*.004,cuerda(x+12,.13,.85),.3,-.45)
            if k in(0,3,6): put('mus',u,metal([x+12 for x in c],s16*(1.4 if k<6 else 3)),.42,.3)
        for q,n in mel:
            if q//16==i%4 and ok(t+(q%16)*s16): put('mus',t+(q%16)*s16,lead(n+12,s16*2.2,4),.17,.25)
    fin_=[40,52,59,64,67,71,76]
else:
    prog=[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]]; mel=[(0,81),(3,79),(6,76),(8,79),(11,81),(14,84),(16,84),(19,81),(22,77),(24,81),(28,79),(32,79),(35,76),(38,72),(40,76),(43,79),(46,84),(48,83),(51,79),(54,74),(56,79),(59,83),(62,86)]
    for q,n in mel[:9]:
        u=DROP-14*s16+q*s16
        if 0<=u<DROP-.05: put('mus',u,marimba(n),.6)
    for k in(4,3,2,1): put('bat',DROP-k*s16,caja(),.3+.12*(4-k))
    for i,t in compases():
        c=prog[i%4]
        for k in range(16):
            u=t+k*s16
            if not ok(u): break
            if k%4==0: put('bat',u,bombo(.3,50),.95); pump.append(u)
            if k in(3,6,11,14): put('bat',u,caja(),.66)
            if k%2==0: put('bat',u,plato(.05,60),.16,.3)
            if k in(5,13,15): put('bat',u,plato(.03,120),.16,-.4)
            if k in(0,3,6,8,11,14): put('bajo',u,bajo(c[0]-24 if c[0]>50 else c[0]-12,s16*2.2,2.2),.56)
            if k in(2,6,10,14): put('mus',u,super_([x+12 for x in c],s16*1.2,4200),.5)
        for q,n in mel:
            if q//16==i%4 and ok(t+(q%16)*s16): u=t+(q%16)*s16; put('mus',u,marimba(n),.6,.15); put('mus',u,lead(n,s16*2,5),.1,-.2)
        if ok(t+14*s16): put('efx',t+14*s16,voz([57,64,69],.34),.9)
    fin_=[45,57,64,69,72,76,81]
sube(max(0,DROP-1.6),min(1.6,DROP)); put('efx',DROP,crash(),.26); put('efx',FIN,crash(),.2); sube(FIN-.9,.9)
put('bat',FINAL,bombo(.6,46),1.); put('bat',FINAL,palma(),.6); put('efx',FINAL,crash(),.3); put('mus',FINAL,super_(fin_,.95,4500)*np.exp(-T(.95)*3)[:,None],1.0); put('bajo',FINAL,bajo(fin_[0]-(12 if fin_[0]>50 else 0),.7),.5)
# La música se agacha con cada bombo: ahí está el empuje.
g=np.ones(len(bus['mus'])); 
for p in pump:
    i=int(p*SR); L=int(b*.8*SR); e=1-(.62 if st=='house' else .35)*np.exp(-np.arange(L)/SR*9); g[i:i+L]=np.minimum(g[i:i+L],e[:len(g[i:i+L])])
bus['mus']*=g[:,None]; bus['bajo']*=g[:,None]
t=T(1.1); ir=rng.standard_normal((len(t),2))*np.exp(-t*5.5)[:,None]; ir=fil(ir,'highpass',400); ir/=np.sqrt((ir**2).sum(0))
send=bus['mus']*.5+bus['efx']*.5+bus['bat']*.08; wet=np.stack([fftconvolve(send[:,c],ir[:,c])[:len(send)] for c in(0,1)],1)
for q in taps: x=T(.09); put('efx',q,np.sin(2*np.pi*(900*x+1500*x*x))*np.exp(-x*55),.3)
M=bus['bat']*.8+bus['bajo']*.55+fil(bus['mus'],'highpass',140)*1.15+bus['efx']+wet*.28
M=fil(M,'highpass',38)[:N]; M=M+1.1*fil(M,'highpass',1400,1); tt=np.arange(N)/SR; M*=np.where(tt<DROP-.03,{'house':2.6,'palmas':1.35,'disco':1.2,'perreo':2.0}[st],1.)[:,None]; M/=np.percentile(np.abs(M),99.7); M=np.tanh(M*1.15)
if v=='5': # la alarma se oye fuerte y, a los demás, bajita
    m=json.load(open('vid/5/marcas.json')); o=np.zeros(int(SR*1.9))
    for at,hz,a in((0,988,1),(.19,1319,.92),(.38,988,1),(.57,1319,.92)):
        i=np.arange(int(at*SR),len(o)); x=i/SR-at; q=2*np.pi*hz*x
        o[i]+=.46*a*np.minimum(1,x/.006)*(np.sin(q)*np.exp(-x/.17)+.32*np.sin(2*q)*np.exp(-x/.09)+.2*np.sin(3.9*q)*np.exp(-x/.03))
    tt=np.arange(N)/SR; k=int(.12*SR); h=np.where((tt>m['fuerte'])&(tt<m['bajito']),.2,np.where((tt>=m['bajito'])&(tt<m['fin']),.42,1.)); M*=np.convolve(np.pad(h,(k,k),'edge'),np.ones(k)/k,'same')[k:-k,None]
    for a,z,vol in(('fuerte','bajito',1.1),('bajito','fin',.32)):
        i=int(m[a]*SR); n=int((m[z]-m[a])*SR); s=np.tile(o,3)[:n]*vol; w=int(.05*SR); s[-w:]*=np.linspace(1,0,w); M[i:i+n]+=s[:,None]
e=np.clip((D-np.arange(N)/SR)/.25,0,1); M=np.clip(M*e[:,None]*.86,-1,1)
w=wave.open(f'vid/{v}{ver}.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((M*32767).astype('<i2').tobytes());w.close()
# Medidas, porque no se puede oír aquí.
x=M.mean(1); F=np.abs(np.fft.rfft(x))**2; q=np.fft.rfftfreq(len(x),1/SR); B=[F[(q>=a)&(q<z)].sum() for a,z in((30,150),(150,500),(500,2000),(2000,6000),(6000,16000))]; B=np.array(B)/sum(B)
rms=[float(round(20*np.log10(np.sqrt((x[int(i*SR):int((i+1)*SR)]**2).mean())+1e-9),1)) for i in range(int(D))]
print(v+ver,st,BPM,'bandas %',(B*100).round(1),'rms/s',rms,'corte',round(FINAL,2),'fin',round(D,2))
