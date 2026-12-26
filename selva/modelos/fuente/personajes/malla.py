# malla.py entrada.glb salida.npz [min_isla] [pliegue_grados]: une, limpia piezas sueltas, suaviza (Blender)
import bpy,bmesh,sys,math,numpy as np
f,sal=sys.argv[1:3]; mi=int(sys.argv[3]) if len(sys.argv)>3 else 40; pl=float(sys.argv[4]) if len(sys.argv)>4 else 60
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
o=[o for o in bpy.data.objects if o.type=='MESH'][0]; bm=bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world)
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-6)
seen=set(); I=[]
for v in bm.verts:
    if v in seen: continue
    st=[v]; seen.add(v); c=[]
    while st:
        a=st.pop(); c.append(a)
        for e in a.link_edges:
            b=e.other_vert(a)
            if b not in seen: seen.add(b); st.append(b)
    I.append(c)
print('islas',sorted([len(c) for c in I])[::-1][:20])
bmesh.ops.delete(bm,geom=[v for c in I if len(c)<mi for v in c],context='VERTS')
cr=bm.edges.layers.float.get('crease_edge') or bm.edges.layers.float.new('crease_edge')
for e in bm.edges:
    if len(e.link_faces)==2:
        a=math.degrees(e.calc_face_angle(0))
        if a>pl: e[cr]=min(.75,(a-pl)/60+.35)
bm.to_mesh(o.data); bm.free(); o.matrix_world.identity()
n=len(o.data.polygons)
if n<16000:
    m=o.modifiers.new('s','SUBSURF'); m.levels=1; m.uv_smooth='PRESERVE_BOUNDARIES'; m.boundary_smooth='PRESERVE_CORNERS'
t=o.modifiers.new('t','TRIANGULATE')
me=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
V=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',V); V=V.reshape(-1,3)
L=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',L); F=L.reshape(-1,3)
T=np.zeros(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',T); T=T.reshape(-1,3,2); T[...,1]=1-T[...,1]
print(sal,n,'->',len(F),'caras',len(V),'vertices'); np.savez(sal,V=V,F=F,T=T)
