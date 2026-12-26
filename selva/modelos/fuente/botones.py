#!/usr/bin/env python3
"""Dibuja ui/botones.svg: todos los botones del celular en una sola lámina (dibujos propios).
Una sola lámina = el celular los pinta todos de un jalón. Las posiciones están en scripts/tactil.gd."""
import math
H, N, O = '#EFE6D3', '#E8923A', '#161712'
P = lambda a, r: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
def lin(pts, w, c=H, extra=''):
    return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'
def pol(pts, c=H, extra=''):
    return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="{c}" {extra}/>'
def cir(x, y, r, c=H, extra=''): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" {extra}/>'
def aro(r, w, c=H, o=1.0): return f'<circle cx="0" cy="0" r="{r}" fill="none" stroke="{c}" stroke-width="{w}" stroke-opacity="{o}"/>'
def cam(d, c=H, w=0, extra=''):
    return f'<path d="{d}" fill="{"none" if w else c}" ' + (f'stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" ' if w else '') + extra + '/>'
def arco(r, a, b, w, c, o=1.0):
    x, y = P(a, r); x2, y2 = P(b, r)
    return cam(f'M{x:.1f},{y:.1f} A{r},{r} 0 0 1 {x2:.1f},{y2:.1f}', c, w, f'stroke-opacity="{o}"')
def rombo(a, r, l, an, c, relleno=O):
    x, y = P(a, r); s = f'<g transform="translate({x:.1f},{y:.1f}) rotate({a + 90})">'
    return s + f'<polygon points="0,{-l} {an},0 0,{l * .8} {-an},0" fill="{relleno}" stroke="{c}" stroke-width="3.4" stroke-linejoin="round"/></g>'
def disco(r):
    # fondo de pizarra, doble aro y rayones finos
    s = cir(0, 0, r, 'url(#piz)')
    for a, b, q in ((200, 236, .8), (20, 48, .72), (100, 122, .84), (300, 322, .66)): s += arco(r * q, a, b, 1.4, H, .13)
    return s + aro(r * .9, 1.6, H, .32) + aro(r, 5, H, .88)

def flecha_arco():
    s = '<g transform="rotate(-45) translate(-6,0)">'
    s += lin([(-26, -84), (-26, 84)], 3)
    s += cam('M-34,-92 C-22,-88 -20,-82 -14,-74 C12,-58 34,-34 34,0 C34,34 12,58 -14,74 C-20,82 -22,88 -34,92 C-28,82 -28,76 -22,68 C2,50 19,30 19,0 C19,-30 2,-50 -22,-68 C-28,-76 -28,-82 -34,-92 Z')
    s += pol([(17, -15), (36, -17), (36, 17), (17, 15)], N)
    for y in (-48, 48): s += f'<g transform="translate(13,{y}) rotate({38 if y < 0 else -38})">' + pol([(-10, -7), (10, -7), (10, 7), (-10, 7)], N) + '</g>'
    s += lin([(-74, 0), (74, 0)], 6)
    s += pol([(100, 0), (68, -13), (75, 0), (68, 13)])
    s += pol([(-88, -15), (-62, -13), (-48, 0), (-62, 13), (-88, 15), (-76, 0)], N)
    return s + '</g>'
def machete():
    s = '<g transform="rotate(-48) translate(-8,0)">'
    s += cam('M-22,-10 L56,-17 C82,-19 100,-4 96,15 C70,17 30,13 -22,11 Z')
    s += lin([(-10, -3), (58, -9)], 2.4, O, 'stroke-opacity="0.45"')
    s += pol([(-30, -17), (-21, -17), (-21, 17), (-30, 17)])
    s += cam('M-32,-10 C-46,-7 -58,-12 -78,-12 C-90,-8 -90,14 -78,17 C-72,10 -50,11 -32,11 Z', N)
    return s + cir(-46, 1, 3.4, O) + cir(-66, 1, 3.4, O) + '</g>'
def ojo():
    s = cam('M-66,0 Q0,-56 66,0 Q0,56 -66,0 Z', H, 7) + cir(0, 0, 19) + cir(0, 0, 8.5, O) + cir(6, -6, 3.4)
    for a in range(-150, -29, 20):
        for g in (1, -1):
            x, y = P(a, 1); s += lin([(x * 58, g * y * 46), (x * 71, g * y * 60)], 5, N)
    return s
def correr():
    s = ''
    for x in (-82, -61): s += lin([(x, -20), (x + 17, 0), (x, 20)], 8, N)
    s += cir(37, -55, 12.5)
    s += lin([(24, -30), (4, 8)], 20) + lin([(27, -31), (45, -10), (64, -20)], 9.5) + lin([(20, -33), (-7, -34), (-22, -14)], 9.5)
    return s + lin([(6, 10), (37, 22), (30, 58)], 12.5) + lin([(2, 10), (-10, 38), (-42, 46)], 12.5)
def saltar():
    return ''.join(pol([(0, y - 34), (52, y + 14), (52, y + 32), (0, y - 11), (-52, y + 32), (-52, y + 14)]) for y in (-14, 26))
def agachado():
    s = cir(27, -29, 13) + lin([(12, -10), (-22, 14)], 22) + lin([(14, -6), (38, 8), (54, 0)], 9)
    s += lin([(-22, 20), (16, 16), (8, 50), (24, 50)], 12) + lin([(-26, 20), (-8, 46), (-38, 50)], 12)
    for x, h, k in ((-66, 44, -10), (-54, 62, 4), (46, 34, 8), (58, 54, -4), (69, 38, 9)):
        s += cam(f'M{x - 5},62 Q{x},{62 - h * .5} {x + k},{62 - h} Q{x + 6},{62 - h * .4} {x + 5},62 Z', N)
    return s
def trampa():
    s = aro(60, 9)
    for i in range(12):
        a = i * 30 + 15; s += pol([P(a - 9, 57), P(a, 31), P(a + 9, 57)])
    for g in (-1, 1): s += pol([(g * 54, -11), (g * 80, -8), (g * 80, 8), (g * 54, 11)])
    return s + lin([(-58, 0), (58, 0)], 5) + cir(0, 0, 15, N) + cir(0, 0, 5, O)
def curar():
    s = '<g transform="rotate(-12)">' + pol([(-18, -58), (18, -58), (18, -18), (58, -18), (58, 18), (18, 18), (18, 58), (-18, 58), (-18, 18), (-58, 18), (-58, -18), (-18, -18)], H, f'stroke="{H}" stroke-width="6" stroke-linejoin="round"')
    return s + cam('M-20,20 C-22,-8 0,-24 24,-24 C26,2 8,22 -20,20 Z', N) + lin([(-26, 27), (12, -12)], 3.4, O) + '</g>'
def craneo():
    s = ''
    for g in (-1, 1):
        s += cam(f'M{g * 14},-26 C{g * 30},-34 {g * 52},-44 {g * 50},-76 M{g * 34},-40 C{g * 34},-54 {g * 28},-62 {g * 24},-70 M{g * 45},-51 C{g * 58},-52 {g * 66},-58 {g * 70},-66', H, 8)
        s += lin([(g * 44, 2), (g * 52, 22)], 6, N) + lin([(g * 57, -6), (g * 66, 16)], 6, N) + lin([(g * 36, 32), (g * 42, 46)], 6, N)
    s += cam('M0,-36 C20,-36 34,-24 31,-4 C29,10 20,18 17,38 C15,56 9,64 0,64 C-9,64 -15,56 -17,38 C-20,18 -29,10 -31,-4 C-34,-24 -20,-36 0,-36 Z')
    for g in (-1, 1): s += cam(f'M{g * 9},-6 C{g * 13},-15 {g * 23},-14 {g * 24},-6 C{g * 22},4 {g * 13},5 {g * 9},-6 Z', O) + pol([(g * 3, 48), (g * 9, 38), (g * 8, 52)], O)
    return s + pol([(0, -28), (5, -18), (0, -8), (-5, -18)], N)
def mochila():
    s = lin([(-34, -58), (34, -58)], 20) + cam('M-44,-40 C-44,-46 44,-46 44,-40 L48,52 C48,64 -48,64 -48,52 Z')
    s += cam('M-45,-34 L45,-34 L40,4 C38,10 -38,10 -40,4 Z', O, 4) + cam('M-26,22 L26,22 L26,50 L-26,50 Z', O, 4)
    for g in (-1, 1): s += lin([(g * 24, -66), (g * 24, 12)], 6, O, 'stroke-opacity="0.8"')
    return s + pol([(-8, 2), (8, 2), (8, 18), (-8, 18)], N)
def rama():
    s = lin([(0, 66), (0, -34)], 6) + cam('M0,-72 C15,-54 15,-38 0,-26 C-15,-38 -15,-54 0,-72 Z', N)
    for y, l in ((-14, 40), (12, 50), (38, 44)):
        for g in (-1, 1): s += cam(f'M{g * 4},{y + 10} C{g * l * .3},{y - 14} {g * l * .8},{y - 16} {g * l},{y - 12} C{g * l * .95},{y + 6} {g * l * .5},{y + 14} {g * 4},{y + 10} Z')
    return s
def mapa():
    s = pol([(-58, -42), (-20, -54), (20, -42), (58, -54), (58, 42), (20, 54), (-20, 42), (-58, 54)], H, f'stroke="{H}" stroke-width="5" stroke-linejoin="round"')
    s += lin([(-20, -52), (-20, 42)], 3.4, O) + lin([(20, -42), (20, 52)], 3.4, O)
    s += ''.join(lin(q, 5.5, O) for q in ([(-46, 26), (-38, 18)], [(-30, 10), (-24, 4)], [(-10, -2), (-1, -3)], [(8, 2), (14, 8)]))
    return s + lin([(28, 6), (48, 26)], 8, N) + lin([(48, 6), (28, 26)], 8, N)
def engrane():
    s = ''.join(f'<g transform="rotate({i * 45})">' + pol([(-12, -70), (12, -70), (17, -44), (-17, -44)]) + '</g>' for i in range(8))
    return s + aro(39, 22) + aro(20, 5, N)

piezas = []
def pon(x, y, s): piezas.append(f'<g transform="translate({x},{y})">{s}</g>')
def grande(ic):
    s = aro(143, 2.4, H, .55)
    for c in range(4): s += arco(153, c * 90 + 11, c * 90 + 36, 4, N, .95) + arco(153, c * 90 + 54, c * 90 + 79, 4, N, .95)
    s += disco(130)
    for a in (45, 135, 225, 315): s += rombo(a, 146, 15, 9, H)
    for a in (0, 90, 180, 270): s += rombo(a, 158, 25, 13, H, '#2a2115')
    return s + f'<g transform="scale(1.1)">{ic}</g>'
pon(192, 192, grande(flecha_arco()))
pon(576, 192, grande(machete()))
b = cir(0, 0, 160, 'url(#piz)', 'fill-opacity="0.62"') + aro(150, 1.6, H, .3) + aro(160, 5, H, .8)
for a in (0, 90, 180, 270): b += f'<g transform="rotate({a})">' + pol([(0, -146), (15, -114), (0, -123), (-15, -114)], H, 'fill-opacity="0.85"') + pol([(0, -112), (6, -102), (0, -92), (-6, -102)], N) + '</g>'
for a in (45, 135, 225, 315): b += lin([P(a, 122), P(a, 138)], 4, H, 'stroke-opacity="0.6"')
pon(960, 192, b)
pon(1344, 192, aro(160, 13, '#FFC04D', .95) + aro(176, 7, N, .35) + aro(146, 6, N, .3))
for i, f in enumerate((ojo, correr, saltar, trampa, machete, flecha_arco, agachado, curar, craneo, mochila, rama, mapa, engrane)):
    pon(128 + i % 6 * 256, 512 + i // 6 * 256, disco(116) + f'<g transform="scale(0.98)">{f()}</g>')
k = cir(0, 0, 112, 'url(#mad)') + ''.join(aro(r, 3, '#7A4312', .4) for r in (28, 46, 64, 82, 98)) + aro(112, 6, '#FFD58A', .9)
pon(128 + 256, 512 + 512, k)
open('ui/botones.svg', 'w').write('<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1152" viewBox="0 0 1536 1152"><defs>'
    '<radialGradient id="piz" cx="0.42" cy="0.34" r="0.75"><stop offset="0" stop-color="#3A3D38" stop-opacity="0.86"/><stop offset="1" stop-color="#121310" stop-opacity="0.9"/></radialGradient>'
    '<radialGradient id="mad" cx="0.42" cy="0.36" r="0.75"><stop offset="0" stop-color="#F6BC69"/><stop offset="1" stop-color="#B56A22"/></radialGradient></defs>' + ''.join(piezas) + '</svg>')
