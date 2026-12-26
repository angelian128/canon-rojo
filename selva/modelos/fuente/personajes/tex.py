import cv2,numpy as np,os
from concurrent.futures import ThreadPoolExecutor
D=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/tex/'; P='./'
def f(x):
    t,n,a,b=x; R=lambda q,k:cv2.resize(q,(k,k),interpolation=cv2.INTER_AREA) if q.shape[0]!=k else q; W=lambda s,q,c:cv2.imwrite(D+n+s+'.webp',q,[cv2.IMWRITE_WEBP_QUALITY,c])
    im=cv2.imread(f'{P}t_{t}.png'); W('',R(im,a),90); W('_n',R(cv2.imread(f'{P}t_{t}_n.png'),b),92); o=cv2.imread(f'{P}t_{t}_o.png'); e=cv2.imread(f'{P}t_{t}_e.png',0) if os.path.exists(f'{P}t_{t}_e.png') else np.zeros(o.shape[:2],np.uint8); o[...,2]=e; W('_o',R(o,1024),90); return n
L=[('cuerpo_cz','cazador',2048,2048),('cabeza_cz','cabeza',1024,1024)]+[(n,n,2048,1024) for n in('jaguar','jaguar_mutante','alfa','venado','carpincho','caiman','caiman_mutante')]
print(list(ThreadPoolExecutor(3).map(f,L)))
