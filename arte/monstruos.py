"""Monstruos en 8 direcciones. Uso: python monstruos.py salida [tipo[:anim[:cuadro[:dir]]] ...]"""
import sys, math, random; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
import estaticos as est
from heroe_util import knee
OUT = sys.argv[1]; ONLY = sys.argv[2:]; V3 = Vector; T2 = math.tau

def glow(n, c, s): return mat(n, c, .3, emit=c, es=s)

def slime(a, k, R):
    q = [(1.10,.84,0),(.92,1.16,.10),(.96,1.10,.20),(1.14,.76,0)][k] if a == 'andar' else [(1.2,.68,0),(.84,1.30,.16)][k]
    w, h, up = q; m = bpy.data.materials.new('baba'); m.use_nodes = True; n = N(m); p = n.pos()
    n.set(Base_Color=n.ramp(n.noise(2.2, 4, vec=p), [(.35, (.16,.012,.20)), (.65, (.46,.05,.42))]), Roughness=.10, Subsurface_Weight=.45, Subsurface_Scale=.15, Coat_Weight=.6, Normal=n.bump(n.noise(3.5, 3, vec=p), .25, .05), Emission_Color=(.45,.03,.45), Emission_Strength=.10)
    def f(u, t):
        th = u*T2; ph = t*math.pi*.5; r = .40*w*(math.cos(ph)**.62)*(1+.05*math.sin(th*3+k)+.10*max(0, .18-t)*5*(.5+.5*math.sin(th*7+k*2))); return (math.cos(th)*r, math.sin(th)*r, up+.02+math.sin(ph)*.56*h)
    v, F = grid(56, 26, f); obj('cuerpo', v, F, m, parent=R)
    e = glow('ojo', (1,.72,.10), 3.0); z = up+.30*h; blk = mat('boca', (.03,.0,.04), .5); b = est.bone()
    for s in (-1, 1): limb('oj', (.30*w, s*.13*w, z+.04), (.345*w, s*.135*w, z+.05), .062, .058, e, R, 14); limb('pu', (.385*w, s*.135*w, z+.05), (.405*w, s*.135*w, z+.05), .022, .02, blk, R, 8)
    tube('bo', [(.385*w*math.cos(s), .36*w*math.sin(s), z-.09-.03*math.cos(s*5)) for s in [i/8*.8-.4 for i in range(9)]], .022, blk, 8, R)
    r = random.Random(3)
    for i in range(3): x = T2*i/3+1.9; limb('hu', (math.cos(x)*.20*w, math.sin(x)*.20*w, up+.42*h), (math.cos(x)*.36*w, math.sin(x)*.36*w, up+.62*h), .028, .020, b, R, 8)
    for i in range(6):
        x = r.uniform(0, T2); limb('bu', (math.cos(x)*.33*w, math.sin(x)*.33*w, up+.20*h), (math.cos(x)*.345*w, math.sin(x)*.345*w, up+.22*h), .045, .04, m, R, 10)

def fur():
    m = bpy.data.materials.new('pelo'); m.use_nodes = True; n = N(m); p = n.pos(); q = n.pos(1); q.inputs['Scale'].default_value = (4, 22, 22)
    c = n.mix(n.ramp(n.noise(2.5, 5, vec=p), [(.35, 0.), (.7, 1.)]), (.030,.022,.026), (.13,.085,.075)); n.set(Base_Color=c, Roughness=.9, Normal=n.bump(n.noise(3, 6, .7, vec=q), .8, .03)); return m
def lobo(a, k, R):
    m = fur(); b = est.bone(); eye = glow('ojo', (1,.10,.02), 6); rnd = random.Random(5)
    if a == 'andar':
        p = k/6; s = math.sin(p*T2); bob = .04*math.sin(p*T2*1); pit = .10*math.cos(p*T2); H = .60+bob
        ft = lambda q, x, y: V3((x+.27*math.cos(q*T2), y, .05+max(0, -math.sin(q*T2))*.18)); F = [ft(p,.36,.12), ft(p+.15,.36,-.12), ft(p+.5,-.36,.12), ft(p+.65,-.36,-.12)]; head = 0
    elif k == 0: pit = -.16; H = .46; F = [V3((.52,.15,.05)), V3((.50,-.15,.05)), V3((-.36,.15,.05)), V3((-.40,-.15,.05))]; head = -.06
    else: pit = .22; H = .84; F = [V3((.78,.12,.62)), V3((.74,-.12,.58)), V3((-.80,.12,.42)), V3((-.84,-.12,.38))]; head = .04
    M = Matrix.Rotation(-pit, 3, 'Y'); P = lambda x, y, z: V3((0,0,H))+M@V3((x, y, z))
    pr = [(-.50,.05,.02),(-.44,.13,.0),(-.25,.155,-.02),(.0,.16,-.03),(.22,.20,-.01),(.40,.20,.05),(.52,.14,.12),(.60,.10,.17)]
    V, Fc = [], []; nn = 22
    for x, r, z in pr:
        for j in range(nn): t = j/nn*T2; V.append(P(x, math.cos(t)*r*.82, z+math.sin(t)*r*1.12))
    for i in range(len(pr)-1):
        for j in range(nn): Fc.append((i*nn+j, (i+1)*nn+j, (i+1)*nn+(j+1)%nn, i*nn+(j+1)%nn))
    Fc += [tuple(range(nn)), tuple(reversed(range((len(pr)-1)*nn, len(pr)*nn)))]; obj('lomo', V, Fc, m, True, [('SUBSURF', dict(levels=1, render_levels=1))], R)
    for (x, y), f in zip(((.36,.12),(.36,-.12),(-.38,.11),(-.38,-.11)), F):
        h = P(x, y, -.02); kn, an = knee(h, f, .30, .32, V3((-1 if x > 0 else 1, 0, .1))); limb('ma', h, kn, .095 if x < 0 else .08, .048, m, R); limb('pt', kn, an, .046, .032, m, R); limb('pi', an, an+V3((.07,0,-.02)), .042, .034, m, R)
    c = P(.70, 0, .26+head); limb('cu', P(.45,0,.10), c, .15, .115, m, R); D = (M@V3((1,0,-.18))).normalized(); limb('cr', c, c+D*.10, .125, .105, m, R, 16); limb('ho', c+D*.12, c+D*.30, .070, .045, b, R, 14)
    limb('fr', c+D*.02+V3((0,0,.055)), c+D*.14+V3((0,0,.035)), .085, .065, b, R, 14); limb('md', c+D*.08+V3((0,0,-.075)), c+D*.25+V3((0,0,-.10 if a == 'andar' else -.15)), .042, .028, b, R)
    for s in (-1, 1):
        limb('oj', c+D*.12+V3((0,s*.066,.045)), c+D*.135+V3((0,s*.07,.045)), .026, .024, eye, R, 10); q = c+V3((-.02, s*.075, .09)); tube('or', [q, q+V3((-.03,s*.03,.09)), q+V3((-.06,s*.045,.17))], [.045,.032,.004], m, 8, R)
    tl = [P(-.48,0,.03)]; sw = math.sin(k/6*T2)*.06
    for i in range(1, 7): t = i/6; tl.append(P(-.48-.48*t, sw*t*2, .03+(.10 if a == 'andar' else .2)*math.sin(t*2.4)-.12*t*t))
    tube('co', tl, [.045,.065,.085,.085,.07,.045,.008], m, 10, R)
    tv, tf = [], []                                    # melena
    for i in range(330):
        x = rnd.uniform(-.42,.66); an = rnd.gauss(math.pi/2, .75); r = .17 if x < .5 else .13; q = P(x, math.cos(an)*r*.8, .03+(max(0, x-.4)*.7)+math.sin(an)*r*1.08); d = (M@V3((-1, math.cos(an)*.6, .75*max(.1, math.sin(an))))).normalized()*rnd.uniform(.08,.17); o = d.orthogonal().normalized()*.011; z = len(tv); tv += [q-o, q+o, q+d]; tf.append((z,z+1,z+2))
    obj('mel', tv, tf, m, False, parent=R)

def esqueleto(a, k, R):
    b = est.bone(); dk = mat('os', (.02,.012,.01), .9); eye = glow('ojo', (.10,1,.55), 6); cl = mat('trapo', (.20,.035,.02), .95, var=.35, bump=.5, bscale=25); w = est.wood(); fw = V3((1,0,0))
    if a == 'andar':
        p = k/6; ft = lambda q, y: V3((.26*math.cos(q*T2), y, .05+max(0, -math.sin(q*T2))*.16)); fl, fr = ft(p,.10), ft(p+.5,-.10); hp = .80+.02*math.sin(p*T2*2); ln = .10; tw = .12*math.cos(p*T2); hl = V3((.34,.24,.92)); hr = V3((.05-.12*math.cos(p*T2),-.32,.78))
    else: fl, fr = V3((.20,.12,.05)), V3((-.20,-.12,.05)); hp = .80; ln = 0; tw = -.6; hl = V3((.58,.06,1.18)); hr = V3((.06 if k == 0 else -.10, -.10, 1.20))
    hip = V3((0,0,hp)); L = Matrix.Rotation(ln, 3, 'Y'); W = Matrix.Rotation(tw, 3, 'Z'); up = lambda x, y, z: hip+L@(W@V3((x, y, 0))+V3((0,0,z)))
    for s, f in ((1,fl),(-1,fr)): h = hip+V3((0,s*.09,-.02)); kn, an = knee(h, f+V3((0,0,.04)), .40, .40, fw); limb('fe', h, kn, .040, .030, b, R); limb('ti', kn, an, .034, .026, b, R); limb('ro', kn, kn+V3((.01,0,0)), .042, .040, b, R); limb('pi', an, an+V3((.15,0,-.03)), .034, .024, b, R)
    tube('col', [up(-.03+.03*math.sin(i*.6), 0, i*.085) for i in range(8)], .034, b, 10, R); limb('pel', up(0,-.09,.01), up(0,.09,.01), .065, .065, b, R)
    for i in range(5):
        z = .27+i*.065; r = (.105,.135,.150,.145,.115)[i]; tube('cos', [up(math.cos(t)*r*.85+.02, math.sin(t)*r*1.15, z-.05*(1-abs(t)/math.pi)) for t in [j/16*5.0-2.5 for j in range(17)]], .017, b, 7, R)
    limb('hom', up(-.02,-.19,.56), up(-.02,.19,.56), .034, .034, b, R)
    for s, h in ((1,hl),(-1,hr)): sh = up(0,s*.20,.55); e, q = knee(sh, h, .28, .28, V3((-.5,s*.6,-.6))); limb('hu', sh, e, .032, .025, b, R); limb('cb', e, q, .028, .022, b, R); limb('mn', q, q+(q-e).normalized()*.05, .036, .028, b, R)
    c = up(.05,0,.74); est.boulder(5, .135, 1.02, tuple(c), b, 26, (1.0,.88)); o = R; bpy.context.scene.objects[-1].parent = None
    for ob in [x for x in bpy.context.scene.objects if x.name.startswith('roca')]: ob.parent = R
    limb('mj', c+V3((.06,0,-.10)), c+V3((.10,0,-.115)), .070, .055, b, R)
    for s in (-1,1): limb('cu', c+V3((.10,s*.05,.005)), c+V3((.122,s*.052,.005)), .036, .034, dk, R, 12); limb('oj', c+V3((.135,s*.052,.005)), c+V3((.142,s*.052,.005)), .015, .014, eye, R, 8)
    def cap(u, t): th = u*T2; r = .155+.03*t; back = max(0, -math.cos(th)); return c+V3((math.cos(th)*r*(.9+.25*back)-.02-.07*t*back, math.sin(th)*r, .13*math.cos(t*1.45)-(.20*t*t*(back*1.3-.05)))) if t > .02 else c+V3((-.02,0,.155))
    v, F = grid(36, 12, cap); obj('cap', v, F, cl, True, [('SOLIDIFY', dict(thickness=.012))], R)
    r2 = random.Random(4); tt = [r2.uniform(-.05,.05) for _ in range(30)]
    v, F = grid(48, 8, lambda u, t: hip+V3((math.cos(u*T2)*(.11+.07*t)*(1+.10*math.sin(u*T2*6)), math.sin(u*T2)*(.14+.07*t)*(1+.10*math.sin(u*T2*6)), .05-.30*t+(tt[int(u*30)%30] if t > .9 else 0)))); obj('fal', v, F, cl, True, [('SOLIDIFY', dict(thickness=.01))], R)
    # arco
    ax = V3((0,0,1)) if a == 'atacar' else V3((.45,0,.9)).normalized(); fd = V3((1,0,0)) if a == 'atacar' else ax.cross(V3((0,1,0))).normalized()*1; fd = fd if fd.x > 0 else -fd
    pts = [hl+fd*(.05-.24*(t*t))+ax*(t*.52) for t in [i/12*2-1 for i in range(13)]]; tube('arco', pts, [.012+.014*(1-abs(i/6-1)) for i in range(13)], w, 8, R)
    mid = hr if (a == 'atacar' and k == 0) else (pts[0]+pts[-1])/2; tube('cu', [pts[0], mid, pts[-1]], .005, mat('cu', (.7,.6,.45), .9), 5, R)
    if a == 'atacar' and k == 0: limb('fl', hr, hl+V3((.18,0,0)), .010, .010, w, R, 6); limb('pf', hl+V3((.18,0,0)), hl+V3((.27,0,0)), .026, .004, b, R, 6)

def golem(a, k, R):
    m = rock_mat(17, tint=(.62,.70,.85), scale=1.2); cy = glow('gr', (.05,.95,.85), 3.2)
    def rk(seed, r, sq, loc, st=(1,1)): est.boulder(seed, r, sq, loc, m, 34, st)
    if a == 'andar': p = k/4; s = math.sin(p*T2); fl, fr = V3((.26*s,.30,.10+max(0,math.cos(p*T2))*.10)), V3((-.26*s,-.30,.10+max(0,-math.cos(p*T2))*.10)); ln = .12; H = .98+.03*abs(s); al, ar = V3((.22-.24*s,.80,.62)), V3((.22+.24*s,-.80,.62)); rl = .05*s
    else: fl, fr = V3((.10,.34,.10)), V3((-.06,-.34,.10)); ln = [-.16,-.26,.55][k]; H = [1.02,1.10,.82][k]; rl = 0; al, ar = [(V3((-.05,.66,1.70)), V3((-.05,-.66,1.70))), (V3((-.10,.36,2.22)), V3((-.10,-.36,2.22))), (V3((1.05,.24,.24)), V3((1.05,-.24,.24)))][k]
    L = Matrix.Rotation(ln, 3, 'Y')@Matrix.Rotation(rl, 3, 'X'); P = lambda x, y, z: V3((0,0,H))+L@V3((x,y,z))
    for s, f in ((1,fl),(-1,fr)): h = V3((0,s*.24,H-.32)); rk(20+s, .20, 1.1, tuple((h+f)/2+V3((.05,0,.05)))); rk(23+s, .24, .65, tuple(f+V3((.05,0,.02))), (1.2,1))
    rk(27, .60, .86, tuple(P(0,0,.28)), (.85,1.12)); rk(28, .36, .75, tuple(P(0,0,-.22)), (.9,1.1)); rk(29, .25, .95, tuple(P(.30,0,.80)))
    for s, h in ((1,al),(-1,ar)): sh = P(0,s*.62,.55); rk(33+s, .29, .85, tuple(sh)); md = (sh+h)/2+V3((-.06,s*.08,.02)); rk(36+s, .18, 1.1, tuple(md)); rk(39+s, .32, .95, tuple(h))
    for o in [x for x in bpy.context.scene.objects if x.name.startswith('roca')]: o.parent = R
    hd = P(.30,0,.80)
    for s in (-1,1): limb('oj', hd+L@V3((.215,s*.085,.03)), hd+L@V3((.235,s*.09,.03)), .042, .038, cy, R, 10)
    r = random.Random(8)
    for i in range(6):
        x, y = r.uniform(-.38,-.05), r.uniform(-.42,.42); q = P(x, y, .62); d = (L@V3((x*.8-.2, y*.7, 1))).normalized(); z = r.uniform(.22,.42); tube('cr', [q-d*.12, q+d*z*.65, q+d*z], [.055,.07,.004], cy if i % 3 == 0 else est.crystal_mat(), 6, R)
    for i in range(5): y = -.25+i*.12; tube('gt', [P(.50-.10*abs(y)*2, y, .45-.16*(i%2)), P(.53-.10*abs(y)*2, y+.06, .30), P(.50-.10*abs(y)*2, y+.10, .16+.1*(i%2))], .018, cy, 6, R)

def zorro(a, k, R):
    def pelo(n0, c1, c2):
        m = bpy.data.materials.new(n0); m.use_nodes = True; n = N(m); p = n.pos(1); p.inputs['Scale'].default_value = (6, 30, 30); q = n.noise(3, 5, .7, vec=p); n.set(Base_Color=n.mix(n.ramp(q, [(.35, 0.), (.7, 1.)]), c1, c2), Roughness=.9, Normal=n.bump(q, .5, .012), Sheen_Weight=.3); return m
    m = pelo('arena', (.50,.24,.075), (.80,.47,.20)); w = pelo('crema', (.74,.58,.40), (.92,.80,.62)); dk = mat('negro', (.012,.008,.008), .3); pk = mat('rosa', (.62,.26,.20), .8); rj = mat('panu', (.50,.04,.015), .9, bump=.4)
    L = lambda a, b, ra, rb, mt=m, n=12: limb('z', a, b, ra, rb, mt, R, n)
    if a == 'sentado':
        by = .01*math.sin(k*math.pi); L((-.10,0,.13), (.06,0,.30), .125, .095); L((-.13,0,.10), (-.10,0,.13), .13, .13)
        for s in (-1,1): L((.08,s*.05,.24), (.12,s*.055,.03), .038, .026); L((.12,s*.055,.025), (.16,s*.055,.022), .028, .024, dk); L((-.12,s*.09,.09), (.02,s*.12,.05), .075, .035); L((.02,s*.12,.03), (.08,s*.12,.025), .032, .026)
        c = V3((.12,0,.45+by)); tl = [V3((-.20,0,.08)), V3((-.32,.06,.06)), V3((-.36,.18,.07)), V3((-.26,.28,.08)), V3((-.12,.31,.08))]; L((.07,0,.25), (.10,0,.32), .075, .062, w)
    else:
        q = k/6*T2 if a == 'andar' else 0; at = a == 'morder'; H = .27+.02*math.sin(q*2)+(.05 if at and k else 0); pit = (.12 if at and k else -.06 if at else .05*math.sin(q))
        P = lambda x, y, z: V3((0,0,H))+Matrix.Rotation(-pit, 3, 'Y')@V3((x,y,z)); L(P(-.17,0,0), P(.14,0,.01), .092, .098); L(P(.0,0,-.02), P(.16,0,-.015), .082, .085, w)
        for i, (x, y) in enumerate(((.14,.055),(.14,-.055),(-.18,.055),(-.18,-.055))):
            ph = q+[0,.9,math.pi,math.pi+.9][i]; g = V3((x+(.13*math.cos(ph) if not at else (.16 if x > 0 else -.12)*(1 if k else .3)), y, .02+(max(0,-math.sin(ph))*.08 if not at else .10*k*(x > 0)))); h = P(x, y, -.02); kn, an = knee(h, g, .15, .15, V3((-1 if x > 0 else 1,0,.1))); L(h, kn, .044, .030); L(kn, an, .028, .021); L(an, an+V3((.035,0,-.004)), .024, .020, dk)
        c = P(.25,0,.13-(.03 if at else 0)); L(P(.13,0,.03), c, .078, .070); tl = [P(-.24,0,.02), P(-.34,.02*math.sin(q),.05), P(-.46,.05*math.sin(q),.07), P(-.58,.07*math.sin(q),.06), P(-.66,.07*math.sin(q),.08)]
    tube('cola', tl, [.03,.055,.070,.058,.030], m, 12, R); L(tl[-1], tl[-1]+(tl[-1]-tl[-2])*.45, .032, .008, dk)
    L(c+V3((-.01,0,.01)), c+V3((.04,0,0)), .098, .085); L(c+V3((.07,0,-.025)), c+V3((.155,0,-.035)), .052, .024, w); L(c+V3((.165,0,-.030)), c+V3((.175,0,-.030)), .016, .015, dk, 8)
    for s in (-1,1):
        L(c+V3((.082,s*.050,.026)), c+V3((.090,s*.052,.026)), .021, .020, dk, 10); L(c+V3((.03,s*.055,-.035)), c+V3((.075,s*.045,-.035)), .042, .034, w)
        b, t = c+V3((-.02,s*.062,.065)), c+V3((-.045,s*.150,.265)); ax = (t-b); sd = V3((0,1,0)).cross(ax).cross(ax).normalized()
        def oreja(off, sc, mt, th):
            v, F = grid(14, 7, lambda u, v0: b+off+ax*(v0*sc+.02)+V3((0,s,.35)).normalized()*math.cos(u*T2)*.058*sc*(math.sin(min(1,v0*1.05+.28)*math.pi)**.8)+V3((1,0,0))*math.sin(u*T2)*th*(1-v0*.8)); obj('or', v, F, mt, parent=R)
        oreja(V3((0,0,0)), 1.0, m, .026); oreja(V3((.018,0,.008)), .80, pk, .014)
    tube('panuelo', [c+V3((-.045+math.cos(i/16*T2)*.078,math.sin(i/16*T2)*.086,-.075+.02*math.cos(i/16*T2)*-1)) for i in range(17)], .020, rj, 8, R)

def tierra(R, r0, alto, n, sem):
    """monton de tierra levantada con terrones"""
    m = rock_mat(3, (1.0,.80,.62), 2.0); rnd = random.Random(sem)
    def f(u, t):
        a = u*T2; r = r0*(.35+.65*t)*(1+.10*math.sin(a*3+sem)+.07*math.sin(a*7)); z = alto*math.sin(math.pi*min(1, t*.96+.04))**.8*(1+.35*math.sin(a*5+sem)*.5); return (math.cos(a)*r, math.sin(a)*r, max(-.01, z if t < .98 else -.02))
    v, F = grid(48, 12, f); obj('tierra', v, F, m, parent=R)
    for i in range(n):
        a = rnd.uniform(0, T2); q = r0*rnd.uniform(.55, 1.2); e = rnd.uniform(.04, .11); box('terron', (e*2, e*1.6, e*1.4), m, (math.cos(a)*q, math.sin(a)*q, e*.5+(alto*.6 if q < r0*.8 else 0)), (rnd.uniform(0,3), rnd.uniform(0,3), rnd.uniform(0,3)), e*.4, R)

def gusano(a, k, R):
    if a == 'monte':
        m = rock_mat(3, (1.0,.80,.62), 2.0); rnd = random.Random(4+k)
        v, F = grid(44, 14, lambda u, t: (math.cos(u*T2)*.62*math.sin(t*math.pi/2)*(1+.09*math.sin(u*T2*4+k)), math.sin(u*T2)*.52*math.sin(t*math.pi/2)*(1+.09*math.sin(u*T2*5)), .30*math.cos(t*math.pi/2)**.8*(1+.12*math.sin(u*T2*6+t*9+k)))); obj('monte', v, F, m, parent=R)
        for i in range(16): w = rnd.uniform(0, T2); q = rnd.uniform(.1, .72); e = rnd.uniform(.03, .085); box('terron', (e*2, e*1.7, e*1.4), m, (math.cos(w)*q, math.sin(w)*q*.85, .30*math.sqrt(max(0, 1-(q/.62)**2))+e*.3), (rnd.uniform(0,3), rnd.uniform(0,3), rnd.uniform(0,3)), e*.4, R)
        return
    H = [.55, 1.35, 1.95, 1.90, 1.25][k]; inc = [.0, .10, .34, .46, 1.30][k]; lad = [0, .05, .10, -.12, 0][k]; ab = [.75, 1, .92, .70, 1.05][k]
    tierra(R, .80, .20, 22, 2)
    # linea central del cuerpo: sale recto y se dobla hacia adelante
    P = []; n = 34
    for i in range(n+1): t = i/n; P.append(V3((inc*t**2.1, lad*math.sin(t*math.pi*1.2), -.25+(H+.25)*(t-(.16*t**4 if k > 1 else 0)))))
    tg = [(P[min(n, i+1)]-P[max(0, i-1)]).normalized() for i in range(n+1)]
    m = bpy.data.materials.new('piel'); m.use_nodes = True; no = N(m); p = no.pos(); q = no.noise(5, 6, .65, vec=p)
    no.set(Base_Color=no.mix(no.ramp(q, [(.32, 0.), (.70, 1.)]), (.085,.024,.034), (.36,.125,.095)), Roughness=.55, Coat_Weight=.15, Subsurface_Weight=.15, Subsurface_Scale=.06, Normal=no.bump(no.noise(22, 4, vec=p), .5, .02))
    def f(u, t):
        x = t*n; i = min(n-1, int(x)); c = P[i].lerp(P[i+1], x-i); d = tg[i].lerp(tg[i+1], x-i).normalized(); s = V3((0,1,0)); s = (s-d*s.dot(d)).normalized(); e = d.cross(s); w = u*T2
        an = abs(math.sin(t*math.pi*9)); r = (.33+.05*math.sin(t*3.0))*(.88+.14*an**.6)*(1+.10*max(0, t-.86)*7); return c+s*math.cos(w)*r+e*math.sin(w)*r
    v, F = grid(40, 150, f); obj('cuerpo', v, F, m, parent=R)
    d = tg[n]; s0 = V3((0,1,0)); s0 = (s0-d*s0.dot(d)).normalized(); e0 = d.cross(s0); c = P[n]; at = lambda w, r, h: c+s0*math.cos(w)*r+e0*math.sin(w)*r+d*h
    lab = mat('labio', (.42,.10,.075), .45, bump=.4, bscale=30); gar = mat('garganta', (.20,.010,.012), .35, emit=(.9,.10,.02), es=.5); hu = est.bone()
    v, F = grid(40, 16, lambda u, t: at(u*T2, .37*(1-.995*t**1.5)*ab, .10-.36*t)); obj('garg', v, F, gar, parent=R)
    tube('labio', [at(i/32*T2, .37*ab, .09) for i in range(33)], .055, lab, 10, R)
    for f2, (nn, r, h, l, g) in enumerate(((13, .345, .12, .17, .040), (10, .25, .0, .13, .030))):
        for i in range(nn): w = (i+f2*.5)/nn*T2; limb('diente', at(w, r*ab, h), at(w, r*ab*.52, h+l), g, .004, hu, R, 7)
    # mandibulas grandes y aletas a los lados
    for i in range(4):
        w = i/4*T2+math.pi/4; pts = [at(w, (.34+.16*math.sin(t*2.4))*(.8+.35*ab), .02+t*.42) for t in [j/8 for j in range(9)]]; tube('mand', pts, [.075*(1-j/8*.92) for j in range(9)], lab if i%2 else m, 8, R); limb('una', pts[-2], pts[-1]+(pts[-1]-pts[-2])*1.2, .022, .003, hu, R, 7)
    for i in range(5):
        t = .34+i*.13; j = int(t*n); 
        for s in (-1, 1): b = P[j]+V3((0, s*.30, 0)); limb('pua', b, b+V3((-.05, s*.17, .13)), .045, .004, hu, R, 7)

T = {'slime': (slime, {'andar':4,'atacar':2}, 1.5, 1.7, .28), 'lobo': (lobo, {'andar':6,'atacar':2}, 2.5, 2.4, .32), 'esqueleto': (esqueleto, {'andar':6,'atacar':2}, 1.9, 2.1, .50), 'golem': (golem, {'andar':4,'atacar':3}, 3.2, 3.6, .75),
     'zorro': (zorro, {'andar':6,'sentado':2,'morder':2}, 1.9, 1.5, .22),
     'gusano': (gusano, {'monte':1,'fuera':5}, 4.0, 3.6, .8)}
if __name__ == '__main__':
    import os; os.makedirs(OUT, exist_ok=True)
    for t, (f, an, w, h, up) in T.items():
        for a, n in an.items():
            for k in range(n):
                sel = [d for d in range(8) if not ONLY or any((t, a, str(k), str(d))[:len(o.split(':'))] == tuple(o.split(':')) for o in ONLY)]
                if not sel: continue
                reset(); R = bpy.data.objects.new('raiz', None); bpy.context.scene.collection.objects.link(R); f(a, k, R)
                for d in sel: R.rotation_euler = (0, 0, d*math.pi/4); render(f'{t}_{a}_{k}_{d}', w, h, up, OUT, samples=26)
