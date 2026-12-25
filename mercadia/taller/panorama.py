import bpy,os,numpy as np
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('ofi.blend'));S=bpy.context.scene
c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o
c.type='PANO';c.panorama_type='EQUIRECTANGULAR';o.location=(-.6,-.7,1.45);o.rotation_euler=Vector((1,0,0)).to_track_quat('-Z','Y').to_euler();c.clip_start=.05
S.render.resolution_x,S.render.resolution_y=1024,512;S.cycles.samples=64
S.render.image_settings.file_format='OPEN_EXR';S.render.filepath=os.path.abspath('hor/pano.exr');bpy.ops.render.render(write_still=True)
i=bpy.data.images.load(S.render.filepath);a=np.zeros(1024*512*4,'f');i.pixels.foreach_get(a);np.save('hor/pano.npy',a.reshape(512,1024,4)[::-1])
