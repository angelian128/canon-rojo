# Mercadia

Simulador en primera persona para aprender marketing. Diriges Café Sereno desde una oficina 3D durante 8 semanas. Necesita un servidor web (no abre con doble clic).

- `oficina.js`: escena 3D, personas, cámara y movimiento (three.js desde jsDelivr).
- `juego.js`: conversaciones, juntas, teléfono, computadora y semanas.
- `simulacion.js`: la economía. No toca pantalla, se puede probar con Node.
- `lic.js`: lecciones que se consultan en Academia. `mae.js`, `doc.js` y `esp.js`: temario investigado para las siguientes etapas; el juego aún no los usa.
- `gente/`: personas y movimientos.

Controles: WASD y ratón, E para usar. En celular, dedo izquierdo camina y derecho mira; siempre en horizontal.

## Créditos
Personas y animaciones: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), licencia MIT (`gente/LICENCIA-ROCKETBOX.md`). Se convirtieron a GLB y se redujeron las texturas.
