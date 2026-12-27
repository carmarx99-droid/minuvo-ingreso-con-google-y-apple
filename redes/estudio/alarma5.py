import numpy as np,json,wave
w=wave.open('vid/5.wav','rb');sr=w.getframerate();A=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32767
w.close();A=A.copy();m=json.load(open('vid/5/marcas.json'))
def chime():
    o=np.zeros(int(sr*1.9))
    for at,hz,g in((0,988,1),(.19,1319,.92),(.38,988,1),(.57,1319,.92)):
        i=np.arange(int(at*sr),len(o));t=i/sr-at;q=2*np.pi*hz*t
        o[i]+=.46*g*np.minimum(1,t/.006)*(np.sin(q)*np.exp(-t/.17)+.32*np.sin(2*q)*np.exp(-t/.09)+.2*np.sin(3.9*q)*np.exp(-t/.03))
    return o
c=np.tile(chime(),3)
t=np.arange(len(A))/sr;baja=1-.6*((t>m['fuerte'])&(t<m['fin']));k=int(.15*sr);baja=np.convolve(baja,np.ones(k)/k,'same');A*=baja[:,None]
for a,b,g in(('fuerte','bajito',.8),('bajito','fin',.2)):
    i=int(m[a]*sr);n=int((m[b]-m[a])*sr);s=c[:n]*g;f=int(.05*sr);s[-f:]*=np.linspace(1,0,f);A[i:i+n]+=s[:,None]
A=np.clip(A,-1,1);w=wave.open('vid/5.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((A*32767).astype('<i2').tobytes())
