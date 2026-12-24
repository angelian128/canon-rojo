"""Junta los sprites en atlas webp y escribe web/datos.js. Uso: python empacar.py estaticos heroe monstruos jefes lanza martillo arco web
Con SOLO=est (u otra hoja) rehace nada más esa y deja las demás como están"""
import sys, json, glob, os
from PIL import Image, ImageEnhance
est, her, mon, jef, lan, mar, arc, web = sys.argv[1:9]
def pack(items, W):
    """estantes ordenados por alto"""
    items = sorted(items, key=lambda t: -t[1].height); x = y = row = 0; pos = {}
    for n, im in items:
        if x+im.width > W: x = 0; y += row+2; row = 0
        pos[n] = (x, y); x += im.width+2; row = max(row, im.height)
    H = y+row; A = Image.new('RGBA', (W, H), (0,0,0,0))
    for n, im in items: A.paste(im, pos[n])
    return A, pos
def plum(im):
    c = Image.new('RGBA', im.size, (53,16,28,0)); c.putalpha(im.getchannel('A')); return c
def go(d, tag, Wc, Ws, q):
    names = sorted(os.path.basename(f)[:-5] for f in glob.glob(d+'/*.json')); meta = {n: json.load(open(f'{d}/{n}.json')) for n in names}
    col = [(n, ImageEnhance.Color(Image.open(f'{d}/{n}.png').convert('RGBA')).enhance(1.12)) for n in names]; sh = [(n, plum(Image.open(f'{d}/{n}_s.png'))) for n in names]
    A, pa = pack(col, Wc); B, pb = pack(sh, Ws); A.save(f'{web}/img/{tag}.webp', quality=q, alpha_quality=90, method=6); B.save(f'{web}/img/{tag}_s.webp', quality=40, alpha_quality=60, method=6)
    c, s = dict(col), dict(sh); print(tag, A.size, B.size, len(names))
    return {n: [*pa[n], *c[n].size, *meta[n]['a'], *pb[n], *s[n].size, *meta[n]['s']] for n in names}
HOJA = {'est': (est, 3600, 2400, 84), 'her': (her, 2400, 2000, 88), 'mon': (mon, 3200, 2400, 82), 'jef': (jef, 3400, 2600, 80), 'lan': (lan, 2800, 2200, 86), 'mar': (mar, 2600, 2200, 86), 'arc': (arc, 2600, 2200, 86)}
solo = os.environ.get('SOLO'); D = json.loads(open(web+'/datos.js').read().split('const HOJAS=')[1].split(';\n')[0]) if solo else {}
for tag, (d, *k) in HOJA.items():
    if not solo or tag == solo: D[tag] = go(d, tag, *k)
sizes = {f: os.path.getsize(f'{web}/img/{f}') for f in sorted(os.listdir(web+'/img'))}
open(web+'/datos.js', 'w').write('// Generado por arte/empacar.py: x,y,ancho,alto,anclaX,anclaY del color y luego de la sombra (a mitad de escala)\nconst HOJAS='+json.dumps(D, separators=(',',':'))+';\nconst PESOS='+json.dumps(sizes)+';\n')
print(sizes, sum(sizes.values()))
