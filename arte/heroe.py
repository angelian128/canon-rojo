"""Heroe encapuchado. Uso: python heroe.py salida [anim[:frame][:dir] ...]"""
import sys, math, random; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
import os; ARMA = os.environ.get('ARMA', 'machete')      # machete, lanza, martillo o arco
OUT = sys.argv[1]; ONLY = sys.argv[2:]
ANIM = {'quieto': 4, 'correr': 8, 'atacar': 6, 'esquivar': 5}
V3 = Vector

from heroe_util import knee

def otra_arma(P, anim, k):
    """cambia manos y direccion del arma segun ARMA"""
    if ARMA == 'lanza':
        if anim == 'quieto': P.update(hr=V3((.24,-.33,P['hr'].z+.17)), blade=V3((.10,-.04,1)))
        elif anim == 'correr': P.update(blade=V3((1,.10,.22)), hr=V3((P['hr'].x*.6,-.34,P['hr'].z)))
        elif anim == 'esquivar': P.update(blade=V3((-1,-.05,.12)))
        else:
            x = [-.16,-.30,.42,.60,.48,.14][k]; b = V3((1,.10,-.04)); hr = V3((x,[-.32,-.34,-.16,-.12,-.16,-.28][k],[1.04,1.06,1.04,1.02,1.02,1.0][k])); P.update(hr=hr, hl=hr+b*.34+V3((0,.06,0)), blade=b, twist=[-.5,-.75,.25,.45,.35,0][k], lean=[.05,0,.30,.40,.32,.15][k])
    elif ARMA == 'martillo':
        if anim == 'quieto': P.update(hr=V3((.26,-.24,P['hr'].z+.16)), hl=V3((.30,.08,.86)), blade=V3((-.55,-.28,.85)))
        elif anim == 'correr': P.update(hr=V3((.24,-.24,1.0+.02*(k%4))), blade=V3((-.62,-.25,.72)))
        elif anim == 'esquivar': P.update(blade=V3((-.8,-.2,.5)))
        else:
            hr = [V3((.10,-.14,1.32)),V3((-.02,-.10,1.50)),V3((.36,-.06,1.32)),V3((.56,-.06,.74)),V3((.54,-.06,.64)),V3((.34,-.16,.82))][k]; b = [V3((-.45,0,.88)),V3((-.86,0,.42)),V3((.62,0,.72)),V3((.92,0,-.36)),V3((.94,0,-.32)),V3((.80,-.2,.30))][k].normalized()
            P.update(hr=hr, hl=hr-b*.20+V3((0,.08,0)), blade=b, twist=[-.1,-.1,.05,.1,.1,0][k], lean=[-.08,-.18,.22,.52,.55,.30][k], hip=[.84,.88,.84,.70,.68,.78][k])
    elif ARMA == 'arco':
        if anim == 'quieto': P.update(hl=V3((.26,.34,.92)), hr=V3((.10,-.38,.80)), blade=V3((.25,0,1)))
        elif anim == 'correr': P.update(blade=V3((.6,0,.8)))
        elif anim == 'esquivar': P.update(blade=V3((.9,0,.35)))
        else: P.update(hl=V3((.62,.10,1.20)), hr=V3(([.34,.10,-.06,-.12,-.02,.10][k],-.10,1.20)), blade=V3((0,0,1)), twist=[-.35,-.7,-.85,-.75,-.5,-.25][k], lean=.06, hip=.86)
    P['k'] = k; P['anim'] = anim; return P

def dibujar_arma(P, hand, izq, M, root):
    b = P['blade'].normalized()
    if ARMA == 'machete': machete(b, hand, M, root)
    elif ARMA == 'lanza':
        a, z = hand-b*(.82 if P['anim'] != 'quieto' else .92), hand+b*(1.02 if P['anim'] == 'quieto' else 1.15); limb('asta', a, z, .024, .022, M['leather'], root, 10)
        sd = b.cross(V3((0,0,1))); sd = sd.normalized() if sd.length > .2 else V3((0,1,0)); up2 = sd.cross(b); V = [z-b*.06]; w = [(.10,.075),(.20,.065),(.42,.004)]
        for t, r in w: V += [z+b*t+up2*r, z+b*t+sd*r*.35, z+b*t-up2*r, z+b*t-sd*r*.35]
        F = [(0,1,2),(0,2,3),(0,3,4),(0,4,1)]+[(1+i*4+j, 5+i*4+j, 5+i*4+(j+1)%4, 1+i*4+(j+1)%4) for i in range(2) for j in range(4)]; obj('punta', V, F, M['steel'], False, parent=root)
        for i in range(3): limb('atad', z-b*(.05+i*.035), z-b*(.065+i*.035), .036, .036, M['scarf'], root, 10)
    elif ARMA == 'martillo':
        a, z = hand-b*.34, hand+b*.66; limb('asta', a, z, .028, .030, M['leather'], root, 10); sd = b.cross(V3((0,1,0))); sd = sd.normalized() if sd.length > .1 else V3((1,0,0)); R3 = Matrix((sd, V3((0,1,0)), b)).transposed()
        o = box('cabeza', (.46,.24,.24), M['steel'], (0,0,0), (0,0,0), .03, root); o.matrix_local = Matrix.Translation(z)@R3.to_4x4()
        for s in (-1, 1): q = box('aro', (.05,.29,.29), M['brass'], (0,0,0), (0,0,0), .015, root); q.matrix_local = Matrix.Translation(z+sd*s*.15)@R3.to_4x4()
    else:
        c = izq; tira = P['anim'] == 'atacar' and P['k'] < 3; fd = V3((1,0,0)); fd = (fd-b*fd.dot(b)).normalized(); cur = .20 if tira else .14
        pts = [c+fd*(.04-cur*t*t*1.15)+b*(t*.60) for t in [i/14*2-1 for i in range(15)]]; tube('arco', pts, [.012+.020*(1-abs(i/7-1)) for i in range(15)], M['steel'], 8, root); limb('emp', c-b*.07, c+b*.07, .034, .034, M['scarf'], root, 10)
        mid = hand if tira else (pts[0]+pts[-1])/2; tube('cuerda', [pts[0], mid, pts[-1]], .006, mat('cu', (.75,.65,.48), .9), 5, root)
        if tira: d = (c-hand).normalized(); limb('fl', hand, c+d*.22, .011, .011, M['leather'], root, 6); limb('pt', c+d*.20, c+d*.32, .030, .004, M['steel'], root, 6)

def machete(b, hand, M, root):
    sd = b.cross(V3((0,0,1))); sd = sd.normalized() if sd.length > .05 else V3((0,1,0)); e2 = sd.cross(b)
    limb('mango', hand-b*.10, hand+b*.10, .024, .026, M['leather'], root)
    prof = [(.10,-.035,.035),(.16,-.05,.05),(.45,-.055,.065),(.72,-.05,.085),(.86,-.02,.075),(.93,.05,.055)]; V, F = [], []
    for x, lo, hi in prof: c = hand+b*x; V += [c+e2*lo+sd*.003, c+e2*hi+sd*.012, c+e2*hi-sd*.012, c+e2*lo-sd*.003]
    for i in range(len(prof)-1):
        for j in range(4): F.append((i*4+j, i*4+(j+1)%4, i*4+4+(j+1)%4, i*4+4+j))
    F += [(3,2,1,0), tuple(range(len(V)-4, len(V)))]; obj('hoja', V, F, M['steel'], False, parent=root)

def pose(anim, k):
    """x = adelante, y = izquierda, z = arriba."""
    P = dict(lean=.05, hip=.88, twist=0, trail=0, roll=0, sway=0)
    p = k/ANIM[anim]; t2 = math.tau
    if anim == 'quieto':
        b = math.sin(p*t2); P.update(fl=V3((.05,.13,.07)), fr=V3((-.07,-.14,.07)), hip=.915+.006*b, sway=.02*math.sin(p*t2+1), hr=V3((.20,-.40,.80+.012*b)), hl=V3((.18,.36,.84+.012*b)), blade=V3((.55,-.12,-.62)))
    elif anim == 'correr':
        def ft(q, y):
            c = math.cos(q*t2); s = math.sin(q*t2); return V3((.40*c, y, .07+max(0, -s)*.30+(.05 if c > .7 else 0)))
        s = math.cos(p*t2); P.update(fl=ft(p, .10), fr=ft(p+.5, -.10), hip=.84+.045*abs(math.sin(p*t2)), lean=.30, twist=.18*s, trail=.34, sway=.05*math.sin(p*2*t2),
            hr=V3((.12+.26*s, -.36, .86+.06*s)), hl=V3((.14-.30*s, .33, .92-.08*s)), blade=V3((-.75, -.35, -.25)))
    elif anim == 'atacar':
        a = [1.9, 2.25, .9, -.45, -1.25, -1.0][k]; r = [.42,.44,.66,.66,.52,.42][k]; z = [1.25,1.32,1.12,.98,.90,.86][k]; a = -a      # barrido de derecha a izquierda
        P.update(fl=V3((.32,.16,.07)) if k > 1 else V3((.12,.16,.07)), fr=V3((-.24,-.17,.07)), hip=.80, lean=[.0,-.06,.25,.34,.30,.18][k], twist=[-.5,-.7,.1,.5,.6,.35][k], trail=[0,0,.12,.16,.08,0][k], sway=[0,-.05,.0,.12,.10,.03][k],
            hr=V3((math.cos(a)*r+.08, math.sin(a)*r, z)), hl=V3((-.05,.40,.95)), blade=V3((math.cos(a+.15), math.sin(a+.15), [.55,.6,.12,-.05,-.18,-.2][k])))
    else:
        q = [.35,.8,1,.8,.35][k]
        P.update(fl=V3((.42*q+.05,.12,.07+.05*q)), fr=V3((-.62*q,-.12,.09+.12*q)), hip=.86-.30*q, lean=.25+.62*q, trail=.48*q, twist=.1, hr=V3((-.05-.3*q,-.40,.86-.25*q)), hl=V3((.42*q+.1,.26,.80-.28*q)), blade=V3((-.85,-.25,.05)))
    return otra_arma(P, anim, k)

def mats():
    M = {}
    def cloth(name, a, b, sc=3.0, fine=60):
        m = bpy.data.materials.new(name); m.use_nodes = True; n = N(m); p = n.pos()
        c = n.mix(n.ramp(n.noise(sc, 6, .65, vec=p), [(.38, 0.), (.68, 1.)]), a, b)
        z = n.add('SeparateXYZ', Vector=p)
        c = n.mix(n.ramp((z, 2), [(.50, .55), (.82, 0.)]), c, (.42, .22, .10))                  # polvo abajo
        n.set(Base_Color=c, Roughness=.92, Normal=n.bump(n.noise(fine, 3, vec=p), .4, .012), Sheen_Weight=.25, Subsurface_Weight=.08, Subsurface_Scale=.05); return m
    M['cape'] = cloth('capa', (.007,.055,.066), (.020,.125,.130)); M['scarf'] = cloth('bufanda', (.36,.022,.010), (.56,.070,.018))
    M['pants'] = mat('pant', (.10,.070,.050), .9, var=.3, bump=.3); M['skin'] = mat('venda', (.26,.16,.095), .9, var=.25, bump=.3, bscale=40)
    M['boot'] = mat('bota', (.045,.026,.017), .6, var=.4); M['leather'] = mat('cuero', (.17,.075,.03), .6, var=.3, bump=.3)
    M['black'] = mat('negro', (.006,.005,.006), .9); M['steel'] = rust_paint('hoja', (.52,.50,.47), .28, 4); M['lens'] = mat('lente', (.9,.35,.05), .15, emit=(1,.40,.06), es=2.6); M['brass'] = mat('laton', (.45,.27,.09), .35, .8)
    M['roll'] = mat('rollo', (.27,.17,.085), .95, var=.25, bump=.4, bscale=30)
    return M

def build(P, root, M):
    lean = Matrix.Rotation(P['lean'], 3, 'Y'); tw = Matrix.Rotation(P['twist'], 3, 'Z'); hip = V3((0, 0, P['hip'])); fwd = V3((1,0,0))
    up = lambda x, y, z: hip+lean@(tw@V3((x, y, 0))+V3((0, 0, z)))                    # punto del torso
    # piernas
    for s, f in ((1, P['fl']), (-1, P['fr'])):
        h = hip+V3((0, s*.10, 0)); k, a = knee(h, f+V3((0,0,.06)), .44, .43, fwd)
        limb('muslo', h, k, .10, .075, M['pants'], root); limb('canilla', k, a, .078, .062, M['boot'], root); limb('rod', k-V3((.0,0,.02)), k+V3((.03,0,.03)), .082, .078, M['leather'], root)
        pit = -max(0, (a.z-.14))*1.6; d = V3((math.cos(pit), 0, math.sin(pit))); limb('pie', a-d*.05-V3((0,0,.045)), a+d*.15-V3((0,0,.05)), .072, .058, M['boot'], root)
    limb('torso', up(0,0,.02), up(0,0,.50), .165, .19, M['leather'], root)
    # brazos
    hands = {}
    for s, h in ((1, P['hl']), (-1, P['hr'])):
        sh = up(0, s*.21, .50); e, w = knee(sh, h, .29, .30, V3((-.6, s*.5, -.5)))
        limb('brazo', sh, e, .080, .062, M['cape'], root); limb('ante', e, w, .062, .050, M['skin'], root); limb('mano', w, w+(w-e).normalized()*.06, .055, .048, M['leather'], root)
        hands[s] = w+(w-e).normalized()*.05
        if s < 0: hand = hands[s]
    dibujar_arma(P, hand, hands[1], M, root)
    # poncho
    tr, sw = P['trail'], P['sway']; rnd = random.Random(2); tat = [rnd.uniform(-1, 1) for _ in range(40)]
    def cape(u, t):
        th = u*math.tau; c, s = math.cos(th), math.sin(th); g = t**.8
        rx = .10+.25*g; ry = .13+.27*min(1, g*1.25)-.02*t; fold = 1+(.085*math.sin(th*7+1.3)+.05*math.sin(th*12+t*3))*t**1.3
        z = .60-.10*g-.64*t**1.5
        q = up(c*rx*fold, s*ry*fold, z)
        q.x -= tr*t*t*(1.15 if c < 0 else .45); q.y += sw*t*t*1.4+.05*tr*math.sin(th*3+sw*30)*t*t
        q.z += tr*.62*t*t*max(0, -c)**.7+.02*tr*math.sin(th*9+sw*40)*t
        if t > .97: q.z += .055*tat[int(u*40) % 40]
        q.z = max(q.z, .10); return q
    v, F = grid(120, 34, cape); obj('poncho', v, F, M['cape'], True, [('SOLIDIFY', dict(thickness=.014))], root)
    # capucha
    hd = up(.035, 0, .74); Rm = lean.copy(); Rm = Matrix.Rotation(P['lean']*.35, 3, 'Y')@Matrix.Rotation(P['twist']*.4, 3, 'Z')
    H = lambda x, y, z: hd+Rm@V3((x, y, z))
    limb('cab', H(.0,0,-.03), H(.015,0,.03), .125, .125, M['black'], root, 20)
    def hood(u, t):                                       # u alrededor de la abertura, t hacia atras
        a = u*math.tau; y, z = math.cos(a), math.sin(a); g = t
        w = (.135+.055*math.sin(min(1, g*1.5)*math.pi/2))*math.sqrt(max(0, 1-max(0, (g-.42)/.58)**2.1)); hh = w*1.16
        x = .150-.34*g+.03*z*(1-g)-.03*(1-g)*(z < 0); drop = -.05*g*g+(.05 if z > 0 else 0)*g*(1-g)*4*.4
        n = 1+.03*math.sin(a*5+g*6)*g
        return H(x-.02*max(0, g-.8)*5*.5, y*w*n, z*hh*n+drop+.012)
    v, F = grid(56, 26, hood); obj('capucha', v, F, M['cape'], True, [('SOLIDIFY', dict(thickness=.018, offset=1))], root)
    tube('ribete', [hood(i/40, 0) for i in range(41)], .015, M['leather'], 8, root)
    for s in (-1, 1):
        c = H(.128, s*.052, .012); d = (Rm@V3((1, s*.22, -.05))).normalized(); limb('aro', c-d*.02, c+d*.004, .043, .043, M['brass'], root, 16); limb('lente', c, c+d*.013, .034, .033, M['lens'], root, 16)
    limb('masc', H(.095,0,-.075), H(.128,0,-.07), .066, .05, M['leather'], root, 16)
    # bufanda
    for j, (z, r) in enumerate(((.575,.150),(.625,.140))): tube('buf', [up(math.cos(a)*r*1.05+.012, math.sin(a)*r*1.12, z+.018*math.sin(a*2+j*2)) for a in [i/26*math.tau for i in range(27)]], .052, M['scarf'], 12, root)
    st = up(-.13, .07, .60); wv = tr+.12
    def tail(u, t): 
        q = V3((-.02-(.06+wv*.95)*t, .05*t+.05*math.sin(t*5+sw*40)*t, -.50*t*(1-min(.9, tr*1.6))+.05*math.sin(t*6+sw*50)*t)); return st+q+V3((0, .55, .8))*(u-.5)*(.09+.03*t)
    v, F = grid(8, 24, tail, False); obj('cola', v, F, M['scarf'], True, [('SOLIDIFY', dict(thickness=.014))], root)
    # equipaje
    limb('rollo', up(-.245,-.22,.47), up(-.245,.22,.47), .085, .085, M['roll'], root, 18)
    for s in (-.13, .13): tube('correa', [up(-.245+math.cos(a)*.092, s, .47+math.sin(a)*.092) for a in [i/16*math.tau for i in range(17)]], .013, M['leather'], 8, root)

def main():
    import os; os.makedirs(OUT, exist_ok=True)
    for an, n in ANIM.items():
        for k in range(n):
            sel = [d for d in range(8) if not ONLY or any((an, str(k), str(d))[:len(o.split(':'))] == tuple(o.split(':')) for o in ONLY)]
            if os.environ.get('SEGUIR'): sel = [d for d in sel if not os.path.exists(f'{OUT}/{an}_{k}_{d}.json')]
            if not sel: continue
            reset(); root = bpy.data.objects.new('raiz', None); bpy.context.scene.collection.objects.link(root)
            build(pose(an, k), root, mats())
            for d in sel:
                root.rotation_euler = (0, 0, d*math.pi/4); render(f'{an}_{k}_{d}', 2.7 if ARMA == 'machete' else 4.4, 2.7 if ARMA == 'machete' else 3.8, .55, OUT, samples=26)
            print('LISTO', an, k, flush=True)
if __name__ == "__main__" or not ONLY: main()
