import bpy,os,math,random
from mathutils import Vector,Matrix
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; C=S.collection
X0,X1,Z0,Z1,ALTO=-7,7,-5,5,3.05
def img(p,cs=None):
    i=bpy.data.images.load(os.path.abspath(p),check_existing=True)
    if cs:i.colorspace_settings.name=cs
    return i
def mat(n,color=(.8,.8,.8),r=.5,m=0,tex=None,tile=2,emit=None,tint=None,nk=1):
    M=bpy.data.materials.new(n);M.use_nodes=True;N=M.node_tree.nodes;L=M.node_tree.links;b=N['Principled BSDF']
    b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m
    M['tile']=tile
    if tex:
        d=N.new('ShaderNodeTexImage');d.image=img(f'ph/t/{tex}_Diffuse.jpg')
        if tint:
            x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[7].default_value=(*tint,1)
            L.new(d.outputs[0],x.inputs[6]);L.new(x.outputs[2],b.inputs['Base Color'])
        else:L.new(d.outputs[0],b.inputs['Base Color'])
        p=f'ph/t/{tex}_nor_gl.jpg'
        if os.path.exists(p):
            t=N.new('ShaderNodeTexImage');t.image=img(p,'Non-Color');k=N.new('ShaderNodeNormalMap');k.inputs[0].default_value=nk;L.new(t.outputs[0],k.inputs[1]);L.new(k.outputs[0],b.inputs['Normal'])
        p=f'ph/t/{tex}_arm.jpg'
        if os.path.exists(p):
            t=N.new('ShaderNodeTexImage');t.image=img(p,'Non-Color');s=N.new('ShaderNodeSeparateColor');L.new(t.outputs[0],s.inputs[0]);L.new(s.outputs[1],b.inputs['Roughness'])
    if emit:b.inputs['Emission Color'].default_value=(*color,1);b.inputs['Emission Strength'].default_value=emit
    return M
M=dict(
 piso=mat('piso',tex='x_piso',tile=1.9),muro=mat('muro',tex='x_muro',tile=3,nk=.6),acento=mat('acento',tex='x_acento',tile=2.5),
 techo=mat('techo',tex='x_techo',tile=3.5),roble=mat('roble',tex='x_roble',tile=1.6),nogal=mat('nogal',tex='x_nogal',tile=1.8),alfombra=mat('alfombra',tex='x_alf',tile=.9),lino=mat('lino',tex='x_lino',tile=.8),
 negro=mat('negro',(.018,.018,.02),.45,.3),plast=mat('plast',(.03,.031,.034),.5),tecla=mat('tecla',(.055,.056,.06),.65),acero=mat('acero',(.62,.63,.65),.3,1),blanco=mat('blanco',(.78,.77,.74),.45),lacado=mat('lacado',(.7,.69,.66),.35),
 barro=mat('barro',(.62,.60,.56),.3),azul=mat('azul',(.03,.06,.33),.3),cafe=mat('cafe',(.02,.009,.004),.12),papel=mat('papel',(.83,.83,.81),.85),luz=mat('luz',(1,.86,.68),.5,emit=9),foco=mat('foco',(1,.8,.55),.5,emit=14),vivo=mat('vivo',(.5,.5,.5),.4),vivo2=mat('vivo2',(.6,.6,.6),.6))
def uvcaja(o,tile):
    me=o.data
    if not me.uv_layers:me.uv_layers.new(name='UVMap')
    uv=me.uv_layers[0].data;W=o.matrix_world
    for p in me.polygons:
        n=(W.to_3x3()@p.normal);a=max(range(3),key=lambda i:abs(n[i]))
        for li in p.loop_indices:
            v=W@me.vertices[me.loops[li].vertex_index].co
            uv[li].uv=((v.y if a==0 else v.x)/tile,(v.z if a!=2 else v.y)/tile)
def pon(o,m,x,y,z,g=0,rx=0,grupo='A',bev=0,seg=2,padre=None,giraveta=False):
    o.data.materials.append(M[m]) if isinstance(m,str) else None
    L=Matrix.Translation((x,-z,y))@Matrix.Rotation(g,4,'Z')@Matrix.Rotation(rx,4,'X')
    o.matrix_world=(padre@L) if padre else L
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='ANGLE'
        bpy.context.view_layer.update();bpy.context.view_layer.objects.active=o
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.ops.object.modifier_apply(modifier='b')
        for p in o.data.polygons:p.use_smooth=True
        bpy.ops.object.shade_auto_smooth(angle=.6) if False else None
        try:o.data.set_sharp_from_angle(angle=.65)
        except Exception:pass
    bpy.context.view_layer.update()
    if isinstance(m,str):uvcaja(o,M[m]['tile'])
    o['g']=grupo
    return o
def nuevo(n,vs,fs):
    me=bpy.data.meshes.new(n);me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new(n,me);C.objects.link(o);return o
def caja(w,h,d,m,x,y,z,g=0,grupo='A',bev=0,n='caja',padre=None,corte=None,rx=0):
    a,b,c=w/2,d/2,h/2
    vs=[(sx*a,sy*b,sz*c) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)]
    return pon(nuevo(n,vs,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]),m,x,y,z,g,rx,grupo,bev,padre=padre)
def rejilla(w,h,m,x,y,z,g=0,rx=0,paso=.5,grupo='A',n='plano'):
    nx,ny=max(1,round(w/paso)),max(1,round(h/paso))
    vs=[(-w/2+w*i/nx,-h/2+h*j/ny,0) for j in range(ny+1) for i in range(nx+1)]
    return pon(nuevo(n,vs,[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]),m,x,y,z,g,rx,grupo)
def tubo(r1,r2,h,m,x,y,z,seg=24,grupo='B',g=0,rx=0,padre=None,n='tubo',bev=0):
    vs=[];
    for k,(r,zz) in enumerate(((r2,-h/2),(r1,h/2))):vs+=[(r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),zz) for i in range(seg)]
    fs=[(i,(i+1)%seg,seg+(i+1)%seg,seg+i) for i in range(seg)]+[tuple(range(seg-1,-1,-1)),tuple(range(seg,2*seg))]
    o=pon(nuevo(n,vs,fs),m,x,y,z,g,rx,grupo,bev,padre=padre)
    for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
    try:o.data.set_sharp_from_angle(angle=.7)
    except Exception:pass
    return o
def torno(perfil,m,x,y,z,seg=28,grupo='B',n='torno',padre=None):
    vs=[(r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),h) for r,h in perfil for i in range(seg)];fs=[]
    for k in range(len(perfil)-1):fs+=[(k*seg+i,k*seg+(i+1)%seg,(k+1)*seg+(i+1)%seg,(k+1)*seg+i) for i in range(seg)]
    o=pon(nuevo(n,vs,fs),m,x,y,z,0,0,grupo,padre=padre)
    for p in o.data.polygons:p.use_smooth=True
    return o
cache={}
def trae(a,partes=None,tris=None):
    k=(a,partes and tuple(partes))
    if k in cache:return cache[k]
    antes=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.abspath(f'ph/{a}/{a}.gltf'))
    nu=[o for o in bpy.data.objects if o not in antes]
    ms=[o for o in nu if o.type=='MESH' and (not partes or any(o.name.startswith(q) for q in partes))]
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms:
        w=o.matrix_world.copy();o.parent=None;o.matrix_world=w;o.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    if tris:
        t=sum(len(p.vertices)-2 for o in ms for p in o.data.polygons)
        for o in ms:
            n=sum(len(p.vertices)-2 for p in o.data.polygons);r=tris/t
            if 'dirt' in o.name:r=.03
            if r<1 and n>200:
                d=o.modifiers.new('d','DECIMATE');d.ratio=max(r,.02);bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='d')
    if len(ms)>1:bpy.context.view_layer.objects.active=ms[0];bpy.ops.object.join()
    o=ms[0]
    for q in nu:
        try:
            if q is not o and q.name in bpy.data.objects:bpy.data.objects.remove(q)
        except ReferenceError:pass
    C.objects.unlink(o) if o.name in C.objects else None
    cache[k]=o;return o
def mueble(a,x,y,z,g=0,e=1,partes=None,tris=None,rx=0,off=(0,0,0),n=None):
    b=trae(a,partes,tris);o=b.copy();o.data=b.data.copy();o.name=n or a;C.objects.link(o)
    o.matrix_world=Matrix.Translation((x,-z,y))@Matrix.Rotation(g,4,'Z')@Matrix.Rotation(rx,4,'X')@Matrix.Scale(e,4)@Matrix.Translation(off);o['g']='B';o['fam']=a;return o
P=math.pi
# ---- arquitectura
rejilla(14,10,'piso',0,0,0,paso=1,n='piso')
rejilla(14,10,'techo',0,ALTO,0,rx=P,paso=1,n='techo')
rejilla(14,ALTO,'muro',0,ALTO/2,Z1,0,-P/2,paso=1).matrix_world
def muro(w,h,m,x,y,z,g):  # plano vertical cuya cara ve hacia g
    o=rejilla(w,h,m,0,0,0,0,0,1);o.matrix_world=Matrix.Translation((x,-z,y))@Matrix.Rotation(g,4,'Z')@Matrix.Rotation(P/2,4,'X');bpy.context.view_layer.update();uvcaja(o,M[m]['tile']);return o
bpy.data.objects.remove(bpy.context.view_layer.objects['plano'])
muro(14,ALTO,'muro',0,ALTO/2,Z1,P);muro(10,ALTO,'acento',X0,ALTO/2,0,P/2);muro(10,ALTO,'muro',X1,ALTO/2,0,-P/2)
caja(14,.5,.2,'muro',0,.25,Z0-.1);caja(14,.4,.2,'techo',0,ALTO-.2,Z0-.1)
caja(14,.035,.34,'roble',0,.515,Z0+.05,bev=.005)
for x in range(-7,8,2):
    caja(.06,2.15,.09,'negro',x,1.58,Z0-.08,bev=.006);
    if x<7:caja(.02,2.1,.03,'negro',x+.045,1.58,Z0-.03);caja(1.94,.03,.04,'negro',x+1,2.02,Z0-.07,bev=.004)
caja(14,.06,.1,'negro',0,.56,Z0-.08,bev=.006);caja(14,.06,.1,'negro',0,2.63,Z0-.08,bev=.006)
for k,x in enumerate(range(-7,7,2)):  # persianas enrollables
    h=[.35,.22,.35,.3,.55,.22,.4][k];caja(1.9,h,.006,'lino',x+1,2.62-h/2,Z0+.03);tubo(.028,.028,1.92,'acero',x+1,2.63,Z0+.03,12,'A',0,0).matrix_world=Matrix.Translation((x+1,-(Z0+.03),2.63))@Matrix.Rotation(P/2,4,'Y');caja(1.9,.025,.014,'acero',x+1,2.62-h,Z0+.03)
for w,x,z,g in[(14,0,Z1-.008,0),(10,X0+.008,0,P/2),(10,X1-.008,0,P/2)]:caja(w,.09,.016,'blanco',x,.045,z,g,bev=.004)
# vigas, ductos, riel de luces
for x in(-3.5,1.9,5.6):caja(.24,.26,10,'techo',x,ALTO-.13,0,bev=.01)
def cil(r,l,m,x,y,z,eje='X',seg=28,n='ducto',grupo='A'):
    o=tubo(r,r,l,m,0,0,0,seg,grupo,n=n);o.matrix_world=Matrix.Translation((x,-z,y))@Matrix.Rotation(P/2,4,'Y' if eje=='X' else 'X');return o
cil(.17,13.9,'acero',0,2.62,3.65);
for x in range(-6,7,2):cil(.182,.03,'acero',x,2.62,3.65,seg=28);caja(.012,.3,.012,'negro',x,2.9,3.65)
cil(.012,13.9,'acero',0,2.95,3.3,seg=8);cil(.012,13.9,'acero',0,2.95,3.22,seg=8)
def lineal(x,z,l,g=0,y=2.25):
    c,s=math.cos(g),math.sin(g)
    caja(l,.05,.07,'negro',x,y,z,g,bev=.004);caja(l-.03,.008,.055,'luz',x,y-.028,z,g,n='luz')
    for k in(-1,1):caja(.004,ALTO-y,.004,'negro',x+k*c*l*.42,(ALTO+y)/2,z-k*s*l*.42)
    a=bpy.data.lights.new('l','AREA');a.shape='RECTANGLE';a.size=l;a.size_y=.06;a.energy=16*l;a.color=(1,.83,.64);o=bpy.data.objects.new('l',a);C.objects.link(o);o.matrix_world=Matrix.Translation((x,-z,y-.04))@Matrix.Rotation(g,4,'Z')
lineal(4.1,3.1,3);lineal(-4.6,-2.4,1.8,P/2,2.3);lineal(-1.3,4.3,2)
# ---- sala de vidrio
vx,vz=1.9,.9
for z in(Z0+.03,-2.8,-.52,vz):caja(.045,2.6,.045,'negro',vx,1.3,z,bev=.004)
for x in(3.6,5.3,X1-.03):caja(.045,2.6,.045,'negro',x,1.3,vz,bev=.004)
for y in(2.62,):caja(.05,.06,vz-Z0,'negro',vx,y,(vz+Z0)/2,bev=.004);caja(X1-vx,.06,.05,'negro',(vx+X1)/2,y,vz,bev=.004)
caja(.045,.04,4.4,'negro',vx,.02,-2.75);caja(X1-vx,.04,.045,'negro',(vx+X1)/2,.02,vz)
for y in(1.05,):caja(.03,.03,4.4,'negro',vx,y,-2.75);caja(X1-vx,.03,.03,'negro',(vx+X1)/2,y,vz)
caja(4.7,.012,5.2,'alfombra',4.45,.006,-2.1)
caja(2.6,.05,1.2,'nogal',4.5,.735,-2,bev=.012,n='mesa');
for s in(-1,1):
    caja(.07,.7,.07,'negro',4.5+s*.95,.36,-2.38,bev=.005);caja(.07,.7,.07,'negro',4.5+s*.95,.36,-1.62,bev=.005);caja(.07,.05,.83,'negro',4.5+s*.95,.69,-2);caja(.07,.05,.83,'negro',4.5+s*.95,.03,-2)
caja(.03,1.15,2.1,'acero',X1-.02,1.6,-2,bev=.006);o=muro(2.02,1.07,'vivo',X1-.038,1.6,-2,-P/2);o.name='pizarron'
caja(.07,.015,1.6,'acero',X1-.06,1.02,-2)
for i,c in enumerate(('azul','negro','barro')):cil(.008,.12,c,X1-.06,1.036,-2.3+i*.16,'Z',10,grupo='B')
for x in(3.8,5.2):
    mueble('modern_ceiling_lamp_01',x,ALTO-1.17,-2,tris=2600);a=bpy.data.lights.new('p','POINT');a.energy=22;a.shadow_soft_size=.12;a.color=(1,.82,.62);o=bpy.data.objects.new('p',a);C.objects.link(o);o.location=(x,2,1.9)
SILLAS=[(3.9,-3,0),(5.1,-3,0),(3.9,-1,P),(5.1,-1,P)];PUESTOS=[(3,2.1,1),(5.2,2.1,1),(3,4.15,-1),(5.2,4.15,-1)]
for x,z,g in SILLAS:mueble('dining_chair_02',x,0,z,g,tris=4200)
# ---- escritorios
def mesa(x,z,w,d,m,caj=False):
    caja(w,.035,d,m,x,.74,z,bev=.006,n='mesa')
    for s in(-1,1):
        for t in(-1,1):caja(.045,.72,.045,'negro',x+s*(w/2-.06),.36,z+t*(d/2-.06),bev=.004)
        caja(.03,.04,d-.16,'negro',x+s*(w/2-.06),.7,z);
def F(x,z,g,y=.7575):return Matrix.Translation((x,-z,y))@Matrix.Rotation(g,4,'Z')
def monitor(x,z,g,w,vivo):
    f=F(x,z,g);h=w*.58
    caja(w,h,.018,'plast',0,.37,0,0,'B',.006,padre=f);caja(w*.5,h*.5,.03,'plast',0,.36,-.02,0,'B',.01,padre=f)
    o=rejilla(w-.016,h-.016,'vivo',0,0,0,0,0,.4,'B',vivo);o.matrix_world=f@Matrix.Translation((0,-.0095,.37))@Matrix.Rotation(P/2,4,'X')
    caja(.045,.3,.012,'acero',0,.17,-.035,0,'B',.004,padre=f);caja(.24,.01,.19,'acero',0,.005,-.02,0,'B',.004,padre=f)
def teclado(x,z,g):
    f=F(x,z,g);caja(.43,.014,.135,'acero',0,.007,0,0,'B',.004,padre=f);vs=[];fs=[]
    for r in range(5):
        cx=-.2;an=[1]*14 if r<1 else ([1.5]+[1]*12+[1.5] if r<4 else [1.4,1.2,1.2,6,1.2,1.2,1.4,1.4])
        k=.4/sum(an)
        for a in an:
            w=a*k-.004;y=.05-r*.0253;i=len(vs)
            for zz,e in((.013,0),(.0195,.0018)):vs+=[(cx+.002+e,y-.0105+e,zz),(cx+.002+w-e,y-.0105+e,zz),(cx+.002+w-e,y+.0105-e,zz),(cx+.002+e,y+.0105-e,zz)]
            fs+=[(i+4,i+5,i+6,i+7)]+[(i+q,i+(q+1)%4,i+4+(q+1)%4,i+4+q) for q in range(4)];cx+=a*k
    pon(nuevo('teclas',vs,fs),'blanco',0,0,0,0,0,'B',padre=f)
    o=torno([(0,.032),(.012,.031),(.024,.024),(.03,.012),(.031,.002)],'blanco',.3,0,0,20,padre=f);o.matrix_world=o.matrix_world@Matrix.Diagonal((1,1.75,1,1))
def taza(x,y,z,m='barro',g=0):
    torno([(0,.004),(.03,.004),(.036,.02),(.04,.092),(.037,.092),(.034,.03),(.034,.078),(0,.078)][:6],m,x,y,z);tubo(.036,.036,.002,'cafe',x,y+.076,z,24)
    me=nuevo('asa',[((.036+.022*math.sin(P*i/10)+.005*math.cos(2*P*j/8)*math.sin(P*i/10)),.005*math.sin(2*P*j/8),.048-.024*math.cos(P*i/10)-.005*math.cos(2*P*j/8)*math.cos(P*i/10)) for i in range(11) for j in range(8)],[(i*8+j,i*8+(j+1)%8,(i+1)*8+(j+1)%8,(i+1)*8+j) for i in range(10) for j in range(8)]);o=pon(me,m,x,y,z,g,0,'B')
    for p in o.data.polygons:p.use_smooth=True
def hojas(x,y,z,g,n=3):
    for i in range(n):caja(.21,.0012,.297,'papel',x+random.uniform(-.01,.01),y+.001+i*.0014,z+random.uniform(-.01,.01),g+random.uniform(-.12,.12),'B')
mesa(-4.6,-2.4,.85,1.9,'nogal');monitor(-4.42,-2.4,-P/2,.8,'monitor');teclado(-4.76,-2.4,-P/2)
mueble('mid_century_lounge_chair',-5.72,0,-2.25,P/2-.35)
taza(-4.74,.7575,-3.0);mueble('desk_lamp_arm_01',-4.36,.76+.09,-3.2,2.5,tris=9000);mueble('potted_plant_04',-4.35,.7575,-1.62,tris=5000)
mueble('vintage_stapler',-4.62,.768,-1.66,1.1,partes=['vintage_stapler_base','vintage_stapler_top'],tris=2500);hojas(-4.72,.7575,-3.02-.0,0) if False else hojas(-4.55,.7575,-2.95,1.2)
mueble('stationery_supplies',-4.38,.7575+.07,-1.95,0,partes=['stationery_supplies_pencilcup'],off=(-.095,0,0));mueble('binder_notebook',-5.0,.76,-2.98,1.45,partes=['binder_notebook_closed'],tris=3000,off=(-.34,0,0))
mueble('metal_trash_can' if False else 'ceramic_vase_03',-6.6,1.5 if False else .0,-3.3) if False else None
o=caja(.075,.009,.155,'plast',-4.8,.763,-1.8,1.3,'B',.004,n='tel');o=rejilla(.068,.146,'vivo',-4.8,.7682,-1.8,1.3,0,.2,'B','telpantalla')
for k,(x,z,s) in enumerate(PUESTOS):
    mesa(x,z+s*.62,1.5,.7,'roble');g=P if s>0 else 0;monitor(x+.26*1,z+s*.82,g,.58,f'pantalla{k}');teclado(x+.2,z+s*.5,g)
    mueble('dining_chair_02',x,0,z-s*.02,0 if s>0 else P,tris=4200);taza(x-.5,.7575,z+s*.55,'azul' if k%2 else 'barro',k)
    hojas(x-.42,.7575,z+s*.78,.2*k,3)
mueble('stationery_supplies',3-.62,.7575+.07,2.95,0,partes=['stationery_supplies_pencilcup'],off=(-.095,0,0));mueble('clipboard',5.2-.38,.76,3.3,.4,tris=2500);mueble('potted_plant_04',5.85,.7575,3.1,1,tris=5000);mueble('binder_notebook',2.5,.76,3.45,.3,partes=['binder_notebook_closed'],tris=3000,off=(-.34,0,0))
# ---- visitas
caja(3.4,.014,2.5,'alfombra',-4.8,.007,3.05)
mueble('sofa_02',-4.9,0,4.42,P,1.06);mueble('modern_arm_chair_01',-6.2,0,2.95,P/2+.15,.92);mueble('modern_coffee_table_01',-4.85,.012,2.95,P/2);taza(-4.6,.405,3.05);mueble('binder_notebook',-5.05,.405,2.85,.5,partes=['binder_notebook_closed'],tris=3000,off=(-.34,0,0))
# ---- estantes
for z in(.12,1.08):mueble('steel_frame_shelves_01',X0+.27,0,z,P/2,.0885,tris=None)
o=trae('steel_frame_shelves_01');lib=[('azul',(.03,.05,.2)),('rojo',(.42,.06,.05)),('crema',(.68,.62,.5)),('gris',(.25,.26,.28)),('mosta',(.62,.4,.07)),('verde',(.07,.17,.13))]
for n,c in lib:M['l_'+n]=mat('l_'+n,c,.7)
PISOS=[.06,.50,.94,1.38]
def libros(z0,z1,y):
    z=z0
    while z<z1:
        w=random.uniform(.018,.045);h=random.uniform(.19,.29);caja(.17,h,w,'l_'+random.choice(lib)[0],X0+.25+random.uniform(-.012,.012),y+h/2,z+w/2,0,'B',.003);caja(.16,h-.012,w-.007,'papel',X0+.247,y+h/2+.0015,z+w/2,0,'B');z+=w+.0015
S['pisos']=PISOS
# ---- barra de café
caja(2.3,.04,.56,'nogal',-1.35,.9,4.7,bev=.006,n='mesa');caja(2.24,.8,.5,'acento',-1.35,.48,4.72);caja(2.16,.08,.44,'negro',-1.35,.04,4.74)
for i in range(4):caja(.545,.74,.02,'acento',-1.35-.835+i*.557,.49,4.465,bev=.004);caja(.12,.012,.02,'acero',-1.35-.835+i*.557,.82,4.447,bev=.004)
# cafetera de espresso
f=F(-1.75,4.72,P,.92);caja(.5,.09,.42,'negro',0,.05,0,0,'B',.012,padre=f);caja(.48,.3,.2,'acero',0,.24,-.1,0,'B',.02,padre=f);caja(.5,.1,.42,'acero',0,.42,0,0,'B',.02,padre=f);caja(.42,.012,.17,'negro',0,.101,.1,0,'B',.003,padre=f)
for s in(-.12,.12):tubo(.034,.034,.05,'acero',s,.345,.1,20,padre=f);caja(.024,.022,.13,'negro',s,.325,.2,0,'B',.006,padre=f);tubo(.022,.022,.02,'negro',s,.3+.12,.222,16,padre=f,rx=P/2)
mueble('vintage_electric_kettle',-.9,.92,4.72,.7,tris=6000);
for i in range(3):taza(-1.28+i*.1,.92,4.78-(i%2)*.09,'barro',i)
for i in range(2):taza(-1.9+i*.13,.92+.47,4.7,'barro',i)
mueble('cardboard_box_01',-.05+.02,0,4.72,.25,tris=4500) if False else None
mueble('cardboard_box_01',-2.85,0,4.66,.2,1.05,tris=4500);mueble('cardboard_box_01',-2.83,.355,4.68,-.25,.85,tris=4500)
# ---- puerta
caja(1.09,.06,.09,'negro',.95,2.14,Z1-.03,bev=.005);
for s in(-1,1):caja(.06,2.12,.09,'negro',.95+s*.515,1.06,Z1-.03,bev=.005)
caja(.97,2.1,.045,'roble',.95,1.06,Z1-.02,bev=.004,n='puerta');cil(.011,.12,'acero',.6,1.02,Z1-.1,grupo='B',seg=16);cil(.013,.06,'acero',.55,1.02,Z1-.07,'Z',16,grupo='B');cil(.027,.01,'acero',.55,1.02,Z1-.046,'Z',20,grupo='B')
caja(.08,.12,.012,'blanco',1.72,1.2,Z1-.006,0,'B',.004);caja(.035,.06,.014,'blanco',1.72,1.2,Z1-.013,0,'B',.004,n='apagador')
mueble('fire_alarm',2.2,1.35,Z1,P,tris=1500)
for x,z,g in[(-6.99,-1.1,P/2),(2.6,4.99,P),(-3.2,4.99,P)]:caja(.08,.12,.01,'blanco',x,.32,z,g,'B',.004)
mueble('wall_clock',2.7,2.12,Z1-.002,P,1.15,tris=2600)
# ---- carteles
for n,x,y,z,g,w,h in[('cartel0',X0+.02,1.72,-2.4,P/2,1.5,1.0),('cartel1',-4.9,1.75,Z1-.02,P,.75,1.05),('cartel2',4.7,1.7,Z1-.02,P,.6,.84)]:
    d=.018
    for s in(-1,1):
        caja(w+.05,.025,.03,'negro',x,y+s*(h/2+.012),z,g,'B',.003);c,q=math.cos(g),math.sin(g);caja(.025,h+.05,.03,'negro',x+s*c*(w/2+.012),y,z-s*q*(w/2+.012),g,'B',.003)
    o=muro(w,h,'vivo2',x+math.sin(g)*.004,y,z+math.cos(g)*.004,g);o.name=n;o['g']='B'
# ---- plantas
def maceta(x,z,e=1,m='blanco'):torno([(0,0),(.17,0),(.2,.05),(.225,.38),(.205,.38),(.19,.31),(0,.31)],m,x,0,z,36);tubo(.195,.195,.01,'cafe',x,.32,z,24)
def arbol(x,z,g,v,off,e,tris):mueble('pachira_aquatica_01',x,.31,z,g,e,partes=[f'pachira_aquatica_01_bark_{v}',f'pachira_aquatica_01_leaves_{v}'],off=off,tris=tris);maceta(x,z)
arbol(-6.45,-4.4,.4,'d',(-4.05,0,0),1.05,16000);arbol(1.42,-4.42,2.2,'d',(-4.05,0,0),1,16000);arbol(6.5,4.45,1,'c',(-2.03,0,0),1.25,12000);arbol(6.5,.35-.0,2.6,'c',(-2.03,0,0),1.1,12000)
mueble('potted_plant_02',-6.55,0,2.02+.05,0,.9,tris=17000)
# ---- bolsa de café (se usa en las juntas y en el estante)
def bolsa(nom):
    vs=[];nx,ny=10,14;W,H,D=.13,.24,.075
    for j in range(ny+1):
        t=j/ny;d=D/2*(1-max(0,(t-.62)/.38)**1.4)*(1+.10*math.sin(t*P));w=W/2*(1-.03*math.sin(t*P))
        if t>.9:d=.003
        anillo=[]
        for i in range(nx+1):
            u=-1+2*i/nx;anillo.append((u*w,-d*(1+.16*(1-u*u)*math.sin(min(1,t*1.4)*P)),t*H))
        for i in range(1,4):
            u=i/4;anillo.append((w-(.012 if i==2 else .004)*(0.3+t),-d+2*d*u,t*H))
        for i in range(nx+1):
            u=1-2*i/nx;anillo.append((u*w,d*(1+.16*(1-u*u)*math.sin(min(1,t*1.4)*P)),t*H))
        for i in range(1,4):
            u=i/4;anillo.append((-w+(.012 if i==2 else .004)*(0.3+t),d-2*d*u,t*H))
        vs+=anillo
    n=len(anillo);fs=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(ny) for i in range(n)]+[tuple(range(n-1,-1,-1))]
    o=nuevo(nom,vs,fs);me=o.data;uv=me.uv_layers.new(name='UVMap').data
    for p in me.polygons:
        p.use_smooth=len(p.vertices)==4;fr=p.normal.y<0
        for li in p.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co;uv[li].uv=((v.x/W+.5)*.5+(0 if fr else .5) if abs(p.normal.y)>.45 else .98,v.z/H)
    o.data.materials.append(M['vivo2']);return o
def libre_en(x):pass
random.seed(3)
for b,z in enumerate((.12,1.08)):
    for i,y in enumerate(PISOS):
        t=(b*2+i)%4
        if t in(0,2):libros(z-.38,z+(.36 if t==0 else .1),y)
        elif t==1:
            for k in range(4):
                o=bolsa(f'bolsa{k%3}_e');o.matrix_world=Matrix.Translation((X0+.27,-(z-.27+k*.17),y))@Matrix.Rotation(P/2+random.uniform(-.15,.15),4,'Z');o['g']='B'
        else:mueble('ceramic_vase_03',X0+.27,y,z-.2,0,.75,tris=1500);mueble('potted_plant_04',X0+.27,y,z+.12,1,1,tris=5000)
for k in range(4):
    o=bolsa(f'bolsa{k%3}_e');o.matrix_world=Matrix.Translation((-.62+k*.135,-4.76,.92))@Matrix.Rotation(P+random.uniform(-.1,.1),4,'Z');o['g']='B'
o=bolsa('BOLSA');o.location=(0,0,-5);o['g']='C'
# ---- telón de la ciudad (solo se ve, no ilumina)
m=bpy.data.materials.new('fondo');m.use_nodes=True;n=m.node_tree;n.nodes.clear();e=n.nodes.new('ShaderNodeEmission');t=n.nodes.new('ShaderNodeTexImage');t.image=img('ph/fondo.jpg');u=n.nodes.new('ShaderNodeOutputMaterial');n.links.new(t.outputs[0],e.inputs[0]);e.inputs[1].default_value=2.2;n.links.new(e.outputs[0],u.inputs[0])
R=40;vs=[];uvs=[];k=48
for i in range(k+1):
    a=math.radians(-105+210*i/k)
    for j,el in enumerate((-15,27)):vs.append((R*math.sin(a),R*math.cos(a),1.6+R*math.tan(math.radians(el))));uvs.append((i/k,j))
o=nuevo('fondo',vs,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(k)]);l=o.data.uv_layers.new(name='UVMap').data
for p in o.data.polygons:
    for li in p.loop_indices:l[li].uv=uvs[o.data.loops[li].vertex_index]
o.data.materials.append(m);o['g']='F';o.visible_diffuse=False;o.visible_shadow=False;o.visible_transmission=False
# ---- cielo, sol
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;N=w.node_tree.nodes;L=w.node_tree.links
e=N.new('ShaderNodeTexEnvironment');e.image=img('ph/city.hdr');mp=N.new('ShaderNodeMapping');tc=N.new('ShaderNodeTexCoord');L.new(tc.outputs[0],mp.inputs[0]);L.new(mp.outputs[0],e.inputs[0]);L.new(e.outputs[0],N['Background'].inputs[0])
mp.inputs['Rotation'].default_value[2]=float(os.environ.get('ROT','2.09'));N['Background'].inputs[1].default_value=3.2
s=bpy.data.lights.new('sol','SUN');s.energy=9;s.angle=.01;s.color=(1,.86,.68);o=bpy.data.objects.new('sol',s);C.objects.link(o)
o.rotation_euler=Vector((5.5,-11,-7.5)).to_track_quat('-Z','Y').to_euler()
a=bpy.data.lights.new('portal','AREA');a.shape='RECTANGLE';a.size=14;a.size_y=2.1;a.cycles.is_portal=True;o=bpy.data.objects.new('portal',a);C.objects.link(o);o.matrix_world=Matrix.Translation((0,5.25,1.6))@Matrix.Rotation(-P/2,4,'X')
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.max_bounces=7;S.cycles.diffuse_bounces=6;S.cycles.use_denoising=True;S.view_settings.view_transform='AgX'
bpy.ops.file.pack_all() if False else None
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('ofi.blend'))
t=0
for o in C.objects:
    if o.type=='MESH':t+=sum(len(p.vertices)-2 for p in o.data.polygons)
print('@@ tris',t,'objs',len(C.objects))
