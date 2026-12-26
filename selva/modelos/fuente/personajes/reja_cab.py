from reja import *
import cv2
M=Modelo('m_cab.npz','cab_sam.glb',512); im=cv2.imread('cabeza_sola.png')[...,::-1].copy()
def pon(im,k,cx,y0,W): A=np.array([[k,0,W/2-cx*k],[0,k,10-y0*k]]); return cv2.warpAffine(im,A,(W,H+20),flags=cv2.INTER_CUBIC,borderValue=(128,)*3)
print(im.shape,v.shape)
o=[reja(pon(im,.6662,640,0,860),430),reja(malla(M,(1,0,0),(0,-1,0)),350)]
guarda('reja3.png',np.hstack(o))
# perfil y espalda (cabezas chicas)
l=v[40:300,1200:1540].copy(); b=v[40:300,2070:2350].copy(); 
a=lambda q:cv2.resize(q,None,fx=3.6,fy=3.6,interpolation=cv2.INTER_CUBIC)
def cua(q,cx):
    q=np.vstack([q,np.full((960-len(q),q.shape[1],3),128,np.uint8)]) if len(q)<960 else q[:960]; return reja(q,cx)
W=lambda e,d:cua(np.pad(malla(M,e,d),((0,0),(300,300) if not e[0] else (0,0),(0,0)),constant_values=128),165+300 if not e[0] else 350)
guarda('reja4.png',np.hstack([cua(a(l),612),W((0,1,0),(1,0,0)),cua(a(b),504),W((-1,0,0),(0,1,0))]))
