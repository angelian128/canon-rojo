"""Jefes en 8 direcciones: escorpion y coloso de chatarra. Uso: python jefes.py salida [tipo:anim:cuadro:dir ...]"""
import sys, math, random; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
import estaticos as est
from heroe_util import knee
OUT = sys.argv[1]; ONLY = sys.argv[2:]; V3 = Vector; T2 = math.tau
glow = lambda n, c, s: mat(n, c, .3, emit=c, es=s)

def shell():
    m = bpy.data.materials.new('caparazon'); m.use_nodes = True; n = N(m); p = n.pos()
    n.set(Base_Color=n.mix(n.ramp(n.noise(3, 5, vec=p), [(.35, 0.), (.7, 1.)]), (.012,.008,.016), (.115,.014,.030)), Roughness=n.ramp(n.noise(7, 4, vec=p), [(.3, .18), (.7, .5)]), Coat_Weight=.5, Normal=n.bump(n.noise(9, 5, vec=p), .35, .03)); return m
def escorpion(a, k, R):
    m = shell(); jt = mat('junta', (.42,.14,.04), .55, bump=.3); eye = glow('ojo', (1,.40,.04), 3.2); st = glow('agu', (1,.42,.04), 2.0)
    walk = a == 'andar'; q = k/4*T2 if walk else 0; H = .42 if walk else [.36,.50][k] if a == 'pinza' else [.52,.36][k]; lean = 0 if walk else ([-.12,.10][k] if a == 'pinza' else [-.10,.16][k])
    L = Matrix.Rotation(lean, 3, 'Y'); P = lambda x, y, z: V3((0,0,H))+L@V3((x,y,z))
    def plate(c, rx, ry, rz, d=V3((1,0,0))):                                      # placa ovalada
        ax = d.normalized(); ay = V3((0,0,1)).cross(ax); ay = ay.normalized() if ay.length > 1e-3 else V3((0,1,0)); az = ax.cross(ay)
        def f(u, t): th, ph = u*T2, (t-.5)*math.pi; r = math.cos(ph)**.75; return c+ax*(rx*math.sin(ph))+ay*(ry*r*math.cos(th))+az*(rz*r*math.sin(th)*(1.0 if math.sin(th) > 0 else .6))
        v, F = grid(28, 14, f); obj('pl', v, F, m, parent=R)
    for i in range(6): t = i/5; plate(P(.42-.98*t, 0, .06+.10*math.sin(t*3)), .19, (.30,.38,.42,.40,.33,.24)[i], (.17,.22,.24,.23,.20,.17)[i])
    plate(P(.56,0,.05), .24, .30, .17)
    for s in (-1, 1):
        for x, y in ((.70,.09),(.66,.17)): limb('oj', P(x,s*y,.15), P(x+.03,s*y,.16), .036, .034, eye, R, 10)
        limb('col', P(.76,s*.07,.0), P(.86,s*.05,-.06), .05, .03, jt, R, 8)
        for i in range(4):                                                        # patas
            f0 = V3((.36-.32*i, 0, 0)); ph = q+(i % 2)*math.pi+(0 if s > 0 else math.pi); g = V3((.52-.46*i+.15*math.cos(ph)*walk, s*(.98-.05*abs(i-1.5)), max(0, -math.sin(ph))*.16*walk+.03)); h = P(f0.x, s*.30, .0); kn = (h+g)/2+V3((0, s*.10, .36))
            limb('pa', h, kn, .065, .05, m, R, 8); limb('pb', kn, g, .048, .014, m, R, 8); limb('ro', kn, kn+V3((0,0,.01)), .058, .056, jt, R, 8)
        # pinzas
        op = .30
        if walk: el, w = P(.78,s*.62,.10+.03*math.sin(q+s)), P(1.16,s*.50,.10+.05*math.sin(q+s))
        elif a == 'pinza': el, w = [(P(.55,s*.82,.32), P(.86,s*.86,.52)), (P(.95,s*.40,.02), P(1.30,s*.16,-.06))][k]; op = [.62,.06][k]
        else: el, w = P(.74,s*.70,.16), P(1.06,s*.74,.22); op = .4
        sh = P(.58,s*.26,.03); limb('b1', sh, el, .085, .075, m, R); limb('b2', el, w, .075, .09, m, R); limb('ro', el, el+V3((0,0,.01)), .088, .086, jt, R, 10)
        d = (w-el).normalized(); d = (d+V3((1.2,0,0))).normalized(); sd = V3((-d.y, d.x, 0))*s; plate(w+d*.14, .21, .145, .12, d)
        for z, o in ((1, op), (-1, op*.55)): b = w+d*.26+sd*z*.07; tube('pz', [b, b+d*.13+sd*z*(.05+o*.16), b+d*.27+sd*z*(.02+o*.14), b+d*.36-sd*z*.01+sd*z*o*.05], [.066,.060,.040,.006], m, 8, R)
    # cola: arco hacia delante, y al picar baja al frente
    b0 = P(-.60,0,.10); tip = {'andar': V3((.18+.04*math.sin(q),.05*math.cos(q),1.62)), 'pinza': V3((-.02,0,1.66)), 'cola': [V3((-.42,0,1.78)), V3((1.30,0,.34))][k if a == 'cola' else 0]}[a]
    c1, c2 = b0+V3((-.62,0,.45)), {'andar': V3((-.70,0,1.75)), 'pinza': V3((-.85,0,1.80)), 'cola': [V3((-1.30,0,1.45)), V3((.30,0,2.30))][k if a == 'cola' else 0]}[a]
    bz = lambda t: b0*(1-t)**3+c1*3*t*(1-t)**2+c2*3*t*t*(1-t)+tip*t**3
    for i in range(7): t0, t1 = i/7, (i+1)/7; p0, p1 = bz(t0), bz(t1); r = .155-.012*i; limb('co', p0+(p1-p0)*.08, p1-(p1-p0)*.02, r, r*.80, m, R, 14); limb('ro', p1, p1+(p1-p0)*.02, r*.72, r*.72, jt, R, 10)
    e = bz(1); d = (bz(1)-bz(.9)).normalized(); d2 = (d+V3((.3,0,-.9 if a != 'cola' or k == 1 else -.4))).normalized(); limb('bu', e, e+d*.14, .135, .115, st if a == 'cola' else m, R, 16); tube('ag', [e+d*.12, e+d*.20+d2*.10, e+d*.20+d2*.30], [.075,.048,.004], st, 8, R)

def coloso(a, k, R):
    A = rust_paint('teal', (.012,.235,.22), .22, 3); B = rust_paint('rojo', (.55,.34,.03), .25, 7); C = rust_paint('gris', (.30,.29,.28), .65, 5); T = est.tire_mat(); dk = mat('int', (.015,.012,.012), .8); ey = glow('faro', (1,.62,.14), 4); fu = glow('fuego', (1,.24,.02), 3); rim = rust_paint('rin', (.45,.42,.38), .4, 9)
    if a == 'andar': q = k/4*T2; s = math.sin(q); fl, fr = V3((.26*s,.34,.0+max(0,math.cos(q))*.10)), V3((-.26*s,-.34,max(0,-math.cos(q))*.10)); H = 1.02+.03*abs(s); ln = .10; rl = .05*s; al, ar = V3((.26-.24*s,.86,.62)), V3((.26+.24*s,-.86,.62)); tw = -.10*s
    elif a == 'golpe': fl, fr = V3((.12,.36,0)), V3((-.08,-.36,0)); H = [1.04,1.10,.86][k]; ln = [-.12,-.24,.50][k]; rl = tw = 0; al, ar = [(V3((0,.80,1.75)), V3((0,-.80,1.75))), (V3((-.05,.46,2.40)), V3((-.05,-.46,2.40))), (V3((1.12,.30,.28)), V3((1.12,-.30,.28)))][k]
    else: fl, fr = V3((.18,.36,0)), V3((-.16,-.36,0)); H = 1.02; ln = [-.12,.16][k]; rl = 0; tw = [-.55,.45][k]; al = [V3((.45,.75,1.15)), V3((-.1,.95,.95))][k]; ar = [V3((-.45,-.72,2.15)), V3((.95,-.30,1.55))][k]
    L = Matrix.Rotation(tw, 3, 'Z')@Matrix.Rotation(ln, 3, 'Y')@Matrix.Rotation(rl, 3, 'X'); P = lambda x, y, z: V3((0,0,H))+L@V3((x,y,z))
    def bx(size, m, c, rot=(0,0,0), bev=.03):
        o = box('cj', size, m, (0,0,0), (0,0,0), bev, R); o.matrix_local = Matrix.Translation(P(*c))@L.to_4x4()@Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X'); return o
    def llanta(c, ax, r, w):                                                      # llanta con rin, eje ax
        ax = ax.normalized(); prof = [(.52,-.5),(.80,-.5),(.96,-.36),(1,0),(.96,.36),(.80,.5),(.52,.5)]; u0 = ax.orthogonal().normalized(); v0 = ax.cross(u0)
        for pr, mm in ((prof, T), ([(.0,-.30),(.50,-.42),(.54,0),(.50,.42),(.0,.30)], rim)):
            v, F = grid(26, len(pr), lambda u, t, pr=pr: c+(u0*math.cos(u*T2)+v0*math.sin(u*T2))*pr[round(t*(len(pr)-1))][0]*r+ax*pr[round(t*(len(pr)-1))][1]*w); obj('ll', v, F, mm, parent=R)
    # torso: cofres de auto, parrilla y motor
    bx((.62,1.02,.70), A, (0,0,.52)); bx((.10,.86,.40), dk, (.31,0,.42)); 
    for i in range(6): bx((.05,.035,.40), rim, (.37,-.36+i*.144,.42), bev=.008)
    bx((.50,.72,.34), C, (0,0,.05)); bx((.46,.96,.09), B, (.10,0,.90), (0,.20,0)); bx((.30,.50,.42), C, (-.40,0,.58))
    for y in (-.22,.22): tube('esc', [P(-.45,y,.70), P(-.58,y,.95), P(-.56,y,1.38)], [.07,.075,.085], rim, 10, R); limb('fg', P(-.56,y,1.38), P(-.56,y,1.42), .066, .05, fu, R, 8)
    for s in (-1, 1): llanta(P(.0,s*.66,.76), L@V3((0,s,.15)), .34, .26)
    # cabeza: cabina con un faro grande y uno roto
    bx((.38,.44,.34), B, (.16,0,1.16)); bx((.05,.38,.10), dk, (.36,0,1.08)); limb('f1', P(.34,.10,1.22), P(.39,.10,1.22), .100, .092, ey, R, 18); limb('f2', P(.34,-.13,1.22), P(.375,-.13,1.22), .062, .055, dk, R, 12); tube('ant', [P(.05,-.18,1.32), P(-.02,-.24,1.75)], .010, rim, 5, R)
    # piernas
    for s, f in ((1,fl),(-1,fr)): h = P(0,s*.26,-.08); kn, an = knee(h, f+V3((0,0,.20)), .48, .46, V3((1,0,0))); tube('p1', [h, kn], .105, C, 10, R); tube('p2', [kn, an], .085, rim, 10, R); llanta(kn, V3((0,1,0)), .15, .18); o = box('pie', (.52,.32,.18), B if s > 0 else A, tuple(f+V3((.07,0,.10))), (0,0,0), .035, R)
    # brazos: tubos y puños hechos de bloque de motor y llantas
    for s, h in ((1,al),(-1,ar)):
        sh = P(0,s*.72,.74); el, wr = knee(sh, h, .52, .52, V3((-.6,s*.7,-.3))); tube('b1', [sh, el], .095, rim, 10, R); tube('b2', [el, wr], .12, A if s < 0 else C, 10, R); llanta(el, V3((.2,1,0)), .16, .18); d = (h-el).normalized(); llanta(wr+d*.10, d, .27, .20); bl = box('pu', (.34,.36,.36), C, (0,0,0), (0,0,0), .05, R); bl.matrix_local = Matrix.Translation(wr+d*.28)@d.to_track_quat('X','Z').to_matrix().to_4x4()
        for j in range(3): limb('ded', wr+d*.42+V3((0,(j-1)*.11,0)), wr+d*.50+V3((0,(j-1)*.11,-.03)), .052, .045, rim, R, 8)
    if a == 'lanzar' and k == 0: d = V3((0,0,1)); llanta(ar+V3((0,0,.42)), V3((.3,.2,1)), .36, .26)

T = {'escorpion': (escorpion, {'andar':4,'pinza':2,'cola':2}, 4.2, 4.0, .75), 'coloso': (coloso, {'andar':4,'golpe':3,'lanzar':2}, 3.8, 4.3, .95)}
if __name__ == '__main__':
    import os; os.makedirs(OUT, exist_ok=True)
    for t, (f, an, w, h, up) in T.items():
        for a, n in an.items():
            for k in range(n):
                sel = [d for d in range(8) if not ONLY or any((t, a, str(k), str(d))[:len(o.split(':'))] == tuple(o.split(':')) for o in ONLY)]
                if not sel: continue
                reset(); R = bpy.data.objects.new('raiz', None); bpy.context.scene.collection.objects.link(R); f(a, k, R)
                for d in sel: R.rotation_euler = (0, 0, d*math.pi/4); render(f'{t}_{a}_{k}_{d}', w, h, up, OUT, samples=26)
