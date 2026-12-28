import json,base64,subprocess,os,sys
sys.path.insert(0,'plan'); from datos import V
K='id dia hora turno gancho sala pantalla brote angulo perfil voz metrica meta palabra pie yt guion'.split(); out=[]
for v in V:
    d=dict(zip(K,v)); m=json.load(open(f"salida/{d['id']}.json")); f=f"final/museo-{d['id']}.mp4"; f=f if os.path.exists(f) else 'final/museo-01.mp4'
    j=subprocess.run(['ffmpeg','-v','error','-ss','0.1','-i',f,'-frames:v','1','-vf','scale=400:-2','-q:v','5','-f','mjpeg','-'],capture_output=True,check=True).stdout
    d['img']='data:image/jpeg;base64,'+base64.b64encode(j).decode(); d['bpm']=round(m['bpm']); d['dur']=str(round(m['dur'],1)).replace('.',','); out.append(d)
P=[dict(n='Alarma',bpm=140,c=2,corte='Meta: 0,86 s. Medido: de 0,9 a 2,3 s',pausa='0,09 s entre frases',mus='Bombo saltado, palmas y acordes cortos, en tono mayor',amb='Casi seco; la alarma real en el 10',pub='Quien pasa rápido: 16 a 24 años, noche',emo='Sorpresa y juego',vid='02, 03, 04, 09, 10, 15'),
 dict(n='Visita guiada',bpm=108,c=4,corte='Meta: 1,9 s. Medido: de 1,3 a 2,1 s',pausa='0,22 s entre frases',mus='Bajo con ritmo, marimba, guitarra y chasquidos',amb='Eco corto de sala',pub='Quien compara antes de probar: 20 a 35 años',emo='Curiosidad y confianza',vid='01, 06, 11, 12, 13'),
 dict(n='Sala en silencio',bpm=84,c=4,corte='Meta: 2,9 s. Medido: de 1,9 a 2,9 s',pausa='0,45 s: el silencio cuenta',mus='Piano eléctrico cálido y golpe suave, alegre y lento',amb='Lluvia, olas, río y campana de la app',pub='Quien está cansado o estudia: mañana y fin de semana',emo='Alivio',vid='05, 07, 08, 14'),
 dict(n='Respiración',bpm=120,c=4,corte='Al ritmo de la app: 4 s para tomar aire y 6 para soltarlo',pausa='Sin prisa',mus='Arpa que sube y baja, voces suaves y latido',amb='Aire que entra y sale',pub='Quien cierra el domingo pensando en el lunes',emo='Calma',vid='16')]
dens=open('plan/densidad.txt').read().strip() if os.path.exists('plan/densidad.txt') else ''
h=open('plan/pagina.html').read()
j=lambda x:json.dumps(x,ensure_ascii=False).replace('</','<\\/')
h=h.replace('/*V*/[]',j(out)).replace('/*P*/[]',j(P)).replace("/*D*/''",j(dens)); open('plan/index.html','w').write(h); print(len(h)//1024,'KB')
