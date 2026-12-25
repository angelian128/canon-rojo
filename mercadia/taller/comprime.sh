# uso: junta.sh entrada.glb salida.glb
G=gt/node_modules/.bin/gltf-transform; T=$(mktemp -d)
$G resize $1 $T/1.glb --width 512 --height 512 --pattern '!(x_piso|x_muro|x_nogal|x_roble)*' >/dev/null
$G webp $T/1.glb $T/2.glb --quality 82 >/dev/null
$G dedup $T/2.glb $T/3.glb >/dev/null; $G prune $T/3.glb $T/4.glb --keep-attributes true >/dev/null
$G quantize $T/4.glb $T/5.glb --quantize-position 14 --quantize-texcoord 14 --quantize-color 12 --quantize-normal 10 >/dev/null
$G meshopt $T/5.glb $2 --level medium --quantize-position 14 --quantize-texcoord 14 --quantize-color 12 --quantize-normal 10 2>&1 | tail -2
ls -la $T $2; rm -r $T
