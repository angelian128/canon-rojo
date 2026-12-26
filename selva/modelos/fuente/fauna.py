# Fauna pequeña: aves posadas y en vuelo, mono, pez, rana, tortuga y mariposa. Color por vértice.
# UV.x = cuánto aletea o se mueve (con signo = lado), UV.y = fase de la parte. Eje: +Z adelante en Godot
import bpy,numpy as np,sys,math
r=np.random.default_rng(3); Q=float(sys.argv[-1]) # Q: 1 detalle completo, 0.5 ligero
bpy.ops.wm.read_factory_settings(use_empty=True)
class M:
    def __init__(s): s.v=[];s.f=[];s.c=[];s.u=[]
    def mete(s,v,f,c,u):
        o=len(s.v); s.v+=[tuple(x) for x in v]; s.f+=[tuple(o+i for i in q) for q in f]; s.c+=[tuple(x) for x in c]; s.u+=[tuple(x) for x in u]
def curva(P,n):
    P=np.array(P,float); t=np.linspace(0,len(P)-1,n); i=np.clip(t.astype(int),0,len(P)-2); k=(t-i)[:,None]
    g=lambda j:P[np.clip(j,0,len(P)-1)]; a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
    return .5*((2*b)+(-a+c)*k+(2*a-5*b+4*c-d)*k**2+(-a+3*b-3*c+d)*k**3)
def tubo(m,P,R,col,n=18,l=12,u=(0,0),ru=.10):
    # P: puntos x,y(alto),z(frente); R: (ancho, alto) por punto; col: lista de colores a lo largo o función(p,normal)
    n=max(3,round(n*Q)) if n>3 else n; l=max(4,round(l*max(Q,.6)))
    C=curva([list(p)+list(np.atleast_1d(q)*np.ones(2)) for p,q in zip(P,R)],n); p=C[:,:3]; q=np.maximum(C[:,3:],.0004)
    V=[];K=[];U=[]
    for i in range(n):
        d=p[min(i+1,n-1)]-p[max(i-1,0)]; d/=np.linalg.norm(d)+1e-9; e=np.array([1.,0,0]) if abs(d[0])<.93 else np.array([0,0,1.]); x=e-d*d.dot(e); x/=np.linalg.norm(x)+1e-9; y=np.cross(d,x)
        for k in range(l):
            a=2*math.pi*k/l; no=x*math.cos(a)+y*math.sin(a); w=p[i]+x*math.cos(a)*q[i,0]+y*math.sin(a)*q[i,1]; V.append(w)
            c=np.array(col(w,no,i/(n-1)) if callable(col) else curva(col,n)[i] if len(col)>1 else col[0]); K.append(np.clip(c*(1+ru*(r.random()-.5)*2),0,1)); U.append(u if not callable(u) else u(w,i/(n-1)))
    F=[(i*l+k,i*l+(k+1)%l,(i+1)*l+(k+1)%l,(i+1)*l+k) for i in range(n-1) for k in range(l)]+[tuple(range(l-1,-1,-1)),tuple((n-1)*l+k for k in range(l))]
    m.mete(V,F,K,U)
def ojo(m,x,y,z,t,c=(.01,.01,.01),aro=None):
    for s in(-1,1):
        if aro: tubo(m,[(s*(x-t*.5),y,z),(s*(x+t*.12),y,z)],[t*1.7,t*1.5],[aro],2,10)
        tubo(m,[(s*(x-t),y,z),(s*x,y,z),(s*(x+t*.5),y,z)],[t,t,t*.3],[c],5,8,ru=0)
def ala(m,largo,cuerda,cols,y=.0,z=.03,puntas=5):
    # ala extendida con plumas separadas en la punta
    for s in(-1,1):
        n=13; V=[];K=[];U=[];F=[]
        for i in range(n):
            t=i/(n-1); x=t*largo; ad=z+.10*largo*math.sin(t*2.4)-.12*largo*t*t; an=cuerda*(1-.35*t**2)*(1.0 if t<.97 else .8)
            for k in range(5):
                q=k/4; de=.16*cuerda*abs(math.sin(t*math.pi*puntas*1.6))*q if t>.25 else 0
                V.append((s*(x+.02),y+.045*cuerda*math.sin(q*math.pi)+.02*t,ad-an*q+de)); c=curva(cols,9)[int(q*8*.98)] if t<.75 else np.array(cols[-1])*(1.0 if q>.2 else 1.1)
                K.append(np.clip(np.array(c)*(1+.22*(r.random()-.5)),0,1)); U.append((s*t,0))
        F=[(i*5+k,(i+1)*5+k,(i+1)*5+k+1,i*5+k+1) for i in range(n-1) for k in range(4)]; m.mete(V,F,K,U)
        for j in range(puntas): # plumas primarias
            a=-.15-.32*j; x0=largo*(.93-.05*j); z0=z-.02*largo-cuerda*.12*j; L=cuerda*(.62-.05*j); d=np.array([math.cos(a),0,math.sin(a)]); w=np.array([-d[2],0,d[0]])*cuerda*.075
            b=np.array([x0,y+.03,z0]); V=[b-w,b+w,b+d*L*.6+w*.9,b+d*L,b+d*L*.6-w*.9]; m.mete([(s*q[0],q[1],q[2]) for q in V],[(0,1,2,3,4)],[np.array(cols[-1])*.85]*5,[(s*min(1.0,q[0]/largo),0) for q in V])
def cola(m,L,an,col,y=0,z=-.1,n=3,baja=-.1):
    for j in range(n):
        x=(j-(n-1)/2)*an*.7; g=L*(1-.18*abs(j-(n-1)/2)); V=[(x-an*.4,y,z),(x+an*.4,y,z),(x*1.7+an*.45,y+baja*g*.7,z-g*.7),(x*1.8,y+baja*g,z-g),(x*1.7-an*.45,y+baja*g*.7,z-g*.7)]
        m.mete(V,[(0,1,2,3,4)],[np.array(col[j%len(col)])*(.8+.3*r.random())]*5,[(0,.3)]*5)
def ave(m,cuerpo,cabeza,pico,tam,vuela,pata,cuello=None,panza=None,ojoaro=None):
    pz=panza if panza is not None else cuerpo; inc=0 if vuela else .62 # posada: el cuerpo se levanta
    g=lambda z,y:(0,(y*math.cos(inc)+z*math.sin(inc))*tam,(z*math.cos(inc)-y*math.sin(inc))*tam)
    co=lambda p,n,t:np.array(pz)*(.95) if n[1]*math.cos(inc)+n[2]*-math.sin(inc)*0<-.25 or (not vuela and n[2]>.45) else np.array(cuerpo)*(.85+.3*r.random())
    tubo(m,[g(-.17,.0),g(-.10,0),g(.0,-.005),g(.09,.0),g(.15,.02)],[(.012*tam,.012*tam),(.05*tam,.045*tam),(.068*tam,.066*tam),(.056*tam,.06*tam),(.03*tam,.035*tam)],co,16,12)
    if cuello: K=[g(.13,.01)]+[(0,a*tam,b*tam) for a,b in cuello[0]]; tubo(m,K,[q*tam for q in cuello[1]],[cuerpo],20,8); h=np.array(K[-1])
    else: h=np.array(g(.15,.045 if vuela else .07)); tubo(m,[g(.10,.012),tuple(h)],[(.05*tam,.052*tam),(.038*tam,.04*tam)],[cuerpo,cabeza],6,12)
    tubo(m,[h+np.array([0,.0,-.042])*tam,h+np.array([0,.012,-.02])*tam,h+np.array([0,.014,.01])*tam,h+np.array([0,.004,.038])*tam,h+np.array([0,-.002,.05])*tam],[q*tam for q in(.006,.034,.042,.030,.012)],[cabeza],12,12)
    pico(m,h,tam); ojo(m,.033*tam,h[1]+.016*tam,h[2]+.018*tam,.0065*tam,aro=ojoaro)
    if pata:
        for s in(-1,1): b=np.array(g(-.03,-.05)); b[0]=s*.028*tam; tubo(m,[b,(b[0],b[1]-pata*tam*.5,b[2]+.01*tam),(b[0],b[1]-pata*tam,b[2])],[.011*tam,.0055*tam,.0055*tam],[(.16,.14,.12)],8,6); tubo(m,[(b[0],b[1]-pata*tam,b[2]-.03*tam),(b[0],b[1]-pata*tam-.002,b[2]+.045*tam)],[(.010*tam,.004*tam),(.014*tam,.003*tam)],[(.16,.14,.12)],3,6)
    return g,h
def plegada(m,g,tam,cols,L=.27):
    for s in(-1,1): # ala cerrada
        a=[g(.10,.028),g(.02,.022),g(-.10,.012),g(-.10-L*.55,-.0)]; P=[(s*(.050 if i<2 else .042-.012*i)*tam,p[1],p[2]) for i,p in enumerate(a)]
        tubo(m,P,[(.012*tam,.030*tam),(.020*tam,.050*tam),(.014*tam,.036*tam),(.003*tam,.007*tam)],cols,16,8,u=(0,0))
def pguaca(m,h,t): 
    tubo(m,[h+np.array(p)*t for p in((0,.010,.034),(0,.012,.058),(0,-.006,.076),(0,-.034,.074))],[.022*t,.020*t,.012*t,.002*t],[(.86,.82,.72),(.80,.74,.62),(.14,.12,.11)],10,10); tubo(m,[h+np.array(p)*t for p in((0,-.012,.034),(0,-.022,.050),(0,-.024,.058))],[.014*t,.010*t,.003*t],[(.09,.08,.08)],6,8)
def ptucan(m,h,t):
    tubo(m,[h+np.array(p)*t for p in((0,.004,.034),(0,.014,.09),(0,.010,.15),(0,-.012,.195),(0,-.030,.200))],[(.018*t,.026*t),(.017*t,.028*t),(.014*t,.023*t),(.008*t,.013*t),(.002*t,.003*t)],[(.95,.62,.06),(.97,.46,.03),(.93,.30,.03),(.05,.03,.03)],16,10)
def plargo(L,c,g=.008): return lambda m,h,t:tubo(m,[h+np.array([0,-.002,.036])*t,h+np.array([0,-.010,.036+L*.6])*t,h+np.array([0,-.016,.036+L])*t],[g*t,g*.7*t,.001],[c],8,8)
def pzopi(m,h,t): tubo(m,[h+np.array(p)*t for p in((0,0,.034),(0,.0,.062),(0,-.014,.078))],[.012*t,.010*t,.002*t],[(.30,.26,.24),(.75,.70,.62)],8,8)
R=(.62,.035,.02); AZ=(.03,.13,.48); AM=(.86,.52,.03); VE=(.05,.32,.09); NE=(.022,.022,.026); BL=(.86,.86,.82); GR=(.42,.46,.50)
O={}
m=O['guacamaya']=M(); g,h=ave(m,R,R,pguaca,1.35,False,.05,ojoaro=(.9,.86,.8)); plegada(m,g,1.35,[R,AM,AZ,AZ],.3); b=g(-.15,0); cola(m,.62,.036,[R,AZ,R],b[1],b[2]+.02,3,-1.15)
m=O['guacamaya_v']=M(); g,h=ave(m,R,R,pguaca,1.35,True,0,ojoaro=(.9,.86,.8)); ala(m,.60,.23,[R,R,AM,AZ,AZ],0,.10); cola(m,.62,.04,[R,AZ,R],0,-.18)
m=O['guacamaya2_v']=M(); g,h=ave(m,AZ,AZ,pguaca,1.35,True,0,panza=AM,ojoaro=(.9,.88,.84)); ala(m,.60,.23,[AZ,AZ,(.03,.2,.55),(.02,.08,.35)],0,.10); cola(m,.62,.04,[AZ,(.03,.2,.55),AZ],0,-.18)
m=O['tucan']=M(); g,h=ave(m,NE,NE,ptucan,1.25,False,.05,panza=(.88,.80,.50),ojoaro=(.10,.42,.85)); plegada(m,g,1.25,[NE,NE,NE],.2); b=g(-.15,0); cola(m,.22,.05,[NE,NE],b[1],b[2]+.02,3,-1.0)
m=O['tucan_v']=M(); g,h=ave(m,NE,NE,ptucan,1.25,True,0,panza=(.88,.80,.50),ojoaro=(.10,.42,.85)); ala(m,.36,.20,[NE,NE,NE],0,.09); cola(m,.22,.055,[NE],0,-.18)
m=O['garza']=M(); g,h=ave(m,BL,BL,plargo(.13,(.88,.62,.10)),1.9,False,.30,([(.16,.10),(.21,.055),(.27,.07),(.33,.10)],[.030,.022,.017,.016,.017])); plegada(m,g,1.9,[BL,BL,GR],.16)
m=O['garza_v']=M(); g,h=ave(m,BL,BL,plargo(.13,(.88,.62,.10)),1.9,True,0,([(.0,.17),(-.02,.20),(.02,.22)],[.030,.024,.02,.017])); ala(m,.95,.36,[BL,BL,(.7,.72,.74)],0,.14)
[tubo(m,[(s*.03,-.02,-.2),(s*.03,-.05,-.75)],[.012,.008],[(.12,.11,.10)],6,6) for s in(-1,1)]
m=O['zopilote_v']=M(); g,h=ave(m,NE,(.16,.14,.14),pzopi,1.9,True,0); ala(m,.86,.40,[NE,(.05,.045,.045),(.12,.115,.11)],0,.14,6); cola(m,.24,.09,[NE],0,-.26)
# mono araña: sentado en la rama, brazos largos y cola enroscada
m=O['mono']=M(); P=(.052,.036,.028); C=(.40,.27,.19); D=(.075,.05,.036)
def pelo(p,n,t): return np.array(C if n[2]>.72 and p[1]<.40 and abs(p[0])<.05 else P)*(.75+.7*r.random())
tubo(m,[(0,.03,-.05),(0,.10,-.03),(0,.22,.0),(0,.33,.03),(0,.40,.045)],[(.05,.06),(.088,.09),(.078,.075),(.082,.066),(.036,.036)],pelo,18,14,u=lambda p,t:(0,.2*t))
tubo(m,[(0,.385,.0),(0,.43,.02),(0,.475,.045),(0,.47,.085),(0,.445,.118),(0,.43,.13)],[(.03,.03),(.060,.058),(.064,.062),(.052,.050),(.030,.026),(.008,.008)],lambda p,n,t:np.array(C)*(.9+.2*r.random()) if p[2]>.094 and p[1]<.50 else np.array(P)*(.75+.7*r.random()),16,14,u=(0,.25)); ojo(m,.021,.468,.127,.008,aro=(.52,.38,.28))
for s in(-1,1):
    tubo(m,[(s*.062,.465,.03),(s*.082,.468,.022)],[.018,.012],[C],4,8,u=(0,.25))
    tubo(m,[(s*.07,.345,.03),(s*.13,.26,.09),(s*.115,.13,.17),(s*.085,.015,.15)],[.030,.022,.016,.013],pelo,14,8,u=lambda p,t:(0,.2*(1-t))); tubo(m,[(s*.085,.018,.145),(s*.08,-.02,.165),(s*.08,-.05,.15)],[.014,.013,.004],[D],6,6)
    tubo(m,[(s*.05,.07,-.02),(s*.12,.17,.11),(s*.115,.07,.14),(s*.10,.005,.12)],[.044,.032,.020,.015],pelo,14,8); tubo(m,[(s*.10,.01,.10),(s*.10,-.005,.17),(s*.10,-.035,.185)],[.016,.014,.004],[D],6,6)
tubo(m,[(0,.06,-.09),(0,.0,-.20),(0,-.18,-.27),(0,-.36,-.24),(0,-.43,-.15),(0,-.37,-.09),(0,-.31,-.13)],[.022,.018,.015,.013,.012,.010,.005],pelo,30,8,u=lambda p,t:(0,t))
# pez (arawana)
m=O['pez']=M(); tubo(m,[(0,0,.25),(0,.004,.20),(0,.0,.08),(0,-.002,-.08),(0,.0,-.2),(0,.0,-.26)],[(.004,.008),(.018,.036),(.030,.062),(.026,.055),(.010,.022),(.004,.012)],lambda p,n,t:np.array((.10,.13,.09) if n[1]>.45 else (.50,.46,.30))*(.7+.6*r.random()),18,12,u=lambda p,t:(t*t,0))
for V in([(0,.0,-.23),(0,.075,-.36),(0,.0,-.32),(0,-.075,-.36)],[(0,.05,-.06),(0,.095,-.17),(0,.03,-.20)],[(0,-.05,-.06),(0,-.095,-.17),(0,-.03,-.20)]): m.mete(V,[tuple(range(len(V)))],[(.42,.16,.06)]*len(V),[(1 if v[2]<-.2 else .5,0) for v in V])
ojo(m,.016,.012,.195,.006,aro=(.8,.6,.2))
# rana
m=O['rana']=M(); V1=(.05,.36,.06); tubo(m,[(0,.02,-.05),(0,.030,-.025),(0,.036,.01),(0,.034,.04),(0,.026,.058)],[(.010,.010),(.028,.020),(.032,.024),(.026,.018),(.006,.005)],lambda p,n,t:np.array((.75,.72,.45) if n[1]<-.3 else V1)*(.75+.5*r.random()),14,12,u=lambda p,t:(0,t))
for s in(-1,1):
    tubo(m,[(s*.018,.050,.032),(s*.024,.056,.034)],[.011,.006],[(.75,.12,.03)],5,8); tubo(m,[(s*.02,.03,-.02),(s*.052,.040,-.005),(s*.040,.008,-.03),(s*.048,.003,.02)],[.013,.010,.006,.004],[V1,V1,(.8,.35,.03)],12,6); tubo(m,[(s*.022,.028,.03),(s*.040,.018,.036),(s*.036,.002,.046)],[.007,.005,.004],[V1,(.8,.35,.03)],8,6)
# tortuga
m=O['tortuga']=M(); CA=(.17,.13,.07); PI=(.16,.20,.10)
def cap(p,n,t): a=math.atan2(p[0],p[2]+.0); q=math.hypot(p[0],p[2]); l=min(abs(math.sin(a*4)),1)*(q>.07)+(q<=.07); return np.array(CA)*(.45+.9*min(1,l*3)*(.7+.3*abs(math.sin(q*42))))+np.array([.05,.03,0])*(p[1]>.15)
tubo(m,[(0,.10,-.20),(0,.12,-.17),(0,.135,-.07),(0,.135,.05),(0,.12,.15),(0,.10,.18)],[(.01,.01),(.10,.045),(.152,.082),(.148,.080),(.09,.045),(.01,.01)],cap,20,22,ru=.05)
tubo(m,[(0,.10,.14),(0,.13,.20),(0,.165,.245),(0,.168,.285),(0,.155,.31)],[.030,.024,.029,.026,.008],[PI,(.25,.29,.12),PI],14,10,u=(0,.4)); ojo(m,.024,.178,.285,.005)
for s in(-1,1):
    for z,q in((.10,1),(-.12,-1)): tubo(m,[(s*.09,.09,z),(s*.17,.06,z+.02*q),(s*.18,.012,z+.03*q),(s*.18,.004,z+.055*q)],[.036,.030,.026,.018],[PI],10,8,u=(s*.4,1 if s*q>0 else 0))
# mariposa: se tiñe en el juego
m=O['mariposa']=M(); tubo(m,[(0,0,-.022),(0,.001,0),(0,0,.018)],[.0015,.003,.0015],[(.03,.03,.03)],5,6)
for s in(-1,1):
    for pts in([(0,.018),(.030,.046),(.052,.040),(.048,.012),(0,0)],[(0,0),(.040,.004),(.036,-.030),(.016,-.038),(0,-.012)]):
        q=np.array(pts); ce=q.mean(0); V=[(s*a*.4+s*ce[0]*.6,0,b*.4+ce[1]*.6) for a,b in q]+[(s*a,0,b) for a,b in q]; n=len(q)
        m.mete(V,[tuple(range(n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],[(1,1,1)]*n+[(.04,.04,.05) if a>.02 else(.5,.5,.5) for a,b in q],[(s*abs(v[0])/.05,0) for v in V])
for n,m in O.items():
    me=bpy.data.meshes.new(n); me.from_pydata([(x,-z,y) for x,y,z in m.v],[],m.f); ca=me.color_attributes.new('Color','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',np.c_[np.array(m.c),np.ones(len(m.c))].astype(np.float32).ravel())
    me.color_attributes.active_color=ca
    l=me.uv_layers.new(name='UVMap'); vi=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',vi); u=np.array(m.u,np.float32)[vi]; u[:,1]=1-u[:,1]; l.data.foreach_set('uv',u.ravel())
    for p in me.polygons: p.use_smooth=True
    ob=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(ob)
    import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free(); print(n,len(me.vertices),len(me.polygons))
bpy.ops.export_scene.gltf(filepath=sys.argv[-2],export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_normals=True)
