from PIL import Image,ImageDraw,ImageFont
import shutil
S='/tmp/claude-0/s/051668647228/scratchpad/ig/';R='/home/user/minuvo-ingreso-con-google-y-apple/redes/';K=S+'kit/'
V={1:'lanza-1-otra-vez',2:'video-1-dos-minutos',3:'lanza-3-quien-se-queja',4:'video-3-sin-energia',6:'video-8-siembra-tu-meta',7:'video-6-tu-2027',8:'video-2-fallaste-ayer',9:'video-5-en-grupo',10:'lanza-2-manana-empiezo',11:'video-4-enfoque-lluvia',12:'video-7-como-instalar'}
j=lambda a,b:Image.open(a).convert('RGB').save(b,quality=93)
for n,v in V.items():
    shutil.copy(f'{R}{v}.mp4',f'{K}1-publicaciones/{n:02d}-video.mp4'); j(f'{S}p{n:02d}.png',f'{K}1-publicaciones/{n:02d}-portada.jpg')
for i in range(1,6): j(f'{R}carrusel/carrusel-que-planta-eres-{i}.png',f'{K}1-publicaciones/05-carrusel/05-{i}.jpg')
N={1:('Empieza aquí',4),2:('Cómo va',4),3:('Brote',3),4:('Precios',4)}
for h,(t,c) in N.items():
    d=f'{K}2-destacadas/{h}-{t}';__import__('os').makedirs(d)
    for i in range(1,c+1): j(f'{S}h{h}-{i}.png',f'{d}/{h}-historia-{i}.jpg')
    j(f'{S}d{h}.png',f'{d}/{h}-PORTADA.jpg')
__import__('os').makedirs(f'{K}2-destacadas/5-Comunidad (después)'); j(S+'d5.png',f'{K}2-destacadas/5-Comunidad (después)/5-PORTADA.jpg')
# Vista previa: lo más nuevo arriba, recorte 3:4
W=1080;g=6;c=(W-2*g)//3;hh=c*4//3
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',26)
o=Image.new('RGB',(W,300+4*(hh+g)),'white');d=ImageDraw.Draw(o)
for i,(h,t) in enumerate([(1,'Empieza aquí'),(2,'Cómo va'),(3,'Brote'),(4,'Precios')]):
    a=Image.open(f'{S}d{h}.png').convert('RGB').crop((130,550,950,1370)).resize((180,180),Image.LANCZOS);m=Image.new('L',(720,720),0);ImageDraw.Draw(m).ellipse((0,0,719,719),fill=255)
    x=60+i*260;o.paste(a,(x,30),m.resize((180,180),Image.LANCZOS));d.text((x+90,232),t,font=F,fill='#111',anchor='mt')
for k,n in enumerate(range(12,0,-1)):
    if n==5: a=Image.open(R+'carrusel/carrusel-que-planta-eres-1.png').convert('RGB').crop((33,0,1047,1350))
    else: a=Image.open(f'{S}p{n:02d}.png').convert('RGB').crop((0,240,1080,1680))
    o.paste(a.resize((c,hh),Image.LANCZOS),(k%3*(c+g),300+k//3*(hh+g)))
o.save(S+'vista-previa.png')
