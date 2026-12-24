"""Utilidades comunes: escena, luz, materiales y render de sprites."""
import bpy, math, os, random
import numpy as np
from mathutils import Vector, noise, Matrix
from PIL import Image, ImageFilter

PPM = 96                       # pixeles por metro
ELEV = math.radians(40)        # inclinacion de la camara
SUN_AZ = math.radians(168)     # de donde viene el sol (180 = izquierda)
SUN_EL = math.radians(33)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 5
    s.render.film_transparent = True
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Punchy'
    s.view_settings.exposure = 0.45
    s.render.use_persistent_data = True
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.95, 0.66, 0.45, 1); bg.inputs[1].default_value = 0.50
    sun = bpy.data.lights.new('sol', 'SUN'); sun.energy = 7.4; sun.angle = math.radians(1.6)
    sun.color = (1, 0.76, 0.50)
    so = bpy.data.objects.new('sol', sun); s.collection.objects.link(so)
    d = Vector((math.cos(SUN_AZ)*math.cos(SUN_EL), math.sin(SUN_AZ)*math.cos(SUN_EL), math.sin(SUN_EL)))
    so.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    # relleno frontal suave, para que las caras hacia la camara se lean
    f = bpy.data.lights.new('rel', 'SUN'); f.energy = 0.9; f.angle = math.radians(60); f.color = (1, .78, .62)
    f.use_shadow = True
    fo = bpy.data.objects.new('rel', f); s.collection.objects.link(fo)
    fo.rotation_euler = Vector((0.35, -0.8, 0.6)).to_track_quat('Z', 'Y').to_euler()
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.clip_end = 400
    co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
    co.rotation_euler = (math.pi/2-ELEV, 0, 0)
    # suelo: rebota luz pero no se ve
    me = bpy.data.meshes.new('suelo'); R = 60
    me.from_pydata([(-R,-R,0),(R,-R,0),(R,R,0),(-R,R,0)], [], [(0,1,2,3)])
    g = bpy.data.objects.new('suelo', me); s.collection.objects.link(g)
    me.materials.append(mat('suelo', (0.50, 0.25, 0.11), rough=1))
    return s

META = {}
def render(name, w, h, up=0.0, out='/tmp', samples=48, shadow=True, ss=0.5, crop=True):
    """w,h en metros de pantalla; up = metros de pantalla que el origen baja respecto al centro.
    Deja color y sombra recortados, con el pixel donde cae el origen (ancla) en META."""
    s = bpy.context.scene; cam = s.camera; g = bpy.data.objects['suelo']
    fwd = Vector((0, math.cos(ELEV), -math.sin(ELEV))); upv = Vector((0, math.sin(ELEV), math.cos(ELEV)))
    objs = [o for o in s.objects if o.type == 'MESH' and o is not g]
    def shot(path, w, h, right, up, scale, smp):
        cam.data.ortho_scale = max(w, h); cam.location = upv*up + Vector((right, 0, 0)) - fwd*120
        s.render.resolution_x, s.render.resolution_y = round(w*PPM*scale), round(h*PPM*scale)
        s.cycles.samples = smp; s.render.filepath = path; bpy.ops.render.render(write_still=True)
        W, H = s.render.resolution_x, s.render.resolution_y
        return Image.open(path).convert('RGBA'), W/2-right*PPM*scale, H/2+up*PPM*scale
    def cut(im, ax, ay, path):
        bb = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox() or (0, 0, 1, 1)
        if crop: im = im.crop(bb); ax -= bb[0]; ay -= bb[1]
        im.save(path); return [round(ax, 1), round(ay, 1)]
    g.is_holdout = True; g.is_shadow_catcher = False
    for o in objs: o.visible_camera = True
    p = f'{out}/{name}.png'; im, ax, ay = shot(p, w, h, 0, up, 1, samples)
    META[name] = {'a': cut(im, ax, ay, p)}
    if shadow:
        bpy.context.view_layer.update()
        zmax = max((o.matrix_world @ Vector(c)).z for o in objs for c in o.bound_box)
        L = zmax/math.tan(SUN_EL); dn = max(0, L*math.sin(SUN_AZ)*math.sin(ELEV))
        g.is_holdout = False; g.is_shadow_catcher = True
        for o in objs: o.visible_camera = False
        q = f'{out}/{name}_s.png'
        im, ax, ay = shot(q, w+L+.3, h+dn, (L+.3)/2, up-dn/2, ss, int(os.environ.get("SOMBRA", 24)))
        a = im.getchannel('A').point(lambda v: max(0, min(255, int((v-26)*1.25)))).filter(ImageFilter.GaussianBlur(1.3))
        im = Image.new('RGBA', im.size, (0, 0, 0, 0)); im.putalpha(a)
        META[name]['s'] = cut(im, ax, ay, q)
    import json; json.dump(META[name], open(f'{out}/{name}.json', 'w'))
    return p

# ---------- materiales ----------
class N:
    """Constructor corto de nodos."""
    def __init__(s, m): s.t = m.node_tree; s.b = s.t.nodes['Principled BSDF']
    def add(s, kind, _out=0, _set=None, **inp):
        n = s.t.nodes.new('ShaderNode'+kind)
        for k, v in (_set or {}).items(): setattr(n, k, v)
        for k, v in inp.items():
            k = k.replace('_', ' ')
            sock = n.inputs[int(k[1:])] if k[0] == 'i' and k[1:].isdigit() else n.inputs[k]
            s.put(sock, v)
        return n
    def put(s, sock, v):
        if isinstance(v, tuple) and len(v) == 2 and hasattr(v[0], 'outputs'): s.t.links.new(v[0].outputs[v[1]], sock)
        elif hasattr(v, 'outputs'): s.t.links.new(v.outputs[0], sock)
        elif isinstance(v, tuple) and len(v) == 3 and len(getattr(sock, 'default_value', (0,0,0))) == 4: sock.default_value = (*v, 1)
        else: sock.default_value = v
    def pos(s, scale=1.0, sz=None):
        g = s.add('TexCoord')
        m = s.add('Mapping', Vector=(g, 'Object')); m.inputs['Scale'].default_value = (scale, scale, sz or scale); return m
    def noise(s, scale, detail=6, rough=.6, vec=None):
        n = s.add('TexNoise', Scale=scale, Detail=detail, Roughness=rough)
        if vec: s.put(n.inputs['Vector'], vec)
        return n
    def ramp(s, fac, stops):
        r = s.add('ValToRGB', Fac=fac); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for i, (p, c) in enumerate(stops):
            e[i].position = p; e[i].color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        return r
    def math(s, op, a, b=0.0):
        n = s.add('Math', _set={'operation': op}); s.put(n.inputs[0], a); s.put(n.inputs[1], b); return n
    def mix(s, f, a, b, mode='MIX'):
        n = s.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode
        s.put(n.inputs[0], f)
        for i, v in ((6, a), (7, b)): s.put(n.inputs[i], v)
        return (n, 2)
    def bump(s, h, strength=.5, dist=.05, prev=None):
        n = s.add('Bump', Height=h, Strength=strength, Distance=dist)
        if prev: s.put(n.inputs['Normal'], prev)
        return n
    def set(s, **k):
        for a, v in k.items(): s.put(s.b.inputs[a.replace('_', ' ')], v)

def mat(name, col, rough=.7, metal=0.0, emit=None, es=0, bump=0, bscale=20, var=.0, sub=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = N(m)
    n.set(Base_Color=col, Roughness=rough, Metallic=metal)
    if var or bump:
        t = n.noise(bscale, vec=n.pos())
        if var: n.set(Base_Color=n.mix(n.ramp(t, [(.35, 0.), (.65, 1.)]), tuple(c*(1-var) for c in col), tuple(min(1, c*(1+var)) for c in col)))
        if bump: n.set(Normal=n.bump(t, bump, .03))
    if emit: n.set(Emission_Color=emit, Emission_Strength=es)
    if sub: n.set(Subsurface_Weight=sub, Subsurface_Radius=(.1, .05, .03), Subsurface_Scale=1.0)
    return m

def rock_mat(seed=0, tint=(1, 1, 1), scale=1.0):
    m = bpy.data.materials.new('roca'); m.use_nodes = True; n = N(m)
    p = n.pos(scale); p.inputs['Location'].default_value = (seed*3.1, seed*1.7, seed*.9)
    st = n.pos(scale*.35, scale*5.5); st.inputs['Location'].default_value = (seed, seed*2, seed*.37)
    big = n.noise(1.1, 5, vec=p); strata = n.noise(1.3, 4, vec=st); fine = n.noise(13, 9, .72, vec=p)
    c = lambda r, g, b: (r*tint[0], g*tint[1], b*tint[2])
    base = n.ramp(strata, [(.28, c(.20, .055, .025)), (.44, c(.42, .125, .045)), (.55, c(.56, .20, .075)), (.70, c(.70, .33, .15))])
    col = n.mix(n.ramp(big, [(.40, 0.), (.72, .7)]), base, c(.50, .155, .06))
    col = n.mix(n.ramp(fine, [(.36, .75), (.52, 0.)]), col, c(.12, .035, .018))
    vo = n.add('TexVoronoi', _set={'feature': 'DISTANCE_TO_EDGE'}, Scale=2.1, Vector=n.mix(.12, p, (n.noise(3, vec=p), 1)))
    gate = n.ramp(n.noise(.9, 3, vec=p), [(.47, 0.), (.60, 1.)])
    crack = n.ramp(vo, [(.0, .55), (.03, 1.)])
    col = n.mix(n.math('MULTIPLY', n.ramp(vo, [(.0, .75), (.022, 0.)]), gate), col, c(.07, .02, .012))
    # arena posada en lo que mira hacia arriba
    geo = n.add('NewGeometry'); sep = n.add('SeparateXYZ', Vector=(geo, 'Normal'))
    dust = n.math('MULTIPLY', n.ramp((sep, 2), [(.55, 0.), (.92, 1.)]), n.ramp(n.noise(5, vec=p), [(.35, .25), (.6, .9)]))
    col = n.mix(dust, col, c(.72, .40, .19))
    b = n.bump(strata, .5, .10); b = n.bump(crack, .30, .04, b); b = n.bump(fine, .75, .05, b)
    n.set(Base_Color=col, Normal=b, Roughness=.88, Specular_IOR_Level=.25)
    return m

def rust_paint(name, paint, amount=.5, seed=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = N(m)
    p = n.pos(1); p.inputs['Location'].default_value = (seed*2.3, seed, seed*1.9)
    big = n.noise(2.6, 9, .68, vec=p); f = n.noise(16, 8, .7, vec=p)
    mask = n.ramp(big, [(.62-amount*.30, 0.), (.665-amount*.30, 1.)])
    rust = n.ramp(f, [(.3, (.055, .018, .010)), (.48, (.24, .062, .018)), (.68, (.52, .17, .045))])
    pt = n.mix(n.ramp(f, [(.42, 0.), (.75, .55)]), paint, tuple(min(1, c*1.4+.10) for c in paint))
    pt = n.mix(n.ramp(n.noise(3.3, 5, vec=p), [(.45, 0.), (.75, .55)]), pt, (.55, .31, .16))   # polvo
    n.set(Base_Color=n.mix(mask, pt, rust), Roughness=n.ramp(mask, [(0, .36), (1, .93)]),
          Metallic=n.ramp(mask, [(0, .25), (1, .05)]), Normal=n.bump(n.mix(mask, (.45,.45,.45), f), .5, .025))
    return m


# ---------- mallas ----------
def obj(name, verts, faces, material, smooth=True, mods=(), parent=None, fm=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces)
    mats = material if isinstance(material, (list, tuple)) else [material]
    for x in mats: me.materials.append(x)
    if fm: me.polygons.foreach_set('material_index', fm)
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for k, kw in mods:
        md = o.modifiers.new(k, k)
        for a, b in kw.items(): setattr(md, a, b)
    if parent: o.parent = parent
    return o

def grid(nu, nv, f, closed=True):
    v = [f(i/nu, j/(nv-1)) for j in range(nv) for i in range(nu)]
    F = [(j*nu+i, j*nu+(i+1) % nu, (j+1)*nu+(i+1) % nu, (j+1)*nu+i) for j in range(nv-1) for i in range(nu if closed else nu-1)]
    return v, F

def lathe(name, prof, m, n=24, loc=(0,0,0), rot=(0,0,0), parent=None, smooth=True):
    v, F = grid(n, len(prof), lambda u, t: (prof[round(t*(len(prof)-1))][0]*math.cos(u*math.tau), prof[round(t*(len(prof)-1))][0]*math.sin(u*math.tau), prof[round(t*(len(prof)-1))][1]))
    o = obj(name, v, F, m, smooth, parent=parent); o.location = loc; o.rotation_euler = rot
    if smooth: angle_smooth(o)
    return o

def angle_smooth(o, a=35):
    o.data.set_sharp_from_angle(angle=math.radians(a))

def tube(name, pts, rad, m, n=10, parent=None, caps=True):
    """Tubo por una lista de puntos; rad = numero o lista."""
    pts = [Vector(p) for p in pts]; k = len(pts)
    rad = [rad]*k if isinstance(rad, (int, float)) else rad
    V, F = [], []; ref = None
    for i, p in enumerate(pts):
        d = (pts[min(i+1, k-1)]-pts[max(i-1, 0)]).normalized()
        if ref is None: ref = d.orthogonal()
        a = (ref-d*ref.dot(d)).normalized(); b = d.cross(a); ref = a
        for j in range(n):
            t = j/n*math.tau; V.append(p+(a*math.cos(t)+b*math.sin(t))*rad[i])
    for i in range(k-1):
        for j in range(n): F.append((i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j))
    if caps: F += [tuple(reversed(range(n))), tuple(range((k-1)*n, k*n))]
    return obj(name, V, F, m, parent=parent)

def limb(name, a, b, ra, rb, m, parent=None, n=12):
    """Capsula conica entre dos puntos."""
    a, b = Vector(a), Vector(b); d = b-a; L = d.length or 1e-4; d /= L
    pts, r = [], []
    for t in (0.08, .5, .85, 1): pts.append(a-d*ra*(1-t)*.98); r.append(ra*math.sqrt(max(0, 1-(1-t)**2)))
    for t in (1, .85, .5, .08): pts.append(b+d*rb*(1-t)*.98); r.append(rb*math.sqrt(max(0, 1-(1-t)**2)))
    return tube(name, pts, r, m, n, parent)

def box(name, size, m, loc=(0,0,0), rot=(0,0,0), bev=.02, parent=None):
    x, y, z = (s/2 for s in size)
    v = [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    o = obj(name, v, f, m, False, [('BEVEL', dict(width=bev, segments=2))] if bev else (), parent)
    o.location = loc; o.rotation_euler = rot; return o

def fbm(p, o=4): return noise.fractal(Vector(p), 1.0, 2.0, o)
