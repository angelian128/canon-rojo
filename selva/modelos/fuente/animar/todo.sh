#!/bin/bash
# Rehace las animaciones de todos: bash modelos/fuente/animar/todo.sh <carpeta con los .glb de partida> (desde selva/)
A=modelos/fuente/animar; D=$1
for x in "jaguar felino" "jaguar_mutante felino" "alfa felino" "venado venado" "carpincho robusto"; do set -- $x; python3 $A/cuatro.py $D/$1.glb modelos/$1.glb $2 & done
for x in caiman caiman_mutante; do python3 $A/caiman.py $D/$x.glb modelos/$x.glb & done
python3 $A/cazador.py $D/cazador.glb modelos/cazador.glb; wait
