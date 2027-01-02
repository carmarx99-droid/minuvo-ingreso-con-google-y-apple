"""Muestra de 14 s en 3D: montaña, enemigos, celular gigante y pila de colores.
Uso: python blender/muestra.py ancho muestras [cuadros separados por coma | desde:hasta]   → public/muestra/NNN.png (30 por segundo)"""
import bpy, math, sys, random
from pathlib import Path
from mathutils import Vector
R=Path(__file__).resolve().parents[1]
src=(R/'blender/brote.py').read_text(); exec(src[:src.index('ACC={')], globals())
W=int(sys.argv[1]); MS=int(sys.argv[2]); cual=sys.argv[3] if len(sys.argv)>3 else '0:420'
cuadros=range(*map(int,cual.split(':'))) if ':' in cual else [int(x) for x in cual.split(',')]
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(7)
def mate(n,h,rug=.75,emite=0):
    if n in MAT: return MAT[n]
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(h); b.inputs['Roughness'].default_value=rug
    if emite: b.inputs['Emission Color'].default_value=lin(h); b.inputs['Emission Strength'].default_value=emite
    MAT[n]=m; return m
def caja(n,dim,loc,m,r=.25,p=None):
    """Caja de esquinas redondas."""
    x,y,z=(d/2 for d in dim); v=[(sx*x,sy*y,sz*z) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.materials.append(m); o=link(bpy.data.objects.new(n,me),p); o.location=loc
    b=o.modifiers.new('b','BEVEL'); b.width=min(r,min(dim)*.49); b.segments=6; b.limit_method='NONE'
    for q in o.data.polygons: q.use_smooth=True
    return o
def esfera(rad,loc,m,esc=(1,1,1),p=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=rad); o=bpy.context.object; o.location=loc; o.scale=esc; o.data.materials.append(m); o.parent=p; return smooth(o,0)
def cono(r1,r2,alto,loc,m,p=None,bisel=.3,lados=64):
    bpy.ops.mesh.primitive_cone_add(vertices=lados,radius1=r1,radius2=r2,depth=alto); o=bpy.context.object; o.location=loc; o.data.materials.append(m); o.parent=p
    b=o.modifiers.new('b','BEVEL'); b.width=bisel; b.segments=6; smooth(o,0); return o
def capsula(a,b,r,m,p=None):
    a,b=Vector(a),Vector(b); d=b-a; c=bpy.data.curves.new('k','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.use_fill_caps=True
    s=c.splines.new('POLY'); s.points.add(1); s.points[0].co=(*a,1); s.points[1].co=(*b,1); o=link(bpy.data.objects.new('k',c),p); c.materials.append(m)
    for q in(a,b): esfera(r,q,m,p=p)
    return o
TTF=bpy.data.fonts.load(str(R/'.cache/gabarito.ttf'))
def texto(s,tam,loc,m,p=None,centro=True):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.font=TTF; c.size=tam; c.align_x='CENTER' if centro else 'LEFT'; c.align_y='CENTER'; c.extrude=.012; c.offset=tam*.012
    o=link(bpy.data.objects.new('t',c),p); o.location=loc; o.rotation_euler=(math.pi/2,0,0); c.materials.append(m); return o
TINTA=mate('tinta','#1D2B25',.5); BLANCO=mate('blanco','#F7F4EC'); ROJO=mate('rojo','#E4553F')

# ================= la montaña =================
roca=mate('roca','#6F8F86'); pasto=mate('pasto','#9DC7A0'); nieve=mate('nieve','#F2EEE3'); lejos=mate('lejos','#A9BCC9'); lejos2=mate('lejos2','#C4D1DA')
caja('suelo',(60,40,2),(0,6,-1.0),mate('tierra','#86A98E'),.5)
PASOS=[(-2.4,0),(-.8,.75),(.8,1.5),(2.4,2.25),(4.0,3.0)]
for i,(x,z) in enumerate(PASOS[1:],1):
    caja('paso',(1.75,3.2,z+.4),(x,.4,z/2-.2),roca,.34); caja('tapa',(1.86,3.3,.3),(x,.4,z-.12),pasto,.15)
for x,y,r,h,m in((-7,16,6,11,lejos),(6,20,8,15,lejos),(-1,30,11,21,lejos2),(11,12,4,7,lejos)):
    cono(r,.5,h,(x,y,h/2-.5),m,bisel=.5); cono(r*.3+.25,.45,h*.27,(x,y,h*.88-.4),nieve,bisel=.4)
def arbol(x,y,z,s):
    capsula((x,y,z),(x,y,z+.5*s),.1*s,mate('tronco','#8A6A52'))
    for k,(r,a) in enumerate(((.55,.75),(.44,1.25),(.3,1.7))): cono(r*s,.05,.75*s,(x,y,z+a*s),mate('pino','#4F8B6C'),bisel=.12*s)
for x,y,s in((-4.6,3,1.5),(-3.4,5,1.1),(3.2,5.5,1.6),(5.6,3.5,1.2),(-6,7,1.7),(1,8,1.2)): arbol(x,y,0,s)
for x in(-3.6,-1.7,2.9,4.9): esfera(.28,(x,-1.5,.05),roca,(1.3,1,.7))
# ---- Procrastinación: un reloj pesado, cejas en triángulo
reloj=empty('reloj')
def cara_enemiga(p,y,z,s=1,parpado=False):
    for l in(-1,1):
        esfera(.17*s,(l*.3*s,y,z),BLANCO,(1,.5,1),p); esfera(.085*s,(l*.27*s,y-.1*s,z-.02),TINTA,(1,.5,1),p)
        if parpado: esfera(.18*s,(l*.3*s,y-.03,z+.09*s),mate('parpado','#8E7DBD'),(1.05,.55,.55),p)
        else:
            c=cono(.17*s,.02,.5*s,(l*.3*s,y-.06,z+.27*s),TINTA,p,.03,3); c.rotation_euler=(0,math.radians(l*-68),0)
caja('cuerpo_r',(1.5,.9,1.5),(0,0,.95),mate('reloj','#C9574A',.6),.38,reloj)
cono(.56,.56,.1,(0,-.47,.85),BLANCO,reloj,.04).rotation_euler=(math.pi/2,0,0)
capsula((0,-.55,.85),(0,-.55,1.22),.045,TINTA,reloj); capsula((0,-.55,.85),(.3,-.55,.72),.045,TINTA,reloj)
cara_enemiga(reloj,-.47,1.52,.85)
for l in(-1,1): capsula((l*.4,0,.3),(l*.55,0,.05),.13,mate('pata','#8F382F'),reloj); esfera(.28,(l*.48,0,1.85),mate('campanita','#E9A25F',.45),(1,1,.8),reloj)
# ---- Pereza: un sofá blando que quiere atraparte
sofa=empty('sofa'); lila=mate('sofa','#9F8CCB',.9); lila2=mate('sofa2','#B6A6DB',.9)
caja('asiento',(2.5,1.2,.7),(0,0,.42),lila,.33,sofa); caja('espalda',(2.5,.55,1.25),(0,.45,1.15),lila2,.27,sofa)
for l in(-1,1): caja('brazo',(.52,1.25,1.05),(l*1.18,0,.75),lila2,.25,sofa)
cara_enemiga(sofa,.14,1.3,.9,parpado=True)
capsula((-.16,.15,.98),(.16,.15,.98),.045,TINTA,sofa)
brazos=[]
for l in(-1,1):
    e=empty('tentaculo',(l*1.2,-.2,.9),sofa); capsula((0,0,0),(-l*.55,-.55,.15),.16,lila,e); esfera(.23,(-l*.62,-.62,.17),lila2,p=e); brazos.append(e)
nubes=[esfera(r,(x,y,z),mate('nube','#D9D2EC',1),(1.3,1,.85)) for x,y,z,r in((-1,1.4,2.9,.55),(-.3,1.5,3.15,.7),(.5,1.4,2.95,.5))]
def zetas():
    return [texto('z',.45+.2*i,(0,0,0),TINTA) for i in range(3)]
ZZ=zetas()

XC=-40
caja('suelo_c',(34,40,2),(XC,6,-1.0),mate('tierra','#86A98E'),.5)
for x,y,r_,h,m in((-6,18,6,10,lejos),(5,24,9,14,lejos2),(11,14,4,6,lejos)):
    cono(r_,.5,h,(XC+x,y,h/2-.5),m,bisel=.5); cono(r_*.3+.25,.45,h*.27,(XC+x,y,h*.88-.4),nieve,bisel=.4)
for x,y,e in((-3.6,4,1.4),(-2.6,7,1.1),(3.4,6,1.6),(4.6,3,1.1),(.4,9,1.3)): arbol(XC+x,y,0,e)
for x in(-2.9,3.1): esfera(.3,(XC+x,-1.2,.05),roca,(1.3,1,.7))

# ================= la cima =================
X2=40
cono(7,3.4,5,(X2,1,-2.9),roca,bisel=.8); cono(3.75,3.45,.5,(X2,1,-.35),nieve,bisel=.22)
for x,y,r,h in((-9,14,5,8),(8,18,7,11),(0,34,12,17),(-14,26,8,12)): cono(r,.6,h,(X2+x,y,h/2-7),lejos2,bisel=.6)
for i in range(11):
    x=X2+random.uniform(-11,11); y=random.uniform(5,16); z=random.uniform(-5,-1.5)
    for k in range(3): esfera(random.uniform(.6,1.1),(x+k*.8-.8,y,z+random.uniform(-.2,.2)),mate('niebla','#E9EEF0',1),(1.4,1,.7))
antes=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=str(R/'public/telefono.glb'))
cel=empty('celular',(X2,1.6,3.55)); 
for o in set(bpy.data.objects)-antes:
    if not o.parent and o is not cel: o.parent=cel
    if o.type=='MESH' and o.name.startswith('pantalla'):
        m=bpy.data.materials.new('pantalla_app'); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(str(R/'public/app/brote.png'))
        b.inputs['Base Color'].default_value=(0,0,0,1); b.inputs['Roughness'].default_value=.5; t.links.new(i.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=1
        uv=t.nodes.new('ShaderNodeUVMap'); uv.uv_map=o.data.uv_layers[0].name; mp=t.nodes.new('ShaderNodeMapping'); t.links.new(uv.outputs['UV'],mp.inputs['Vector']); t.links.new(mp.outputs['Vector'],i.inputs['Vector'])
        o.data.materials.clear(); o.data.materials.append(m)
cel.scale=(.8,)*3

# ================= dentro: la pila =================
X3=80
caja('fondo',(30,1,40),(X3,3.6,6),mate('crema','#F3E9D6',1),.2); caja('piso3',(30,14,1),(X3,0,-.5),mate('arena','#DCC8A4',1),.3)
for x,z,r,c in((-3.6,8.6,.7,'#BFE8CF'),(3.9,6.8,.55,'#F8BFB0'),(-4.1,2.4,.5,'#D6CBF4'),(3.5,10,.9,'#F8DC8F')): esfera(r,(X3+x,2.4,z),mate('deco'+c,c,.8))
TAREAS=[('Leer 20 páginas','#A9DFBE'),('Gimnasio','#F5D272'),('Ordenar el cuarto','#F4A797'),('Curso de inglés','#C4B3EE')]
ZC=[4.65,3.68,2.71,1.74]; ALTO=.82; cartas=[]
def lapiz(p,x):
    e=empty('lapiz',(x,-.24,0),p); e.rotation_euler.y=math.radians(40); m=mate('lapiz','#4B5A53',.6)
    capsula((0,0,-.1),(0,0,.14),.045,m,e); cono(.045,.005,.09,(0,0,-.19),m,e,.005,16).rotation_euler.x=math.pi
for i,(n,c) in enumerate(TAREAS):
    e=empty('carta',(X3-1.62,0,ZC[i])); caja('c',(3.0,.42,ALTO),(0,0,0),mate('carta'+c,c,.7),.24,e); texto(n,.31,(-1.28,-.235,0),TINTA,e,False); lapiz(e,1.22); cartas.append(e)
inn=empty('inn',(X3-1.62,0,.77)); caja('c',(3.0,.42,ALTO),(0,0,0),BLANCO,.24,inn); texto('Enviar la propuesta',.27,(-1.28,-.235,.09),TINTA,inn,False); texto('Innegociable',.2,(-1.28,-.235,-.2),mate('oro_t','#9A6A10'),inn,False); lapiz(inn,1.22)
aro=caja('aro',(3.18,.22,1.0),(0,.14,0),mate('oro','#F2B62E',.5,1.6),.34,inn)
for i in range(4):
    m=mate('hueco','#E4D5B8',1); caja('hueco',(2.9,.1,.74),(X3+1.62,.3,ZC[i]),m,.2)
for x,n in((-1.62,'Hoy'),(1.62,'Mañana')):
    caja('etiqueta',(1.9,.35,.6),(X3+x,0,5.55),TINTA,.28); texto(n,.34,(X3+x,-.19,5.55),BLANCO)
dedo=empty('dedo'); piel=mate('piel','#F2C29C',.65)
capsula((0,0,0),(.28,-.1,-.7),.17,piel,dedo); esfera(.4,(.42,-.12,-1.0),piel,(1,.75,1),dedo); capsula((.55,-.1,-1.2),(.95,-.1,-2.1),.3,mate('manga','#3F6189',.8),dedo)
for k in range(3): capsula((.4+k*.17,-.1,-.82-k*.1),(.34+k*.17,-.14,-1.12-k*.1),.12,piel,dedo)

# ---- Distracciones: burbujas rojas con picos que jalan (triángulos = peligro)
rojo2=mate('burbuja','#E4553F',.55); pico=mate('pico','#B93A2B',.6); hilo=mate('hilo','#C96A5C',.7)
burbujas=[]; hilos=[]; chispas=[]
for i in range(3):
    e=empty('burbuja',(0,0,-20)); esfera(.55,(0,0,0),rojo2,p=e)
    for k in range(9):
        a=2*math.pi*k/9; c=cono(.17,.01,.36,(math.cos(a)*.66,.08,math.sin(a)*.66),pico,e,.03,12); c.rotation_euler=(0,math.pi/2-a,0)
    cara_enemiga(e,-.52,.06,.8); capsula((-.14,-.55,-.22),(.14,-.55,-.22),.04,TINTA,e); burbujas.append(e)
    bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=.055,depth=1); h=bpy.context.object
    for v in h.data.vertices: v.co.z+=.5
    h.data.materials.append(hilo); hilos.append(h)
for i in range(18): chispas.append(esfera(.1+.05*(i%3),(0,0,-20),mate('chispa%d'%(i%3),['#F5D272','#A9DFBE','#F4A797'][i%3],.7)))

# ================= Brote, luz y cámara =================
B=Brote(cara='feliz')
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=MS; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.03
sc.render.resolution_x,sc.render.resolution_y=W,W*16//9; sc.render.use_persistent_data=True; sc.view_settings.view_transform='Standard'
sc.render.use_motion_blur=True; sc.render.motion_blur_shutter=.5; sc.render.motion_blur_position='START'
def sol(n,e,c,rot,ang):
    l=bpy.data.lights.new(n,'SUN'); l.energy=e; l.color=c; l.angle=math.radians(ang); o=link(bpy.data.objects.new(n,l)); o.rotation_euler=[math.radians(a) for a in rot]; return l
clave=sol('clave',2.5,(1,.86,.68),(48,0,-38),14); relleno=sol('relleno',.55,(.7,.82,1),(68,0,52),40); borde=sol('borde',2.6,(1,.78,.55),(-58,0,28),6)
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; fondo=wd.node_tree.nodes['Background']; fondo.inputs[1].default_value=.72
cam=bpy.data.cameras.new('cam'); cam.sensor_fit='VERTICAL'; cam.sensor_height=36; co=link(bpy.data.objects.new('cam',cam)); sc.camera=co; cam.dof.use_dof=True

# ================= la coreografía =================
def e_(u): u=min(1,max(0,u)); return u*u*(3-2*u)
def sale(u): u=min(1,max(0,u)); return 1-(1-u)**3
def mez(a,b,u): return tuple(x+(y-x)*u for x,y in zip(a,b))
def brinco(t,t0,dura,a,b,alto):
    """Anticipa, vuela estirado, cae aplastado y rebota. a y b son (x,y,z)."""
    u=(t-t0)/dura
    if u<0:
        k=max(0,min(1,(t-(t0-.22))/.22)); return a,1-.26*math.sin(k*math.pi/2),0
    if u<1:
        p=mez(a,b,u); return (p[0],p[1],p[2]+alto*4*u*(1-u)),1+.24*abs(1-2*u),-(1-2*u)
    q=t-t0-dura; r=math.exp(-7*q)*math.cos(2*math.pi*3*q); return b,1-.24*r,r*.6
def pon_brote(p,est,hj,gesto,giro=0,lado=0,esc=1,t=0):
    B.gesto(gesto); resp=1+.022*math.sin(t*5.2)
    B.pon(x=p[0],y=p[1],z=p[2],est=est*resp,giro=giro,lado=lado,hojas=-.35*hj+.06*math.sin(t*4),planta=hj*8+3*math.sin(t*3.1),esc=esc)
P=lambda i,dx=0:(PASOS[i][0]+dx,-.2,PASOS[i][1])
def toma(pos,mira,lente,foco=None,f=1.4):
    co.location=pos; co.rotation_euler=(Vector(mira)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); cam.lens=lente
    cam.dof.focus_distance=(Vector(foco or mira)-Vector(pos)).length; cam.dof.aperture_fstop=f
def visible(o,v):
    for c in [o,*o.children_recursive]: c.hide_render=not v
def escena_en(t):
    """Coloca todo en el segundo t. Devuelve el color del cielo."""
    reloj.location=(0,0,-20); sofa.location=(0,0,-20); ZZ_on=False
    for z in ZZ: z.location=(0,0,-20)
    for n in nubes: n.hide_render=True
    cielo='#F6D5B8'
    for b in burbujas: b.location=(0,0,-20)
    for h in hilos: h.location=(0,0,-20); h.scale=(0,0,0)
    for c in chispas: c.location=(0,0,-20)
    if t>=20:      # --- las distracciones jalan a Brote
        v=t-20; revienta=2.75; tiron=math.sin(v*6.2)*e_((v-.5)/.5)*(1-e_((v-2.2)/.2))
        if v<2.35:
            p=(XC+tiron*.75,-.3,0); pon_brote(p,1+.07*abs(tiron)-.22*e_((v-2.15)/.2),-tiron*.6,'triste' if v>.7 else 'feliz',lado=tiron*17,t=t); hb=p
        else:
            p,s,h=brinco(t,22.35,.85,(XC,-.3,0),(XC,-.3,0),2.6); gi=360*e_((v-2.35)/.85); pon_brote(p,s,h,'risa',giro=gi,t=t); hb=p
        sitios=[(-2.25,.2,3.1),(2.3,.1,2.5),(-1.9,.5,.9)]
        for i,(bx,by,bz) in enumerate(sitios):
            llega=sale((v-.1-i*.18)/.45); b=burbujas[i]
            pos=Vector((XC+bx*(1+(1-llega)*1.6)+tiron*.18*(1 if i%2 else -1),by,bz+.16*math.sin(v*3+i*2)+(1-llega)*2))
            if v<revienta:
                b.location=pos; g=1+.12*max(0,math.sin(v*6.2+i*2))+(.35*e_((v-2.55)/.2)); b.scale=(g,g,g); b.rotation_euler=(0,math.sin(v*4+i)*.16,0)
            if .65<v<2.45:
                a=Vector((hb[0],hb[1],hb[2]+1.1)); d=pos-a; h=hilos[i]; h.location=a; h.rotation_euler=d.to_track_quat('Z','Y').to_euler(); k=e_((v-.65)/.2); h.scale=(1,1,d.length*k)
            if v>=revienta:
                u=v-revienta
                for j in range(6):
                    a=j*1.047+i; c=chispas[i*6+j]; r=sale(u/.5)*1.7; c.location=pos+Vector((math.cos(a)*r,0,math.sin(a)*r-2.2*u*u)); g=max(0,1-u/1.1); c.scale=(g,g,g)
        d=e_(v/4.5); toma(mez((XC+.7,-14.5,1.5),(XC-.4,-13,2.3),d),(XC,0,2.35),45,(XC,0,1.4),.9)
        cielo='#F3C9BE'
    elif t<3.0:      # --- contrapicado: sube y esquiva a la Procrastinación
        if t<.75: p,s,h=brinco(t,.25,.45,P(0),P(1),.7)
        elif t<1.62: p,s,h=brinco(t,.95,.45,P(1),P(2),.75)
        else: p,s,h=brinco(t,1.75,.75,P(2),P(3,.2),2.0)
        pon_brote(p,s,h,'triste' if 1.25<t<1.85 else 'risa' if t>2.55 else 'feliz',giro=24,t=t)
        u=e_((t-1.0)/1.35); rx=PASOS[3][0]+.25-(PASOS[3][0]+.25-PASOS[1][0])*u; i=min(3,max(1,(rx+.8)/1.6+1))
        reloj.location=(rx,.05,(rx+2.4)/1.6*.75+abs(math.sin(u*math.pi*3))*.32 if t<2.5 else .75); reloj.rotation_euler=(0,math.radians(-math.sin(u*math.pi*6)*14),math.radians(-12)); reloj.scale=(.86,)*3
        d=e_(t/3.0); toma(mez((-.6,-15.0,.6),(1.4,-13.8,1.4),d),mez((.2,0,2.5),(1.5,0,3.5),d),44,(p[0],0,p[2]+1),.9)
    elif t<3.7:    # --- primer plano: los ojos
        p=(PASOS[3][0]+.2,-.2,PASOS[3][1]); pon_brote(p,1-.06*sale((t-3.35)/.3),0,'triste' if t<3.3 else 'feliz',giro=6,t=t)
        d=sale((t-3.0)/.7); toma((p[0]+.3,-10.2+d*.9,p[2]+1.6),(p[0],0,p[2]+1.12),88,(p[0],-1.05,p[2]+1.1),.55)
    elif t<6.0:    # --- plano medio: la Pereza
        sofa.location=(XC+1.15,1.0,0); sofa.rotation_euler=(0,0,math.radians(-14)); jala=e_((t-4.15)/.7)*(1-e_((t-5.15)/.15))
        for l,b in zip((-1,1),brazos): b.scale=(1+jala*1.25,1+jala*.9,1); b.rotation_euler=(0,math.radians(l*6*math.sin(t*7)),0)
        sofa.scale=(1+.05*math.sin(t*3),1,1-.05*math.sin(t*3)+.06*math.sin(max(0,t-5.3)*22)*math.exp(-max(0,t-5.3)*5))
        for i,n in enumerate(nubes): n.hide_render=False; n.location.x=XC+1.15+(i-1)*.65; n.location.z=3.25+.12*math.sin(t*2+i)
        for i,z in enumerate(ZZ): u=((t*.55+i/3)%1); z.location=(XC+1.9+u*.8,.4,2.1+u*1.7)
        atrae=e_((t-4.3)/.75)
        if t<5.15:
            p=(XC-1.35+atrae*.85,-.6+atrae*.5,0); pon_brote(p,1-.14*atrae-.03*math.sin(t*14)*atrae,.2*atrae,'triste' if t>4.2 else 'feliz',giro=-18,lado=atrae*13,t=t)
        else:
            p,s,h=brinco(t,5.35,.75,(XC-.5,-.1,0),(XC-2.6,-1.4,0),2.5)
            pon_brote(p,s,h,'risa',giro=-18,lado=(t<5.35)*13,t=t)
        d=e_((t-3.7)/2.3); toma(mez((XC-.9,-13.2,2.9),(XC-.5,-11.8,2.4),d),(XC-.1,0,1.85),46,(p[0],p[1],1.2),.8)
        cielo='#CDBFE8'
    elif t<8.45:   # --- la cima: el celular gigante
        cielo='#BFD9EA'
        if t<7.35:
            p,s,h=brinco(t,6.25,.6,(X2-2.9,-1.4,-.15),(X2-.9,-1.3,-.1),.9)
            if t>=7.1: k=e_((t-7.1)/.25); p=(X2-.9,-1.3,-.1); s=1-.34*k
            pon_brote(p,s,h,'feliz' if t<7.05 else 'risa',giro=22,t=t); esc=1
        else:
            u=min(1,(t-7.35)/.62); q=e_(u); p=(X2-.9+.9*q,-1.3+2.75*q,-.1+1.9*q+2.6*4*u*(1-u)*.6); esc=1-.72*e_((u-.45)/.55)
            pon_brote(p,1+.28*math.sin(u*math.pi),-(1-2*u),'risa',giro=22-22*u,esc=esc,t=t)
            if u>=1: B.raiz.location.y=9
        d=e_((t-6.0)/1.5); entra=e_((t-7.75)/.7)
        pos=mez((X2+1.8,-16.5,.5),(X2+.5,-14.0,1.0),d); mira=mez((X2,1,3.2),(X2,1,3.35),d)
        pos=mez(pos,(X2,-3.1,3.55),entra); mira=mez(mira,(X2,1.6,3.55),entra); toma(pos,mira,42,(X2,1.4,3.4) if t>7.6 else (p[0],p[1],p[2]+1),1.4)
    else:          # --- dentro: la pila de colores
        cielo='#FFF3DF'; v=t-8.45
        xs=[]
        for i,c in enumerate(cartas):
            llega=sale((v-.05-i*.11)/.35); rebote_=math.sin(max(0,v-.4-i*.11)*13)*.07*math.exp(-max(0,v-.4-i*.11)*6)
            t0=1.35+i*1.0; u=e_((v-t0)/.62); q=max(0,v-t0-.62); sx=rebote_ if v<t0 else .16*math.sin(q*14)*math.exp(-q*6)
            x=X3-1.62+3.24*u+sx; y=-1.0*math.sin(u*math.pi)-.04*(u>.5); z=ZC[i]+.35*math.sin(u*math.pi)+(1-llega)*6
            c.location=(x,y,z); c.rotation_euler=(0,math.radians(-9*math.sin(u*math.pi)),0); g=1+.07*math.sin(u*math.pi); c.scale=(g,g,g); xs.append((x,y,z,u,t0))
        inn.location=(X3-1.62,0,.77+(1-sale((v-.5)/.35))*6); g=e_((v-1.1)/.4); aro.scale=(g*(1+.012*math.sin(v*5)),1,g*(1+.04*math.sin(v*5)))
        i=next((k for k in range(4) if v<1.35+k*1.0+.72),3); x,y,z,u,t0=xs[i]; lleg=e_((v-(t0-.32))/.3)
        prev=(X3-1.62+2.6,0,-1.6) if i==0 else (X3+2.4,0,ZC[i-1]-.2)
        dedo.location=mez(prev,(x+.55,y-.42,z-.12),lleg)
        esq=e_((v-.15)/.5); bz=5.2+(1-esq)*-2.5
        mira_x=1 if u>0 else 0
        pon_brote((X3-1.75,0,4.4+esq*1.45+.03*math.sin(v*4)),1+.18*math.sin(max(0,v-.3)*11)*math.exp(-max(0,v-.3)*4),0,'risa' if u>.9 else 'feliz',giro=12+mira_x*14,lado=-6,esc=.7,t=t)
        d=e_(v/1.5); toma(mez((X3+.4,-20,4.8),(X3,-21.5,4.7),d),(X3,0,4.55),58,(X3,0,3),1.2)
    for o in (dedo,): visible(o,t>=9.4)
    return cielo
bpy.ops.object.select_all(action='DESELECT')
lineas=[o for o in bpy.context.scene.objects if o.type in('CURVE','FONT')]
for o in lineas: o.hide_render=False; o.hide_set(False); o.select_set(True)
bpy.context.view_layer.objects.active=lineas[0]; bpy.ops.object.convert(target='MESH')
MOVIL=[*burbujas,*hilos,*chispas,B.raiz,B.cuerpo,B.planta,*B.hojas,reloj,sofa,*brazos,*nubes,*ZZ,cel,*cartas,inn,aro,dedo,co]
def graba(f,t):
    c=escena_en(t)
    for o in MOVIL:
        o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_euler',frame=f); o.keyframe_insert('scale',frame=f)
    return c
out=R/'public/muestra'; out.mkdir(parents=True,exist_ok=True)
for k in cuadros:
    # dos posiciones por cuadro: de ahí sale el desenfoque de movimiento, sin mezclar planos distintos
    graba(k+.5,(k+.4)/30); c=graba(k,k/30)
    fondo.inputs[0].default_value=lin(c); sc.frame_set(k); sc.render.filepath=str(out/f'{k:03d}.png'); bpy.ops.render.render(write_still=True)
