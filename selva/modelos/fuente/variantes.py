# Pinta las especies que comparten esqueleto con otra: pantera, ocelote, tapir, pecarí y sus mutantes
import cv2,numpy as np,sys
D=sys.argv[1]+'/modelos/tex/'; r=np.random.default_rng(4)
def lee(n,k=1024): return cv2.resize(cv2.imread(D+n+'.webp'),(k,k),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def pon(n,im,q=90): cv2.imwrite(D+n+'.webp',(np.clip(im,0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
def gris(im): return (im@np.array([.114,.587,.299],np.float32))[...,None]
def tono(im,bgr): return gris(im)*np.array(bgr,np.float32)
def ruido(k,e): return cv2.resize(r.random((k//e,k//e)).astype(np.float32),(k,k),interpolation=cv2.INTER_CUBIC)[...,None]
def vetas(k=1024):
    a=sum(ruido(k,e)*w for e,w in((110,.62),(40,.30),(16,.08))); return np.clip(1-np.abs(a-.5)*34,0,1)*np.clip((ruido(k,150)-.35)*5,0,1)
j=lee('jaguar'); g=gris(j)
pon('pantera',tono(j,(.17,.15,.16))+g**3*.03)                       # las rosetas apenas se notan
pon('ocelote',np.clip((j-.5)*1.12+.55,0,1)*np.array([.86,.96,1.0]))
c=lee('carpincho'); g=gris(c); pon('tapir',tono(c,(.44,.47,.53))*(.85+.3*ruido(1024,40)))
pon('pecari',tono(c,(.52,.56,.62))*(.55+.75*ruido(1024,3)))            # cerdas entrecanas
v=lee('venado'); k=vetas(); o=lee('venado_o')
pon('ciervo_mutante',tono(v,(.60,.42,.50))*(1-k*.6)+k*np.array([.9,.25,.55])*.4); oo=o.copy(); oo[...,2]=k[...,0]; oo[...,1]*=.8; pon('ciervo_mutante_o',oo)
pon('corona',np.clip(gris(v)*np.array([.86,.93,1.0])*1.9+.16,0,1))
k=vetas(); o=lee('carpincho_o'); pon('tapir_mutante',tono(c,(.42,.28,.34))*(1-k*.6)+k*np.array([.9,.25,.55])*.4); oo=o.copy(); oo[...,2]=k[...,0]; pon('tapir_mutante_o',oo)
