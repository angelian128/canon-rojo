import bpy,numpy as np,os
from PIL import Image,ImageDraw
from scipy import ndimage as nd
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('hor/listo.blend'));m=bpy.data.objects['cascaron'].data;lm=m.uv_layers['lm'].data
K=2;N=2048*K;im=Image.new('L',(N,N));d=ImageDraw.Draw(im)
for p in m.polygons:
    d.polygon([(lm[i].uv[0]*N-.5,lm[i].uv[1]*N-.5) for i in p.loop_indices],fill=255)
a=np.array(im)>0;id_,n=nd.label(a);f=a.reshape(2048,K,2048,K).mean((1,3));i2=id_.reshape(2048,K,2048,K).max((1,3))
np.savez_compressed('hor/islas.npz',id=i2.astype('i4'),lleno=(f>.99));print('##',n,f.mean())
