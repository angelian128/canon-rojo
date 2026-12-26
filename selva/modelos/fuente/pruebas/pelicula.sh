#!/bin/bash
# pelicula.sh nado | jaguar:attack+die : cuadros sueltos de una animación dentro del juego y una tira que los junta
. "$(dirname "$0")/entorno.sh"; rm -f $S/film_*.png; FILM=$1 timeout 115 xvfb-run -a -s "-screen 0 1280x720x24" $G --path . --resolution 640x360 --windowed --rendering-method gl_compatibility --fixed-fps 30 -s $P/film.gd -- --movil 2>&1 | grep -A2 "SCRIPT ERROR"
python3 $P/tira.py tira.png 5 $(cd $S; ls -v film_*.png | sed 's/film_//;s/.png//')
