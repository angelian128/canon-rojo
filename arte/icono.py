"""Icono de la app: el heroe frente a un cañon al atardecer. Uso: python icono.py carpeta_sprites carpeta_web"""
import sys, math; est, web = sys.argv[1:3]; sys.argv = ['x', '/tmp', 'nada']; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kit, runpy, bpy
from PIL import Image, ImageDraw, ImageFilter
H = runpy.run_path(__file__.rsplit('/', 1)[0]+'/heroe.py')            # 'nada' = no renderiza cuadros
kit.PPM = 560; kit.reset(); root = bpy.data.objects.new('raiz', None); bpy.context.scene.collection.objects.link(root)
H['build'](H['pose']('quieto', 1), root, H['mats']()); root.rotation_euler = (0, 0, math.radians(-68))
kit.render('icono_h', 1.75, 1.9, 1.02, '/tmp', samples=64, shadow=False, crop=False)
N = 1024; im = Image.new('RGB', (N, N)); d = ImageDraw.Draw(im)
for y in range(N):
    t = y/N; a, b, u = ((120,38,34), (232,104,40), t/.45) if t < .45 else ((232,104,40), (255,190,96), (t-.45)/.55); d.line([(0,y),(N,y)], tuple(int(p+(q-p)*u) for p, q in zip(a, b)))
g = Image.new('RGB', (N, N)); ImageDraw.Draw(g).ellipse((250,90,774,614), fill=(255,196,110)); 
sol = Image.new('L', (N, N)); ImageDraw.Draw(sol).ellipse((268,108,756,596), fill=255)
im = Image.composite(Image.new('RGB', (N, N), (255,214,132)), im, sol.filter(ImageFilter.GaussianBlur(2)))
for n, w, x, y in (('mesa2', 470, -150, 330), ('mesa1', 640, 640, 380)):
    s = Image.open(f'{est}/{n}.png').convert('RGBA'); s = s.resize((w, round(s.height*w/s.width)), Image.LANCZOS); im.paste(s, (x, y), s)
h = Image.open('/tmp/icono_h.png').convert('RGBA'); w = 1480; h = h.resize((w, round(h.height*w/h.width)), Image.LANCZOS)
al = h.getchannel('A').filter(ImageFilter.GaussianBlur(16)); im.paste(Image.new('RGB', h.size, (70,20,22)), ((N-w)//2-20, -130), al.point(lambda v: int(v*.55))); im.paste(h, ((N-w)//2-38, -144), h)
for z in (180, 192, 512): im.resize((z, z), Image.LANCZOS).save(f'{web}/icono-{z}.png', optimize=True)
