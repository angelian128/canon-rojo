# Cañón Rojo

Juego de supervivencia para celular, en 2D que parece 3D. Juntas chatarra, piedras y tunas, fabricas herramientas y cumples misiones en un desierto de cañones rojos.

**Instalar en iPhone:** abre la página del juego en Safari, toca Compartir y luego "Agregar a inicio".

- `index.html`, `juego.css`, `juego.js`, `mundo.js`, `misiones.js`: el juego. No necesita compilarse.
- `img/` y `datos.js`: imágenes ya empacadas (las genera `arte/empacar.py`).
- `arte/`: programas de Python que modelan y renderizan los dibujos con Blender (`pip install bpy pillow numpy scipy`).
- `sw.js` y `manifest.webmanifest`: permiten instalarlo y jugar sin internet.
