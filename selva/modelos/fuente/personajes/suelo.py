# Apoya las animaciones en el suelo: sube o baja la cadera según el punto más bajo de la malla
import bpy,numpy as np
from mathutils import Vector
def suelo(arm,cuerpo,fijos,finales):
    sc=bpy.context.scene; hb=arm.data.bones['hips']; ad=arm.animation_data or arm.animation_data_create()
    for t in list(ad.nla_tracks): t.mute=True
    def bajo(f):
        sc.frame_set(int(f),subframe=f%1); e=cuerpo.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); q=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',q); e.to_mesh_clear(); M=np.array(cuerpo.matrix_world); q=q.reshape(-1,3)@M[2,:3]+M[2,3]; return float(np.sort(q)[6])
    for A in bpy.data.actions:
        k=A.name.split('.')[0].split('_skel')[0]
        if k not in fijos and k not in finales: continue
        ad.action=A; ad.action_slot=A.slots[0]; a,b=A.frame_range; z=min(bajo(a+(b-a)*i/7) for i in range(8)) if k in fijos else bajo(b); d=arm.matrix_world.to_3x3().inverted()@Vector((0,0,-z+(.0 if k in fijos else -.02))); d=hb.matrix_local.to_3x3().inverted()@d; n=0
        for f in [f for l in A.layers for st in l.strips for cb in st.channelbags for f in cb.fcurves]:
            if f.data_path=='pose.bones["hips"].location':
                n+=1
                for kp in f.keyframe_points: p=1. if k in fijos else min(1,max(0,(kp.co[0]-a)/(b-a)*1.3)); s=d[f.array_index]*p; kp.co[1]+=s; kp.handle_left[1]+=s; kp.handle_right[1]+=s
        print('suelo',k,round(z,3),'canales',n)
    ad.action=None
    for t in list(ad.nla_tracks): t.mute=False
