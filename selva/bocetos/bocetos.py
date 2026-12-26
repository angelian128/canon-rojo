# Bocetos de pantallas. Uso: python3 bocetos.py  (necesita playwright)
import math, random, os
from playwright.sync_api import sync_playwright
random.seed(4)
W, H = 1600, 900

def fondo(oscuro=0.0):
    s = [f'<svg width="{W}" height="{H}" style="position:absolute;left:0;top:0">',
         '<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12283a"/><stop offset=".45" stop-color="#b9683f"/><stop offset=".62" stop-color="#f2b266"/><stop offset=".63" stop-color="#31524a"/><stop offset="1" stop-color="#06130f"/></linearGradient>',
         '<radialGradient id="sol"><stop offset="0" stop-color="#fff3c4"/><stop offset=".25" stop-color="#ffd27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient></defs>',
         f'<rect width="{W}" height="{H}" fill="url(#c)"/><circle cx="1060" cy="470" r="260" fill="url(#sol)"/>']
    for y, amp, col in [(520, 120, "#5d6a63"), (580, 90, "#37524a"), (650, 70, "#1c3a30")]:
        pts = [(x, y - amp*abs(math.sin(x*.004+y)) - random.random()*18) for x in range(0, W+41, 40)]
        s.append(f'<path d="M0 {H} ' + ' '.join(f'L{x} {p:.0f}' for x, p in pts) + f' L{W} {H}Z" fill="{col}"/>')
        for x, p in pts:
            for k in range(3):
                s.append(f'<circle cx="{x+k*13}" cy="{p+8+random.random()*14:.0f}" r="{14+random.random()*16:.0f}" fill="{col}"/>')
    s.append('<path d="M900 650 C1000 700 820 740 980 790 S1150 860 1080 900 L1330 900 C1360 830 1120 800 1100 760 S1120 680 930 650Z" fill="#c98f5c" opacity=".55"/>')
    for bx, sc, d in [(70, 1.5, 1), (1540, 1.7, -1), (190, .9, 1), (1420, 1.0, -1)]:
        top = (bx + 40*d, 900 - 420*sc)
        s.append(f'<path d="M{bx} 900 Q{bx} {900-220*sc} {top[0]} {top[1]}" stroke="#030b08" stroke-width="{18*sc}" fill="none"/>')
        for i in range(9):
            a = math.pi*(1.05 + i*.11)
            ex, ey = top[0]+math.cos(a)*190*sc, top[1]+math.sin(a)*120*sc + 60*sc
            s.append(f'<path d="M{top[0]} {top[1]} Q{(top[0]+ex)/2} {top[1]-90*sc} {ex:.0f} {ey:.0f} Q{(top[0]+ex)/2} {top[1]-40*sc} {top[0]} {top[1]}Z" fill="#030b08"/>')
    s.append(f'<rect width="{W}" height="{H}" fill="#04100c" opacity="{oscuro}"/></svg>')
    return ''.join(s)

CSS = '''<meta charset="utf-8"><style>
body{margin:0;width:1600px;height:900px;overflow:hidden;font-family:"DejaVu Sans",sans-serif;color:#f3ead8}
div{position:absolute;box-sizing:border-box;white-space:nowrap}
.t{font-family:"DejaVu Serif",serif;letter-spacing:10px}
.s{font-size:16px;letter-spacing:4px;color:#e8b04e}
.m{font-size:28px;letter-spacing:3px;left:110px}
.p{background:rgba(5,18,14,.82);border:1px solid rgba(232,176,78,.45)}
.tab{font-size:19px;letter-spacing:4px;top:42px;color:#9fb0a4}
.on{color:#f3ead8;border-bottom:3px solid #e8b04e;padding-bottom:10px}
.nota{font-size:13px;color:#b9c6bb;right:28px;bottom:18px}
</style>'''

def menu():
    h = CSS + fondo(.12) + '<div style="left:0;top:0;width:640px;height:900px;background:linear-gradient(90deg,rgba(3,12,9,.92),rgba(3,12,9,0))"></div>'
    h += '<div class="t" style="left:108px;top:120px;font-size:66px">SELVA<br>MUTANTE</div><div class="s" style="left:112px;top:290px">NOMBRE PROVISIONAL</div>'
    for i, n in enumerate(["Continuar", "Nueva partida", "Cargar partida", "Configuración", "Salir"]):
        y = 420 + i*70
        if i == 0:
            h += f'<div style="left:90px;top:{y-12}px;width:460px;height:60px;background:linear-gradient(90deg,rgba(232,176,78,.35),transparent);border-left:4px solid #e8b04e"></div>'
        h += f'<div class="m" style="top:{y}px">{n}</div>'
    return h + '<div class="nota">Boceto del panel principal</div>'

def pestanas(activa):
    h = '<div style="left:0;top:0;width:1600px;height:104px;background:rgba(3,12,9,.75)"></div>'
    for i, n in enumerate(["MAPA", "INVENTARIO", "HABILIDADES", "MISIONES", "BESTIARIO", "CONFIGURACIÓN"]):
        h += f'<div class="tab {"on" if n == activa else ""}" style="left:{180+[0,160,385,625,825,1045][i]}px">{n}</div>'
    return h

def habilidades():
    h = CSS + fondo(.86) + pestanas("HABILIDADES")
    cx, cy = 640, 520
    ramas = [("RASTREADOR", "#63c7a0", -90, "Huellas y sigilo"), ("ARQUERO", "#e8b04e", 30, "Arco y puntería"),
             ("SUPERVIVIENTE", "#e0705a", 150, "Vida, lanza y trampas")]
    lineas, nodos = [], []
    for nombre, col, ang, sub in ramas:
        a = math.radians(ang)
        def P(r, d):
            return (cx + math.cos(a)*r - math.sin(a)*d, cy + math.sin(a)*r + math.cos(a)*d)
        pts = {0: (cx, cy), 1: P(90, 0), 2: P(160, -55), 3: P(165, 55), 4: P(240, -90), 5: P(245, 0), 6: P(232, 98), 7: P(325, -35)}
        abiertos = {0, 1, 2, 5} if nombre != "SUPERVIVIENTE" else {0, 1, 3}
        for u, v in [(0,1),(1,2),(1,3),(2,4),(2,5),(3,5),(3,6),(4,7),(5,7)]:
            (x1, y1), (x2, y2) = pts[u], pts[v]
            on = u in abiertos and v in abiertos
            mx, my = (x1+x2)/2 + random.uniform(-14, 14), (y1+y2)/2 + random.uniform(-14, 14)
            lineas.append(f'<path d="M{x1:.0f} {y1:.0f} Q{mx:.0f} {my:.0f} {x2:.0f} {y2:.0f}" stroke="{col if on else "#4d5f56"}" stroke-width="{5 if on else 2}" fill="none"/>')
        for k, (x, y) in pts.items():
            if k == 0: continue
            on, r = k in abiertos, 34 if k == 7 else 22
            forma = f'<path d="M{x} {y-r} L{x+r} {y} L{x} {y+r} L{x-r} {y}Z"' if k == 7 else f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r}"'
            if on: nodos.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r+12}" fill="{col}" opacity=".18"/>')
            nodos.append(forma + f' fill="{col if on else "#0c1d17"}" stroke="{col}" stroke-width="3" opacity="{1 if on else .65}"/>')
        lx, ly = P(400, 0)
        if nombre == "RASTREADOR": lx, ly = cx - 250, 150
        if nombre == "SUPERVIVIENTE": lx, ly = 230, 640
        h += f'<div class="t" style="left:{lx-150:.0f}px;top:{ly-14:.0f}px;width:300px;text-align:center;font-size:22px;color:{col};letter-spacing:5px">{nombre}<div style="position:static;font:14px DejaVu Sans;color:#b9c6bb;letter-spacing:1px;margin-top:6px">{sub}</div></div>'
    huella = f'<ellipse cx="{cx}" cy="{cy+10}" rx="20" ry="16"/>' + ''.join(f'<ellipse cx="{cx+dx}" cy="{cy+dy}" rx="7" ry="9"/>' for dx, dy in [(-24,-10),(-9,-25),(9,-25),(24,-10)])
    h += f'<svg width="1600" height="900" style="position:absolute;left:0;top:0">{"".join(lineas)}{"".join(nodos)}<circle cx="{cx}" cy="{cy}" r="48" fill="#0c1d17" stroke="#f3ead8" stroke-width="3"/><g fill="#f3ead8">{huella}</g></svg>'
    h += '<div style="left:66px;top:770px;width:260px;height:90px;border:2px dashed #9d7be0;border-radius:12px;padding:14px 18px;color:#c3a8f5"><b style="letter-spacing:4px">MUTACIÓN</b><br><span style="font-size:13px">Rama oculta. Se descubre<br>en los ríos contaminados.</span></div>'
    h += '''<div class="p" style="left:1150px;top:150px;width:390px;height:640px;padding:30px">
<div class="s" style="position:static">ARQUERO</div><div class="t" style="position:static;font-size:30px;letter-spacing:2px;margin-top:10px">Doble flecha</div>
<div style="position:static;white-space:normal;font-size:17px;line-height:1.6;color:#cdd8cf;margin-top:18px">Disparas dos flechas a la vez. La segunda hace la mitad del daño.</div>
<div style="position:static;margin-top:26px;height:150px;background:#0b1c16;border:1px solid #31493f;text-align:center;line-height:150px;color:#6f857a">video de la habilidad</div>
<div style="position:static;margin-top:26px;font-size:17px">Cuesta <b style="color:#e8b04e">2 puntos</b></div>
<div style="position:static;margin-top:26px;background:#e8b04e;color:#12241c;text-align:center;padding:16px;letter-spacing:5px;font-weight:bold">APRENDER</div></div>
<div style="left:40px;top:130px;font-size:17px">Nivel <b>7</b> &nbsp; Puntos: <b style="color:#e8b04e">3</b></div>'''
    return h + '<div class="nota">Boceto de la rama de habilidades</div>'

def config():
    h = CSS + fondo(.6) + pestanas("CONFIGURACIÓN")
    for i, n in enumerate(["Gráficos", "Pantalla", "Sonido", "Controles", "Juego", "Accesibilidad"]):
        y = 190 + i*64
        if i == 0: h += f'<div style="left:80px;top:{y-12}px;width:300px;height:52px;background:rgba(232,176,78,.25);border-left:4px solid #e8b04e"></div>'
        h += f'<div style="left:110px;top:{y}px;font-size:22px">{n}</div>'
    h += '<div class="p" style="left:430px;top:160px;width:720px;height:650px"></div>'
    filas = [("Calidad general", "◂ Alta ▸"), ("Resolución", "◂ 1920 × 1080 ▸"), ("Límite de cuadros", "◂ 60 ▸"), ("Sombras", "◂ Altas ▸"),
             ("Vegetación", "◂ Densa ▸"), ("Distancia de visión", .75), ("Niebla volumétrica", "Activada"), ("Brillo", .5), ("Campo de visión", .4)]
    for i, (n, v) in enumerate(filas):
        y = 190 + i*67
        if i == 4: h += f'<div style="left:446px;top:{y-16}px;width:688px;height:58px;border:2px solid #e8b04e;background:rgba(232,176,78,.12)"></div>'
        h += f'<div style="left:475px;top:{y}px;font-size:20px">{n}</div>'
        if isinstance(v, float):
            h += f'<div style="left:850px;top:{y+9}px;width:250px;height:5px;background:#31493f"></div><div style="left:850px;top:{y+9}px;width:{250*v}px;height:5px;background:#e8b04e"></div><div style="left:{842+250*v}px;top:{y+3}px;width:17px;height:17px;border-radius:9px;background:#f3ead8"></div>'
        else:
            h += f'<div style="left:850px;top:{y}px;width:250px;text-align:center;font-size:20px;color:#e8b04e">{v}</div>'
    h += '<div class="p" style="left:1180px;top:160px;width:340px;height:270px;padding:28px"><div class="s" style="position:static">VEGETACIÓN</div><div style="position:static;white-space:normal;font-size:16px;line-height:1.6;margin-top:16px;color:#cdd8cf">Cantidad de plantas y hierba. Bájala si el juego no se siente fluido.</div></div>'
    return h + '<div class="nota">Boceto de la configuración</div>'

aqui = os.path.dirname(os.path.abspath(__file__))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROMIUM")); pg = b.new_page(viewport={"width": W, "height": H})
    for nombre, f in [("1-menu", menu), ("2-habilidades", habilidades), ("3-configuracion", config)]:
        pg.set_content(f()); pg.screenshot(path=f"{aqui}/{nombre}.png")
    b.close()
