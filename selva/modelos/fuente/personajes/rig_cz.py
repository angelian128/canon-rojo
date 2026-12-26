import bpy,sys,math,random,numpy as np; sys.path.insert(0,'.')
from mathutils import Vector,Matrix
from pesos import *
import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc

S=1.9; Z0=.49963; d=np.load('m_cz.npz'); V,F,T=d['V'].copy(),d['F'],d['T']; V[:,2]+=Z0
tex=np.load('t_cz.npy').astype(float); ct=T.mean(1); col=tex[(ct[:,1]*2047).astype(int).clip(0,2047),(ct[:,0]*2047).astype(int).clip(0,2047)]
# quita la cabeza vieja: todo lo que no es pañuelo por encima de la barbilla
cf=V[F].mean(1); rojo=(col[:,1]/np.maximum(col[:,0],1)<.52)&(col[:,0]>45); cab=(cf[:,2]>.858)&(np.abs(cf[:,0])<.06)
print('nariz vieja',V[(V[:,2]>.88)&(np.abs(V[:,0])<.02),1].min()); quita=(cf[:,2]>.905)&(np.abs(cf[:,0])<.075)&(cf[:,1]<.09)&~((cf[:,0]>.066)); quita|=cab&~rojo&(cf[:,1]<.03)
# suaviza la frontera del corte: mayoría entre caras vecinas
zona=(cf[:,2]>.83)&(np.hypot(cf[:,0],cf[:,1])<.11); v2f=sp.coo_matrix((np.ones(F.size),(F.ravel(),np.repeat(np.arange(len(F)),3))),(len(V),len(F))).tocsr(); q=quita.astype(float)
for _ in range(14): m=(v2f@q)/np.maximum(np.asarray(v2f.sum(1)).ravel(),1); q=np.where(zona,m[F].mean(1),q)
quita=np.where(zona,q>.5,quita)
F,T=F[~quita],T[~quita]; us,inv=np.unique(F,return_inverse=True); V=V[us]; F=inv.reshape(-1,3)
A=sp.coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(len(V),)*2); _,l=cc(A,False); tam=np.bincount(l); ok=~((tam[l[F[:,0]]]<250)&(V[F[:,0],2]>.84)); F,T=F[ok],T[ok]; us,inv=np.unique(F,return_inverse=True); V=V[us]; F=inv.reshape(-1,3); print('islas',np.sort(tam)[::-1][:12])
# alisa el borde abierto del pañuelo
e=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; ee=np.sort(e,1); u,ct=np.unique(ee,axis=0,return_counts=True); b=u[ct==1]; b=b[(V[b[:,0],2]>.8)]; B=sp.coo_matrix((np.ones(len(b)*2),(np.r_[b[:,0],b[:,1]],np.r_[b[:,1],b[:,0]])),(len(V),)*2).tocsr(); db=np.asarray(B.sum(1)).ravel(); ib=db>0
A0=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(V),)*2).tocsr(); A0.data[:]=1; d0=np.asarray(A0.sum(1)).ravel(); cerca=((A0@(A0@(A0@ib.astype(float))))>0)&~ib
for _ in range(40):
    n=(B@V)/np.maximum(db,1)[:,None]; V[ib]=.5*V[ib]+.5*n[ib]; n=(A0@V)/d0[:,None]; V[cerca]=.6*V[cerca]+.4*n[cerca]
def ym(x,z,r=.03,dz=.012):
    s=(np.abs(V[:,0]-x)<r)&(np.abs(V[:,2]-z)<dz); return (V[s,1].min()+V[s,1].max())/2 if s.any() else 0.
R={'hips':(0,ym(0,.5,.05),.50),'spine':(0,ym(0,.60,.05),.60),'chest':(0,ym(0,.69,.05),.70),'neck':(0,.005,.835),'head':(0,.0,.875)}
for g,l in((1,'l'),(-1,'r')):
    y1=ym(.108*g,.805,.02); y2=ym(.205*g,.645,.03); y3=ym(.274*g,.55,.03); print('brazo y',y1,y2,y3)
    R.update({f'shoulder_{l}':(.03*g,y1,.82),f'arm_{l}':(.108*g,y1,.805),f'forearm_{l}':(.205*g,y2,.645),f'hand_{l}':(.274*g,y3,.55),f'fingers_{l}':(.287*g,y3-.005,.512),f'thigh_{l}':(.06*g,ym(.06*g,.46,.03),.49),f'shin_{l}':(.072*g,ym(.072*g,.27,.03)+.012,.275),f'foot_{l}':(.092*g,ym(.09*g,.09,.03),.065),f'toes_{l}':(.10*g,-.045,.02)})
R={k:np.array(v,float)*S for k,v in R.items()}; V*=S
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='viejo/cazador.glb')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; deja=('machete','mango','arco','cuerda')
for o in list(bpy.data.objects):
    if o.type!='ARMATURE' and o.name.split('.')[0] not in deja: bpy.data.objects.remove(o)
viejo={b.name:np.array(arm.matrix_world@b.head_local) for b in arm.data.bones}; padre={b.name:b.parent.name for b in arm.data.bones if b.parent and not b.name.endswith('_half')}
# pose de descanso: los brazos bajan al ángulo del esqueleto viejo
def ang(a,b): return math.atan2(b[0]-a[0],-(b[2]-a[2]))
def angy(a,b): return math.atan2(b[1]-a[1],-(b[2]-a[2]))
N0=dict(R); giro={}
for l in 'lr':
    a,f,h=f'arm_{l}',f'forearm_{l}',f'hand_{l}'; q=[]
    for p,c in((a,f),(f,h)):
        v0=Vector(R[c]-R[p]).normalized(); v1=Vector(viejo[c]-viejo[p]).normalized(); q.append(v0.rotation_difference(v1)); print('giro',p,round(math.degrees(q[-1].angle),1))
    giro[l]=q
def rot(q,P,c): M=np.array(q.to_matrix()); return (P-c)@M.T+c
seg={}; hijo={'hips':'spine','spine':'chest','chest':'neck','neck':'head','shoulder':'arm','arm':'forearm','forearm':'hand','hand':'fingers','thigh':'shin','shin':'foot','foot':'toes'}
for k,a in R.items():
    if k=='head': continue
    q,l=(k[:-2],k[-2:]) if k[-2:] in('_l','_r') else (k,''); h=hijo.get(q); h=h and h+l
    b=R[h] if h in R else {'fingers':a+np.array([.01*(1 if l=='_l' else -1),-.01,-.045])*S,'toes':a+np.array([0,-.035,0])*S}[q]; seg[k]=(a,b)
def pen(k,P):
    q=k[:-2] if k[-2:] in('_l','_r') else k; p=np.zeros(len(P)); z=P[:,2]/S; x=P[:,0]/S*(1 if k[-1]=='l' else -1)
    if k[-2:] in('_l','_r'): p+=np.where(x<-.004,9,0)
    if q in('hips','spine','chest'): p-=.045*S*(np.abs(P[:,0])/S<.105)
    if q in('forearm','hand','fingers'): p+=np.where(x<.155,9,0)
    if q=='shoulder': p+=.02*S
    if q=='arm': p+=np.where(x<.09,.05*S,0)
    return p
N,W=calor(V,F,seg,pen); ix={k:i for i,k in enumerate(N)}; X,Z=V[:,0]/S,V[:,2]/S
# faldón: sigue a la cadera y solo acompaña a medias al muslo
for l,g in(('l',1),('r',-1)):
    c=np.array(R[f'thigh_{l}'])/S; k=(Z>.345)&(Z<.52); r=np.hypot(X-g*.068,V[:,1]/S-c[1]); s=k*np.clip((r-.045)/.012,0,1); t=W[:,ix[f'thigh_{l}']]*s; W[:,ix[f'thigh_{l}']]-=t*.55; W[:,ix['hips']]+=t*.55
# hombrera rígida
s=(X>.075)&(Z>.74)&(np.hypot(X-.108,V[:,1]/S-R['arm_l'][1]/S)>.034); s&=(Z>.80)|(X>.13); print('hombrera',s.sum()); W[s]*=.0; W[s,ix['arm_l']]=.6; W[s,ix['shoulder_l']]=.4
E=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(len(V),)*2).tocsr(); A.data[:]=1; D=np.asarray(A.sum(1)).ravel()
for _ in range(6): W=.5*W+.5*(A@W)/D[:,None]
W/=W.sum(1,keepdims=True); N,W=mitades(N,W,padre); o4=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,o4,0,1); W/=W.sum(1,keepdims=True); ix={k:i for i,k in enumerate(N)}
P=V.copy()
for l in 'lr':
    a,f,h,g=[f'{k}_{l}' for k in('arm','forearm','hand','fingers')]; q1,q2=giro[l]; I=q1.copy(); I.identity(); nf=rot(q1,R[f][None],R[a])[0]
    def tr(k):
        if k==a: return lambda p:rot(q1,p,R[a])
        if k==a+'_half': m=I.slerp(q1,.5); return lambda p:rot(m,p,R[a])
        if k==f+'_half': m=q1.slerp(q2,.5); return lambda p:rot(m,p,R[f])+nf-R[f]
        return lambda p:rot(q2,p,R[f])+nf-R[f]
    for k in(a,a+'_half',f,f+'_half',h,h+'_half',g,g+'_half'):
        if k in ix: w=W[:,ix[k]]; P+=(tr(k)(V)-V)*w[:,None]
    N0[f]=nf; N0[h]=tr(h)(R[h][None])[0]; N0[g]=tr(h)(R[g][None])[0]
V,R=P,N0; R['mochila']=R['chest']+np.array([0,.1,0])
bpy.context.view_layer.objects.active=arm; arm.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
for b in arm.data.edit_bones:
    k=b.name.replace('_half','')
    if k in R: v=b.tail-b.head; b.head=arm.matrix_world.inverted()@Vector(R[k]); b.tail=b.head+v
bpy.ops.object.mode_set(mode='OBJECT')
def mesh(nom,V,F,T,mat,N,W,suave=True):
    me=bpy.data.meshes.new(nom); me.from_pydata(np.asarray(V).tolist(),[],np.asarray(F).tolist())
    if T is not None: uv=me.uv_layers.new(name='UV'); t=T.reshape(-1,2).copy(); t[:,1]=1-t[:,1]; uv.data.foreach_set('uv',t.ravel())
    if T is None:
        L=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',L); G=np.asarray(V)[L]; u1=me.uv_layers.new(name='UV'); u1.data.foreach_set('uv',G[:,[0,2]].ravel()); u2=me.uv_layers.new(name='UV2'); u2.data.foreach_set('uv',G[:,[1,1]].ravel())
    me.polygons.foreach_set('use_smooth',[suave]*len(F)); me.materials.append(bpy.data.materials.get(mat) or bpy.data.materials.new(mat)); me.validate()
    if T is None and nom!='plumas':
        import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(nom,me); bpy.context.scene.collection.objects.link(o)
    for j,k in enumerate(N):
        i=np.nonzero(W[:,j]>.004)[0]
        if len(i):
            g=o.vertex_groups.new(name=k)
            for v in i: g.add([int(v)],float(W[v,j]),'REPLACE')
    o.parent=arm; o.modifiers.new('a','ARMATURE').object=arm; return o
mesh('cuerpo',V,F,T,'cuerpo_cz',N,W)
# cabeza detallada
c=np.load('m_cab.npz'); C,CF,CT=c['V'].copy(),c['F'],c['T']; k=.155; punta=float(sys.argv[2]) if len(sys.argv)>2 else -.093; C=C*k; C[:,1]+=punta+.307*k; C[:,2]+=.9165; C*=S
w=np.clip((C[:,2]/S-.845)/.02,0,1); mesh('cabeza',C,CF,CT,'cabeza_cz',['head','neck'],np.stack([w,1-w],1)); cy=(punta+.307*k)*S; q=k*S; en=lambda x,y,z:np.array([x*q,y*q+cy,z*q+.9165*S])
# moño, trenzas y cuentas
random.seed(3); pv=[];pf=[];pw=[];bv=[];bf=[];bw=[]
def bola(v,f,w,c,r,ej=None,n=(8,6),wt=1.):
    b=len(v); M=np.eye(3) if ej is None else ej
    for i in range(n[1]+1):
        for j in range(n[0]): a=math.pi*i/n[1]; t=2*math.pi*j/n[0]; v.append(c+M@(np.array([math.sin(a)*math.cos(t),math.sin(a)*math.sin(t),math.cos(a)])*r)); w.append(wt)
    for i in range(n[1]):
        for j in range(n[0]): k=(j+1)%n[0]; f+=[[b+i*n[0]+j,b+i*n[0]+n[0]+j,b+i*n[0]+n[0]+k],[b+i*n[0]+j,b+i*n[0]+n[0]+k,b+i*n[0]+k]]
def trenza(pts,r,cuenta=None):
    pts=np.array(pts); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; n=int(s[-1]/(r*1.15))
    for i in range(n):
        t=s[-1]*(i+.5)/n; c=np.array([np.interp(t,s,pts[:,j]) for j in range(3)]); c2=np.array([np.interp(min(t+r,s[-1]),s,pts[:,j]) for j in range(3)]); e=c2-c; e/=max(np.linalg.norm(e),1e-9); lado=np.cross(e,[0,1,0]) if abs(e[1])<.8 else np.array([1.,0,0]); lado/=np.linalg.norm(lado); no=np.cross(e,lado); g=1 if i%2 else -1; a=.62*g; M=np.stack([lado*math.cos(a)+e*math.sin(a),no,e*math.cos(a)-lado*math.sin(a)],1); z=c[2]/S; ad=1-.35*i/n; bola(pv,pf,pw,c+lado*g*r*.42*ad,np.array([r*.62,r*.72,r*1.25])*ad,M,(7,5),float(np.clip((z-.845)/.03,.0,1)))
        if cuenta and i in cuenta:
            for h in(-.5,.5): bola(bv,bf,bw,c+e*h*r,np.array([r*1.25,r*1.25,r*.55]),None,(8,4),float(np.clip((z-.845)/.03,0,1)))
for i in range(9): # moño enrollado
    a=i*.7; bola(pv,pf,pw,en(.045*math.cos(a)*(1-i/14),.26+.045*math.sin(a)*(1-i/14),.415+.012*i),np.array([.075,.075,.055])*q*(1-i*.035),None,(10,7))
for i in range(12): a=i*math.pi/6; bola(bv,bf,bw,en(.062*math.cos(a),.235+.062*math.sin(a),.365),np.array([.02,.02,.014])*q)
for i,x in enumerate((-.10,-.05,0,.05,.10)):
    x2=x*1.35; trenza([en(x*.35,.27,.37),en(x*.8,.335,.27),en(x2,.352,.10),en(x2,.345,-.08),en(x2*1.05,.33,-.22),en(x2*1.1,.36,-.33-.03*(i%2))],.030*q,(11,) if i in(0,3) else None)
trenza([en(-.225,.0,.24),en(-.262,-.03,.12),en(-.268,-.05,-.02),en(-.272,-.055,-.17),en(-.27,-.06,-.30)],.026*q,(4,8,13))
z=lambda w:np.stack([np.array(w),1-np.array(w)],1); mesh('trenzas',pv,pf,None,'pelo',['head','neck'],z(pw)); mesh('cuentas',bv,bf,None,'cobre',['head','neck'],z(bw))
# armas y carcaj en su sitio nuevo
for o in bpy.data.objects:
    n=o.name.split('.')[0]
    if n not in deja or o.type!='MESH': continue
    h={'machete':'hand_r','mango':'hand_r','arco':'hand_l','cuerda':'hand_l'}.get(n,'chest'); dv=R[h]-viejo[h]
    if h=='chest': dv=dv+np.array([0,.0,.0])
    for v in o.data.vertices: v.co=v.co+Vector(dv)
    print('arma',n,dv.round(3))
# carcaj de cuero con aros, correa y flechas emplumadas
def tubo(v,f,pts,rad,n=14,oval=1.,ej=None,tapa=True):
    b0=len(v); pts=np.array(pts); m=len(pts)
    for i in range(m):
        e=pts[min(i+1,m-1)]-pts[max(i-1,0)]; e=e/np.linalg.norm(e); a=np.array(ej if ej is not None else [0,1.,0]); a=a-e*(a@e); a/=np.linalg.norm(a); c=np.cross(e,a)
        for j in range(n): t=2*math.pi*j/n; v.append(pts[i]+(c*math.cos(t)+a*math.sin(t)*oval)*rad[i])
    for i in range(m-1):
        for j in range(n): k=(j+1)%n; f+=[[b0+i*n+j,b0+i*n+k,b0+i*n+n+k],[b0+i*n+j,b0+i*n+n+k,b0+i*n+n+j]]
    for i,g in((0,1),(m-1,-1)) if tapa else ():
        c=len(v); v.append(pts[i])
        for j in range(n): k=(j+1)%n; f.append([c,b0+i*n+k,b0+i*n+j][::g])
def espalda(x,z):
    s=(np.abs(V[:,0]-x)<.05)&(np.abs(V[:,2]-z)<.04); return V[s,1].max() if s.any() else .15
A1,B1=np.array([.02,0,1.06]),np.array([-.215,0,1.60]); y=max(espalda(A1[0]*(1-t)+B1[0]*t,A1[2]*(1-t)+B1[2]*t) for t in(0,.25,.5,.75))+.040; A1[1]=y; B1[1]=y+.02; ej=(B1-A1)/np.linalg.norm(B1-A1); en2=lambda t:A1+(B1-A1)*t; uno=lambda v:(['chest'],np.ones((len(v),1)))
v=[];f=[]; t=[0,.02,.2,.5,.8,.97,1.,1.,.9]; tubo(v,f,[en2(x) for x in t],[.030,.043,.047,.051,.055,.058,.060,.052,.050],18,.8); mesh('carcaj',v,f,None,'cuero2',*uno(v))
v=[];f=[]
for x,g in((.10,.050),(.13,.050),(.52,.055),(.90,.061),(.93,.061)): tubo(v,f,[en2(x-.008),en2(x),en2(x+.008)],[g-.004,g+.004,g-.004],18,.8,None,False)
mesh('aros',v,f,None,'cobre',*uno(v))
v=[];f=[]; pv2=[];pf2=[]
for i in range(6):
    a=i*2.4; o1=np.array([math.cos(a),math.sin(a)*.7,0])*.026; ini=en2(.7)+o1*.5; fin=en2(1.)+o1*1.4+ej*(.20+.03*(i%3)); d1=(fin-ini)/np.linalg.norm(fin-ini); tubo(v,f,[ini,fin],[.0042,.0042],6)
    for k in range(3):
        t=a+k*2.094; w=np.cross(d1,[math.cos(t),math.sin(t),.2]); w/=np.linalg.norm(w); p0=fin-d1*.125; p1=fin-d1*.015; b=len(pv2); pv2+=[p0,p0+d1*.03+w*.016,p1+w*.020,p1-d1*.012]; pf2+=[[b,b+1,b+2],[b,b+2,b+3],[b+2,b+1,b],[b+3,b+2,b]]
mesh('flechas',v,f,None,'madera',*uno(v)); mesh('plumas',pv2,pf2,None,'plumas',*uno(pv2),False)
# arco: vendas de cobre y cuero, puntas de hueso
o=[o for o in bpy.data.objects if o.name.split('.')[0]=='arco'][0]; Q=np.array([list(o.matrix_world@x.co) for x in o.data.vertices]); lo,hi=Q[:,1].min(),Q[:,1].max(); print('arco',Q.min(0).round(3),Q.max(0).round(3))
def centro(y): s=np.argsort(np.abs(Q[:,1]-y))[:8]; return Q[s].mean(0),np.linalg.norm(Q[s]-Q[s].mean(0),axis=1).max()
for nom,mat,L,gr in(('arco_cobre','cobre',(.06,.09,.24,.27,.36,.64,.73,.76,.91,.94),1.12),('arco_cuero','panuelo',(.30,.70),1.10)):
    v=[];f=[]
    for x in L:
        a,ra=centro(lo+(hi-lo)*x); b,_=centro(lo+(hi-lo)*(x+.035)); e=b-a; e/=max(np.linalg.norm(e),1e-6); h=.006 if mat=='cobre' else .022; ra=min(ra,.022); tubo(v,f,[a-e*h,a-e*h*.4,a+e*h*.4,a+e*h],[ra*gr*.96,ra*gr*1.1,ra*gr*1.1,ra*gr*.96],10,1.,[1,0,0])
    m=mesh(nom,v,f,None,mat,['hand_l'],np.ones((len(v),1))); bpy.ops.object.select_all(action='DESELECT'); m.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.join()
from suelo import suelo
suelo(arm,bpy.data.objects['cuerpo'],('idle','walk','run','crouch','crouch_walk','aim','aim_walk','shoot'),('fall',))
bpy.ops.export_scene.gltf(filepath=sys.argv[1]+'cazador.glb',export_animation_mode='ACTIONS',export_materials='EXPORT',export_image_format='NONE',export_optimize_animation_size=True,export_yup=True,export_apply=False)
