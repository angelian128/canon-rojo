#!/bin/bash
# navegador.sh ios|partida|tirones|guarda : prueba la versión de celular ya exportada (jugar/) en Chromium. Necesita node con playwright
. "$(dirname "$0")/entorno.sh"; [ $1 = guarda ] && exec timeout 110 node $P/guarda.js "$SELVA"
python3 -m http.server 8123 --bind 127.0.0.1 >/dev/null 2>&1 & Q=$!; sleep 1
case $1 in ios) timeout 110 node $P/ios.js http://127.0.0.1:8123/jugar/ ios;; partida) timeout 110 node $P/w4.js;; tirones) timeout 110 node $P/traba3.js $S/tirones.json;; esac; kill $Q
[ $1 = ios ] && python3 -c "
from PIL import Image;import os
S=os.environ['S'];o=Image.new('RGB',(1266,390))
for i in range(6): o.paste(Image.open(S+'/ios_%d.png'%(i+1)).convert('RGB').resize((422,195)),(i//2*422,i%2*195))
o.save(S+'/ios.png');print('mira ios.png: arriba debe verse el panel y abajo el juego')"
