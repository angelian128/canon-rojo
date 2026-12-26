import bpy, math, random, sys, os
from mathutils import Vector, noise
A = os.path.abspath("assets")
args = sys.argv[1:]
W, H, SPP, OUT = int(args[0]), int(args[1]), int(args[2]), os.path.abspath(args[3])
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = SPP
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.cycles.transparent_max_bounces = 16
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = -0.05

def link(o): sc.collection.objects.link(o); return o

def load(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{A}/{name}/{name}.gltf")
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH"]
    bpy.context.view_layer.update()
    out = []
    for o in meshes:
        me = o.data
        me.transform(o.matrix_world)
        xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
        cx, cy, z0 = (min(xs)+max(xs))/2, (min(ys)+max(ys))/2, min(zs)
        from mathutils import Matrix
        me.transform(Matrix.Translation((-cx, -cy, -z0)))
        out.append((me, max(zs)-z0))
    for o in new: bpy.data.objects.remove(o)
    print(name, [(round(h, 2), len(m.polygons)) for m, h in out])
    return out

def put(kind, x, y, height, z=None, rz=None, tilt=0.0):
    me, h = random.choice(kind)
    o = link(bpy.data.objects.new("i", me))
    o.location = (x, y, ground(x, y) - 0.05 if z is None else z)
    o.scale = (height / h,) * 3
    o.rotation_euler = (tilt, random.uniform(-.05, .05), random.uniform(0, 6.28) if rz is None else rz)
    return o

def river_x(y): return 2.5 + math.sin(y * 0.045) * 9 + y * 0.02

def ground(x, y):
    d = abs(x - river_x(y))
    half = 4.0 + max(y, 0) * 0.05
    t = min(max((d - half) / 6.0, 0), 1); t = t*t*(3-2*t)
    n = noise.noise((x*0.07, y*0.07, 0)) * 1.3 + noise.noise((x*0.3, y*0.3, 3)) * 0.2
    far = max(y - 90, 0) * 0.16 * min(max((d - 8) / 25, 0), 1)
    return -0.9 + t * (1.9 + n + far + min(d * 0.035, 3))

def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]

# suelo
def terrain():
    nx, ny = 260, 320
    verts, faces = [], []
    for j in range(ny+1):
        y = -12 + (j/ny)**1.6 * 330
        for i in range(nx+1):
            u = i/nx*2 - 1
            x = u * abs(u) * 150 + u * 20
            verts.append((x, y, ground(x, y)))
    for j in range(ny):
        for i in range(nx):
            a = j*(nx+1)+i
            faces.append((a, a+1, a+nx+2, a+nx+1))
    me = bpy.data.meshes.new("t"); me.from_pydata(verts, [], faces)
    for p in me.polygons: p.use_smooth = True
    m, nt, b = material("suelo")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.35, .35, .35)
    nt.links.new(geo.outputs["Position"], mp.inputs["Vector"])
    col = nt.nodes.new("ShaderNodeTexImage"); col.image = bpy.data.images.load(f"{A}/tex/forest_ground_04_Diffuse.jpg")
    nor = nt.nodes.new("ShaderNodeTexImage"); nor.image = bpy.data.images.load(f"{A}/tex/forest_ground_04_nor_gl.jpg"); nor.image.colorspace_settings.name = "Non-Color"
    for n in (col, nor): nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
    nm = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(nor.outputs["Color"], nm.inputs["Color"])
    nt.links.new(col.outputs["Color"], b.inputs["Base Color"]); nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = .8
    o = link(bpy.data.objects.new("t", me)); o.data.materials.append(m)
terrain()

def water():
    bpy.ops.mesh.primitive_plane_add(size=700, location=(0, 280, -0.15))
    o = bpy.context.object
    m, nt, b = material("agua")
    b.inputs["Base Color"].default_value = (0.012, 0.045, 0.035, 1)
    b.inputs["Roughness"].default_value = 0.04
    b.inputs["IOR"].default_value = 1.6
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.9, .35, 1)
    nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.1; nz.inputs["Detail"].default_value = 3
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = .12; bump.inputs["Distance"].default_value = .4
    nt.links.new(geo.outputs["Position"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    o.data.materials.append(m)
water()

trees = load("island_tree_01") + load("island_tree_02") + load("island_tree_03")
pach = load("pachira_aquatica_01")
fern = load("fern_02"); shrub = load("shrub_01") + load("shrub_04")
anth = load("anthurium_botany_01"); cala = load("calathea_orbifolia_01")
grass = load("grass_medium_01"); rocks = load("rock_moss_set_01") + load("rock_moss_set_02")
trunk = load("dead_tree_trunk_02"); weed = load("weed_plant_02") + load("nettle_plant")

def scatter(kind, n, xr, yr, hr, margin=1.0, keep=None):
    k = 0
    while k < n:
        x = random.uniform(*xr); y = random.uniform(*yr)
        if abs(x - river_x(y)) < 4.0 + y*0.05 + margin: continue
        if keep and not keep(x, y): continue
        put(kind, x, y, random.uniform(*hr)); k += 1

# selva: lejos y cerca
scatter(trees, 900, (-140, 150), (55, 290), (7, 15), 2.5)
scatter(trees, 90, (-60, 70), (24, 70), (6, 12), 3.0, lambda x, y: abs(x - river_x(y)) > 9)
scatter(shrub, 500, (-35, 40), (12, 90), (1.2, 3.0), 1.0)
scatter(fern, 260, (-16, 20), (3, 40), (.5, 1.3), .2)
scatter(grass, 700, (-18, 22), (2, 40), (.25, .6), -.3)
scatter(weed, 160, (-14, 18), (3, 30), (.4, 1.0), .3)
scatter(rocks, 40, (-14, 20), (6, 60), (.3, 1.1), -1.2)
# marco: árboles grandes a los lados
for x, y, h in [(-11, 14, 13), (-15, 24, 15), (17, 19, 14), (15, 30, 13), (-19, 12, 12), (21, 26, 15)]:
    put(trees, x, y, h)
# primer plano
put(trunk, -6.0, 9.5, 1.35, rz=0.55)
put(rocks, -3.3, 6.0, 1.0); put(rocks, 5.6, 7.0, .9)
for x, y, h in [(-3.9, 5.2, 1.5), (-2.6, 4.9, .9), (-4.8, 6.3, 2.0), (6.3, 6.4, 1.6), (5.2, 5.0, 1.0)]:
    put(pach if h > 1.4 else fern, x, y, h)
for x, y in [(-3.0, 4.2), (-2.0, 4.4), (-4.2, 4.3), (4.4, 4.1), (5.4, 4.3), (3.6, 3.6)]:
    put(fern, x, y, random.uniform(.6, .9))

# plantas mutadas: hojas que brillan en violeta
def glow(kind, color, power):
    out = []
    for me, h in kind:
        me2 = me.copy()
        for i, mat in enumerate(me2.materials):
            m = mat.copy(); me2.materials[i] = m
            nt = m.node_tree
            b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
            b.inputs["Emission Color"].default_value = color
            b.inputs["Emission Strength"].default_value = power
        out.append((me2, h))
    return out
violet = glow(anth + cala, (0.28, 0.01, 0.6, 1), 0.22)
for x, y, h in [(-2.7, 5.6, 1.0), (-3.5, 6.6, 1.3), (-2.0, 6.8, .7), (-5.5, 8.6, 1.2), (-1.6, 9.5, .6)]:
    put(violet, x, y, h)
for x, y, z in [(-2.6, 5.4, 1.2), (-3.4, 6.4, 1.6), (-5.2, 8.3, 1.4)]:
    l = bpy.data.lights.new("v", "POINT"); l.energy = 45; l.color = (.6, .15, 1); l.shadow_soft_size = .3
    link(bpy.data.objects.new("v", l)).location = (x, y, max(z, ground(x, y) + .7))
# esporas flotando
sm = bpy.data.meshes.new("s")
import bmesh
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); bm.to_mesh(sm); bm.free()
m, nt, b = material("espora")
b.inputs["Emission Color"].default_value = (.75, .3, 1, 1); b.inputs["Emission Strength"].default_value = 3.5
sm.materials.append(m)
for i in range(130):
    o = link(bpy.data.objects.new("e", sm))
    o.location = (random.gauss(-2.8, 1.5), random.gauss(6.8, 1.8), random.uniform(.2, 3.2))
    o.scale = (random.uniform(.003, .009),)*3
# ojos que vigilan entre las hojas
m, nt, b = material("ojo")
b.inputs["Emission Color"].default_value = (1, .42, .02, 1); b.inputs["Emission Strength"].default_value = 30
em = sm.copy(); em.materials[0] = m
ex, ey = -3.0, 10.5
for dx in (-.13, .13):
    o = link(bpy.data.objects.new("o", em)); o.location = (ex+dx, ey, 3.75); o.scale = (.045, .03, .022)

# cielo y sol
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
nt = w.node_tree
tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping")
env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(f"{A}/qwantani_sunset_puresky.hdr")
nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], env.inputs["Vector"])
mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1.0
nt.links.new(env.outputs["Color"], mix.inputs[6]); mix.inputs[7].default_value = (.62, .44, .42, 1)
nt.links.new(mix.outputs[2], nt.nodes["Background"].inputs["Color"])
# poner el sol del cielo al fondo, un poco a la derecha
import numpy as np
iw, ih = env.image.size
px = np.array(env.image.pixels[:], dtype=np.float32).reshape(ih, iw, 4)
lum = px[..., :3].sum(axis=2)
j, i = np.unravel_index(np.argmax(lum), lum.shape)
u = i / iw
sun_az = (0.5 - u) * 2 * math.pi          # ángulo del sol en el mapa
want = math.atan2(1.0, 0.16)
mp.inputs["Rotation"].default_value = (0, 0, sun_az - want)
sl = bpy.data.lights.new("sol", "SUN"); sl.energy = 4.5; sl.color = (1, .56, .24); sl.angle = .02
s = link(bpy.data.objects.new("sol", sl))
s.rotation_euler = Vector((-0.45, -1, -0.28)).to_track_quat("-Z", "Y").to_euler()
# bruma
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 185, 12))
c = bpy.context.object; c.scale = (340, 300, 34)
m = bpy.data.materials.new("bruma"); m.use_nodes = True; nt = m.node_tree
nt.nodes.remove(nt.nodes["Principled BSDF"])
v = nt.nodes.new("ShaderNodeVolumePrincipled")
v.inputs["Density"].default_value = .0065; v.inputs["Color"].default_value = (1, .72, .5, 1); v.inputs["Anisotropy"].default_value = .55
nt.links.new(v.outputs[0], nt.nodes["Material Output"].inputs["Volume"])
c.data.materials.append(m)

cam = bpy.data.cameras.new("c"); cam.lens = 30
cam.dof.use_dof = True; cam.dof.focus_distance = 9; cam.dof.aperture_fstop = 1.4
co = link(bpy.data.objects.new("c", cam)); sc.camera = co
co.location = (0.9, -0.5, 2.5)
co.rotation_euler = Vector((0.02, 1, 0.012)).to_track_quat("-Z", "Y").to_euler()
sc.render.image_settings.file_format = "PNG"
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
