# Lee los GLB de SAM 3D sin depender de Blender
import json,struct,io,numpy as np
from PIL import Image
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def glb(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); c=NC[a['type']]; t=np.dtype(CT[a['componentType']]); s=v.get('byteStride')
        if s and s!=t.itemsize*c: return np.stack([np.frombuffer(B,t,c,o+k*s) for k in range(a['count'])])
        return np.frombuffer(B,t,a['count']*c,o).reshape(a['count'],c)
    return j,B,acc
def sam(f):
    j,B,acc=glb(f); p=j['meshes'][0]['primitives'][0]; V=acc(p['attributes']['POSITION']).astype(float); T=acc(p['attributes']['TEXCOORD_0']).astype(float); F=acc(p['indices']).reshape(-1,3).astype(int)
    v=j['bufferViews'][j['images'][0]['bufferView']]; im=Image.open(io.BytesIO(B[v.get('byteOffset',0):][:v['byteLength']])).convert('RGB')
    print(f,j['nodes'],[m for m in j['materials']],p['attributes'].keys(),len(V),len(F))
    V=np.stack([V[:,0],-V[:,2],V[:,1]],1)  # z arriba, frente en -y
    return V,T,F,im
if __name__=='__main__':
    import sys
    V,T,F,im=sam(sys.argv[1]); im.save('tx.png'); print(V.min(0),V.max(0),T.min(0),T.max(0))
    from PIL import ImageDraw
    d=ImageDraw.Draw(im)
    for f in F: d.polygon([tuple(T[i]*1024) for i in f],outline=(255,0,0))
    im.save('uv.png')
