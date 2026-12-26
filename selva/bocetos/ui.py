import json, base64, math, random, os
from playwright.sync_api import sync_playwright
from PIL import Image, ImageFilter, ImageEnhance
random.seed(3)
W, H = 1920, 1080
G = json.load(open("node_modules/@iconify-json/game-icons/icons.json"))["icons"]
def icon(name, x, y, size, color, extra=""):
    body = G[name]["body"].replace("currentColor", color)
    return f'<g transform="translate({x-size/2:.1f} {y-size/2:.1f}) scale({size/512:.4f})" {extra}>{body}</g>'
def b64(p, mime): return f"data:{mime};base64," + base64.b64encode(open(p, "rb").read()).decode()

# variantes del render
hero = Image.open("hero.png").convert("RGB")
hero = hero.point(lambda v: int(255*(v/255)**.74))
hero = ImageEnhance.Color(hero).enhance(1.12)
hero.save("bg.jpg", quality=93)
ImageEnhance.Brightness(hero.filter(ImageFilter.GaussianBlur(14))).enhance(.34).save("blur.jpg", quality=90)
hero.crop((900, 300, 1700, 750)).resize((480, 270)).save("card.jpg", quality=90)
rock = Image.open("assets/tex/rock_face_Diffuse.jpg").convert("L").resize((1920, 1920)).crop((0, 0, 1920, 1080))
from PIL import ImageOps
ImageOps.colorize(ImageEnhance.Contrast(rock).enhance(1.4), (10, 7, 5), (66, 45, 32)).save("rock.jpg", quality=90)

FONTS = ""
for fam, pkg, wts in [("Cinzel", "cinzel", [500, 700]), ("Raj", "rajdhani", [500, 600, 700]), ("Barlow", "barlow", [400, 500])]:
    for w in wts:
        FONTS += f'@font-face{{font-family:{fam};font-weight:{w};src:url({b64(f"node_modules/@fontsource/{pkg}/files/{pkg}-latin-{w}-normal.woff2","font/woff2")})}}'

DEFS = '''<defs>
<filter id="brush" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".045 .012" numOctaves="4" seed="4"/><feDisplacementMap in="SourceGraphic" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="rough" x="-10%" y="-30%" width="120%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".09 .25" numOctaves="3" seed="9"/><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="chip"><feTurbulence type="fractalNoise" baseFrequency=".12" numOctaves="3" seed="2"/><feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="5"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .09"/></feComponentTransfer></filter>
<filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>'''

def T(x, y, s, size=24, color="#fff", fam="Raj", w=600, sp=1, anchor="start", extra=""):
    return f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{w}" font-size="{size}" letter-spacing="{sp}" text-anchor="{anchor}" fill="{color}" {extra}>{s}</text>'

def key(x, y, k, label, dim=1):
    wd = max(34, 14 + 12*len(k))
    return f'<g opacity="{dim}"><rect x="{x}" y="{y}" width="{wd}" height="32" rx="4" fill="#d9d3c6" filter="url(#chip)"/>' + T(x+wd/2, y+23, k, 19, "#14110d", w=700, anchor="middle") + T(x+wd+12, y+24, label, 24, "#e9e4da", w=500) + '</g>'

# letras del logotipo, dibujadas a mano en una rejilla de 60 x 100
L = {"S": "M58 14 C40 -6 2 2 4 26 C6 46 56 48 56 74 C56 100 16 108 0 86",
     "E": "M54 2 H18 Q2 2 2 20 V80 Q2 98 18 98 H54 M2 50 H42", "L": "M4 0 V82 Q4 98 20 98 H56",
     "V": "M0 2 L30 98 L60 2", "A": "M0 98 L30 2 L60 98 M16 66 L44 66", "M": "M0 98 V4 L32 60 L64 4 V98",
     "U": "M2 2 V66 C2 108 58 108 58 66 V2", "T": "M-4 4 H64 M30 4 V100", "N": "M2 98 V2 L58 98 V2"}
def word(text, x, y, scale, gap, width):
    out = ""
    for ch in text:
        out += f'<path transform="translate({x} {y}) scale({scale})" d="{L[ch]}" fill="none" stroke="#fbf6ec" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"/>'
        x += ((64 if ch == "M" else 60) + gap) * scale
    return out

def menu():
    s = f'<image href="{b64("bg.jpg","image/jpeg")}" width="{W}" height="{H}"/>'
    s += '<defs><linearGradient id="l" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient><radialGradient id="v" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs>'
    s += f'<rect width="640" height="{H}" fill="url(#l)"/><rect width="{W}" height="{H}" fill="url(#v)"/>'
    logo = word("SELVA", 700, 135, 1.55, 30, 7.5) + word("MUTANTE", 653, 325, 1.15, 26, 7.5)
    s += f'<g filter="url(#glow)" opacity=".55">{logo}</g><g filter="url(#chip)">{logo}</g>'
    s += '<rect x="660" y="482" width="255" height="4" fill="#fbf6ec" filter="url(#rough)"/><rect x="1010" y="482" width="255" height="4" fill="#fbf6ec" filter="url(#rough)"/>' + icon("paw-print", 962, 484, 44, "#fbf6ec")
    s += T(963, 540, "NOMBRE PROVISIONAL", 24, "#eadfce", w=500, sp=12, anchor="middle")
    for x in (338, 376):
        s += f'<ellipse cx="{x}" cy="377" rx="16" ry="11" fill="#ff9a1f" filter="url(#glow)"/><ellipse cx="{x}" cy="377" rx="9" ry="5.5" fill="#ffc53d"/><ellipse cx="{x}" cy="377" rx="1.8" ry="5.5" fill="#160b00"/>'
    for i, n in enumerate(["CONTINUAR", "NUEVA PARTIDA", "CONFIGURACIÓN", "EXTRAS", "SALIR"]):
        y = 730 + i*52
        if i == 0:
            s += f'<rect x="104" y="{y+12}" width="460" height="3" fill="#f2c14e" filter="url(#rough)"/>' + f'<path d="M84 {y-11} l9 9 -9 9 -9 -9Z" fill="#f2c14e"/>'
        s += T(110, y, n, 38, "#f2c14e" if i == 0 else "#f4efe4", w=700, sp=3, extra='style="text-shadow:0 2px 8px #000"')
    s += T(1850, 1040, "Boceto · escena renderizada en Blender", 18, "#d8d0c2", "Barlow", 400, anchor="end")
    return s

def tabs(active, names):
    s = f'<rect width="{W}" height="112" fill="#000" opacity=".78"/>'
    x = 560
    s += key(x-70, 40, "Q", "")
    for n in names:
        wd = len(n)*17 + 20
        on = n == active
        s += T(x+wd/2, 66, n, 30 if on else 27, "#fff" if on else "#8b857a", w=700, sp=3, anchor="middle")
        if on: s += f'<rect x="{x-4}" y="83" width="{wd+8}" height="3" fill="#fff" filter="url(#rough)"/><path d="M{x+wd/2} 90 l8 8 -8 8 -8 -8Z" fill="#f2c14e"/>'
        x += wd + 38
    s += key(x, 40, "E", "")
    return s

TABS = ["INVENTARIO", "HABILIDADES", "MAPA", "MISIONES", "BESTIARIO"]

def pincel(col, seed, sel):
    import numpy as np
    g = np.random.default_rng(seed + 11)
    w, h = 420, 900
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    def smooth(n, size):
        return np.interp(np.arange(size), np.linspace(0, size, n), g.random(n))
    drift = (smooth(14, h) - .5) * 26
    u = xx + drift[:, None]
    bristle = np.interp(u, np.arange(w), smooth(150, w)*.65 + smooth(34, w)*.35)
    edge = np.clip(1.25 - np.abs(u - w/2) / (w*.27) - (1 - bristle)*.55, 0, 1)
    top = 40 + smooth(60, w)*170; bot = 720 + smooth(45, w)*170
    fade = np.clip((yy - top[None, :]) / 90, 0, 1) * np.clip((bot[None, :] - yy) / 190, 0, 1)
    def grain(sx, sy):
        small = (g.random((sy, sx))*255).astype("uint8")
        return np.asarray(Image.fromarray(small).resize((w, h), Image.BICUBIC), float) / 255
    dry = np.clip((grain(210, 60)*.6 + grain(70, 110)*.4 - .22) * 2.6, 0, 1)
    alpha = np.clip(edge*1.6, 0, 1) * fade * (.45 + .55*dry) * (.55 + .45*bristle) * (.95 if sel else .55)
    c = np.array([int(col[i:i+2], 16) for i in (1, 3, 5)], float)
    rgb = np.clip(c * (.6 + .65*bristle + .25*(grain(105, 225)-.5))[..., None], 0, 255)
    Image.fromarray(np.dstack([rgb, alpha*255]).astype("uint8"), "RGBA").save(f"p{seed}.png")

def pilares():
    s = f'<image href="{b64("rock.jpg","image/jpeg")}" width="{W}" height="{H}"/><rect width="{W}" height="{H}" fill="#000" opacity=".35"/>'
    data = [("RASTREADOR", "#2f9c7c", "eagle-head", 330), ("ARQUERO", "#c8862a", "high-shot", 750), ("SUPERVIVIENTE", "#a93c32", "snake", 1170), ("MUTACIÓN", "#6b42a8", "dna2", 1590)]
    for i, (n, col, ic, x) in enumerate(data):
        sel = i == 1
        pincel(col, i, sel)
        s += f'<image href="{b64(f"p{i}.png","image/png")}" x="{x-210}" y="110" width="420" height="900"/>'
        s += icon(ic, x, 365, 260 if sel else 210, "#f7ead2" if sel else "#000", f'opacity="{.95 if sel else .45}"')
        s += T(x, 595, n, 40 if sel else 34, "#fff" if sel else "#b9b0a2", w=700, sp=4, anchor="middle")
        s += T(x, 634, ["3 / 14", "5 / 16", "2 / 15", "BLOQUEADA"][i], 27, "#f2c14e" if sel else "#8f877a", anchor="middle")
    for k, line in enumerate(["Mejora el arco y la puntería.", "Flechas especiales, disparos dobles", "y concentración para frenar", "el tiempo al apuntar."]):
        s += T(750, 696 + k*34, line, 24, "#efe8dc", "Barlow", 400, 0, "middle")
    s += f'<rect width="{W}" height="{H}" filter="url(#grain)"/>' + tabs("HABILIDADES", TABS)
    s += icon("upgrade", 1740, 56, 36, "#f2c14e") + T(1768, 66, "3 PUNTOS", 28, w=700)
    s += f'<rect y="1000" width="{W}" height="80" fill="#000" opacity=".8"/>' + key(48, 1024, "Esc", "Cerrar") + key(1680, 1024, "Enter", "Abrir")
    return s

def arbol():
    s = f'<image href="{b64("blur.jpg","image/jpeg")}" width="{W}" height="{H}"/>'
    s += '<defs><radialGradient id="n"><stop offset="0" stop-color="#123b3a" stop-opacity=".75"/><stop offset=".6" stop-color="#07181a" stop-opacity=".82"/><stop offset="1" stop-color="#010405" stop-opacity=".97"/></radialGradient></defs>'
    s += f'<rect width="{W}" height="{H}" fill="url(#n)"/>'
    for _ in range(520):
        s += f'<circle cx="{random.uniform(0,W):.0f}" cy="{random.uniform(0,H):.0f}" r="{random.choice([.6,.6,.9,1.3,2])}" fill="#cfeee6" opacity="{random.uniform(.1,.7):.2f}"/>'
    cx, cy = 700, 600
    for r, dash, op in [(92, "", .5), (112, "2 7", .5), (240, "", .14), (256, "1 9", .35), (430, "", .09), (452, "40 6 2 6", .14)]:
        s += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#7fcfc0" stroke-width="1.5" stroke-dasharray="{dash}" opacity="{op}"/>'
    branches = [("RASTREADOR", "#4fe0c2", "eagle-head", -90, ["footprint", "hidden", "semi-closed-eye", "sprint", "wolf-howl", "spyglass"]),
                ("ARQUERO", "#f2b84b", "tiger-head", 30, ["bow-arrow", "arrow-cluster", "target-arrows", "flaming-arrow", "high-shot", "hourglass"]),
                ("SUPERVIVIENTE", "#f0655a", "snake", 150, ["health-normal", "stone-spear", "wolf-trap", "campfire", "bandage-roll", "bear-face"])]
    lines, nodes = "", ""
    for bi, (name, col, animal, ang, icons) in enumerate(branches):
        a = math.radians(ang)
        P = lambda r, d=0: (cx + math.cos(a)*r - math.sin(a)*d, cy + math.sin(a)*r + math.cos(a)*d)
        ax, ay = P(285)
        # animal de la constelación, en líneas
        s += icon(animal, ax, ay, 360, "none", f'stroke="{col}" stroke-width="2.4" opacity=".2"').replace('fill="none"', 'fill="none"')
        s += icon(animal, ax, ay, 360, col, 'opacity=".035"')
        pts = [P(0), P(140), P(228, -78), P(228, 78), P(322, -122), P(326, 8), P(408, -40)]
        on = [{0,1,2,4}, {0,1,3,5}, {0,1,2}][bi]
        for u, v in [(0,1),(1,2),(1,3),(2,4),(2,5),(3,5),(4,6),(5,6)]:
            (x1, y1), (x2, y2) = pts[u], pts[v]
            if u in on and v in on:
                lines += f'<path d="M{x1:.0f} {y1:.0f} L{x2:.0f} {y2:.0f}" stroke="{col}" stroke-width="9" opacity=".6" filter="url(#glow)"/><path d="M{x1:.0f} {y1:.0f} L{x2:.0f} {y2:.0f}" stroke="#fff" stroke-width="2.2"/>'
            else:
                lines += f'<path d="M{x1:.0f} {y1:.0f} L{x2:.0f} {y2:.0f}" stroke="#8fb6ae" stroke-width="1.3" opacity=".4"/>'
        for k in range(1, 7):
            x, y = pts[k]; r = 46 if k == 6 else 31; lit = k in on
            d = lambda rr: f"M{x:.1f} {y-rr:.1f} L{x+rr:.1f} {y:.1f} L{x:.1f} {y+rr:.1f} L{x-rr:.1f} {y:.1f}Z"
            if lit: nodes += f'<path d="{d(r+9)}" fill="{col}" opacity=".75" filter="url(#glow)"/>'
            nodes += f'<path d="{d(r)}" fill="{col if lit else "#071315"}" stroke="{"#fff" if lit else "#6f8f89"}" stroke-width="2"/><path d="{d(r-5)}" fill="none" stroke="{"#06100f" if lit else "#35504c"}" stroke-width="1.4"/>'
            nodes += icon(icons[k-1], x, y, r*1.05, "#071011" if lit else "#83a59e")
            if k == 6: nodes += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r+13}" fill="none" stroke="{col}" stroke-width="1.5" stroke-dasharray="3 6" opacity=".8"/>'
        lx, ly = {0: (cx-350, 210), 1: (cx+385, 928), 2: (cx-385, 928)}[bi]
        nodes += T(lx, ly, name, 30, col, "Cinzel", 700, 5, "middle")
        if bi == 1: chosen = pts[5]
    # rama oculta
    for k, (dx, dy) in enumerate([(0, 170), (0, 268)]):
        x, y = cx+dx, cy+dy
        lines += f'<path d="M{cx} {cy} L{x} {y}" stroke="#9a6be0" stroke-width="1.4" stroke-dasharray="4 8" opacity=".6"/>'
        nodes += f'<path d="M{x} {y-28} L{x+28} {y} L{x} {y+28} L{x-28} {y}Z" fill="#12081f" stroke="#9a6be0" stroke-width="1.6"/>' + icon("padlock", x, y, 26, "#9a6be0")
    nodes += T(cx, 936, "? ? ?", 24, "#9a6be0", "Cinzel", 700, 8, "middle")
    s += lines + nodes
    s += f'<circle cx="{cx}" cy="{cy}" r="70" fill="#8ff0dd" opacity=".35" filter="url(#glow)"/><circle cx="{cx}" cy="{cy}" r="62" fill="#061112" stroke="#f3ead8" stroke-width="3"/><circle cx="{cx}" cy="{cy}" r="52" fill="none" stroke="#f3ead8" stroke-width="1" stroke-dasharray="2 5"/>' + icon("paw-print", cx, cy, 68, "#f3ead8")
    # tarjeta
    x, y = chosen; 
    s += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="50" fill="none" stroke="#fff" stroke-width="3"/><path d="M{x+52:.0f} {y:.0f} L1290 470" stroke="#f2b84b" stroke-width="1.5" opacity=".7"/>'
    s += f'<rect x="1290" y="210" width="520" height="640" fill="#030606" opacity=".94" filter="url(#chip)"/><image href="{b64("card.jpg","image/jpeg")}" x="1310" y="230" width="480" height="270"/>'
    s += '<rect x="1310" y="230" width="480" height="270" fill="none" stroke="#f2b84b" opacity=".5"/>'
    s += T(1330, 570, "Doble flecha", 46, "#f2b84b", "Cinzel", 500, 1) + T(1330, 604, "ARQUERO · DISPARO", 20, "#8b9a96", w=600, sp=4)
    for k, line in enumerate(["Disparas dos flechas al mismo tiempo.", "La segunda hace la mitad del daño."]):
        s += T(1330, 656 + k*34, line, 24, "#e9e6de", "Barlow", 400, 0)
    s += '<path d="M1330 728 H1770" stroke="#fff" opacity=".15"/>' + icon("upgrade", 1345, 764, 30, "#f2b84b") + T(1372, 773, "Cuesta 2 puntos", 24)
    s += '<circle cx="1352" cy="815" r="18" fill="none" stroke="#e9e6de" stroke-width="2"/>' + T(1352, 822, "E", 20, w=700, anchor="middle") + T(1384, 823, "Mantén para aprender", 24, "#e9e6de")
    s += tabs("HABILIDADES", TABS)
    s += f'<path d="M110 952 l48 48 -48 48 -48 -48Z" fill="#061112" stroke="#4fe0c2" stroke-width="2"/>' + T(110, 1014, "3", 42, "#fff", "Cinzel", 700, 0, "middle") + T(180, 1012, "PUNTOS DE HABILIDAD", 27, "#4fe0c2", "Cinzel", 500, 2)
    s += key(1290, 990, "R", "Reasignar") + key(1490, 990, "Z", "Acercar") + key(1660, 990, "Esc", "Volver")
    return s

def ajustes():
    s = f'<image href="{b64("rock.jpg","image/jpeg")}" width="{W}" height="{H}"/><rect width="{W}" height="{H}" fill="#000" opacity=".38"/>'
    for r in (70, 120, 180, 260, 330):
        s += f'<circle cx="1550" cy="640" r="{r}" fill="none" stroke="#c4692f" stroke-width="7" stroke-dasharray="{random.choice(["60 14","8 20","150 30","3 13"])}" opacity=".12" filter="url(#rough)"/>'
    s += icon("paw-print", 1550, 640, 130, "#c4692f", 'opacity=".16"')
    rows = [("Calidad general", "Alta"), ("Resolución", "1920 × 1080"), ("Modo de ventana", "Pantalla completa"), ("Límite de cuadros", "60"), ("Sincronización vertical", "Sí"), None,
            ("Vegetación", "Densa"), ("Sombras", "Altas"), ("Distancia de visión", "Lejana"), ("Niebla volumétrica", "Sí"), ("Calidad del agua", "Alta"), None, ("Desenfoque de movimiento", "No"), ("Campo de visión", "70")]
    y = 150
    for r in rows:
        if r is None: y += 26; continue
        sel = r[0] == "Vegetación"
        s += f'<rect x="56" y="{y}" width="860" height="50" fill="{"#8a5a34" if sel else "#3a2a1e"}" opacity="{.85 if sel else .55}" filter="url(#rough)"/>'
        s += T(76, y+34, r[0], 25, "#fff" if sel else "#d8cfc2", "Barlow", 500, 0)
        s += T(690, y+34, r[1], 25, "#fff" if sel else "#d8cfc2", "Barlow", 500, 0, "middle")
        for px, d in [(540, "M8 -10 L-4 0 L8 10"), (840, "M-8 -10 L4 0 L-8 10")]:
            s += f'<path transform="translate({px} {y+25})" d="{d}" fill="none" stroke="#fff" stroke-width="4" opacity="{1 if sel else .75}"/>'
        y += 55
    s += '<rect x="948" y="150" width="7" height="800" fill="#e8e2d6" filter="url(#rough)"/>'
    s += '<rect x="990" y="150" width="520" height="64" fill="#cdc6b8" opacity=".28" filter="url(#brush)"/>' + T(1006, 198, "VEGETACIÓN", 48, "#fff", w=700, sp=2)
    s += T(1006, 262, "Cantidad de plantas y hierba en el mundo.", 25, "#d8cfc2", "Barlow", 400, 0) + T(1006, 298, "Bájala si el juego no se siente fluido.", 25, "#d8cfc2", "Barlow", 400, 0)
    s += f'<rect width="{W}" height="{H}" filter="url(#grain)"/><rect width="{W}" height="112" fill="#000" opacity=".85"/>'
    s += icon("cog", 70, 58, 40, "#fff") + T(108, 68, "CONFIGURACIÓN", 30, w=700, sp=3) + key(420, 42, "Q", "")
    x = 500
    for n in ["GENERAL", "PANTALLA", "GRÁFICOS", "SONIDO", "CONTROL", "TECLADO Y RATÓN", "ACCESIBILIDAD"]:
        wd = len(n)*14.5 + 16; on = n == "GRÁFICOS"
        s += T(x+wd/2, 68, n, 29 if on else 26, "#fff" if on else "#857f74", w=700, sp=2, anchor="middle")
        if on: s += f'<rect x="{x}" y="83" width="{wd}" height="3" fill="#fff" filter="url(#rough)"/>'
        x += wd + 34
    s += key(x, 42, "E", "")
    s += f'<rect y="988" width="{W}" height="92" fill="#000" opacity=".85"/>' + key(56, 1018, "Esc", "Volver") + key(1560, 1018, "F", "Restaurar") + key(1750, 1018, "R", "Aplicar")
    return s

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/opt/pw-browsers/chromium"); pg = b.new_page(viewport={"width": W, "height": H})
    for n, f in [("1-menu", menu), ("2-habilidades", pilares), ("3-arbol", arbol), ("4-configuracion", ajustes)]:
        open("page.html", "w").write(f'<meta charset="utf-8"><style>{FONTS}body{{margin:0}}</style><svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}">{DEFS}{f()}</svg>')
        pg.goto("file://" + os.path.abspath("page.html")); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(500)
        pg.screenshot(path=n + ".png"); print(n)
    b.close()
