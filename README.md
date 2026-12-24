# Cañón Rojo

Juego de aventura y supervivencia para celular, en 2D que parece 3D. Es un mundo abierto con historia: buscas a tu hermana Luna siguiendo su voz por la radio, a través de cinco zonas.

- **Historia:** cinco capítulos con personajes que tienen sus motivos, recuerdos, tres decisiones que cambian lo que pasa después y seis cintas escondidas. Al terminarla el mundo sigue, con escenas nuevas y encargos sin fin.
- **Faros:** enciéndelos para tener punto de control y viajar entre ellos. Si caes, despiertas en el último y no pierdes nada.
- **Guardado automático:** en faros, misiones, cofres, niveles, jefes y cambios de zona, y al salir.
- **Auto:** se repara con 5 piezas y se maneja por todo el mapa.
- **Combate:** cuatro armas, un zorro que ayuda, dos jefes, oleadas de noche y habilidades al subir de nivel.
- **Siempre horizontal:** si el celular está parado, la página se gira sola.
- **Cámara:** se aleja al manejar y contra los jefes, y se acerca cuando alguien habla.
- **Sonido:** música original que cambia con lo que pasa, efectos grabados y ambiente de cada zona.
- **Clima:** tormentas de arena de día y eléctricas de noche.

**Instalar en iPhone:** abre la página del juego en Safari, toca Compartir y luego "Agregar a inicio".

- `index.html`, `juego.css`, `juego.js`, `mundo.js`, `giro.js`, `misiones.js`, `historia.js`, `habilidades.js`: el juego. No necesita compilarse.
- `img/` y `datos.js`: imágenes ya empacadas (las genera `arte/empacar.py`).
- `arte/`: programas de Python que modelan y renderizan los dibujos con Blender (`pip install bpy pillow numpy scipy`).
- `sonido.js`, `sonidos.js` y `son/`: el sonido. Los efectos los mezcla `arte/efectos.py` y la música la compone `arte/musica.py`.
- `sw.js` y `manifest.webmanifest`: permiten instalarlo y jugar sin internet.

## Créditos de sonido

La música es original, tocada con instrumentos grabados de [FreePats](https://freepats.zenvoid.org/) (CC0): guitarra española, bajo, ocarina, hang, kalimba, arpa de boca, timbales, coro y percusión del mundo.

Los efectos mezclan grabaciones CC0 de [OpenGameArt](https://opengameart.org/): paquetes de rubberduck ("100 CC0 SFX", "100 CC0 SFX #2", "80 CC0 creature SFX", "80 CC0 RPG SFX", "100 CC0 metal and wood SFX", "40 CC0 water/splash/slime SFX"), "50 RPG sound effects" de Kenney, y las páginas "Wind", "Crickets Ambient Noise", "Fire Crackling", "Rain (loopable)", "Racing car engine sound loops", "Car engine start 01", "Generator loop", "Static", "Wolf monster sound" y "Dog snarl, grunt, grumble".
