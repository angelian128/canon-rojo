import sys,cv2,numpy as np
from pinta import *
n=sys.argv[1]; malla=sys.argv[2] if len(sys.argv)>2 else n
im=cv2.imread(f'a_{n}.png')[...,::-1].copy(); im=cv2.resize(im,None,fx=1.5,fy=1.5,interpolation=cv2.INTER_CUBIC); M=Modelo(f'm_{malla}.npz',f's_{malla}.glb'); k=recorta(im); guarda(f'mas_{n}.png',k*255.)
M.vista(n+'_izq',im,(0,1,0),(1,0,0),mascara=k); M.vista(n+'_der',im,(0,1,0),(-1,0,0),mascara=k)
if n in('jaguar','venado','carpincho','caiman','caiman_mutante'): M.lomo(im,k,(0,1,0),M.caja,.12 if 'caiman' in n else .5,.29 if n=='venado' else -1.)
from frente import *
if n in P: M.C/=np.maximum(M.W,1)[...,None]; M.W=np.minimum(M.W,1); frente(M,n)
a=M.compone(); g=a.astype(np.float32); mut='mutante' in n or n=='alfa'; hs=cv2.cvtColor(a.clip(0,255).astype(np.uint8),cv2.COLOR_RGB2HSV).astype(float); H,S,V=hs[...,0],hs[...,1]/255,hs[...,2]/255
print(n,'tono',np.percentile(H[M.m],[5,50,95]),np.percentile(S[M.m],[5,50,95]).round(2),np.percentile(V[M.m],[5,50,95]).round(2))
ro=np.full(H.shape,.82 if n in('jaguar','venado','carpincho') else .55); me=np.zeros(H.shape); em=np.zeros(H.shape)
if mut:
    em=np.clip((S-.42)/.12,0,1)*np.clip((V-.42)/.12,0,1)*((H>120)&(H<152)); gris=np.clip((.2-S)/.08,0,1)*np.clip((V-.14)/.1,0,1)*np.clip((.75-V)/.1,0,1)*(1-em)
    ro=.85*(1-gris)+.42*gris; me=.45*gris; ro=ro*(1-em)+.2*em
    piel=(1-gris)*(1-em)*((H>115)&(H<175)); l=g@np.array([.3,.59,.11]); g=g*(1-piel[...,None]*.6)+l[...,None]*np.array([1.05,.95,1.12])*piel[...,None]*.6
guarda(f't_{n}.png',g); guarda(f't_{n}_n.png',M.relieve(g,*((1.3,3.5) if n in('jaguar','jaguar_mutante') else (1.2,14)))); guarda(f't_{n}_o.png',np.stack([np.full(H.shape,255.),ro*255,me*255],-1)); guarda(f't_{n}_e.png',em*255)
