# Pesos de piel por difusión de calor: cada vértice toma del hueso cercano y se suaviza sobre la malla
import numpy as np,scipy.sparse as sp,scipy.sparse.linalg as sl
def dseg(P,a,b):
    d=b-a; t=np.clip(((P-a)@d)/max(d@d,1e-12),0,1); return np.linalg.norm(P-(a+t[:,None]*d),axis=1)
def lap(V,F):
    n=len(V); I=[];J=[];W=[]; A=np.zeros(n)
    for k in range(3):
        i,j,o=F[:,k],F[:,(k+1)%3],F[:,(k+2)%3]; u,v=V[i]-V[o],V[j]-V[o]; c=np.linalg.norm(np.cross(u,v),axis=1); w=np.clip((u*v).sum(1)/np.maximum(c,1e-12),.02,20)*.5; I+=[i,j];J+=[j,i];W+=[w,w]; np.add.at(A,i,c/6)
    W=sp.coo_matrix((np.concatenate(W),(np.concatenate(I),np.concatenate(J))),(n,n)).tocsr(); return sp.diags(np.asarray(W.sum(1)).ravel())-W,A
def calor(V,F,huesos,pen,c=1.0):
    # huesos: {nombre:(a,b)}; pen(nombre,V)-> penalización de distancia
    N=list(huesos); D=np.stack([dseg(V,*huesos[k])+pen(k,V) for k in N],1); m=D.min(1); P=(D<=m[:,None]+1e-6).astype(float); P/=P.sum(1,keepdims=True)
    L,A=lap(V,F); H=c/np.maximum(m,.012*np.ptp(V[:,2]))**2*A; s=sl.splu((L+sp.diags(H)+sp.eye(len(V))*1e-9).tocsc()); W=np.clip(s.solve(H[:,None]*P),0,1); return N,W/np.maximum(W.sum(1,keepdims=True),1e-9)
def mitades(N,W,padre):
    # reparte la zona de doblez con el hueso intermedio "_half" para que no se colapse
    N=list(N); ix={k:i for i,k in enumerate(N)}; H=np.zeros_like(W); W=W.copy(); o=np.argsort(-W,1)[:,:2]
    for v in range(len(W)):
        a,b=o[v]; p,c=(a,b) if padre.get(N[b])==N[a] else ((b,a) if padre.get(N[a])==N[b] else (None,None))
        if p is None: continue
        s=W[v,p]+W[v,c]; t=W[v,c]/s; W[v,p]=s*max(0,1-2*t); W[v,c]=s*max(0,2*t-1); H[v,c]=s*(1-abs(2*t-1))
    return N+[k+'_half' for k in N],np.hstack([W,H])
