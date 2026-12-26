# Guarda en las UV la posición de cada punto en reposo, para pintar pelo, manchas y tela con un shader que no "resbala" al animar.
import os,json,struct,sys,numpy as np
def go(src,dst):
    b=open(src,'rb').read(); jl=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+jl]); bin_=bytearray(b[20+jl+8:])
    seen={}
    for m in j['meshes']:
        for p in m['primitives']:
            a=p['attributes']; i=a['POSITION']
            if i not in seen:
                ac=j['accessors'][i]; bv=j['bufferViews'][ac['bufferView']]; o=bv.get('byteOffset',0)+ac.get('byteOffset',0); st=bv.get('byteStride',12)
                v=np.ndarray((ac['count'],3),'<f4',bytes(bin_),o,(st,4)).copy()
                ids=[]
                for uv in (v[:,:2],np.c_[v[:,2],v[:,2]*0]):
                    while len(bin_)%4: bin_.append(0)
                    d=uv.astype('<f4').tobytes(); j['bufferViews'].append({'buffer':0,'byteOffset':len(bin_),'byteLength':len(d),'target':34962}); bin_+=d
                    j['accessors'].append({'bufferView':len(j['bufferViews'])-1,'componentType':5126,'count':len(uv),'type':'VEC2'}); ids.append(len(j['accessors'])-1)
                seen[i]=ids
            a['TEXCOORD_0'],a['TEXCOORD_1']=seen[i]
    while len(bin_)%4: bin_.append(0)
    j['buffers'][0]['byteLength']=len(bin_); js=json.dumps(j).encode(); js+=b' '*(-len(js)%4)
    open(dst,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(bin_))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(bin_),b'BIN\0')+bin_)
    print(dst.split('/')[-1],len(bin_)//1024,'KB',[ (n.get('name')) for n in j['nodes'] if 'mesh' in n],[a['name'] for a in j.get('animations',[])])
for n in 'cazador jaguar jaguar_mutante alfa venado carpincho caiman caiman_mutante'.split(): go(f'w/{n}.glb',f'{os.path.dirname(os.path.dirname(os.path.abspath(__file__)))}/{n}.glb')
