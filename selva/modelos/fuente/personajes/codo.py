# Reparte de nuevo la piel de los brazos del cazador entre sus huesos: el codo y la muñeca doblan en pocos centímetros
# y el antebrazo queda firme, en vez de curvarse todo como manguera. Uso: python3 codo.py cazador.glb salida.glb
import json,struct,sys,numpy as np
f=bytearray(open(sys.argv[1],'rb').read()); n=struct.unpack('<I',f[12:16])[0]; J=json.loads(bytes(f[20:20+n])); b0=28+n
def vista(i):
    a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t={5121:np.uint8,5123:np.uint16,5126:np.float32}[a['componentType']]; k={'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; z=np.dtype(t).itemsize
    return np.ndarray((a['count'],k),t,f,b0+v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',0) or k*z,z))
nom=[J['nodes'][j]['name'] for j in J['skins'][0]['joints']]; ix={k:i for i,k in enumerate(nom)}
def suave(x): x=np.clip(x,0,1); return x*x*(3-2*x)
def junta(W,A,m,B,t,k):
    # A antes de la articulación, B después y el hueso de media vuelta justo en medio
    a=np.clip(1-2*t,0,1); b=np.clip(2*t-1,0,1); W[:,ix[A]]+=k*a; W[:,ix[B]]+=k*b; W[:,ix[m]]+=k*(1-a-b)
HU={'l':[(.2052,1.5295,-.0368),(.3257,1.1941,-.0430),(.3803,.9629,-.0202)],'r':[(-.2052,1.5295,-.0401),(-.3258,1.1939,-.0463),(-.3801,.9636,-.0236)]}
for m in J['meshes']:
    if m['name'].split('.')[0]!='cuerpo': continue
    for p in m['primitives']:
        P=vista(p['attributes']['POSITION']).astype(float); I=vista(p['attributes']['JOINTS_0']); Q=vista(p['attributes']['WEIGHTS_0']); D=np.zeros((len(P),len(nom)))
        for k in range(4): np.add.at(D,(np.arange(len(P)),I[:,k]),Q[:,k])
        for l in 'lr':
            a,e,h=[np.array(x) for x in HU[l]]; u=(e-a)/np.linalg.norm(e-a); v=(h-e)/np.linalg.norm(h-e); g=1 if l=='l' else -1
            caen=[ix[k+'_'+l+s] for k in('arm','forearm','hand','fingers') for s in('','_half')]; brazo=D[:,caen].sum(1)
            s=(P-e)@((u+v)/np.linalg.norm(u+v)); q=(P-h)@v; sa=(P-a)@u; r=np.linalg.norm((P-a)-sa[:,None]*u,axis=1)
            tuyo=(P[:,0]*g>.12)&(brazo>.55)&(sa>.09)
            dedos=D[:,ix['fingers_'+l]]+D[:,ix['fingers_'+l+'_half']]+D[:,ix['hand_'+l]]*0
            W=np.zeros_like(D); t=suave((s+.034)/.068); w=suave((q+.050)/.075)   # codo 7 cm, muñeca 7 cm
            arriba=q<-.052; junta(W,'arm_'+l,'forearm_'+l+'_half','forearm_'+l,t,arriba.astype(float))
            dd=np.where(q>.0,dedos/np.maximum(brazo,1e-6),0); k=(~arriba)*(1-dd); junta(W,'forearm_'+l,'hand_'+l+'_half','hand_'+l,w,k)
            W[:,caen]+=((~arriba)*dd)[:,None]*np.where(np.isin(caen,[ix['fingers_'+l],ix['fingers_'+l+'_half']]),D[:,caen],0)/np.maximum(dedos,1e-6)[:,None]
            # hacia el hombro vuelve poco a poco al reparto original, sin que el pecho jale el brazo
            f1=suave((sa-.09)/.07)*tuyo
            D=D*(1-f1[:,None])+W*f1[:,None]; print(l,'puntos',int(tuyo.sum()))
        o=np.argsort(-D,1)[:,:4]; w=np.take_along_axis(D,o,1); w/=w.sum(1,keepdims=True); I[:]=o; Q[:]=w
open(sys.argv[2],'wb').write(f)
