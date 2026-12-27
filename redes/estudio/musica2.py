import numpy as np,json,sys,wave
SR=44100; v=sys.argv[1]; m=json.load(open(f'vid/{v}/t.json')); D=m['dur']; N=int(SR*(D+.1)); L=np.zeros(N);R=np.zeros(N); k9=int(v.split('-')[0]); rng=np.random.default_rng(k9)
bpm=[0,96,88,80,72,92,84,100,90,104,98,108][k9]; tr=[0,0,-2,3,-4,2,-3,1,0,2,-3,4][k9]; b=60/bpm
def f(n): return 440*2**((n+tr-69)/12)
def put(t,s,g,pan=0):
    i=int(t*SR); s=s[:max(0,N-i)]; L[i:i+len(s)]+=s*g*(1-pan)*.7; R[i:i+len(s)]+=s*g*(1+pan)*.7
def pluck(n,d=1.6):
    t=np.arange(int(SR*d))/SR;q=f(n); return (np.sin(2*np.pi*q*t)*np.exp(-t*3.2)+.35*np.sin(2*np.pi*q*3.01*t)*np.exp(-t*9)+.12*np.sin(2*np.pi*q*6.2*t)*np.exp(-t*22))*np.minimum(1,t*500)
def pad(n,d):
    t=np.arange(int(SR*d))/SR;q=f(n);e=np.minimum(1,t/.5)*np.minimum(1,(d-t)/.5); return sum(np.sin(2*np.pi*q*k*t)/w for k,w in((.998,1),(1.002,1),(2,5)))*e
def bass(n,d):
    t=np.arange(int(SR*d))/SR;return np.tanh(1.5*np.sin(2*np.pi*f(n)*t))*np.exp(-t*2.2)*np.minimum(1,t*200)
def kick():
    t=np.arange(int(SR*.3))/SR;return np.sin(2*np.pi*(48*t+9*(1-np.exp(-t*28))))*np.exp(-t*13)
def shk():
    t=np.arange(int(SR*.07))/SR;x=rng.standard_normal(len(t));return np.diff(x,prepend=0)*np.exp(-t*60)
prog=[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,65]]; pat=[0,2,1,3,2,1,3,2]
t=0;bar=0
while t<D:
    c=prog[bar%4]; [put(t,pad(n-12,4*b+.4),.035,p) for n,p in zip(c,(-.5,.5,-.2,.2))]
    put(t,bass(c[0]-24,2*b),.22);put(t+2.5*b,bass(c[0]-24,b),.16)
    for i,p in enumerate(pat): put(t+i*b/2,pluck(c[p]+12*(1 if i in(3,6) else 0)),.13*(.8+.3*rng.random()),(-.35,.35)[i%2])
    if bar>0:
        for k in(0,2): put(t+k*b,kick(),.42)
        for k in range(8): put(t+k*b/2,shk(),.018 if k%2 else .009,.3)
    t+=4*b;bar+=1
for q in m['taps']:
    x=np.arange(int(SR*.09))/SR; put(q,np.sin(2*np.pi*(900*x+1500*x*x))*np.exp(-x*55),.3)
def golpe():
    t=np.arange(int(SR*.45))/SR;return np.tanh(2*np.sin(2*np.pi*(52*t+7*(1-np.exp(-t*30))))*np.exp(-t*9))+.25*rng.standard_normal(len(t))*np.exp(-t*70)
def aire(d=.32):
    t=np.arange(int(SR*d))/SR;x=np.convolve(rng.standard_normal(len(t)),np.ones(9)/9,'same');return x*np.sin(np.pi*t/d)**2
def campana():
    t=np.arange(int(SR*1.4))/SR;return sum(np.sin(2*np.pi*f(84)*r*t)*np.exp(-t*q)/w for r,q,w in((1,3,1),(1.5,3.5,2),(2.76,7,4)))
for q,k in m.get('son',[]):
    if k=='golpe': put(q,golpe(),.5)
    if k=='aire': put(max(0,q-.16),aire(),.55)
    if k=='campana': put(q,campana(),.22)
def rev(x):
    o=x.copy()
    for d,g in((.031,.28),(.047,.24),(.071,.2),(.113,.15),(.171,.1)): k=int(d*SR); o[k:]+=x[:-k]*g
    return o
A=np.stack([rev(L),rev(R)],1); e=np.minimum(1,(np.arange(N)/SR)/.05)*np.clip((D-np.arange(N)/SR)/1.2,0,1); A=np.tanh(A*1.25)*e[:,None]; A*=.8/np.abs(A).max()
w=wave.open(f'vid/{v}.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((A*32767).astype('<i2').tobytes())
