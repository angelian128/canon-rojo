import sys; from reja import *; from puntos import *; from scipy.interpolate import RBFInterpolator
q=sys.argv[1]
def lleno(im):
    m=recorta(im); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((13,13),np.uint8)); c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); o=np.zeros_like(m); cv2.drawContours(o,[max(c,key=cv2.contourArea)],-1,1,-1); return o
def sinfondo(q):
    g=cv2.GaussianBlur(q,(0,0),1.); f=np.median(np.concatenate([g[:6].reshape(-1,3),g[:60,-6:].reshape(-1,3)]),0); d=np.abs(g.astype(float)-f).max(2); b=(d<34).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(b); m=np.ones(b.shape,np.uint8)
    for i in range(1,n):
        if st[i,4]>120: m[l==i]=0
    return m
def tps(M,nom,im,A,anc,L,e,d,um=.3,peso=None,m=None,suave=.4):
    # A: afín imagen -> lienzo de reja (H=940 por altura), anc: x del centro en el lienzo
    e,d=np.array(e,float),np.array(d,float); m=lleno(im) if m is None else m; Lc=rellena(im,m,4).astype(np.float32); a=np.array([p[0] for p in L],float); b=np.array([p[1] for p in L],float); r=RBFInterpolator(b,a-b,kernel='thin_plate_spline',smoothing=suave)
    gx,gy=np.arange(-40,41,1.),np.arange(-2,103,1.); g=np.stack(np.meshgrid(gx,gy),-1).reshape(-1,2); G=(r(g)+g).reshape(len(gy),len(gx),2); V=M.V; h=np.ptp(V[:,2]); zt=V[:,2].max()
    def pr(P): u=(P@e)/h*100; w=(zt-P[...,2])/h*100; return u,w
    def a_im(P):
        u,w=pr(P); X=mues(G[...,0].astype(np.float32),u+40,w+2); Y=mues(G[...,1].astype(np.float32),u+40,w+2); X=X*H/100+anc; Y=Y*H/100+10; return (X-A[0,2])/A[0,0],(Y-A[1,2])/A[1,1]
    R=1400; k=R/100; u,w=pr(V); Z,ID,B1,B2=ras(np.stack([u*k+45*k,w*k+40,-(V@d)],1),M.F,int(90*k),R+80); zz=cv2.erode(np.where(ID>=0,Z,9).astype(np.float32),np.ones((3,3),np.uint8))
    P=interp(V[M.F],ID,B1,B2); x,y=a_im(P); I=mues(Lc,x,y).clip(0,255); I[ID<0]=128; cv2.imwrite(f'dep_{nom}.jpg',I[...,::-1])
    u,w=pr(M.PT); vis=-(M.PT@d)<mues(zz,u*k+45*k-.5,w*k+40-.5)+.012; x,y=a_im(M.PT); c=mues(Lc,x,y).clip(0,255); W=np.clip((M.NT@d-um)/.35,0,1)*vis*M.m
    if peso is not None: W=W*peso(M.PT,M.NT)
    M.C+=c*W[...,None]; M.W+=W
if q=='cz':
    d=dict(np.load('m_cz.npz')); V=d['V'].copy(); z=.5-V[:,2]
    if 'rod' not in d:
        y0=np.interp(z,[.655,.77],[-.036,-.010]); s=(z>.655)&(z<.775)&(V[:,1]<y0); k=np.clip((z-.655)/.012,0,1); print('rodilleras',s.sum()); V[s,1]=(V[:,1]+(y0+(V[:,1]-y0)*.5-V[:,1])*k)[s]; d['V']=V; d['rod']=1; np.savez('m_cz.npz',**d)
    M=Modelo('m_cz.npz','cz_sam.glb',2048); im=cv2.imread('cazador.png')[...,::-1].copy(); _,A=imagen(im,700); tps(M,'cz_frente',im,A,350,FRENTE,(1,0,0),(0,-1,0),.18)
    b=v[:,1690:2720].copy(); _,A=imagen(b,700); tps(M,'cz_espalda',b,A,350,ESPALDA,(-1,0,0),(0,1,0),.18)
    l=v[:,1180:1640].copy(); _,A=imagen(l,330); ml=lleno(l); tps(M,'cz_izq',l,A,165,PERFIL,(0,1,0),(1,0,0),.5,lambda P,N:.9,ml); tps(M,'cz_der',l,A,165,PERFIL,(0,1,0),(-1,0,0),.5,lambda P,N:.9*np.clip((.17-P[...,2])/.04,0,1),ml)
    a=M.compone(); n='cuerpo_cz'
else:
    M=Modelo('m_cab.npz','cab_sam.glb',2048); im=cv2.imread('cabeza_sola.png')[...,::-1].copy(); k=.6662; tps(M,'cab_frente',im,np.array([[k,0,430-640*k],[0,k,10]]),430,CARA,(1,0,0),(0,-1,0),.15,lambda P,N:np.clip((P[...,2]+.44)/.05,0,1)*2,suave=.1)
    a3=np.array([[3.6,0,0],[0,3.6,0]]); l=v[40:300,1200:1540].copy(); u1=sinfondo(l); f=lambda P,N:.8*np.clip((P[...,2]+.36)/.05,0,1)*np.clip((P[...,1]+.12)/.06,0,1)
    tps(M,'cab_izq',l,a3,612,CPERFIL,(0,1,0),(1,0,0),.45,f,u1); tps(M,'cab_der',l,a3,612,CPERFIL,(0,1,0),(-1,0,0),.45,f,u1)
    b=v[40:300,2070:2350].copy(); tps(M,'cab_nuca',b,a3,504,CNUCA,(-1,0,0),(0,1,0),.4,lambda P,N:.8*np.clip((P[...,2]+.24)/.05,0,1),sinfondo(b)); a=M.compone(); n='cabeza_cz'
g=a.astype(np.float32); hs=cv2.cvtColor(a.clip(0,255).astype(np.uint8),cv2.COLOR_RGB2HSV).astype(float); Hh,S,Vv=hs[...,0],hs[...,1]/255,hs[...,2]/255
met=np.clip((.13-S)/.06,0,1)*np.clip((Vv-.42)/.12,0,1) if q=='cz' else np.zeros(Hh.shape); met=cv2.GaussianBlur(met.astype(np.float32),(0,0),1.5); piel=((Hh<16)&(S>.3)&(S<.65)&(Vv>.45))
ro=.78*(1-met)+.34*met; ro=np.where(piel,.55,ro); ro=cv2.GaussianBlur(ro.astype(np.float32),(0,0),1.5)
guarda(f't_{n}.png',g); guarda(f't_{n}_n.png',M.relieve(g,1.2 if q=='cz' else .8,10)); guarda(f't_{n}_o.png',np.stack([np.full(Hh.shape,255.),ro*255,met*255*.85],-1))
