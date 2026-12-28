import numpy as np, suena as s, sys
from scipy.signal import welch
for idv,pf,bpm,p in (('01','guiada',108,30),('02','alarma',140,36),('03','alarma',140,34),('05','silencio',84,20),('07','silencio',84,20),('12','guiada',108,30)):
    x=s.musica(pf,bpm,p,idv).mean(1); f,P=welch(x,s.SR,nperseg=8192); tot=P.sum(); b=[10*np.log10(P[(f>=a)&(f<c)].sum()/tot) for a,c in ((20,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000))]
    # claridad tonal: energia fuera de la escala mayor de la pieza
    X=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2; fr=np.fft.rfftfreq(len(x),1/s.SR); k=(fr>90)&(fr<1200); pc=np.round(69+12*np.log2(fr[k]/440)).astype(int)%12; h=np.bincount(pc,X[k],12); h/=h.sum(); esc=[(s.TONO[idv]+i)%12 for i in (0,2,4,5,7,9,11)]
    print(idv,pf,' '.join(f'{v:6.1f}' for v in b),'cresta %.1f dB'%(20*np.log10(np.abs(x).max()/x.std())),'en escala %.0f%%'%(100*h[esc].sum()))
