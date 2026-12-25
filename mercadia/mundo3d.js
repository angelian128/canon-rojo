'use strict';
/* Piezas del mundo 3D: personajes, edificios, árboles y letreros */
const M3 = (() => {
  const T = THREE, mats = new Map(), geos = new Map();
  const mat = (c, extra) => {
    const k = c + JSON.stringify(extra || '');
    if (!mats.has(k)) mats.set(k, new T.MeshLambertMaterial(Object.assign({ color: c }, extra)));
    return mats.get(k);
  };
  const geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
  function pieza(g, color, x = 0, y = 0, z = 0, padre = null, sombra = true) {
    const m = new T.Mesh(g, typeof color === 'object' ? color : mat(color));
    m.position.set(x, y, z);
    m.castShadow = sombra; m.receiveShadow = true;
    if (padre) padre.add(m);
    return m;
  }
  const caja = (w, h, d) => geo(`c${w},${h},${d}`, () => new T.BoxGeometry(w, h, d));
  const bola = r => geo(`s${r}`, () => new T.SphereGeometry(r, 20, 14));
  const cil = (a, b, h, n = 20) => geo(`y${a},${b},${h},${n}`, () => new T.CylinderGeometry(a, b, h, n));
  const capsula = (r, h) => geo(`k${r},${h}`, () => new T.CapsuleGeometry(r, h, 6, 14));
  const cono = (r, h, n = 16) => geo(`n${r},${h},${n}`, () => new T.ConeGeometry(r, h, n));

  function persona(o = {}) {
    const d = Object.assign({ piel: '#f2c19b', camisa: '#4a6cf7', pantalon: '#2e3355', pelo: '#3b2618', peinado: 0, sombrero: null, lentes: false, zapato: '#222' }, o);
    const g = new T.Group(), cuerpo = new T.Group();
    g.add(cuerpo);
    pieza(capsula(0.34, 0.38), d.camisa, 0, 1.05, 0, cuerpo);
    const cabeza = new T.Group();
    cabeza.position.y = 1.95;
    cuerpo.add(cabeza);
    pieza(bola(0.45), d.piel, 0, 0, 0, cabeza);
    for (const x of [-0.16, 0.16]) {
      pieza(bola(0.085), '#ffffff', x, 0.03, 0.39, cabeza, false);
      pieza(bola(0.045), '#1d1d2b', x, 0.03, 0.465, cabeza, false);
    }
    pieza(caja(0.16, 0.035, 0.03), '#8c3b3b', 0, -0.17, 0.42, cabeza, false);
    const casco = pieza(geo('pelo', () => new T.SphereGeometry(0.49, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42)), d.pelo, 0, 0.03, -0.03, cabeza);
    casco.rotation.x = -0.25;
    if (d.peinado === 1) pieza(bola(0.22), d.pelo, 0, 0.38, -0.3, cabeza);
    if (d.peinado === 2) pieza(caja(0.78, 0.6, 0.22), d.pelo, 0, -0.16, -0.34, cabeza);
    if (d.peinado === 3) for (const x of [-0.45, 0.45]) pieza(bola(0.19), d.pelo, x, 0.12, -0.08, cabeza);
    if (d.lentes) for (const x of [-0.17, 0.17]) pieza(geo('aro', () => new T.TorusGeometry(0.12, 0.018, 8, 18)), '#222', x, 0.03, 0.47, cabeza, false);
    if (d.sombrero === 'gorra') { pieza(cil(0.36, 0.42, 0.22), '#e8434f', 0, 0.4, 0, cabeza); pieza(caja(0.4, 0.05, 0.3), '#e8434f', 0, 0.33, 0.45, cabeza); }
    if (d.sombrero === 'copa') { pieza(cil(0.55, 0.55, 0.06), '#1a1a24', 0, 0.36, 0, cabeza); pieza(cil(0.34, 0.34, 0.55), '#1a1a24', 0, 0.66, 0, cabeza); pieza(cil(0.35, 0.35, 0.1), '#b3263c', 0, 0.46, 0, cabeza); }
    if (d.sombrero === 'birrete') { pieza(cil(0.3, 0.34, 0.2), '#14142a', 0, 0.42, 0, cabeza); pieza(caja(0.85, 0.06, 0.85), '#14142a', 0, 0.55, 0, cabeza); pieza(bola(0.08), '#ffcc33', 0.38, 0.45, 0.38, cabeza); }
    if (d.sombrero === 'corona') { pieza(cil(0.32, 0.3, 0.2, 8), '#ffcc33', 0, 0.47, 0, cabeza); for (let i = 0; i < 6; i++) pieza(cono(0.07, 0.2, 6), '#ffcc33', Math.cos(i) * 0.27, 0.66, Math.sin(i) * 0.27, cabeza); }
    const extremidad = (x, y, color, punta, largo) => {
      const p = new T.Group();
      p.position.set(x, y, 0);
      pieza(capsula(0.11, largo), color, 0, -largo / 2 - 0.05, 0, p);
      pieza(bola(0.13), punta, 0, -largo - 0.14, punta === d.zapato ? 0.05 : 0, p);
      cuerpo.add(p);
      return p;
    };
    g.userData = {
      cuerpo, cabeza,
      brazos: [extremidad(-0.45, 1.35, d.camisa, d.piel, 0.4), extremidad(0.45, 1.35, d.camisa, d.piel, 0.4)],
      piernas: [extremidad(-0.18, 0.72, d.pantalon, d.zapato, 0.45), extremidad(0.18, 0.72, d.pantalon, d.zapato, 0.45)],
      fase: Math.random() * 9
    };
    return g;
  }

  function animar(p, t, andando, festejo) {
    const u = p.userData, s = Math.sin(t * 11 + u.fase);
    u.piernas[0].rotation.x = andando ? s * 0.8 : 0;
    u.piernas[1].rotation.x = andando ? -s * 0.8 : 0;
    u.brazos[0].rotation.x = andando ? -s * 0.7 : 0;
    u.brazos[1].rotation.x = andando ? s * 0.7 : 0;
    const arriba = festejo ? 2.7 : 0.08;
    u.brazos[0].rotation.z = -arriba - (festejo ? s * 0.2 : 0);
    u.brazos[1].rotation.z = arriba + (festejo ? s * 0.2 : 0);
    u.cuerpo.position.y = andando ? Math.abs(s) * 0.07 : festejo ? Math.abs(s) * 0.35 : Math.sin(t * 2 + u.fase) * 0.02;
  }

  const ROSTROS = ['#f2c19b', '#c98d65', '#8d5a3b', '#ffd9bd', '#a9714b'];
  const ROPA = ['#e8434f', '#4a6cf7', '#2fb67c', '#ff9f43', '#9b59d0', '#00a8b5', '#f368a0', '#6c7a89'];
  const PELOS = ['#1f1410', '#5a3720', '#b5722e', '#e8c15a', '#7a2f2f', '#c9c9d1', '#3d5afe'];
  function vecino(n) {
    const de = (a, k) => a[Math.abs(Math.floor(Math.sin(n * 91.7 + k * 13.3) * 10000)) % a.length];
    return persona({ piel: de(ROSTROS, 1), camisa: de(ROPA, 2), pelo: de(PELOS, 3), peinado: de([0, 1, 2, 3], 4), lentes: de([0, 0, 1], 5) === 1, pantalon: de(['#2e3355', '#5b4636', '#37474f', '#20242f'], 6) });
  }

  function letrero(texto, fondo = '#1b2150', ancho = 3.2, color = '#fff') {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = 512; c.height = 192;
    let tam = texto.length < 4 ? 130 : 56, lineas;
    for (;;) {
      x.font = `800 ${tam}px system-ui,sans-serif`;
      lineas = [''];
      for (const p of texto.split(' ')) {
        const prueba = (lineas[lineas.length - 1] + ' ' + p).trim();
        if (x.measureText(prueba).width > 470 && lineas[lineas.length - 1]) lineas.push(p); else lineas[lineas.length - 1] = prueba;
      }
      if ((lineas.length * tam * 1.1 <= 176 && lineas.every(l => x.measureText(l).width <= 480)) || tam <= 24) break;
      tam -= 6;
    }
    x.fillStyle = fondo;
    x.beginPath();
    const r = 34;
    x.moveTo(r, 0); x.arcTo(512, 0, 512, 192, r); x.arcTo(512, 192, 0, 192, r); x.arcTo(0, 192, 0, 0, r); x.arcTo(0, 0, 512, 0, r);
    x.fill();
    x.lineWidth = 10; x.strokeStyle = '#ffffffaa'; x.stroke();
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
    lineas.forEach((l, i) => x.fillText(l, 256, 96 + (i - (lineas.length - 1) / 2) * tam * 1.1));
    const tex = new T.CanvasTexture(c);
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthWrite: false }));
    s.scale.set(ancho, ancho * 0.375, 1);
    return s;
  }

  function arbol(x, z, padre, e = 1) {
    const g = new T.Group();
    pieza(cil(0.18, 0.25, 1.2, 8), '#7a5236', 0, 0.6, 0, g);
    pieza(bola(0.85), '#3fae5a', 0, 1.7, 0, g);
    pieza(bola(0.6), '#57c46c', 0.35, 2.25, 0.15, g);
    g.position.set(x, 0, z); g.scale.setScalar(e);
    padre.add(g);
    return g;
  }

  function edificio(x, z, w, h, d, color, padre) {
    const g = new T.Group();
    pieza(caja(w, h, d), color, 0, h / 2, 0, g);
    pieza(caja(w + 0.3, 0.3, d + 0.3), '#f4efe6', 0, h + 0.15, 0, g);
    const luz = mat('#cfeeff', { emissive: '#27485e' });
    for (let y = 1.3; y < h - 0.6; y += 1.4)
      for (let i = -w / 2 + 0.8; i <= w / 2 - 0.7; i += 1.2) {
        pieza(caja(0.6, 0.75, 0.05), luz, i, y, d / 2 + 0.02, g, false);
      }
    pieza(caja(0.9, 1.3, 0.08), '#5a3b2a', 0, 0.65, d / 2 + 0.03, g, false);
    g.position.set(x, 0, z);
    padre.add(g);
    return g;
  }

  function puesto(color, padre, x, z) {
    const g = new T.Group();
    pieza(caja(2.4, 0.9, 0.8), '#c98d55', 0, 0.45, 0, g);
    for (const px of [-1.1, 1.1]) pieza(cil(0.07, 0.07, 2.4, 8), '#eee', px, 1.6, -0.3, g);
    for (let i = 0; i < 6; i++) pieza(caja(0.45, 0.14, 1.3), i % 2 ? '#fff' : color, -1.12 + i * 0.45, 2.85, 0, g);
    pieza(bola(0.18), '#ff6b6b', -0.6, 1.08, 0, g); pieza(caja(0.35, 0.35, 0.35), '#6bc5ff', 0.2, 1.07, 0, g); pieza(cono(0.2, 0.4), '#ffd93d', 0.75, 1.1, 0, g);
    g.position.set(x, 0, z);
    padre.add(g);
    return g;
  }

  function robot() {
    const g = new T.Group();
    pieza(bola(0.3), '#f4f7ff', 0, 0, 0, g);
    pieza(caja(0.36, 0.18, 0.1), '#1b2150', 0, 0.02, 0.26, g);
    for (const x of [-0.09, 0.09]) pieza(bola(0.045), mat('#6dffea', { emissive: '#2fd9c2' }), x, 0.02, 0.32, g, false);
    pieza(cil(0.015, 0.015, 0.25, 6), '#aaa', 0, 0.38, 0, g);
    pieza(bola(0.06), '#ffb547', 0, 0.52, 0, g);
    return g;
  }

  return { T, mat, pieza, caja, bola, cil, cono, persona, vecino, animar, letrero, arbol, edificio, puesto, robot };
})();
