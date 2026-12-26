# Esqueleto de un .glb: lee la postura de reposo, dobla patas y brazos con cinemática inversa y guarda animaciones.
# Los giros se dan en ejes del cuerpo: X = agacharse hacia adelante (+), Y = voltear a su izquierda (+), Z = ladearse a su derecha (+).
import json,struct,numpy as np
def rx(a): c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def giro(x=0,y=0,z=0): return ry(np.radians(y))@rx(np.radians(x))@rz(np.radians(z))
def q_de(m):
    t=np.trace(m)
    if t>0: s=np.sqrt(t+1)*2; q=[(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(m))); j,k=(i+1)%3,(i+2)%3; s=np.sqrt(max(1e-12,1+m[i,i]-m[j,j]-m[k,k]))*2; q=[0,0,0,0]; q[i]=s/4; q[j]=(m[j,i]+m[i,j])/s; q[k]=(m[k,i]+m[i,k])/s; q[3]=(m[k,j]-m[j,k])/s
    q=np.array(q); return q/np.linalg.norm(q)
def m_de(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def slerp(a,b,t):
    a=np.array(a,float); b=np.array(b,float); d=a@b
    if d<0: b=-b; d=-d
    if d>.9995: q=a+(b-a)*t; return q/np.linalg.norm(q)
    o=np.arccos(d); return (np.sin((1-t)*o)*a+np.sin(t*o)*b)/np.sin(o)
def curva(t,*k):
    # poses clave [(tiempo, valor)...] con arranque y llegada suaves, sin pasarse
    T=np.array([x[0] for x in k],float); V=np.array([np.atleast_1d(np.array(x[1],float)) for x in k])
    if t<=T[0]: r=V[0]
    elif t>=T[-1]: r=V[-1]
    else:
        i=int(np.searchsorted(T,t,side='right')-1); h=np.diff(T)[:,None]; d=np.diff(V,axis=0)/h; m=np.zeros_like(V)
        for a in range(1,len(T)-1):
            p=d[a-1]*d[a]; m[a]=np.where(p>0,2*p/np.where(np.abs(d[a-1]+d[a])<1e-9,1,d[a-1]+d[a]),0)
        u=(t-T[i])/(T[i+1]-T[i]); H=T[i+1]-T[i]
        r=(2*u**3-3*u*u+1)*V[i]+(u**3-2*u*u+u)*H*m[i]+(-2*u**3+3*u*u)*V[i+1]+(u**3-u*u)*H*m[i+1]
    return float(r[0]) if len(r)==1 else r
class Glb:
    def __init__(s,ruta):
        b=open(ruta,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.bin=bytearray(b[28+n:]); s.ns=s.j['nodes']
        sk=s.j['skins'][0]; s.jo=sk['joints']; s.nom=[s.ns[i]['name'] for i in s.jo]; s.id={n:i for i,n in enumerate(s.nom)}
        ib=s.lee(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); G=np.linalg.inv(ib)
        pa={c:i for i,x in enumerate(s.ns) for c in x.get('children',[])}; s.pad=[s.jo.index(pa[i]) if pa.get(i) in s.jo else -1 for i in s.jo]
        s.P0=G[:,:3,3].copy(); s.R0=np.array([(lambda u,_,v:u@v)(*np.linalg.svd(g[:3,:3])) for g in G])
        s.largo={n:len(s.nom) for n in []}; s.prof=sorted(range(len(s.nom)),key=lambda i:s._pr(i)); s.anims={}
        s.V=[];s.J=[];s.W=[]
        for x in s.ns:
            if 'mesh' in x and 'skin' in x:
                for p in s.j['meshes'][x['mesh']]['primitives']: a=p['attributes']; s.V.append(s.lee(a['POSITION'])); s.J.append(s.lee(a['JOINTS_0'])); s.W.append(s.lee(a['WEIGHTS_0']).astype(float)/(1 if s.j['accessors'][a['WEIGHTS_0']]['componentType']==5126 else (255 if s.j['accessors'][a['WEIGHTS_0']]['componentType']==5121 else 65535)))
        s.V=np.concatenate(s.V); s.J=np.concatenate(s.J).astype(int); s.W=np.concatenate(s.W)
    def _pr(s,i): return 0 if s.pad[i]<0 else 1+s._pr(s.pad[i])
    def lee(s,k):
        a=s.j['accessors'][k]; v=s.j['bufferViews'][a['bufferView']]; n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; t={5126:'<f4',5123:'<u2',5121:'u1',5125:'<u4'}[a['componentType']]
        o=v.get('byteOffset',0)+a.get('byteOffset',0); z=np.dtype(t).itemsize*n; st=v.get('byteStride',z)
        if st==z: return np.frombuffer(bytes(s.bin[o:o+z*a['count']]),t).reshape(a['count'],n)
        return np.array([np.frombuffer(bytes(s.bin[o+i*st:o+i*st+z]),t) for i in range(a['count'])])
    def pies(s,n):
        # punto de apoyo: lo más bajo que mueven esos huesos
        ids=[s.id[x] for x in (n,n+'_half') if x in s.id]; w=(s.W*np.isin(s.J,ids)).sum(1); v=s.V[w>.5]
        y=v[:,1].min(); q=v[v[:,1]<y+.03]; return np.array([q[:,0].mean(),y,(q[:,2].min()+q[:,2].max())/2])
    def guardar(s,ruta,quitar=()):
        viejas=[a for a in s.j.get('animations',[]) if a['name'] not in s.anims and a['name'] not in quitar]
        pon=[]
        for n,(fps,cu) in s.anims.items():
            cu=list(cu); T=s._acc(np.arange(len(cu),dtype='<f4')/fps,'SCALAR',True); ch=[];sa=[]
            for i in range(len(s.nom)):
                q=np.array([c[0][i] for c in cu]); 
                for f in range(1,len(q)):
                    if q[f]@q[f-1]<0: q[f]*=-1
                p=np.array([c[1][i] for c in cu])
                for camino,v,t in (('rotation',q,'VEC4'),('translation',p,'VEC3'),('scale',np.ones((len(cu),3)),'VEC3')):
                    if camino!='rotation' and np.ptp(v,axis=0).max()<1e-5: tt=s._acc(np.zeros(1,'<f4'),'SCALAR',True) if not hasattr(s,'_t0') else s._t0; s._t0=tt; v=v[:1]
                    else: tt=T
                    sa.append({'input':tt,'output':s._acc(v.astype('<f4'),t),'interpolation':'LINEAR'}); ch.append({'sampler':len(sa)-1,'target':{'node':s.jo[i],'path':camino}})
            pon.append({'name':n,'channels':ch,'samplers':sa})
        s.j['animations']=viejas+pon; s._limpia(); s.j['buffers'][0]['byteLength']=len(s.bin)
        J=json.dumps(s.j,separators=(',',':')).encode(); J+=b' '*(-len(J)%4); B=bytes(s.bin)+b'\0'*(-len(s.bin)%4)
        open(ruta,'wb').write(b'glTF'+struct.pack('<III',2,28+len(J)+len(B),len(J))+b'JSON'+J+struct.pack('<I',len(B))+b'BIN\0'+B)
    def _acc(s,a,t,mm=False):
        while len(s.bin)%4: s.bin.append(0)
        s.j['bufferViews'].append({'buffer':0,'byteOffset':len(s.bin),'byteLength':a.nbytes}); s.bin+=a.tobytes()
        x={'bufferView':len(s.j['bufferViews'])-1,'componentType':5126,'count':len(a),'type':t}
        if mm: x['min']=[float(a.min())]; x['max']=[float(a.max())]
        s.j['accessors'].append(x); return len(s.j['accessors'])-1
    def _limpia(s):
        # quita del archivo lo que ya nadie usa (las animaciones reemplazadas)
        us=set()
        for m in s.j['meshes']:
            for p in m['primitives']:
                us|=set(p['attributes'].values()); us|={p['indices']} if 'indices' in p else set()
                for t in p.get('targets',[]): us|=set(t.values())
        for k in s.j['skins']: us.add(k['inverseBindMatrices'])
        for a in s.j['animations']:
            for m in a['samplers']: us|={m['input'],m['output']}
        na={k:i for i,k in enumerate(sorted(us))}; ac=[s.j['accessors'][k] for k in sorted(us)]
        uv={a['bufferView'] for a in ac}|{i['bufferView'] for i in s.j.get('images',[]) if 'bufferView' in i}; nv={}; B=bytearray(); bv=[]
        for k in sorted(uv):
            v=dict(s.j['bufferViews'][k]); 
            while len(B)%4: B.append(0)
            o=v.get('byteOffset',0); d=s.bin[o:o+v['byteLength']]; v['byteOffset']=len(B); B+=d; nv[k]=len(bv); bv.append(v)
        for a in ac: a['bufferView']=nv[a['bufferView']]
        for i in s.j.get('images',[]):
            if 'bufferView' in i: i['bufferView']=nv[i['bufferView']]
        for m in s.j['meshes']:
            for p in m['primitives']:
                p['attributes']={k:na[v] for k,v in p['attributes'].items()}
                if 'indices' in p: p['indices']=na[p['indices']]
                for t in p.get('targets',[]):
                    for k in t: t[k]=na[t[k]]
        for k in s.j['skins']: k['inverseBindMatrices']=na[k['inverseBindMatrices']]
        for a in s.j['animations']:
            for m in a['samplers']: m['input']=na[m['input']]; m['output']=na[m['output']]
        s.j['accessors']=ac; s.j['bufferViews']=bv; s.bin=B
class Pose:
    # se llena de la raíz a las puntas; D = giro total del hueso respecto al reposo, P = dónde quedó
    def __init__(s,g): s.g=g; n=len(g.nom); s.D=[None]*n; s.P=[None]*n; s.err=0
    def pon(s,n,giro=np.eye(3),mueve=(0,0,0),abs_=False):
        g=s.g
        if n not in g.id: return
        i=g.id[n]; p=g.pad[i]; dp=np.eye(3) if p<0 else s.D[p]; base=np.zeros(3) if p<0 else g.P0[p]; pp=np.zeros(3) if p<0 else s.P[p]
        s.P[i]=pp+dp@(g.P0[i]-base+np.array(mueve,float)); s.D[i]=giro if abs_ else dp@giro
    def donde(s,n): return s.P[s.g.id[n]]
    def dir(s,n): return s.D[s.g.id[n]]
    def dos(s,a,b,c,meta,giroc=None,mueve=(0,0,0),polo=None):
        # hueso a (hombro) y b (codo) para que c (muñeca) llegue a meta; polo = hacia dónde sale el codo
        g=s.g; s.pon(a,mueve=mueve); A=s.donde(a); a0,b0,c0=(g.P0[g.id[x]] for x in (a,b,c)); l1,l2=np.linalg.norm(b0-a0),np.linalg.norm(c0-b0)
        v=np.array(meta)-A; d=np.linalg.norm(v); tope=(l1+l2)*.997; piso=abs(l1-l2)+.02
        s.err=max(s.err,d-tope); d=np.clip(d,piso,tope); v=v/np.linalg.norm(v)
        def marco(o,m,f,pol):
            y=(f-o)/np.linalg.norm(f-o); x=pol-y*(pol@y); x/=np.linalg.norm(x); return np.stack([x,y,np.cross(x,y)],1)
        pol0=b0-(a0+c0)/2; pol0=pol0/max(np.linalg.norm(pol0),1e-6)
        pz=np.array(polo,float) if polo is not None else s.D[g.pad[g.id[a]]]@pol0
        x=pz-v*(pz@v); x/=np.linalg.norm(x); ca=(l1*l1+d*d-l2*l2)/(2*l1*d); C=A+v*d; B=A+v*(l1*ca)+x*(l1*np.sqrt(max(0,1-ca*ca)))
        def hueso(o,f,o2,f2,p0,p1): return marco(o2,None,f2,p1)@marco(o,None,f,p0).T
        # polo del reposo real: si el codo casi no dobla se usa el mismo eje lateral
        n0=np.cross(b0-a0,c0-b0); n1=np.cross(B-A,C-B)
        lat=np.array([1.,0,0]) if polo is None else None
        if np.linalg.norm(n0)<.12*l1*l2: n0=np.array([1.,0,0])*np.sign(n0[0] if abs(n0[0])>1e-6 else 1)
        if np.linalg.norm(n1)<1e-5: n1=np.cross(v,x)*(1 if np.cross(b0-a0,c0-b0)@np.cross(v,x)>=0 else 1)
        da=hueso(a0,b0,A,B,n0,n1); db=hueso(b0,c0,B,C,n0,n1)
        i=g.id[a]; s.D[i]=da; s.pon(b,db,abs_=True); s.pon(c,np.eye(3) if giroc is None else giroc,abs_=giroc is not None)
    def fin(s):
        g=s.g; Q=[None]*len(g.nom); T=[None]*len(g.nom)
        for i in g.prof:
            if s.D[i] is None and not g.nom[i].endswith('_half'): s.pon(g.nom[i])
        def loc(i,D,P):
            p=g.pad[i]
            if p<0: return q_de(D@g.R0[i]),P
            B=s.D[p]@g.R0[p]; return q_de(B.T@D@g.R0[i]),B.T@(P-s.P[p])
        for i,n in enumerate(g.nom):
            if n.endswith('_half'): continue
            Q[i],T[i]=loc(i,s.D[i],s.P[i])
        for i,n in enumerate(g.nom):
            if not n.endswith('_half'): continue
            k=g.id[n[:-5]]; p=g.pad[i]; q0=q_de((np.eye(3) if p<0 else g.R0[p]).T@g.R0[i]); r0=q_de((np.eye(3) if p<0 else g.R0[p]).T@g.R0[k])
            # el hueso de en medio gira la mitad que el suyo
            d=q_de(m_de(Q[k])@m_de(r0).T); Q[i]=q_de(m_de(slerp([0,0,0,1],d,.5))@m_de(q0)); T[i]=T[k]
        return Q,T
def apoya(g,clips,tolera=2.,libre=.010):
    # al caer, el cuerpo descansa sobre el piso: mide la piel en cada cuadro y levanta lo que se haya hundido
    n=len(g.nom); V=np.c_[g.V,np.ones(len(g.V))][::5]; J=g.J[::5]; W=g.W[::5]; ib=np.array([np.linalg.inv(np.block([[g.R0[i],g.P0[i][:,None]],[np.zeros(3),1]])) for i in range(n)]); y0=V[:,1].min(); r=[i for i in range(n) if g.pad[i]<0]
    for c in clips:
        if c not in g.anims: continue
        sube=[]
        for Q,T in g.anims[c][1]:
            G=[None]*n
            for i in g.prof: L=np.eye(4); L[:3,:3]=m_de(Q[i]); L[:3,3]=T[i]; G[i]=L if g.pad[i]<0 else G[g.pad[i]]@L
            y=np.einsum('vk,vkj,vj->v',W,(np.array(G)@ib)[J][:,:,1],V); sube.append(max(0,-libre-(np.percentile(y,tolera)-y0)))
        k=np.array(sube); k=np.maximum(k,np.convolve(np.pad(k,2,mode='edge'),np.ones(5)/5,'valid'))
        for (Q,T),u in zip(g.anims[c][1],k):
            for i in r: T[i]=T[i]+np.array([0,u,0])
        print('   ',c,'se levantó hasta %.0f cm'%(100*k.max()))
def resorte(v,fps,frec,amort=.5,ciclo=False):
    # inercia: lo que cuelga llega tarde y se pasa un poco (cola, cabeza)
    v=np.array(v,float); s=np.concatenate([v[:-1]]*3+[v[-1:]]) if ciclo else v; x=s[0].copy(); u=np.zeros_like(x); w=2*np.pi*frec; o=[]; sub=8; h=1/fps/sub; ant=s[0]
    for i in range(len(s)):
        for k in range(sub):
            m=ant+(s[i]-ant)*(k+1)/sub; u=u+(w*w*(m-x)-2*amort*w*u)*h; x=x+u*h
        ant=s[i]; o.append(x.copy())
    o=np.array(o); return o[-len(v):] if ciclo else o
