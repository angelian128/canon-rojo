# retrata.py <modelo> <clip:n,clip:n> <salida> <angulo> <escala> <alto centro>
import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from com import *
m,cl,sal,an,esc,cz=sys.argv[1:7]; a=abre(m); s,c=escena(); import numpy as np
filas=[]
for q in cl.split(','):
    n,k=q.split(':'); k=int(k); ac=bpy.data.actions[n]; a.animation_data_create()
    for t in a.animation_data.nla_tracks: t.mute=True
    a.animation_data.action=ac
    if ac.slots: a.animation_data.action_slot=ac.slots[0]
    f0,f1=ac.frame_range; fila=[]
    for i in range(k):
        t=f0+(f1-f0)*i/(k-1); s.frame_set(int(t),subframe=t-int(t))
        mira(c,(0,0,float(cz)),math.radians(float(an)),.12,float(esc)); s.render.filepath='%s/tmp_%s.png'%(os.environ['S'],os.path.basename(sal)); bpy.ops.render.render(write_still=True)
        im=bpy.data.images.load(s.render.filepath,check_existing=False); w,h=im.size; p=np.array(im.pixels[:]).reshape(h,w,4)[::-1]; bpy.data.images.remove(im); fila.append(p)
    filas.append(np.concatenate(fila,1))
W=max(f.shape[1] for f in filas); filas=[np.pad(f,((0,0),(0,W-f.shape[1]),(0,0))) for f in filas]; o=np.concatenate(filas,0)
im=bpy.data.images.new('o',o.shape[1],o.shape[0]); im.pixels=o[::-1].ravel().tolist(); im.filepath_raw=sal; im.file_format='PNG'; im.save(); print('ok',o.shape)
