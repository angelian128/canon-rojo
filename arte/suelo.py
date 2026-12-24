"""Texturas de suelo repetibles (arena con ondas, barro agrietado). Uso: python suelo.py salida"""
import sys, numpy as np, math
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
OUT = sys.argv[1]; N = 1024; SQ = math.sin(math.radians(40)); M = N/96   # metros por loseta
rng = np.random.default_rng(7); W = lambda a, s: gaussian_filter(a, s, mode='wrap')
def fbm(beta, lo=1, seed=0):
    r = np.random.default_rng(seed); f = np.fft.fftfreq(N)*N; k = np.hypot(*np.meshgrid(f, f)); k[0,0] = 1
    a = np.fft.ifft2(np.fft.fft2(r.standard_normal((N,N)))*np.where(k < lo, 0, k**(-beta/2))).real; return a/a.std()
yy, xx = np.mgrid[0:N, 0:N].astype(float)
def warp(a, dx, dy): return map_coordinates(a, [(yy+dy) % N, (xx+dx) % N], order=1, mode='wrap')
L = np.array([math.cos(math.radians(168)), -math.sin(math.radians(168)), .62]); L /= np.linalg.norm(L)   # y de imagen hacia abajo
def shade(h, k):
    gx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))/2*k; gy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))/2*k
    n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return np.clip((n@L)/L[2], 0, 2.2)
def ao(h, s, k): return np.clip(1-np.clip(W(h, s)-h, 0, None)*k, .25, 1)
def lerp(a, b, t): return a+(b-a)*np.clip(t, 0, 1)[..., None]
C = lambda *c: np.array(c, float)
def grains(img, seed, n, dark):
    r = np.random.default_rng(seed); h = np.zeros((N,N))
    for _ in range(n):
        x, y, s = r.integers(N), r.integers(N), r.choice([1.2,1.8,2.6,4.2], p=[.5,.3,.15,.05]); R = int(s*3)+2
        q = np.arange(-R, R+1); X, Y = np.meshgrid(q, q/SQ*.9); d = np.hypot(X*r.uniform(.8,1.2), Y)/s
        b = np.clip(1.25-d, 0, 1)**.5*s; ix = np.ix_((y+q) % N, (x+q) % N); h[ix] = np.maximum(h[ix], b)
    m = np.clip(h*1.4, 0, 1); sh = np.roll(np.roll(m, 3, 1), 1, 0); sh = W(sh, .8)*(1-m)
    img = img*(1-.42*sh[..., None]); col = C(150,84,50)*shade(h, .55)[..., None]*(.8+.25*W(rng.standard_normal((N,N)), 5)[..., None]*5)
    return img*(1-m[..., None])+col*m[..., None]
def save(img, name, q=86):
    img = np.clip(img, 0, 255).astype(np.uint8); Image.fromarray(img).resize((N, round(N*SQ)), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=q)
b1, b2, b3 = fbm(3.4, 1, 1), fbm(3.2, 1, 2), fbm(2.2, 4, 3); fine = fbm(.9, 30, 4)
# --- arena con ondas de viento
ph = 2*math.pi*(xx*17+yy*5)/N+b1*2.1+b2*.8; s = np.sin(ph); rip = (.5+.5*np.sin(ph+.55*s))**1.35
amp = np.clip(.55+.42*b2, .08, 1); h = rip*3.3*amp+b1*7+b3*.55+fine*.16
c = lerp(C(196,124,68), C(218,150,88), .5+.35*b1+.12*b3); c = lerp(c, C(166,92,48), (b2-.9)*.5)
img = c*(.42+.60*np.minimum(shade(h, .55), 1.7))[..., None]*(1+.018*fine)[..., None]
save(grains(img, 1, 260, 0), 'arena')
# --- barro agrietado
def vor(n, seed):
    r = np.random.default_rng(seed); p = r.uniform(0, N, (n, 2)); P = np.concatenate([p+[i*N, j*N] for i in (-1,0,1) for j in (-1,0,1)])
    wx, wy = W(r.standard_normal((N,N)), 9)*150, W(r.standard_normal((N,N)), 9)*150
    d, i = cKDTree(P).query(np.stack([yy+wy, xx+wx], -1), k=2); a, b = P[i[..., 0]], P[i[..., 1]]
    return (d[..., 1]**2-d[..., 0]**2)/(2*np.linalg.norm(a-b, axis=-1)+1e-6), i[..., 0] % n
e1, id1 = vor(150, 5); e2, id2 = vor(900, 6)
wd = np.clip(2.6+1.0*b3, 1.0, 5); crack = np.clip(e1/wd, 0, 1); c2 = np.clip(e2/1.5, 0, 1); g2 = np.clip(b2*.8+.1, 0, 1)
cup = np.minimum(e1, 26)/26; tl = np.random.default_rng(3).uniform(-1, 1, 150)[id1]
h = 5.5*crack**.6+1.6*(1-(1-cup)**2)*-1+1.3*c2*g2+b1*3+b3*.5+fine*.22+tl*.5
c = lerp(C(188,112,62), C(212,142,84), .5+.3*b1+.25*tl); c = lerp(c, C(150,80,44), .35-.5*cup+.12*b3)
img = c*(.40+.60*np.minimum(shade(h, .5), 1.65))[..., None]*(1+.022*fine)[..., None]
img = lerp(img, C(64,27,17), (1-crack)*.92); img = lerp(img, C(96,46,28), (1-c2)*g2*.6)
save(grains(img, 2, 160, 0), 'barro')
# manchas para mezclar ambos suelos
m = fbm(3.0, 2, 11); m = 1/(1+np.exp(-(m-.35)*7)); Image.fromarray((m*255).astype(np.uint8)).resize((256,256)).save(f'{OUT}/mancha.png')
