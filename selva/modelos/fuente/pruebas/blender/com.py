import bpy,sys,math,os
from mathutils import Vector,Matrix,Quaternion,Euler
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../..'))+'/'
def abre(n):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=n if n.startswith('/') else R+'modelos/%s.glb'%n)
    for o in list(bpy.data.objects):
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
    a=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    return a
def escena(w=300,h=220):
    s=bpy.context.scene; s.render.engine='BLENDER_WORKBENCH'; s.render.resolution_x=w; s.render.resolution_y=h; s.render.image_settings.file_format='PNG'
    sh=s.display.shading; sh.light='STUDIO'; sh.color_type='SINGLE'; sh.single_color=(.72,.6,.45); sh.show_cavity=True; sh.show_shadows=True; sh.background_type='VIEWPORT'; sh.background_color=(.25,.28,.27)
    s.display.render_aa='FXAA'
    c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); s.collection.objects.link(c); s.camera=c; c.data.type='ORTHO'
    bpy.ops.mesh.primitive_plane_add(size=30); return s,c
def mira(c,centro,ang,alza,esc):
    d=Vector((math.sin(ang)*math.cos(alza),-math.cos(ang)*math.cos(alza),math.sin(alza))); c.location=Vector(centro)+d*8; c.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); c.data.ortho_scale=esc
