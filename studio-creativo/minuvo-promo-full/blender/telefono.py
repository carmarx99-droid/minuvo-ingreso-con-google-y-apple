"""El teléfono: cuerpo redondeado, marco, pantalla con su UV y cámaras atrás. Sale a public/telefono.glb para Three.js."""
import bpy, math, bmesh
from pathlib import Path
R=Path(__file__).resolve().parents[1]; bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,r,m=0):
    x=bpy.data.materials.new(n); x.use_nodes=True; b=x.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m; return x
def redondo(w,h,r,n=14):
    P=[]
    for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for k in range(n+1): a=math.radians(a0+90*k/n); P.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return P
def losa(n,w,h,r,z0,z1,m,bisel=0):
    """Losa de esquinas redondas entre z0 y z1, con canto suave."""
    capas=[(z0,bisel),(z0+bisel*.3,bisel*.3),(z0+bisel,0),(z1-bisel,0),(z1-bisel*.3,bisel*.3),(z1,bisel)] if bisel else [(z0,0),(z1,0)]
    bm=bmesh.new(); L=[[bm.verts.new((x,y,z)) for x,y in redondo(w-2*q,h-2*q,max(.02,r-q))] for z,q in capas]
    for a,b in zip(L,L[1:]):
        for i in range(len(a)): j=(i+1)%len(a); bm.faces.new((a[i],a[j],b[j],b[i])).smooth=True
    bm.faces.new(L[0][::-1]); bm.faces.new(L[-1]); me=bpy.data.meshes.new(n); bm.to_mesh(me); me.materials.append(m); o=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(o); return o
W,H=4.,8.6; B=.15; G=.44
cuerpo=mat('cuerpo',(.045,.16,.105),.34,.55); negro=mat('negro',(.004,.006,.005),.18); lente=mat('lente',(.01,.014,.016),.06,.2)
losa('cuerpo',W+2*B+.1,H+2*B+.1,.78,-G/2,G/2-.03,cuerpo,.13); losa('marco',W+2*B-.06,H+2*B-.06,.7,G/2-.08,G/2,negro,.03)
p=losa('pantalla',W,H,.58,G/2,G/2+.004,mat('pantalla',(1,1,1),1)); uv=p.data.uv_layers.new(name='UVMap')
for f in p.data.polygons:
    for i in f.loop_indices: v=p.data.vertices[p.data.loops[i].vertex_index].co; uv.data[i].uv=((v.x+W/2)/W,(v.y+H/2)/H)
losa('lado1',.07,.95,.03,-.1,.1,cuerpo).location=(W/2+B+.075,1.5,0); losa('lado2',.07,.5,.03,-.1,.1,cuerpo).location=(-W/2-B-.075,2.2,0); losa('lado3',.07,.5,.03,-.1,.1,cuerpo).location=(-W/2-B-.075,1.5,0)
losa('isla',1.7,1.75,.5,-G/2-.1,-G/2+.02,cuerpo,.05).location=(1.12,3.3,0)
for x,y in((.72,3.7),(.72,2.9),(1.5,3.3)): losa('lente',.66,.66,.329,-G/2-.17,-G/2-.05,lente,.04).location=(x,y,0)
bpy.ops.export_scene.gltf(filepath=str(R/'public/telefono.glb'),export_format='GLB',export_yup=False); print('telefono listo')
