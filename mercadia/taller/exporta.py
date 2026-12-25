import bpy,os,numpy as np
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('hor/listo.blend'));C=bpy.context.scene.collection
z=[np.load('hor/vert0.npz')];z.append(np.load('hor/vert1.npz') if os.path.exists('hor/vert1.npz') else {k:0*z[0][k] for k in z[0].files})
for o in list(C.objects):
    if o.type!='MESH' or o.name=='fondo':
        if o.name=='fondo' or o.type!='MESH':bpy.data.objects.remove(o)
        continue
    if o.name in z[0]:
        v=np.sqrt(np.clip((z[0][o.name]+z[1][o.name])/4,0,1));a=np.ones((len(v),4),'f');a[:,:3]=v;o.data.color_attributes['Col'].data.foreach_set('color',a.ravel())
    if o.name=='BOLSA':o.location=(0,0,0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.abspath('hor/crudo.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_active_vertex_color_when_no_material=True,export_animations=False,export_lights=False,export_cameras=False,export_image_format='AUTO',export_tangents=False)
