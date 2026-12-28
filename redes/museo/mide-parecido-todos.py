import re,sys
from multiprocessing import Pool
src=open('mide-parecido.py').read().split('X=[rasgos')[0]; exec(src)
ids=[f'{i:02d}' for i in range(1,17)]+['21','22','23','24','26','27','28','29','30','31','32','33']
X={i:rasgos(lee(f'salida/{i}.wav')) for i in ids}
P=[(a,b) for n,a in enumerate(ids) for b in ids[n+1:] if b>'20']
f=lambda p:(float(par(X[p[0]],X[p[1]])),*p)
def g(p): return f(p)
if __name__=='__main__':
    with Pool(4) as q: R=sorted(q.map(g,P,chunksize=8),reverse=True)
    print('pares',len(R),'medio %.2f'%(sum(r[0] for r in R)/len(R)),[(round(a,2),b,c) for a,b,c in R[:7]])
    for i in ids[16:]:
        x=lee(f'salida/{i}.wav'); r=lambda a:20*np.log10(np.sqrt((a**2).mean())+1e-9); print(i,'primer .5s %.1f | todo %.1f | pico %.2f | huecos %d'%(r(x[:8000]),r(x),abs(x).max(),sum(r(x[k:k+4000])<-45 for k in range(0,len(x)-14000,4000))))
