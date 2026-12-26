import os,bpy,sys,math,random,numpy as np; sys.path.insert(0,'.')
from mathutils import Vector
from pesos import *
n=sys.argv[1]; DEST=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/'
J={ # u a lo largo (nariz 0, cola 1), v altura
'jaguar':dict(S=1.7,hips=(.72,.80),spine=(.58,.82),chest=(.38,.80),neck=(.24,.82),head=(.13,.86),arm=(.29,.62),forearm=(.31,.42),hand=(.30,.14),thigh=(.72,.70),shin=(.69,.43),foot=(.80,.24),tail=(.82,.82),tail2=(.86,.42)),
'jaguar_mutante':dict(S=2.05,hips=(.71,.75),spine=(.56,.77),chest=(.38,.76),neck=(.22,.78),head=(.13,.80),arm=(.29,.6),forearm=(.30,.38),hand=(.29,.13),thigh=(.70,.65),shin=(.68,.40),foot=(.80,.23),tail=(.80,.80),tail2=(.86,.42)),
'alfa':dict(S=4.1,hips=(.66,.72),spine=(.53,.74),chest=(.37,.72),neck=(.21,.74),head=(.12,.77),arm=(.29,.6),forearm=(.30,.38),hand=(.29,.13),thigh=(.67,.6),shin=(.64,.38),foot=(.74,.22),tail=(.74,.78),tail2=(.83,.42),ojo=(.055,.765)),
'venado':dict(S=1.6,hips=(.85,.62),spine=(.68,.64),chest=(.45,.60),neck=(.27,.58),head=(.15,.72),arm=(.39,.50),forearm=(.43,.36),hand=(.42,.19),thigh=(.85,.55),shin=(.85,.39),foot=(.94,.27),tail=(.96,.68),tail2=(.985,.57)),
'carpincho':dict(S=1.2,hips=(.78,.62),spine=(.62,.65),chest=(.40,.62),neck=(.28,.72),head=(.19,.80),arm=(.37,.5),forearm=(.40,.30),hand=(.40,.12),thigh=(.80,.5),shin=(.81,.32),foot=(.90,.20),tail=(.97,.6),tail2=(.99,.52)),
'caiman':dict(S=3.0,hips=(.52,.60),chest=(.35,.62),neck=(.19,.74),head=(.15,.8),jaw=(.13,.72),arm=(.25,.55),hand=(.26,.33),leg=(.52,.55),foot=(.50,.33),tail=(.56,.6),tail2=(.70,.42),tail3=(.85,.22))}
J['caiman_mutante']=dict(J['caiman'],S=3.9); c=J[n]; malla='caiman' if 'caiman' in n else n
d=np.load(f'm_{malla}.npz'); V,F,T=d['V'].copy(),d['F'],d['T']; lo=V.min(0); L,Hh=np.ptp(V[:,1]),np.ptp(V[:,2]); Vn=np.stack([V[:,0]/L,(V[:,1]-lo[1])/L,(V[:,2]-lo[2])/Hh],1); S=c['S']
y0=-.41 if 'caiman' not in n else -.485
V=np.stack([V[:,0]/L*S,(Vn[:,1]+y0)*S,Vn[:,2]*Hh/L*S],1); W3=lambda x,u,v:np.array([x*S,(u+y0)*S,v*Hh/L*S])
def corte(u,v,lado,r=.09):
    m=(np.abs(Vn[:,2]-v)<.03)&(np.abs(Vn[:,1]-u)<r)&(Vn[:,0]*lado>.012)
    return (Vn[m,0].mean(),Vn[m,1].min()*.5+Vn[m,1].max()*.5) if m.sum()>3 else (.06*lado,u)
R={}; pat=('arm','forearm','hand') if 'caiman' not in n else ('arm','hand'); atr=('thigh','shin','foot') if 'caiman' not in n else ('leg','foot')
for k in c:
    if k in('S','ojo') or k in pat or k in atr: continue
    s=(np.abs(Vn[:,1]-c[k][0])<.015)&(np.abs(Vn[:,2]-c[k][1])<.12); R[k]=W3(Vn[s,0].mean() if k.startswith('tail') and s.sum()>4 else 0,*c[k])
for l,g in(('l',1),('r',-1)):
    for cad in(pat,atr):
        q=[corte(*c[k],g) for k in cad]
        if 'caiman' in n: q=[(g*.045,c[cad[0]][0]),(g*.085,c[cad[1]][0]+.0)]
        else: du=q[-1][1]-c[cad[-1]][0]; q[0]=(q[1][0]*.85,c[cad[0]][0]+du*.25); q[1]=(q[1][0],c[cad[1]][0]*.5+q[1][1]*.5)
        for k,(x,u) in zip(cad,q): R[f'{k}_{l}']=W3(x,u,c[k][1])
print(n,{k:v.round(2).tolist() for k,v in R.items() if k.endswith(('_l','_r'))})
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'viejo/{n}.glb')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for o in list(bpy.data.objects):
    if o.type!='ARMATURE': bpy.data.objects.remove(o)
bpy.context.view_layer.objects.active=arm; arm.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
for b in arm.data.edit_bones:
    k=b.name.replace('_half','')
    if k in R: v=b.tail-b.head; b.head=arm.matrix_world.inverted()@Vector(R[k]); b.tail=b.head+v
bpy.ops.object.mode_set(mode='OBJECT'); padre={b.name:b.parent.name for b in arm.data.bones if b.parent and not b.name.endswith('_half')}
A=[a for a in bpy.data.actions if a.name.startswith('eat')]
for a in A:
    for fc in [f for l in a.layers for st in l.strips for cb in st.channelbags for f in cb.fcurves]:
        if 'rotation_quaternion' in fc.data_path and ('neck' in fc.data_path or 'head' in fc.data_path) and fc.array_index in(1,2,3):
            for kp in fc.keyframe_points: kp.co[1]*=-1.45; kp.handle_left[1]*=-1.45; kp.handle_right[1]*=-1.45
# segmentos para los pesos
hijo={'hips':'spine','spine':'chest','chest':'neck','neck':'head','tail':'tail2','tail2':'tail3','arm':'forearm','forearm':'hand','thigh':'shin','shin':'foot','leg':'foot'}; seg={}
if 'caiman' in n: hijo.update(hips='chest',arm='hand')
for k,a in R.items():
    if k=='jaw': continue
    q,l=(k[:-2],k[-2:]) if k[-2:] in('_l','_r') else (k,''); h=hijo.get(q); h=h and h+l
    if h in R: b=R[h]
    elif q=='head': b=W3(0,.03,c['head'][1]-.10)
    elif q in('hand','foot'): b=np.array([a[0]*(1 if 'caiman' not in n else 1.35),a[1]-(.03 if 'caiman' not in n else .02)*S,.02*S])
    else: b=W3(R[k][0]/S,.99,.35 if n in('jaguar','jaguar_mutante','alfa') else (.05 if 'caiman' in n else .5))
    seg[k]=(a,b)
patas=pat+atr; ingle=.52 if 'caiman' not in n else .50
def pen(k,P):
    q=k[:-2] if k[-2:] in('_l','_r') else k; p=np.zeros(len(P)); z=P[:,2]/(Hh/L*S)
    if k[-2:] in('_l','_r'): p+=np.where(P[:,0]*(1 if k[-1]=='l' else -1)<-.004*S,9,0)
    if q in(pat[0],atr[0]): p+=.05*S+np.clip(z-c[q][1],0,1)*.8*S
    if q in('hips','spine','chest') and 'caiman' not in n: p-=.045*S*(z>.42)+.05*S*np.clip((z-.33)/.08,0,1)*(z<=.42)
    if q in patas and 'caiman' not in n: p+=np.clip(np.abs(P[:,1]-(R[q+'_l'][1]+R[q+'_r'][1])/2)-(.075 if q in pat else .10)*S,0,9)*3*(z>.3)
    if q.startswith('tail') and 'caiman' not in n: p+=np.where(P[:,1]<R['tail'][1]-.02*S,9,0)
    return p
N,W=calor(V,F,seg,pen); print("PESOS",np.isnan(W).sum(),N,(W>.5).sum(0),np.isnan(V).sum(),{k:np.isnan(np.array(v)).any() for k,v in seg.items() if np.isnan(np.array(v)).any()}); N,W=mitades(N,W,padre); o4=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,o4,0,1); W/=W.sum(1,keepdims=True)
def mesh(nom,V,F,T,mat,N,W):
    me=bpy.data.meshes.new(nom); me.from_pydata(V.tolist(),[],F.tolist())
    if T is not None: uv=me.uv_layers.new(name='UV'); t=T.reshape(-1,2).copy(); t[:,1]=1-t[:,1]; uv.data.foreach_set('uv',t.ravel())
    me.polygons.foreach_set('use_smooth',[T is not None]*len(F)); m=bpy.data.materials.new(mat); me.materials.append(m); me.validate()
    if T is None:
        import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(nom,me); bpy.context.scene.collection.objects.link(o)
    for j,k in enumerate(N):
        i=np.nonzero(W[:,j]>.004)[0]
        if len(i)==0: continue
        g=o.vertex_groups.new(name=k)
        for v in i: g.add([int(v)],float(W[v,j]),'REPLACE')
    o.parent=arm; o.modifiers.new('a','ARMATURE').object=arm; return o
mesh('cuerpo',V,F,T,'criatura',N,W)
def pega(P): i=np.argmin(((V-P)**2).sum(1)); return W[i]
if n=='caiman_mutante':
    random.seed(5); cv=[];cf=[];cw=[]
    for i in range(26):
        u=.21+.60*(i/25)**1.05; lados=[0] if i%3==1 else ([-1] if i%3 else [1])
        for g in lados:
            an=.028*(1-max(0,u-.5)*1.3); s=(np.abs(Vn[:,1]-u)<.012)&(np.abs(Vn[:,0]-g*an)<.012)
            if not s.any(): continue
            z=V[s,2].max(); h=S*(.012+.034*random.random()**1.6)*(1.15-max(0,u-.45)*1.2)*(1 if g==0 else .8); r=.0035*S+h*.17; b=len(cv); w=pega(np.array([g*an*S,(u+y0)*S,z])); inc=Vector((g*.45+random.uniform(-.15,.15),.35+random.uniform(-.1,.2),1)).normalized()
            for k in range(6): cv.append([g*an*S+r*math.cos(k*math.pi/3),(u+y0)*S+r*math.sin(k*math.pi/3),z-.25*h])
            for k in range(6): cv.append([cv[b+k][0]+inc.x*h*.7,cv[b+k][1]+inc.y*h*.7,cv[b+k][2]+inc.z*h*.7+.25*h])
            cv.append([g*an*S+inc.x*h*1.15,(u+y0)*S+inc.y*h*1.15,z+inc.z*h*1.15]); cw+=[w]*13
            for k in range(6): q=(k+1)%6; cf+=[[b+k,b+q,b+6+q],[b+k,b+6+q,b+6+k],[b+6+k,b+6+q,b+12]]
    mesh('cristales',np.array(cv),np.array(cf),None,'mutacion',N,np.array(cw))
if 'ojo' in c:
    u,v=c['ojo']; ev=[];ef=[];ew=[]
    for g in(1,-1):
        s=(np.abs(Vn[:,1]-u)<.014)&(np.abs(Vn[:,2]-v)<.03)&(Vn[:,0]*g>0); x=np.median(Vn[s,0]) if s.any() else g*.03; P=W3(x*.97,u,v); r=(.0075 if n=='jaguar_mutante' else .010)*S; b=len(ev); print('ojo',P.round(3),s.sum())
        for i in range(7):
            for k in range(12): f=math.pi*i/6; t=k*math.pi/6; ev.append([P[0]+r*math.sin(f)*math.cos(t),P[1]+r*math.sin(f)*math.sin(t),P[2]+r*math.cos(f)])
        for i in range(6):
            for k in range(12): q=(k+1)%12; ef+=[[b+i*12+k,b+i*12+12+k,b+i*12+12+q],[b+i*12+k,b+i*12+12+q,b+i*12+q]]
        ew+=[pega(P)]*84
    mesh('ojos',np.array(ev),np.array(ef),None,'ojo_brilla',N,np.array(ew))
from suelo import suelo
suelo(arm,bpy.data.objects['cuerpo'],('idle','walk','run','eat'),('die',))
bpy.ops.export_scene.gltf(filepath=(sys.argv[2] if len(sys.argv)>2 else DEST)+n+'.glb',export_animation_mode='ACTIONS',export_materials='EXPORT',export_image_format='NONE',export_optimize_animation_size=True,export_yup=True,export_apply=False)
