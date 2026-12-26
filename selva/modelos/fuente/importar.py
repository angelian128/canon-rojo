# Ajusta cómo Godot importa las imágenes: mapas de detalle y compresión para la tarjeta de video
import glob,re
for f in glob.glob('plantas/*.import')+glob.glob('texturas/*.import')+glob.glob('modelos/tex/*.import')+glob.glob('ui/*.import')+glob.glob('ui/iconos/*.import'):
    s=open(f).read()
    if 'mipmaps/generate' not in s: continue
    s=s.replace('mipmaps/generate=false','mipmaps/generate=true').replace('detect_3d/compress_to=1','detect_3d/compress_to=0')
    if not f.startswith('ui'):
        s=re.sub(r'compress/mode=\d','compress/mode=2',s); s=re.sub(r'compress/high_quality=\w+','compress/high_quality=false',s)
        if '_n.webp' in f: s=re.sub(r'compress/normal_map=\d','compress/normal_map=1',s)
    open(f,'w').write(s)
