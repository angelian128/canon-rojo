'use strict';
const PISTAS = [LIC, MAE, DOC, ...ESPECIALIDADES];
const CLAVE = 'mercadia-v1';
let save = { est: {}, errores: [], monedas: 0, ropa: 0, gorros: [null], gorro: null, mudo: false };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(CLAVE)) || {}); } catch (e) {}
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(save)); } catch (e) {} };

const $ = id => document.getElementById(id);
const azar = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const mezclar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = azar(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uno = a => a[azar(0, a.length - 1)];
const COLORES = ['#ffd93d', '#6bc5ff', '#ff8a8a', '#7dffb0', '#d6a2ff', '#ffb066'];
const LETRAS = 'ABCDEF';

/* ---------- progreso ---------- */
const clave = (p, i) => `${p.id}-${i}`;
const estrellas = (p, i) => save.est[clave(p, i)] || 0;
const completa = p => p.niveles.every((_, i) => estrellas(p, i) > 0);
const pistaAbierta = p => p === LIC || (p === MAE ? completa(LIC) : p === DOC ? completa(MAE) : completa(DOC));
const nivelAbierto = (p, i) => pistaAbierta(p) && (i === 0 || estrellas(p, i - 1) > 0);
const totalEstrellas = () => Object.values(save.est).reduce((a, b) => a + b, 0);
const todasLasPreguntas = () => PISTAS.flatMap(p => p.niveles.flatMap(n => n.pool || []));
function anotar(q, bien) {
  if (!todasLasPreguntas().some(x => x[0] === q)) return;
  const i = save.errores.indexOf(q);
  if (!bien && i < 0) save.errores.push(q);
  if (bien && i >= 0) save.errores.splice(i, 1);
  guardar();
}

/* ---------- sonido ---------- */
let audio = null, compas = 0;
function nota(f, dur = 0.12, tipo = 'triangle', vol = 0.12, espera = 0) {
  if (save.mudo || !audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + espera;
  o.type = tipo; o.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
}
const sonar = {
  bien: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.18, 'triangle', 0.14, i * 0.07)),
  mal: () => [220, 165].forEach((f, i) => nota(f, 0.25, 'sawtooth', 0.09, i * 0.14)),
  moneda: () => { nota(988, 0.08, 'square', 0.05); nota(1319, 0.15, 'square', 0.05, 0.07); },
  salto: () => nota(330, 0.15, 'sine', 0.1),
  golpe: () => nota(90, 0.2, 'square', 0.12)
};
function musica() {
  if (audio) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audio = new AC();
  const base = [262, 220, 175, 196];
  setInterval(() => {
    const r = base[Math.floor(compas / 8) % 4];
    if (compas % 2 === 0) nota(r / 2, 0.3, 'sine', 0.06);
    nota(r * [1, 1.25, 1.5, 2, 1.5, 1.25, 1.5, 1.25][compas % 8] * (Math.floor(compas / 8) % 4 === 1 && compas % 8 % 4 === 1 ? 0.96 : 1), 0.18, 'triangle', 0.025);
    compas++;
  }, 260);
}
addEventListener('pointerdown', musica, { once: true });
addEventListener('keydown', musica, { once: true });
$('sonido').onclick = () => { save.mudo = !save.mudo; guardar(); $('sonido').textContent = save.mudo ? '🔇' : '🔊'; };
$('sonido').textContent = save.mudo ? '🔇' : '🔊';

/* ---------- escena y cámara ---------- */
const T = M3.T;
const render = new T.WebGLRenderer({ canvas: $('lienzo'), antialias: true });
render.setPixelRatio(Math.min(devicePixelRatio, 2));
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFSoftShadowMap;
const camara = new T.PerspectiveCamera(50, 1, 0.1, 300);
function medir() {
  render.setSize(innerWidth, innerHeight, false);
  camara.aspect = innerWidth / innerHeight;
  camara.fov = camara.aspect < 0.8 ? 66 : 50;
  camara.updateProjectionMatrix();
}
addEventListener('resize', medir);
medir();

const ROPAS = ['#4a6cf7', '#e8434f', '#2fb67c', '#9b59d0', '#ff9f43', '#20242f'];
const GORROS = [[null, 0, 'Sin gorro'], ['gorra', 40, 'Gorra'], ['birrete', 120, 'Birrete'], ['copa', 250, 'Sombrero de copa'], ['corona', 500, 'Corona']];
const crearJugador = () => M3.persona({ camisa: ROPAS[save.ropa % ROPAS.length], sombrero: save.gorro, peinado: 1 });

let escena, jugador, pix, mundo;
// mundo: {limite, muros:[{x,z,w,d}], tick(dt,t), foco, camino}
function nueva(cielo, suelo) {
  escena = new T.Scene();
  escena.background = new T.Color(cielo);
  escena.fog = new T.Fog(cielo, 45, 110);
  escena.add(new T.HemisphereLight('#ffffff', '#55664a', 0.62));
  const sol = new T.DirectionalLight('#fff2d8', 0.55);
  sol.position.set(14, 26, 12);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24 });
  escena.add(sol, sol.target);
  const piso = M3.pieza(new T.PlaneGeometry(400, 400), suelo, 0, 0, 0, escena);
  piso.rotation.x = -Math.PI / 2; piso.castShadow = false;
  for (let i = 0; i < 14; i++) {
    const n = M3.pieza(M3.bola(1.6), M3.mat('#ffffff', { emissive: '#666666' }), azar(-60, 60), azar(16, 24), azar(-90, -30), escena, false);
    n.scale.set(2, 0.6, 1);
  }
  jugador = crearJugador();
  escena.add(jugador);
  pix = M3.robot();
  escena.add(pix);
  mundo = { limite: { x0: -20, x1: 20, z0: -20, z1: 20 }, muros: [], tick: null, foco: null, vel: 0, y: 0, vy: 0, festejo: 0, empuje: new T.Vector3(), sol };
  $('panel').hidden = true; $('dialogo').hidden = true; $('accion').hidden = true; $('aviso').hidden = true; $('salir').hidden = true;
}
let corrX = 0, corrY = 0;
function encuadrar(inmediato) {
  const p = $('panel'), w = innerWidth, h = innerHeight;
  let x = 0, y = 0, libreAlto = h, libreAncho = w, abajo = false;
  if (!p.hidden) {
    const r = p.getBoundingClientRect();
    if (r.width < w * 0.55) { x = r.right / 2; libreAncho = w - r.right; }
    else if (r.top > h * 0.25) { abajo = true; y = -(h - r.top) / 2; libreAlto = r.top; }
    else { y = r.bottom / 2; libreAlto = h - r.bottom; }
  } else if (!$('dialogo').hidden) {
    const r = $('dialogo').getBoundingClientRect();
    y = -(h - r.top) / 2;
  }
  $('salto').hidden = abajo;
  corrX += (x - corrX) * (inmediato ? 1 : 0.15);
  corrY += (y - corrY) * (inmediato ? 1 : 0.15);
  camara.setViewOffset(w, h, -corrX, -corrY, w, h);
  return { libreAlto, libreAncho };
}
function ponerCamara(inmediato) {
  const libre = encuadrar(inmediato);
  const j = mundo.foco || mundo.fijo || jugador.position;
  let lejos = mundo.foco ? [0, 2.9, 5.4] : mundo.cam || [0, 8, 10.5];
  if (!mundo.foco && mundo.ancho) {
    const d = Math.hypot(lejos[1], lejos[2]), t = Math.tan(camara.fov * Math.PI / 360);
    const porAncho = mundo.ancho / (t * camara.aspect * libre.libreAncho / innerWidth);
    const porAlto = (mundo.fondo || 0) / (t * libre.libreAlto / innerHeight);
    const k = Math.min(2.4, Math.max(1, porAncho / d, porAlto / d));
    lejos = lejos.map(v => v * k);
  }
  const meta = new T.Vector3(j.x + lejos[0], lejos[1], j.z + lejos[2]);
  if (inmediato) camara.position.copy(meta); else camara.position.lerp(meta, 0.08);
  camara.lookAt(camara.position.x - lejos[0], mundo.foco ? 0.9 : 0.6, camara.position.z - lejos[2] - (mundo.cam && !mundo.foco ? mundo.mira || 0 : 1));
}
function titulo(t) {
  $('titulo').textContent = t;
  $('marcador').textContent = `★${totalEstrellas()} 🪙${save.monedas}`;
}
let relojAviso = 0;
function aviso(texto, color = '#fff') {
  const a = $('aviso');
  a.textContent = texto; a.style.color = color; a.hidden = false;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => a.hidden = true, 1300);
}

/* ---------- controles ---------- */
const teclas = {};
let palanca = null;
const lienzo = $('lienzo');
lienzo.addEventListener('pointerdown', e => {
  palanca = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  lienzo.setPointerCapture(e.pointerId);
  Object.assign($('joy').style, { left: e.clientX + 'px', top: e.clientY + 'px' });
  $('joy').hidden = false;
});
lienzo.addEventListener('pointermove', e => {
  if (!palanca || e.pointerId !== palanca.id) return;
  let dx = (e.clientX - palanca.x) / 45, dy = (e.clientY - palanca.y) / 45;
  const l = Math.hypot(dx, dy);
  if (l > 1) { dx /= l; dy /= l; }
  palanca.dx = dx; palanca.dy = dy;
  $('joy').firstElementChild.style.transform = `translate(${dx * 34}px,${dy * 34}px)`;
});
const soltar = () => { palanca = null; $('joy').hidden = true; $('joy').firstElementChild.style.transform = ''; };
lienzo.addEventListener('pointerup', soltar);
lienzo.addEventListener('pointercancel', soltar);
const saltar = () => { if (mundo.y === 0) { mundo.vy = 7.5; sonar.salto(); } };
addEventListener('keydown', e => {
  teclas[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); saltar(); }
  if ((e.code === 'Enter' || e.code === 'KeyE') && !$('accion').hidden) { e.preventDefault(); $('accion').click(); }
});
addEventListener('keyup', e => teclas[e.code] = false);
addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; });
$('salto').onpointerdown = e => { e.preventDefault(); saltar(); };

function mover(dt, t) {
  let x = (teclas.KeyD || teclas.ArrowRight ? 1 : 0) - (teclas.KeyA || teclas.ArrowLeft ? 1 : 0) + (palanca ? palanca.dx : 0);
  let z = (teclas.KeyS || teclas.ArrowDown ? 1 : 0) - (teclas.KeyW || teclas.ArrowUp ? 1 : 0) + (palanca ? palanca.dy : 0);
  if (!$('dialogo').hidden) x = z = 0;
  const l = Math.hypot(x, z);
  if (l > 1) { x /= l; z /= l; }
  const p = jugador.position, v = 6.5, e = mundo.empuje;
  const L = mundo.limite;
  const choca = (a, b) => mundo.muros.some(m => Math.abs(a - m.x) < m.w / 2 + 0.4 && Math.abs(b - m.z) < m.d / 2 + 0.4);
  const nx = Math.min(L.x1, Math.max(L.x0, p.x + (x * v + e.x) * dt));
  const nz = Math.min(L.z1, Math.max(L.z0, p.z + (z * v + e.z) * dt));
  if (!choca(nx, p.z)) p.x = nx;
  if (!choca(p.x, nz)) p.z = nz;
  e.multiplyScalar(Math.pow(0.02, dt));
  if (l > 0.1) {
    let d = Math.atan2(x, z) - jugador.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    jugador.rotation.y += d * Math.min(1, dt * 14);
  }
  mundo.vy -= 20 * dt;
  mundo.y = Math.max(0, mundo.y + mundo.vy * dt);
  if (mundo.y === 0) mundo.vy = 0;
  jugador.position.y = mundo.y;
  M3.animar(jugador, t, l > 0.1, mundo.festejo > t);
  pix.position.lerp(new T.Vector3(p.x + 0.9, 2.5 + Math.sin(t * 3) * 0.12 + mundo.y, p.z - 0.3), Math.min(1, dt * 4));
  pix.rotation.y = Math.sin(t) * 0.4;
  mundo.sol.position.set(p.x + 14, 26, p.z + 12);
  mundo.sol.target.position.set(p.x, 0, p.z);
}

let antes = 0, reloj = 0;
function paso(dt) {
  reloj += dt;
  mover(dt, reloj);
  if (mundo.tick) mundo.tick(dt, reloj);
  ponerCamara(false);
}
function cuadro(ms) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(0.05, (ms - antes) / 1000 || 0);
  antes = ms;
  paso(dt);
  render.render(escena, camara);
}

/* ---------- diálogos y paneles ---------- */
function boton(texto, fn, clase = '') {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = texto; b.className = clase; b.onclick = fn;
  return b;
}
function hablar(quien, lineas, botones) {
  const d = $('dialogo');
  let i = 0;
  const pinta = () => {
    d.innerHTML = `<div class="quien">${quien}</div><div>${lineas[i]}</div><div class="botones"></div>`;
    const z = d.lastElementChild;
    if (i < lineas.length - 1) z.append(boton(`Siguiente (${i + 1}/${lineas.length})`, () => { i++; pinta(); }, 'oro'));
    else botones.forEach(([t, f, c]) => z.append(boton(t, () => { d.hidden = true; mundo.foco = null; if (f) f(); }, c)));
    d.scrollTop = 0;
  };
  d.hidden = false;
  $('accion').hidden = true;
  pinta();
}
function panel(html) {
  const p = $('panel');
  p.className = '';
  p.innerHTML = html; p.hidden = false; p.scrollTop = 0;
  return p;
}

/* ---------- utilidades del mundo ---------- */
function moneda(x, z) {
  const m = M3.pieza(M3.cil(0.32, 0.32, 0.08, 18), M3.mat('#ffd23f', { emissive: '#7a5a00' }), x, 0.8, z, escena);
  m.rotation.x = Math.PI / 2;
  return m;
}
function recoger(monedas, t) {
  for (const m of monedas) {
    if (!m.visible) continue;
    m.rotation.z = t * 3;
    if (Math.hypot(m.position.x - jugador.position.x, m.position.z - jugador.position.z) < 0.8) {
      m.visible = false; save.monedas += 5; guardar(); sonar.moneda(); titulo($('titulo').textContent);
    }
  }
}
const cerca = (o, r) => Math.hypot(o.x - jugador.position.x, o.z - jugador.position.z) < r;
function accionCerca(puntos) {
  const p = puntos.find(q => cerca(q.pos, q.r || 2.6));
  const b = $('accion');
  if (!p || !$('dialogo').hidden) { b.hidden = true; return; }
  if (b.hidden || b.textContent !== p.texto) { b.textContent = p.texto; b.className = 'oro'; b.hidden = false; }
  b.onclick = p.fn;
}

function flecha(destino) {
  const g = new T.Group();
  const c = M3.pieza(M3.cono(0.38, 0.9, 4), M3.mat('#ff7a00', { emissive: '#8a3a00' }), 0, 0, 0, g, false);
  c.rotation.x = Math.PI / 2;
  escena.add(g);
  return t => {
    const p = jugador.position, a = Math.atan2(destino.x - p.x, destino.z - p.z), d = Math.hypot(destino.x - p.x, destino.z - p.z);
    g.visible = d > 3.5;
    const r = 1.6 + Math.sin(t * 6) * 0.2;
    g.position.set(p.x + Math.sin(a) * r, 0.35, p.z + Math.cos(a) * r);
    g.rotation.y = a;
  };
}

/* ---------- plaza central ---------- */
function plaza(desde) {
  nueva('#8fd3ff', '#8ecf6b');
  titulo('Mercadia · Plaza central');
  mundo.limite = { x0: -19, x1: 19, z0: -17, z1: 12 };
  const s = M3.pieza(M3.cil(15, 15, 0.1, 48), '#e9dcc0', 0, 0.02, -3, escena); s.castShadow = false;
  M3.pieza(M3.cil(2.2, 2.4, 0.6, 24), '#cfd6e6', 0, 0.3, -4, escena);
  M3.pieza(M3.cil(1.9, 1.9, 0.1, 24), '#5fc7ff', 0, 0.62, -4, escena);
  M3.pieza(M3.cil(0.2, 0.3, 1.6, 10), '#cfd6e6', 0, 1.2, -4, escena);
  const chorro = M3.pieza(M3.bola(0.45), M3.mat('#bfeaff', { transparent: true, opacity: 0.75 }), 0, 2.3, -4, escena);
  mundo.muros.push({ x: 0, z: -4, w: 3.6, d: 3.6 });

  const puntos = [], portales = [];
  const lugares = [[3.3, -14.5], [9.2, -12.5], [13, -7.5], [15, -1], [-15, -1], [-13, -7.5], [-9.2, -12.5], [-3.3, -14.5]];
  const orden = [0, 1, 2, 3, 4, 5, 6, 7];
  orden.forEach(k => {
    const p = PISTAS[k], [x, z] = lugares[k === 0 ? 7 : k - 1], abierta = pistaAbierta(p);
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = Math.atan2(-x, -3 - z);
    for (const px of [-1.4, 1.4]) M3.pieza(M3.caja(0.6, 3.4, 0.6), p.color, px, 1.7, 0, g);
    M3.pieza(M3.caja(3.6, 0.6, 0.7), p.color, 0, 3.6, 0, g);
    const velo = M3.pieza(M3.caja(2.2, 3.1, 0.1), M3.mat(abierta ? p.color : '#555a66', { transparent: true, opacity: abierta ? 0.45 : 0.85, emissive: abierta ? p.color : '#000000' }), 0, 1.6, 0, g, false);
    const hechos = p.niveles.filter((_, i) => estrellas(p, i)).length;
    const l = M3.letrero(`${abierta ? p.icono : '🔒'} ${p.nombre} ${hechos}/${p.niveles.length}`, abierta ? '#1b2150' : '#4b4f5c', 3.8);
    l.position.set(0, 4.7, 0); g.add(l);
    escena.add(g);
    portales.push({ p, abierta, x, z, velo });
    mundo.muros.push({ x, z, w: 1.2, d: 1.2 });
  });
  [[-18, -14], [18, -14], [-17, 6], [17, 6], [-7, -18.5], [7, -18.5], [-11, 9], [11, 9], [0, -20]].forEach(([x, z]) => M3.arbol(x, z, escena, 1.2));
  for (let i = 0; i < 9; i++) M3.edificio(-28 + i * 7, -26 - (i % 2) * 3, 5, 5 + (i * 3) % 6, 4, ['#ff9f80', '#8fb3ff', '#ffd27a', '#b69cff', '#7fdcc0'][i % 5], escena);

  // gente paseando
  const gente = [0, 1, 2, 3, 4, 5].map(i => { const v = M3.vecino(i + 40); escena.add(v); return { v, r: 6 + (i % 3) * 2.2, a: i, s: (i % 2 ? 1 : -1) * 0.18 }; });
  const monedas = Array.from({ length: 10 }, (_, i) => moneda(Math.cos(i * 0.63) * 5, -4 + Math.sin(i * 0.63) * 5));

  // vestidor
  M3.puesto('#f368a0', escena, -8, 4);
  const sastre = M3.vecino(7); sastre.position.set(-8, 0, 2.9); escena.add(sastre);
  const l = M3.letrero('👕 Vestidor', '#b83b78', 2.4); l.position.set(-8, 3.9, 4); escena.add(l);
  mundo.muros.push({ x: -8, z: 4, w: 2.4, d: 1 });
  puntos.push({ pos: { x: -8, z: 5 }, texto: '👕 Vestidor', fn: vestidor });
  if (save.errores.length) {
    const profe = M3.persona({ camisa: '#6c4bd1', lentes: true, pelo: '#c9c9d1', peinado: 1 });
    profe.position.set(8, 0, 3); escena.add(profe);
    const le = M3.letrero('🔁 Repaso', '#4a2f9e', 2.2); le.position.set(8, 3.3, 3); escena.add(le);
    mundo.muros.push({ x: 8, z: 3, w: 0.8, d: 0.8 });
    puntos.push({ pos: { x: 8, z: 3 }, texto: '🔁 Repasar errores', fn: repaso });
  }

  const origen = portales.find(q => q.p === desde);
  jugador.position.set(origen ? origen.x * 0.78 : 0, 0, origen ? (origen.z + 3) * 0.78 - 3 : 6);
  jugador.rotation.y = Math.PI;
  pix.position.set(1, 2.5, 6);
  mundo.cam = [0, 12, 13]; mundo.mira = 3; mundo.ancho = 8;
  let avisado = null;
  const meta = portales.find(q => q.abierta && !completa(q.p));
  const guia = meta && flecha(meta);
  mundo.tick = (dt, t) => {
    chorro.scale.setScalar(1 + Math.sin(t * 5) * 0.15);
    gente.forEach(g => {
      g.a += g.s * dt;
      g.v.position.set(Math.cos(g.a) * g.r, 0, -4 + Math.sin(g.a) * g.r);
      g.v.rotation.y = Math.atan2(-Math.sin(g.a) * g.s, Math.cos(g.a) * g.s);
      M3.animar(g.v, t, true);
    });
    M3.animar(sastre, t, false);
    recoger(monedas, t);
    accionCerca(puntos);
    if (guia) guia(t);
    const q = portales.find(o => cerca(o, 2));
    if (!q) avisado = null;
    else if (q.abierta) distrito(q.p);
    else if (avisado !== q) { avisado = q; aviso(`🔒 Termina ${q.p === MAE ? 'la Licenciatura' : q.p === DOC ? 'la Maestría' : 'el Doctorado'} primero`, '#ffd36b'); }
  };
  ponerCamara(true);
  if (!totalEstrellas() && !desde) hablar('🤖 Pix, tu asistente', [
    '¡Hola! Soy <b>Pix</b>. Bienvenida sea tu nueva agencia en <b>Mercadia</b>.',
    'Para caminar, <b>arrastra el dedo</b> por la pantalla (o usa WASD / flechas). El botón ⤒ salta.',
    'Sigue la <b>flecha naranja</b> al portal de <b>Licenciatura</b>. Los demás se abren conforme avances.'
  ], [['¡Vamos!', null, 'oro']]);
}

function vestidor() {
  const opciones = () => {
    hablar('🧵 Vestidor', [`Tienes 🪙 ${save.monedas}. Las monedas se juntan caminando y ganando retos.`], [
      ['Cambiar color', () => { save.ropa++; cambiar(); }],
      ...GORROS.map(([id, precio, nombre]) => [save.gorros.includes(id) ? nombre : `${nombre} 🪙${precio}`, () => {
        if (!save.gorros.includes(id)) {
          if (save.monedas < precio) { aviso('Te faltan monedas', '#ff93a5'); return opciones(); }
          save.monedas -= precio; save.gorros.push(id);
        }
        save.gorro = id; cambiar();
      }, save.gorro === id ? 'oro' : '']),
      ['Cerrar', null]
    ]);
  };
  const cambiar = () => {
    guardar();
    const nuevo = crearJugador();
    nuevo.position.copy(jugador.position);
    escena.remove(jugador); escena.add(nuevo); jugador = nuevo;
    titulo($('titulo').textContent); opciones();
  };
  opciones();
}

/* ---------- distrito: la calle de los clientes ---------- */
const NOMBRES = ['Lupita', 'Don Beto', 'Ximena', 'Kenji', 'Amara', 'Rodrigo', 'Noor', 'Paco', 'Sasha', 'Inés', 'Tadeo', 'Renata', 'Ulises', 'Maru', 'Dario', 'Yara'];
const nombreDe = (p, i) => NOMBRES[(PISTAS.indexOf(p) * 5 + i * 3) % NOMBRES.length];
const caraDe = (p, i) => M3.vecino(PISTAS.indexOf(p) * 20 + i + 1);

function distrito(p) {
  nueva({ lic: '#8fd3ff', mae: '#ffcf9e', doc: '#b9b4ff', perf: '#ffe6a8', marca: '#ffc4e1', neuro: '#a8ecff', pmm: '#c9f2b0', b2b: '#ffd0b5' }[p.id], '#8ecf6b');
  titulo(p.nombre);
  $('salir').hidden = false; $('salir').onclick = () => plaza(p);
  const largo = p.niveles.length * 7 + 8;
  mundo.limite = { x0: -6.5, x1: 6.5, z0: -largo, z1: 5 };
  const calle = M3.pieza(M3.caja(7, 0.08, largo + 14), '#6b7080', 0, 0.02, -largo / 2, escena); calle.castShadow = false;
  for (let z = 3; z > -largo; z -= 3) M3.pieza(M3.caja(0.18, 0.02, 1.4), '#ffe27a', 0, 0.08, z, escena, false);
  for (const x of [-5, 5]) M3.pieza(M3.caja(3, 0.12, largo + 14), '#e9dcc0', x, 0.03, -largo / 2, escena, false);
  for (let z = 0, k = 0; z > -largo - 6; z -= 7, k++) {
    for (const lado of [-1, 1]) {
      const h = 4 + ((k * 3 + lado + 5) % 5);
      const e = M3.edificio(lado * 11, z, 5, h, 4.5, [p.color, '#ff9f80', '#ffd27a', '#7fdcc0', '#8fb3ff'][(k + (lado > 0 ? 2 : 0)) % 5], escena);
      e.rotation.y = -lado * Math.PI / 2;
    }
    M3.arbol(-7, z - 3.5, escena); M3.arbol(7, z - 3.5, escena);
  }
  mundo.ancho = 6.4;
  const puntos = [], clientes = [], monedas = [];
  let inicio = 2;
  p.niveles.forEach((n, i) => {
    const lado = i % 2 ? 1 : -1, z = -5 - i * 7, x = lado * 4.6;
    const g = M3.puesto(p.color, escena, x, z);
    g.rotation.y = -lado * Math.PI / 2;
    mundo.muros.push({ x, z, w: 0.9, d: 2.4 });
    const jefe = n.tipo === 'jefe';
    const c = jefe ? M3.persona({ camisa: '#2a2233', sombrero: 'copa', piel: '#d9a27c', lentes: true, pantalon: '#141018' }) : caraDe(p, i);
    c.position.set(x - lado * 1.3, 0, z);
    c.rotation.y = -lado * Math.PI / 2;
    if (jefe) c.scale.setScalar(1.25);
    escena.add(c);
    const e = estrellas(p, i), abierto = nivelAbierto(p, i);
    const marca = M3.letrero(e ? '★'.repeat(e) + '☆'.repeat(3 - e) : abierto ? '!' : '🔒', e ? '#1f7a52' : abierto ? '#d98a00' : '#4b4f5c', e ? 2 : 1.6);
    marca.position.set(c.position.x, jefe ? 3.9 : 3.3, z); escena.add(marca);
    const nom = M3.letrero(`${i + 1}. ${n.t}`, '#1b2150', 2.8); nom.position.set(x, 3.7, z); escena.add(nom);
    mundo.muros.push({ x: c.position.x, z, w: 0.5, d: 0.5 });
    clientes.push({ c, marca, abierto, nuevo: abierto && !e, base: marca.position.y });
    if (abierto) { inicio = z + 3.5; puntos.push({ pos: c.position, texto: '💬 Hablar', fn: () => visitar(p, i, c) }); }
    else puntos.push({ pos: c.position, texto: '🔒 Cerrado', fn: () => aviso(`Primero supera el nivel ${i}`, '#ffd36b') });
    for (let k = 1; k <= 3; k++) monedas.push(moneda((k - 2) * 1.6, z + 3.5));
  });
  jugador.position.set(0, 0, inicio);
  jugador.rotation.y = Math.PI;
  pix.position.set(1, 2.5, inicio);
  // coches que cruzan la avenida
  const coches = [0, 1].map(i => {
    const g = new T.Group();
    M3.pieza(M3.caja(1.2, 0.5, 2.1), i ? '#e8434f' : '#4a6cf7', 0, 0.55, 0, g);
    M3.pieza(M3.caja(1.05, 0.45, 1), '#cfeeff', 0, 1, -0.1, g);
    for (const x of [-0.6, 0.6]) for (const z of [-0.65, 0.65]) M3.pieza(M3.cil(0.27, 0.27, 0.2, 12), '#222', x, 0.3, z, g).rotation.z = Math.PI / 2;
    escena.add(g);
    g.position.set(i ? 2 : -2, 0, -i * largo / 2);
    if (!i) g.rotation.y = Math.PI;
    return { g, v: i ? 6 : -7 };
  });
  const sig = clientes.find(k => k.nuevo);
  const guia = sig && flecha(sig.c.position);
  mundo.tick = (dt, t) => {
    if (guia) guia(t);
    clientes.forEach(k => {
      M3.animar(k.c, t, false, k.nuevo && Math.sin(t * 1.5) > 0.7);
      k.marca.position.y = k.base + (k.nuevo ? Math.abs(Math.sin(t * 4)) * 0.3 : 0);
    });
    coches.forEach(a => {
      a.g.position.z += a.v * dt;
      if (a.g.position.z > 12) a.g.position.z = -largo - 8;
      if (a.g.position.z < -largo - 8) a.g.position.z = 12;
      const dx = jugador.position.x - a.g.position.x, dz = jugador.position.z - a.g.position.z;
      if (Math.abs(dx) < 1 && Math.abs(dz) < 1.4 && mundo.y < 1) { mundo.empuje.set(dx >= 0 ? 14 : -14, 0, a.v); sonar.golpe(); }
    });
    recoger(monedas, t);
    accionCerca(puntos);
  };
  ponerCamara(true);
}

function visitar(p, i, c) {
  const n = p.niveles[i], quien = n.tipo === 'jefe' ? '🎩 Don Humo, tu rival' : `${nombreDe(p, i)}, cliente`;
  mundo.foco = c.position.clone().lerp(jugador.position, 0.4);
  c.rotation.y = Math.atan2(jugador.position.x - c.position.x, jugador.position.z - c.position.z);
  jugador.rotation.y = c.rotation.y + Math.PI;
  const intro = n.tipo === 'jefe' ? `¡Ja! Yo vendo humo y me va de maravilla. ${n.cliente} A ver si sabes tanto.` : n.cliente;
  hablar(quien, [intro, ...n.lec.map(x => `<small>🤖 Pix explica:</small><br>${x}`)], [
    ['Todavía no', null],
    ['¡Acepto el reto!', () => jugar(p, i), 'oro']
  ]);
}

/* ---------- arena: aquí se juegan los retos ---------- */
const vertical = () => innerWidth / innerHeight < 0.9;
function arena(p, i) {
  const n = p.niveles[i], ancho = vertical() ? 5 : 8.5;
  nueva('#2b2f63', '#232750');
  titulo(`${i + 1}. ${n.t}`);
  $('salir').hidden = false; $('salir').onclick = () => distrito(p);
  mundo.limite = { x0: -ancho, x1: ancho, z0: -8, z1: 6 };
  mundo.cam = [0, 13, 10]; mundo.mira = 0;
  mundo.fijo = new T.Vector3(0, 0, -0.5); mundo.ancho = ancho + 0.3; mundo.fondo = 6.5;
  const piso = M3.pieza(M3.caja(ancho * 2 + 2, 0.3, 16), '#e9dcc0', 0, -0.1, -1, escena); piso.castShadow = false;
  for (const x of [-ancho - 1.5, ancho + 1.5]) for (let z = -8; z <= 6; z += 3.5) {
    M3.pieza(M3.cil(0.2, 0.2, 2.2, 8), '#8d94c9', x, 1.1, z, escena);
    M3.pieza(M3.bola(0.35), M3.mat(p.color, { emissive: p.color }), x, 2.4, z, escena);
  }
  const publico = [];
  for (let k = 0; k < 9; k++) {
    const v = M3.vecino(k + i * 11);
    v.position.set(-ancho + k * ancho / 4, 0, -10.5);
    escena.add(v); publico.push(v);
  }
  const cliente = n.tipo === 'jefe' ? null : caraDe(p, i);
  if (cliente) { cliente.position.set(-ancho + 0.3, 0, 3); cliente.rotation.y = Math.PI / 2; escena.add(cliente); }
  jugador.position.set(0, 0, 4); jugador.rotation.y = Math.PI;
  pix.position.set(1, 2.5, 4);
  const a = { p, i, n, cliente, publico, extra: [], alegria: 0 };
  mundo.tick = (dt, t) => {
    publico.forEach((v, k) => M3.animar(v, t + k, false, a.alegria > t));
    if (cliente) M3.animar(cliente, t, false, a.alegria > t);
    a.extra.forEach(f => f(dt, t));
  };
  ponerCamara(true);
  return a;
}

// drones que empujan: aparecen en niveles avanzados para que moverse tenga su chiste
function drones(a, cuantos) {
  for (let k = 0; k < cuantos; k++) {
    const d = M3.robot();
    d.scale.setScalar(1.5); escena.add(d);
    const z = -0.6 + k * 1.7;
    a.extra.push((dt, t) => {
      d.position.set(Math.sin(t * (0.7 + k * 0.35) + k * 2) * (mundo.limite.x1 - 1), 1, z);
      d.rotation.y = t * 3;
      const dx = jugador.position.x - d.position.x, dz = jugador.position.z - z;
      if (Math.hypot(dx, dz) < 0.85 && mundo.y < 0.8 && mundo.empuje.length() < 3) { mundo.empuje.set(dx * 9, 0, 13); sonar.golpe(); }
    });
  }
}

function plataforma(x, z, k, radio = 1.45) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  M3.pieza(M3.cil(radio, radio + 0.15, 0.16, 32), COLORES[k], 0, 0.13, 0, g);
  const relleno = M3.pieza(M3.cil(radio - 0.2, radio - 0.2, 0.06, 32), M3.mat('#ffffff', { transparent: true, opacity: 0.75 }), 0, 0.24, 0, g, false);
  relleno.scale.set(0.001, 1, 0.001);
  const l = M3.letrero(LETRAS[k], COLORES[k], 2, '#151515'); l.position.set(0, 2.4, -0.4); l.scale.set(1.5, 0.75, 1); g.add(l);
  escena.add(g);
  return { g, relleno, x, z, radio, carga: 0, k };
}
function lugaresDe(n) {
  if (vertical()) return n === 2 ? [[-2.5, -3], [2.5, -3]] : [[-2.5, -4.4], [2.5, -4.4], [-2.5, -0.6], [2.5, -0.6]].slice(0, n);
  if (n === 2) return [[-3.5, -4], [3.5, -4]];
  if (n === 3) return [[-5.5, -3.5], [0, -5], [5.5, -3.5]];
  return [[-6.6, -2.5], [-2.3, -5], [2.3, -5], [6.6, -2.5]];
}
// quedarse parado encima un momento = elegir
function vigilar(lista, dt, elegir) {
  for (const q of lista) {
    const encima = cerca(q, q.radio) && mundo.y === 0;
    q.carga = encima && !q.usada ? q.carga + dt : 0;
    if (!encima) q.usada = false;
    const s = Math.max(0.001, Math.min(1, q.carga / 0.8));
    q.relleno.scale.set(s, 1, s);
    if (q.carga >= 0.8) { q.carga = 0; q.usada = true; q.relleno.scale.set(0.001, 1, 0.001); elegir(q.k); return; }
  }
}

/* Una pregunta: las respuestas son plataformas. o = {texto, ops, bien, porque, seg, extra} */
function preguntar(a, o, listo) {
  a.plats?.forEach(q => escena.remove(q.g));
  const lugares = lugaresDe(o.ops.length);
  a.plats = o.ops.map((_, k) => plataforma(lugares[k][0], lugares[k][1], k));
  jugador.position.set(0, 0, 4); mundo.empuje.set(0, 0, 0);
  const p = panel(`${o.extra || ''}<h2>${o.texto}</h2><p class="tenue">Párate en la plataforma de tu respuesta. <span id="seg"></span></p>${o.ops.map((t, k) => `<div class="op"><i style="background:${COLORES[k]}">${LETRAS[k]}</i><span>${t}</span></div>`).join('')}`);
  let resta = o.seg || 0, hecho = false;
  a.juez = k => {
    if (hecho) return;
    hecho = true;
    const bien = k === o.bien;
    const filas = p.querySelectorAll('.op');
    filas[o.bien].classList.add('ok');
    if (!bien && k >= 0) filas[k].classList.add('no');
    a.plats.forEach((q, j) => { if (j !== o.bien) q.g.position.y = -0.5; });
    if (bien) { sonar.bien(); a.alegria = mundo.festejo = reloj + 1.6; save.monedas += 10; guardar(); titulo($('titulo').textContent); aviso('¡Correcto!', '#7dffc0'); }
    else { sonar.mal(); aviso(k < 0 ? '⏱ ¡Tiempo!' : '¡Uy!', '#ff93a5'); }
    const nota = document.createElement('p');
    nota.textContent = o.porque || '';
    const sigue = boton('Continuar ▶', () => { a.juez = null; p.hidden = true; listo(bien); }, 'oro');
    sigue.id = 'sigue';
    p.append(nota, sigue);
    p.scrollTop = p.scrollHeight;
  };
  a.porFrame = dt => {
    if (hecho) return;
    if (resta) {
      resta -= dt;
      const s = p.querySelector('#seg');
      if (s) s.textContent = `⏱ ${Math.max(0, Math.ceil(resta))} s`;
      if (resta <= 0) return a.juez(-1);
    }
    vigilar(a.plats, dt, a.juez);
  };
  if (!a.enganchado) { a.enganchado = true; a.extra.push(dt => a.porFrame && a.porFrame(dt)); }
}
// opciones en orden al azar; devuelve el índice de la correcta
function barajar(lista) {
  if (lista[0] === 'Verdadero' || lista[0] === 'Falso') return { ops: ['Verdadero', 'Falso'], bien: lista[0] === 'Verdadero' ? 0 : 1 };
  const ops = mezclar(lista);
  return { ops, bien: ops.indexOf(lista[0]) };
}
function serie(a, preguntas, alTerminar, vidas = 0, alFallar = null) {
  let k = 0, ok = 0, v = vidas;
  const sigue = () => {
    if (k >= preguntas.length || (vidas && v <= 0)) return alTerminar(ok, preguntas.length, v);
    const q = preguntas[k];
    titulo(`${a.i + 1}. ${a.n.t} · ${k + 1}/${preguntas.length}${vidas ? ' ' + '❤'.repeat(v) : ''}`);
    preguntar(a, q, bien => { if (q.clave) anotar(q.clave, bien); if (bien) ok++; else v--; if (q.despues) q.despues(); if (!bien && alFallar) alFallar(); k++; sigue(); });
  };
  sigue();
}
const dePool = q => ({ clave: q[0], texto: q[0], porque: q[2], ...barajar(q[1]) });

function jugar(p, i) {
  const n = p.niveles[i];
  const a = arena(p, i);
  if (!['precio', 'presupuesto', 'jefe'].includes(n.tipo) && i >= 2) drones(a, i >= 5 ? 2 : 1);
  JUEGOS[n.tipo](a, (puntos, detalle) => fin(p, i, puntos, detalle));
  return a;
}

const JUEGOS = {
  quiz(a, fin) { serie(a, mezclar(a.n.pool).slice(0, a.n.n || 6).map(dePool), (ok, t) => fin(ok / t, `${ok} de ${t} correctas.`)); },
  rapido(a, fin) { serie(a, mezclar(a.n.pool).slice(0, a.n.n || 8).map(q => ({ ...dePool(q), seg: a.n.seg || 15 })), (ok, t) => fin(ok / t, `${ok} de ${t} correctas.`)); },

  calculo(a, fin) {
    const gens = mezclar(a.n.gens);
    const lista = Array.from({ length: a.n.n || 5 }, (_, i) => {
      const { q, r, mal, u = '', e } = gens[i % gens.length]();
      const f = x => (u === '$' ? '$' : '') + (Math.round(x * 100) / 100).toLocaleString('es-MX') + (u && u !== '$' ? u : '');
      const ops = [f(r)];
      for (const m of [...mal, r * 1.25, r * 0.8, r * 1.5, r + 1, r * 2]) {
        if (ops.length === 4) break;
        if (Number.isFinite(m) && !ops.includes(f(m))) ops.push(f(m));
      }
      return { texto: q, porque: e, ...barajar(ops) };
    });
    serie(a, lista, (ok, t) => fin(ok / t, `${ok} de ${t} cálculos correctos.`));
  },

  // entregar paquetes en la zona correcta
  clasificar(a, fin) {
    const paquete = M3.pieza(M3.caja(0.8, 0.6, 0.8), '#c9945a', 0, 0, 0, escena);
    M3.pieza(M3.caja(0.82, 0.12, 0.82), '#e8434f', 0, 0, 0, paquete);
    a.extra.push(() => paquete.position.set(jugador.position.x, 2.9 + mundo.y, jugador.position.z));
    const lista = mezclar(a.n.items).slice(0, a.n.n || 8).map(([texto, cat, porque]) => ({
      texto: `📦 ${texto}`, extra: `<p class="tenue">${a.n.pregunta} Lleva el paquete a su zona.</p>`,
      ops: a.n.cats, bien: cat, porque: porque || `Va en «${a.n.cats[cat]}».`
    }));
    serie(a, lista, (ok, t) => fin(ok / t, `${ok} de ${t} paquetes bien entregados.`));
  },

  parejas(a, fin) {
    const defs = a.n.pares.map(x => x[1]);
    const lista = mezclar(a.n.pares).slice(0, a.n.n || 6).map(([t, d]) => ({
      texto: `🔎 ¿Qué es «${t}»?`, porque: `${t}: ${d}.`,
      ...barajar([d, ...mezclar(defs.filter(x => x !== d)).slice(0, 3)])
    }));
    serie(a, lista, (ok, n) => fin(ok / n, `${ok} de ${n} conceptos encontrados.`));
  },

  // pisar las piedras en el orden correcto
  ordenar(a, fin) {
    const series = a.n.series || [a.n];
    let s = 0, fallos = 0, total = 0, piedras = [];
    const ronda = () => {
      const { pregunta, pasos, por } = series[s];
      let k = 0;
      total += pasos.length;
      piedras.forEach(q => escena.remove(q.g));
      const sitios = mezclar(vertical() ? [[-3.4, -5.6], [0, -4.4], [3.4, -5.6], [-3.4, -2], [3.4, -2], [0, -0.8], [0, -7]] : [[-6.5, -5], [-2.2, -6], [2.2, -5], [6.5, -6], [-4.4, -1.2], [4.4, -1.2], [0, -2]]);
      const textos = mezclar(pasos);
      piedras = textos.map((_, j) => plataforma(sitios[j][0], sitios[j][1], j, vertical() ? 1 : 1.1));
      jugador.position.set(0, 0, 4);
      const p = panel(`<h2>${pregunta}</h2><p class="tenue">Pisa las plataformas en orden, del primero al último. Si tienes que cruzar una, sáltala.</p>${textos.map((t, j) => `<div class="op"><i style="background:${COLORES[j]}">${LETRAS[j]}</i><span>${t}</span></div>`).join('')}`);
      const filas = p.querySelectorAll('.op');
      a.juez = j => {
        if (k >= pasos.length) return;
        if (textos[j] !== pasos[k]) { fallos++; sonar.mal(); aviso('Todavía no', '#ff93a5'); return; }
        sonar.moneda(); k++; filas[j].classList.add('ok'); piedras[j].g.position.y = -0.14;
        aviso(`${k}º ✔`, '#7dffc0');
        if (k === pasos.length) {
          sonar.bien(); a.alegria = mundo.festejo = reloj + 1.6;
          const nota = document.createElement('p'); nota.textContent = por;
          const b = boton('Continuar ▶', () => { if (++s < series.length) ronda(); else { a.juez = null; fin(total / (total + fallos), `${fallos} tropiezo(s).`); } }, 'oro');
          b.id = 'sigue';
          p.append(nota, b); p.scrollTop = p.scrollHeight;
        }
      };
      a.piedras = piedras; a.textos = textos; a.pasos = pasos;
    };
    a.extra.push(dt => { if (a.juez && $('sigue') === null) vigilar(piedras, dt, a.juez); });
    ronda();
  },

  // Don Humo lanza bolas de humo mientras respondes
  jefe(a, fin) {
    const previas = a.p.niveles.slice(0, a.i).flatMap(x => x.pool || []);
    const lista = mezclar([...mezclar(a.n.pool || []).slice(0, 5), ...mezclar(previas).slice(0, 5)]).map(dePool);
    const jefe = M3.persona({ camisa: '#2a2233', sombrero: 'copa', piel: '#d9a27c', lentes: true, pantalon: '#141018' });
    jefe.scale.setScalar(2); jefe.position.set(0, 0, -8); escena.add(jefe);
    const cartel = M3.letrero('🎩 Don Humo', '#5b1f33', 3.2); cartel.position.set(8, 3.5, -7); escena.add(cartel);
    const humos = [];
    let proximo = 4, fuerza = 1;
    const lanzar = () => {
      const h = M3.pieza(M3.bola(0.55), M3.mat('#9a93a8', { transparent: true, opacity: 0.85 }), jefe.position.x, 0.6, -7, escena);
      const d = new T.Vector3(jugador.position.x - h.position.x, 0, jugador.position.z + 7).normalize();
      humos.push({ h, d });
      sonar.golpe();
    };
    a.extra.push((dt, t) => {
      jefe.position.x = Math.sin(t * 0.6) * 4;
      jefe.scale.setScalar(2 * fuerza);
      M3.animar(jefe, t, false, false);
      if ($('sigue') === null && (proximo -= dt) <= 0) { proximo = 3.2; lanzar(); }
      for (let k = humos.length - 1; k >= 0; k--) {
        const { h, d } = humos[k];
        h.position.addScaledVector(d, dt * 6);
        h.scale.setScalar(1 + Math.sin(t * 9) * 0.12);
        const golpe = cerca(h.position, 0.85) && mundo.y < 0.7;
        if (golpe) { mundo.empuje.copy(d).multiplyScalar(14); sonar.golpe(); aviso('¡Salta el humo!', '#d9d2e8'); }
        if (golpe || h.position.z > 8) { escena.remove(h); humos.splice(k, 1); }
      }
    });
    lista.forEach(q => q.despues = () => { proximo = 4; });
    serie(a, lista.map(q => ({ ...q })), (ok, t, v) => fin(v > 0 ? [0, 0.75, 0.9, 1][v] : 0, v > 0 ? `Don Humo se esfumó. ${ok} de ${t} correctas y ${v} vida(s).` : 'Don Humo te dejó sin vidas.'), 3, () => { lanzar(); lanzar(); });
    a.extra.push(() => { fuerza = Math.max(0.55, 1 - document.querySelectorAll('.op.ok').length * 0.02); });
  },

  // tu puesto: la fila de compradores crece o baja según el precio
  precio(a, fin) {
    const n = a.n;
    const costo = azar(n.costo[0], n.costo[1]), tope = costo * azar(4, 6), b = azar(8, 20);
    const ventas = x => Math.max(0, Math.round(b * (tope - x)));
    const gana = x => (x - costo) * ventas(x) - (n.fijo ? n.fijo * b : 0);
    const optimo = (tope + costo) / 2, max = gana(optimo);
    let quedan = n.intentos || 6, precio = costo * 2, fila = [];
    mundo.cam = [0, 10, 12];
    M3.puesto(a.p.color, escena, 0, -4).scale.setScalar(1.3);
    let etiqueta = null;
    const marcar = () => { if (etiqueta) escena.remove(etiqueta); etiqueta = M3.letrero(`$${precio}`, '#1f7a52', 3); etiqueta.position.set(0, 4.6, -4); escena.add(etiqueta); };
    const llenar = () => {
      fila.forEach(v => escena.remove(v.m));
      const cuantos = Math.round(24 * ventas(precio) / ventas(costo));
      fila = Array.from({ length: cuantos }, (_, k) => {
        const m = M3.vecino(k + precio); m.position.set((k % 6 - 2.5) * (vertical() ? 1.3 : 1.6) + (k % 2) * 0.3, 0, 8 + Math.floor(k / 6) * 1.6);
        escena.add(m);
        return { m, z: -2.2 + Math.floor(k / 6) * 1.4 };
      });
    };
    a.extra.push((dt, t) => fila.forEach(v => {
      const anda = v.m.position.z > v.z + 0.1;
      if (anda) v.m.position.z -= dt * 7;
      v.m.rotation.y = Math.PI;
      M3.animar(v.m, t, anda);
    }));
    const p = panel(`<h2>${n.reto}</h2><p class="tenue">Costo por unidad: $${costo}. Prueba precios y lanza con el que deje MÁS ganancia (no solo más gente).</p><div class="fila"><span>Precio</span><b id="pv">$${precio}</b></div><input id="pr" type="range" min="${costo}" max="${tope}" value="${precio}" aria-label="Precio"><table><thead><tr><th>Precio</th><th>Ventas</th><th>Ganancia</th></tr></thead><tbody id="pt"></tbody></table>`);
    p.querySelector('#pr').oninput = e => { precio = +e.target.value; p.querySelector('#pv').textContent = `$${precio}`; marcar(); };
    const probar = boton(`Probar en el mercado (${quedan})`, () => {
      llenar(); sonar.moneda();
      p.querySelector('#pt').innerHTML = `<tr><td>$${precio}</td><td>${ventas(precio).toLocaleString('es-MX')}</td><td>$${gana(precio).toLocaleString('es-MX')}</td></tr>` + p.querySelector('#pt').innerHTML;
      probar.textContent = `Probar en el mercado (${--quedan})`;
      if (!quedan) probar.disabled = true;
    });
    const lanzar = boton('🚀 Lanzar con este precio', () => {
      const f = Math.max(0, gana(precio) / max);
      fin(f >= 0.995 ? 1 : f >= 0.97 ? 0.9 : f >= 0.92 ? 0.75 : f * 0.7, `Elegiste $${precio}; el óptimo era cerca de $${Math.round(optimo)}. Capturaste ${Math.round(f * 100)}% de la ganancia posible.`);
    }, 'oro');
    lanzar.id = 'lanzar';
    p.append(probar, lanzar);
    p.classList.add('abajo');
    marcar();
  },

  // cada canal es una torre que crece según lo que vende
  presupuesto(a, fin) {
    const n = a.n, canales = n.canales;
    const fuerza = mezclar([2, 4, 7, 10]).slice(0, canales.length).map(k => k * (0.9 + Math.random() * 0.2) * 10);
    const trampa = n.trampa ? canales.length - 1 : -1;
    if (trampa >= 0) fuerza[trampa] = 18;
    const B = 100, meses = n.meses || 5;
    const venta = (i, x) => fuerza[i] * Math.sqrt(x);
    const total = r => r.reduce((s, x, i) => s + venta(i, x), 0);
    const suma2 = fuerza.reduce((s, k) => s + k * k, 0);
    const max = total(fuerza.map(k => B * k * k / suma2));
    let reparto = canales.map(() => Math.floor(B / canales.length)), mes = 0, mejor = 0;
    mundo.cam = [0, 10, 13]; mundo.mira = 2;
    const torres = canales.map((c, i) => {
      const x = (i - 1.5) * (vertical() ? 2.6 : 4.2);
      const m = M3.pieza(M3.caja(1.9, 1, 1.9), COLORES[i], x, 0.5, -5, escena);
      const l = M3.letrero(c, '#1b2150', 2.4); l.position.set(x, 1.4 + (i % 2) * 1.1, -3.2); escena.add(l);
      return { m, h: 1, meta: 1 };
    });
    a.extra.push(() => torres.forEach(q => { q.h += (q.meta - q.h) * 0.08; q.m.scale.y = q.h; q.m.position.y = q.h / 2; }));
    const p = panel(`<h2>${n.reto}</h2><p class="tenue">Reparte $100 mil al mes. Cada canal se satura. Cuenta tu reparto del último mes.</p>${canales.map((c, i) => `<div class="fila"><span style="color:${COLORES[i]}">■ ${c}</span><b id="v${i}"></b></div><input id="r${i}" type="range" min="0" max="${B}" value="${reparto[i]}" aria-label="${c}">`).join('')}<div id="res"></div>`);
    const lanzar = boton('', () => {
      if (mes >= meses) return;
      mes++;
      const t = total(reparto);
      mejor = t / max;
      torres.forEach((q, i) => q.meta = Math.max(0.2, venta(i, reparto[i]) / 90));
      sonar.moneda();
      p.querySelector('#res').innerHTML = `<p><b>Mes ${mes}: ventas reales $${Math.round(t)} mil</b></p><table><tr><th>Canal</th><th>${trampa >= 0 ? 'Incremental' : 'Ventas'}</th>${trampa >= 0 ? '<th>Reporta</th>' : ''}</tr>${reparto.map((x, i) => `<tr><td>${canales[i]}</td><td>$${Math.round(venta(i, x))} mil</td>${trampa >= 0 ? `<td>$${Math.round(i === trampa ? venta(i, x) + 14 * x : venta(i, x) * 1.1)} mil</td>` : ''}</tr>`).join('')}</table>`;
      if (mes >= meses) {
        const b = boton('Ver resultado ▶', () => fin(mejor >= 0.995 ? 1 : mejor >= 0.98 ? 0.9 : mejor >= 0.95 ? 0.75 : mejor * 0.7, `Tu último reparto logró ${Math.round(mejor * 100)}% de las ventas posibles. Mueve dinero hacia donde el siguiente peso rinde más.`), 'oro');
        b.id = 'sigue'; p.append(b);
        lanzar.disabled = true;
      }
      pintar(); p.scrollTop = p.scrollHeight;
    }, 'oro');
    lanzar.id = 'lanzar';
    const pintar = () => {
      reparto.forEach((x, i) => p.querySelector('#v' + i).textContent = `$${x} mil`);
      lanzar.textContent = mes >= meses ? 'Campaña terminada' : `Lanzar mes ${mes + 1}/${meses} (libre $${B - reparto.reduce((s, x) => s + x, 0)} mil)`;
    };
    canales.forEach((_, i) => p.querySelector('#r' + i).oninput = e => {
      const otros = reparto.reduce((s, x, j) => j === i ? s : s + x, 0);
      reparto[i] = Math.min(+e.target.value, B - otros);
      e.target.value = reparto[i]; pintar();
    });
    p.append(lanzar);
    p.classList.add('abajo');
    pintar();
  },

  // dos tiendas, A y B, con sus compradores: decide cuál gana
  ab(a, fin) {
    const casos = mezclar(['a', 'b', 'no', uno(['a', 'b', 'no']), a.n.srm ? 'srm' : 'no']);
    [vertical() ? -2.8 : -5, vertical() ? 2.8 : 5].forEach((x, k) => {
      M3.puesto(k ? '#4a6cf7' : '#e8434f', escena, x, -7);
      const l = M3.letrero(k ? 'Tienda B' : 'Tienda A', k ? '#2e46b0' : '#a8252f', 2.6); l.position.set(x, 3.8, -7); escena.add(l);
    });
    const lista = casos.map(tipo => {
      const N = azar(8, 20) * 1000, pa = azar(40, 80) / 1000, ee = Math.sqrt(2 * pa * (1 - pa) / N);
      const dif = tipo === 'a' ? -ee * 3.5 : tipo === 'b' ? ee * 3.5 : ee * 0.5 * uno([-1, 1]);
      const na = tipo === 'srm' ? Math.round(N * 1.18) : N + azar(-60, 60);
      const nb = tipo === 'srm' ? Math.round(N * 0.82) : N + azar(-60, 60);
      const ca = Math.round(na * pa), cb = Math.round(nb * (pa + (tipo === 'srm' ? ee * 3 : dif)));
      const x = ca / na, y = cb / nb, m = (ca + cb) / (na + nb);
      const z = (y - x) / Math.sqrt(m * (1 - m) * (1 / na + 1 / nb));
      return {
        texto: '🧪 ¿Qué decides?',
        extra: `<p class="tenue">Prueba terminada según el plan (reparto 50/50).</p><table><tr><th></th><th>Visitas</th><th>Compras</th><th>Conversión</th></tr><tr><td>A</td><td>${na}</td><td>${ca}</td><td>${(x * 100).toFixed(2)}%</td></tr><tr><td>B</td><td>${nb}</td><td>${cb}</td><td>${(y * 100).toFixed(2)}%</td></tr></table>`,
        ops: ['Gana A', 'Gana B', 'Aún no hay evidencia', ...(a.n.srm ? ['La prueba está rota'] : [])],
        bien: tipo === 'srm' ? 3 : Math.abs(z) < 1.96 ? 2 : z > 0 ? 1 : 0,
        porque: tipo === 'srm' ? 'Se planeó 50/50 y los grupos quedaron muy desiguales (sample ratio mismatch).' : `z = ${z.toFixed(2)}. ${Math.abs(z) < 1.96 ? 'Con |z| < 1.96 puede ser puro azar.' : 'Con |z| ≥ 1.96 es significativa al 95%.'}`
      };
    });
    serie(a, lista, (ok, t) => fin(ok / t, `${ok} de ${t} decisiones correctas.`));
  }
};

// puntos: de 0 a 1
function fin(p, i, puntos, detalle) {
  const e = puntos >= 0.99 ? 3 : puntos >= 0.85 ? 2 : puntos >= 0.7 ? 1 : 0;
  const antes = completa(p);
  const mejora = Math.max(0, e - estrellas(p, i));
  if (mejora) { save.est[clave(p, i)] = e; save.monedas += mejora * 30; }
  guardar();
  const a = arena(p, i);
  titulo(e ? '¡Nivel superado!' : 'Casi');
  $('salir').hidden = true;
  mundo.foco = new T.Vector3(0, 0, 3);
  jugador.rotation.y = 0; jugador.position.set(0, 0, 3);
  if (a.cliente) a.cliente.position.set(-2, 0, 2.5);
  if (e) {
    sonar.bien();
    mundo.festejo = a.alegria = 1e9;
    const confeti = Array.from({ length: 120 }, (_, k) => M3.pieza(M3.caja(0.14, 0.14, 0.03), COLORES[k % 6], azar(-50, 50) / 10, azar(20, 90) / 10, azar(-10, 50) / 10, escena, false));
    a.extra.push(dt => confeti.forEach((c, k) => { c.position.y -= dt * (1 + k % 3); c.rotation.x += dt * 4; c.rotation.z += dt * 3; if (c.position.y < 0) c.position.y = 8; }));
  } else sonar.mal();
  const subio = !antes && completa(p);
  const botones = [];
  if (!e) botones.push(['Ver la lección', () => { distrito(p); hablar('🤖 Pix explica', p.niveles[i].lec, [['Intentar de nuevo', () => jugar(p, i), 'oro']]); }]);
  botones.push(['Repetir', () => jugar(p, i)]);
  botones.push([subio ? 'Ir a la plaza' : 'Volver a la calle', () => subio ? plaza(p) : distrito(p), 'oro']);
  const lineas = [`<h2 style="margin:0;color:#d98a00">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</h2>${detalle} ${e ? '' : 'Necesitas 70% para avanzar. ¡Tú puedes!'}`];
  if (subio) lineas.push(`🎓 ¡Terminaste <b>${p.nombre}</b>! ${p === LIC ? 'Se abrió la Maestría.' : p === MAE ? 'Se abrió el Doctorado.' : p === DOC ? 'Se abrieron las 5 especialidades.' : 'Ya eres especialista.'}`);
  hablar(e ? '🤖 Pix' : '🤖 Pix (sin rendirse)', lineas, botones);
}

function repaso() {
  const lista = mezclar(todasLasPreguntas().filter(q => save.errores.includes(q[0]))).slice(0, 6);
  if (!lista.length) { save.errores = []; guardar(); return plaza(); }
  const a = arena(LIC, 0);
  titulo('Repaso');
  $('salir').onclick = () => plaza();
  serie(a, lista.map(dePool), () => plaza());
}

plaza();
requestAnimationFrame(cuadro);
