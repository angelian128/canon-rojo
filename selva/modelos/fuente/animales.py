# Genera los animales con Bob: normales y mutantes
import subprocess
def quad(name, h, body, legs_r, neck, head, tail, extra="", parts="", graze=True, vox=0.021, col="#a08050", rig_extra="", runstyle=1, paw=(0.052,0.07,0.035)):
    k = h/0.72
    lx = legs_r["x"]
    J = dict(arm=(lx,-0.302*k,0.490*k), forearm=(lx,-0.245*k,0.331*k), hand=(lx,-0.266*k,0.144*k), thigh=(lx,0.288*k,0.533*k), shin=(lx,0.216*k,0.331*k), foot=(lx,0.346*k,0.173*k))
    f = lambda p: "("+",".join(f"{v:.4f}" for v in p)+")"
    ov = ", ".join(f"{a}_l={f(p)}" for a,p in J.items())
    a, b, c = legs_r["r"]
    A, B, C = legs_r["back"]
    s = f'''clips("idle","walk","run",attack=0.9,die=1.1,eat=4)
render(size=(700,520), spp=24)
rig = skeleton("quadruped", {h}, {ov}{rig_extra})
smooth(70)
def both(m) = m | mirror(x)
w = 2*pi*t
other = clip=="attack" or clip=="die" or clip=="eat"
p = cycle(rig,"idle") if other else cycle(rig,clip,style={runstyle})
hit = keys(t,[(0,0),(0.22,-0.5),(0.42,1),(0.9,0)])
p = pose(p, move=(0,-{0.32*k:.3f}*hit,{0.10*k:.3f}*max(hit,0)), chest=(10*hit), neck=(14*hit), head=(-12*hit), arm_l=(48*max(hit,0)), arm_r=(26*max(hit,0)), forearm_l=(-10*max(hit,0)), thigh_l=(-24*max(hit,0)), thigh_r=(-20*max(hit,0))) if clip=="attack" else p
dk = keys(t,[(0,0),(0.6,1,"in"),(1.1,1)])
p = pose(rig, hips=(0,88*dk,0), move=(0,0,-{0.40*h:.3f}*dk), arm_l=(18*dk), arm_r=(30*dk), thigh_l=(-14*dk), thigh_r=(-26*dk), neck=(-16*dk)) if clip=="die" else p
g = keys(t,[(0,0),(0.8,1),(3.2,1),(4,0)])
p = pose(p, neck=(-{58 if graze else 22}*g), head=(-{22 if graze else 14}*g+4*sin(w*2)*g)) if clip=="eat" else p
_torso = tube(spline([{",".join(f(q[0]) for q in body)}],3), {[round(x,4) for x in interp([q[1] for q in body],3)]}, segs=24)
_neck = tube(spline([{",".join(f(q[0]) for q in neck)}],3), {[round(x,4) for x in interp([q[1] for q in neck],3)]}, segs=20)
_front = tube([{f((lx*.75,-0.30*k,0.56*k))},{f(J["arm"])},{f(J["forearm"])},{f(J["hand"])},{f((lx,-0.275*k,0.045*k))}], [{a*1.25:.4f},{a:.4f},{b:.4f},{c:.4f},{c*1.05:.4f}], segs=16)
_back = tube([{f((lx*.7,0.27*k,0.56*k))},{f(J["thigh"])},{f(J["shin"])},{f(J["foot"])},{f((lx,0.300*k,0.045*k))}], [{A*1.1:.4f},{A:.4f},{B:.4f},{C:.4f},{C*1.05:.4f}], segs=16)
_paw = sphere(1,segs=16,rings=12) | scale({paw[0]},{paw[1]},{paw[2]})
_tail = tube(spline([{",".join(f(q[0]) for q in tail)}],3), {[round(x,4) for x in interp([q[1] for q in tail],3)]}, segs=12)
{head}
_all = join(_torso, _neck, both(_front), both(_back), both(_paw | move({lx},-{0.300*k:.4f},{paw[2]})), both(_paw | move({lx},{0.278*k:.4f},{paw[2]})), _tail, _head) | remesh({vox}) | subsurf(1)
cuerpo = _all | bind(p) | smooth(120) | mat("cuerpo", color="{col}", roughness=0.85)
{parts}
{extra}
light("area", at=(-2.5,-3,3.6), look=(0,0,0.5), power=260, size=1.6)
light("area", at=(3,1.5,2.5), look=(0,0,0.5), power=120, size=1.2)
world(top="#8fb2cc", horizon="#e9e6dc", bottom="#a8a598")
camera((-2.2,-1.9,1.1), (0,0,{h*.7:.2f}), fov=42)
'''
    open(f"w/{name}.pipe","w").write(s)
def interp(r, n):
    out=[]
    for i in range(len(r)-1): out += [r[i]+(r[i+1]-r[i])*j/n for j in range(n)]
    return out+[r[-1]]

def eyes(x,y,z,r,col="#0a0806",rough=0.05,em=False): return f'ojos = both(sphere({r},segs=14,rings=10,at=({x},{y},{z}))) | bind(p,"head") | mat("{"ojo_brilla" if em else "ojo"}", color="{col}", roughness={rough})'
def feline(k, jaw=1.0):
    h=lambda *v: "("+",".join(f"{q*k:.4f}" for q in v)+")"
    return f'''_head = join(sphere(1,segs=24,rings=18)|scale({.098*k*jaw},{.112*k},{.092*k})|move(0,{-.565*k},{.800*k}), tube([{h(0,-.60,.775)},{h(0,-.685,.762)}],[{.066*k*jaw},{.048*k*jaw}],segs=16),
  both(tube([{h(.030,-.655,.765)},{h(.026,-.700,.752)}],[{.032*k},{.026*k}],segs=12)), tube([{h(0,-.60,.735)},{h(0,-.672,.722)}],[{.045*k*jaw},{.030*k*jaw}],segs=12), both(sphere(1,segs=12,rings=8)|scale({.030*k},{.014*k},{.034*k})|move({.066*k},{-.535*k},{.885*k})))'''
fel_body=lambda k,f=1: [((0,-.40*k,.575*k),.105*k*f),((0,-.28*k,.560*k),.158*k*f),((0,-.05*k,.550*k),.150*k*f),((0,.16*k,.565*k),.132*k*f),((0,.32*k,.572*k),.135*k*f),((0,.42*k,.575*k),.085*k*f)]
fel_neck=lambda k,f=1: [((0,-.28*k,.595*k),.125*k*f),((0,-.42*k,.680*k),.108*k*f),((0,-.55*k,.780*k),.088*k*f)]
fel_tail=lambda k: [((0,.38*k,.60*k),.042*k),((0,.50*k,.555*k),.034*k),((0,.68*k,.42*k),.030*k),((0,.86*k,.36*k),.028*k),((0,1.0*k,.42*k),.022*k)]
nose=lambda k:f'nariz = sphere(1,segs=12,rings=8)|scale({.018*k},{.012*k},{.012*k})|move(0,{-.698*k},{.780*k}) | bind(p,"head") | mat("nariz", color="#1a0f0d", roughness=0.4)'
def fangs(k,l=.05): return f'dientes = both(join(cone({.009*k},0.001,{l*k})|rot(180,0,0)|move({.026*k},{-.706*k},{(.735-l/2+.01)*k}))) | bind(p,"head") | mat("hueso", color="#e6dcc0", roughness=0.4)'
def spikes(k,n,l,seed,colr,y0=-.38,y1=.40,z=.70):
    return f'cristales = join([cone({.030*k}*(0.7+0.6*rand(i,seed={seed})),0.002,{l*k}*(0.5+0.8*rand(i+50,seed={seed})),segs=5)|rot(-22+44*rand(i+9,seed={seed}),-34+68*rand(i+20,seed={seed}),0)|move({.09*k}*(rand(i+70,seed={seed})-0.5),{y0*k}+{(y1-y0)*k}*i/{n},{z*k}+{l*k*.25}) for i in range({n+1})]) | flat() | bind(p,["chest","spine","hips"]) | mat("mutacion", color="{colr}", roughness=0.25)'
legsF=lambda k,f=1: dict(x=.105*k, r=(.066*k*f,.050*k*f,.040*k*f), back=(.092*k*f,.058*k*f,.038*k*f))
paw=lambda k:(.050*k,.072*k,.034*k)

quad("jaguar",.72,fel_body(1),legsF(1),fel_neck(1),feline(1),fel_tail(1),graze=False,col="#b07a35",paw=paw(1),extra="\n".join([eyes(.050,-.652,.822,.013,"#d0a020",.1),nose(1)]))
quad("jaguar_mutante",.86,fel_body(1.19,1.08),legsF(1.19,1.15),fel_neck(1.19,1.15),feline(1.19,1.12),fel_tail(1.19),graze=False,col="#8a5a28",paw=paw(1.25),
  extra="\n".join([eyes(.060,-.776,.978,.017,"#7dff5a",.1,True),nose(1.19),fangs(1.19,.075),spikes(1.19,11,.17,3,"#48ff7a")]))
quad("alfa",1.55,fel_body(2.15,1.18),legsF(2.15,1.3),fel_neck(2.15,1.3),feline(2.15,1.2),fel_tail(2.15),graze=False,col="#1d1720",vox=.034,paw=paw(2.5),
  extra="\n".join([eyes(.108,-1.402,1.767,.032,"#ff5020",.1,True),nose(2.15),fangs(2.15,.11),spikes(2.15,16,.24,8,"#ff3a28")]))
# venado
k=1.0/.72
quad("venado",1.0,[((0,-.52,.80),.10),((0,-.40,.78),.165),((0,-.05,.78),.170),((0,.25,.80),.160),((0,.46,.81),.150),((0,.58,.80),.075)],
  dict(x=.105,r=(.070,.040,.026),back=(.115,.056,.028)),[((0,-.38,.84),.135),((0,-.50,.96),.095),((0,-.60,1.07),.070)],
  '''_head = join(sphere(1,segs=20,rings=14)|scale(.066,.088,.072)|move(0,-.625,1.115), tube([(0,-.655,1.10),(0,-.79,1.055),(0,-.83,1.04)],[.058,.040,.032],segs=14), both(sphere(1,segs=14,rings=10)|scale(.034,.018,.080)|rot(0,58,0)|move(.105,-.575,1.165)))''',
  [((0,.55,.84),.035),((0,.62,.80),.040),((0,.66,.70),.020)],col="#8a5a30",vox=.018,paw=(.030,.044,.034),
  extra="\n".join([eyes(.056,-.670,1.132,.013),'''_c = [tube([a,b],[r,q],segs=7) for a,b,r,q in [((.030,-.60,1.17),(.075,-.545,1.28),.016,.014),((.075,-.545,1.28),(.150,-.55,1.40),.014,.011),((.150,-.55,1.40),(.165,-.62,1.53),.011,.004),((.075,-.545,1.28),(.085,-.66,1.37),.011,.004),((.150,-.55,1.40),(.225,-.52,1.49),.010,.004)]]
cuernos = both(join(_c)) | bind(p,"head") | mat("hueso", color="#8f7a58", roughness=0.7)
nariz = sphere(1,segs=12,rings=8)|scale(.018,.012,.014)|move(0,-.835,1.045) | bind(p,"head") | mat("nariz", color="#120c0a", roughness=0.4)''']))
# carpincho
k=.5/.72
quad("carpincho",.50,[((0,-.30,.40),.12),((0,-.18,.38),.185),((0,.05,.37),.205),((0,.22,.38),.195),((0,.33,.37),.11)],
  dict(x=.095,r=(.052,.038,.030),back=(.068,.044,.032)),[((0,-.20,.44),.150),((0,-.32,.50),.120),((0,-.40,.545),.098)],
  '''_head = join(tube([(0,-.36,.545),(0,-.45,.555),(0,-.56,.530),(0,-.595,.520)],[.092,.090,.074,.058],segs=20), both(sphere(1,segs=10,rings=8)|scale(.020,.010,.024)|move(.066,-.375,.640)))''',
  [((0,.33,.40),.03),((0,.36,.38),.02),((0,.38,.36),.01)],col="#5e4026",vox=.015,paw=(.036,.052,.026),
  extra="\n".join([eyes(.076,-.455,.602,.011),'nariz = both(sphere(.010,segs=8,rings=6,at=(.020,-.598,.545))) | bind(p,"head") | mat("nariz", color="#120c0a", roughness=0.5)']))

# caimán: esqueleto propio
def caiman(name, S, mut):
    s=f'''clips(idle=4,walk=1.4,run=0.7,attack=0.9,die=1.1)
render(size=(800,480), spp=24)
rig = skeleton([("hips",(0,.45,.24),(0,.05,.25),0),("chest",0,(0,-.45,.25),"hips"),("neck",0,(0,-.70,.26),"chest"),("head",0,(0,-1.45,.24),"neck"),("jaw",(0,-.76,.20),(0,-1.42,.17),"neck"),
 ("tail",(0,.45,.24),(0,.85,.20),"hips"),("tail2",0,(0,1.30,.15),"tail"),("tail3",0,(0,1.85,.10),"tail2"),
 ("arm_l",(.17,-.38,.23),(.36,-.36,.18),"chest"),("hand_l",0,(.38,-.44,.02),"arm_l"),("leg_l",(.17,.36,.23),(.38,.38,.18),"hips"),("foot_l",0,(.42,.30,.02),"leg_l")])
def both(m) = m | mirror(x)
smooth(60)
f = 0 if clip=="idle" else (1/1.4 if clip=="walk" else 1/0.7)
s = sin(2*pi*t*f)
c = cos(2*pi*t*f)
a = 0 if clip=="idle" or clip=="attack" or clip=="die" else 1
b = sin(2*pi*t/4)
p = pose(rig, hips=(0,0,7*s*a), chest=(0,0,-14*s*a), neck=(0,0,7*s*a), tail=(0,0,14*c*a+4*b), tail2=(0,0,18*c*a+7*b), tail3=(0,0,-20*s*a+8*b), arm_l=(0,-10*max(c,0)*a,26*s*a), arm_r=(0,10*max(-c,0)*a,26*s*a), leg_l=(0,-10*max(-c,0)*a,-26*s*a), leg_r=(0,10*max(c,0)*a,-26*s*a))
hit = keys(t,[(0,0),(0.25,1),(0.42,1),(0.52,0),(0.9,0)])
go = keys(t,[(0,0),(0.25,-0.3),(0.5,1),(0.9,0)])
p = pose(rig, move=(0,-.40*go,.05*max(go,0)), head=(26*hit), jaw=(-24*hit), tail=(0,0,30*go), tail2=(0,0,30*go)) if clip=="attack" else p
dk = keys(t,[(0,0),(0.7,1,"in"),(1.1,1)])
p = pose(rig, hips=(0,168*dk,0), move=(0,0,.06*sin(pi*dk)), jaw=(-14*dk)) if clip=="die" else p
_body = tube(spline([(0,-.78,.25),(0,-.55,.25),(0,-.25,.24),(0,.10,.24),(0,.42,.24),(0,.75,.22),(0,1.20,.165),(0,1.55,.125),(0,1.88,.10)],3), {[round(v,4) for v in interp([.125,.165,.205,.215,.180,.120,.075,.045,.012],3)]}, segs=26) | scale(1.12,1,0.86)
_keel = extrude2d([(.70,.0),(.95,.075),(1.25,.085),(1.55,.075),(1.86,.02),(1.86,-.03),(.70,-.03)],-.016,.016) | rot(90,0,90) | move(0,0,.235)
_leg = tube([(.13,-.38,.22),(.36,-.36,.17),(.385,-.41,.05)],[.075,.058,.042],segs=14)
_rear = tube([(.13,.36,.22),(.38,.38,.17),(.42,.33,.05)],[.088,.066,.046],segs=14)
_foot = join([tube([(0,0,.028),(.05*j,-.13,.016)],[.030,.010],segs=8) for j in (-1,-.3,.4,1.1)])
_top = join(tube([(0,-.66,.27),(0,-.80,.285),(0,-1.0,.262),(0,-1.25,.245),(0,-1.42,.245)],[.120,.118,.092,.072,.060],segs=22) | scale(1.15,1,1), both(sphere(.040,segs=12,rings=8,at=(.066,-.80,.385))), sphere(1,segs=12,rings=8)|scale(.050,.035,.025)|move(0,-1.43,.295)) | cut(box(1,2,1,at=(0,-1.2,-.272)))
cuerpo = join(_body,_keel|move(0,0,.0),both(_leg),both(_rear),both(_foot|move(.385,-.41,0)),both(_foot|move(.42,.33,0)),_top) | remesh(.022) | subsurf(1) | bind(p,["hips","chest","neck","head","tail","tail2","tail3","arm_l","arm_r","hand_l","hand_r","leg_l","leg_r","foot_l","foot_r"]) | smooth(120) | mat("cuerpo", color="#2f3a22", roughness=0.7)
quijada = tube([(0,-.70,.205),(0,-.95,.190),(0,-1.25,.182),(0,-1.40,.182)],[.095,.080,.060,.050],segs=20) | scale(1.15,1,0.62) | move(0,0,.072) | bind(p,"jaw") | mat("cuerpo2", color="#6b6440", roughness=0.7)
dientes = both(join([cone(.010,.001,.045,segs=6)|rot(180,0,0)|move(.098-.026*i/9+(.0),-.86-.055*i,.215) for i in range(10)])) | bind(p,"head") | mat("hueso", color="#e6dcc0", roughness=0.4)
escamas = join([cone(.030,.004,.055,segs=4)|move(sx*(.05+.06*(j%2)),-.55+.115*j,.415-.0045*abs(j-5)*abs(j-5)*(1 if j>5 else .6)) for j in range(11) for sx in (-1,1)]) | flat() | bind(p,["hips","chest","neck","tail"]) | mat("cuerpo", color="#2f3a22", roughness=0.7)
ojos = both(sphere(.022,segs=12,rings=8,at=(.094,-.815,.395))) | bind(p,"head") | mat("{'ojo_brilla' if mut else 'ojo'}", color="{'#e060ff' if mut else '#c0a020'}", roughness=0.1)
{"cristales = join([cone(.040*(0.7+0.6*rand(i,seed=5)),0.002,.24*(0.5+0.8*rand(i+50,seed=5)),segs=5)|rot(-22+44*rand(i+9,seed=5),-40+80*rand(i+20,seed=5),0)|move(.16*(rand(i+70,seed=5)-0.5),-.50+.095*i,.44) for i in range(11)]) | flat() | bind(p,['hips','chest']) | mat('mutacion', color='#c04cff', roughness=0.25)" if mut else ""}
light("area", at=(-2.5,-3,3.6), look=(0,0,0.5), power=260, size=1.6)
world(top="#8fb2cc", horizon="#e9e6dc", bottom="#a8a598")
camera((-2.6,-2.4,1.3), (0,0.1,0.2), fov=45)
'''
    open(f"w/{name}.pipe","w").write(s.replace("['hips','chest']",'["hips","chest"]').replace("mat('mutacion', color='#c04cff'",'mat("mutacion", color="#c04cff"'))
caiman("caiman",1,False); caiman("caiman_mutante",1,True)
for n in "jaguar jaguar_mutante alfa venado carpincho caiman caiman_mutante".split():
    r=subprocess.run(["./run.sh","eval",f"w/{n}.pipe","--out",f"w/{n}.glb"],capture_output=True,text=True); o=r.stdout+r.stderr
    print(n, [l for l in o.splitlines() if "error" in l or "OK" in l or "cuerpo:" in l])
