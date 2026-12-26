#!/bin/bash
# medir.sh pc|movil <nombre> <inicio,campamento,mirador,cerro>: triángulos y órdenes de dibujo (conteos, no cuadros por segundo)
. "$(dirname "$0")/entorno.sh"; V=medir.gd; [ $1 = movil ] && { V=medirm.gd; X="--rendering-method gl_compatibility"; M="-- --movil"; }
CAMS=$3 SAL=$S/$2_ timeout 300 xvfb-run -a -s "-screen 0 1280x720x24" $G $X --path . --resolution 1280x720 --windowed --fixed-fps 12 -s $P/$V $M > $S/medir_$2.log 2>&1; grep -E "medida|sinpasto|cerro|SCRIPT ERROR" $S/medir_$2.log
