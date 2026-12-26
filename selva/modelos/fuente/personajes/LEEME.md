# Cómo se hicieron los personajes

1. `disenos/`: láminas de Nano Banana Pro (frente, perfil, espalda y caras).
2. `mallas/`: forma base en 3D de SAM 3D.
3. `malla.py`, `silueta.py`, `bigote.py`: limpian y suavizan la malla en Blender.
4. `pinta.py`, `pin_animal.py`, `frente.py`, `reja.py`, `puntos.py`, `pin_cz.py`: pasan las láminas a la textura, con relieve, aspereza, metal y brillo.
5. `pesos.py`, `suelo.py`, `rig_animal.py`, `rig_cz.py`: ponen el esqueleto, conservan las animaciones y agregan trenzas, carcaj, arco y cristales. Las animaciones salen de los modelos de la versión 0.2 (carpeta `viejo/`, en el historial de Git).
6. `tex.py`: guarda las texturas en `modelos/tex/`.

`poses.py` retrata cualquier animación. Las rutas de `tex.py` y `rig_animal.py` son del equipo donde se hizo; hay que ajustarlas.
