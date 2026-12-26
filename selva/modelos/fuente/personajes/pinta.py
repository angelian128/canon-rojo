# Pinta un modelo proyectando las imágenes de Nano Banana sobre su mapa UV
import numpy as np,cv2,numba as nb
from carga import sam
@nb.njit(cache=True)
def raster(P,F,W,H,Z,ID,BA,B2):
    # P: x,y en pixeles, z menor = más cerca
    for t in range(F.shape[0]):
        a,b,c=P[F[t,0]],P[F[t,1]],P[F[t,2]]
        d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-12: continue
        x0=max(0,int(np.floor(min(a[0],b[0],c[0])))); x1=min(W-1,int(np.ceil(max(a[0],b[0],c[0]))))
        y0=max(0,int(np.floor(min(a[1],b[1],c[1])))); y1=min(H-1,int(np.ceil(max(a[1],b[1],c[1]))))
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                px,py=x+.5,y+.5
                u=((px-a[0])*(c[1]-a[1])-(c[0]-a[0])*(py-a[1]))/d; v=((b[0]-a[0])*(py-a[1])-(px-a[0])*(b[1]-a[1]))/d
                if u<-1e-4 or v<-1e-4 or u+v>1.0001: continue
                z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2])
                if z<Z[y,x]: Z[y,x]=z; ID[y,x]=t; BA[y,x]=u; B2[y,x]=v
def ras(P,F,W,H):
    Z=np.full((H,W),1e9); ID=np.full((H,W),-1); U=np.zeros((H,W)); V=np.zeros((H,W)); raster(P.astype(float),F,W,H,Z,ID,U,V); return Z,ID,U,V
def interp(A,ID,U,V):  # A: (caras,3,k)
    i=np.maximum(ID,0); return A[i,0]*(1-U-V)[...,None]+A[i,1]*U[...,None]+A[i,2]*V[...,None]
def normales(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.zeros_like(V)
    for k in range(3): np.add.at(N,F[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def mues(im,x,y): return cv2.remap(im.astype(np.float32),x.astype(np.float32),y.astype(np.float32),cv2.INTER_CUBIC if im.ndim==3 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def recorta(im,semilla=None):
    # máscara de la figura sobre fondo gris
    h,w=im.shape[:2]; lab=cv2.cvtColor(im,cv2.COLOR_RGB2LAB).astype(float); borde=np.concatenate([lab[:12].reshape(-1,3),lab[:,:12].reshape(-1,3),lab[:,-12:].reshape(-1,3)]); f=np.median(borde,0)
    d=np.sqrt(((lab-f)*np.array([.55,1.6,1.6]))**2@np.ones(3)); m=np.full((h,w),cv2.GC_PR_BGD,np.uint8); m[d<5]=cv2.GC_BGD; m[d>26]=cv2.GC_PR_FGD; m[d>55]=cv2.GC_FGD
    cv2.grabCut(im[...,::-1].copy(),m,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); r=((m==1)|(m==3)).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(r); k=1+np.argmax(st[1:,4]); r=(l==k).astype(np.uint8)
    inv=1-r; n,l,st,_=cv2.connectedComponentsWithStats(inv)
    for i in range(1,n):
        if st[i,4]<w*h*.0004: r[l==i]=1
    return r
def rellena(im,m,e=3):
    k=cv2.erode(m,np.ones((e*2+1,)*2,np.uint8)); _,l=cv2.distanceTransformWithLabels(1-k,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.nonzero(k); t=np.zeros((l.max()+1,2),int); t[l[ys,xs]]=np.stack([ys,xs],1); q=t[l]; return im[q[...,0],q[...,1]]
class Modelo:
    def __init__(s,npz,glb,T=2048):
        d=np.load(npz); s.V,s.F,s.T=d['V'],d['F'],d['T']; _,_,_,im=sam(glb); s.sam=np.array(im).astype(np.float32); s.N=normales(s.V,s.F); s.t=T
        P=np.zeros((len(s.F)*3,3)); P[:,:2]=s.T.reshape(-1,2)*T; f=np.arange(len(P)).reshape(-1,3); _,s.ID,U,W=ras(P,f,T,T); s.m=s.ID>=0
        s.PT=interp(s.V[s.F],s.ID,U,W); s.NT=interp(s.N[s.F],s.ID,U,W); s.NT/=np.maximum(np.linalg.norm(s.NT,axis=2,keepdims=True),1e-9)
        k=T/s.sam.shape[0]; s.base=cv2.resize(s.sam,(T,T),interpolation=cv2.INTER_CUBIC).clip(0,255); s.C=np.zeros((T,T,3)); s.W=np.zeros((T,T)); s.vis={}
    def vista(s,nombre,im,ejeu,dirc,caja=None,mascara=None,peso=lambda P,N:1.0,umbral=.3,flujo=True,guarda=True,ponlo=True,tol=.012):
        # ejeu: vector del mundo hacia la derecha de la imagen; dirc: hacia la cámara; caja: (z o u) límites a usar
        ejeu,dirc=np.array(ejeu,float),np.array(dirc,float); m=recorta(im) if mascara is None else mascara; H,W=im.shape[:2]
        ys,xs=np.nonzero(m); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
        u,z=s.V@ejeu,s.V[:,2]; 
        if caja is None: ax=(x1-x0)/(u.max()-u.min()); az=(y1-y0)/(z.max()-z.min()); bx=x0-u.min()*ax; bz=y0+z.max()*az
        else: ax,bx,az,bz=caja
        print(nombre,'escala',round(ax,1),round(az,1),'imagen',W,H)
        pr=lambda P:(P@ejeu*ax+bx,bz-P[...,2]*az)
        X,Y=pr(s.V); D=-(s.V@dirc); Z,ID,A,B=ras(np.stack([X,Y,D],1),s.F,W,H); mm=(ID>=0)
        uv=interp(s.T,ID,A,B)*s.sam.shape[0]; R=mues(s.sam,uv[...,0]-.5,uv[...,1]-.5).clip(0,255); 
        fx=np.zeros((H,W),np.float32); fy=fx.copy()
        if flujo:
            g=lambda q:cv2.cvtColor(q.astype(np.uint8),cv2.COLOR_RGB2GRAY).astype(np.float32); a,b=g(R),g(im); am,bm=mm>0,m>0
            a=(a-a[am].mean())/a[am].std()*28+110; b=(b-b[bm].mean())/b[bm].std()*28+110; a[~am]=235; b[~bm]=235; a=a.clip(0,255); b=b.clip(0,255)
            fl=np.zeros((H,W,2),np.float32); 
            for sg in (9,3.5):
                aa,bb=cv2.GaussianBlur(a,(0,0),sg).astype(np.uint8),cv2.GaussianBlur(b,(0,0),sg).astype(np.uint8)
                o=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); o.setFinestScale(2); o.setPatchSize(12); o.setVariationalRefinementAlpha(60); fl=o.calc(aa,bb,fl.copy())
            fl=cv2.GaussianBlur(fl,(0,0),9); fx,fy=fl[...,0],fl[...,1]; print('  flujo medio',round(float(np.hypot(fx,fy)[am].mean()),1),'px')
        L=rellena(im,m).astype(np.float32); yy,xx=np.mgrid[0:H,0:W]
        if guarda:
            q=mues(L,xx+fx,yy+fy); q[~mm]=128; R[~mm]=128; t=im.copy(); t[m==0]=(128,)*3; cv2.imwrite(f'dep_{nombre}.jpg',np.hstack([t,q.clip(0,255).astype(np.uint8),R.astype(np.uint8)])[...,::-1])
        x,y=pr(s.PT); d=-(s.PT@dirc); zb=mues(np.where(mm,Z,1e3).astype(np.float32),x-.5,y-.5); esc=np.ptp(s.V[:,2])
        zmin=cv2.erode(np.where(mm,Z,1e3).astype(np.float32),np.ones((3,3),np.uint8)); vis=(d<mues(zmin,x-.5,y-.5)+tol*esc*3)
        cara=(s.NT@dirc); w=np.clip((cara-umbral)/.4,0,1)*vis*s.m*peso(s.PT,s.NT)
        xi,yi=x-.5+mues(fx,x-.5,y-.5),y-.5+mues(fy,x-.5,y-.5); c=mues(L,xi,yi).clip(0,255)
        if ponlo: s.C+=c*w[...,None]; s.W+=w
        s.caja=(ax,bx,az,bz); return c,w
    def lomo(s,im,m,ejeu,caja,um=.5,desde=0.):
        # desenrolla la foto lateral sobre el lomo: lo que mira hacia arriba toma la franja bajo la silueta
        H,W=im.shape[:2]; ax,bx,az,bz=caja; e=np.array(ejeu,float); Z,ID,_,_=ras(np.stack([s.V@e*400+300,s.V[:,0]*400+300,-s.V[:,2]],1),s.F,600,600)
        zz=mues(cv2.erode(np.where(ID>=0,Z,9).astype(np.float32),np.ones((3,3),np.uint8)),s.PT@e*400+299.5,s.PT[...,0]*400+299.5); vis=-s.PT[...,2]<zz+.03
        x=(s.PT@e)*ax+bx; top=np.where(m.any(0),m.argmax(0),H//2).astype(np.float32); top=cv2.GaussianBlur(cv2.medianBlur(top[None],5),(0,0),6)[0]
        uu=(s.PT[...,1]-s.V[:,1].min())/np.ptp(s.V[:,1])
        t=np.interp(x.ravel(),np.arange(W),top).reshape(x.shape); L=rellena(im,m).astype(np.float32); c=mues(L,x,t+6+np.abs(s.PT[...,0])*az*np.where((um<.3)&(uu<.22),.3,1.15)).clip(0,255)
        w=np.clip((s.NT[...,2]-um+(.5*((s.PT[...,1]-s.V[:,1].min())/np.ptp(s.V[:,1])<.22) if um<.3 else 0))/.3,0,1)*vis*s.m*np.clip((uu-desde)/.05,0,1); s.C=s.C*(1-w[...,None])+c*w[...,None]; s.W=s.W*(1-w)+w
    def compone(s,previo=None):
        w=np.clip(s.W,0,1)[...,None]; c=s.C/np.maximum(s.W,1e-6)[...,None]; b=s.m&(s.W>.7)
        f=lambda q:np.concatenate([q,q**2,q[...,[0]]*q[...,[1]],q[...,[1]]*q[...,[2]],q[...,[0]]*q[...,[2]],np.ones_like(q[...,:1])],-1)
        x=s.base/255; M,_,_,_=np.linalg.lstsq(f(x[b][::7]),c[b][::7]/255,rcond=None); s.corr=(f(x)@M*255).clip(0,255)
        k=s.corr; k=(k+(k-cv2.GaussianBlur(k,(0,0),6))*1.1).clip(0,255); r=c*w+k*(1-w); return s.dilata(r)
    def dilata(s,r,n=None):
        _,l=cv2.distanceTransformWithLabels((~s.m).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.nonzero(s.m); t=np.zeros((l.max()+1,2),int); t[l[ys,xs]]=np.stack([ys,xs],1); q=t[l]; return r[q[...,0],q[...,1]]
    def relieve(s,alb,fuerza=1.0,ancho=14):
        g=cv2.cvtColor(alb.clip(0,255).astype(np.uint8),cv2.COLOR_RGB2LAB)[...,0].astype(np.float32); m=s.m.astype(np.float32); bl=lambda q,k:cv2.GaussianBlur(q*m,(0,0),k)/np.maximum(cv2.GaussianBlur(m,(0,0),k),1e-3)
        h=(bl(g,.8)-bl(g,ancho)).clip(-45,45); dx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8; dy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8; e=cv2.erode(s.m.astype(np.uint8),np.ones((5,5),np.uint8)); dx*=e; dy*=e
        n=np.stack([-dx*fuerza*.11,dy*fuerza*.11,np.ones_like(dx)],-1); n/=np.linalg.norm(n,axis=2,keepdims=True); return ((n*.5+.5)*255)
def guarda(f,a): cv2.imwrite(f,a.clip(0,255).astype(np.uint8)[...,::-1] if a.ndim==3 else a.clip(0,255).astype(np.uint8))
