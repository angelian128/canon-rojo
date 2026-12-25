import numpy as np,os,pyoidn,inspect
from PIL import Image
a=np.load('hor/mapa0.npy').copy()
if os.path.exists('hor/mapa1.npy'):a[...,:3]+=np.load('hor/mapa1.npy')[...,:3]
al=a[...,3]>.5;c=np.where(al[...,None],a[...,:3],0).astype('f');c=np.minimum(c,2.4)
m=al.astype('f')
for _ in range(24):   # rellena huecos alrededor de cada isla
    s=sum(np.roll(c*m[...,None],d,(0,1)) for d in((0,1),(0,-1),(1,0),(-1,0)));w=sum(np.roll(m,d,(0,1)) for d in((0,1),(0,-1),(1,0),(-1,0)))
    f=(m==0)&(w>0);c[f]=(s[f]/w[f][:,None]);m[f]=1
c=np.ascontiguousarray(c)
c=np.asarray(pyoidn.denoise(c,hdr=True,filter_type='RTLightmap'))
from scipy import ndimage as nd
z=np.load('hor/islas.npz');q=z['lleno'];dentro=nd.binary_erosion(q,iterations=1)   # quita el borde, donde el filtro mezcla islas vecinas
chico=np.setdiff1d(np.unique(z['id']),np.unique(z['id'][dentro]));dentro|=np.isin(z['id'],chico)&q
fino=np.isin(z['id'],chico);c[fino]=np.minimum(c[fino],.45)   # tiras muy delgadas: sin fugas de luz exterior
prop=z['id'].copy();_,iy=nd.distance_transform_edt(prop==0,return_indices=True);prop=prop[tuple(iy)]
ok=dentro.copy()   # cada pixel del borde toma valores limpios de su propia isla
for _ in range(7):
    s=np.zeros_like(c);w=np.zeros(ok.shape,'f')
    for dy in(-1,0,1):
        for dx in(-1,0,1):
            if dy or dx:
                k=(np.roll(ok,(dy,dx),(0,1))&(np.roll(prop,(dy,dx),(0,1))==prop)).astype('f');s+=np.roll(c,(dy,dx),(0,1))*k[...,None];w+=k
    f=~ok&(w>0);c=np.where(f[...,None],s/np.maximum(w,1)[...,None],c).astype('f');ok|=f
print(np.percentile(c,[50,90,99,100]))
im=(np.sqrt(np.clip(c/4,0,1))*255+np.random.rand(*c.shape)*.9).clip(0,255).astype('uint8')[::-1]
Image.fromarray(im).save('/home/user/canon-rojo/mercadia/escena/luz.webp',quality=86,method=5)
if os.path.exists('hor/pano.npy'):
    p=np.load('hor/pano.npy')[...,:3];Image.fromarray((np.clip(p/16,0,1)**.25*255).astype('uint8')).save('/home/user/canon-rojo/mercadia/escena/entorno.webp',quality=94)
