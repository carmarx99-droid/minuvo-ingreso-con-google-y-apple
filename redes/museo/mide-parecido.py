import numpy as np, subprocess
from scipy.signal import stft
import glob,re
ids=sorted(m[1] for f in glob.glob('salida/*.wav') if (m:=re.fullmatch(r'salida/(\d\d)\.wav',f)))
def lee(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
def rasgos(x):
    f,t,Z=stft(x,16000,nperseg=2048,noverlap=1536); A=np.abs(Z); b=np.geomspace(60,7500,33); M=np.stack([A[(f>=b[i])&(f<b[i+1])].mean(0) if ((f>=b[i])&(f<b[i+1])).any() else A[np.argmin(abs(f-b[i]))] for i in range(32)]); L=np.log(M+1e-5)
    return L
def par(a,b): # mejor parecido con cualquier desfase: melodía+ritmo+timbre en el tiempo
    n=min(a.shape[1],b.shape[1])-60; best=-1
    d=lambda q:(np.diff(q,axis=1).clip(0)-np.diff(q,axis=1).clip(0).mean(1,keepdims=True))
    A,B=d(a),d(b)
    for s in range(0,56,2):
        for u,v in((A[:,s:s+n],B[:,:n]),(A[:,:n],B[:,s:s+n])): best=max(best,(u*v).sum()/np.sqrt((u**2).sum()*(v**2).sum()))
    return best
X=[rasgos(lee(f'salida/{i}.wav')) for i in ids]; S=np.array([[par(X[i],X[j]) if j>i else 0 for j in range(len(ids))] for i in range(len(ids))]); o=np.argsort(-S.ravel())[:6]; print('parecido medio %.2f'%S[np.triu_indices(len(ids),1)].mean(),'| pares mas parecidos',[(ids[k//len(ids)],ids[k%len(ids)],round(float(S.ravel()[k]),2)) for k in o])
for i in ids:
    x=lee(f'salida/{i}.wav'); r=lambda a:20*np.log10(np.sqrt((a**2).mean())+1e-9); print(i,'primer 0.5s %.1f dB  primer 1s %.1f  todo %.1f  pico %.2f  huecos>0.25s: %d'%(r(x[:8000]),r(x[:16000]),r(x),abs(x).max(),sum(r(x[k:k+4000])<-45 for k in range(0,len(x)-6000,4000))))
