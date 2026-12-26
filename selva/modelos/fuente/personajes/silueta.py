# Ajusta la altura del caimán, columna por columna, a la silueta de la foto
import numpy as np,cv2
from pinta import *
d=dict(np.load('m_caiman.npz')); V=d['V']; im=cv2.imread('a_caiman.png')[...,::-1].copy(); im=cv2.resize(im,None,fx=1.5,fy=1.5,interpolation=cv2.INTER_CUBIC); m=recorta(im); ys,xs=np.nonzero(m); x0,x1=xs.min(),xs.max(); y1=ys.max()
u=(V[:,1]-V[:,1].min())/np.ptp(V[:,1]); esc=1/(x1-x0); K=160; g=np.linspace(0,1,K); im_t=[];im_b=[];me_t=[];me_b=[]
for q in g:
    c=np.nonzero(m[:,int(np.clip(x0+q*(x1-x0),x0+1,x1-1))])[0]; im_t.append((y1-c.min())*esc); im_b.append((y1-c.max())*esc); s=np.abs(u-q)<.009; z=V[s,2]-V[:,2].min(); me_t.append(z.max()); me_b.append(z.min())
f=lambda a,k:cv2.GaussianBlur(np.array(a,np.float32)[None],(0,0),k)[0]
it,ib,mt,mb=f(im_t,1.0),f(im_b,1.6),f(me_t,1.6),f(me_b,1.6); I=lambda a:np.interp(u,g,a)
z=V[:,2]-V[:,2].min(); r=(I(it)-I(ib))/np.maximum(I(mt)-I(mb),1e-3); pz=np.clip((u-.55)/.06,0,1)+np.clip((.19-u)/.05,0,1); V[:,2]=z*(1-pz)+(I(ib)+(z-I(mb))*r)*pz; r=1+(r-1)*pz; k=np.clip(r,.35,1.1); cola=np.clip((u-.58)/.08,0,1)+np.clip((.12-u)/.05,0,1)*.4
V[:,0]*=1+(k-1)*np.clip(cola,0,1)*.8; d['V']=V; np.savez('m_caiman.npz',**d); print('listo',np.ptp(V,0))
