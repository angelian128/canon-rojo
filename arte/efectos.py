"""Efectos de sonido de Cañón Rojo: mezcla grabaciones CC0 en capas y las junta en un solo archivo con índice.
Uso: efectos.py CARPETA_SONIDOS CARPETA_FRASES CARPETA_WEB"""
import sys, os, glob, subprocess, json
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; DIR, FRA, WEB = sys.argv[1:4]
rng = np.random.default_rng(3)
idx = {}
for p in glob.glob(f'{DIR}/**/*', recursive=True):
    b, e = os.path.splitext(os.path.basename(p))
    if e.lower() in ('.ogg', '.wav', '.mp3', '.flac') and not b.startswith('._'): idx.setdefault((os.path.relpath(p, DIR).split('/')[0], b), p)
memo = {}
def lee(c, b, crudo=False):
    if (c, b) not in memo:
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', idx[(c, b)], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(float); a = np.abs(x); w = np.where(a > a.max() * .03)[0]
        memo[(c, b)] = (x if crudo else x[max(0, w[0] - 40):w[-1] + 1]) / a.max()
    return memo[(c, b)]
def filt(x, lo=None, hi=None):
    if lo: x = sosfilt(butter(2, lo, 'high', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(2, hi, 'low', fs=SR, output='sos'), x)
    return x
def C(ruta, v=1, r=1, t=0, lo=None, hi=None, max_=None, sube=0):
    """capa: carpeta/nombre, volumen, velocidad (tono), retraso, filtros"""
    x = lee(*ruta.split('/')); x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
    if max_: x = x[:int(max_ * SR)].copy(); q = min(len(x), int(.05 * SR)); x[-q:] *= np.linspace(1, 0, q)
    if sube: q = int(sube * SR); x[:q] *= np.linspace(0, 1, q)[:len(x[:q])]
    return filt(x, lo, hi) * v, t
def bum(f=110, g=45, d=.25, v=.9, t=0):
    # la bocina del celular no toca graves: el golpe lleva también armónicos y un poco de aire, que sí se oyen
    n = int(d * SR); u = np.arange(n) / SR; q = np.sin(2 * np.pi * np.cumsum(g + (f - g) * np.exp(-u * 22)) / SR); y = q * .75 + filt(np.tanh(5 * q + 1.2), 160, 1500) * .5
    return (y * np.exp(-u * 5 / d) + filt(rng.standard_normal(n), 250, 1100) * np.exp(-u * 9 / d) * .55) * v, t
def aire(f0=700, f1=2600, d=.2, v=.5, t=0):
    n = int(d * SR); x = rng.standard_normal(n); S = np.fft.rfft(x); y = np.zeros(n); u = np.linspace(0, 1, n); f = np.geomspace(f0, f1, 5)
    for k in range(5): y += sosfilt(butter(1, [f[k] * .7, f[k] * 1.4], 'band', fs=SR, output='sos'), x) * np.exp(-((u - (k + .5) / 5) / .16) ** 2)
    return y / np.abs(y).max() * v * np.sin(np.pi * u) ** .7, t
def boca(tono, vocal, d=.085, v=1):
    """una sílaba sin palabras, para que cada personaje tenga voz"""
    F = {'a': (750, 1250, 2600), 'e': (480, 1900, 2600), 'o': (480, 880, 2500), 'u': (340, 760, 2400), 'i': (300, 2250, 3000)}[vocal]; n = int(d * SR); u = np.arange(n) / SR; f = tono * (1 + .06 * np.sin(np.pi * u / d)); s = 2 * ((np.cumsum(f) / SR) % 1) - 1 + rng.standard_normal(n) * .04; y = 0
    for q, g in zip(F, (1, .55, .22)): y = y + sosfilt(butter(1, [q * .9, q * 1.1], 'band', fs=SR, output='sos'), s) * g
    return y / np.abs(y).max() * np.minimum(1, np.minimum(u / .012, (d - u) / .03)) * v, 0
def junta(capas, eco=0):
    n = max(int(t * SR) + len(x) for x, t in capas); y = np.zeros(n + (int(.5 * SR) if eco else 0))
    for x, t in capas: i = int(t * SR); y[i:i + len(x)] += x
    if eco:
        q = int(.45 * SR); u = np.arange(q) / SR; ir = filt(rng.standard_normal(q) * np.exp(-u * 13), 250, 3500); ir /= np.sqrt((ir ** 2).sum()); y += fftconvolve(y, ir)[:len(y)] * eco
    return y
def V(n, f): return [f(k) for k in range(n)]
E, K, S1, S2 = 'rpg', 'kenney', 'sfx1', 'sfx2'
T = {   # nombre: [variantes], eco
 'paso': (V(4, lambda k: [C(f'{K}/footstep0{(0, 1, 7, 8)[k]}', .9, .9, hi=2600), C(f'{S2}/sfx100v2_footstep_0{k % 2 + 1}', .5, 1.1 - .1 * k)]), 0),
 'paso_sal': (V(3, lambda k: [C(f'{E}/item_stone_0{(2, 4, 2)[k]}', .7, .8 + .1 * k), C(f'{K}/footstep0{(1, 7, 8)[k]}', .6)]), 0),
 'esquiva': (V(2, lambda k: [aire(350, 1500, .3, .8), C(f'{K}/cloth{k + 1}', .8, 1.1)]), .1),
 'tajo': (V(3, lambda k: [aire(900, 3600 + 500 * k, .17, .9), C(f'{E}/blade_0{k + 1}', .35, .9)]), .1),
 'mazo': (V(2, lambda k: [aire(260, 900, .28, 1), C(f'{K}/cloth3', .4, .8)]), .1),
 'arco': (V(2, lambda k: [C(f'{S1}/spring_04', .7, 1.5 + .1 * k, max_=.16), aire(1200, 4200, .2, .5, .02), C('metal/wood_hit_07', .4, 1.4)]), .1),
 'clava': (V(2, lambda k: [C('metal/wood_hit_03', .8, 1.3 + .15 * k), C(f'{E}/wood_03', .5)]), .1),
 'carne': (V(4, lambda k: [C(f'{S1}/hit_0{(3, 1, 3, 4)[k]}', .9, .9 + .07 * k), C(f'agua/slime_{(16, 13, "05", 16)[k]}', .4, 1.1), bum(140, 60, .12, .6)]), .08),
 'critico': (V(2, lambda k: [C(f'{S1}/hit_03', .9, .8), C(f'{S2}/sfx100v2_metal_hit_01', .4, 1.3), bum(170, 50, .25, 1), C(f'{E}/blade_02', .5, .8, .02)]), .2),
 'hueso': (V(3, lambda k: [C(f'metal/wood_hit_0{(2, 3, 6)[k]}', .9, 1.15), C(f'metal/wood_cracking_0{k + 1}', .5), bum(140, 70, .1, .4)]), .1),
 'roca': (V(3, lambda k: [C(f'{S2}/sfx100v2_stones_0{k + 1}', .8, .95), C(f'metal/hammer_0{k + 1}', .3, .8), bum(130, 70, .1, .5)]), .15),
 'rompe_roca': (V(2, lambda k: [C(f'{E}/stones_0{k + 2}', 1, .8), C(f'{S1}/slam_0{2 + 2 * k}', .7, .8), C(f'{S2}/sfx100v2_stones_03', .6, .7, .06), bum(100, 38, .35, .9)]), .25),
 'metal': (V(4, lambda k: [C(f'metal/metal_sheet_0{k + 1}', .9, .9), C(f'{S1}/metal_0{(4, 7, 9, 5)[k]}', .5, 1.1)]), .15),
 'rompe_metal': (V(2, lambda k: [C(f'metal/metal_falling_0{k + 1}', .8, .9), C(f'{S1}/metal_{("08", "12")[k]}', .9, .85), bum(110, 45, .25, .6)]), .25),
 'madera': (V(3, lambda k: [C(f'metal/wood_hit_0{(1, 4, 8)[k]}', 1, .95), C(f'{S2}/sfx100v2_wood_hit_0{k + 1}', .5)]), .12),
 'rompe_madera': (V(2, lambda k: [C(f'metal/wood_breaking_0{k + 1}', 1, .9), C(f'metal/wood_falling_0{(1, 5)[k]}', .6, .9, .08), bum(110, 55, .2, .5)]), .2),
 'planta': (V(3, lambda k: [C(f'{K}/chop', .8, .9 + .12 * k), C(f'agua/splash_{("03", "10", "14")[k]}', .4, .9)]), .06),
 'rompe_planta': (V(2, lambda k: [C(f'agua/slime_{("13", "03")[k]}', .8, .8), C(f'metal/wood_cracking_0{k + 1}', .5, .8), C('agua/splash_02', .5, .9, .03)]), .1),
 'cristal': (V(3, lambda k: [C(f'{S1}/glass_0{(1, 2, 4)[k]}', .8, .95 + .08 * k), C(f'{S2}/sfx100v2_glass_01', .4, 1.4)]), .35),
 'rompe_cristal': (V(2, lambda k: [C(f'{S2}/sfx100v2_glass_0{(3, 5)[k]}', .9, .95), C(f'{S1}/glass_03', .6, .8, .05), C(f'{S1}/bell_03', .3, 1.2, .04), bum(150, 60, .2, .4)]), .45),
 'goma': (V(2, lambda k: [C(f'metal/wood_hit_0{(7, 9)[k]}', 1, .75), C(f'{S1}/spring_05', .35, .9)]), .1),
 'item_chatarra': (V(3, lambda k: [C(f'metal/tools_0{(1, 7, 5)[k]}', .7, 1.15, max_=.2)]), .05),
 'item_piedra': (V(2, lambda k: [C(f'{E}/item_stone_0{(2, 4)[k]}', .8, .85), C(f'{E}/wood_03', .4, 1.3)]), .05),
 'item_tuna': (V(2, lambda k: [C(f'{S1}/plop_0{k + 1}', .9, 1.1)]), .05),
 'item_cristal': (V(2, lambda k: [C(f'{E}/item_gem_0{(1, 3)[k]}', .8, 1.2), C(f'{S2}/sfx100v2_glass_04', .4, 1.3)]), .3),
 'moneda': (V(3, lambda k: [C(f'{E}/item_coins_0{k + 1}', .8, 1.15 + .06 * k)]), .1),
 'xp': (V(2, lambda k: [C(f'{E}/item_gem_02', .6, 1.5 + .3 * k)]), .2),
 'come': (V(2, lambda k: [C(f'cre1/eat_0{k + 1}', 1)]), .03),
 'toque': ([[C(f'{E}/wood_02', .7, 1.1)]], 0), 'abre': ([[C(f'{K}/bookFlip2', .7), C(f'{K}/handleSmallLeather', .5)]], 0), 'cierra': ([[C(f'{K}/bookClose', .7, 1.1)]], 0), 'pagina': ([[C(f'{E}/wood_02', .35, 1.5)]], 0),
 'no': ([[C('metal/wood_hit_05', .9, .8), C('metal/wood_hit_05', .8, .7, .11)]], .05),
 'equipa': ([[C(f'{K}/drawKnife2', .9, 1.05), C(f'{K}/metalLatch', .3, 1, .12)]], .1),
 'fabrica': ([[C('metal/hammer_01', .8, .9), C('metal/metal_hit_02', .4, .8), C('metal/hammer_02', .8, .95, .22), C('metal/metal_hit_02', .4, .9, .22), C('metal/hammer_03', .9, 1, .44), C(f'{S1}/metal_05', .5, 1.2, .44), C(f'{K}/metalLatch', .5, 1, .66)]], .2),
 'pieza': ([[C('metal/tools_09', .8), C('metal/tools_04', .8, .9, .35), C(f'{S1}/metal_12', .7, .9, .8)]], .2),
 'cofre': (V(2, lambda k: [C(f'{K}/creak{k + 1}', .5, 1.1, max_=.4), C(f'{S1}/wooded_box_open', .8), C(f'{K}/handleCoins', .7, 1, .25)]), .15),
 'cava': (V(2, lambda k: [C(f'{S2}/sfx100v2_stones_0{k + 1}', .7, .7, hi=3000), C(f'{E}/stones_01', .4, .7), C(f'{K}/cloth1', .6, .8)]), .05),
 'puerta': ([[C(f'{S1}/slam_03', .8, .8), C(f'{K}/creak3', .6, .7)]], .3),
 'fuego_prende': ([[C(f'{E}/spell_fire_03', 1, .8), C(f'{E}/spell_fire_06', .8, .7, .1), aire(200, 900, .5, .5)]], .15),
 'altar': ([[C(f'{S1}/gong_01', .7, .7), C(f'{S1}/bell_01', .4, .6, .1), C(f'{S1}/bell_03', .3, .8, .3), bum(80, 40, .8, .8)]], .7),
 'generador': ([[C(f'{S1}/switch_01', .8), C('mas/generic_car_startengine', .8, .7, .1), C('mas/loop_generator_1', .6, 1, .9, max_=2, sube=.4), bum(70, 40, .6, .6, .9)]], .15),
 'estatica': (V(2, lambda k: [C('mas/ScatterNoise1', .5, 1 + .2 * k, max_=1.1, lo=500, hi=3800, sube=.05)]), 0),
 'herido': (V(3, lambda k: [C(f'{S1}/hit_0{(3, 4, 3)[k]}', 1, .8 + .06 * k), C(f'cre2/human_0{(1, 3, 5)[k]}', .45), bum(120, 45, .2, 1)]), .06),
 'corazon': ([[bum(105, 60, .16, 1), bum(90, 52, .18, .7, .19)]], 0),
 'baba_salta': (V(3, lambda k: [C(f'cre2/slime_0{(1, 3, 7)[k]}', .9, .8), C(f'agua/slime_0{k + 3}', .5, .8)]), .08),
 'baba_muere': (V(2, lambda k: [C(f'agua/slime_{("09", "13")[k]}', 1, .75), C(f'agua/splash_{("12", "05")[k]}', .6, .8)]), .1),
 'lobo_grune': (V(2, lambda k: [C(f'mas/{("dog-growl", "dog-snarl")[k]}', 1, .82)]), .1),
 'lobo_ataca': (V(2, lambda k: [C(f'cre1/barking_0{k + 1}', .8, .75), C('mas/dog-snarl', .6, 1.05)]), .1),
 'lobo_muere': (V(2, lambda k: [C(f'cre1/hurt_0{(3, 4)[k]}', .9, .85), bum(90, 45, .2, .5, .1)]), .12),
 'aullido': ([[C('mas/wolf_monster_6', 1, 1.05)]], .5),
 'hueso_tensa': (V(2, lambda k: [C(f'metal/wood_squeak_0{k + 1}', .6, .8), C(f'metal/wood_cracking_0{k + 1}', .6, .9, .12)]), .1),
 'hueso_muere': (V(2, lambda k: [C(f'metal/wood_falling_0{(5, 6)[k]}', 1, 1.1), C(f'cre2/die_0{(2, 4)[k]}', .3, .8)]), .15),
 'golem_alza': (V(2, lambda k: [C(f'{E}/stones_0{k + 2}', .6, .55), C(f'cre1/monster_0{(4, 7)[k]}', 1, .75)]), .2),
 'golem_golpe': (V(2, lambda k: [C(f'{S1}/slam_0{2 + 2 * k}', .9, .65), C(f'{E}/stones_0{k + 2}', .7, .7, .03), bum(85, 32, .55, 1.2)]), .3),
 'golem_muere': ([[C(f'{E}/stones_03', 1, .6), C(f'{E}/stones_02', .9, .7, .2), C(f'{S1}/slam_04', .8, .6, .35), C('cre1/monster_07', .7, .6), bum(80, 30, .6, 1, .35)]], .3),
 'gusano_cava': (V(2, lambda k: [C(f'{E}/stones_0{k + 2}', .5, .5, hi=3500), bum(60, 38, .5, .5), C('cre1/monster_04', .6, .8, hi=1600), aire(300, 900, .9, .4)]), .1),
 'gusano_sale': (V(2, lambda k: [C(f'{E}/stones_0{k + 2}', .8, .75), C(f'cre2/roar_0{(5, 6)[k]}', 1, .8), C('cre2/monster_17', .3, .7), bum(95, 35, .45, 1)]), .25),
 'gusano_muere': ([[C('cre2/roar_05', 1, .7), C('agua/slime_09', .7, .6, .2), C(f'{E}/stones_02', .5, .6, .3)]], .25),
 'reina_ruge': (V(2, lambda k: [C(f'cre2/monster_{(19, 17)[k]}', .8, .6), C(f'cre2/roar_0{(5, 6)[k]}', .9, .6), bum(70, 34, .8, .7)]), .45),
 'reina_tensa': (V(2, lambda k: [C(f'cre2/bug_{("05", "10")[k]}', .9, .6), C(f'cre2/bug_{("07", "12")[k]}', .7, .6, .15)]), .2),
 'coloso_ruge': (V(2, lambda k: [C(f'{K}/creak{k + 1}', .6, .35), C(f'cre1/monster_0{(4, 7)[k]}', 1, .55), C(f'{S1}/metal_08', .6, .5), bum(60, 30, .9, 1)]), .5),
 'coloso_tensa': (V(2, lambda k: [C(f'{K}/creak{k + 1}', .8, .5), C('metal/metal_spring_01', .5, .6, .1)]), .25),
 'jefe_golpe': (V(3, lambda k: [C(f'{S1}/slam_0{(2, 4, 6)[k]}', .9, .6), C(f'{S1}/metal_{("08", "12", "07")[k]}', .4, .6), C(f'{E}/stones_0{(2, 3, 2)[k]}', .5, .6, .04), bum(90, 28, .7, 1.3)]), .4),
 'jefe_muere': ([[C(f'{S1}/slam_02', 1, .5), C(f'{E}/stones_03', .8, .5, .15), C('cre2/roar_06', .9, .5, .1), C('metal/metal_falling_01', .6, .6, .5), C(f'{S1}/slam_04', 1, .5, .7), bum(70, 26, 1.2, 1.4), bum(60, 26, 1, 1.2, .7)]], .5),
 'trueno': (V(3, lambda k: [C(f'{S2}/sfx100v2_thunder_01', 1, .85 + .14 * k)]), .2),
 'rayo': (V(2, lambda k: [C(f'{S1}/shot_01', .9, .7), C(f'{S2}/sfx100v2_hit_03', .8, .8), C(f'{S2}/sfx100v2_thunder_01', .9, 1.2 + .15 * k, .04), bum(110, 30, .7, 1.1)]), .3),
 'auto_prende': ([[C('mas/generic_car_startengine', 1, .92)]], .1), 'auto_apaga': ([[C('mas/loop_1_0', .7, .7, max_=.5), C(f'{S1}/door_close_02', .8, .9, .25)]], .1),
 'auto_choca': (V(2, lambda k: [C(f'{S1}/metal_{("08", "12")[k]}', 1, .8), C(f'metal/metal_sheet_0{(3, 6)[k]}', .7, .8), bum(100, 40, .3, 1)]), .15),
 'atropella': (V(2, lambda k: [C(f'{S1}/metal_0{(7, 9)[k]}', .8, .75), C(f'{S1}/hit_03', .8, .7), bum(120, 45, .25, 1)]), .1),
 'zorro': (V(2, lambda k: [C(f'cre1/cute_0{(3, 6)[k]}', .9, 1)]), .1), 'zorro_muerde': (V(2, lambda k: [C(f'cre1/barking_0{k + 1}', .8, 1.5)]), .05),
 'muro': (V(2, lambda k: [C(f'metal/wood_slam_0{k + 2}', 1, .9), C(f'metal/wood_cracking_0{k + 1}', .5)]), .1),
 'voz_tu': (V(5, lambda k: [boca(150 + 9 * (k % 3), 'aeoua'[k])]), .04), 'voz_luna': (V(5, lambda k: [boca(238 + 16 * (k % 3), 'aeoia'[k])]), .06), 'voz_chayo': (V(5, lambda k: [boca(196 + 12 * (k % 3), 'aeoue'[k], .1)]), .04), 'voz_chema': (V(5, lambda k: [boca(98 + 7 * (k % 3), 'aeouo'[k], .1)]), .04),
}
# frases tocadas con instrumentos
FR = {p[2:-4]: p for p in sorted(os.listdir(FRA)) if p.startswith('f_')}
def lazo(x, seg, cruce=.8):
    """hace que el final se funda con el principio y repite un poco a los lados"""
    n = int(seg * SR); c = int(cruce * SR); y = x[:n + c].copy(); u = np.linspace(0, np.pi / 2, c); y[:c] = y[:c] * np.sin(u) + y[n:n + c] * np.cos(u); y = y[:n]; m = int(.2 * SR); return np.concatenate([y[-m:], y, y[:m]])
def ruido(seg, f, q=1):
    n = int(seg * SR); return sosfilt(butter(1, [f / (1 + q), f * (1 + q)], 'band', fs=SR, output='sos'), rng.standard_normal(n))
def lazos():
    v = lee('viento', 'Wind2', True); v = np.tile(np.concatenate([v[4000:-4000]]), 4)[:int(13 * SR)]; u = np.arange(len(v)) / SR; r = ruido(13, 420, .6) * (1 + .6 * np.sin(2 * np.pi * u / 6)) * .25
    yield 'viento', lazo(filt(v, 60, 2500) / np.abs(v).max() * .5 + r, 12), 12, 56
    a = ruido(9, 700, 1.2) * (1 + .5 * np.sin(2 * np.pi * np.arange(9 * SR) / SR / 4)) + ruido(9, 3200, .5) * .5 * (1 + .7 * np.sin(2 * np.pi * np.arange(9 * SR) / SR / 2.667 + 1)) + ruido(9, 160, .8) * .9; yield 'arena', lazo(a, 8), 8, 64
    g = lee('grillos', 'crickets-oneloop', True); yield 'grillos', lazo(filt(g, 300), 12), 12, 64
    f = lee('fuego', 'fire-1', True); d = min(len(f) / SR - .5, 6); yield 'fuego', lazo(filt(f, 80), d - .1, .4), d - .1, 64
    l = lee('lluvia', '2', True); yield 'lluvia', lazo(filt(l, 90)[SR:], 10), 10, 64
    m = lee('mas', 'loop_2_0', True); m = np.tile(m, 3); m = m * .35 + filt(np.tanh(7 * m), 170, 1900) * .7; m = m[len(m) // 3:len(m) // 3 * 2]; L = len(m) / SR; k = int(.2 * SR); yield 'motor', np.concatenate([m[-k:], np.tile(m, 3), m[:k]]), 3 * L, 80
    z = ruido(9, 90, .5) * .6; u = np.arange(9 * SR) / SR; z = z + sum(np.sin(2 * np.pi * h * u + h) * g * (1 + .5 * np.sin(2 * np.pi * u / 8 * k)) for k, (h, g) in enumerate(((587.375, .035), (880., .03), (1174.75, .02), (1760., .012)), 1)); yield 'brillo', lazo(z, 8, .5), 8, 56
def mp3(x, kb, can=1): return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(can), '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
def nivela(y, meta=-13):
    w = int(.05 * SR); L = lambda z: np.sqrt(np.convolve(z ** 2, np.ones(w) / w, 'same').max()); e = L(y) ** .4 * L(filt(y, 320)) ** .6; y = y * 10 ** (meta / 20) / e; return np.tanh(y * .9) / .95
if __name__ == '__main__':
    datos, ind, laz, info = b'', {}, {}, []
    def mete(n, b):
        global datos; ind.setdefault(n, []).append([len(datos), len(b)]); datos += b
    for n, (vs, eco) in T.items():
        for v in vs:
            y = nivela(junta(v, eco)); a = np.abs(y); y = y[:np.where(a > .004)[0][-1] + 1]; q = min(len(y), 700); y[-q:] *= np.linspace(1, 0, q); mete(n, mp3(y, 80)); info.append((n, len(y) / SR, np.abs(y).max()))
    for n, p in FR.items():
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{FRA}/{p}', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True).stdout, np.float32); mete('f_' + n, mp3(x, 96, 2))
    for n, x, seg, kb in lazos():
        x = x * 10 ** (-20 / 20) / np.sqrt((x ** 2).mean()); mete(n, mp3(np.tanh(x), kb)); laz[n] = round(seg, 5)
    os.makedirs(f'{WEB}/son', exist_ok=True); open(f'{WEB}/son/efectos.mp3', 'wb').write(datos)
    pistas = {'tema': 72 * 60 / 82, 'dia': 64 * 60 / 78, 'lejos': 48 * 60 / 66, 'noche': 48., 'pelea': 96 * 60 / 136, 'jefe': 96 * 60 / 150}
    open(f'{WEB}/sonidos.js', 'w').write('// Índice de sonidos. Lo escribe arte/efectos.py\nconst SONIDOS=' + json.dumps(ind, separators=(',', ':')) + ',LAZOS=' + json.dumps(laz, separators=(',', ':')) + ',PISTAS=' + json.dumps({k: round(v, 5) for k, v in pistas.items()}, separators=(',', ':')) + ';\n')
    print(len(info), 'efectos,', len(datos) // 1024, 'KB'); print(' '.join(f'{n}:{d:.2f}' for n, d, _ in info))
