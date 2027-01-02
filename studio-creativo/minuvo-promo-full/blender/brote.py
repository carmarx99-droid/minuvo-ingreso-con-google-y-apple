"""Brote, su ropa y los premios en arcilla mate, desde los mismos trazos SVG de la app.
Uso: python blender/brote.py <acción|premio:id> [ancho] [cuadros] [muestras]   → PNG con fondo transparente en public/brote o public/premios"""
import bpy, math, sys, re
from mathutils import Vector, Matrix
from pathlib import Path
R=Path(__file__).resolve().parents[1]
S=.04                                  # 1 unidad del dibujo = 0,04 m
XY=lambda x,y:((x-50)*S,(101-y)*S)      # el piso queda en z=0
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)]; return [*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c),1]
COL=dict(skin='#A9D9B4',leaf='#4F9E70',bloom='#E9A25F',face='#16302A',coral='#D8654F',mustard='#E3AE45',navy='#3F6189',cream='#F8EEDC',straw='#E6C883',sky='#9CC7E8',lilac='#C3B3E6',rose='#EDB1C3',honey='#EBCB78',pot='#D8654F')
MAT={}
def mat(n,metal=False):
    k=n+('m' if metal else '')
    if k in MAT: return MAT[k]
    m=bpy.data.materials.new(k); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; c=lin(COL[n])
    b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=.3 if metal else .58
    if metal: b.inputs['Metallic'].default_value=.72
    else:
        b.inputs['Subsurface Weight'].default_value=.16; b.inputs['Subsurface Radius'].default_value=(.35,.3,.22); b.inputs['Subsurface Scale'].default_value=.12
        b.inputs['Coat Weight'].default_value=.12; b.inputs['Coat Roughness'].default_value=.45
        # una textura mínima de arcilla
        t=m.node_tree; z=t.nodes.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=9; u=t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.05; u.inputs['Distance'].default_value=.04
        t.links.new(z.outputs['Fac'],u.inputs['Height']); t.links.new(u.outputs['Normal'],b.inputs['Normal'])
    if n=='face': b.inputs['Roughness'].default_value=.25; b.inputs['Subsurface Weight'].default_value=0
    MAT[k]=m; return m
def link(o,p=None):
    bpy.context.collection.objects.link(o)
    if p: o.parent=p
    return o
def empty(n,loc=(0,0,0),p=None): o=bpy.data.objects.new(n,None); o.location=loc; return link(o,p)
def smooth(o,lv=2):
    for f in o.data.polygons: f.use_smooth=True
    if lv: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=lv
    return o
# ---- trazos SVG
def trazos(d):
    """Un trazo del dibujo como lista de polilíneas."""
    tk=re.findall(r'[A-Za-z]|-?(?:\d*\.\d+|\d+)',d); i=0; out=[]; P=[]; x=y=0; cmd=''; lx=ly=None
    def num():
        nonlocal i; v=float(tk[i]); i+=1; return v
    def bez(ps,n=14):
        for k in range(1,n+1):
            t=k/n; q=list(ps)
            while len(q)>1: q=[((1-t)*a[0]+t*b[0],(1-t)*a[1]+t*b[1]) for a,b in zip(q,q[1:])]
            P.append(q[0])
    while i<len(tk):
        if tk[i].isalpha(): cmd=tk[i]; i+=1
        r=cmd.islower(); c=cmd.upper(); ox,oy=(x,y) if r else (0,0)
        if c=='Z':
            out.append((P,True)); x,y=P[0]; P=[]; continue
        if c=='M':
            if P: out.append((P,False))
            x,y=ox+num(),oy+num(); P=[(x,y)]; cmd='l' if r else 'L'; lx=None; continue
        if not P: P=[(x,y)]
        if c=='L': x,y=ox+num(),oy+num(); P.append((x,y)); lx=None
        elif c=='H': x=ox+num(); P.append((x,y)); lx=None
        elif c=='V': y=oy+num(); P.append((x,y)); lx=None
        elif c=='C': a=[(ox+num(),oy+num()) for _ in range(3)]; bez([(x,y)]+a); lx,ly=a[1]; x,y=a[2]
        elif c=='S':
            p1=(2*x-lx,2*y-ly) if lx is not None else (x,y); a=[(ox+num(),oy+num()) for _ in range(2)]; bez([(x,y),p1]+a); lx,ly=a[0]; x,y=a[1]
        elif c=='Q': a=[(ox+num(),oy+num()) for _ in range(2)]; bez([(x,y)]+a); lx,ly=a[0]; x,y=a[1]
        elif c=='A': # arco
            rx,ry,_,la,sw=(num() for _ in range(5)); X,Y=ox+num(),oy+num(); dx,dy=(x-X)/2,(y-Y)/2; L=dx*dx/rx/rx+dy*dy/ry/ry
            if L>1: rx*=L**.5; ry*=L**.5
            q=max(0,(rx*rx*ry*ry-rx*rx*dy*dy-ry*ry*dx*dx)/(rx*rx*dy*dy+ry*ry*dx*dx))**.5*(1 if la!=sw else -1); cx,cy=q*rx*dy/ry,-q*ry*dx/rx
            a0=math.atan2((dy-cy)/ry,(dx-cx)/rx); a1=math.atan2((-dy-cy)/ry,(-dx-cx)/rx); D=a1-a0
            if sw and D<0: D+=2*math.pi
            if not sw and D>0: D-=2*math.pi
            for k in range(1,21): t=a0+D*k/20; P.append((cx+(x+X)/2+rx*math.cos(t),cy+(y+Y)/2+ry*math.sin(t)))
            x,y=X,Y; lx=None
    if P: out.append((P,False))
    return out
def placa(d,m,y=0,grosor=3,bisel=1.1,p=None,T=None,metal=False):
    """Un relleno del dibujo, con grosor y borde redondo."""
    c=bpy.data.curves.new('p','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=max(.001,(grosor/2-bisel)*S); c.bevel_depth=bisel*S; c.bevel_resolution=4; c.offset=-bisel*S*.8
    for P,_ in trazos(d):
        if T: P=[T(*q) for q in P]
        if math.dist(P[0],P[-1])<1e-4: P=P[:-1]
        s=c.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u=True
        for a,(u,v) in zip(s.points,P): X,Z=XY(u,v); a.co=(X,Z,0,1)
    o=bpy.data.objects.new('p',c); o.rotation_euler=(math.pi/2,0,0); o.location.y=y*S; c.materials.append(mat(m,metal))
    return link(o,p)
def cordon(d,m,g,y=0,p=None,T=None,metal=False,hondo=None):
    """Una línea del dibujo, como un rollito de arcilla. `hondo(x,y)` la acomoda sobre la curva del cuerpo."""
    for P,z in trazos(d):
        if T: P=[T(*q) for q in P]
        c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=g/2*S; c.bevel_resolution=6; c.use_fill_caps=True
        s=c.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u=z
        for a,(u,v) in zip(s.points,P): X,Z=XY(u,v); a.co=(X,(hondo(u,v) if hondo else y)*S,Z,1)
        o=bpy.data.objects.new('c',c); c.materials.append(mat(m,metal)); link(o,p)
        if not z:
            for u,v in (P[0],P[-1]): bola(u,v,g/2,m,hondo(u,v) if hondo else y,p,metal=metal)
def bola(x,y,r,m,prof=0,p=None,ach=1,metal=False,lv=1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,radius=r*S); o=bpy.context.object; X,Z=XY(x,y); o.location=(X,prof*S,Z); o.scale=(1,ach,1); o.data.materials.append(mat(m,metal)); o.parent=p; return smooth(o,0)
# ---- el cuerpo: la misma silueta, redonda de verdad
PERFIL=[p for p in trazos('M50 46c21 0 32 14 32 30S69 101 50 101')[0][0]]
GORDO=.86
def radio(y):
    for (x0,y0),(x1,y1) in zip(PERFIL,PERFIL[1:]):
        if y0<=y<=y1: return x0-50+(x1-x0)*(y-y0)/max(1e-6,y1-y0)
    return 0
def frente(x,y,sale=0):
    r=radio(min(100.9,max(46.1,y))); k=max(0,1-((x-50)/max(r,1e-3))**2)**.5; return -(r*GORDO*k+sale)
def cuerpo(m,p):
    vs=[];fs=[];N=48; L=PERFIL[1:-1]
    for x,y in L:
        for k in range(N): a=2*math.pi*k/N; vs.append(((x-50)*S*math.cos(a),(x-50)*S*GORDO*math.sin(a),(101-y)*S))
    for i in range(len(L)-1):
        for k in range(N): fs.append((i*N+k,(i+1)*N+k,(i+1)*N+(k+1)%N,i*N+(k+1)%N))
    a=len(vs); vs+=[(0,0,(101-46)*S),(0,0,0)]
    for k in range(N): fs+=[(a,k,(k+1)%N),(a+1,(len(L)-1)*N+(k+1)%N,(len(L)-1)*N+k)]
    me=bpy.data.meshes.new('cuerpo'); me.from_pydata(vs,[],fs); me.update(); me.materials.append(mat(m)); return smooth(link(bpy.data.objects.new('cuerpo',me),p),1)
def hoja(p,x,y,lado,t,giro=0,m='leaf'):
    """La hoja de siempre, con panza y nervio."""
    e=empty('hoja',(XY(x,y)[0],0,XY(x,y)[1]),p); borde=trazos('M0 0C3-11 14-15 24-12 22-2 12 4 0 0Z')[0][0]; n=len(borde)//2
    A=borde[:n+1]; B=borde[::-1][:n+1]; vs=[];fs=[]; C=9
    for i in range(n+1):
        for k in range(C):
            u=k/(C-1); a,b=A[i],B[i]; X=a[0]+(b[0]-a[0])*u; Y=a[1]+(b[1]-a[1])*u; w=math.dist(a,b); cup=(abs(u-.5)*2)**2*w*.16
            vs.append((X*S*t*lado,(-cup+X*.1)*S*t,-Y*S*t))
    for i in range(n):
        for k in range(C-1): fs.append((i*C+k,(i+1)*C+k,(i+1)*C+k+1,i*C+k+1))
    me=bpy.data.meshes.new('hoja'); me.from_pydata(vs,[],fs); me.materials.append(mat(m)); o=link(bpy.data.objects.new('hoja',me),e)
    w=o.modifiers.new('w','WELD'); w.merge_threshold=.004; k=o.modifiers.new('g','SOLIDIFY'); k.thickness=2.1*S*t; k.offset=0; smooth(o,2)
    e['lado']=lado; e.rotation_euler.y=math.radians(giro)*lado; return e
def flor(p,x,y,t=1,c='bloom'):
    e=empty('flor',(XY(x,y)[0],-.02,XY(x,y)[1]),p); e.scale=(t,)*3
    for k in range(5):
        a=math.pi/2+k*2*math.pi/5; bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=4.5*S); o=bpy.context.object; o.location=(4.9*S*math.cos(a),0,4.9*S*math.sin(a)); o.scale=(1,.55,1); o.data.materials.append(mat(c)); o.parent=e; smooth(o,0)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=3.1*S); o=bpy.context.object; o.location=(0,-1.9*S,0); o.scale=(1,.6,1); o.data.materials.append(mat('cream')); o.parent=e; smooth(o,0); return e
# ---- la ropa: los dibujos de accessories.tsx, con cuerpo
esp=lambda f:(lambda x,y:f(100-x,y))
def prenda(i,p,suelta=False):
    F=(lambda x,y:-2) if suelta else (lambda x,y:frente(x,y,1.2)); y0=0
    if i=='headband':
        cordon('M22 63.500Q50 53 78 63.500','navy',7,p=p,hondo=F); cordon('M23 63.200Q50 53 77 63.200','mustard',1.8,p=p,hondo=lambda x,y:F(x,y)-3.3)
        placa('M77 62.500L91 57.500 88 65ZM77 64L89.500 69 83.500 72Z','navy',-4,2.6,.8,p)
    if i=='moon':
        cordon('M27.500 87Q50 98 72.500 87','navy',2.4,p=p,hondo=F); placa('M52.600 89A6.600 6.600 0 1 0 56.800 98.200 5.300 5.300 0 1 1 52.600 89Z','mustard',F(50,94)-1.8,3,.9,p,metal=True)
    if i=='lantern':
        cordon('M92.500 81.500C92.500 72.500 103.500 72.500 103.500 81.500','navy',2.2,p=p); placa('M89.500 85H106.500L105 97H91Z','straw',1.5,7,1,p); bola(98,92.5,3.6,'coral',-4,p,ach=.6)
        cordon('M89.500 85L91 97M106.500 85L105 97','navy',2,-4,p); placa('M91 80.500H105L108 85.500H88ZM89 96.500H107V101H89Z','navy',0,11,1,p)
    if i=='laurel':
        for T in (None,lambda x,y:(100-x,y)):
            cordon('M26.500 65C25 56 33 49.500 45 48.500','straw',2.2,-9 if not suelta else 0,p,T,True)
            for x,y,g in ((23.5,62,-98),(30.5,60.5,-40),(25.5,54.5,-72),(34.5,55,-24),(31.5,48.8,-52),(40,51.5,-8),(39.5,45.5,-26)):
                a=math.radians(g); C=lambda u,v,x=x,y=y,a=a:(x+u*math.cos(a)-v*math.sin(a),y+u*math.sin(a)+v*math.cos(a)); placa('M-5.200 0Q0-4.600 5.200 0 0 4.600-5.200 0Z','mustard',-10 if not suelta else -1,2.6,.9,p,(lambda u,v,C=C:(100-C(u,v)[0],C(u,v)[1])) if T else C,True)
    if i=='mask':
        placa('M19 69C29 62.500 41 63.500 50 68.500 59 63.500 71 62.500 81 69 80 78 71 83 62 81.500 57 80.500 53 78.500 50 77 47 78.500 43 80.500 38 81.500 29 83 20 78 19 69ZM38 67.300A5.400 6.300 0 1 0 38 79.900 5.400 6.300 0 1 0 38 67.300ZM62 67.300A5.400 6.300 0 1 0 62 79.900 5.400 6.300 0 1 0 62 67.300Z','navy',-29 if not suelta else 0,3,1,p)
        cordon('M23.500 69.500Q27 67 31 66.600M76.500 69.500Q73 67 69 66.600','mustard',1.8,-31 if not suelta else -2,p,metal=True)
    if i=='telescope':
        cordon('M97 88L89.500 101M97 88V101M97 88L104.500 101','navy',2.6,p=p); q=empty('tubo',(XY(97,85)[0],-2*S,XY(97,85)[1]),p); q.rotation_euler.y=math.radians(-32)
        for x0,w,r,c in ((-13.5,8,3,'navy'),(-7,13,4,'mustard'),(5,9.5,5.5,'coral'),(-2.4,1.8,4.25,'cream')):
            bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=r*S,depth=w*S); o=bpy.context.object; o.rotation_euler.y=math.pi/2; o.location=((x0+w/2)*S,0,0); o.data.materials.append(mat(c,c=='mustard')); o.parent=q; b=o.modifiers.new('b','BEVEL'); b.width=.7*S; b.segments=4; smooth(o,0)
        bola(97,88,2.6,'navy',-3,p)
    if i=='gold':
        # corona entera: el dibujo enrollado en un aro
        vs=[];fs=[];N=100
        for k in range(N):
            a=2*math.pi*k/N; u=(k/N*5)%1; alto=11.5*(1-abs(u-.5)*2)**.9+5.5; r=20.5; f=1.13
            vs+=[(r*S*math.cos(a),r*S*.86*math.sin(a),0),(r*f*S*math.cos(a),r*f*S*.86*math.sin(a),alto*S)]
        for k in range(N): j=(k+1)%N; fs.append((2*k,2*j,2*j+1,2*k+1))
        me=bpy.data.meshes.new('corona'); me.from_pydata(vs,[],fs); me.materials.append(mat('mustard',True)); e=empty('corona',(0,0,XY(50,57)[1]),p); o=link(bpy.data.objects.new('corona',me),e); g=o.modifiers.new('g','SOLIDIFY'); g.thickness=2.2*S; g.offset=0; b=o.modifiers.new('b','BEVEL'); b.width=.7*S; b.segments=3; smooth(o,0)
        for k in range(5):
            a=2*math.pi*(k+.5)/5; bpy.ops.mesh.primitive_uv_sphere_add(radius=2.7*S); o=bpy.context.object; o.location=(23.2*S*math.cos(a),23.2*S*.86*math.sin(a),18.3*S); o.data.materials.append(mat('straw',True)); o.parent=e; smooth(o,0)
        for k in range(10):
            a=2*math.pi*k/10; bpy.ops.mesh.primitive_uv_sphere_add(radius=1.5*S); o=bpy.context.object; o.location=(22.2*S*math.cos(a),22.2*S*.86*math.sin(a),3.4*S); o.data.materials.append(mat('coral')); o.parent=e; smooth(o,0)
        e.rotation_euler.z=-math.pi/10-math.pi/5*0
    if i=='wings':
        for L in (1,-1):
            T=None if L==1 else (lambda x,y:(100-x,y)); a=empty('ala',(0,6*S if not suelta else 0,0),p); a['ala']=L
            placa('M32 92C22 94 13 91 9 84 17 81 27 83 34 87Z','mustard',3,3,1,a,T,True); placa('M32 88C19 88 8 82 4 72 15 71 27 76 34 83Z','straw',1,3,1,a,T,True); placa('M32 84C17 80 4 70 1 55 14 57 28 66 35 78Z','mustard',-1,3.4,1.2,a,T,True)
        if suelta: placa('M50 82L56 89 50 96 44 89Z','straw',-3,4,1,p,metal=True)
        else: cordon('M24 88.500Q50 100 76 88.500','mustard',2.2,p=p,hondo=F,metal=True)
    if i=='trophy':
        cordon('M89.500 78.500C83 77.500 84 87.500 92 87.500M106.500 78.500C113 77.500 112 87.500 104 87.500','mustard',2.4,0,p,metal=True)
        pf=[(0,91),(3.6,90.2),(6.6,87.5),(8.6,82.5),(9.6,75),(8.6,75),(7.4,82),(0,88)]; vs=[];fs=[];N=40
        for x,y in pf:
            for k in range(N): a=2*math.pi*k/N; vs.append((XY(98,0)[0]+x*S*math.cos(a),x*S*math.sin(a),XY(0,y)[1]))
        for j in range(len(pf)-1):
            for k in range(N): fs.append((j*N+k,(j+1)*N+k,(j+1)*N+(k+1)%N,j*N+(k+1)%N))
        me=bpy.data.meshes.new('copa'); me.from_pydata(vs,[],fs); me.materials.append(mat('mustard',True)); smooth(link(bpy.data.objects.new('copa',me),p),1)
        cordon('M98 90V96','mustard',3.6,0,p,metal=True); placa('M91.500 95.500H104.500L106 101H90Z','navy',0,13,1,p)
        placa('M98 77.300L99.400 80.200 102.600 80.600 100.300 82.900 100.800 86.100 98 84.600 95.200 86.100 95.700 82.900 93.400 80.600 96.600 80.200Z','cream',-9,2,.5,p)
    if i=='scarf': cordon('M22 88Q50 101 78 88','coral',8.5,p=p,hondo=lambda x,y:frente(x,y,.5)); cordon('M30 92L24 101','coral',7,frente(30,92)-3,p)
    if i=='glasses': cordon('M29.200 73.700A8.800 8.800 0 1 1 46.800 73.700A8.800 8.800 0 1 1 29.200 73.700ZM53.200 73.700A8.800 8.800 0 1 1 70.800 73.700A8.800 8.800 0 1 1 53.200 73.700Z','navy',2.4,-29,p); cordon('M46.800 72.500q3.200-2.400 6.400 0','navy',2.4,-29.5,p)
    if i=='beanie':
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,radius=24*S); o=bpy.context.object; o.location=(0,0,XY(0,58)[1]); o.scale=(1,.88,.92); o.data.materials.append(mat('coral')); o.parent=p; smooth(o,0)
        bpy.ops.mesh.primitive_torus_add(major_radius=24.5*S,minor_radius=4.3*S,major_segments=60); o=bpy.context.object; o.location=(0,0,XY(0,58)[1]); o.scale=(1,.88,1); o.data.materials.append(mat('cream')); o.parent=p; smooth(o,0)
# ---- el personaje
STEM=29; HOJAS=[(1,-1,1.05),(1,1,1.05),(.55,1,.8),(.35,-1,.7)]
class Brote:
    def __init__(s,piel='skin',ropa=(),con_flor=True,cara='feliz'):
        s.raiz=empty('raiz'); s.cuerpo=empty('c',p=s.raiz); cuerpo(piel,s.cuerpo)
        alza=13*.3 if 'gold' in ropa else 15 if 'beanie' in ropa else 0
        s.planta=empty('planta',(0,0,XY(0,50)[1]),s.cuerpo); g=empty('g',(0,0,-XY(0,50)[1]),s.planta); top=52-STEM-alza; s.hojas=[]
        cordon(f'M50 56C49 {46-alza} 51 {36-alza} 50 {top}','leaf',4,p=g)
        for a,l,t in HOJAS: s.hojas.append(hoja(g,50,56-STEM*a-(4 if a==1 else 0)-alza,l,t))
        s.flor=flor(g,50,top-6) if con_flor else None
        s.cara=empty('cara',p=s.cuerpo); s.caras={}
        def ojos(n,d,g): e=empty(n,p=s.cara); s.caras[n]=e; cordon(d,'face',g,p=e,hondo=lambda x,y:frente(x,y,.15)); return e
        ojos('abiertos','M38 71.500v4.500M62 71.500v4.500',6.2); ojos('felices','M33.500 76q4.500-6.500 9 0M57.500 76q4.500-6.500 9 0',3.6); ojos('dormido','M34 74q4 4 8 0M58 74q4 4 8 0',3.4); ojos('tristes','M38 73v3M62 73v3',6)
        ojos('b-sonrisa','M43 82q7 7.500 14 0',3.2); ojos('b-calma','M47 85h6',3); ojos('b-triste','M45 86.500q5-3 10 0',3.1)
        e=empty('b-risa',p=s.cara); s.caras['b-risa']=e; placa('M41.500 81Q50 79.800 58.500 81C58 89 54 92.500 50 92.500S42 89 41.500 81Z','face',-28.2,3,1,e); bola(50,89.6,3.1,'coral',-29.6,e,ach=.35)
        for o in s.raiz.children_recursive: pass
        s.ropa=empty('ropa',p=s.cuerpo)
        for r in ropa:
            q=empty(r,p=s.raiz if r in('trophy','lantern','telescope') else s.ropa); prenda(r,q)
        s.gesto(cara)
    def gesto(s,n):
        ver={'feliz':('abiertos','b-sonrisa'),'risa':('felices','b-risa'),'dormido':('dormido','b-calma'),'triste':('tristes','b-triste'),'guiño':('felices','b-sonrisa')}[n]
        for k,e in s.caras.items():
            for o in e.children_recursive: o.hide_render=k not in ver
    def pon(s,x=0,z=0,est=1,giro=0,lado=0,hojas=0,planta=0,saludo=0,esc=1,y=0):
        """est: estira (>1) o aplasta (<1) sin perder volumen."""
        s.raiz.location=(x,y,z); s.raiz.scale=(esc,)*3; s.raiz.rotation_euler=(0,math.radians(lado),math.radians(giro)); k=est**-.5; s.cuerpo.scale=(k,k,est); s.planta.rotation_euler.y=math.radians(planta)
        for i,h in enumerate(s.hojas): h.rotation_euler.y=math.radians(hojas*46+(saludo if i==1 else 0))*h['lado']
def rebote(t,f=2.2,d=4): return 1-math.exp(-d*t)*math.cos(2*math.pi*f*t) if t>0 else 0
def luz(n,loc,e,t,c=(1,1,1)):
    l=bpy.data.lights.new(n,'AREA'); l.energy=e; l.size=t; l.color=c; o=link(bpy.data.objects.new(n,l)); o.location=loc; o.rotation_euler=(Vector((0,0,1.5))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def escena(w,h,alto,centro,muestras):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=muestras; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.cycles.use_adaptive_sampling=True
    sc.render.film_transparent=True; sc.render.resolution_x,sc.render.resolution_y=w,h; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.use_persistent_data=True; sc.view_settings.view_transform='Standard'
    luz('principal',(-4,-6,7.5),560,3.2,(1,.965,.9)); luz('relleno',(5.5,-5,2.5),170,5,(.86,.94,1)); luz('contra',(2.5,5.5,5.5),520,2.4,(1,.95,.82)); luz('piso',(0,-3,-3),60,6,(.8,1,.86))
    wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.9,.95,1,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.42
    c=bpy.data.cameras.new('cam'); c.lens=85; c.sensor_width=c.sensor_height=36; o=link(bpy.data.objects.new('cam',c)); d=alto/(36/85)*(max(1,w/h) if w>h else 1); c.sensor_fit='VERTICAL' if h>=w else 'HORIZONTAL'
    o.location=(0,-d,centro+d*.07); o.rotation_euler=(Vector((0,0,centro))-o.location).to_track_quat('-Z','Y').to_euler(); sc.camera=o
def guarda(dir,n,f,solo=None):
    dir.mkdir(parents=True,exist_ok=True)
    for k in (solo or range(n)):
        f(k/30); bpy.context.scene.render.filepath=str(dir/f'{k:03d}.png'); bpy.ops.render.render(write_still=True)
# ---- lo que hace Brote, a 30 cuadros por segundo
def salta(b,dura,en=.45,alto=1.5,giro=0,final='risa'):
    def f(t):
        if t<.2: b.gesto('feliz'); u=t/.2; b.pon(est=1-.24*math.sin(u*math.pi/2))
        elif t<.2+en: u=(t-.2)/en; z=alto*4*u*(1-u); b.gesto('risa'); b.pon(z=z,est=1+.17*abs(1-2*u),giro=giro*(3*u*u-2*u**3),hojas=-.35*(1-2*u),planta=-6*(1-2*u))
        else:
            u=t-.2-en; q=math.exp(-5.2*u)*math.cos(2*math.pi*2.5*u); b.gesto(final); b.pon(est=1-.2*q,giro=giro,hojas=.3*q,planta=4*q)
    return f
def saluda(b,dura):
    def f(t):
        e=min(1,t/.25)*min(1,max(0,(dura-t)/.3)); w=math.sin(t*2*math.pi*2.4); b.gesto('risa' if .15<t<dura-.35 else 'feliz'); b.pon(est=1+.025*math.sin(t*2*math.pi*1.2),lado=5*e,giro=-9*e,saludo=(-34+20*w)*e,planta=3*w*e)
    return f
ACC={
 'salto':lambda:(salta(Brote(),1.6),48), 'giro':lambda:(salta(Brote(),1.6,en=.62,alto=1.7,giro=360),48),
 'saluda':lambda:(saluda(Brote(),2),60),
 'duerme':lambda:((lambda b:(b.gesto('dormido'),lambda t:b.pon(est=1+.035*math.sin(t*2*math.pi/2),hojas=.55+.05*math.sin(t*math.pi),lado=3))[1])(Brote(con_flor=False)),60),
 'campeon':lambda:(salta(Brote(ropa=('gold','wings','trophy'),con_flor=False),1.8,alto=.9),54),
 'sky':lambda:(saluda(Brote('sky',('beanie',),False),1.5),45),'lilac':lambda:(saluda(Brote('lilac',('scarf',)),1.5),45),'rose':lambda:(saluda(Brote('rose',('glasses',)),1.5),45),
}
def cansado():
    b=Brote()
    def f(t): u=min(1,t/1.5); u=u*u*(3-2*u); b.gesto('feliz' if u<.5 else 'triste'); b.pon(est=1-.1*u+.012*math.sin(t*5),hojas=u,planta=7*u,lado=-2*u)
    return f,60
ACC['cansado']=cansado
CAJA={'headband':(56,63,76),'moon':(50,92,54),'lantern':(98,87.5,32),'laurel':(50,54,66),'mask':(50,73,68),'telescope':(98,88,34),'gold':(50,48.5,52),'wings':(50,76,104),'trophy':(98,88,32)}
if __name__=='__main__':
    a=sys.argv[1]; w=int(sys.argv[2]) if len(sys.argv)>2 else 600; solo=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 and sys.argv[3]!='-' else None; ms=int(sys.argv[4]) if len(sys.argv)>4 else 32
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if a.startswith('premio:'):
        i=a[7:]; g=empty('giro'); q=empty('q',p=g); prenda(i,q,True); cx,cy,al=CAJA[i]; X,Z=XY(cx,cy); q.location=(-X,0,-Z)
        escena(w,w,al*1.28*S,0,ms)
        for o in bpy.context.scene.objects:
            if o.type=='LIGHT': o.location.z-=1.5
        def f(t): g.rotation_euler=(math.radians(8*math.sin(t*2*math.pi/1.6)),0,math.radians(30*math.sin(t*2*math.pi/1.6)))
        if i=='gold': f=lambda t:setattr(g,'rotation_euler',(math.radians(14),0,t/1.6*2*math.pi/5*2))
        guarda(R/'public/premios'/i,48,f,solo)
    else:
        f,n=ACC[a](); ancho={'campeon':5.1}.get(a,3.9); escena(w,int(w*1.5),ancho*1.5,2.35,ms); guarda(R/'public/brote'/a,n,f,solo)
