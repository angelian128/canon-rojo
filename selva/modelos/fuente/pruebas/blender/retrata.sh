#!/bin/bash
# retrata.sh <salida> "modelo clip:n,clip:n ángulo escala alto" ... : dibuja animaciones con Blender (bpy) y las junta. Ej: retrata.sh j "jaguar attack:8,run:8 90 2.4 0.5"
. "$(dirname "$0")/../entorno.sh"; o=$1; shift; i=0; for x in "$@"; do set -- $x; (timeout 110 $PY $P/blender/retrata.py $SELVA/modelos/$1.glb $2 $S/x_$o$i.png $3 $4 $5 >$S/x_$o$i.log 2>&1) & i=$((i+1)); done; wait
python3 - $o $i <<'Q'
from PIL import Image;import os,sys
S=os.environ['S']+'/x_'+sys.argv[1];a=[Image.open(S+'%d.png'%n).convert('RGB') for n in range(int(sys.argv[2]))];a=[i.resize((1800,int(i.height*1800/i.width))) for i in a];o=Image.new('RGB',(1800,sum(i.height for i in a)));y=0
for i in a:o.paste(i,(0,y));y+=i.height
o.save(S+'.png');print(S+'.png',o.size)
Q
