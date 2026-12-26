# Mide las animaciones de un .glb: cuánto se hunden en el piso y cuánto resbala la pata apoyada. uso: python3 mide.py <glb>...
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from huesos import *
for ruta in sys.argv[1:]:
    g=Glb(ruta); idx={i:k for k,i in enumerate(g.jo)}; V=np.c_[g.V,np.ones(len(g.V))][::4]; J=g.J[::4]; W=g.W[::4]; ib=np.array([np.linalg.inv(np.block([[g.R0[i],g.P0[i][:,None]],[np.zeros(3),1]])) for i in range(len(g.nom))])
    y0=V[:,1].min(); sal=[]
    for a in g.j['animations']:
        ch={(idx[c['target']['node']],c['target']['path']):(g.lee(a['samplers'][c['sampler']]['input']).ravel(),g.lee(a['samplers'][c['sampler']]['output'])) for c in a['channels'] if c['target']['node'] in idx}
        n=max(len(v[0]) for v in ch.values()); mi=[]
        for f in range(0,n,2):
            G=[None]*len(g.nom)
            for i in g.prof:
                q=ch[(i,'rotation')][1]; t=ch[(i,'translation')][1]; L=np.eye(4); L[:3,:3]=m_de(q[min(f,len(q)-1)]); L[:3,3]=t[min(f,len(t)-1)]; G[i]=L if g.pad[i]<0 else G[g.pad[i]]@L
            M=np.array(G)@ib; mi.append(np.einsum('vk,vkij,vj->vi',W,M[J],V)[:,1].min()-y0)
        sal.append('%s %.0f a %.0f'%(a['name'],100*min(mi),100*max(mi)))
    print(os.path.basename(ruta),'punto más bajo en cm (negativo = hundido):',', '.join(sal))
