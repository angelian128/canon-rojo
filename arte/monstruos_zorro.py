"""Deja usar al zorro desde estaticos.py sin ejecutar monstruos.py como programa."""
import sys
_a = sys.argv; sys.argv = [_a[0], "/tmp"]
from monstruos import zorro
sys.argv = _a
