# Se carga al principio de cada prueba: . modelos/fuente/pruebas/entorno.sh
# G = ejecutable de Godot 4.8, S = carpeta donde caen fotos y registros, PY = Python con bpy (solo para retratar en Blender)
export P="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; export SELVA="$(cd "$P/../../.." && pwd)"
export S="${S:-/tmp/selva_pruebas}" G="${G:-godot}" PY="${PY:-python3}"; mkdir -p "$S"; cd "$SELVA"
