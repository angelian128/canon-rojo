# Cañón Rojo

Juego de aventura y supervivencia para celular, en 2D que parece 3D. Es un mundo abierto con historia: buscas a tu hermana Luna siguiendo su voz por la radio, a través de cinco zonas.

- **Historia:** cinco capítulos con personajes que hablan. Al terminarla el mundo sigue, con encargos sin fin.
- **Faros:** enciéndelos para tener punto de control y viajar entre ellos. Si caes, despiertas en el último y no pierdes nada.
- **Guardado automático:** en faros, misiones, cofres, niveles, jefes y cambios de zona, y al salir.
- **Auto:** se repara con 5 piezas y se maneja por todo el mapa.
- **Combate:** cuatro armas, un zorro que ayuda, dos jefes, oleadas de noche y habilidades al subir de nivel.
- **Siempre horizontal:** si el celular está parado, la página se gira sola.
- **Clima:** tormentas de arena de día y eléctricas de noche.

**Instalar en iPhone:** abre la página del juego en Safari, toca Compartir y luego "Agregar a inicio".

- `index.html`, `juego.css`, `juego.js`, `mundo.js`, `giro.js`, `misiones.js`, `historia.js`, `habilidades.js`: el juego. No necesita compilarse.
- `img/` y `datos.js`: imágenes ya empacadas (las genera `arte/empacar.py`).
- `arte/`: programas de Python que modelan y renderizan los dibujos con Blender (`pip install bpy pillow numpy scipy`).
- `sw.js` y `manifest.webmanifest`: permiten instalarlo y jugar sin internet.
