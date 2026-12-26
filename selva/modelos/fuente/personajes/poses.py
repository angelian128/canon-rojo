# poses.py nombre clip:frac,clip:frac... [az]  -> po_<nombre>.png  (una tira por animal)
import bpy,sys,math,os,numpy as np
from mathutils import Vector
n=sys.argv[1]; L=[x.split(':') for x in sys.argv[2].split(',')]; az=float(sys.argv[3]) if len(sys.argv)>3 else 62; D=os.getcwd(); tex='caiman' if 0 else n
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; bpy.ops.import_scene.gltf(filepath=f'{D}/nuevo/{n}.glb')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; ms=[o for o in sc.objects if o.type=='MESH' and not o.name.startswith('Icos')]
def mat(o):
    m=o.data.materials[0]; k=m.name.split('.')[0]; m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=n if k=='criatura' else (k if k in('cuerpo_cz','cabeza_cz') else None); f=f'{D}/t_{t}'
    if t is None or not os.path.exists(f+'.png'):
        q={'mutacion':(.3,.05,.7,1),'ojo_brilla':(.7,.3,1,1),'pelo':(.018,.012,.009,1),'cobre':(.5,.2,.09,1),'acero':(.6,.6,.6,1),'cuero2':(.09,.045,.022,1),'madera':(.2,.12,.06,1),'plumas':(.6,.55,.45,1),'panuelo':(.3,.05,.03,1)}.get(k,(.12,.08,.05,1)); b.inputs['Base Color'].default_value=q
        if k in('mutacion','ojo_brilla'): b.inputs['Emission Color'].default_value=q; b.inputs['Emission Strength'].default_value=1.2
        return
    def im(s,ns=False):
        i=nt.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f+s+'.png'); 
        if ns: i.image.colorspace_settings.name='Non-Color'
        return i
    nt.links.new(im('').outputs[0],b.inputs['Base Color']); nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(im('_n',1).outputs[0],nm.inputs['Color']); nt.links.new(nm.outputs[0],b.inputs['Normal'])
    s=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(im('_o',1).outputs[0],s.inputs[0]); nt.links.new(s.outputs[1],b.inputs['Roughness']); nt.links.new(s.outputs[2],b.inputs['Metallic'])
    if os.path.exists(f+'_e.png'): e=im('_e',1); mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=1.5; nt.links.new(e.outputs[0],mu.inputs[0]); nt.links.new(mu.outputs[0],b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value=(.45,.12,1,1)
[mat(o) for o in ms]
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
P=[o.matrix_world@v.co for o in ms for v in o.data.vertices]; lo=Vector([min(p[i] for p in P) for i in range(3)]); hi=Vector([max(p[i] for p in P) for i in range(3)]); c=(lo+hi)/2; r=max(hi-lo); print('caja',lo,hi)
sc.render.engine='CYCLES'; sc.cycles.samples=8; sc.cycles.use_denoising=True; sc.cycles.max_bounces=2; sc.render.resolution_x=int(os.environ.get('RX',620)); sc.render.resolution_y=int(os.environ.get('RY',440))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.6,.66,1); w.node_tree.nodes['Background'].inputs[1].default_value=.8
s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); s.data.energy=3.2; s.data.angle=.1; sc.collection.objects.link(s); s.rotation_euler=(math.radians(40),math.radians(-25),math.radians(-20))
bpy.ops.mesh.primitive_plane_add(size=r*6,location=(c.x,c.y,0))
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); cam.data.type='ORTHO'; cam.data.ortho_scale=r*float(os.environ.get('ZO',1.2)); sc.collection.objects.link(cam); sc.camera=cam
if 'FZ' in os.environ: c=Vector((c.x,c.y,float(os.environ['FZ'])))
out=[]
for i,x in enumerate(L):
    k,f=x[0],float(x[1]); aa=math.radians(float(x[2]) if len(x)>2 else az); d=Vector((math.sin(aa)*.96,-math.cos(aa)*.96,.28)); cam.location=c+d*r*3; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    if k=='rest': arm.data.pose_position='REST'
    else:
        arm.data.pose_position='POSE'; A=[a for a in bpy.data.actions if a.name.split('.')[0].split('_skel')[0]==k][0]; arm.animation_data.action=A
        try: arm.animation_data.action_slot=A.slots[0]
        except Exception as e: pass
        q=A.frame_range[0]+(A.frame_range[1]-A.frame_range[0])*f; sc.frame_set(int(q),subframe=q%1)
    p=f'{D}/_po_{n}_{i}.png'; sc.render.filepath=p; bpy.ops.render.render(write_still=True); out.append(p)
import subprocess; subprocess.run(['convert']+out+['+append',f'{D}/po_{n}.png'])
