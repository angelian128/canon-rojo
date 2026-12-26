# Suaviza cómo se reparte la piel entre los huesos: sin escalones no se agrieta al doblarse. Los cristales siguen a la piel donde nacen.
import numpy as np
def suaviza(g,vueltas=26,quita=()):
    N=len(g.nom); piezas=[]
    for x in g.ns:
        if 'mesh' in x and 'skin' in x:
            for p in g.j['meshes'][x['mesh']]['primitives']: piezas.append((x.get('name',''),p))
    def lee(p):
        a=p['attributes']; V=g.lee(a['POSITION']).astype(float); J=g.lee(a['JOINTS_0']).astype(int); W=g.lee(a['WEIGHTS_0']).astype(float); ct=g.j['accessors'][a['WEIGHTS_0']]['componentType']; W/={5126:1,5121:255,5123:65535}[ct]
        I=g.lee(p['indices']).reshape(-1,3).astype(int); D=np.zeros((len(V),N)); 
        for k in range(4): np.add.at(D,(np.arange(len(V)),J[:,k]),W[:,k])
        return V,D/np.maximum(D.sum(1,keepdims=True),1e-9),I
    def pon(p,D):
        # cada punto admite 4 huesos: al restar el quinto, ninguno entra ni sale de golpe
        o=np.argsort(-D,1)[:,:5]; w=np.take_along_axis(D,o,1); w=np.maximum(w[:,:4]-w[:,4:],0)+1e-9; o=o[:,:4]; w/=w.sum(1,keepdims=True); a=p['attributes']; ty=np.dtype('u1') if N<256 else np.dtype('<u2')
        while len(g.bin)%4: g.bin.append(0)
        g.j['bufferViews'].append({'buffer':0,'byteOffset':len(g.bin),'byteLength':o.size}); g.bin+=o.astype('u1').tobytes(); g.j['accessors'].append({'bufferView':len(g.j['bufferViews'])-1,'componentType':5121,'count':len(o),'type':'VEC4'}); a['JOINTS_0']=len(g.j['accessors'])-1; a['WEIGHTS_0']=g._acc(w.astype('<f4'),'VEC4')
    gr=max(piezas,key=lambda q:g.j['accessors'][q[1]['attributes']['POSITION']]['count'])[1]; V,D,I=lee(gr); k=np.round(V*4000).astype(int); _,u,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); n=len(u)
    E=np.zeros((n,N)); c=np.zeros(n); np.add.at(E,inv,D); np.add.at(c,inv,1); E/=c[:,None]; T=inv[I]; e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); e=np.unique(np.sort(e,1),axis=0); e=e[e[:,0]!=e[:,1]]; gd=np.zeros(n); np.add.at(gd,e[:,0],1); np.add.at(gd,e[:,1],1); Vu=V[u]
    # los triángulos no miden igual en todos los animales: se reparte por distancia real, unos 6 cm
    largo=np.linalg.norm(Vu[e[:,0]]-Vu[e[:,1]],axis=1).mean(); alto=V[:,1].max()-V[:,1].min(); vu=int(np.clip((alto*.075/largo)**2,8,160)) if vueltas is None else vueltas
    # los huesos de en medio del tronco se reparten entre sus vecinos; los de codos y rodillas se quedan
    for i,n0 in enumerate(g.nom):
        if n0.endswith('_half') and n0[:-5] in ('hips','spine','chest','neck','tail','tail2','tail3','arm_l','arm_r','thigh_l','thigh_r','leg_l','leg_r'):
            b=g.id[n0[:-5]]; q=g.pad[b]; E[:,b]+=E[:,i]*(.5 if q>=0 else 1); E[:,q if q>=0 else b]+=E[:,i]*(.5 if q>=0 else 0); E[:,i]=0
    for _ in range(vu):
        S=np.zeros_like(E); np.add.at(S,e[:,0],E[e[:,1]]); np.add.at(S,e[:,1],E[e[:,0]]); E=.45*E+.55*S/np.maximum(gd,1)[:,None]
    pon(gr,E[inv]); 
    o=np.sort(E,1)[:,::-1]; w=np.maximum(o[:,:4]-o[:,4:5],0); print('   piel: %d puntos, %d pasadas, influencias >4 en %.1f%%, orillas abiertas %d'%(n,vu,100*(o[:,4]>.02).mean(),(np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0,return_counts=True)[1]==1).sum()))
    for nom,p in piezas:
        if p is gr: continue
        V2,D2,I2=lee(p); k=np.round(V2*4000).astype(int); _,u2,i2=np.unique(k,axis=0,return_index=True,return_inverse=True); i2=i2.ravel(); lab=np.arange(len(u2)); T=i2[I2]
        while True:
            m=lab[T].min(1); l=lab.copy(); np.minimum.at(l,T.ravel(),np.repeat(m,3)); 
            if (l==lab).all(): break
            lab=l
        O=np.zeros_like(D2); L=lab[i2]
        for q in np.unique(L):
            s=np.where(L==q)[0]; pt=V2[s]; paso=max(1,len(pt)//60); d=((pt[::paso,None]-Vu[None])**2).sum(-1); O[s]=E[np.unravel_index(d.argmin(),d.shape)[1]]
        pon(p,O); print('   ',nom,'piezas pegadas a la piel:',len(np.unique(L)))
