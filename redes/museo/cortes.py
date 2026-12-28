import subprocess,numpy as np,sys,json
for i in sys.argv[1:]:
    w,h=90,160; a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'salida/{i}-mudo.mp4','-vf',f'scale={w}:{h}','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout,np.uint8).reshape(-1,h,w,3).astype(float)
    d=np.abs(np.diff(a,axis=0)).mean((1,2,3)); m=json.load(open(f'salida/{i}.json')); c=[k for k in range(len(d)) if d[k]>14 and d[k]==d[max(0,k-4):k+5].max()]; raros=[k for k in range(1,len(d)) if d[k]>14 and d[k-1]>14 and np.abs(a[k+1]-a[k-1]).mean()<5]; luz=a.mean((1,2,3))
    print(i,m['perfil'],len(a),'cuadros; cortes',len(c),'cada %.2fs'%(m['dur']/(len(c)+1)),[round((k+1)/30,2) for k in c],'destellos',raros,'luz min/max %.0f/%.0f'%(luz.min(),luz.max()))
