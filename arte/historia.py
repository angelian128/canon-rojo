"""Lugares y personajes de la historia. Uso: python historia.py salida nombre [nombre ...]  (o "todo")"""
import sys, math, random, os, json; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
V3 = Vector
import estaticos as E, heroe as H
from estaticos import boulder, wood, bone, crystal_mat, wheel, tire_mat, buggy
JOBS = {}
def job(name, w, h, up, **k):
    def d(f): JOBS[name] = (f, w, h, up, k); return f
    return d
def vacio(p=None):
    e = bpy.data.objects.new('e', None); bpy.context.scene.collection.objects.link(e)
    if p: e.parent = p
    return e
anillo = lambda r, z, n=20, x=0, y=0: [(x+math.cos(i/n*math.tau)*r, y+math.sin(i/n*math.tau)*r, z) for i in range(n+1)]

def faro(on):
    w = wood(); I = rust_paint('fi', (.30,.29,.28), .55, 6); R = rust_paint('fr', (.55,.07,.02), .4, 3); T = rust_paint('ft', (.012,.215,.20), .4, 5)
    for i, a in enumerate((.6,2.2,3.9,5.4)): boulder(90+i, .34, .7, (math.cos(a)*.62, math.sin(a)*.50, .10), None, 40)
    P = [(s*.52, t*.44) for s in (-1,1) for t in (-1,1)]; q = lambda x, y, z: (x*(1-.62*z/3.1), y*(1-.62*z/3.1), z)
    for x, y in P: limb('pa', q(x,y,-.1), q(x,y,3.1), .070, .055, w)
    for z in (.75,1.55,2.35):
        for a, b in ((0,1),(2,3),(0,2),(1,3)): limb('tr', q(*P[a],z), q(*P[b],z+.05), .038, .034, I, None, 8)
    for z in (.75,1.55): limb('x', q(*P[0],z), q(*P[2],z+.8), .026, .026, I, None, 8); limb('x', q(*P[2],z), q(*P[0],z+.8), .026, .026, I, None, 8)
    box('pl', (.98,.90,.09), w, (0,0,3.14), bev=.02); tube('ba', anillo(.50,3.42), .022, I, 6)
    for i in range(8): a = i/8*math.tau; limb('bb', (math.cos(a)*.50,math.sin(a)*.44,3.16), (math.cos(a)*.50,math.sin(a)*.50,3.42), .016, .016, I, None, 6)
    lathe('bs', [(0,3.18),(.30,3.18),(.30,3.26),(.24,3.30),(0,3.30)], T, 20)
    vid = mat('vid', (1,.62,.18), .25, emit=(1,.42,.07), es=9) if on else mat('vid', (.10,.13,.13), .15)
    lathe('vi', [(0,3.30),(.20,3.30),(.25,3.46),(.25,3.68),(.19,3.84),(0,3.84)], vid, 20)
    for i in range(5): a = i/5*math.tau+.3; tube('re', [(math.cos(a)*r, math.sin(a)*r, z) for r, z in ((.23,3.28),(.28,3.46),(.28,3.70),(.22,3.88))], .018, I, 6)
    lathe('te', [(.42,3.84),(.44,3.87),(.24,4.05),(.07,4.20),(.05,4.30),(0,4.32)], R, 20)
    for i in range(6): limb('es', (-.05,-.47+i*.055,.35+i*.42), (.24,-.47+i*.055,.35+i*.42), .020, .020, I, None, 6)
@job('faro0', 2.6, 5.4, 1.85)
def _(): faro(False)
@job('faro1', 2.6, 5.4, 1.85)
def _(): faro(True)

@job('radio', 2.0, 2.9, .75)
def _():
    w = wood(); T = rust_paint('ra', (.55,.10,.02), .35, 7); I = rust_paint('ri', (.45,.42,.38), .3, 2); dk = mat('os', (.02,.015,.015), .8); lu = mat('lu', (1,.8,.4), .3, emit=(1,.55,.12), es=3)
    box('ca', (1.05,.66,.60), w, (0,0,.30), bev=.02)
    for z in (.14,.46): box('ta', (1.10,.05,.10), w, (0,-.345,z), bev=.012)
    box('ra', (.86,.40,.50), T, (0,.02,.86), (0,0,.05), .05); box('fr', (.78,.02,.42), dk, (.012,-.185,.86), (0,0,.05), .02)
    for r in (.15,.105,.06): tube('bo', [(-.17+math.cos(a)*r, -.20, .86+math.sin(a)*r) for a in [i/18*math.tau for i in range(19)]], .012, I, 6)
    box('di', (.28,.02,.11), lu, (.21,-.187,.97), (0,0,.05), .01)
    for x in (.11,.21,.31): limb('pe', (x,-.18,.77), (x,-.225,.77), .034, .030, I, None, 12)
    tube('an', [(.34,.10,1.08),(.44,.12,1.75),(.52,.13,2.45)], [.018,.014,.008], I, 6); limb('pu', (.52,.13,2.45), (.52,.13,2.47), .03, .03, mat('ro', (.8,.05,.02), .4, emit=(1,.05,.02), es=1.5))
    tube('as', [(-.32,.02,1.09),(-.30,.02,1.22),(.30,.02,1.24),(.32,.02,1.11)], .022, I, 8); tube('cb', [(.45,-.1,.68),(.62,-.25,.4),(.70,-.42,.02),(.55,-.62,.03),(.2,-.60,.03)], .018, dk, 6)

@job('torre', 8.0, 12.6, 4.6, samples=40)
def _():
    C = mat('conc', (.40,.31,.24), .95, bump=.7, bscale=5, var=.3); I = rust_paint('to', (.40,.07,.03), .5, 4); G = rust_paint('tg', (.45,.42,.38), .5, 9); dk = mat('os', (.015,.012,.012), .8); lz = mat('lz', (.3,1,.95), .2, emit=(.10,.85,.80), es=4)
    box('ba', (3.9,2.9,.35), C, (0,0,.15), bev=.06); box('cu', (3.1,2.2,2.2), C, (0,.1,1.35), bev=.07); box('te', (3.4,2.5,.18), G, (0,.1,2.52), bev=.03)
    box('ma', (1.15,.10,1.70), G, (-.35,-1.02,1.16), bev=.03); box('pu', (.90,.10,1.50), rust_paint('pt', (.012,.215,.20), .35, 3), (-.35,-1.06,1.08), bev=.02)
    lathe('ru', [(.20,-.02),(.23,0),(.20,.02),(.17,0),(.20,-.02)], I, 16, (-.35,-1.14,1.15), (math.pi/2,0,0)); box('ve', (.55,.05,.35), lz, (.90,-1.02,1.60), bev=.02)
    for x in (.70,.90,1.10): limb('re', (x,-1.06,1.42), (x,-1.06,1.78), .014, .014, I, None, 6)
    q = lambda x, y, z: (x*(1-.80*(z-2.5)/8.2), .1+y*(1-.80*(z-2.5)/8.2), z); P = [(s*1.0, t*.85) for s in (-1,1) for t in (-1,1)]; Z = [2.5,4.0,5.3,6.5,7.6,8.6,9.6]
    for x, y in P: limb('pa', q(x,y,2.5), q(x,y,10.1), .085, .05, I)
    for i, z in enumerate(Z):
        for a, b in ((0,1),(2,3),(0,2),(1,3)):
            limb('h', q(*P[a],z), q(*P[b],z), .040, .040, I, None, 7)
            if i < len(Z)-1: limb('d', q(*P[a],z), q(*P[b],Z[i+1]), .030, .030, I, None, 7); limb('d', q(*P[b],z), q(*P[a],Z[i+1]), .030, .030, I, None, 7)
    for x, z, r, ry in ((-.75,6.4,.95,-.9),(.62,8.3,.70,1.0)):
        e = vacio(); lathe('pl', [(0,0),(r*.45,.06),(r*.8,.20),(r,.36),(r*.97,.37),(r*.78,.24),(r*.42,.10),(0,.04)], G, 30, parent=e); limb('br', (0,0,.02), (0,0,.62), .025, .02, I, e, 6); limb('fo', (0,0,.60), (0,0,.68), .06, .06, dk, e, 10)
        e.location = (x,-.35,z); e.rotation_euler = (math.radians(62), 0, ry*.6)
    limb('an', (0,.1,10.0), (0,.1,11.4), .04, .015, G); limb('lz', (0,.1,11.4), (0,.1,11.5), .12, .11, mat('lr', (1,.1,.05), .3, emit=(1,.06,.02), es=6))
    for i, (x, y) in enumerate(((-2.0,-1.0),(2.1,-.9),(1.9,.9))): boulder(120+i, .42, .7, (x,y,.12), None, 50)
    tube('cb', [(1.55,-.9,.5),(2.0,-1.2,.05),(2.6,-1.3,.04),(3.2,-1.05,.04)], .05, dk, 8)

@job('choza', 6.0, 5.4, 1.05, samples=48)
def _():
    w = wood(); A = mat('ado', (.50,.24,.11), .97, bump=.7, bscale=6, var=.25); dk = mat('os', (.02,.010,.008), .9)
    v, F = grid(80, 14, lambda u, t: (math.cos(u*math.tau)*(1.75-.10*t)*(1+.02*fbm((u*9,t*4,1))), math.sin(u*math.tau)*(1.50-.08*t)*(1+.02*fbm((u*9,t*4,3))), t*1.55-.05)); obj('mu', v, F, A)
    pj = bpy.data.materials.new('paja'); pj.use_nodes = True; n = N(pj); p = n.pos(); n.set(Base_Color=n.mix(n.ramp(n.noise(5, 7, .7, vec=p), [(.35,0.),(.68,1.)]), (.17,.085,.028), (.50,.30,.11)), Roughness=.97, Normal=n.bump(n.noise(22, 6, vec=p), .8, .05))
    for z0, r0, z1, r1, s in ((1.35,2.25,2.10,1.35,1),(1.85,1.65,2.60,.75,2),(2.40,1.02,3.35,.05,3)):
        rnd = random.Random(s); fl = [rnd.uniform(-.09,.09) for _ in range(90)]
        v, F = grid(90, 12, lambda u, t: (math.cos(u*math.tau)*(r0+(r1-r0)*t), math.sin(u*math.tau)*(r0+(r1-r0)*t)*.88, z0+(z1-z0)*t+(fl[int(u*90)%90] if t < .05 else 0)+.03*fbm((u*20,t*3,s)))); obj('te', v, F, pj, True, [('SOLIDIFY', dict(thickness=.05))])
    box('pu', (.82,.20,1.25), dk, (-.25,-1.42,.60), bev=.05)
    for x in (-.70,.20): limb('ja', (x,-1.50,-.05), (x+.02,-1.46,1.32), .06, .05, w)
    limb('di', (-.80,-1.52,1.30), (.32,-1.52,1.33), .065, .06, w)
    tl = mat('cor', (.45,.05,.16), .95, var=.4, bump=.4); v, F = grid(20, 10, lambda u, t: (-.66+u*.40, -1.56+.03*math.sin(u*18), 1.25-t*1.05*(1-.25*u)), False); obj('co', v, F, tl, True, [('SOLIDIFY', dict(thickness=.01))])
    lathe('ol', [(0,0),(.20,.02),(.27,.16),(.22,.32),(.17,.36),(.20,.40),(.16,.40),(.13,.35)], mat('bar', (.36,.11,.045), .8, var=.3), 24, (1.12,-1.62,0)); lathe('ol', [(0,0),(.13,.02),(.17,.11),(.13,.22),(.10,.25),(.12,.27)], mat('ba2', (.05,.19,.19), .5, var=.3), 20, (1.50,-1.45,0))
    for i in range(5): x = .62+i*.17; limb('hi', (x,-1.62,1.42), (x,-1.62,1.20), .008, .008, w, None, 5); limb('ra', (x,-1.62,1.20), (x+.02,-1.62,1.00), .045, .02, mat('hie', (.18,.25,.08), .9, var=.4) if i%2 else mat('chi', (.55,.03,.02), .5), None, 8)
    limb('cu', (.55,-1.62,1.42), (1.40,-1.62,1.42), .012, .012, w, None, 5)
    lathe('fa', [(0,0),(.09,0),(.10,.10),(.07,.20),(0,.22)], mat('fa', (.9,.5,.1), .3, emit=(1,.35,.06), es=3), 14, (-1.05,-1.60,.95))

@job('garaje', 7.0, 5.8, 1.15, samples=48)
def _():
    w = wood(); T = tire_mat(); C = [rust_paint('g1', (.45,.42,.38), .6, 12), rust_paint('g2', (.012,.215,.20), .45, 5), rust_paint('g3', (.55,.20,.02), .4, 8)]; I = rust_paint('gi', (.25,.24,.23), .6, 4); r = random.Random(4)
    def chapa(x0, x1, y0, y1, z0, z1, m, eje='x'):
        n = max(3, int(abs(x1-x0)*9 if eje == 'x' else abs(y1-y0)*9)); v, F = grid(n*4+1, 3, lambda u, t: (x0+(x1-x0)*(u if eje=='x' else t if eje=='t' else 0), (y0+(y1-y0)*(u if eje=='y' else t if eje=='t' else 0)), z0+(z1-z0)*t+(.02*math.sin(u*n*math.tau) if eje=='t' else 0)), False); return obj('ch', v, F, m, True, [('SOLIDIFY', dict(thickness=.02))])
    for i in range(6): chapa(-2.2+i*.74, -2.2+i*.74+.78, 1.12+.02*(i%2), 1.12+.02*(i%2), 0, 2.15+r.uniform(-.05,.05), C[i%3])
    for i in range(3): chapa(-2.22, -2.22, 1.1-i*.72, 1.1-(i+1)*.72, 0, 2.05, C[(i+1)%3], 'y')
    for i in range(5):
        v, F = grid(20, 3, lambda u, t, i=i: (-2.45+i*.98+u*1.02, 1.35-t*2.55, 2.15+t*.45+.03*math.sin(u*math.tau*4)+.02*(i%2)), False); obj('te', v, F, C[(i*2+1)%3], True, [('SOLIDIFY', dict(thickness=.02))])
    for x, y, z in ((-2.2,-1.05,2.5),(2.25,-1.05,2.5),(2.25,1.05,2.1),(0,-1.05,2.5)): limb('po', (x,y,-.1), (x,y,z), .065, .055, w)
    box('le', (2.1,.07,.52), C[2], (.55,-1.22,2.62), (0,.05,0), .015); wheel((-.75,-1.30,2.60), (0,0,0), T, I, .40, .22)
    for i in range(3): box('ra', (.11,.03,.30), mat('pi', (.75,.60,.38), .8), (.15+i*.42,-1.265,2.62), (0,.5*(-1)**i,0), .01)
    box('me', (1.35,.60,.08), w, (-1.25,.62,.82), bev=.02); [limb('pt', (x,y,0), (x,y,.80), .035, .035, w) for x in (-1.85,-.65) for y in (.38,.86)]
    box('mo', (.42,.36,.34), I, (-1.35,.60,1.03), bev=.05); limb('ci', (-1.25,.60,1.18), (-1.10,.60,1.42), .06, .06, C[0])
    for i in range(4): wheel((1.75,.55,.13+i*.23), (0,0,.4*i), T, I, .42, .22)
    wheel((2.55,-1.15,.40), (math.pi/2-.25,0,.3), T, I, .42, .24); P = rust_paint('ca', (.40,.05,.02), .5, 2)
    box('cap', (1.25,.95,.06), P, (.35,.55,.30), (.35,0,.15), .03); lathe('bi', [(0,0),(.27,0),(.29,.03),(.27,.06),(.27,.40),(.29,.43),(.27,.46),(.27,.80),(.29,.83),(0,.83)], C[1], 22, (-2.75,-.85,0))
    lathe('fa', [(0,0),(.09,0),(.10,.10),(.07,.20),(0,.22)], mat('fa', (.9,.5,.1), .3, emit=(1,.35,.06), es=3), 14, (-.2,-1.15,1.95))

def generador(on):
    Y = rust_paint('gy', (.62,.33,.02), .4, 6); I = rust_paint('gi', (.25,.24,.23), .5, 4); Cu = mat('cob', (.50,.16,.05), .35, .8, var=.2); dk = mat('os', (.02,.015,.015), .8)
    for y in (-.32,.32): box('pa', (1.75,.12,.12), I, (0,y,.08), bev=.02)
    box('mo', (.80,.62,.62), Y, (-.42,0,.48), bev=.06); [box('al', (.05,.64,.42), I, (-.70+i*.13,0,.50), bev=.01) for i in range(5)]; tube('es', [(-.55,.12,.78),(-.55,.12,1.15),(-.70,.12,1.32)], .05, I, 9)
    lathe('pi', [(0,.12),(.26,.12),(.26,.24),(.12,.28),(.12,1.35),(.16,1.40),(0,1.42)], I, 20, (.45,0,0))
    for i in range(9): tube('bo', anillo(.20,.36+i*.10,18,.45,0), .036, Cu, 7)
    g = mat('gb', (.3,1,.95), .2, emit=(.12,.90,.85), es=8) if on else mat('gb', (.05,.12,.13), .2); lathe('gl', [(0,1.40),(.14,1.42),(.24,1.55),(.24,1.68),(.14,1.82),(0,1.86)], g, 20, (.45,0,0))
    box('ta', (.30,.05,.34), dk, (-.05,-.34,.62), bev=.02); limb('pl', (-.05,-.37,.60), (-.05+(.10 if on else -.10),-.46,.72), .020, .020, mat('ro', (.75,.04,.02), .4), None, 8); limb('lu', (.04,-.365,.72), (.04,-.38,.72), .03, .03, mat('lv', (.2,1,.3), .3, emit=(.1,1,.2) if on else (1,.1,.02), es=4))
    tube('ca', [(.75,-.1,.15),(1.05,-.25,.03),(1.20,-.10,.03),(1.10,.15,.03)], .035, dk, 7)
@job('gen0', 2.8, 2.9, .75)
def _(): generador(False)
@job('gen1', 2.8, 2.9, .75)
def _(): generador(True)

@job('grabadora', 1.9, 2.3, .55)
def _():
    w = wood(); T = rust_paint('gt', (.012,.24,.22), .25, 5); I = rust_paint('gi', (.5,.47,.42), .2, 2); dk = mat('os', (.02,.015,.015), .8)
    box('ca', (.70,.50,.42), w, (0,0,.21), bev=.02); box('gr', (.62,.40,.16), T, (0,-.01,.51), (.12,0,.06), .03)
    for x in (-.15,.15): limb('ro', (x,-.02,.59), (x,-.025,.625), .115, .110, dk, None, 20); limb('ro', (x,-.02,.62), (x,-.025,.64), .035, .035, I, None, 12)
    limb('bo', (.24,-.20,.55), (.24,-.215,.555), .032, .030, mat('re', (1,.05,.02), .3, emit=(1,.04,.02), es=5))
    limb('as', (-.28,.20,0), (-.32,.22,1.45), .028, .020, w); v, F = grid(12, 8, lambda u, t: (-.32+u*.46, .22+.04*math.sin(u*6), 1.43-t*.28-.05*u+.02*math.sin(u*9)), False); obj('ba', v, F, mat('ban', (.62,.10,.02), .9), True, [('SOLIDIFY', dict(thickness=.01))])

@job('altar', 5.0, 5.2, 1.25, samples=56)
def _():
    m = crystal_mat(); r = random.Random(12)
    for i, (x, y, L, R, a, b) in enumerate(((0,.1,3.6,.46,.05,-.04),(-.62,0,2.5,.34,-.02,-.30),(.66,.05,2.8,.36,.02,.28),(-.30,-.55,1.7,.27,.28,-.12),(.42,-.60,1.5,.25,.30,.18),(-1.15,-.25,1.3,.24,.10,-.55),(1.20,-.2,1.4,.24,.10,.55),(.05,.65,2.2,.30,-.22,.0))): lathe('cr', [(R*.8,-.1),(R,L*.74),(.004,L)], m, 6, (x,y,0), (a,b,r.uniform(0,2)), smooth=False)
    for i in range(9): a = i/9*math.tau; boulder(140+i, .32+.12*(i%3), .6, (math.cos(a)*1.55, math.sin(a)*1.20, .08), None, 40)

def sal_mat():
    m = bpy.data.materials.new('sal'); m.use_nodes = True; n = N(m); p = n.pos(); f = n.noise(9, 8, .7, vec=p)
    n.set(Base_Color=n.mix(n.ramp(n.noise(1.7, 5, vec=p), [(.38,0.),(.66,1.)]), (.80,.64,.52), (.90,.84,.76)), Roughness=.6, Normal=n.bump(f, .8, .05), Subsurface_Weight=.2, Subsurface_Scale=.1); return m
@job('sal1', 3.2, 3.6, 1.0)
def _():
    m = sal_mat(); r = random.Random(3)
    for i, (x, y, R, s) in enumerate(((0,.1,.62,2.2),(.62,-.10,.42,1.7),(-.60,-.05,.45,1.4),(.20,-.50,.34,1.0),(-.35,-.55,.26,.8))): boulder(150+i, R, s, (x,y,R*s*.55), m, 70)
@job('sal2', 2.2, 1.5, .1)
def _():
    m = sal_mat(); [boulder(160+i, R, .6, (x,y,.06), m, 40) for i, (x, y, R) in enumerate(((-.35,.05,.42),(.40,-.05,.34),(.05,-.36,.22),(.62,.25,.18)))]

@job('espino', 3.6, 2.9, .7)
def _():
    m = mat('esp', (.085,.050,.035), .9, bump=.6, bscale=16, var=.4); t = mat('pua', (.45,.20,.10), .6); r = random.Random(21); c = mat('hj', (.16,.17,.05), .9, var=.4)
    for i in range(13):
        a = r.uniform(0, math.tau); L = r.uniform(.8,1.45); H0 = r.uniform(.7,1.45); b = a+r.uniform(-.7,.7); P = []
        for j in range(12): q = j/11; P.append((math.cos(a+(b-a)*q)*L*q, math.sin(a+(b-a)*q)*L*q*.8, H0*math.sin(q*2.75)+.05+.04*fbm((q*6,i,2))))
        tube('ra', P, [.060*(1-.7*j/11) for j in range(12)], m, 7)
        for j in range(1,11):
            for k in range(2): w = r.uniform(0, math.tau); p = Vector(P[j]); d = Vector((math.cos(w), math.sin(w)*.6, r.uniform(-.2,1))).normalized(); limb('pu', p, p+d*r.uniform(.12,.20), .016, .002, t, None, 5)
        if i%3 == 0: p = Vector(P[7]); [limb('ho', p+Vector((r.uniform(-.1,.1),r.uniform(-.1,.1),0)), p+Vector((r.uniform(-.2,.2),r.uniform(-.2,.2),r.uniform(.05,.18))), .035, .012, c, None, 6) for _ in range(5)]

@job('nido', 6.2, 4.4, .7, samples=48)
def _():
    m = bone(); s = mat('mo', (.30,.12,.05), 1, bump=.7, bscale=7, var=.25); r = random.Random(5); hu = mat('hue', (.62,.22,.06), .35, sub=.4, var=.3, bump=.2, emit=(1,.22,.03), es=.7)
    v, F = grid(90, 20, lambda u, t: (math.cos(u*math.tau)*(2.35-1.35*t), math.sin(u*math.tau)*(1.75-1.0*t), -.04+.62*math.sin(t*2.5)*(1+.30*fbm((math.cos(u*6.28)*2,math.sin(u*6.28)*2,t*2)))-.05*t)); obj('mo', v, F, s)
    for i in range(16):
        a = i/16*math.tau+r.uniform(-.1,.1); x, y = math.cos(a)*1.75, math.sin(a)*1.30
        if -2.0 < a-math.pi*1.5 < .35 and abs(a-4.7) < .35: continue
        L = r.uniform(.7,1.35); tube('co', [(x+math.cos(a)*.35*math.sin(q*2.2)*L, y+math.sin(a)*.28*math.sin(q*2.2)*L, .30+q*L-.0) for q in [j/8 for j in range(9)]], [.085*(1-.85*j/8)+.008 for j in range(9)], m, 8)
    for x, y, R in ((-.35,.15,.33),(.30,.25,.36),(.02,-.28,.30),(.70,-.12,.25),(-.72,-.20,.24)): lathe('hv', [(R*math.sin(q*math.pi), .10+R*1.3*(1-math.cos(q*math.pi))) for q in [j/12 for j in range(13)]], hu, 20, (x,y,0), (r.uniform(-.2,.2),r.uniform(-.2,.2),0))
    for i in range(3): boulder(170+i, .30, .7, ((-2.5,2.45,1.9)[i],(-.7,-.5,1.3)[i],.08), None, 40)

# ---------- auto en 8 direcciones: carro vacio, carroh con el heroe al volante ----------
def carro(k, d): buggy(k); bpy.data.objects['buggy'].rotation_euler = (0,0,d*math.pi/4)
for _d in range(8):
    job(f'carro{_d}', 4.6, 4.4, .65, samples=40)(lambda d=_d: carro(2, d)); job(f'carroh{_d}', 4.6, 4.4, .65, samples=40)(lambda d=_d: carro(3, d))

# ---------- personajes: cuerpo del heroe con otra ropa y cara propia ----------
def tela(nombre, a, b):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; n = N(m); p = n.pos(); z = n.add('SeparateXYZ', Vector=p)
    f = n.ramp(n.math('FRACT', n.math('MULTIPLY', (z,2), 5.0)), [(.0,0.),(.44,0.),(.46,1.),(.56,1.),(.58,0.)]); c = n.mix(n.ramp(n.noise(4, 6, .65, vec=p), [(.35,0.),(.7,.5)]), a, tuple(min(1,q*1.5) for q in a))
    n.set(Base_Color=n.mix(f, c, b), Roughness=.93, Normal=n.bump(n.noise(60, 3, vec=p), .4, .012), Subsurface_Weight=.08, Subsurface_Scale=.05); return m
GENTE = {'chayo': dict(capa=((.16,.018,.075),(.60,.30,.05)), buf=(.05,.17,.17), piel=(.30,.125,.06), pelo=(.55,.52,.48)),
         'chema': dict(capa=((.42,.19,.025),(.33,.035,.015)), buf=(.05,.12,.20), piel=(.36,.155,.075), pelo=(.035,.020,.014)),
         'luna':  dict(capa=((.44,.055,.018),(.75,.42,.10)), buf=(.010,.12,.125), piel=(.42,.19,.10), pelo=(.022,.012,.012)),
         'nico':  dict(capa=((.035,.075,.19),(.60,.33,.07)), buf=(.50,.16,.03), piel=(.31,.13,.062), pelo=(.028,.016,.012))}
# gesto: n tranquilo · t triste · f feliz · e enojado. Mueve cejas, boca y párpados
CEJA = {'n': (.060,.062), 't': (.076,.052), 'f': (.072,.070), 'e': (.050,.074)}
BOCA = {'n': (.036,-.066,4.5), 't': (.032,-.058,-6.), 'f': (.050,-.074,7.5), 'e': (.030,-.064,-2.)}
def persona(q, k, gesto='n'):
    root = vacio(); G = GENTE[q]; M = H.mats(); M['cape'] = tela('capa', *G['capa']); M['scarf'] = mat('buf', G['buf'], .9, var=.3, bump=.3); piel = mat('piel', G['piel'], .55, sub=.12, var=.08); M['skin'] = piel; pelo = mat('pelo', G['pelo'], .6, var=.3, bump=.5, bscale=40)
    H.dibujar_arma = lambda *a: None; P = H.pose('quieto', k); P['hr'] = V3((.18,-.34,.84+.012*math.sin(k/4*math.tau))) ; H.build(P, root, M)
    for o in list(bpy.context.scene.objects):
        if o.name.split('.')[0] in ('capucha','ribete','aro','lente','masc','cab','rollo','correa'): bpy.data.objects.remove(o, do_unlink=True)
    z = P['hip']+.755; c = lambda x, y, h: (.075+x, y, z+h); ng = mat('ojo', (.012,.008,.008), .15); bl = mat('blan', (.85,.80,.74), .4)
    limb('cue', (.04,0,z-.24), (.06,0,z-.05), .065, .06, piel, root, 14); limb('cara', c(0,0,-.035), c(.004,0,.045), .118, .130, piel, root, 28)
    for s in (-1,1):
        limb('bl', c(.103,s*.047,.022), c(.108,s*.047,.022), .025, .024, bl, root, 14); limb('oj', c(.115,s*.051,.020), c(.120,s*.0515,.020), .015, .014, ng, root, 12); limb('ce', c(.122,s*.024,CEJA[gesto][0]), c(.112,s*.074,CEJA[gesto][1]), .010, .008, pelo, root, 8); limb('or', c(-.005,s*.122,.0), c(-.008,s*.130,.02), .026, .028, piel, root, 10)
    limb('na', c(.120,0,.010), c(.136,0,-.020), .015, .021, piel, root, 10)
    if gesto in 'te':
        for s in (-1,1): limb('pa', c(.100,s*.047,.040), c(.111,s*.047,.040 if gesto == 't' else .043), .026, .020, piel, root, 12)      # párpado caído
    if q != 'chema': bw, bz, bk = BOCA[gesto]; tube('bo', [c(.118-.10*(y*y)*9, y, bz+y*y*bk) for y in (-bw,-bw/2,0,bw/2,bw)], .0095 if gesto == 'f' else .0075, mat('lab', (.36,.06,.04), .5), 6, root)
    if q == 'chayo':
        limb('pe', c(-.030,0,.030), c(-.022,0,.060), .132, .140, pelo, root, 24); limb('mo', c(-.135,0,.120), c(-.165,0,.150), .075, .070, pelo, root, 18); an = mat('an', (.60,.38,.10), .3, .8)
        for s in (-1,1): tube('le', [c(.131, s*.049+math.cos(a)*.036, .020+math.sin(a)*.034) for a in [i/16*math.tau for i in range(17)]], .0055, an, 6, root)
        limb('pu', c(.136,-.013,.022), c(.136,.013,.022), .005, .005, an, root, 6)
        v, F = grid(50, 12, lambda u, t: (.045+math.cos(u*math.tau)*(.13+.16*t), math.sin(u*math.tau)*(.15+.17*t), z-.17-.20*t+.012*math.sin(u*math.tau*9)*t)); obj('reb', v, F, mat('reb', (.05,.17,.17), .95, var=.35, bump=.4), True, [('SOLIDIFY', dict(thickness=.012))], root)
        limb('ba', (.36,-.36,.02), (.30,-.34,1.12), .024, .026, wood(), root); limb('bp', (.30,-.34,1.10), (.30,-.34,1.16), .05, .05, crystal_mat(), root, 6)
    if q == 'chema':
        limb('pe', c(-.030,0,.012), c(-.028,0,.040), .124, .128, pelo, root, 24); S = mat('som', (.42,.25,.10), .95, var=.3, bump=.6, bscale=40)
        lathe('so', [(0,.215),(.075,.21),(.105,.15),(.128,.06),(.135,.045),(.22,.040),(.29,.062),(.335,.10),(.34,.108),(.29,.050),(.13,.028),(0,.03)], S, 40, c(-.012,0,.055), (0,-.10,0), root); tube('ci', [c(-.012+math.cos(a)*.133, math.sin(a)*.133, .112+.013*math.cos(a)) for a in [i/20*math.tau for i in range(21)]], .013, M['scarf'], 6, root)
        for s in (-1,1): tube('bi', [c(.128,s*.006,-.045),c(.126,s*.038,-.050),c(.108,s*.072,-.066),c(.095,s*.090,-.056)], [.019,.022,.014,.004], pelo, 8, root)
        limb('ll', (.24,-.38,.90), (.34,-.40,.52), .022, .022, M['steel'], root, 8); limb('lc', (.34,-.40,.52), (.355,-.40,.47), .05, .05, M['steel'], root, 6)
    if q == 'luna':
        limb('pe', c(-.034,0,.028), c(-.026,0,.058), .134, .142, pelo, root, 24)
        for s in (-1,1): limb('me', c(.070,s*.092,.085), c(.030,s*.128,-.070), .036, .024, pelo, root, 10)
        tube('co', [c(-.13,0,.09),c(-.23,.02,.05),c(-.25,.05,-.12),c(-.22,.08,-.30),c(-.24,.10,-.44)], [.050,.062,.056,.044,.012], pelo, 12, root); limb('li', c(-.145,0,.088), c(-.165,.004,.082), .056, .056, M['scarf'], root, 12)
        tube('cin', [c(-.02+math.cos(a)*.140, math.sin(a)*.143, .098+.012*math.cos(a)) for a in [i/22*math.tau for i in range(23)]], .015, M['leather'], 6, root)
        for s in (-1,1): limb('gf', c(.108,s*.052,.112), c(.132,s*.053,.118), .044, .043, M['brass'], root, 16); limb('gl', c(.130,s*.053,.118), c(.137,s*.053,.120), .034, .033, M['lens'], root, 16)
    if q == 'nico':
        limb('pe', c(-.030,0,.030), c(-.022,0,.062), .131, .137, pelo, root, 24)
        for i, (x, y, h) in enumerate(((.06,-.05,.165),(.07,.02,.175),(.03,.07,.17),(.0,-.02,.19),(-.06,.05,.18),(-.05,-.07,.17))): limb('me', c(x-.03,y,h-.05), c(x+.035,y+.01,h), .042, .012, pelo, root, 10)
        tube('pañ', [c(-.012+math.cos(a)*.138, math.sin(a)*.141, .078+.010*math.cos(a)) for a in [i/22*math.tau for i in range(23)]], .021, M['scarf'], 6, root); limb('nu', c(-.150,.01,.075), c(-.20,.05,.02), .030, .012, M['scarf'], root, 8)
    return root, z
for _q in ('chayo','chema','luna'):
    for _k in range(4):
        def _f(q=_q, k=_k): persona(q, k)[0].rotation_euler = (0,0,math.radians({'chayo': 285, 'chema': 258, 'luna': 268}[q]))
        job(f'{_q}_{_k}', 2.6, 2.9, .75, samples=30)(_f)
# retratos para las conversaciones: de cerca y de frente
def retrato(root, z, giro=0):
    e = vacio(); root.parent = e; root.rotation_euler = (0,0,math.radians(270+giro)); root.scale = (3.1,)*3; root.location = (0,0,-z*3.1); e.rotation_euler = (math.radians(-30),0,0); e.location = (0,0,6)
for _q in GENTE:
    for _g in 'ntfe': job('cara_'+_q+('' if _g == 'n' else '_'+_g), 2.0, 2.0, 6*math.cos(ELEV)-.12, samples=56, shadow=False)(lambda q=_q, g=_g: retrato(*persona(q, 0, g), {'chayo': 12, 'chema': -14, 'luna': 14, 'nico': -12}[q]))
# la tumba de Nico: piedras, una cruz, su pañuelo y su ocarina
@job('tumba', 2.6, 2.8, .6)
def _():
    w = wood()
    for i in range(16): a = i/16*math.tau; boulder(300+i, .17+.05*(i%3), .7, (math.cos(a)*.78, .10+math.sin(a)*.50, .05), None, 40)
    for i in range(9): boulder(320+i, .20+.03*(i%2), .55, (-.45+.42*(i%3), -.12+.24*(i//3), .10), None, 40)
    limb('po', (0,.52,0), (.02,.54,1.40), .055, .045, w); limb('br', (-.40,.50,1.00), (.42,.51,1.05), .045, .042, w)
    pan = mat('pan', (.50,.16,.03), .9, var=.3, bump=.3); tube('pt', anillo(.085,1.05,14,.01,.53), .030, pan, 8); v, F = grid(10, 10, lambda u, t: (.05+u*.20+.03*math.sin(t*5), .44-.03*math.sin(u*4+t*3), 1.02-t*.42), False); obj('pn', v, F, pan, True, [('SOLIDIFY', dict(thickness=.012))])
    oc = mat('oc', (.02,.30,.27), .25, var=.2); limb('oc', (.12,-.52,.20), (.40,-.60,.21), .085, .050, oc, None, 20); limb('ob', (.22,-.55,.24), (.21,-.63,.33), .030, .024, oc, None, 12)
    for i in range(3): limb('oh', (.17+.07*i,-.585-.017*i,.285-.008*i), (.17+.07*i,-.59-.017*i,.292-.008*i), .012, .012, mat('neg', (.01,.01,.01), .9), None, 8)
# el Corazón: máquina antigua medio enterrada. 0 late mal · 1 arreglado · 2 apagado
def corazon(k):
    I = rust_paint('ci', (.22,.20,.19), .60, 5); T = rust_paint('ct', (.40,.20,.05), .35, 4); w = {0: ((1,.07,.02), 1.5), 1: ((.05,.85,.70), 1.1), 2: ((.05,.05,.06), 0)}[k]
    luz = mat('lz', tuple(q*.5 for q in w[0]), .2, emit=w[0], es=w[1]) if w[1] else mat('lz', (.035,.032,.04), .18)
    for i in range(12): a = i/12*math.tau; boulder(400+i, .42+.14*(i%3), .55, (math.cos(a)*2.0, math.sin(a)*1.55, .04), None, 40)
    lathe('ba', [(0,-.1),(1.55,-.1),(1.62,.22),(1.40,.34),(1.36,.60),(1.10,.66),(0,.66)], I, 36)
    for i in range(12): a = i/12*math.tau; limb('to', (math.cos(a)*1.50,math.sin(a)*1.50,.25), (math.cos(a)*1.50,math.sin(a)*1.50,.36), .065, .055, T, None, 6)
    # costillas curvas que abrazan el cristal
    for i in range(6):
        if i == 4 and k != 1: continue
        a = i/6*math.tau+.35; tube('co', [(math.cos(a)*r, math.sin(a)*r, z) for r, z in ((1.15,.55),(1.36,1.05),(1.34,1.65),(1.06,2.25),(.60,2.62))], [.13,.125,.115,.095,.06], I, 10); limb('cj', (math.cos(a)*1.35,math.sin(a)*1.35,1.28), (math.cos(a)*1.35,math.sin(a)*1.35,1.46), .165, .165, T, None, 12)
    if k != 1: tube('cq', [(-.55,-1.30,.62),(-.95,-1.62,.50),(-1.30,-1.85,.16)], [.12,.115,.09], I, 10)            # la costilla rota
    lathe('cr', [(.004,.70),(.52,1.18),(.62,1.62),(.40,2.12),(.004,2.52)], luz, 7, (0,0,0), (.05,-.04,.3), smooth=False)
    for i, (x, y, L, a, b) in enumerate(((.42,-.30,.95,.25,.40),(-.45,-.22,.85,.30,-.45),(.10,-.55,.70,.55,.05),(-.10,.45,.95,-.35,-.05))): lathe('cp', [(.15,.6),(.18,.6+L*.6),(.004,.6+L)], luz, 6, (x,y,0), (a*.35,b*.35,0), smooth=False)
    for i in range(5): a = i/5*math.tau+.1; tube('tb', [(math.cos(a)*1.2, math.sin(a)*1.0, .30),(math.cos(a)*1.75, math.sin(a)*1.35, .42),(math.cos(a)*2.25, math.sin(a)*1.7, .02)], .085, T, 8)
for _k in range(3): job(f'corazon{_k}', 6.4, 5.6, 1.0, samples=56)(lambda k=_k: corazon(k))
@job('cara_tu', 2.0, 2.0, 6*math.cos(ELEV)-.12, samples=56, shadow=False)
def _():
    root = vacio(); H.dibujar_arma = lambda *a: None; P = H.pose('quieto', 0); H.build(P, root, H.mats()); retrato(root, P['hip']+.72, -14)

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); sel = sys.argv[2:]
    for n, (f, w, h, up, k) in JOBS.items():
        if sel != ['todo'] and n not in sel: continue
        if os.environ.get('SEGUIR') and os.path.exists(f'{out}/{n}.json'): continue
        k = dict(k)
        if os.environ.get('RAPIDO'): k['samples'] = 10
        reset(); f(); render(n, w, h, up, out, **k)
        if k.get('shadow') is False: Image.new('RGBA', (1,1), (0,0,0,0)).save(f'{out}/{n}_s.png'); M = json.load(open(f'{out}/{n}.json')); M['s'] = [0,0]; json.dump(M, open(f'{out}/{n}.json','w'))
        print('LISTO', n, flush=True)
