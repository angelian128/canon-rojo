# Quita los muñones de bigote: colapsa las puntas finas de la zona del hocico alisándolas sobre su entorno
import sys,numpy as np; from pinta import *
import scipy.sparse as sp
def limpia(n,ver=False):
    d=dict(np.load(f'm_{n}.npz')); V,F=d['V'].copy(),d['F']; L=np.ptp(V[:,1]); u=(V[:,1]-V[:,1].min())/L; N=len(V); E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(N,N)).tocsr(); A.data[:]=1; D=np.asarray(A.sum(1)).ravel(); zr=(V[:,2]-V[:,2].min())/np.ptp(V[:,2])
    caja=(u<.13)&(zr>.60)&(zr<(.80 if n=='jaguar' else .74))
    S=V.copy(); 
    for _ in range(60): S=np.where(caja[:,None],(A@S)/np.maximum(D,1)[:,None],V)
    q=np.linalg.norm(V-S,axis=1)/L; m=q>.012 if n=='jaguar' else q>.012; m&=np.abs(V[:,0])/L>.03
    for _ in range(3): m=(A@m.astype(float)>0)&caja&(np.abs(V[:,0])/L>.025)|m
    print(n,'puntas',m.sum(),'q',q[caja].max()); P=V.copy()
    for _ in range(400): P[m]=((A@P)/np.maximum(D,1)[:,None])[m]
    d['V']=P; return d
if __name__=='__main__':
    for n in ['jaguar','jaguar_mutante']: np.savez(f'm_{n}.npz',**limpia(n))
