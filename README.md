# Cañón Rojo

Juego de supervivencia para celular, en 2D que parece 3D. Juntas materiales, fabricas herramientas, abres cofres y resistes oleadas de monstruos cada noche en un desierto de cañones rojos. La meta: reparar un auto con 5 piezas, vencer a los jefes y escapar. Hay cuatro armas (machete, lanza, martillo y arco) y un zorro que se rescata y ayuda. El clima cambia: tormentas de arena de día y eléctricas de noche. Al subir de nivel eliges 1 de 3 habilidades, y las monedas compran mejoras que se conservan al morir.

**Instalar en iPhone:** abre la página del juego en Safari, toca Compartir y luego "Agregar a inicio".

- `index.html`, `juego.css`, `juego.js`, `mundo.js`, `misiones.js`, `habilidades.js`: el juego. No necesita compilarse.
- `img/` y `datos.js`: imágenes ya empacadas (las genera `arte/empacar.py`).
- `arte/`: programas de Python que modelan y renderizan los dibujos con Blender (`pip install bpy pillow numpy scipy`).
- `sw.js` y `manifest.webmanifest`: permiten instalarlo y jugar sin internet.
