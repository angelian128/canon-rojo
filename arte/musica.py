"""Música original de Cañón Rojo. Toca instrumentos grabados de FreePats (CC0) y escribe pistas que se repiten sin corte.
Uso: musica.py CARPETA_INSTRUMENTOS SALIDA [pista ...]      (necesita numpy, scipy y ffmpeg)"""
import sys, os, re, glob, subprocess
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
SR = 44100
INS, SAL = sys.argv[1], sys.argv[2]
rng = np.random.default_rng(7)
MARGEN = .2                                   # segundos repetidos antes y después del lazo

def lee(p, canales=1):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', str(canales), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(r, np.float32).astype(np.float64)
memo = {}
def muestra(p):
    if p not in memo:
        x = lee(p); a = np.abs(x); pk = a.max() or 1; i = np.argmax(a > pk * .02); memo[p] = x[max(0, i - 60):] / pk
    return memo[p]

class Inst:
    """Lee un .sfz sencillo: notas, repetidos y suelta."""
    def __init__(s, carpeta, suelta=None):
        f = glob.glob(f'{INS}/{carpeta}/**/*.sfz', recursive=True)[0]; s.dir = os.path.dirname(f); s.reg = []; g = {}; gl = {}; cur = None
        t = re.sub(r'//.*', '', open(f, encoding='latin-1').read())
        for tag, cuerpo in re.findall(r'<(\w+)>([^<]*)', t):
            d = dict(re.findall(r'(\w+)=(.*?)(?=\s+\w+=|\s*$)', cuerpo.replace('\n', ' ').strip()))
            if tag == 'global': gl = d
            elif tag == 'group': g = {**gl, **d}
            elif tag == 'region': s.reg.append({**(g or gl), **d})
        s.suelta = suelta if suelta is not None else min(3., float(gl.get('ampeg_release', g.get('ampeg_release', 1)))); s.n = 0
        for r in s.reg:
            if 'key' in r: r.setdefault('pitch_keycenter', r['key']); r.setdefault('lokey', r['key']); r.setdefault('hikey', r['key'])
            r['k'] = int(r['pitch_keycenter']); r['tn'] = float(r.get('tune', 0))
    def nota(s, m, dur, vel=.8):
        d = min(abs(r['k'] - m) for r in s.reg); ops = [r for r in s.reg if abs(r['k'] - m) == d]; s.n += 1; r = ops[s.n % len(ops)]
        x = muestra(os.path.join(s.dir, r['sample'].replace('\\', '/'))); paso = 2 ** ((m - r['k'] + r['tn'] / 100) / 12); n = int((dur + s.suelta) * SR)
        pos = np.arange(n) * paso
        if 'loop_end' in r and r.get('loop_mode') == 'loop_continuous':
            a, b = float(r['loop_start']), float(r['loop_end']); corr = 0; pos = np.where(pos > b, a + (pos - a) % (b - a), pos)
        y = np.interp(pos, np.arange(len(x)), x, right=0)
        e = np.ones(n); q = int(dur * SR); e[q:] = np.exp(-np.arange(n - q) / (s.suelta * SR / 5)); y = y * e
        if vel < .7:                                                    # suave: también más oscuro
            y = sosfilt(butter(1, 1200 + 6500 * vel, fs=SR, output='sos'), y)
        return y * vel

class Perc:
    """Golpes sueltos de una carpeta, ordenados de grave a agudo."""
    def __init__(s, nombre, maximo=1.2):
        s.l = []
        for p in sorted(glob.glob(f'{INS}/mundo/**/{nombre}/*.flac', recursive=True)):
            x = muestra(p)[:int(maximo * SR)].copy()
            if len(x) < 800: continue
            q = min(len(x), 900); x[-q:] *= np.linspace(1, 0, q); X = np.abs(np.fft.rfft(x[:8192])) ** 2; f = np.fft.rfftfreq(min(len(x), 8192), 1 / SR); s.l.append(((X * f).sum() / X.sum(), x))
        s.l.sort(key=lambda t: t[0]); s.n = 0
    def golpe(s, a, b, vel):
        """a,b: tramo de la lista (0 grave, 1 agudo)"""
        i, j = int(a * (len(s.l) - 1)), int(b * (len(s.l) - 1)); s.n += 1; return s.l[i + (s.n * 7) % (j - i + 1)][1] * vel

N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(t):
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', t); return N[m[1]] + (m[2] == '#') - (m[2] == 'b') + 12 * (int(m[3]) + 1)

def sala(seg=2.0, brillo=4200, previo=.018):
    n = int(seg * SR); t = np.arange(n) / SR; L = []
    for c in range(2):
        r = np.random.default_rng(50 + c).standard_normal(n) * np.exp(-t * 6.2 / seg); r = sosfilt(butter(1, [180, brillo], 'band', fs=SR, output='sos'), r); r[:int(.004 * SR)] = 0
        L.append(np.concatenate([np.zeros(int(previo * SR)), r / np.sqrt((r ** 2).sum())]))
    return L

class Pista:
    def __init__(s, bpm, tiempos):
        s.lazo = True; s.q = 60 / bpm; s.dur = tiempos * s.q; s.n = int(round(s.dur * SR)); s.seco = np.zeros((2, s.n)); s.eco = np.zeros((2, s.n))
    def pon(s, x, t, vol=1., pan=0., eco=.25, tarde=.007):
        """t en tiempos. Lo que pasa del final vuelve al principio: así el lazo no se corta."""
        i = int((t * s.q + rng.normal(0, tarde)) * SR); i = i % s.n if s.lazo else max(0, i); x = x * vol; a = (pan + 1) * np.pi / 4; k = 0
        while k < len(x):
            m = min(len(x) - k, s.n - i)
            for c, g in ((0, np.cos(a)), (1, np.sin(a))): s.seco[c, i:i + m] += x[k:k + m] * g; s.eco[c, i:i + m] += x[k:k + m] * g * eco
            k += m; i = 0
            if not s.lazo: break
    def cierra(s, nombre, rms=-19., seg=2.0, brillo=4200, kbps=112):
        ir = sala(seg, brillo); y = s.seco.copy()
        for c in range(2):
            w = fftconvolve(s.eco[c], ir[c])
            for k in range(0, len(w), s.n): z = w[k:k + s.n]; y[c, :len(z)] += z
        y = sosfilt(butter(2, 38, 'high', fs=SR, output='sos'), np.tile(y, 2), axis=1)[:, s.n:]
        y *= 10 ** (rms / 20) / np.sqrt((y ** 2).mean()); y = np.tanh(y * 1.05) / 1.02; m = int(MARGEN * SR)
        fuera = np.concatenate([y[:, -m:], y, y[:, :m]], 1).T.astype(np.float32); os.makedirs(SAL, exist_ok=True)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', f'{SAL}/{nombre}.mp3'], input=fuera.tobytes(), check=True)
        print(f'{nombre}: lazo {s.dur:.3f} s, pico {np.abs(y).max():.2f}, {os.path.getsize(f"{SAL}/{nombre}.mp3") // 1024} KB', flush=True)

# ---------- instrumentos ----------
_i = {}
def boca():
    """arpa de boca: solo los toques largos, que suenan en do# (68.5 Hz), llevados a la nota pedida"""
    b = Inst('boca', .6); b.reg = [r for r in b.reg if re.search(r'_p\d+|p[1-7]\.', r['sample'])]
    for r in b.reg: r['k'] = 37; r['tn'] = 23
    return b
def I(k):
    if k not in _i: _i[k] = {'gui': lambda: Inst('guitarra', .35), 'guil': lambda: Inst('guitarra', 1.6), 'bajo': lambda: Inst('bajo', .25), 'boca': boca, 'hang': lambda: Inst('hang', 2.5), 'oca': lambda: Inst('ocarina', .25),
        'coro': lambda: Inst('coro', 1.8), 'kal': lambda: Inst('kalimba', 1.2), 'tim': lambda: Inst('timbal', 1.6), 'cajon': lambda: Perc('CajonFlamenco'), 'dar': lambda: Perc('Darbuka'), 'palma': lambda: Perc('HandClap', .5),
        'cast': lambda: Perc('Castanets', .4), 'huevo': lambda: Perc('EggShaker', .4), 'mar': lambda: Perc('Maracas', .5), 'conga': lambda: Perc('LowConga'), 'pand': lambda: Perc('Tambourine', .8), 'clave': lambda: Perc('Claves', .5)}[k]()
    return _i[k]
AC = {'Dm': 'D3 A3 D4 F4', 'Dm2': 'D2 A2 D3 F3 A3 D4', 'Gm': 'G2 Bb3 D4 G4', 'Gm2': 'G2 D3 G3 Bb3 D4 G4', 'Bb': 'Bb2 F3 Bb3 D4', 'Bb2': 'Bb2 F3 Bb3 D4 F4', 'F': 'F2 C4 F4 A4', 'F2': 'F2 C3 F3 A3 C4 F4', 'C': 'C3 G3 C4 E4', 'C2': 'C3 E3 G3 C4 E4',
      'A': 'A2 E3 A3 C#4', 'A2': 'A2 E3 A3 C#4 E4', 'Eb': 'Eb3 Bb3 Eb4 G4', 'Eb2': 'Eb3 G3 Bb3 Eb4 G4'}
def rasgueo(P, ac, t, dur, vel=.7, abajo=True, vol=.33, pan=-.25, eco=.18, paso=.011):
    n = [midi(x) for x in AC[ac].split()]; n = n if abajo else n[::-1][:4]
    for i, m in enumerate(n): P.pon(I('gui').nota(m, dur * P.q, vel * rng.uniform(.9, 1.05)), t + i * paso / P.q, vol, pan + i * .04, eco, .002)
def melodia(P, ins, linea, t0, vol, pan=0., eco=.35, vel=.85, liga=1.0, oct=0):
    """linea: 'A4:2 F4:1 -:1' (nota:tiempos)"""
    t = t0
    for u in linea.split():
        k, d = u.split(':'); d = float(d)
        if k != '-': P.pon(I(ins).nota(midi(k) + 12 * oct, d * P.q * liga, vel * rng.uniform(.92, 1.06)), t, vol, pan, eco)
        t += d
    return t

# ---------- piezas ----------
def tema():
    """Tema de Luna: vals lento. Guitarra, y luego ocarina."""
    P = Pista(82, 24 * 3); A = 'Dm Dm Bb Bb F C A A Dm Gm Bb F Gm Dm A A Bb C F Dm Gm A Dm Dm'.split()
    for c, a in enumerate(A):
        n = [midi(x) for x in AC[a].split()]; t = c * 3; b = n[0] if n[0] < 50 else n[0] - 12
        P.pon(I('guil').nota(b, 2.8 * P.q, .75), t, .55, -.1, .2)
        for k, m in enumerate([n[1], n[2], n[3], n[2], n[1]]): P.pon(I('gui').nota(m, .9 * P.q, .5 + .08 * (k == 2)), t + .5 + k * .5, .34, -.3, .28)
        if c >= 8:
            for m in (n[1], n[2], n[3]): P.pon(I('coro').nota(m, 2.7 * P.q, .5), t, .06 if c < 16 else .1, 0, .5)
        if c >= 16: P.pon(I('bajo').nota(b, 2.6 * P.q, .6), t, .42, 0, .05)
    melodia(P, 'guil', 'A4:2 F4:1 D4:3 D5:2 C5:1 Bb4:2 A4:1 A4:2 C5:1 G4:3 E4:1 F4:1 G4:1 A4:3 A4:2 F4:1 Bb4:2 D5:1 D5:1 C5:1 Bb4:1 A4:2 C5:1 Bb4:1.5 A4:.5 G4:1 F4:2 D4:1 E4:2 C#4:1 E4:3', 0, .8, .15, .4)
    melodia(P, 'oca', 'D5:2 F5:1 E5:2 C5:1 F5:1 E5:1 C5:1 D5:3 Bb4:1 D5:1 G5:1 E5:2 C#5:1 D5:3 -:3', 48, .34, .2, .6, .8, .93)
    melodia(P, 'guil', 'F4:2 D4:1 G4:2 E4:1 A4:3 F4:3 D4:3 E4:3 F4:1 E4:1 D4:1 D4:3', 48, .5, -.2, .4, .7)
    P.cierra('tema', -20.5, 2.6)
def dia():
    """Recorrer el desierto: mucho aire, guitarra, arpa de boca y un pulso suave."""
    P = Pista(78, 64); A = 'Dm Dm C Bb Dm Dm Gm A Dm F C Bb Gm Bb A Dm'.split()
    mot = {0: 'A4:1 F4:.5 D4:2.5', 2: 'G4:1 E4:.5 C4:2.5', 4: 'D5:1 C5:.5 A4:2.5', 6: 'Bb4:.5 A4:.5 G4:3', 7: 'E4:1 C#4:3', 9: 'C5:1 A4:.5 F4:2.5', 11: 'D4:.5 F4:.5 Bb4:3', 13: 'F4:1 G4:.5 A4:2.5', 14: 'G4:.5 F4:.5 E4:3'}
    for c, a in enumerate(A):
        n = [midi(x) for x in AC[a].split()]; t = c * 4; b = n[0] if n[0] < 50 else n[0] - 12
        P.pon(I('guil').nota(b, 3.6 * P.q, .8), t, .6, -.1, .22); P.pon(I('gui').nota(n[1], 1 * P.q, .5), t + 1.5, .36, -.3, .3); P.pon(I('gui').nota(n[2], 1 * P.q, .55), t + 2, .36, -.25, .3)
        if c % 2: P.pon(I('gui').nota(n[3], .9 * P.q, .5), t + 3, .34, -.2, .3); P.pon(I('gui').nota(n[2], .5 * P.q, .45), t + 3.5, .3, -.3, .3)
        if c >= 4: P.pon(I('bajo').nota(b, 1.6 * P.q, .65), t, .42, 0, .04); P.pon(I('bajo').nota(b, .8 * P.q, .5), t + 2.5, .34, 0, .04)
        if c in mot: melodia(P, 'guil', mot[c], t, .72, .2, .42, .8)
        if c >= 4:
            for k in range(8): P.pon(I('huevo').golpe(.2, .8, .16 + .1 * (k % 2)), t + k * .5 + (.06 if k % 2 else 0), .55, .45, .1)
            P.pon(I('cajon').golpe(0, .15, .5), t, .42, .05, .15); P.pon(I('cajon').golpe(.6, .9, .22), t + 2, .34, .1, .2)
        if c in (3, 8, 15): P.pon(I('boca').nota(38, 2 * P.q, .6), t + 2, .3, -.5, .35)
    P.cierra('dia', -20.5, 2.0)
def lejos():
    """Zonas raras: hang, coro lejano y kalimba."""
    P = Pista(66, 48); A = 'Dm Bb Gm A Dm C Bb Dm Gm Bb A Dm'.split(); H = [62, 65, 69, 72, 74, 69, 65, 72]
    for c, a in enumerate(A):
        n = [midi(x) for x in AC[a].split()]; t = c * 4
        for m in n[1:]: P.pon(I('coro').nota(m, 3.9 * P.q, .5), t, .11, rng.uniform(-.4, .4), .5, .03)
        P.pon(I('coro').nota(n[0] - (12 if n[0] >= 48 else 0), 3.9 * P.q, .6), t, .15, 0, .3)
        for k, u in enumerate((0, 1.5, 2.5)): P.pon(I('hang').nota(H[(c * 3 + k * 2) % 8], 2 * P.q, .6 + .15 * (k == 0)), t + u, .5, .25 - .25 * k, .45)
        if c % 3 == 1: melodia(P, 'kal', ['A4:.5 D5:.5 F5:1', 'G4:.5 Bb4:.5 D5:1', 'E5:.5 C#5:.5 A4:1', 'F5:.5 E5:.5 D5:1'][c // 3], t + 1.5, .42, -.45, .6, .7)
        if c % 4 == 0: P.pon(I('guil').nota(38, 3 * P.q, .6), t, .5, -.1, .35)
        if c in (3, 9): P.pon(I('oca').nota(midi('A4'), 2.4 * P.q, .5), t + 1, .16, .3, .8)
    P.cierra('lejos', -22, 3.2, 3600)
def noche():
    """Tensión baja: pulso grave, notas que rozan."""
    P = Pista(60, 48); R = 'D2 D2 Eb2 D2 D2 D2 Bb1 A1 D2 D2 Eb2 D2'.split()
    for c, b in enumerate(R):
        t = c * 4; m = midi(b)
        P.pon(I('coro').nota(m + 12, 4.2 * P.q, .6), t, .2, 0, .4, .03); P.pon(I('coro').nota(m + 19, 4.2 * P.q, .4), t, .07, .3, .6, .03)
        P.pon(I('tim').nota(38, 2 * P.q, .45), t, .5, 0, .35); P.pon(I('tim').nota(38, 2 * P.q, .28), t + .5, .4, 0, .35)
        P.pon(I('guil').nota(m + 12, 3.5 * P.q, .6), t + 2, .45, -.2, .4)
        if c % 2: melodia(P, 'gui', ['D5:.25 Eb5:1.5', 'A4:.5 Bb4:1.5', 'F5:.25 E5:1.5', 'C#5:.5 D5:1.5', 'Eb5:.25 D5:1.5', 'A4:1 D4:1'][c // 2], t + 1, .34, .4, .75, .55)
        for k in (1.5, 3, 3.5): P.pon(I('dar').golpe(.1, .6, .2), t + k, .4, -.4, .4)
        if c % 3 == 2: P.pon(I('boca').nota(38, 2 * P.q, .5), t + 2.5, .26, .5, .5)
    P.cierra('noche', -22, 3.0, 2800)
def pelea():
    """Combate: palmas, cajón y cadencia andaluza."""
    P = Pista(136, 96); A = ['Dm2', 'Dm2', 'C2', 'C2', 'Bb2', 'Bb2', 'A2', 'A2'] * 3; bajo = {'Dm2': 38, 'C2': 36, 'Bb2': 34, 'A2': 33}
    for c, a in enumerate(A):
        t = c * 4; v = c // 8; b = bajo[a]
        for k, (u, l) in enumerate(((0, .5), (.75, .25), (1.5, .5), (2, .5), (2.75, .25), (3.5, .5))): P.pon(I('bajo').nota(b + (12 if k == 4 else 7 if k == 5 else 0), l * P.q, .85), t + u, .5, 0, .03, .004)
        for u, g in ((0, 1), (1.5, .8), (2.5, .9)): P.pon(I('cajon').golpe(0, .15, g), t + u, .62, 0, .12, .004)
        for u, g in ((1, .8), (3, .9), (3.5, .35), (.5, .25), (2.25, .3)): P.pon(I('cajon').golpe(.65, 1, g), t + u, .5, .12, .16, .004)
        for u in (.5, 1, 1.5, 2.5, 3, 3.5): P.pon(I('palma').golpe(0, 1, .55 + .3 * (u in (1, 3))), t + u, .3, -.45 if u % 1 else .45, .28, .008)
        if v: [P.pon(I('dar').golpe(.3, 1, .3 + .25 * (k % 4 == 0)), t + k * .5, .34, -.3, .15, .004) for k in range(8)]
        pat = ((0, 1, .8), (.75, 0, .5), (1.5, 1, .65), (2, 0, .5), (2.5, 1, .8), (3.25, 0, .5)) if v != 1 else ((0, 1, .9), (1.5, 1, .7), (2.5, 0, .6))
        for u, ab, g in pat: rasgueo(P, a, t + u, .5, g, ab, .24)
        if c % 8 == 7:
            for k in range(8): P.pon(I('cast').golpe(0, 1, .4 + .05 * k), t + 2 + k * .25, .4, .5, .25, .003)
            P.pon(I('tim').nota(45, 1 * P.q, .8), t + 3, .5, 0, .2)
        if c % 8 == 0: P.pon(I('tim').nota(38, 2 * P.q, 1), t, .8, 0, .25)
    for g in (1, 2):
        T = g * 32; L = 'A4:.5 A4:.5 D5:1 C5:.5 D5:.5 F5:1 E5:.5 D5:.5 C5:1 A4:2 G4:.5 A4:.5 C5:1 Bb4:.5 C5:.5 E5:1 D5:.5 C5:.5 Bb4:1 G4:2 F4:.5 G4:.5 Bb4:1 D5:.5 F5:.5 D5:1 C5:.5 Bb4:.5 A4:1 G4:2 E4:.5 F4:.5 G4:1 A4:.5 Bb4:.5 C#5:1 D5:.5 C#5:.5 Bb4:1 A4:2'
        melodia(P, 'gui', L, T, .62, .25, .25, .95, .9); 
        if g == 2: melodia(P, 'gui', L, T, .4, -.35, .25, .8, .9, -1)
    P.cierra('pelea', -17.5, 1.3)
def jefe():
    """Jefes: timbales, coro y guitarra en trémolo."""
    P = Pista(150, 96); R = ['D2', 'D2', 'Eb2', 'D2', 'D2', 'F2', 'Eb2', 'A1'] * 3; ac = {'D2': 'D4 F4 A4', 'Eb2': 'Eb4 G4 Bb4', 'F2': 'C4 F4 A4', 'A1': 'C#4 E4 A4'}
    for c, r in enumerate(R):
        t = c * 4; m = midi(r); v = c // 8
        for k in range(8): P.pon(I('bajo').nota(m if m >= 28 else m + 12, .4 * P.q, .95 if k in (0, 3, 6) else .65), t + k * .5, .48, 0, .03, .003)
        for u, g in ((0, 1), (.75, .6), (1.5, .9), (3, .8), (3.5, .7)): P.pon(I('tim').nota(38 if m != 33 else 45, 1.2 * P.q, g), t + u, .62, -.05, .22, .004)
        for u, g in ((1, .9), (3, 1), (2.5, .4), (3.75, .45)): P.pon(I('cajon').golpe(.6, 1, g), t + u, .55, .1, .2, .003)
        for u in (0, 1.5, 2, 3): P.pon(I('conga').golpe(0, .6, .7), t + u, .4, .3, .15, .004)
        for n in ac[r].split(): P.pon(I('coro').nota(midi(n), 3.8 * P.q, .75), t, .15, 0, .45, .01)
        P.pon(I('coro').nota(m + 12, 3.8 * P.q, .8), t, .2, 0, .3, .01)
        tr = [midi(n) for n in ac[r].split()]
        for k in range(16): P.pon(I('gui').nota(tr[(k * (1 + v)) % 3] + (12 if v == 2 and k % 4 == 0 else 0), .24 * P.q, .75 + .2 * (k % 4 == 0)), t + k * .25, .3, -.3 + .04 * k, .16, .002)
        if v: [P.pon(I('palma').golpe(0, 1, .7), t + u, .34, p, .35, .006) for u, p in ((1, -.5), (3, .5), (3.5, -.4))]
        if c % 8 == 7: [P.pon(I('tim').nota(38 + (k > 3) * 7, .5 * P.q, .5 + .07 * k), t + 2 + k * .25, .6, 0, .2, .002) for k in range(8)]
    for g in (1, 2): melodia(P, 'oca' if g == 1 else 'gui', 'D5:3 F5:1 A5:4 Bb5:3 G5:1 A5:4 F5:3 D5:1 C5:4 Bb4:2 Eb5:2 C#5:4', g * 32, .3 if g == 1 else .6, .2, .5, .9, .95)
    P.cierra('jefe', -17.5, 1.6)
# frases cortas para avisos
def frase(nombre, f, tiempos=8, bpm=100, rms=-20):
    P = Pista(bpm, tiempos); P.lazo = False; f(P); ir = sala(1.8); y = np.stack([s0 + fftconvolve(e, i)[:P.n] for s0, e, i in zip(P.seco, P.eco, ir)]); a = np.abs(y).max(0); fin = np.where(a > a.max() * .02)[0][-1]; y = y[:, :fin]; q = min(fin, 9000); y[:, -q:] *= np.linspace(1, 0, q)
    y = y / np.abs(y).max() * .8; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', f'{SAL}/f_{nombre}.wav'], input=y.T.astype(np.float32).tobytes(), check=True); print('frase', nombre, round(fin / SR, 2), flush=True)
def frases():
    m = lambda P, i, l, t=0, v=.7, p=0, e=.35: melodia(P, i, l, t, v, p, e, .85, 1.4)
    frase('mision', lambda P: (m(P, 'guil', 'D4:.25 F4:.25 A4:.25 D5:1.5'), P.pon(I('hang').nota(62, 1, .7), .75, .5, .2, .4)))
    frase('nivel', lambda P: (m(P, 'guil', 'D4:.2 F4:.2 A4:.2 D5:.2 F5:.2 A5:1.6'), rasgueo(P, 'Dm2', 1, 2, .8, True, .4), P.pon(I('pand').golpe(.2, .8, .6), 1, .4, .3, .3)))
    frase('capitulo', lambda P: (P.pon(I('tim').nota(38, 1.5, 1), 0, .9, 0, .3), rasgueo(P, 'Dm2', .02, 3.2, .9, True, .5, 0, .4, .03), m(P, 'oca', 'A4:.75 F4:.25 D4:2', .75, .3, .2, .7)), 10)
    frase('faro', lambda P: ([P.pon(I('tim').nota(38, .3, .2 + .06 * k), k * .1, .5, 0, .3, 0) for k in range(10)], P.pon(I('tim').nota(38, 1.5, 1), 1, .8, 0, .3), m(P, 'guil', 'D4:.2 A4:.2 D5:.2 F5:1.8', 1, .7), [P.pon(I('coro').nota(x, 1.6, .6), 1, .16, 0, .5) for x in (62, 65, 69)]))
    frase('cofre', lambda P: m(P, 'kal', 'D5:.15 F5:.15 A5:.15 D6:.8', 0, .7))
    frase('oro', lambda P: (m(P, 'guil', 'D5:.12 F5:.12 A5:.12 C6:.12 D6:1.4', .3, .6), m(P, 'hang', 'D4:.2 A4:.2 D5:1', 0, .7), P.pon(I('pand').golpe(.2, .8, .6), .8, .4, .3, .4)))
    frase('caer', lambda P: (m(P, 'guil', 'A4:.5 F4:.5 D4:.5 A3:.5 D3:2', 0, .8, 0, .5), P.pon(I('tim').nota(38, 2, .7), 2, .7, 0, .4)))
    frase('noche', lambda P: (P.pon(I('tim').nota(38, 1.5, .8), 0, .8, 0, .4), P.pon(I('boca').nota(38, 1.4, .8), .2, .6, -.2, .4), m(P, 'guil', 'D3:.5 Eb3:1.5', .6, .8, .1, .5)))
    frase('oleada', lambda P: ([P.pon(I('tim').nota(38, .5, .6 + .13 * k), u, .8, 0, .3) for k, u in enumerate((0, .4, .8, 1))], [P.pon(I('palma').golpe(0, 1, .9), u, .5, .3, .4) for u in (1, 1.25)], rasgueo(P, 'A2', 1, 1.2, .9, True, .4)))
    frase('amanece', lambda P: (m(P, 'guil', 'D4:.4 A4:.4 D5:.4 C5:.4 A4:1.6', 0, .7, .1, .5), m(P, 'oca', 'F5:.5 E5:.5 D5:1.4', 1.2, .22, .3, .8)), 9)
    frase('victoria', lambda P: (rasgueo(P, 'Dm2', 0, .4, .9), rasgueo(P, 'F2', .5, .4, .9), rasgueo(P, 'C2', 1, .4, .9), rasgueo(P, 'Dm2', 1.5, 2.4, 1, True, .45, 0, .3, .02), m(P, 'guil', 'A4:.5 C5:.5 E5:.5 D5:2', 0, .8, .2), [P.pon(I('palma').golpe(0, 1, .9), u, .5, p, .4) for u, p in ((0, -.4), (.5, .4), (1, -.4), (1.5, 0))], P.pon(I('tim').nota(38, 2, 1), 1.5, .9, 0, .3)), 9)
    frase('jefe', lambda P: ([P.pon(I('tim').nota(38, .3, .3 + .05 * k), k * .1, .7, 0, .3, 0) for k in range(14)], P.pon(I('tim').nota(38, 2, 1), 1.4, 1, 0, .4), [P.pon(I('coro').nota(x, 2, .9), 1.4, .25, 0, .5) for x in (38, 50, 53, 57)], rasgueo(P, 'Eb2', 1.4, 1, .9, True, .4), rasgueo(P, 'Dm2', 2.4, 2, 1, True, .45)), 10)
    frase('habil', lambda P: m(P, 'hang', 'A4:.15 D5:1', 0, .8, 0, .5))
    frase('compra', lambda P: m(P, 'kal', 'A4:.15 E5:.7', 0, .7))
    frase('hallazgo', lambda P: m(P, 'guil', 'A4:.2 Bb4:.2 E5:1.2', 0, .7, 0, .6))
if __name__ == '__main__':
    for k in sys.argv[3:] or ['tema', 'dia', 'lejos', 'noche', 'pelea', 'jefe', 'frases']: globals()[k]()
