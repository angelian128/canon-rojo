import bpy,os,time,numpy as np
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('ofi.blend'));S=bpy.context.scene;C=S.collection
def sel(L):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L:o.select_set(True)
    bpy.context.view_layer.objects.active=L[0]
def junta(L,n):
    sel(L)
    if len(L)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;o.name=n;return o
ms=[o for o in C.objects if o.type=='MESH']
viv=lambda o:o.data.materials[0].name in('vivo','vivo2')
A=junta([o for o in ms if o.get('g')=='A' and not viv(o)],'cascaron')
fam={}
for o in [o for o in C.objects if o.type=='MESH' and o.get('g')=='B' and not viv(o)]:fam.setdefault(o.get('fam','cosas'),[]).append(o)
B=[junta(L,'p_'+k) for k,L in fam.items()]+[o for o in C.objects if o.type=='MESH' and viv(o) and o.name!='BOLSA']
B=[o for o in B if not o.name.startswith('BOLSA')]
a=A.data;a.uv_layers.new(name='lm');a.uv_layers.active=a.uv_layers['lm'];sel([A])
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.0,island_margin=0,correct_aspect=True,scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(margin_method='ADD',margin=.0012,rotate=True)
bpy.ops.object.mode_set(mode='OBJECT')
N=2048;im=bpy.data.images.new('LM',N,N,alpha=True,float_buffer=True)
for m in a.materials:
    n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;m.node_tree.nodes.active=n
for o in B:
    sel([o]);at=o.data.color_attributes.new('Col','FLOAT_COLOR','POINT');o.data.color_attributes.active_color=at
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('hor/listo.blend'))
bg=S.world.node_tree.nodes['Background'];st=bg.inputs[1].default_value
luces=[o for o in C.objects if o.type=='LIGHT' and o.name!='sol'];sol=bpy.data.objects['sol']
S.render.bake.use_pass_color=False;S.render.bake.margin=6
S.cycles.sample_clamp_indirect=6
def pase(s,mv,mm):
    sol.hide_render=not s;bg.inputs[1].default_value=0 if s else st
    for l in luces:l.hide_render=s
    S.render.bake.use_pass_direct=not s;S.render.bake.use_pass_indirect=True;t=time.time()
    S.cycles.samples=mm;S.render.bake.target='IMAGE_TEXTURES';sel([A]);bpy.ops.object.bake(type='DIFFUSE')
    p=np.zeros(N*N*4,'f');im.pixels.foreach_get(p);np.save(f'hor/mapa{int(s)}.npy',p.reshape(N,N,4));print('@@ mapa',s,time.time()-t,flush=True);t=time.time()
    S.cycles.samples=mv;S.render.bake.target='VERTEX_COLORS';r={}
    for o in B:
        sel([o]);bpy.ops.object.bake(type='DIFFUSE');v=np.zeros(len(o.data.vertices)*4,'f');o.data.color_attributes['Col'].data.foreach_get('color',v);r[o.name]=v.reshape(-1,4)[:,:3].copy()
    np.savez(f'hor/vert{int(s)}.npz',**r);print('@@ vert',s,time.time()-t,flush=True)
pase(False,128,20);pase(True,48,12)
print('@@ FIN',flush=True)
