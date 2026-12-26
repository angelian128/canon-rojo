#!/bin/bash
# fotos.sh pc|movil <inicio,mirador,lago,caza...> [segundos] [--tactil]: fotos del juego en $S (f_ en PC, m_ en celular). Necesita xvfb-run si no hay pantalla. TAM=1280x592 cambia el tamaño
. "$(dirname "$0")/entorno.sh"; V=foto.gd; X="--resolution 960x540"; [ $1 = movil ] && { V=fotoM.gd; X="--resolution 1280x720 --rendering-method gl_compatibility"; M="-- --movil $4"; }
FOTOS=$2 timeout ${3:-110} xvfb-run -a -s "-screen 0 1280x720x24" $G --path . $X --windowed --fixed-fps 12 -s $P/$V $M > $S/fotos_$1.log 2>&1; grep -E "foto|SCRIPT ERROR" -A2 $S/fotos_$1.log | cut -c1-200 | head -40
