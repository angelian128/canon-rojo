#!/bin/bash
# Después de cambiar un modelos/*.glb: rehace las versiones ligeras (ligero/, lejos/ y los .scn). bash modelos/fuente/taller.sh
. "$(dirname "$0")/pruebas/entorno.sh"; $G --headless --path . --import >/dev/null 2>&1; mkdir -p tmp_taller; cp modelos/fuente/taller.gd modelos/fuente/taller_malla.gd tmp_taller/
for g in cazador,venado,alfa carpincho,jaguar,caiman jaguar_mutante,caiman_mutante,cierva tapir,pecari; do SOLO=$g timeout 300 $G --headless --path . -s res://tmp_taller/taller.gd > $S/taller_$g.log 2>&1 & done; wait
grep -hE "ligero|lejos|scn|SCRIPT" $S/taller_*.log; rm -r tmp_taller
