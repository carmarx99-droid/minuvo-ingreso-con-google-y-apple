"""Voz humana (o neuronal) sobre un video de El Museo, sin acelerarla ni cambiarle el tono.
python voz.py ID grabacion.m4a  ->  salida/ID-voz.wav
La persona lee las frases del guion con una pausa clara entre una y otra. Aquí se recorta el silencio muerto según la velocidad del video,
se limpia, y cada frase arranca con su titular. La música baja sola mientras habla."""
import numpy as np, sys, json, subprocess, suena as s
from scipy.signal import butter, sosfilt, sosfiltfilt
SR = s.SR; PAUSA = {'alarma':.09,'guiada':.22,'silencio':.45}
def lee(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
def tramos(x):
    h = int(.01*SR); n = len(x)//h; e = np.sqrt((x[:n*h].reshape(n,h)**2).mean(1))+1e-9; db = 20*np.log10(e); u = max(np.percentile(db,10)+9, db.max()-38); on = db > u; L = []; i = 0
    while i < n:
        if on[i]:
            j = i
            while j < n and on[j:j+9].any(): j += 1
            if j-i >= 6: L.append([max(0,i-3)*h, min(n,j+5)*h])
            i = j
        else: i += 1
    return L
def limpia(v):
    v = sosfilt(butter(2,85/(SR/2),'high',output='sos'),v); v = v-.25*sosfilt(butter(1,[220/(SR/2),420/(SR/2)],'band',output='sos'),v)+.35*sosfilt(butter(1,[2600/(SR/2),5200/(SR/2)],'band',output='sos'),v)
    b = sosfiltfilt(butter(2,[5600/(SR/2),9500/(SR/2)],'band',output='sos'),v); lp = butter(1,40/(SR/2),output='sos'); eb = np.sqrt(sosfiltfilt(lp,b**2).clip(1e-12)); ev = np.sqrt(sosfiltfilt(lp,v**2).clip(1e-12)); v = v-b*(1-np.minimum(1,(.32*ev+1e-5)/eb))   # quita las eses que pican
    e = np.sqrt(sosfiltfilt(butter(1,12/(SR/2),output='sos'),v**2).clip(1e-10)); r = np.percentile(e[e>e.max()*.1],60); g = np.where(e>r,(r/e)**.55,1); v = v*g; return v/np.sqrt((v[np.abs(v)>.02*np.abs(v).max()]**2).mean())*.15
def parte(L, textos):
    """Reparte los trozos de voz entre las frases: por cuánto debería durar cada una y por dónde están las pausas largas."""
    N = len(textos); n = len(L)
    if n < N: return [[q] for q in L]
    p = np.array([sum(5 if c.isdigit() else c.isalpha() for c in t)+2. for t in textos]); hab = [(b-a)/SR for a,b in L]; esp = p/p.sum()*sum(hab); C = np.full((N+1,n+1),1e9); D = np.zeros((N+1,n+1),int); C[0,0] = 0; ac = np.concatenate([[0],np.cumsum(hab)])
    for k in range(1,N+1):
        for j in range(k,n+1):
            for i in range(k-1,j):
                h = (L[i][0]-L[i-1][1])/SR if i else 0; c = C[k-1,i]+((ac[j]-ac[i]-esp[k-1])/(.3+.35*esp[k-1]))**2-2.5*min(h,.9)
                if c < C[k,j]: C[k,j] = c; D[k,j] = i
    fr = []; j = n
    for k in range(N,0,-1): i = D[k,j]; fr.append(L[i:j]); j = i
    return fr[::-1]
def monta(idv, f, perfil=None):
    m = json.load(open(f"salida/{idv}{'-'+perfil if perfil else ''}.json")); pf = m['perfil']; ti = [t[0] for t in m['titulos']]; x = lee(f); L = tramos(x); N = len(ti); fr = parte(L, [t[2] for t in m['titulos']])
    if len(fr) != N: print(f'ojo: oí {len(fr)} frases y el video tiene {N}. Deja una pausa clara entre frases')
    out = np.zeros(int(m['dur']*SR)); fin = -1; F = int(.006*SR)
    print("  empiezan en", [round(g[0][0]/SR,2) for g in fr])
    for k,g in enumerate(fr):
        tr = []
        for i,(p,q) in enumerate(g):
            y = x[p:q].copy(); y[:F] *= np.linspace(0,1,F); y[-F:] *= np.linspace(1,0,F); tr.append(y)
            if i < len(g)-1: tr.append(np.zeros(int(max(0,min(PAUSA[pf],(g[i+1][0]-q)/SR))*SR)))
        y = np.concatenate(tr); t = max(ti[min(k,N-1)]+(.05 if k == 0 else .0), fin+PAUSA[pf]); i = int(t*SR); y = y[:max(0,len(out)-i)]; out[i:i+len(y)] += y; fin = t+len(y)/SR; print(f'  frase {k+1}: entra {t:.2f}s (titular {ti[min(k,N-1)]:.2f}), dura {len(y)/SR:.2f}s')
    if fin > m['dur']-.15: print('ojo: la voz no cabe; acorta una frase')
    sal,mix,_ = s.arma(idv, perfil, limpia(out)); s.guarda(sal+'-voz.wav', mix); print(sal+'-voz.wav')
if __name__ == '__main__': a = sys.argv[1:]; pf = a[a.index('--perfil')+1] if '--perfil' in a else None; monta(a[0], a[1], pf)
