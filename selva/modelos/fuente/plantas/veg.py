# Aligera las plantas de Poly Haven para el juego: menos triángulos, texturas con transparencia y carteles para lo lejano
import bpy, sys, json, os, urllib.request, numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../plantas')  # uso, desde una carpeta de trabajo: python3 veg.py <planta de Poly Haven> <triángulos>
rng=np.random.default_rng(3)
def req(u): return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"art-client"}),timeout=120).read()
def tex(name):
    """textura de color + transparencia, y relieve, por material"""
    f=json.loads(req(f"https://api.polyhaven.com/files/{name}")); T=f"assets/{name}/textures"
    alph={k:v for k,v in f.items() if 'alpha' in k.lower() or 'opacity' in k.lower()}
    made=[]
    for d in sorted(os.listdir(T)):
        if '_diff_' not in d: continue
        base=d.replace('_diff_1k.jpg',''); im=Image.open(f"{T}/{d}").convert('RGB')
        part=base.replace(name,'').strip('_')
        a=None
        for k,v in alph.items():
            kk=k.lower()
            if (part and part in kk) or (len(alph)==1 and (not part or part=='leaves')):
                fm=v['1k']; u=(fm.get('png') or fm.get('jpg') or list(fm.values())[0])['url']
                p=f"assets/{name}/{os.path.basename(u)}"
                if not os.path.exists(p): open(p,'wb').write(req(u))
                a=Image.open(p); a=Image.fromarray((np.asarray(a).astype(float)/(257 if np.asarray(a).max()>255 else 1)).astype('uint8')) if a.mode.startswith('I') else a.convert('L')
        if a is not None:
            a=a.resize(im.size)
            # rellena de verde el fondo para que no salgan bordes negros
            arr=np.asarray(im).astype(float); m=np.asarray(a)>128; arr[~m]=arr[m].mean(0); im=Image.fromarray(arr.astype('uint8')); im.putalpha(a)
            im.save(f"{OUT}/{base}.webp",quality=90,method=4)
        else: im.save(f"{OUT}/{base}.webp",quality=88)
        n=f"{T}/{base}_nor_gl_1k.jpg"
        if os.path.exists(n): Image.open(n).convert('RGB').resize((512,512),Image.LANCZOS).save(f"{OUT}/{base}_n.webp",quality=88)
        made.append((base,a is not None))
    print(name,'texturas',made,'claves',list(alph)[:4],flush=True)
def load(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(f"assets/{name}/{name}.gltf"))
    r=[]
    for o in [o for o in bpy.data.objects if o.type=='MESH']:
        me=o.data; me.transform(o.matrix_world); me.calc_loop_triangles()
        nt=len(me.loop_triangles); nv=len(me.vertices)
        V=np.empty(nv*3); me.vertices.foreach_get('co',V); V=V.reshape(-1,3)
        tv=np.empty(nt*3,int); me.loop_triangles.foreach_get('vertices',tv); tl=np.empty(nt*3,int); me.loop_triangles.foreach_get('loops',tl)
        uv=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
        mi=np.empty(nt,int); me.loop_triangles.foreach_get('material_index',mi)
        V=V-np.array([(V[:,0].min()+V[:,0].max())/2,(V[:,1].min()+V[:,1].max())/2,V[:,2].min()]) if not name.startswith('island') else V-np.array([0,0,V[:,2].min()])
        names=[m.name for m in me.materials]
        for k,n in enumerate(names):
            s=mi==k
            if s.any(): r.append(dict(mat=n,V=V,F=tv.reshape(-1,3)[s],UV=uv[tl.reshape(-1,3)[s]],obj=o.name))
    return r
def thin(part,target):
    """quita hojas enteras al azar y agranda las que quedan"""
    F,V,UV=part['F'],part['V'],part['UV']
    if len(F)<=target: return part
    n=len(V); g=coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(n,n)); _,lab=connected_components(g,False)
    # une vértices duplicados en el mismo lugar
    q=np.round(V*2000).astype(np.int64); _,inv=np.unique(q,axis=0,return_inverse=True); inv=inv.ravel()
    g=coo_matrix((np.ones(len(F)*2),(np.r_[inv[F[:,0]],inv[F[:,1]]],np.r_[inv[F[:,1]],inv[F[:,2]]])),(inv.max()+1,)*2); nc,lab=connected_components(g,False)
    fl=lab[inv[F[:,0]]]; ids=np.unique(fl); keep=target/len(F); chosen=np.zeros(nc,bool); chosen[rng.choice(ids,max(1,int(len(ids)*keep)),replace=False)]=True
    s=chosen[fl]; F=F[s]; UV=UV[s]; fl=fl[s]
    P=V[F]; c=np.zeros((nc,3)); w=np.zeros(nc); np.add.at(c,fl,P.mean(1)); np.add.at(w,fl,1); c/=np.maximum(w,1)[:,None]
    P=c[fl][:,None]+(P-c[fl][:,None])*min((1/keep)**.42,3.2)
    return dict(mat=part['mat'],V=P.reshape(-1,3),F=np.arange(len(F)*3).reshape(-1,3),UV=UV,obj=part['obj'],islas=len(ids))
def mesh(parts,name,dec=None):
    """arma un objeto; dec: {material: triángulos} con reducción normal"""
    objs=[]
    for p in parts:
        me=bpy.data.meshes.new(name); used,inv=np.unique(p['F'],return_inverse=True); inv=inv.reshape(-1,3)
        me.from_pydata(p['V'][used].tolist(),[],inv.tolist()); l=me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv',p['UV'].reshape(-1))
        m=bpy.data.materials.get('M_'+p['mat']) or bpy.data.materials.new('M_'+p['mat']); me.materials.append(m)
        o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.0004); bpy.ops.object.mode_set(mode='OBJECT')
        t=(dec or {}).get(p['mat']) or (dec or {}).get('*')
        if t and len(o.data.polygons)>t:
            md=o.modifiers.new('d','DECIMATE'); md.ratio=t/len(o.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
        for f in o.data.polygons: f.use_smooth=True
        objs.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1: bpy.ops.object.join()
    o=bpy.context.object; o.name=name; o.data.name=name; return o
def export(objs,fn):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/{fn}.glb",use_selection=True,export_materials='EXPORT',export_image_format='NONE',export_animations=False)
    print(fn,[(o.name,len(o.data.polygons)) for o in objs],os.path.getsize(f"{OUT}/{fn}.glb")//1024,'KB',flush=True)
def impostor(objs,fn,h,w):
    """retrato de la planta con fondo transparente"""
    sc=bpy.context.scene
    for o in bpy.data.objects:
        o.hide_render = o not in objs
    for m in bpy.data.materials:
        if not m.name.startswith('M_'): continue
        m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; p=f"{OUT}/{m.name[2:].split('.')[0]}.webp"
        if not os.path.exists(p) or b.inputs['Base Color'].is_linked: continue
        im=nt.nodes.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(p); nt.links.new(im.outputs['Color'],b.inputs['Base Color']); nt.links.new(im.outputs['Alpha'],b.inputs['Alpha']); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
    sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.use_denoising=False; sc.cycles.max_bounces=3; sc.cycles.transparent_max_bounces=24; sc.render.film_transparent=True
    sc.view_settings.view_transform='Standard'; wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); wd.node_tree.nodes['Background'].inputs[1].default_value=1.15
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=max(h,w); co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co
    sc.render.resolution_x=int(768*w/max(h,w)); sc.render.resolution_y=int(768*h/max(h,w)); sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
    ims=[]
    for k,(x,y,r) in enumerate([(0,-60,0),(60,0,np.pi/2)]):
        co.location=(x,y,h/2); co.rotation_euler=(np.pi/2,0,r); sc.render.filepath=f"/tmp/imp_{fn}_{k}.png"; bpy.ops.render.render(write_still=True); ims.append(Image.open(sc.render.filepath))
    s=Image.new('RGBA',(ims[0].width*2,ims[0].height)); [s.paste(i,(k*i.width,0)) for k,i in enumerate(ims)]
    a=np.asarray(s).astype(float); m=a[...,3]>100; a[~m,:3]=a[m][:,:3].mean(0); Image.fromarray(a.astype('uint8'),'RGBA').save(f"{OUT}/{fn}_lejos.webp",quality=88)
    json.dump({'h':h,'w':w},open(f"{OUT}/{fn}_lejos.json",'w'))
name=sys.argv[1]; tex(name)
P=load(name)
if name.startswith('island'):
    for p in P: print(name,p['mat'],len(p['F']),p['V'][p['F']].reshape(-1,3).min(0).round(2),p['V'][p['F']].reshape(-1,3).max(0).round(2),flush=True)
    leaf=[p for p in P if 'leaves' in p['mat']]; br=[p for p in P if 'branches' in p['mat']]; tr=[p for p in P if p not in leaf and p not in br]
    lod=[]
    for i,(nl,nb,nt) in enumerate([(26000,5000,6000),(6500,900,1400)]):
        lod.append(mesh([thin(p,nl) for p in leaf]+[thin(p,nb*3) for p in br]+tr,f"lod{i}",{**{p['mat']:nb for p in br},**{p['mat']:nt for p in tr}}))
    export(lod,name)
    A=np.concatenate([p['V'][p['F']].reshape(-1,3) for p in P]); impostor([lod[0]],name,float(A[:,2].max()),float(2*np.abs(A[:,:2]).max()))
else:
    T=int(sys.argv[2]); by={}
    for p in P: by.setdefault(p['obj'],[]).append(p)
    export([mesh(v,f"v{i}",{'*':T}) for i,v in enumerate(by.values())],name)
