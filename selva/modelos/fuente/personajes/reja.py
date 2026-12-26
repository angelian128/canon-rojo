# pares imagen | malla con cuadrícula cada 5 % de la altura; unidades = fracción de altura (x centrado, y desde arriba)
from pinta import *
import os
v=cv2.imread('c_vistas.png')[...,::-1].copy(); H=940
def fig(im,m=None):
    m=recorta(im) if m is None else m; ys,xs=np.nonzero(m); h=ys.max()-ys.min(); return ys.min(),h,xs
def malla(M,e,d):
    V=M.V; k=H/np.ptp(V[:,2]); W=(700 if e[0] else 330); e,d=np.array(e,float),np.array(d,float); Z,ID,A,B=ras(np.stack([V@e*k+W/2,(V[:,2].max()-V[:,2])*k+10,-(V@d)],1),M.F,W,H+20); uv=interp(M.T,ID,A,B)*M.sam.shape[0]; R=mues(M.sam,uv[...,0]-.5,uv[...,1]-.5).clip(0,255); N=interp(M.N[M.F],ID,A,B); s=np.clip(N@(d*.6+[0,0,.5]),0,1); return np.where((ID>=0)[...,None],R*.6+s[...,None]*110,128).astype(np.uint8)
def reja(R,cx):
    R=R.copy()
    for i in range(21):
        y=int(10+H*i/20); cv2.line(R,(0,y),(R.shape[1],y),(0,255,255) if i%2==0 else (0,130,130),1); cv2.putText(R,f'{i*5}',(1,y-2),0,.36,(255,255,255),1)
    for i in range(-8,9):
        x=int(cx+H*i/20)
        if 0<x<R.shape[1]: cv2.line(R,(x,0),(x,R.shape[0]),(255,60,60) if i==0 else (130,60,60),1); cv2.putText(R,f'{i*5}',(x+1,9),0,.34,(255,255,255),1)
    return R
def imagen(im,W,cx=None):
    m=recorta(im); y0,h,xs=fig(im,m); k=H/h; cx=np.median(np.nonzero(m[int(y0+h*.02):int(y0+h*.12)])[1]) if cx is None else cx; A=np.array([[k,0,W/2-cx*k],[0,k,10-y0*k]]); t=im.copy(); t[m==0]=128; return cv2.warpAffine(t,A,(W,H+20),flags=cv2.INTER_AREA),A
if __name__=='__main__':
    M=Modelo('m_cz.npz','cz_sam.glb',512); f=cv2.imread('cazador.png')[...,::-1].copy(); b=v[:,1690:2720].copy(); l=v[:,1180:1640].copy()
    o=[reja(imagen(b,700)[0],350),reja(malla(M,(-1,0,0),(0,1,0)),350),reja(imagen(l,330)[0],165),reja(malla(M,(0,1,0),(1,0,0)),165),reja(malla(M,(0,1,0),(-1,0,0)),165)]
    guarda('reja1.png',np.hstack(o)); guarda('reja2.png',np.hstack([reja(imagen(f,700)[0],350),reja(malla(M,(1,0,0),(0,-1,0)),350)]))
