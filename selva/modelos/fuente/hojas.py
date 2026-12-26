# Arma racimos de hojas y frondas de palma a partir de las hojas fotografiadas de Poly Haven
from PIL import Image, ImageEnhance
import numpy as np, sys
from scipy import ndimage
P,T,S=sys.argv[1:4]; rng=np.random.default_rng(4)
Image.open(S).convert('RGB').save(f'{T}/corteza.webp',quality=88)
def pieces(f,minpx):
    im=Image.open(f).convert('RGBA'); a=np.asarray(im)[...,3]>120; lab,n=ndimage.label(a); out=[]
    for i,s in enumerate(ndimage.find_objects(lab)):
        if (lab[s]==i+1).sum()<minpx: continue
        c=np.asarray(im)[s].copy(); c[...,3]=np.where(lab[s]==i+1,c[...,3],0); out.append(Image.fromarray(c))
    return out
def cluster(src,n,size,up,shade):
    c=Image.new('RGBA',(512,512))
    for k in range(n):
        l=src[rng.integers(len(src))]; r=(1-k/n)*215*rng.uniform(.75,1.0); th=rng.uniform(0,6.283)
        s=size*rng.uniform(.75,1.2)/max(l.size); q=l.resize((max(2,int(l.width*s)),max(2,int(l.height*s))),Image.LANCZOS)
        q=q.rotate(-np.degrees(th)-90+rng.uniform(-35,35)+180*up,expand=True,resample=Image.BICUBIC)
        q=Image.merge('RGBA',(*ImageEnhance.Brightness(q.convert('RGB')).enhance(shade*(.45+.75*k/n)*rng.uniform(.85,1.12)).split(),q.split()[3]))
        x=256+np.cos(th)*r*.78-q.width/2; y=256+np.sin(th)*r*.78-q.height/2; c.alpha_composite(q,(int(np.clip(x,0,511-q.width)),int(np.clip(y,0,511-q.height))))
    return c
def solid(im):
    a=np.asarray(im).astype(float); m=a[...,3]>100; a[~m,:3]=a[m][:,:3].mean(0)*.8; return Image.fromarray(a.astype('uint8'),'RGBA')
big=[p for p in pieces(f'{P}/island_tree_01_leaves.webp',6000)]; ros=pieces(f'{P}/pachira_aquatica_01_leaves.webp',9000)
ros=[r for r in ros if r.width<480]
print(len(big),len(ros))
at=Image.new('RGBA',(1024,1024))
for i,(s,n,z) in enumerate([(big,95,150),(big,120,125),(ros,34,230),(ros,44,195)]): at.paste(cluster(s,n,z,0,1.05),((i%2)*512,(i//2)*512))
solid(at).save(f'{T}/racimos.webp',quality=92)
fr=sorted(pieces(f'{P}/fern_02.webp',5000),key=lambda p:-p.height)[0]; solid(fr.resize((256,1024),Image.LANCZOS)).save(f'{T}/fronda.webp',quality=92); print(fr.size)
