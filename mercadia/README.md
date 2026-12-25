# Mercadia

Juego en primera persona para aprender marketing. Diriges Café Sereno desde una oficina 3D durante 8 semanas. Necesita un servidor web (no abre con doble clic).

Las decisiones se toman con las manos: levantas expedientes y bolsas de la mesa, regateas, tachas cláusulas, firmas y apagas la luz para terminar la semana. En las conversaciones, las frases en amarillo se pueden cuestionar.

- `juego.js`: conversaciones, teléfono, computadora, sucesos y semanas.
- `mesa.js`: la junta sobre la mesa 3D.
- `papeles.js`: deslizar, regatear, tachar, firmar y el ticket.
- `personas.js`: gente que camina, mira, gesticula y mueve los labios. `manos.js`: tus manos. `clima.js`: hora, lluvia y puerta. `mejoras.js`: lo que ganas para la oficina.
- `ajustes.js`: calidad de imagen, volúmenes y medidor.
- `oficina.js`: escena, cámara, luz y acabado de imagen (three.js desde jsDelivr).
- `libreta.js`: palabras del oficio, explicadas al tocarlas. `retos.js`: meta corta de cada semana y pista de la siguiente.
- `sonido.js`: efectos, ambiente y música generados en el navegador. M abre los ajustes. `voz/`: frases grabadas con Kokoro.
- `simulacion.js`: la economía. No toca pantalla, se puede probar con Node.
- `lic.js`: lecciones de Academia. `mae.js`, `doc.js` y `esp.js`: temario de las siguientes etapas; el juego aún no lo usa.
- `escena/`: la oficina, con la luz ya calculada en Blender. `gente/`: personas y movimientos.
- `taller/`: scripts con los que se construyó, iluminó y exportó la oficina. Son referencia: necesitan los modelos originales de Poly Haven, que no están en el repositorio.

Controles: WASD y ratón, E para usar. En la junta, 1, 2, 3, flechas y Enter. En celular, el pulgar izquierdo camina y el derecho mira; siempre en horizontal.

## Créditos
Personas y animaciones: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), licencia MIT (`gente/LICENCIA-ROCKETBOX.md`). Se convirtieron a GLB y se redujeron las texturas.
Muebles, materiales y vista de la ciudad: [Poly Haven](https://polyhaven.com), CC0.
Voces: [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), modelo abierto con licencia Apache 2.0.
