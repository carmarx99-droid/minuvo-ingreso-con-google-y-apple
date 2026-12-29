"""Música, efectos y mezcla de El Museo. Todo sintetizado aquí, más los cuatro sonidos reales de la app.
python suena.py ID [--perfil x] [--voz grabacion.wav]  ->  salida/ID.wav"""
import numpy as np, json, sys, subprocess, zlib
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
SR = 48000; PI2 = 2*np.pi
TONO = {'01':0,'02':5,'03':2,'04':4,'05':3,'06':7,'07':5,'08':0,'09':9,'10':9,'11':2,'12':5,'13':7,'14':0}
VUELTA = {'01':0,'02':1,'03':2,'04':0,'05':0,'06':1,'07':1,'08':2,'09':1,'10':3,'11':2,'12':0,'13':1,'14':0}
ACORDES = {'alarma':[[(0,'M'),(9,'m'),(5,'M'),(7,'M')],[(5,'M'),(7,'M'),(9,'m'),(0,'M')],[(0,'M'),(7,'M'),(9,'m'),(5,'M')],[(9,'m'),(5,'M'),(0,'M'),(7,'M')]],
 'guiada':[[(2,'m7'),(7,'7'),(0,'M7'),(9,'m7')],[(0,'M7'),(9,'m7'),(2,'m7'),(7,'7')],[(5,'M7'),(7,'7'),(4,'m7'),(9,'m7')]],
 'silencio':[[(5,'M7'),(4,'m7'),(2,'m7'),(0,'M7')],[(0,'M7'),(5,'M7'),(9,'m7'),(7,'7')],[(5,'M7'),(7,'7'),(0,'M7'),(9,'m7')]]}
TIPO = {'M':(0,4,7),'m':(0,3,7),'M7':(0,4,7,11),'m7':(0,3,7,10),'7':(0,4,7,10)}
hz = lambda n: 440*2**((n-69)/12)
T = lambda d: np.arange(int(d*SR))/SR
def filtra(x, f, tipo='low', o=2): return sosfilt(butter(o, np.array(f)/(SR/2) if np.ndim(f) else min(f, SR*.49)/(SR/2), tipo, output='sos'), x)
def ruido(n, r): return r.standard_normal(n)
def pon(B, t, x, g=1., pan=0.):
    i = int(round(t*SR)); x = np.asarray(x)
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(B)-i)
    if n <= 0: return
    if x.ndim == 1: a = (pan+1)*np.pi/4; x = np.stack([x*np.cos(a), x*np.sin(a)], 1)*1.19
    B[i:i+n] += x[:n]*g
def baja(x, ms=8): k = min(len(x), int(ms*SR/1000)); x = x.copy(); x[-k:] *= np.linspace(1,0,k).reshape(-1, *([1]*(x.ndim-1))); return x
def sala(x, seg, corte=6500, sem=3):
    r = np.random.default_rng(sem); n = int(seg*SR); t = np.arange(n)/SR; ir = np.stack([ruido(n,r), ruido(n,r)],1)*np.exp(-t*6.9/seg)[:,None]; ir = sosfilt(butter(1, [250/(SR/2), corte/(SR/2)], 'band', output='sos'), ir, axis=0); ir[:int(.012*SR)] = 0; ir /= np.sqrt((ir**2).sum(0))
    return np.stack([fftconvolve(x[:,c], ir[:,c])[:len(x)] for c in (0,1)], 1)
# ---------- instrumentos
def bombo(r, d=.34, f0=48, golpe=150, dur=6.): t = T(d); f = f0+golpe*np.exp(-t*38); return baja(np.tanh(1.7*np.sin(PI2*np.cumsum(f)/SR)*np.exp(-t*dur*1.6)) + .22*filtra(ruido(len(t),r),3500,'high')*np.exp(-t*420))
def palma(r, d=.24): t = T(d); e = sum(np.where(t>=q, np.exp(-(t-q)*w), 0) for q,w in ((0,260),(.011,260),(.022,24))); return baja(filtra(ruido(len(t),r)*e, (900,5200),'band')*1.5)
def chasquido(r): t = T(.12); return filtra(ruido(len(t),r)*np.exp(-t*70),(1700,4200),'band')*2 + .3*np.sin(PI2*2300*t)*np.exp(-t*110)
def aro(r): t = T(.12); return (np.sin(PI2*420*t)+.6*np.sin(PI2*1710*t))*np.exp(-t*60)*.5 + filtra(ruido(len(t),r)*np.exp(-t*45),(1200,6000),'band')*.8
def plato(r, w=70, f=7800): t = T(.16 if w > 40 else .3); return baja(filtra(ruido(len(t),r)*np.exp(-t*w), f,'high',3)*.8)
def sacude(r): t = T(.09); return filtra(ruido(len(t),r)*np.sin(np.pi*np.clip(t/.085,0,1))**2,(5200,11000),'band')*.8
def sierra(f, t, n=None):
    n = n or int(min(28, 13000//f)); o = np.zeros(len(t))
    for k in range(1, n+1): o += np.sin(PI2*f*k*t)/k
    return o*.55
def bajo(n, d, brillo=1.): t = T(d+.06); f = hz(n); e = np.minimum(1,t/.004)*np.where(t<d,1,np.exp(-(t-d)*70)); s = np.sin(PI2*f*t)+.0; m = sierra(f,t,9)*np.exp(-t*9)*brillo; return baja(np.tanh(1.2*(s+.55*m))*e*.8)
def punteo(n, d=.32):  # acorde brillante
    t = T(d); f = hz(n); s = sum(sierra(f*2**(c/1200), t, int(min(14, 9000//f))) for c in (-7,0,7))/3; lo = filtra(s, 900); return baja((s*np.exp(-t*22)+lo*np.exp(-t*9))*np.minimum(1,t/.003), 20)
def campanita(n, d=.9): t = T(d); f = hz(n); return baja((np.sin(PI2*f*t+1.6*np.exp(-t*9)*np.sin(PI2*f*3.01*t))*np.exp(-t*5.5)+.18*np.sin(PI2*f*5.4*t)*np.exp(-t*16))*np.minimum(1,t/.002), 40)
def marimba(n, d=.55): t = T(d); f = hz(n); return baja((np.sin(PI2*f*t)*np.exp(-t*9)+.42*np.sin(PI2*f*3.93*t)*np.exp(-t*26)+.12*np.sin(PI2*f*9.6*t)*np.exp(-t*70))*np.minimum(1,t/.0015), 30)
def cuerda(n, d, r, brillo=.5):  # guitarra apagada
    f = hz(n); N = int(SR/f); m = int(d*SR); x = np.zeros(m+N); x[:N] = filtra(ruido(N,r), 5200); x[:N] /= np.abs(x[:N]).max()
    for i in range(N, m, N): a = x[i-N:i]; b = np.roll(a,1); x[i:i+N] = .982*(brillo*a+(1-brillo)*b)[:len(x[i:i+N])]
    x = x[:m]; return baja(x*np.exp(-T(d)[:m]*11), 20)
def rhodes(n, d): t = T(d+.35); f = hz(n); tr = 1+.0*t; e = np.minimum(1,t/.004)*np.exp(-t*1.5)*np.where(t<d,1,np.exp(-(t-d)*11)); return baja((np.sin(PI2*f*t+.95*np.exp(-t*3.2)*np.sin(PI2*f*t))+.13*np.sin(PI2*f*7*t)*np.exp(-t*14))*e*tr, 30)
def voz_brote(v=0, d=None, r=None):
    """La voz de Brote: un «mip» con dos formantes que se deslizan. No dice palabras."""
    M = {0:[(0,.12,560,820)],1:[(0,.09,620,760),(.11,.16,760,520)],2:[(0,.08,600,800),(.1,.13,800,1050)],3:[(0,.08,660,660),(.1,.08,830,830),(.2,.2,990,1120)],4:[(0,.22,760,430)],5:[(0,.1,900,1180)]}[int(v or 0)%6]
    o = np.zeros(int(.5*SR))
    for a,l,f0,f1 in M:
        t = T(l+.05); k = np.clip(t/l,0,1); f = f0*(f1/f0)**k*(1+.018*np.sin(PI2*27*t)); ph = PI2*np.cumsum(f)/SR; s = np.sin(ph)+.5*np.sin(2*ph)+.32*np.sin(3*ph)+.14*np.sin(4*ph); s = .6*s+.9*filtra(s,(950,1900),'band'); s *= np.sin(np.pi*np.clip(t/(l+.05),0,1))**.55; i = int(a*SR); o[i:i+len(s)] += s
    return o*.42
# ---------- pistas
def musica(pf, bpm, pulsos, idv):
    r = np.random.default_rng(zlib.crc32(idv.encode())); sp = 60/bpm; L = int((pulsos*sp+2.2)*SR); k0 = TONO[idv]; vu = ACORDES[pf][VUELTA[idv]%len(ACORDES[pf])]
    Bt, Ba, Ar = np.zeros((L,2)), np.zeros((L,2)), np.zeros((L,2)); duck = np.ones(L); fin = pulsos-1; kicks = []
    def ac(b): return vu[int(b//4)%4]
    def nota_ac(b, base): q,ti = ac(b); r0 = base+(k0+q-base)%12; return r0, TIPO[ti]
    esc = [0,2,4,7,9]
    if pf == 'alarma':
        for c in range(0, pulsos, 4):
            rot = c//4; salto = rot in (pulsos//8,)
            for b in ((0,1,2,2.75,3.5) if not salto else (0,2.75,3.5)):
                if c+b < fin: kicks.append(c+b); pon(Bt,(c+b)*sp,bombo(r),.95)
            for b in (1,3):
                if c+b < pulsos: pon(Bt,(c+b)*sp,palma(r),.62,.05)
            for i in range(16):
                b = c+i/4
                if b < fin: pon(Bt,b*sp,plato(r,95 if i%4!=2 else 26),(.2 if i%4!=2 else .3)*r.uniform(.8,1),.25*(-1)**i)
            for b in (0,.75,1.5,2.5,3.25):
                if c+b < fin:
                    n,ti = nota_ac(c,57); inv = [n+x for x in ti]+[n+12]
                    for j,m in enumerate(inv): pon(Ar,(c+b)*sp,punteo(m),.115,(-.5,.45,-.2,.3)[j%4])
            n,ti = nota_ac(c,33)
            for b,d,o in ((0,.6,0),(.75,.5,0),(1.5,.8,12),(2.75,.5,0),(3.5,.4,7)):
                if c+b < fin: pon(Ba,(c+b)*sp,bajo(n+o,d*sp),.5)
            if rot >= 1:
                mel = [(0,4),(.5,2),(1,0),(1.75,2),(2.5,4),(3.25,3)] if rot%2 else [(0,0),(.75,2),(1.5,3),(2.25,2),(3,1)]
                for b,g in mel:
                    if c+b < fin: pon(Ar,(c+b)*sp,campanita(72+k0%12+esc[g]-(12 if k0%12 > 7 else 0)),.13,.2)
    elif pf == 'guiada':
        for c in range(0, pulsos, 4):
            rot = c//4
            for b in (0,1,2,3) if rot%4 != 3 else (0,1,2,2.5,3,3.5):
                if c+b < fin: kicks.append(c+b); pon(Bt,(c+b)*sp,bombo(r,.3,52,110,7),.74)
            for b in (1,3):
                if c+b < pulsos: pon(Bt,(c+b)*sp,chasquido(r),.5,.2); pon(Bt,(c+b)*sp,palma(r),.24,-.2)
            for i in range(16):
                b = c+i/4+(.035 if i%2 else 0)
                if b < fin: pon(Bt,b*sp,sacude(r),(.34 if i%4==2 else .17)*r.uniform(.8,1),-.3)
            n,ti = nota_ac(c,36)
            for b,d,o in ((0,.4,0),(.75,.2,0),(1.5,.3,12),(1.75,.2,10 if ti[2]==7 else 12),(2.5,.35,7),(3.25,.2,0),(3.5,.35,-2)):
                if c+b < fin: pon(Ba,(c+b)*sp,bajo(n+o,d*sp,1.5),.5)
            n,ti = nota_ac(c,60)
            for b in (.5,1.25,1.5,2.5,3.25,3.5):
                if c+b < fin:
                    for j,x in enumerate(ti): pon(Ar,(c+b)*sp+j*.006,cuerda(n+x,.28,r),.2,.55)
            pat = [0,2,1,3,2,1,3,2] if rot%2 == 0 else [3,1,2,0,2,3,1,2]
            for i in range(8):
                b = c+i/2+(.25 if i in (3,6) else 0)
                if b < fin and rot >= 1: pon(Ar,b*sp,marimba(n+12+ti[pat[i]%len(ti)]),.2,-.45)
                elif b < fin and i in (0,3,6): pon(Ar,b*sp,marimba(n+12+ti[pat[i]%len(ti)]),.2,-.45)
    else:
        sw = .09
        for c in range(0, pulsos, 4):
            rot = c//4
            for b in (0,1.5+sw/2,2.5) if rot%2 == 0 else (0,.75,2,2.5):
                if c+b < fin: kicks.append(c+b); pon(Bt,(c+b)*sp,bombo(r,.36,46,70,5),.72)
            for b in (1,3):
                if c+b < pulsos: pon(Bt,(c+b)*sp+.008,aro(r),.4,.1); pon(Bt,(c+b)*sp+.012,palma(r),.16,-.1)
            for i in range(8):
                b = c+i/2+(sw if i%2 else 0)
                if b < fin: pon(Bt,b*sp,plato(r,85,6800),(.24 if i%2 else .15)*r.uniform(.75,1),.3)
            n,ti = nota_ac(c,36); [pon(Ba,(c+b)*sp,bajo(n+o,d*sp,.35),.52) for b,d,o in ((0,1.2,0),(1.5+sw/2,.7,0),(2.5,.9,7),(3.5+sw,.35,12)) if c+b < fin]
            n,ti = nota_ac(c,55)
            for b,d in ((0,1.4),(1.5+sw/2,1),(3,.8)):
                if c+b < fin:
                    for j,x in enumerate(ti): pon(Ar,(c+b)*sp+j*.011,rhodes(n+x,d*sp),.15,(-.4,.35,-.15,.45)[j])
            for b,g in [[(0.5,2),(1,3),(2,4),(2.5+sw,3)],[(0,4),(1,2),(1.5+sw,3),(3,1)],[(.5,0),(1.5+sw,2),(2,3),(3,4)]][rot%3]:
                if c+b < fin and rot >= 1: pon(Ar,(c+b)*sp,marimba(72+k0%12-(12 if k0%12 > 6 else 0)+esc[g],.8),.2,.35)
    # remate en el último pulso
    n = 48+k0%12; t0 = fin*sp
    pon(Bt,t0,bombo(r,.6,46,120,3),.95); pon(Ba,t0,bajo(n-12 if n < 54 else n-24,1.*sp+.35),.5); kicks.append(fin)
    for j,x in enumerate((0,7,12,16,19,24)):
        pon(Ar,t0+j*.012,(campanita if pf=='alarma' else marimba if pf=='guiada' else rhodes)(n+12+x,1.4),.17,(-.5,.5,-.2,.2,-.6,.6)[j])
    for k in kicks:
        i = int(k*sp*SR); m = min(int(.2*SR), L-i); f = {'alarma':.62,'guiada':.38,'silencio':.3}[pf]; duck[i:i+m] = np.minimum(duck[i:i+m], 1-f*(1-np.linspace(0,1,m))**1.4)
    # los teléfonos casi no dan graves: el peso va en medios y el bajo se oye por sus armónicos
    Bt = Bt-.42*sosfilt(butter(1,170/(SR/2),output='sos'),Bt,axis=0); h = np.tanh(Ba*4); Ba = Ba*.5+.1*sosfilt(butter(2,[350/(SR/2),2200/(SR/2)],'band',output='sos'),h,axis=0); Ar = Ar*{'alarma':2.1,'guiada':2.2,'silencio':1.35}[pf]; Ar = Ar+.55*sosfilt(butter(1,1800/(SR/2),'high',output='sos'),Ar,axis=0)
    seco = Bt+Ba*duck[:,None]+Ar*duck[:,None]; cola = sala(Ar*duck[:,None]+.18*Bt, {'alarma':.9,'guiada':.8,'silencio':1.6}[pf])*{'alarma':.2,'guiada':.18,'silencio':.3}[pf]
    x = seco+cola; x -= sosfilt(butter(1,28/(SR/2),output='sos'),x,axis=0); return np.tanh(x*.95/max(1,np.percentile(np.abs(x),99.7)))
def chime():  # copia exacta de la alarma de la app (src/session/chime.ts)
    o = np.zeros(int(SR*1.9))
    for at,f,g in ((0,988,1),(.19,1319,.92),(.38,988,1),(.57,1319,.92)):
        i = np.arange(int(at*SR),len(o)); t = i/SR-at; q = PI2*f*t; o[i] += .46*g*np.minimum(1,t/.006)*(np.sin(q)*np.exp(-t/.17)+.32*np.sin(2*q)*np.exp(-t/.09)+.2*np.sin(3.9*q)*np.exp(-t/.03))
    return o
def real(n): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'audio/{n}.m4a','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
def efecto(n, x, r, k0, idv, i):
    if n == 'golpe': t = T(.42); return baja(np.sin(PI2*np.cumsum(42+95*np.exp(-t*30))/SR)*np.exp(-t*11)*.8+filtra(ruido(len(t),r)*np.exp(-t*60),(200,1800),'band')*.7),0
    if n == 'aire' or n == 'sube':
        d = .42 if n == 'aire' else .5; t = T(d); e = np.sin(np.pi*np.clip(t/d,0,1))**2; x0 = ruido(len(t),r); a = filtra(x0,(500,1800),'band'); b = filtra(x0,(1800,7000),'band'); k = t/d; s = (a*(1-k)+b*k)*e*.55
        if n == 'sube': s += .3*np.sin(PI2*np.cumsum(260+520*k**2)/SR)*e*.5; p = T(.12); q = np.sin(PI2*np.cumsum(520+700*np.clip(p/.05,0,1))/SR)*np.exp(-p*38)*.5; s = np.concatenate([s, np.zeros(int(.1*SR))]); s[int(.36*SR):int(.36*SR)+len(q)] += q
        return s,-.12
    if n == 'vidrio': t = T(.8); return sum(g*np.sin(PI2*f*t+r.uniform(0,6))*np.exp(-t*w) for f,g,w in ((2093,.4,9),(3310,.28,13),(5120,.2,20),(7340,.12,30)))*np.minimum(1,t/.001)*.6+filtra(ruido(len(t),r)*np.exp(-t*160),4000,'high')*.3,0
    if n == 'sello': t = T(.3); return baja(np.sin(PI2*np.cumsum(70+120*np.exp(-t*50))/SR)*np.exp(-t*18)+filtra(ruido(len(t),r)*np.exp(-t*55),(300,2600),'band')*1.2),0
    if n == 'brote': return voz_brote(x),0
    if n == 'toque': t = T(.07); return (np.sin(PI2*np.cumsum(950-450*np.clip(t/.03,0,1))/SR)*np.exp(-t*75)*.7+filtra(ruido(len(t),r)*np.exp(-t*600),3000,'high')*.3),0
    if n == 'hoja': t = T(.2); return filtra(ruido(len(t),r)*(np.sin(np.pi*np.clip(t/.2,0,1))**1.3)*(1+.5*np.sin(PI2*(38+(x or 0)*3)*t)),(1300,8000),'band')*.75,.15*(-1)**int(x or 0)
    if n == 'cristal': return campanita(72+k0%12+[0,2,4,7,9,12,14,16,19][int(x or 0)%9]-(12 if k0%12 > 6 else 0),1.1)*.6,.25*(-1)**int(x or 0)
    if n == 'tecla': t = T(.05); return (filtra(ruido(len(t),r)*np.exp(-t*170),(1400,5200),'band')*1.1+np.sin(PI2*(310+r.uniform(-40,40))*t)*np.exp(-t*120)*.35),r.uniform(-.2,.2)
    if n == 'tic': t = T(.05); return np.sin(PI2*(700+45*(x or 0))*t)*np.exp(-t*85)*.7,.2*(-1)**int(x or 0)
    if n == 'campana': b = real('bell')[:int(2.2*SR)]; return baja(b/np.abs(b).max()*.55,300),None
    if n == 'alarma':
        d = float(x or 1.)
        if idv in ('10','29'): s = np.tile(chime(),4)[:int(d*SR)]*np.linspace(.6,1,int(d*SR)); return baja(s,60),0
        t = T(d); paso = 1/22; f = (t%paso); g = (t//paso).astype(int)%2; s = sum(a*np.sin(PI2*np.where(g,h*1.06,h)*t)*np.exp(-f*w) for h,a,w in ((1870,.5,22),(2790,.34,30),(4480,.24,45),(6100,.12,60))); return baja(s*.75*np.minimum(1,t/.004),40),0
    if n == 'ronca': t = T(1.1); e = np.sin(np.pi*np.clip(t/1.1,0,1))**2; return filtra(ruido(len(t),r)*(.6+.4*np.sin(PI2*24*t)),(120,520),'band')*e*1.5,.2
    if n == 'latido': t = T(.45); q = lambda a: np.where(t>=a,np.sin(PI2*52*(t-a))*np.exp(-np.maximum(t-a,0)*22),0); return np.tanh(2.2*(q(0)+.75*q(.17))),0
    if n == 'vibra': t = T(.32); return filtra(np.sign(np.sin(PI2*158*t))*(.6+.4*np.sin(PI2*31*t)),(110,900),'band')*np.sin(np.pi*np.clip(t/.32,0,1))**.3*.6,.35
    if n == 'interruptor': t = T(.12); return filtra(ruido(len(t),r)*(np.exp(-t*300)+.8*np.where(t>.035,np.exp(-(t-.035)*260),0)),(900,6000),'band')*1.6+.5*np.sin(PI2*90*t)*np.exp(-t*40),0
    if n == 'corcho': t = T(.3); return np.sin(PI2*np.cumsum(260+900*np.exp(-t*45))/SR)*np.exp(-t*20)+1.1*filtra(ruido(len(t),r)*np.exp(-t*90),(500,7000),'band'),0
    if n == 'goma':  # globo que rechina: agarra y suelta
        t = T(float(x or .4)); d = t[-1]; f = 520+380*(t/d)**1.5+60*np.sin(PI2*9*t); q = np.cumsum(f)/SR; s = 2*(q%1)-1; return filtra(s*(.55+.45*np.sign(np.sin(PI2*47*t))),(700,4200),'band')*np.sin(np.pi*np.clip(t/d,0,1))**.5,.1
    if n in ('inhala','exhala'):
        d = float(x or 4); t = T(d); k = t/d; z = ruido(len(t),r); a, c = filtra(z,(350,1100),'band'), filtra(z,(1100,3600),'band'); m = k if n == 'inhala' else 1-k; return (a*(1-m)+c*m)*(np.sin(np.pi*k**.8)**1.2 if n == 'inhala' else np.minimum(1,t/.12)*(1-k)**1.1)*.6,0
    raise SystemExit('falta el sonido '+n)
NIVEL = {'golpe':.5,'aire':.42,'sube':.42,'vidrio':.34,'sello':.7,'brote':.72,'toque':.5,'hoja':.5,'cristal':.42,'tecla':.4,'tic':.32,'campana':.75,'alarma':.55,'ronca':.35,'latido':.9,'vibra':.55,'interruptor':.75,'corcho':.7,'goma':.34,'inhala':.3,'exhala':.34}
def arma(idv, perfil=None, voz=None):
    sal = f"salida/{idv}{'-'+perfil if perfil else ''}"; m = json.load(open(sal+'.json')); pf = m['perfil']; bpm = m['bpm']; dur = m['dur']; pulsos = round(dur*bpm/60); r = np.random.default_rng(7); L = int(dur*SR)
    M = (musica(pf, bpm, pulsos, idv) if perfil else __import__('banda3').musica(idv, bpm, pulsos)); aut = np.ones(L); M = M[:L].copy(); S = np.zeros((L,2)); A = np.zeros((L,2)); k0 = TONO[idv] if perfil else __import__('banda3').TONO[idv]
    def tapa(a, b, g, s=.12): t = np.arange(L)/SR; nonlocal aut; aut = np.minimum(aut, 1-(1-g)*np.clip((t-a)/s+1,0,1)*np.clip((b-t)/s+1,0,1))
    for i,(t,n,g,x) in enumerate(m['sonidos']):
        if n.startswith('ambiente:'):
            p = n.split(':'); b = real(p[1]); d = float(x)-t; s = b[:int(d*SR)] if p[1] == 'bell' else np.resize(b[int(.5*SR):], (int(d*SR),2)).copy(); s = s/np.sqrt((s**2).mean())*(.05 if p[1] == 'bell' else .115 if perfil or t else .3)
            if len(p) > 2: s = sosfilt(butter(4,520/(SR/2),output='sos'),s,axis=0)*1.3
            f = min(len(s)//2, int(.14*SR)); s[:f] *= np.linspace(0,1,f)[:,None]; s[-f:] *= np.linspace(1,0,f)[:,None]; pon(A,t,s,g); continue
        if n == 'silencio': tapa(t, float(x), 0., .03); continue
        s,pan = efecto(n, x, r, k0, idv, i); pon(S,t,s,g*NIVEL[n]*(1.5 if n == 'alarma' and idv == '04' and not perfil else 1),pan or 0.)
        if n == 'alarma': tapa(t, t+float(x or 1), .3 if perfil or idv != '04' else .6)
    if idv == '08': tapa(-1, dur, .3 if perfil else .6); t = np.arange(L)/SR
    S = S+sala(S,.7,7000,5)*.13; x = M*aut[:,None]*.62+S+A
    if voz is not None:
        v = voz[:L]; v = np.pad(v,(0,L-len(v))); e = np.sqrt(sosfiltfilt(butter(1,6/(SR/2),output='sos'),v**2).clip(0)); g = 1-.68*np.clip(e/.05,0,1); x = x*np.minimum(1,sosfiltfilt(butter(1,5/(SR/2),output='sos'),g))[:,None]+v[:,None]*1.05
    f = int(.05*SR); x[-f:] *= np.linspace(1,0,f)[:,None]; x[:240] *= np.linspace(0,1,240)[:,None]; x /= max(1e-9,np.abs(x).max()); return sal, x*.89, m
def guarda(ruta, x):
    # sonoridad de redes: −14 LUFS y pico real −1 dB
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_f32le',ruta+'.tmp.wav'],input=x.astype(np.float32).tobytes(),check=True)
    q = subprocess.run(['ffmpeg','-hide_banner','-i',ruta+'.tmp.wav','-af','loudnorm=I=-14:TP=-1:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr; I = float(json.loads(q[q.rindex('{'):])['input_i'])
    subprocess.run(['ffmpeg','-v','error','-y','-i',ruta+'.tmp.wav','-af',f'volume={-14-I:.2f}dB,alimiter=limit=0.86:attack=2:release=60:level=disabled','-ar',str(SR),'-c:a','pcm_s16le',ruta],check=True); subprocess.run(['rm',ruta+'.tmp.wav'])
if __name__ == '__main__':
    a = sys.argv[1:]; pf = a[a.index('--perfil')+1] if '--perfil' in a else None; sal,x,m = arma(a[0], pf); guarda(sal+'.wav', x); print(a[0], m['perfil'], f"{len(x)/SR:.2f}s")
