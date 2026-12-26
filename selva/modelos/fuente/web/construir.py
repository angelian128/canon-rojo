# Arma la versión de navegador en selva/jugar/.
# Trabaja sobre una copia del proyecto: ahí reduce las texturas y las pasa a Basis Universal, que ocupa poco
# al descargar y también en la memoria del celular. El proyecto original no se toca.
# Uso: python3 construir.py <carpeta selva> <carpeta de trabajo> <ejecutable de Godot>
import glob, os, re, shutil, subprocess, sys
import cv2
selva, copia, godot = (os.path.abspath(x) for x in sys.argv[1:4])
fuera = ('.godot', 'jugar', 'export', 'capturas', 'bocetos', 'fuente')
if not os.path.exists(copia): os.makedirs(copia)
hechas = []
for base, dirs, archivos in os.walk(selva):
    dirs[:] = [d for d in dirs if d not in fuera]
    rel = os.path.relpath(base, selva)
    os.makedirs(os.path.join(copia, rel), exist_ok=True)
    for a in archivos:
        o, d, r = os.path.join(base, a), os.path.join(copia, rel, a), os.path.normpath(os.path.join(rel, a))
        n = r[:-7] if r.endswith('.import') else r
        # lo que solo usa la versión de PC
        if re.fullmatch(r'modelos/(?!props|fauna_l)\w+\.(glb|scn)', n) or re.fullmatch(r'plantas/\w+\.glb', n): continue
        if re.fullmatch(r'texturas/(hojas_n|arena_n|pasto_n|roca_n|barro_n)\.webp', n) or n.endswith('.md') or n in ('index.html', 'manifest.webmanifest'): continue
        if r.endswith('.webp') and re.match(r'texturas|modelos/tex|plantas', r):
            im = cv2.imread(o, -1); t = 1024 if r.startswith('texturas/lejos') or 'cazador' in r else (256 if r.startswith('plantas') and r.endswith('_n.webp') else 512)
            if max(im.shape[:2]) > t:
                k = t / max(im.shape[:2]); im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
            datos = cv2.imencode('.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 95])[1].tobytes()
        else: datos = open(o, 'rb').read()
        if r.endswith('.import'):
            s = datos.decode()
            if 'compress/mode' in s and re.match(r'texturas|modelos|plantas', r): s = re.sub(r'compress/mode=\d', 'compress/mode=4', s)
            elif 'compress/mode' in s and r.endswith('.png.import'): s = re.sub(r'compress/mode=\d', 'compress/mode=1', s)
            s = re.sub(r'path\.s3tc=.*\n|path=.*\n|"imported_formats".*\n', '', s).replace('"vram_texture": true', '"vram_texture": false')
            datos = s.encode()
        # solo se escribe lo que cambió, para que Godot no vuelva a importar todo
        marca = d + '.igual'
        if not os.path.exists(d) or (open(marca, 'rb').read() if os.path.exists(marca) else open(d, 'rb').read()) != datos:
            open(d, 'wb').write(datos); hechas.append(r)
            if r.endswith('.import'): open(marca, 'wb').write(datos)
print('cambiaron', len(hechas), flush=True)
shutil.copy(os.path.join(selva, 'modelos/fuente/web/cascara.html'), os.path.join(copia, 'cascara.html'))
shutil.copy(os.path.join(selva, 'modelos/fuente/web/export_presets.cfg'), os.path.join(copia, 'export_presets.cfg'))
s = open(os.path.join(selva, 'project.godot')).read()
s = s.replace('[rendering]\n', '[rendering]\n\nrenderer/rendering_method="gl_compatibility"\ntextures/vram_compression/import_etc2_astc=false', 1)
open(os.path.join(copia, 'project.godot'), 'w').write(s)
def corre(*a):
    r = subprocess.run([godot, '--headless', '--path', copia, *a], capture_output=True, text=True)
    print('\n'.join(l for l in (r.stdout + r.stderr).split('\n') if re.search('ERROR|WARN', l) and 'leaked' not in l)[:3000], flush=True)
corre('--import')
sal = os.path.join(selva, 'jugar'); os.makedirs(sal, exist_ok=True)
corre('--export-release', 'Web', os.path.join(sal, 'index.html'))
for f in sorted(os.listdir(sal)): print(f, round(os.path.getsize(os.path.join(sal, f)) / 1e6, 2), 'MB')
