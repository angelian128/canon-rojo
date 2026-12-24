"""Rocas, cactus, chatarra y campamento. Uso: python estaticos.py salida [nombres]"""
import sys, math, random; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
OUT = sys.argv[1]; ONLY = sys.argv[2:]
JOBS = {}
def job(name, w, h, up, **k):
    def d(f): JOBS[name] = (f, w, h, up, k); return f
    return d

def boulder(seed, r, sq=.75, loc=(0,0,0), m=None, det=90, stretch=(1,1)):
    random.seed(seed); off = Vector((seed*7.3, seed*3.1, seed*5.7))
    def f(u, t):
        th = u*math.tau; ph = math.pi*(t*.998+.001)
        d = Vector((math.cos(th)*math.sin(ph), math.sin(th)*math.sin(ph), -math.cos(ph)))
        # planos de corte: da aspecto de roca partida
        k = 1.0
        for c in cuts: k = min(k, c[1]/max(1e-3, d.dot(c[0])) if d.dot(c[0]) > 0 else 9)
        k *= 1+.10*fbm(d*1.8+off, 4)+.035*fbm(d*7+off, 4)
        lay = math.sin((d.z*k*r+fbm(d*2+off)*.12)*22/max(.6, r))
        k *= 1+.018*lay
        return (loc[0]+d.x*k*r*stretch[0], loc[1]+d.y*k*r*stretch[1], loc[2]+d.z*k*r*sq)
    cuts = []
    for _ in range(15):
        v = Vector((random.gauss(0,1), random.gauss(0,1), random.gauss(0,.8))).normalized(); cuts.append((v, random.uniform(.68, .92)))
    v, F = grid(det*2, det, f)
    return obj('roca', v, F, m or rock_mat(seed, scale=1/max(.5, r*.8)))

@job('roca1', 2.6, 2.3, .35)
def _(): boulder(1, .85, .8, (0,0,.32)); boulder(11, .28, .7, (.85,-.45,.08))
@job('roca2', 3.6, 3.2, .6)
def _(): boulder(2, 1.25, .95, (0,0,.55)); boulder(12, .5, .7, (-1.15,-.45,.12)); boulder(13, .22, .7, (.9,-.95,.06))
@job('roca3', 2.0, 1.5, .1)
def _(): boulder(3, .42, .7, (-.25,.1,.12)); boulder(14, .33, .7, (.42,-.08,.1)); boulder(15, .17, .8, (.05,-.42,.05))
@job('roca4', 3.0, 3.6, 1.0)
def _():
    m = rock_mat(4, scale=1.0)
    for i, (x, y, z, r) in enumerate([(0,0,.35,.95),(.08,.02,1.05,.78),(-.05,0,1.65,.62),(.1,0,2.15,.5)]): boulder(40+i, r, .5, (x,y,z), m)
    boulder(46, .3, .7, (-1.0,-.4,.08))
@job('piedritas', 1.6, 1.1, .0, samples=40)
def _():
    random.seed(5); m = rock_mat(5, scale=2)
    for i in range(13): boulder(50+i, random.uniform(.04,.12), .7, (random.gauss(0,.32), random.gauss(0,.28), .02), m, 14)

def mesa(seed, R, H, asp=1.0, n=420, nv=260):
    """Paredon: columnas agrietadas, estratos escalonados y derrumbe en la base."""
    off = Vector((seed*11.3, seed*4.9, seed*2.1))
    def f(u, t):
        th = u*math.tau; cx, cy = math.cos(th), math.sin(th)
        if t > .86:                      # tapa
            k = 1-(t-.86)/.14; z = H; top = True
        else: k = 1; z = t/.86*H; top = False
        base = R*(1+.22*fbm(Vector((cx, cy, 0))*1.3+off, 3))
        q = Vector((cx*base, cy*base, z))
        # columnas verticales tipo voronoi
        w = Vector((q.x*.85, q.y*.85, z*.16+fbm(q*.7+off)*.35))+off
        dist, pts = noise.voronoi(w)
        edge = dist[1]-dist[0]; cell = noise.cell(pts[0]*7.7)
        r = base*(1-.10*(z/H)) + cell*R*.13 - .30*max(0, 1-edge*5.5)*min(1, R*.5)
        # estratos
        zz = z+.18*fbm(Vector((q.x*.5, q.y*.5, 0))+off)
        band = noise.cell(Vector((3.3+seed, 1.1, zz*1.55))); band2 = noise.cell(Vector((8.3+seed, 1.1, zz*4.3)))
        r += band*.20*min(1, R*.45)+band2*.055
        r += .10*fbm(q*2.1+off, 5)+.03*fbm(q*8+off, 3)
        # talud
        tal = max(0, 1-z/(H*.24)); r += tal*tal*R*.34*(1+.4*fbm(Vector((cx*3, cy*3, z))+off))
        r *= k
        if top:
            q2 = Vector((cx*r, cy*r, 0)); d2, p2 = noise.voronoi(q2*.8+off); e2 = min(1, (1-k)*5)
            z = H+e2*(.42*noise.cell(p2[0]*5.3)+.10-.22*max(0, 1-(d2[1]-d2[0])*7))+.12*fbm(q2*1.3+off, 5)+.03*fbm(q2*6+off)
        else: z += .12*fbm(Vector((cx*r, cy*r, 0))*1.3+off, 5)*(z/H)**6
        return (cx*r*1.0, cy*r*asp, z-.05)
    v, F = grid(n, nv, f)
    return obj('mesa', v, F, rock_mat(seed, scale=.62))

@job('mesa1', 10, 11, 2.6, samples=40)
def _(): mesa(1, 3.0, 5.6, .8)
@job('mesa2', 8, 11.6, 3.5, samples=40)
def _(): mesa(2, 2.1, 7.2, .9)
@job('mesa3', 11.4, 8.6, 1.5, samples=40)
def _(): mesa(3, 3.5, 3.5, .72)
@job('aguja', 4.8, 8.2, 2.6, samples=40)
def _(): mesa(5, 1.0, 5.4, 1.0, 260, 240)

def cactus_mat():
    m = bpy.data.materials.new('cactus'); m.use_nodes = True; n = N(m); p = n.pos()
    a = n.noise(4, 6, vec=p); f = n.noise(30, 5, vec=p)
    c = n.ramp(a, [(.3, (.075, .13, .055)), (.55, (.16, .24, .09)), (.75, (.33, .33, .13))])
    geo = n.add('NewGeometry')
    c = n.mix(n.ramp((geo, 'Pointiness'), [(.50, 0.), (.56, .8)]), c, (.62, .55, .30))
    n.set(Base_Color=c, Roughness=.6, Normal=n.bump(f, .3, .02), Subsurface_Weight=.12, Subsurface_Scale=.05); return m

def ribbed(pts, rad, m, ribs=13, seg=60):
    P = [Vector(p) for p in pts]
    def at(t):                                     # catmull-rom
        x = t*(len(P)-1); i = min(int(x), len(P)-2); u = x-i
        a, b, c, d = P[max(i-1,0)], P[i], P[i+1], P[min(i+2, len(P)-1)]
        return .5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3)
    V, F = [], []; nn = ribs*6; ref = Vector((0.3, 1, 0)); thorns = []
    for i in range(seg+1):
        t = i/seg; p = at(t); d = (at(min(1, t+.02))-at(max(0, t-.02))).normalized()
        a = (ref-d*ref.dot(d)).normalized(); b = d.cross(a); ref = a
        e = 1 if t < .88 else math.sqrt(max(.0004, 1-((t-.88)/.12)**2))
        r = rad*(.86+.14*min(1, t*6))*e*(1+.04*fbm(p*3))
        for j in range(nn):
            w = j/nn*math.tau; rr = r*(1+.13*math.cos(w*ribs)); q = p+(a*math.cos(w)+b*math.sin(w))*rr; V.append(q)
            if j % 6 == 0 and i % 2 == 0 and t < .97: thorns.append((q, (q-p).normalized()))
    for i in range(seg):
        for j in range(nn): F.append((i*nn+j, i*nn+(j+1)%nn, (i+1)*nn+(j+1)%nn, (i+1)*nn+j))
    obj('cactus', V, F, m)
    tv, tf = [], []
    for q, d in thorns:
        for s in range(3):
            dd = (d+Vector((random.gauss(0,.5), random.gauss(0,.5), random.gauss(0,.5)))).normalized()*.055
            o = dd.orthogonal().normalized()*.004; k = len(tv); tv += [q-o, q+o, q+dd]; tf.append((k, k+1, k+2))
    obj('esp', tv, tf, mat('esp', (.8, .68, .42)), False)

@job('cactus1', 3.0, 4.4, 1.35)
def _():
    random.seed(3); m = cactus_mat(); ribbed([(0,0,-.1),(0,0,1),(.04,0,2),(.02,0,3.05)], .27, m)
    ribbed([(.18,0,1.15),(.62,-.05,1.2),(.80,-.08,1.55),(.80,-.05,2.35)], .16, m, 10, 50); ribbed([(-.16,0,.85),(-.55,-.1,.88),(-.74,-.12,1.15),(-.72,-.1,1.75)], .145, m, 10, 45)
@job('cactus2', 2.0, 2.8, .7)
def _():
    random.seed(4); m = cactus_mat(); ribbed([(0,0,-.1),(.02,0,.6),(-.03,0,1.2),(0,0,1.7)], .23, m, 12)
    ribbed([(.13,0,.6),(.42,-.05,.62),(.52,-.08,.85),(.52,-.05,1.2)], .125, m, 9, 36)

def nopal(fruit):
    random.seed(8); m = cactus_mat(); fr = mat('tuna', (.55, .02, .06), .35, sub=.2, var=.3)
    def pad(base, dirv, L, depth, yaw):
        d = Vector(dirv).normalized(); side = Vector((math.cos(yaw), math.sin(yaw), 0)); side = (side-d*side.dot(d)).normalized(); nrm = d.cross(side)
        def f(u, t):
            ph = math.pi*(t*.99+.005); th = u*math.tau; w = .40*math.sin(ph)*(1-.25*math.cos(ph)*-1*-.6)
            return Vector(base)+d*(L*(.5-.5*math.cos(ph)))+side*(math.cos(th)*w*L)+nrm*(math.sin(th)*.11*L*math.sin(ph))
        v, F = grid(28, 22, f); obj('pala', v, F, m)
        tv, tf = [], []
        for _ in range(70):
            q = f(random.random(), random.uniform(.08,.95)); dd = Vector((random.gauss(0,1), random.gauss(0,1), random.gauss(0,1))).normalized()*.045
            o = dd.orthogonal().normalized()*.0035; k = len(tv); tv += [q-o, q+o, q+dd]; tf.append((k,k+1,k+2))
        obj('e', tv, tf, mat('esp', (.85,.72,.45)), False)
        tip = lambda a: Vector(base)+d*L*(.5+.48*math.cos(a))+side*math.sin(a)*.40*L
        if depth:
            for a in ([-.75,.6] if depth > 1 else random.sample([-.8,-.1,.75], 2)):
                pad(tip(a), d*math.cos(a)*1.0+side*math.sin(a)+Vector((0,random.uniform(-.25,.25),.35)), L*random.uniform(.72,.9), depth-1, yaw+random.uniform(-.7,.7))
        elif fruit:
            for a in (-.65,-.1,.5):
                q = tip(a); dd = (d*math.cos(a)+side*math.sin(a)).normalized(); limb('tuna', q, q+dd*.075, .038, .045, fr)
    pad((0,0,-.05), (.05,0,1), .52, 2, .2); pad((-.28,-.1,-.05), (-.6,-.1,1), .42, 1, -.3); pad((.32,.05,-.05), (.7,-.2,1), .4, 1, .5)
@job('nopal', 2.8, 2.4, .6)
def _(): nopal(True)
@job('nopal0', 2.8, 2.4, .6)
def _(): nopal(False)

def branch(p, d, L, r, depth, m, rnd):
    pts, rad = [Vector(p)], [r]; d = Vector(d).normalized(); n = 6
    for i in range(n):
        d = (d+Vector((rnd.gauss(0,.16), rnd.gauss(0,.16), rnd.gauss(.02,.12)))).normalized(); pts.append(pts[-1]+d*L/n); rad.append(r*(1-.55*(i+1)/n))
    tube('rama', pts, rad, m, 8)
    if depth:
        for i in range(rnd.randint(2, 3)):
            k = rnd.randint(2, n); dd = (d+Vector((rnd.gauss(0,.75), rnd.gauss(0,.75), rnd.uniform(0,.5)))); branch(pts[k], dd, L*rnd.uniform(.5,.75), rad[k]*.75, depth-1, m, rnd)
def wood():
    m = bpy.data.materials.new('madera'); m.use_nodes = True; n = N(m); p = n.pos(1); p.inputs['Scale'].default_value = (9, 9, 1.6)
    a = n.noise(2.4, 8, .7, vec=p)
    n.set(Base_Color=n.ramp(a, [(.3, (.05,.028,.018)), (.5, (.21,.125,.075)), (.72, (.45,.31,.20))]), Roughness=.9, Normal=n.bump(a, .9, .04)); return m
@job('arbol', 4.0, 4.2, 1.3)
def _(): branch((0,0,-.15), (.12,0,1), 1.7, .17, 3, wood(), random.Random(12)); [limb('r', (0,0,.05), (math.cos(a)*.45, math.sin(a)*.45, -.06), .1, .03, wood()) for a in (.3, 2.2, 4.1)]
@job('mata', 1.7, 1.3, .25)
def _():
    r = random.Random(4); m = mat('seca', (.42,.27,.12), .9, var=.4, bscale=6); V, F = [], []
    for i in range(420):
        a = r.uniform(0, math.tau); e = r.uniform(.15, 1.4); L = r.uniform(.25,.55); p = Vector((r.gauss(0,.05), r.gauss(0,.05), 0)); d = Vector((math.cos(a)*math.cos(e), math.sin(a)*math.cos(e), math.sin(e))); s = d.orthogonal().normalized()*.007
        q = p+d*L*.6; z = q+(d+Vector((r.gauss(0,.4), r.gauss(0,.4), -.25))).normalized()*L*.5; k = len(V); V += [p-s, p+s, q+s*.7, q-s*.7, z]; F += [(k,k+1,k+2,k+3), (k+3,k+2,k+4)]
    obj('mata', V, F, m, False)

def wheel(loc, rot, m_t, m_r, R=.36, W=.25):
    prof = [(R*.60,-W/2),(R*.92,-W/2),(R,-W*.36),(R,W*.36),(R*.92,W/2),(R*.60,W/2),(R*.60,-W/2)]
    e = bpy.data.objects.new('rueda', None); bpy.context.scene.collection.objects.link(e); e.location = loc; e.rotation_euler = rot
    lathe('t', prof, m_t, 40, parent=e)
    for i in range(22):
        a = i/22*math.tau
        for s in (-1, 1): box('taco', (.05, .055, W*.42), m_t, (math.cos(a+s*.07)*R, math.sin(a+s*.07)*R, s*W*.25), (0, 0, a), .008, e)
    lathe('rin', [(0,.02),(R*.18,.05),(R*.22,-.02),(R*.5,-.05),(R*.62,.10)], m_r, 28, parent=e); return e

def tire_mat(): return mat('goma', (.030,.026,.024), .85, bump=.4, bscale=30, var=.4)

@job('auto', 6.0, 4.6, .55, samples=64)
def _():
    P = rust_paint('teal', (.012,.215,.20), .52, 3); dark = mat('int', (.012,.010,.010), .8); chrome = rust_paint('crom', (.34,.32,.29), .55, 9); T = tire_mat()
    e = bpy.data.objects.new('auto', None); bpy.context.scene.collection.objects.link(e)
    # estaciones: x, medio ancho, z bajo, z cintura, z techo, medio ancho techo
    st = [(-2.10,.70,.42,.80,.80,.60),(-2.02,.78,.36,.90,.90,.68),(-1.55,.84,.32,.96,.97,.74),(-1.05,.86,.32,.98,1.02,.72),(-.55,.86,.30,.97,1.33,.60),(-.15,.86,.30,.95,1.42,.60),(.30,.86,.30,.93,1.40,.60),(.55,.86,.30,.92,1.28,.62),(.98,.86,.32,.91,.95,.72),(1.5,.84,.32,.88,.91,.72),(1.98,.80,.36,.80,.82,.66),(2.12,.72,.42,.72,.72,.58)]
    V, F, M = [], [], []
    for x, w, zl, zb, zr, wr in st:
        V += [(x,-w*.9,zl),(x,-w,zl+.16),(x,-w*1.02,(zl+zb)/2+.06),(x,-w*.95,zb),(x,-wr,zr-.02 if zr-zb > .1 else zb+.02),(x,-wr*.5,zr+.02),(x,wr*.5,zr+.02),(x,wr,zr-.02 if zr-zb > .1 else zb+.02),(x,w*.95,zb),(x,w*1.02,(zl+zb)/2+.06),(x,w,zl+.16),(x,w*.9,zl)]
    k = 12
    for i in range(len(st)-1):
        for j in range(k-1):
            F.append((i*k+j, (i+1)*k+j, (i+1)*k+j+1, i*k+j+1))
            glass = (j in (3, 7) and 4 <= i <= 6) or (j in (4,5,6) and i in (3, 7)); M.append(1 if glass else 0)
    n0 = (len(st)-1)*k; F += [tuple(range(k)), tuple(reversed(range(n0, n0+k)))]; M += [0, 0]
    body = obj('caja', V, F, [P, dark], True, [('BEVEL', dict(width=.022, segments=2, limit_method='ANGLE', angle_limit=math.radians(22)))], e, M); angle_smooth(body, 28)
    # pasaruedas
    for x in (-1.32, 1.36):
        for s in (-1, 1):
            lathe('arco', [(.0,-.02),(.44,-.02),(.47,.0),(.47,.05),(.43,.05)], dark, 30, (x, s*.83, .40), (math.pi/2*s*-1, 0, 0), e)
            tube('borde', [(x+math.cos(a)*.47, s*.885, .40+math.sin(a)*.47) for a in [i/14*math.pi for i in range(15)]], .03, P, 8, e)
            if not (x > 0 and s < 0): w = wheel((x, s*.80, .36), (math.pi/2, .3*x, .25 if x > 0 else 0), T, chrome); w.parent = e
    for i in range(6): box('persiana', (.035, 1.02-.03*i, .02), P, (-.62-i*.085, 0, 1.33-i*.062), (0, .55, 0), .006, e)
    for x, z in ((-2.14,.52), (2.16,.50)):
        box('parachoque', (.10, 1.72, .15), chrome, (x, 0, z), (0, 0, .03), .04, e)
    red = mat('stop', (.5,.012,.01), .25); lamp = mat('faro', (.75,.70,.58), .15, .3)
    for s in (-1, 1):
        lathe('stop', [(.0,.02),(.085,.015),(.10,-.02)], red, 20, (-2.115, s*.52, .72), (0,-math.pi/2,0), e); lathe('aro', [(.095,-.02),(.12,.02),(.125,-.03)], chrome, 20, (-2.115, s*.52, .72), (0,-math.pi/2,0), e)
        lathe('faro', [(.0,.03),(.08,.02),(.095,-.02)], lamp if s > 0 else dark, 20, (2.13, s*.5, .66), (0,math.pi/2,0), e)
    for s in (-.2, 0, .2): limb('toma', (1.25, s, .90), (1.25, s, 1.12), .06, .07, chrome, e)
    limb('comp', (1.02, 0, 1.17), (1.50, 0, 1.17), .13, .13, chrome, e)
    for i, s in enumerate((-.42, -.28, .28, .42)): limb('escape', (-1.9, s, .36), (-2.32, s, .34), .05, .055, chrome, e)
    e.rotation_euler = (math.radians(-5), math.radians(4), math.radians(-28)); e.location = (0, 0, -.13)

@job('barril', 1.8, 1.9, .3)
def _():
    P = rust_paint('rojo', (.42,.055,.02), .5, 5); prof = [(0,.86),(.25,.86),(.27,.90),(.29,.89),(.29,.62),(.305,.60),(.29,.58),(.29,.32),(.305,.30),(.29,.28),(.29,.02),(.27,0)]
    lathe('b', prof[::-1], P, 40, (-.18,.1,0)); lathe('b2', prof[::-1], rust_paint('az', (.03,.13,.17), .6, 7), 40, (.1,-.38,.28), (0, math.pi/2, .35))
@job('llantas', 1.9, 1.9, .3)
def _():
    T = tire_mat(); c = rust_paint('c', (.5,.48,.45), .7, 2)
    for i, (x, y, z) in enumerate(((-.1,.1,.12),(-.06,.08,.37),(-.12,.13,.62))): wheel((x,y,z), (0,0,i), T, c, .37, .24)
    wheel((.42,-.28,.30), (1.15,.0,.7), T, c, .37, .24)
def pile(full):
    r = random.Random(21); M = [rust_paint('a', (.012,.215,.20), .55, 1), rust_paint('b', (.45,.42,.38), .55, 2), rust_paint('c', (.5,.20,.03), .6, 3), rust_paint('d', (.12,.10,.09), .7, 4)]
    n = 30 if full else 7
    for i in range(n):
        a = r.uniform(0, math.tau); d = r.uniform(0,.62)**1; h = max(.03, (.62-d)*(.95 if full else .15))*r.uniform(.4,1); L = (math.cos(a)*d*1.1, math.sin(a)*d*.8, h); R = (r.gauss(0,.5), r.gauss(0,.5), r.uniform(0,6)); m = r.choice(M); k = r.random()
        if k < .4: box('ch', (r.uniform(.3,.6), r.uniform(.2,.42), .025), m, L, R, .008)
        elif k < .65: o = limb('tb', (-.4,0,0), (.4,0,0), .035, .035, m); o.location = L; o.rotation_euler = R
        elif k < .85: lathe('eng', [(.05,-.03),(.17,-.03),(.19,0),(.17,.03),(.05,.03),(.05,-.03)], m, 14, L, R)
        else: box('cj', (.26,.2,.2), m, L, R, .02)
    if full: wheel((.35,-.35,.28), (1.1,0,.3), tire_mat(), M[1], .30, .2)
@job('chatarra', 2.4, 2.0, .3)
def _(): pile(True)
@job('chatarra0', 2.4, 2.0, .3)
def _(): pile(False)

def bone(): return mat('hueso', (.68,.55,.38), .7, bump=.35, bscale=14, var=.25)
@job('huesos', 4.2, 2.8, .5)
def _():
    m = bone(); prev = set(bpy.context.scene.objects)
    tube('col', [(x, .12*math.sin(x*1.5), .62-.10*x*x) for x in [i/12*2.8-1.4 for i in range(13)]], .06, m, 10)
    for i in range(13): x = i/12*2.6-1.3; box('v', (.09,.13,.16), m, (x, .12*math.sin(x*1.5), .68-.10*x*x), (0,0,0), .03)
    for i in range(8):
        x = -1.0+i*.25; h = .62-.10*x*x; b = .55-.12*abs(x-.1)
        for s in (-1, 1): tube('c', [(x, .1*math.sin(x*1.5)+s*math.sin(t*2.3)*b, h-(1-math.cos(t*2.3))*h*.62+.0) for t in [j/9 for j in range(10)]], [.042*(1-.45*j/9) for j in range(10)], m, 8)
    boulder(77, .30, .8, (1.62,.02,.2), m, 40, (1.25,.8)); limb('hoc', (1.8,-.02,.16), (2.05,-.05,.1), .15, .1, m)
    for s in (-1,1): tube('cu', [(1.55, s*.18, .36),(1.48, s*.42, .46),(1.62, s*.60, .62),(1.85, s*.62, .74)], [.06,.05,.035,.01], m, 8)
    e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e)
    for o in set(bpy.context.scene.objects)-prev-{e}: o.parent = e
    e.rotation_euler = (math.radians(-38), 0, math.radians(-24)); e.location = (0, .1, -.06)
@job('craneo', 1.2, 1.0, .15)
def _():
    m = bone(); d = mat('hue', (.03,.02,.015), .9); boulder(78, .19, .85, (0,0,.13), m, 40, (.95,1.1)); limb('ho', (0,-.12,.1), (.02,-.32,.05), .10, .065, m)
    for s in (-1,1): limb('oj', (s*.09,-.14,.17), (s*.10,-.175,.165), .038, .038, d); tube('cu', [(s*.14,.03,.2),(s*.30,.02,.24),(s*.40,-.02,.36),(s*.38,-.05,.48)], [.045,.038,.025,.006], m, 8)

def crystal_mat():
    m = bpy.data.materials.new('cristal'); m.use_nodes = True; n = N(m)
    n.set(Base_Color=(.02,.36,.36), Roughness=.12, Emission_Color=(.03,.75,.68), Emission_Strength=.10, Coat_Weight=.6, Subsurface_Weight=.2, Normal=n.bump(n.noise(3, vec=n.pos()), .25, .05)); return m
@job('cristal', 1.8, 2.1, .5)
def _():
    r = random.Random(6); m = crystal_mat()
    for i in range(10):
        a = r.uniform(0, math.tau); t = 0 if i == 0 else r.uniform(.25,.75); L = 1.15 if i == 0 else r.uniform(.4,.8); R = .16 if i == 0 else r.uniform(.07,.12)
        o = lathe('cr', [(R*.8,-.1),(R,L*.7),(.004,L)], m, 6, (math.cos(a)*t*.35, math.sin(a)*t*.3, 0), (math.sin(a)*-t*.9, math.cos(a)*t*.9, r.uniform(0,2)), smooth=False)
    boulder(61, .33, .5, (0,0,.02), None, 40)

@job('fogata', 1.9, 1.5, .1)
def _():
    m = rock_mat(9, scale=2.4)
    for i in range(11): a = i/11*math.tau; boulder(90+i, .135, .8, (math.cos(a)*.50, math.sin(a)*.50, .05), m, 20)
    w = mat('carbon', (.035,.022,.016), .9, bump=.8, bscale=25, var=.5)
    for i in range(6): a = i/6*math.tau+.3; limb('le', (math.cos(a)*.38, math.sin(a)*.38, .04), (math.cos(a+2.8)*.08, math.sin(a+2.8)*.08, .30), .055, .045, w)
    lathe('br', [(.36,.0),(.25,.05),(0,.07)], mat('brasa', (.05,.01,.005), .9, emit=(1,.16,.02), es=1.2), 24)
@job('refugio', 5.4, 4.6, .9, samples=56)
def _():
    m = wood(); P = rust_paint('ch', (.45,.42,.38), .75, 12)
    cl = bpy.data.materials.new('lona'); cl.use_nodes = True; n = N(cl); p = n.pos()
    n.set(Base_Color=n.mix(n.ramp(n.noise(1.6, 7, .65, vec=p), [(.38, 0.), (.66, 1.)]), (.17,.075,.035), (.46,.27,.13)), Roughness=.95, Normal=n.bump(n.noise(5, 6, vec=p), .5, .06), Subsurface_Weight=.25, Subsurface_Scale=.1)
    H = lambda x, y: 1.12+(1.05-y)/1.9*1.0                      # alto al frente, bajo atras
    for x, y in ((-1.55,-.8),(1.55,-.75),(-1.5,1.0),(1.5,1.0),(0,-.82)): limb('p', (x*1.04,y*1.05,-.1), (x,y,H(x,y)+.16), .055, .042, m)
    limb('v', (-1.85,-.8,2.12), (1.85,-.76,2.09), .045, .04, m)
    def f(u, t):
        x = (u-.5)*3.7; y = 1.15-t*2.1; rag = .10*fbm((u*14, 2, 1))+.05*fbm((u*40, 5, 1))
        if t > .93: y -= rag
        sag = .17*(abs(math.sin(u*math.pi*2))**.8)*math.sin(min(1, t*1.05)*math.pi); return (x+.04*fbm((t*9, u*3, 7)), y, H(x, y)-sag+.035*fbm((x*3,y*3,3))-(.16*(t-.93)/.07 if t > .93 else 0))
    v, F = grid(110, 60, f, False); obj('lona', v, F, cl, True, [('SOLIDIFY', dict(thickness=.018))])
    for i in range(7): box('pared', (.54, .03, 1.18+.12*math.sin(i*2.7)), P, (-1.5+i*.5, 1.02+.03*(i%2), .55), (.04*math.sin(i*3), 0, .05*math.sin(i*5)), .006)
    for i, (x, y, z, r) in enumerate(((-1.12,.45,.23,.1),(-.56,.55,.23,-.15),(-.86,.5,.66,.25))): 
        box('caja', (.52,.46,.42), m, (x, y, z), (0,0,r), .02); [box('tabla', (.56,.05,.07), m, (x-.0+.24*math.sin(r), y-.24, z+k), (0,0,r), .01) for k in (-.13,.13)]
    sc = mat('saco', (.36,.07,.03), .95, bump=.5, bscale=25, var=.3); v, F = grid(30, 40, lambda u, t: (.95+math.cos(u*math.tau)*.36*(1+.05*fbm((u*4,t*8,1))), .55-t*1.5, max(.0, .07+math.sin(u*math.tau)*.10)+.03*fbm((u*4,t*7,2)))); obj('saco', v, F, sc); limb('alm', (.72,.62,.17), (1.18,.62,.17), .13, .13, mat('alm', (.42,.34,.22), .95, bump=.4))
    lathe('farol', [(0,0),(.09,0),(.09,.05),(.065,.07),(.075,.2),(.05,.25),(0,.27)], mat('farol', (.8,.4,.1), .3, emit=(1,.30,.05), es=1.3), 16, (.25,-.15,0))

def flag(k, n=8):
    m = wood(); limb('asta', (0,0,-.1), (.05,0,3.3), .045, .035, m); limb('punta', (.05,0,3.3), (.052,0,3.42), .05, .02, rust_paint('p', (.4,.38,.34), .7, 2))
    c = bpy.data.materials.new('tela'); c.use_nodes = True; q = N(c); p = q.pos()
    q.set(Base_Color=q.mix(q.ramp(q.noise(3, 6, .7, vec=p), [(.4, 0.), (.7, 1.)]), (.62,.035,.008), (.85,.20,.03)), Roughness=.9, Subsurface_Weight=.35, Subsurface_Scale=.2, Normal=q.bump(q.noise(60, 2, vec=p), .2, .01))
    NU, NV = 70, 40; ph = k/n*math.tau; V, F = [], []
    for j in range(NV+1):
        for i in range(NU+1):
            u, v = i/NU, j/NV; w = .17*u**.8*math.sin(u*7.5-ph+v*1.2)+.05*u*math.sin(u*15-ph*2+v*3)
            V.append((.06+u*1.45-.10*u*abs(w), w+.12*u, 3.18-v*.95*(1-.10*u)-.20*u*u+.05*u*math.sin(u*6-ph)))
    r = lambda i, j: fbm((i*.16, j*.16, 4), 4)
    for j in range(NV):
        for i in range(NU):
            u, v = i/NU, j/NV
            if u > .80+.30*r(i*.4, j*1.6) or (v > .86+.3*r(i*1.3, 3) and u > .2) or math.hypot((u-.55)*1.45, (v-.4)*.95) < .075+.05*r(i, j): continue
            a = j*(NU+1)+i; F.append((a, a+1, a+NU+2, a+NU+1))
    obj('tela', V, F, c, True)
for _k in range(8): JOBS[f'bandera_{_k}'] = ((lambda k: lambda: flag(k))(_k), 4.0, 4.0, 1.4, {'samples': 40})

# ---------- objetos que se recogen o se fabrican ----------
@job('it_chatarra', 1.1, 1.0, .12)
def _():
    A = rust_paint('ea', (.50,.47,.42), .35, 3); B = rust_paint('eb', (.012,.24,.22), .3, 6); V, F = [], []; n = 10
    pr = [(r, t) for i in range(n) for r, t in ((.20,i-.30),(.27,i-.20),(.27,i+.20),(.20,i+.30))]; k = len(pr)
    for z in (-.04, .04):
        for r, t in pr: V.append((r*math.cos(t/n*math.tau), r*math.sin(t/n*math.tau), z))
        for r, t in pr: V.append((.085*math.cos(t/n*math.tau), .085*math.sin(t/n*math.tau), z))
    for i in range(k):
        j = (i+1) % k; F += [(i, j, 2*k+j, 2*k+i), (k+j, k+i, 3*k+i, 3*k+j), (2*k+i, 2*k+j, 3*k+j, 3*k+i), (j, i, k+i, k+j)]
    g = obj('eng', V, F, A, False, [('BEVEL', dict(width=.008, segments=2, limit_method='ANGLE'))]); g.rotation_euler = (1.0, .1, .2); g.location = (-.05, -.05, .25)
    box('pl', (.42,.26,.025), B, (.10,.10,.12), (.35,.25,.5), .008); limb('tor', (.12,-.18,.05), (.32,-.10,.06), .035, .035, A); limb('cab', (.32,-.10,.06), (.35,-.088,.062), .06, .06, A, n=6)
@job('it_piedra', 1.1, .9, .1)
def _(): m = rock_mat(31, scale=2.6); boulder(31, .24, .8, (-.08,.05,.15), m, 40); boulder(32, .15, .8, (.20,-.06,.08), m, 30); boulder(33, .10, .8, (-.12,-.20,.05), m, 24)
@job('it_tuna', .9, 1.0, .15)
def _():
    fr = mat('fr', (.62,.02,.07), .3, var=.25, sub=.25, bscale=9); ve = mat('ve', (.16,.24,.09), .6); r = random.Random(3)
    def one(x, y, tilt, sc):
        e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e); e.location = (x, y, .02); e.rotation_euler = (.15, tilt, 0); e.scale = (sc,)*3
        lathe('f', [(0,0),(.07,.01),(.125,.09),(.15,.20),(.14,.31),(.115,.37),(.08,.36),(0,.33)], fr, 30, parent=e)
        for i in range(9): a = i/9*math.tau; limb('c', (math.cos(a)*.10, math.sin(a)*.10, .36), (math.cos(a)*.125, math.sin(a)*.125, .42), .018, .006, ve, e, 6)
        for i in range(16): a, z = r.uniform(0, 6.3), r.uniform(.07, .32); q = .152*math.sin(min(1.5, z*7)); limb('p', (math.cos(a)*q, math.sin(a)*q, z), (math.cos(a)*(q+.008), math.sin(a)*(q+.008), z), .010, .008, mat('pp', (.85,.6,.3), .8), e, 6)
    one(-.12, .02, -.30, 1.0); one(.13, -.05, .38, .88)
@job('it_cristal', 1.0, 1.1, .2)
def _():
    m = crystal_mat()
    for x, y, L, R, tx, ty in ((0,0,.58,.10,0,.05),(.12,-.05,.36,.07,.1,.5),(-.12,-.03,.40,.075,.1,-.45)): lathe('cr', [(R*.7,-.02),(R,L*.66),(.003,L)], m, 6, (x, y, .02), (tx, ty, .4), smooth=False)
@job('it_machete', 1.5, 1.2, .3)
def _():
    M = rust_paint('ho', (.60,.58,.54), .12, 4); L = mat('cu', (.20,.07,.025), .6, bump=.4, bscale=30); T = rust_paint('te', (.012,.26,.24), .2, 2); e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e)
    P = [(-.10,-.05),(.55,-.10),(.72,-.02),(.62,.10),(-.10,.06)]; V = [(x, y, z) for z in (-.015,.015) for x, y in P]; F = [(4,3,2,1,0),(5,6,7,8,9)]+[(i,(i+1)%5,5+(i+1)%5,5+i) for i in range(5)]
    obj('h', V, F, M, False, [('BEVEL', dict(width=.010, segments=2))], e); limb('m', (-.42,0,0), (-.12,0,0), .042, .045, L, e); box('g', (.05,.26,.07), T, (-.11,0,0), bev=.012, parent=e)
    for i in range(3): box('d', (.07,.05,.05), T, (.12+i*.16, .075, 0), (0,0,.6), .01, e)
    e.rotation_euler = (math.radians(50), 0, 0); e.rotation_euler = (Matrix.Rotation(math.radians(50), 3, 'X')@Matrix.Rotation(math.radians(38), 3, 'Z')).to_euler(); e.location = (0, 0, .36)
@job('it_remedio', .9, 1.1, .2)
def _():
    j = mat('ju', (.60,.015,.05), .12, emit=(.6,.02,.05), es=.12); v = mat('vi', (.72,.60,.48), .15); c = mat('co', (.32,.17,.08), .9, bump=.4); w = mat('cl', (.012,.18,.17), .9)
    lathe('b', [(0,0),(.15,0),(.18,.04),(.18,.27),(.15,.33)], j, 32); lathe('n', [(.15,.33),(.08,.39),(.08,.46),(.095,.47),(.095,.49),(.07,.49)], v, 32); lathe('t', [(.07,.46),(.075,.55),(0,.55)], c, 20)
    tube('cu', [(math.cos(a)*.092, math.sin(a)*.092, .41) for a in [i/20*math.tau for i in range(21)]], .018, w)
def wall(rot):
    P = [rust_paint('m1', (.45,.42,.38), .6, 12), rust_paint('m2', (.012,.215,.20), .5, 5), rust_paint('m3', (.45,.10,.03), .5, 8)]; m = wood(); r = random.Random(9)
    e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e)
    for x in (-.85, 0, .85): limb('po', (x,.06,-.1), (x+r.uniform(-.04,.04),.06,1.28+r.uniform(-.1,.12)), .055, .045, m, e)
    for i in range(5):
        w = .46; x = -.86+i*.43; h = r.uniform(.95,1.22)
        def f(u, t, x=x, h=h): return (x+(u-.5)*w, -.03+.018*math.sin(u*math.tau*4), .03+t*h)
        v, F = grid(41, 3, f, False); o = obj('la', v, F, P[i % 3], True, [('SOLIDIFY', dict(thickness=.014))], e); o.rotation_euler = (0, r.uniform(-.05,.05), 0); o.location = (0, -.018*(i % 2), 0)
    for z in (.38, .88): box('tr', (2.05,.045,.10), m, (0,-.085,z), (0, r.uniform(-.03,.03), 0), .01, e)
    for x in (-.7, .1, .75): limb('es', (x,-.10,1.0), (x+.05,-.30,1.38), .03, .006, P[0], e)
    e.rotation_euler = (0, 0, math.radians(rot))
@job('muro', 2.8, 2.4, .4)
def _(): wall(0)
@job('muro_v', 2.4, 3.2, .4)
def _(): wall(78)

def chest(open_, gold):
    w = wood(); I = rust_paint('hi', (.62,.36,.06) if gold else (.30,.29,.28), .15 if gold else .55, 6); dk = mat('int', (.02,.012,.01), .9); e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e)
    L, W, H = .95, .60, .42
    for y in (-W/2, W/2): box('la', (L,.05,H), w, (0,y,H/2), bev=.012, parent=e)
    for x in (-L/2, L/2): box('lb', (.05,W,H), w, (x,0,H/2), bev=.012, parent=e)
    box('fo', (L-.04,W-.04,.03), dk, (0,0,.05 if open_ else H-.03), bev=0, parent=e)
    for x in (-.36, .36): box('fj', (.08,W+.07,H+.02), I, (x,0,H/2), bev=.01, parent=e) if not open_ else [box('fj', (.08,.02,H+.02), I, (x,s*(W/2+.03),H/2), bev=.008, parent=e) for s in (-1,1)]
    c = bpy.data.objects.new('tapa', None); bpy.context.scene.collection.objects.link(c); c.parent = e; c.location = (0, W/2, H); c.rotation_euler = (math.radians(-105) if open_ else 0, 0, 0)
    n = 12; V, F = [], []
    for x in (-L/2-.02, L/2+.02):
        for i in range(n+1): t = i/n*math.pi; V.append((x, -W/2+math.cos(t)*(W/2+.03), math.sin(t)*.24))
    for i in range(n): F.append((i, i+1, n+2+i, n+1+i))
    F += [tuple(reversed(range(n+1))), tuple(range(n+1, 2*n+2))]; o = obj('tp', V, F, w, False, parent=c)
    for x in (-.36, .36): tube('ar', [(x, -W/2+math.cos(i/n*math.pi)*(W/2+.045), math.sin(i/n*math.pi)*.255) for i in range(n+1)], .035, I, 6, c)
    if not open_: box('ce', (.15,.05,.17), I, (0,-W/2-.04,H-.02), bev=.015, parent=e); limb('oj', (0,-W/2-.07,H-.03), (0,-W/2-.075,H-.03), .022, .02, dk, e)
    e.rotation_euler = (0, 0, math.radians(-16))
@job('cofre', 1.7, 1.5, .25)
def _(): chest(False, False)
@job('cofre_oro', 1.7, 1.5, .25)
def _(): chest(False, True)
@job('cofre_a', 1.7, 1.8, .35)
def _(): chest(True, False)
@job('equis', 1.8, 1.4, .15)
def _():
    m = wood(); s = mat('monton', (.36,.16,.065), 1, bump=.5, bscale=8, var=.2)
    v, F = grid(48, 16, lambda u, t: (math.cos(u*math.tau)*.62*(1-t), math.sin(u*math.tau)*.50*(1-t), -.03+.20*(1-(1-t)**2)*(1+.35*fbm((math.cos(u*6.28)*2, math.sin(u*6.28)*2, t*2))))); obj('mo', v, F, s)
    for a in (.75, -.75): limb('pa', (-.42*math.cos(a), -.34*math.sin(a)-.02, .14), (.42*math.cos(a), .34*math.sin(a)-.02, .24), .045, .038, m)
    limb('es', (.30,.25,.05), (.34,.27,.70), .035, .028, m); v, F = grid(12, 8, lambda u, t: (.35+u*.30, .27+.03*math.sin(u*6), .68-t*.20+.02*math.sin(u*9)), False); obj('tr', v, F, mat('tr', (.45,.035,.015), .9), True, [('SOLIDIFY', dict(thickness=.01))])

def buggy(k):
    """k = 0 sin llantas, 1 con llantas, 2 completo, 3 con el heroe al volante"""
    P = rust_paint('ambar', (.62,.27,.02), .62-.17*min(k,2), 3); I = rust_paint('tubo', (.22,.21,.20), .6-.15*min(k,2), 8); dk = mat('int', (.015,.012,.012), .8); T = tire_mat(); ch = rust_paint('crom', (.45,.42,.38), .4, 9); ln = mat('lona', (.16,.035,.02), .9, bump=.4, var=.3)
    e = bpy.data.objects.new('buggy', None); bpy.context.scene.collection.objects.link(e); z = .0 if k else -.10
    tb = lambda pts, r=.045, m=I: tube('tb', [(x,y,h+z) for x,y,h in pts], r, m, 9, e)
    box('piso', (2.3,.92,.10), P, (0,0,.48+z), bev=.03, parent=e)
    V = [(.55,-.48,.50),(.55,.48,.50),(.55,.44,.92),(.55,-.44,.92),(1.45,-.30,.48),(1.45,.30,.48),(1.45,.26,.70),(1.45,-.26,.70)]; obj('cofre', [(x,y,h+z) for x,y,h in V], [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], P, False, [('BEVEL', dict(width=.05, segments=3))], e)
    for s in (-1, 1):
        box('lat', (1.15,.05,.30), P, (-.10,s*.49,.68+z), bev=.02, parent=e)
        tb([(.62,s*.46,.90),(.28,s*.44,1.52),(-.55,s*.44,1.55),(-.98,s*.42,.95),(-1.20,s*.40,.60)]); tb([(-.55,s*.44,1.55),(-.62,s*.46,.60)]); tb([(.62,s*.46,.90),(-.62,s*.46,1.02)], .030)
        limb('faro', (1.40,s*.34,.78+z), (1.48,s*.34,.78+z), .095, .090, mat('luz', (1,.85,.5), .3, emit=(1,.80,.42), es=9) if k >= 2 else dk, e, 16); tb([(1.20,s*.34,.62),(1.40,s*.34,.78)], .025)
    for x, h in ((.28,1.52),(-.55,1.55),(-.98,.95)): tb([(x,-.44,h),(x,.44,h)])
    box('asi', (.42,.50,.12), ln, (-.22,-.18,.62+z), bev=.04, parent=e); box('res', (.12,.50,.52), ln, (-.44,-.18,.88+z), (0,-.18,0), .04, e)
    if k >= 2:
        tb([(.52,-.18,.90),(.30,-.18,1.02)], .02); o = lathe('vol', [(.17,-.018),(.19,0),(.17,.018),(.15,0),(.17,-.018)], dk, 20, (.29,-.18,1.03+z), (0,1.0,0), e)
        box('mot', (.52,.56,.38), ch, (-.98,0,.80+z), bev=.04, parent=e); [tube('esc', [(-.98,s*.20,.98+z),(-1.20,s*.26,1.08+z),(-1.48,s*.26,1.26+z)], .05, ch, 9, e) for s in (-1,1)]; box('techo', (.86,.90,.03), P, (-.14,0,1.60+z), bev=.01, parent=e)
        box('bid', (.24,.34,.40), rust_paint('bidon', (.42,.05,.02), .3, 5), (-.56,.62,.78+z), bev=.04, parent=e)
    if k:
        for x, R in ((1.02,.40),(-.98,.50)):
            for s in (-1, 1): wheel((x,s*.72,R), (math.pi/2,0,0), T, ch, R, .30).parent = e
    else:
        for x in (.85,-.85):
            for s in (-1, 1): box('blq', (.30,.24,.34), mat('blq', (.34,.20,.13), .95, bump=.6, var=.3), (x,s*.32,.17), (0,0,.2*s), .02, e)
    if k == 3:
        c = mat('capa', (.02,.12,.10), .9, var=.3, bump=.4, bscale=25); limb('cu', (-.24,-.18,.72), (-.18,-.18,1.10), .20, .16, c, e, 16); limb('ca', (-.16,-.18,1.28), (-.13,-.18,1.33), .145, .13, c, e, 16); limb('br', (-.12,-.32,1.06), (.26,-.26,1.04), .06, .05, c, e); limb('pn', (-.05,-.18,1.27), (.0,-.18,1.24), .10, .08, mat('panu', (.5,.05,.03), .9), e)
    e.rotation_euler = (0, 0, math.radians(-14))
for _k in range(4): job(f'buggy{_k}', 4.2, 3.4, .55)(lambda k=_k: buggy(k))

@job('jaula', 1.6, 1.8, .35)
def _():
    I = rust_paint('fierro', (.25,.24,.23), .7, 4); w = wood()
    box('mar', (.95,.75,.07), w, (0,0,.05), bev=.015)
    for y in (-.33,.33): limb('b', (-.44,y,.92), (.44,y,.92), .030, .030, I, None, 8)
    for x in (-.42,-.14,.14,.42): limb('b', (x,-.35,.92), (x,.35,.92), .026, .026, I, None, 8)
    for i in range(6):
        x = -.42+i*.168
        for y in (-.33,.33): limb('b', (x,y,.05), (x,y,.92), .020, .020, I, None, 8)
    for i in range(1,5):
        y = -.33+i*.132
        for x in (-.42,.42): limb('b', (x,y,.05), (x,y,.92), .020, .020, I, None, 8)
    import monstruos_zorro as mz; R = bpy.data.objects.new('r', None); bpy.context.scene.collection.objects.link(R); mz.zorro('sentado', 0, R); R.location = (.0,0,.08); R.rotation_euler = (0,0,math.radians(-70))
def item(f):
    e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e); L = mat('cu', (.20,.07,.025), .6, bump=.4, bscale=30); S = rust_paint('ho', (.60,.58,.54), .12, 4); T = mat('te', (.50,.04,.015), .8); f(e, L, S, T); e.rotation_euler = (Matrix.Rotation(math.radians(50), 3, 'X')@Matrix.Rotation(math.radians(42), 3, 'Z')).to_euler(); e.location = (0,0,.5)
@job('it_lanza', 1.7, 1.6, .4)
def _():
    def f(e, L, S, T): limb('a', (-.80,0,0), (.36,0,0), .036, .034, L, e); obj('p', [(.30,0,0),(.46,.12,0),(.46,0,.04),(.46,-.12,0),(.46,0,-.04),(.86,0,0)], [(0,2,1),(0,3,2),(0,4,3),(0,1,4),(5,1,2),(5,2,3),(5,3,4),(5,4,1)], S, False, parent=e); [limb('t', (.20+i*.05,0,0), (.22+i*.05,0,0), .052, .052, T, e) for i in range(3)]
    item(f)
@job('it_martillo', 1.7, 1.6, .4)
def _():
    def f(e, L, S, T): limb('a', (-.75,0,0), (.42,0,0), .042, .044, L, e); box('c', (.32,.66,.30), S, (.46,0,0), bev=.04, parent=e); [box('r', (.36,.07,.34), T, (.46,s*.21,0), bev=.015, parent=e) for s in (-1,1)]
    item(f)
@job('it_arco', 1.7, 1.6, .4)
def _():
    def f(e, L, S, T): P = [(t*.78,.26-.42*t*t,0) for t in [i/14*2-1 for i in range(15)]]; tube('a', P, [.018+.032*(1-abs(i/7-1)) for i in range(15)], L, 8, e); tube('c', [P[0],P[-1]], .010, mat('q', (.8,.7,.5), .9), 5, e); limb('m', (-.10,.26,0), (.10,.26,0), .058, .058, T, e); limb('f', (0,-.42,.02), (0,.44,.02), .016, .016, L, e, 6); limb('p', (0,.42,.02), (0,.62,.02), .055, .004, S, e, 8)
    item(f)

if __name__ == '__main__':
    import os
    os.makedirs(OUT, exist_ok=True)
    for n, (f, w, h, up, k) in JOBS.items():
        if ONLY and n not in ONLY: continue
        reset(); f(); render(n, w, h, up, OUT, **k); print('LISTO', n, w, h, up, flush=True)
