// El barrio en 3D: formas simples hechas aquí mismo, vistas desde arriba.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAJAS, SILLAS, frase } from './barrio.js';
import { dibuja as dibujaCartel } from './taller.js';
import { COLC } from './encuesta.js';
export const C = { tinta: '#2b2a55', coral: '#ff7d5a', crema: '#fff3dc', menta: '#2fb5a5', mostaza: '#ffc23d', azul: '#4b7bec', rosa: '#f7678f', madera: '#c98a55', pasto: '#a6d977', calle: '#6a6c93', banq: '#f3e4cb', blanco: '#ffffff' };
export const COLOR = { est: C.mostaza, ofi: C.azul, fam: C.rosa };
export const escena = new T.Scene(); escena.background = new T.Color('#9ddc8c');
const cam = new T.OrthographicCamera(-10, 10, 10, -10, -60, 140), DIR = new T.Vector3(1, 1.12, 1).normalize();
export const vista = { x: 0.6, z: 2.6, zoom: 1, mx: 0.6, mz: 2.6, mzoom: 1 };
let render, sol, ancho = 1, alto = 1, dens = 1;
const mat = new T.MeshLambertMaterial({ vertexColors: true });

/* ---------- piezas ---------- */
function tinte(g, c) { const k = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }
class Obra {
  constructor() { this.p = []; }
  pon(g, c, x, y, z, ry = 0, rx = 0, rz = 0) { g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z); this.p.push(tinte(g, c)); return this; }
  caja(w, h, d, c, x, y, z, ry = 0) { return this.pon(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, ry); }
  suave(w, h, d, c, x, y, z, ry = 0, r = 0.07) { return this.pon(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), c, x, y + h / 2, z, ry); }
  cil(r, h, c, x, y, z, r2 = r, n = 18) { return this.pon(new T.CylinderGeometry(r2, r, h, n), c, x, y + h / 2, z); }
  bola(r, c, x, y, z, e = 1) { const g = new T.IcosahedronGeometry(r, 2); g.scale(1, e, 1); return this.pon(g, c, x, y, z); }
  hecha(sombra = true) { const m = new T.Mesh(mergeGeometries(this.p), mat); m.castShadow = sombra; m.receiveShadow = true; return m; }
}
function letrero(w, h, px = 256) { const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t })); return { m, c, x: c.getContext('2d'), t }; }
const F = '"Lilita One",system-ui,sans-serif';
function arbol(o, x, z, e = 1) { o.cil(0.13 * e, 0.8 * e, '#9a6a45', x, 0, z, 0.1 * e, 8); o.bola(0.75 * e, '#5fbf6b', x, 1.45 * e, z); o.bola(0.55 * e, '#78cf74', x + 0.35 * e, 1.95 * e, z - 0.1); o.bola(0.45 * e, '#54b265', x - 0.4 * e, 1.75 * e, z + 0.2); }
function edificio(o, x, z, w, d, h, c, techo) {
  o.caja(w, h, d, c, x, 0, z); o.caja(w + 0.3, 0.28, d + 0.3, techo, x, h, z); o.caja(w - 0.5, 0.06, d - 0.5, '#e9dcc7', x, h + 0.25, z); o.caja(1, 0.7, 0.8, '#c9d2dc', x - w / 4, h + 0.28, z - d / 5); o.cil(0.35, 0.9, '#d98f6b', x + w / 4, h + 0.28, z + d / 6);
  const v = (a, b, y, lado) => { lado ? o.caja(0.06, 1, 0.85, '#fff', a, y, b) && o.caja(0.08, 0.84, 0.7, '#69c3dd', a, y + 0.08, b) : o.caja(0.85, 1, 0.06, '#fff', a, y, b) && o.caja(0.7, 0.84, 0.08, '#69c3dd', a, y + 0.08, b); };
  for (let y = 2.5; y < h - 1.1; y += 1.7) { for (let i = -w / 2 + 1; i <= w / 2 - 0.9; i += 1.55) v(x + i, z + d / 2, y, 0); for (let i = -d / 2 + 1; i <= d / 2 - 0.9; i += 1.55) v(x + w / 2, z + i, y, 1); }
  for (let i = -w / 2 + 1.2; i <= w / 2 - 1; i += 2.4) { o.caja(1.8, 1.4, 0.06, '#8fd8e6', x + i, 0.35, z + d / 2); o.caja(2, 0.12, 0.75, techo, x + i, 1.95, z + d / 2 + 0.35); }
}
/* ---------- el barrio fijo ---------- */
function barrio() {
  const s = new Obra(); s.caja(90, 0.3, 3.4, C.banq, 0, -0.32, 6.9); s.caja(90, 0.3, 3, C.banq, 0, -0.32, 16.4); s.caja(90, 0.2, 6.4, C.calle, 0, -0.36, 11.7); s.caja(90, 0.12, 0.22, '#fff8ea', 0, -0.12, 8.65); s.caja(90, 0.12, 0.22, '#fff8ea', 0, -0.12, 14.85);
  s.caja(34, 0.26, 10.4, '#e7d3b4', 0, -0.3, 0); for (let x = -44; x < 44; x += 2.6) s.caja(1.2, 0.02, 0.14, '#ffe9a8', x, -0.155, 11.7);
  for (let i = 0; i < 7; i++) s.caja(0.5, 0.02, 5.6, '#f7f5f0', -8.6 + i * 0.92 - 2.6, -0.15, 11.7); for (let x = -44; x < 44; x += 2.2) s.caja(0.05, 0.02, 3.4, '#e2cfb0', x, -0.02, 6.9);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) s.caja(2, 0.04, 1.8, (i + j) % 2 ? '#fbe3b8' : '#f3cf97', -5 + i * 2, -0.04, -3.6 + j * 1.8);
  escena.add(s.hecha(false));
  const p = new T.Mesh(new T.PlaneGeometry(160, 160), new T.MeshLambertMaterial({ color: C.pasto })); p.rotation.x = -Math.PI / 2; p.position.y = -0.37; p.receiveShadow = true; escena.add(p);
  const o = new Obra(); edificio(o, -12.2, -0.4, 9, 9, 6.4, '#8fb8f2', '#4a5fa8'); edificio(o, 14.9, -0.8, 9.2, 7.6, 2.3, '#ffd98a', '#ef8f4e'); edificio(o, -23, -1, 9.4, 8, 4.6, '#f6a5b8', '#c9506f'); edificio(o, 24, -1, 9, 9, 6.2, '#9bdcc6', '#2f8f82'); edificio(o, -7, -14, 12, 7, 5, '#ffe3bd', '#d97b54'); edificio(o, 8, -14, 12, 7, 6.4, '#c4b5f0', '#6b57ad'); edificio(o, -14, 23, 9, 7, 2.6, '#ffc7a1', '#c65d49');
  for (const [x, z, e] of [[-7.4, 5.6, 0.8], [7.4, 5.6, 0.8], [15.5, 5.7, 0.9], [8.2, -3.4, 0.85], [8.4, 0.6, 0.7], [-16, 5.7, 0.9], [-5, 18.6, 1.2], [-2, 20.6, 1.35], [-7, 21.5, 1.1], [0.6, 23.5, 1.3], [-3.5, 24, 1], [17, 19, 1.2], [-20, 19.5, 1.1], [0.5, -7.5, 1.2], [-3, -8, 1], [4, -8.2, 1.1], [18, -8, 1.2], [-17.5, -8, 1.2], [22, 22, 1.3], [-24, 25, 1.4]]) arbol(o, x, z, e);
  for (const x of [-10.5, 10.5, 25]) { o.cil(0.06, 3.2, C.tinta, x, 0, 8.1, 0.05, 8); o.suave(0.75, 0.13, 0.26, C.tinta, x, 3.15, 7.85); o.suave(0.5, 0.06, 0.18, '#fff2b8', x, 3.1, 7.8); }
  for (const x of [-4.6, 0.6]) { o.suave(1.7, 0.1, 0.5, C.madera, x - 3, 0.42, 18.2); o.caja(0.1, 0.42, 0.4, C.tinta, x - 3.6, 0, 18.2); o.caja(0.1, 0.42, 0.4, C.tinta, x - 2.4, 0, 18.2); } o.cil(1.5, 0.35, '#e6ded2', -4, -0.35, 21.2, 1.5, 24); o.cil(1.3, 0.1, '#76d2e8', -4, -0.05, 21.2, 1.3, 24); o.cil(0.18, 1, '#e6ded2', -4, 0, 21.2, 0.12);
  escena.add(o.hecha());
}
/* ---------- la cafetería ---------- */
let cartelG, rotulo, tablero, precioT, rivalG; const partes = {};
function local() {
  const o = new Obra(); o.caja(12.5, 2.9, 0.3, C.coral, 0, 0, -4.65); o.caja(0.3, 2.9, 9.3, C.coral, -6.15, 0, 0); o.caja(12.5, 0.9, 0.06, C.crema, 0, 0, -4.48); o.caja(0.06, 0.9, 9, C.crema, -5.98, 0, 0); o.caja(12.7, 0.16, 0.44, C.tinta, 0, 2.9, -4.65); o.caja(0.44, 0.16, 9.5, C.tinta, -6.15, 2.9, 0);
  for (const z of [1.2, 3.1]) { o.caja(0.1, 1.25, 1.4, '#fff', -5.97, 1.2, z); o.caja(0.12, 1.05, 1.2, '#8fdcec', -5.96, 1.3, z); }
  // frente bajo con jardineras y arco de entrada
  for (const [x, w] of [[-3.72, 4.95], [3.72, 4.95]]) { o.caja(w, 0.62, 0.24, C.coral, x, 0, 4.6); o.caja(w + 0.06, 0.1, 0.36, C.tinta, x, 0.62, 4.6); for (let i = -w / 2 + 0.4; i < w / 2 - 0.2; i += 0.55) o.bola(0.2, ['#5fbf6b', '#78cf74', C.rosa][Math.abs(Math.round(i * 7)) % 3], x + i, 0.86, 4.6, 0.8); }
  o.caja(0.24, 0.62, 9.3, C.coral, 6.15, 0, 0); o.caja(0.36, 0.1, 9.4, C.tinta, 6.15, 0.62, 0); for (const x of [-1.15, 1.15]) o.suave(0.24, 2.5, 0.24, C.tinta, x, 0, 4.6); 
  for (let i = 0; i < 8; i++) o.caja(0.34, 0.08, 0.95, i % 2 ? '#fff' : C.menta, -1.19 + i * 0.34, 2.42, 4.95);
  o.caja(1.7, 0.03, 0.9, C.menta, 0, 0, 5.4); escena.add(o.hecha());
  rotulo = letrero(4.6, 1.15); rotulo.m.position.set(-0.4, 3.75, -4.4); escena.add(rotulo.m); const mr = new Obra(); mr.suave(4.95, 1.5, 0.2, C.tinta, -0.4, 3, -4.56, 0, 0.09); escena.add(mr.hecha());
  tablero = letrero(2.5, 0.72); tablero.m.position.set(0, 2.94, 4.72); escena.add(tablero.m); const mt = new Obra(); mt.suave(2.72, 0.92, 0.12, C.tinta, 0, 2.48, 4.63, 0, 0.05); escena.add(mt.hecha());
  precioT = letrero(1, 1.25); precioT.m.position.set(2.15, 0.78, 5.62); precioT.m.rotation.x = -0.2; escena.add(precioT.m); const mp = new Obra(); mp.pon(new RoundedBoxGeometry(1.15, 1.4, 0.07, 2, 0.03), C.madera, 2.15, 0.75, 5.56, 0, -0.2); mp.pon(new RoundedBoxGeometry(1.15, 1.4, 0.07, 2, 0.03), C.madera, 2.15, 0.75, 5.22, 0, 0.2); escena.add(mp.hecha());
}
const mesa = (o, x, z, c) => { o.cil(0.06, 0.62, C.tinta, x, 0, z, 0.06, 10); o.cil(0.3, 0.05, C.tinta, x, 0, z, 0.3); o.cil(0.46, 0.08, c, x, 0.62, z); };
const silla = (o, x, z, g, c) => { const s = Math.sin(g), k = Math.cos(g); o.cil(0.24, 0.1, c, x, 0.36, z); o.cil(0.05, 0.36, C.tinta, x, 0, z, 0.05, 8); o.suave(0.42, 0.42, 0.08, c, x - s * 0.24, 0.46, z - k * 0.24, g); };
const HACER = {
  barra(o, e) {
    o.suave(9, 0.95, 0.85, C.menta, 0.5, 0, -0.35, 0, 0.08); o.suave(9.2, 0.1, 1.02, '#f0c48e', 0.5, 0.95, -0.35, 0, 0.04); for (let i = 0; i < 15; i++) o.caja(0.05, 0.7, 0.03, '#26978a', -3.7 + i * 0.6, 0.12, 0.08);
    o.suave(9.6, 0.92, 0.75, C.crema, -0.4, 0, -4, 0, 0.05); o.suave(9.7, 0.08, 0.82, C.madera, -0.4, 0.92, -4, 0, 0.03); const n = Math.min(4, 1 + Math.floor(e.barra / 3));
    for (let i = 0; i < n; i++) { const x = -3.6 + i * 1.9, c = [C.rosa, C.mostaza, C.azul, C.coral][i]; o.suave(1.15, 0.62, 0.58, c, x, 1.02, -4, 0, 0.1); o.suave(1.2, 0.12, 0.64, '#eef1f6', x, 1.62, -4, 0, 0.04); o.caja(0.85, 0.05, 0.3, '#3b3a63', x, 1.02, -3.66); for (const d of [-0.28, 0.28]) { o.cil(0.07, 0.14, '#cfd5df', x + d, 1.3, -3.66); o.cil(0.06, 0.12, '#fff', x + d, 1.07, -3.62, 0.08, 10); } for (let k = 0; k < 3; k++) o.cil(0.06, 0.1, '#fff', x - 0.3 + k * 0.28, 1.74, -4, 0.075, 10); }
    if (e.barra > 4) { o.cil(0.16, 0.34, '#7b4b34', 3.75, 1, -4, 0.2); o.cil(0.18, 0.05, C.tinta, 3.75, 1.34, -4); } if (e.barra > 7) for (let i = 0; i < 5; i++) o.cil(0.1, 0.3, [C.menta, C.mostaza, C.rosa, C.azul, C.coral][i], -4.9 + i * 0.05, 1.9 + 0 * i, -4.3 + i * 0.01);
  },
  cajas(o, e) { for (let i = 0; i < Math.max(1, e.cajas); i++) { const x = CAJAS[i]; o.suave(0.46, 0.1, 0.36, C.tinta, x + 0.42, 1.05, -0.35, 0, 0.03); o.pon(new RoundedBoxGeometry(0.44, 0.34, 0.05, 2, 0.02), '#7fe0ee', x + 0.42, 1.3, -0.42, Math.PI, -0.3); o.cil(0.035, 0.5, C.tinta, x - 0.52, 1.05, -0.05, 0.035, 8); o.suave(0.34, 0.26, 0.05, [C.coral, C.mostaza, C.azul, C.rosa][i], x - 0.52, 1.5, -0.05, 0, 0.02); } },
  pan(o, e) { if (!e.pan) return; o.suave(1.3, 0.7, 1.9, C.crema, 5.3, 0, -2.4, 0, 0.06); for (let f = 0; f < Math.min(3, 1 + Math.floor(e.pan / 2)); f++) { o.suave(1.2, 0.05, 1.8, '#fff', 5.3, 0.72 + f * 0.42, -2.4, 0, 0.02); for (let i = 0; i < 8; i++) { const x = 5.0 + (i % 2) * 0.5, z = -3.05 + Math.floor(i / 2) * 0.42, c = ['#e8a15b', '#f3bd77', C.rosa, '#a8653d'][(i + f) % 4]; (i + f) % 3 ? o.bola(0.15, c, x, 0.87 + f * 0.42, z, 0.7) : o.pon(new T.TorusGeometry(0.11, 0.06, 8, 14), c, x, 0.85 + f * 0.42, z, 0, Math.PI / 2); } } o.suave(1.3, 0.1, 1.9, C.rosa, 5.3, 0.72 + Math.min(3, 1 + Math.floor(e.pan / 2)) * 0.42, -2.4, 0, 0.04); },
  grano(o, e) { if (!e.grano) return; for (let f = 0; f < 3; f++) { o.suave(0.5, 0.07, 3.2, C.madera, -5.68, 0.5 + f * 0.75, -2.1, 0, 0.02); for (let i = 0; i < Math.min(7, 3 + e.grano); i++) o.suave(0.26, 0.46, 0.3, [C.mostaza, C.menta, C.coral, C.azul][(i + f) % 4], -5.68, 0.57 + f * 0.75, -3.4 + i * 0.42, 0, 0.05); } },
  mesas(o, e) { const n = 4 + e.mesas * 2; for (let i = 0; i < n; i++) { const [x, z, g] = SILLAS[i]; silla(o, x, z, g, i < 8 ? C.menta : C.mostaza); if (!(i % 2)) { const [a, b] = SILLAS[i + 1]; mesa(o, (x + a) / 2, (z + b) / 2, i < 8 ? C.crema : '#fff'); if (i >= 8) { o.cil(0.04, 2, C.tinta, (x + a) / 2, 0.6, (z + b) / 2, 0.04, 8); o.pon(new T.ConeGeometry(1.05, 0.5, 8), i % 4 ? C.coral : C.menta, (x + a) / 2, 2.6, (z + b) / 2); } } } },
  tarjeta(o, e) { if (!e.tarjeta) return; o.suave(0.06, 1.1, 0.8, C.tinta, -5.95, 1.35, -0.15, 0, 0.02); o.suave(0.05, 0.95, 0.66, '#fff', -5.91, 1.42, -0.15, 0, 0.02); for (let i = 0; i < 6; i++) o.pon(new T.CylinderGeometry(0.08, 0.08, 0.03, 12), i < 5 ? C.rosa : C.mostaza, -5.87, 1.6 + Math.floor(i / 2) * 0.27, -0.3 + (i % 2) * 0.3, 0, 0, Math.PI / 2); }
};
function dibujaLetras(e) {
  let { x, c, t } = rotulo; x.fillStyle = e.letrero ? C.mostaza : '#b8b4a6'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = C.tinta; x.font = `190px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SERENO', c.width / 2 + 10, c.height / 2 + 10); if (e.letrero > 3) { x.fillStyle = '#fff'; for (let i = 0; i < 15; i++) for (const y of [22, c.height - 22]) { x.beginPath(); x.arc(45 + i * (c.width - 90) / 14, y, 11, 0, 7); x.fill(); } } t.needsUpdate = true;
  ({ x, c, t } = tablero); x.fillStyle = C.crema; x.fillRect(0, 0, c.width, c.height); x.fillStyle = C.tinta; x.textAlign = 'center'; x.textBaseline = 'middle'; const m = e.msj ? frase(e, e.msj) : e.prueba && !e.prueba.fin ? '¿A o B?' : 'Café'; let q = 96; do x.font = `${q -= 4}px ${F}`; while (x.measureText(m).width > c.width - 50); x.fillText(m, c.width / 2, c.height / 2 + 4); t.needsUpdate = true;
  ({ x, c, t } = precioT); x.fillStyle = '#3a3c5e'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `56px ${F}`; x.fillText('Café', c.width / 2, 96); x.fillStyle = C.mostaza; x.font = `104px ${F}`; x.fillText('$' + e.precio, c.width / 2, 220); t.needsUpdate = true;
}
let hecho = {};
// vuelve a armar solo lo que cambió de nivel; devuelve qué cambió para animarlo
export function actualiza(e) {
  const nuevos = []; for (const k in HACER) { const n = k === 'cajas' ? Math.max(1, e.cajas) : e[k]; if (hecho[k] === n) continue; const primera = hecho[k] === undefined; hecho[k] = n; if (partes[k]) { escena.remove(partes[k]); partes[k].geometry.dispose(); partes[k] = null; } const o = new Obra(); HACER[k](o, e); if (o.p.length) { partes[k] = o.hecha(); escena.add(partes[k]); if (!primera) { partes[k].userData.brinca = 1; nuevos.push(k); } } }
  const l = [e.letrero, e.msj && frase(e, e.msj), e.precio, e.prueba && !e.prueba.fin].join(); if (hecho.l !== l) { if (hecho.l) rotulo.m.userData.brinca = 1; hecho.l = l; dibujaLetras(e); }
  const pu = e.arte?.cartel.puesto; if (hecho.cartel !== (pu?.s || 0)) { hecho.cartel = pu?.s || 0; if (!cartelG) { cartelG = letrero(1.8, 2.4, 200); cartelG.g = new T.Group(); const o = new Obra(); o.suave(2.04, 2.64, 0.14, C.tinta, 0, 0.62, -0.09, 0, 0.05); for (const q of [-0.75, 0.75]) o.cil(0.06, 0.7, C.tinta, q, 0, -0.09, 0.06, 8); cartelG.m.position.set(0, 1.94, 0); cartelG.g.add(o.hecha(), cartelG.m); cartelG.g.position.set(9.1, 0, 5.75); cartelG.g.rotation.y = 0.12; escena.add(cartelG.g); } cartelG.g.visible = !!pu; if (pu) { dibujaCartel(cartelG.x, cartelG.c.width, cartelG.c.height, pu, pu.txt); cartelG.t.needsUpdate = true; cartelG.g.userData.brinca = 1; } }
  if (!!e.rival !== !!rivalG) { if (e.rival) { rivalG = new T.Group(); const o = new Obra(); edificio(o, 8.5, 21.5, 9, 6, 2.4, '#8d93a8', '#d8343f'); const r = letrero(4.4, 1); r.x.fillStyle = '#d8343f'; r.x.fillRect(0, 0, r.c.width, r.c.height); r.x.fillStyle = '#fff'; r.x.font = `128px ${F}`; r.x.textAlign = 'center'; r.x.textBaseline = 'middle'; r.x.fillText('CAFÉ A $20', r.c.width / 2, r.c.height / 2 + 6); r.m.position.set(8.5, 3.4, 24.4); r.m.rotation.set(-0.35, 0, 0); rivalG.add(o.hecha(), r.m); rivalG.userData.brinca = 1; escena.add(rivalG); } else { escena.remove(rivalG); rivalG = null; } }
  return nuevos;
}
/* ---------- gente: una sola malla por parte del cuerpo ---------- */
const MAX = 150, PIEL = ['#f6c9a3', '#e0a276', '#b9774c', '#8a5534', '#fbdcc0'], PELO = ['#3a2a2a', '#6a4327', '#1f1d2e', '#c98945', '#a9442f', '#d9d3cb'], ROPA = { est: ['#ffc23d', '#ffd873', '#f7a531'], ofi: ['#4b7bec', '#6a9bf5', '#3f5fc4'], fam: ['#f7678f', '#ff91ab', '#e2557f'] }, cuerpo = {};
const M = new T.Matrix4(), base = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), v = new T.Vector3(), uno = new T.Vector3(1, 1, 1), col = new T.Color();
function multitud() {
  const l = c => new T.MeshLambertMaterial({ color: c || '#fff' }), nueva = (n, g, m = l()) => { const i = new T.InstancedMesh(g, m, MAX); i.castShadow = true; i.receiveShadow = false; i.frustumCulled = false; i.count = 0; i.setColorAt(0, col.set('#fff')); escena.add(i); cuerpo[n] = i; };
  nueva('torso', new T.CapsuleGeometry(0.235, 0.3, 5, 14)); nueva('cabeza', new T.SphereGeometry(0.25, 18, 14)); const pelo = new T.SphereGeometry(0.272, 18, 12, 0, 6.29, 0, 1.75); nueva('pelo', pelo.rotateX(-0.5)); nueva('pierna', new T.CapsuleGeometry(0.085, 0.24, 3, 8).translate(0, -0.16, 0)); nueva('brazo', new T.CapsuleGeometry(0.065, 0.28, 3, 8).translate(0, -0.17, 0)); const oj = new T.SphereGeometry(0.03, 8, 6); nueva('ojos', mergeGeometries([oj.clone().translate(-0.085, 0.01, 0.235), oj.clone().translate(0.085, 0.01, 0.235)]), l('#2b2a3a'));
  nueva('mochila', new RoundedBoxGeometry(0.3, 0.38, 0.16, 2, 0.06)); nueva('maletin', new RoundedBoxGeometry(0.08, 0.24, 0.32, 2, 0.03), l('#6b4632')); nueva('sombrero', mergeGeometries([new T.CylinderGeometry(0.4, 0.4, 0.04, 20), new T.CylinderGeometry(0.2, 0.25, 0.2, 18).translate(0, 0.1, 0)]), l('#fff1c9')); nueva('vaso', mergeGeometries([new T.CylinderGeometry(0.075, 0.055, 0.17, 12), new T.CylinderGeometry(0.082, 0.082, 0.03, 12).translate(0, 0.09, 0)]), l('#fff'));
  const c = new T.Shape(); c.moveTo(0, -0.16); c.bezierCurveTo(-0.28, 0.04, -0.13, 0.24, 0, 0.1); c.bezierCurveTo(0.13, 0.24, 0.28, 0.04, 0, -0.16); nueva('corazon', new T.ExtrudeGeometry(c, { depth: 0.07, bevelEnabled: false }), new T.MeshBasicMaterial({ color: '#ff3f6e' })); nueva('mandil', new RoundedBoxGeometry(0.36, 0.42, 0.05, 2, 0.02), l('#fff')); nueva('bandera', new RoundedBoxGeometry(0.3, 0.2, 0.05, 2, 0.02).translate(0.15, 0, 0)); nueva('asta', new T.CylinderGeometry(0.018, 0.018, 0.42, 6), l('#2b2a55')); nueva('ficha', new T.CylinderGeometry(0.13, 0.13, 0.05, 18)); nueva('enojo', new T.OctahedronGeometry(0.11), new T.MeshBasicMaterial({ color: '#e23b3b' }));
}
const mete = (n, x, y, z, rx = 0, ry = 0, rz = 0, c, e = 1) => { const i = cuerpo[n], k = i.count; if (k >= MAX) return; M.compose(v.set(x, y, z), q.setFromEuler(eu.set(rx, ry, rz)), uno.set(e, e, e)).premultiply(base); i.setMatrixAt(k, M); i.setColorAt(k, col.set(c || '#fff')); i.count++; };
const el = (a, t) => a[Math.floor(t * 997) % a.length];
function persona(p, t) {
  const a = p.anda ? Math.sin(t * 10.5 + p.fase) : 0, br = p.anda ? Math.abs(Math.cos(t * 10.5 + p.fase)) * 0.05 : Math.sin(t * 2 + p.fase) * 0.008, s = p.sentado ? -0.2 : 0, h = (0.94 + (p.tono * 7 % 1) * 0.14) * (p.esc || 1); base.compose(v.set(p.x, br + s, p.z), q.setFromEuler(eu.set(0, p.giro, 0)), uno.set(h, h, h)); uno.set(1, 1, 1);
  const piel = p.eq ? p.eq[0] : el(PIEL, p.tono), ropa = p.eq ? p.eq[2] : p.barista ? C.tinta : el(ROPA[p.s], p.tono + 0.3), pelo = p.eq ? p.eq[1] : el(PELO, p.tono + 0.61);
  mete('torso', 0, 0.68, 0, 0, 0, 0, ropa); mete('cabeza', 0, 1.24, 0, 0, 0, a * 0.03, piel); mete('pelo', 0, 1.275, -0.02, 0, 0, a * 0.03, pelo); mete('ojos', 0, 1.24, 0);
  if (p.sentado) { mete('pierna', 0.1, 0.55, 0.05, -1.5, 0, 0, '#454673'); mete('pierna', -0.1, 0.55, 0.05, -1.5, 0, 0, '#454673'); } else { mete('pierna', 0.1, 0.42, 0, a * 0.75, 0, 0, '#454673'); mete('pierna', -0.1, 0.42, 0, -a * 0.75, 0, 0, '#454673'); }
  const lleva = p.compro || p.barista || p.eq; mete('brazo', 0.27, 0.86, 0, lleva ? -1.1 + a * 0.1 + (p.habla ? Math.sin(t * 7) * 0.35 - 0.3 : 0) : -a * 0.7, 0, 0.18, ropa); mete('brazo', -0.27, 0.86, 0, p.barista ? -1.1 + Math.sin(t * 9 + p.fase) * 0.3 * p.ocupa : a * 0.7, 0, -0.18, ropa);
  if (p.eq) { for (let i = 0; i < p.fichas; i++) mete('ficha', -0.05, 1.01 + i * 0.06, 0.72, 0, 0, 0, C.mostaza); return; }
  if (p.compro) mete('vaso', 0.27, 0.86, 0.33, 0, 0, 0, p.compro.beb || C.crema, p.compro.beb ? 1.7 : 1);
  if (p.barista) { mete('mandil', 0, 0.62, 0.225, 0, 0, 0, p.color); mete('sombrero', 0, 1.44, 0, 0.1, 0, 0, p.color, 0.72); } else if (p.s === 'est') mete('mochila', 0, 0.76, -0.27, 0, 0, 0, el(['#2fb5a5', '#ff7d5a', '#7a6be0'], p.tono)); else if (p.s === 'ofi') mete('maletin', -0.34, 0.45, 0.02); else mete('sombrero', 0, 1.44, -0.02);
  if (p.canal && !p.nuevoLeal && COLC[p.canal]) { const g = Math.PI / 4 - p.giro; mete('asta', 0, 1.76, 0); mete('bandera', 0, 1.9, 0, 0, g, 0, COLC[p.canal], 1.25); }
  if (p.leal || p.nuevoLeal) mete('corazon', 0, 1.82 + Math.sin(t * 3 + p.fase) * 0.05, 0, 0, Math.PI / 4 - p.giro, 0); if (p.enojo > 0) mete('enojo', 0, 1.85, 0, 0, t * 4, 0);
}
const baristas = CAJAS.map((x, i) => ({ barista: 1, x: x + 0.1, z: -1.35, giro: 0, tono: [0.13, 0.47, 0.82, 0.29][i], fase: i * 2, color: [C.coral, C.mostaza, C.menta, C.rosa][i], ocupa: 0, anda: 0, s: 'est' }));
/* ---------- coches ---------- */
const coches = [];
function autos() {
  const hace = (c, tipo) => { const o = new Obra(), L = tipo === 2 ? 3.4 : 2.7; o.suave(L, 0.5, 1.25, c, 0, 0.22, 0, 0, 0.16); if (tipo === 1) { o.suave(0.95, 0.5, 1.1, c, 0.35, 0.68, 0, 0, 0.12); o.caja(1.05, 0.28, 1.02, '#9fe3ee', 0.35, 0.76, 0); } else if (tipo === 2) { o.suave(2.1, 1, 1.2, '#fff', -0.5, 0.6, 0, 0, 0.1); o.suave(0.8, 0.6, 1.15, c, 1.05, 0.62, 0, 0, 0.12); o.caja(0.5, 0.3, 1.18, '#9fe3ee', 1.2, 0.85, 0); } else { o.suave(1.5, 0.48, 1.08, c, -0.1, 0.68, 0, 0, 0.16); o.caja(1.56, 0.26, 0.92, '#9fe3ee', -0.1, 0.76, 0); o.caja(1.2, 0.26, 1.12, '#9fe3ee', -0.1, 0.76, 0); } for (const x of [-L / 2 + 0.55, L / 2 - 0.55]) for (const z of [-0.6, 0.6]) o.pon(new T.CylinderGeometry(0.25, 0.25, 0.16, 14), '#2f2f48', x, 0.22, z, 0, Math.PI / 2); o.caja(0.05, 0.14, 0.24, '#fff6c4', L / 2, 0.42, 0.4); o.caja(0.05, 0.14, 0.24, '#fff6c4', L / 2, 0.42, -0.4); return o.hecha(); };
  [[C.rosa, 0], [C.azul, 1], ['#7a6be0', 0], [C.mostaza, 2], [C.menta, 0], ['#f4f4f8', 1], [C.coral, 2], ['#57b86b', 0]].forEach(([c, t], i) => { const m = hace(c, t), d = i % 2 ? 1 : -1; m.position.set(-34 + i * 9.5, -0.2, d > 0 ? 13.2 : 10.1); if (d < 0) m.rotation.y = Math.PI; coches.push({ m, d, v: 4.4 + (i % 3) * 0.5, a: 0 }); escena.add(m); });
}
function mueveAutos(dt) { for (const c of coches) { let v = c.v; for (const o of coches) if (o !== c && o.d === c.d) { const g = (o.m.position.x - c.m.position.x) * c.d; if (g > 0 && g < 4.6) v = Math.min(v, o.a * 0.9); } c.a += (v - c.a) * Math.min(1, dt * 3); c.m.position.x += c.d * c.a * dt; if (c.m.position.x * c.d > 40) c.m.position.x = -40 * c.d; } }

/* ---------- cámara y dibujo ---------- */
const TELE = matchMedia('(pointer:coarse)').matches; export const memoria = () => ({ ...render.info.memory });
export function medir(w, h) { ancho = w; alto = h; render.setPixelRatio(Math.min(devicePixelRatio, TELE ? 1.75 : 2) * dens); render.setSize(w, h, false); }
const der = new T.Vector3(1, 0, -1).normalize(), fre = new T.Vector3(1, 0, 1).normalize();
// En la junta y en la ciudad la cámara encuadra una maqueta dentro del hueco que deja libre el panel
let foco = null, hueco = [0, 0, 1, 1];
export const libre = (...a) => { hueco = a; }, miraZona = k => { if (foco) foco.z0 = k; }, enfocado = () => foco?.k || null;
function encuadra(dt) {
  if (foco) { const [x, y, a, b] = hueco, u = Math.max((foco.aw || foco.w) / a, (foco.ah || foco.h) / b), cx = (x + a / 2) * u, cy = (y + b / 2) * u; Object.assign(cam, { left: -cx, right: ancho * u - cx, top: cy, bottom: cy - alto * u }); const k = 1 - Math.exp(-dt * 9), d = foco.z0 ? CEN[foco.z0] : null; for (const [n, v] of [['ax', d ? foco.x + d[0] : foco.x], ['az', d ? d[1] : foco.z], ['aw', d ? 13.5 : foco.w], ['ah', d ? 11 : foco.h]]) foco[n] = foco[n] === undefined ? v : foco[n] + (v - foco[n]) * k;
    cam.position.set(foco.ax, foco.y, foco.az).addScaledVector(DIR, 40); cam.lookAt(foco.ax, foco.y, foco.az); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return; }
  const k = 1 - Math.exp(-dt * 12); vista.x += (vista.mx - vista.x) * k; vista.z += (vista.mz - vista.z) * k; vista.zoom += (vista.mzoom - vista.zoom) * k; const h = Math.max(ancho / alto < 1 ? 11.2 : 8, 7.4 * alto / ancho) / vista.zoom, a = h * ancho / alto; Object.assign(cam, { left: -a, right: a, top: h, bottom: -h }); cam.position.set(vista.x, 0, vista.z).addScaledVector(DIR, 40); cam.lookAt(vista.x, 0, vista.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); vista.h = h;
}
export function arrastra(dx, dy) { if (foco) return; const k = 2 * vista.h / alto; vista.mx -= der.x * dx * k + fre.x * dy * k * 1.75; vista.mz -= der.z * dx * k + fre.z * dy * k * 1.75; vista.mx = Math.max(-13, Math.min(13, vista.mx)); vista.mz = Math.max(-9, Math.min(18, vista.mz)); }
export const acerca = f => { vista.mzoom = Math.max(0.6, Math.min(2.6, vista.mzoom * f)); };
export function aPantalla(x, y, z) { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * ancho, (1 - v.y) / 2 * alto]; }
const rayo = new T.Raycaster(), piso = new T.Plane(new T.Vector3(0, 1, 0), -0.6);
export function aPiso(px, py) { rayo.setFromCamera(new T.Vector2(px / ancho * 2 - 1, 1 - py / alto * 2), cam); const r = rayo.ray.intersectPlane(piso, new T.Vector3()); return r ? [r.x, r.z] : [99, 99]; }
/* ---------- maquetas: sala de juntas y ciudad ---------- */
const XJ = 200, XC = -200, PUESTO = { ines: 2.75, kenji: 3.5, rodrigo: 4.35, amara: 5.1 }; let sala, ciudad, tren; const tiendas = {};
const enPuesto = k => { const a = PUESTO[k]; return [XJ + Math.cos(a) * 2.05, Math.sin(a) * 2.05, -Math.PI / 2 - a]; };
export const cabezaDe = k => { const [x, z] = enPuesto(k); return aPantalla(x, 1.75, z); };
function haceSala() {
  const o = new Obra(); o.caja(9, 0.3, 9, C.tinta, XJ, -0.36, 0); for (let i = 0; i < 9; i++) o.caja(0.94, 0.06, 8.8, i % 2 ? '#d9a066' : '#e2ad74', XJ - 3.92 + i * 0.98, -0.06, 0);
  o.caja(9, 3.3, 0.24, '#5b7fd9', XJ, 0, -4.4); o.caja(0.24, 3.3, 9, '#6d8fe3', XJ - 4.4, 0, 0); o.caja(9.1, 0.14, 0.4, C.tinta, XJ, 3.3, -4.4); o.caja(0.4, 0.14, 9.1, C.tinta, XJ - 4.4, 3.3, 0); o.caja(8.8, 0.3, 0.08, '#fff', XJ, 0, -4.26); o.caja(0.08, 0.3, 8.8, '#fff', XJ - 4.26, 0, 0);
  for (const z of [-1.7, 1.9]) { o.caja(0.1, 1.7, 2.2, '#fff', XJ - 4.27, 1.1, z); o.caja(0.12, 1.5, 0.95, '#aee9f5', XJ - 4.25, 1.2, z - 0.52); o.caja(0.12, 1.5, 0.95, '#aee9f5', XJ - 4.25, 1.2, z + 0.52); }
  o.suave(4.1, 2, 0.1, C.tinta, XJ + 0.9, 0.95, -4.22, 0, 0.05); o.caja(3.9, 1.8, 0.04, '#fff', XJ + 0.9, 1.05, -4.17);
  for (const [w, h, c, x, y] of [[0.42, 0.5, C.menta, -0.6, 1.3], [0.42, 0.8, C.mostaza, -0.05, 1.3], [0.42, 1.15, C.coral, 0.5, 1.3], [1, 0.1, '#9aa3bf', 1.8, 2.3], [1.2, 0.1, '#9aa3bf', 1.9, 2], [0.8, 0.1, '#9aa3bf', 1.7, 1.7]]) o.caja(w, h, 0.03, c, XJ + x, y, -4.14);
  o.pon(new T.CylinderGeometry(1.75, 1.75, 0.03, 40), '#f7678f', XJ, 0.02, 0).pon(new T.CylinderGeometry(2.9, 2.9, 0.02, 48), '#fbd3dc', XJ, 0.01, 0); o.cil(0.25, 0.75, C.tinta, XJ, 0, 0, 0.18); o.cil(1.45, 0.13, '#f0c48e', XJ, 0.75, 0, 1.45, 40); o.cil(1.47, 0.05, C.madera, XJ, 0.74, 0, 1.47, 40);
  for (const k in PUESTO) { const [x, z, g] = enPuesto(k); silla(o, x, z, g, C.crema); } silla(o, XJ + 1.45, 1.45, Math.PI * 1.25, C.coral);
  o.suave(0.6, 0.03, 0.42, '#cfd5df', XJ + 0.55, 0.89, 0.5, Math.PI / 4, 0.01); o.pon(new RoundedBoxGeometry(0.6, 0.4, 0.03, 2, 0.01), '#cfd5df', XJ + 0.42, 1.08, 0.37, Math.PI / 4, -0.25); for (const [x, z, c] of [[0.9, -0.15, '#fff'], [-0.25, 0.85, C.menta], [0.1, -0.35, C.rosa]]) o.cil(0.07, 0.14, c, XJ + x, 0.88, z, 0.085, 12); o.caja(0.5, 0.015, 0.36, '#fff', XJ - 0.15, 0.89, 0.2, 0.4);
  o.cil(0.3, 0.5, C.coral, XJ - 3.6, 0, -3.6, 0.38); for (let i = 0; i < 7; i++) o.bola(0.36, ['#5fbf6b', '#78cf74', '#54b265'][i % 3], XJ - 3.6 + Math.cos(i * 0.9) * 0.3, 0.85 + (i % 3) * 0.32, -3.6 + Math.sin(i * 0.9) * 0.3, 1.1); o.suave(0.9, 1.5, 0.5, C.madera, XJ + 3.8, 0, -3.95, 0, 0.04); for (let i = 0; i < 6; i++) o.caja(0.1, 0.36, 0.3, [C.coral, C.mostaza, C.menta][i % 3], XJ + 3.5 + i * 0.12, 1.5, -3.95);
  return o.hecha();
}
const CEN = { fin: [-6, -6], uni: [6, -6], tren: [-6, 6], jar: [6, 6] };
function haceCiudad() {
  const o = new Obra(), g = new T.Group(); o.caja(26, 0.5, 26, '#7fbf66', XC, -0.75, 0); o.caja(25.6, 0.1, 25.6, C.calle, XC, -0.27, 0); for (let i = -11; i < 12; i += 2.2) { if (Math.abs(i) < 2) continue; o.caja(1, 0.02, 0.14, '#ffe9a8', XC + i, -0.17, 0); o.caja(0.14, 0.02, 1, '#ffe9a8', XC, -0.17, i); }
  for (const k in CEN) { const [x, z] = CEN[k]; o.suave(10, 0.24, 10, C.banq, XC + x, -0.2, z, 0, 0.1); o.caja(8, 0.04, 8, { fin: '#dfe3ee', uni: '#a9dd86', tren: '#ddd0bd', jar: '#9ed979' }[k], XC + x, 0.03, z); }
  const X = XC; const torre = (x, z, w, h, c, c2) => { o.caja(w, h, w, c, X + x, 0, z); for (let y = 0.7; y < h - 0.5; y += 0.8) { o.caja(w - 0.4, 0.42, 0.05, c2, X + x, y, z + w / 2); o.caja(0.05, 0.42, w - 0.4, c2, X + x + w / 2, y, z); } o.caja(w + 0.12, 0.14, w + 0.12, C.tinta, X + x, h, z); };
  torre(-8.2, -8.2, 2.6, 7.4, '#6d8fe3', '#c5ecf7'); torre(-4.4, -8.6, 2.1, 5.4, '#2fb5a5', '#c9f3e8'); torre(-8.7, -4.4, 2.1, 4.6, '#8b7be0', '#d9d2ff'); o.cil(0.05, 1.6, '#d8343f', X - 8.2, 7.4, -8.2, 0.03, 6);
  o.caja(5.6, 2, 2.4, '#ffe0b0', X + 5.6, 0, -8.6); o.caja(5.9, 0.2, 2.7, '#c65d49', X + 5.6, 2, -8.6); for (let i = 0; i < 6; i++) o.cil(0.13, 1.8, '#fff', X + 3.4 + i * 0.88, 0.1, -7.1, 0.13, 10); o.caja(5.2, 0.24, 0.9, '#fff', X + 5.6, 1.9, -7.1); o.cil(1, 0.5, '#ffe0b0', X + 5.6, 2.2, -8.6, 1, 20); o.pon(new T.SphereGeometry(1, 20, 10, 0, 6.29, 0, 1.57), C.coral, X + 5.6, 2.7, -8.6); torre(9.3, -4.6, 1.8, 2.8, '#f7a531', '#fff1c9');
  for (const [x, z, c] of [[3.6, 3.6, C.rosa], [6.6, 3.4, C.mostaza], [9.4, 4, C.azul], [3.4, 7, C.menta]]) { o.caja(1.7, 1.2, 1.6, '#fff8ea', X + x, 0, z); o.pon(new T.ConeGeometry(1.45, 1, 4), c, X + x, 1.7, z, Math.PI / 4); o.caja(0.36, 0.7, 0.05, '#8a5534', X + x, 0, z + 0.8); }
  for (const [x, z, e] of [[8, 6.4, 0.8], [9.6, 7.6, 0.9], [5, 5.2, 0.65], [9.7, 9.6, 0.8], [3, 9.4, 0.7], [2.8, -3.4, 0.6], [9.6, -9.6, 0.8], [2.6, -9.6, 0.7], [3.8, -4.6, 0.55], [-2.6, -5.6, 0.55], [-3, 9.6, 0.7], [-9.6, 9.6, 0.7]]) arbol(o, X + x, z, e);
  o.caja(9.6, 0.05, 1.3, '#8f7f6d', X - 6, 0.06, 2.7); for (const z of [2.35, 3.05]) o.caja(9.6, 0.06, 0.08, '#dfe3ee', X - 6, 0.1, z); for (let i = 0; i < 12; i++) o.caja(0.16, 0.04, 1.1, '#6b4632', X - 10.4 + i * 0.8, 0.08, 2.7); o.caja(7, 0.35, 1.5, '#fff3dc', X - 6, 0.05, 4.4); o.caja(3.2, 1.7, 1.6, '#e0745a', X - 8.6, 0, 6.4); o.caja(3.5, 0.2, 1.9, C.tinta, X - 8.6, 1.7, 6.4); o.caja(0.8, 3, 0.8, '#e0745a', X - 9.6, 0, 6.4); o.pon(new T.ConeGeometry(0.75, 0.8, 4), C.tinta, X - 9.6, 3.4, 6.4, Math.PI / 4); for (const x of [-9, -6, -3]) o.cil(0.06, 1.3, C.tinta, X + x, 0.4, 4.7, 0.06, 6); o.caja(7, 0.1, 1.2, C.menta, X - 6, 1.7, 4.6);
  o.cil(1.5, 0.2, '#e6ded2', X, -0.2, 0, 1.4, 28); tienda(o, X, 0, 1, 0.85); g.add(o.hecha()); const t = new Obra(); for (let i = 0; i < 3; i++) { t.suave(2.1, 0.85, 0.85, i ? '#fff' : C.coral, i * -2.25, 0.2, 0, 0, 0.12); t.caja(1.7, 0.3, 0.88, '#69c3dd', i * -2.25, 0.62, 0); t.caja(2, 0.12, 0.9, C.coral, i * -2.25, 0.3, 0); } tren = t.hecha(); tren.position.set(X - 6, 0.08, 2.7); g.add(tren); return g;
}
function tienda(o, x, z, niv, e = 1) { const w = (1.7 + niv * 0.42) * e, h = (1.1 + niv * 0.24) * e; o.caja(w, h, w, C.coral, x, 0, z); o.caja(w + 0.14, 0.12, w + 0.14, C.tinta, x, h, z); o.caja(w * 0.7, h * 0.5, 0.05, '#bff0f7', x, 0.25, z + w / 2); o.caja(0.05, h * 0.5, w * 0.7, '#bff0f7', x + w / 2, 0.25, z); const n = 6; for (let i = 0; i < n; i++) { const c = i % 2 ? '#fff' : C.menta, q = -w / 2 + w / n * (i + 0.5); o.caja(w / n, 0.07, 0.4, c, x + q, h * 0.72, z + w / 2 + 0.2); o.caja(0.4, 0.07, w / n, c, x + w / 2 + 0.2, h * 0.72, z + q); } o.cil(0.3 * e, 0.42 * e, '#fff', x, h + 0.12, z, 0.38 * e); o.cil(0.33 * e, 0.05, '#7b4b34', x, h + 0.12 + 0.4 * e, z, 0.33 * e); }
const LUGAR = k => [XC + CEN[k][0] + 1.6, CEN[k][1] + 1.7];
export const pinDe = k => { const [x, z] = LUGAR(k); return aPantalla(x, (tiendas[k]?.niv ? 2.3 + tiendas[k].niv * 0.3 : 1.7), z); };
export function pone(k, e) {
  if ((foco?.k || null) !== k) { foco = k === 'junta' ? { k, x: XJ, z: -0.5, y: 0.9, w: 7.6, h: 6.2 } : k === 'ciudad' ? { k, x: XC, z: 0, y: 1.4, w: 34, h: 21 } : null; const x = foco?.x || 0; sol.position.x = x - 9; sol.target.position.x = x; sol.target.position.z = foco ? 0 : 4; sol.position.z = foco ? 5 : 9; if (k === 'junta' && !sala) escena.add(sala = haceSala()); if (k === 'ciudad' && !ciudad) escena.add(ciudad = haceCiudad()); }
  if (k !== 'ciudad') return; for (const q in CEN) { const niv = e.ciudad.z[q].niv, t = tiendas[q]; if (t && t.niv === niv) continue; if (t) { ciudad.remove(t.m); t.m.geometry.dispose(); } const o = new Obra(), [x, z] = LUGAR(q); if (niv) tienda(o, 0, 0, niv); else { o.cil(0.06, 1.3, C.madera, 0, 0, 0, 0.06, 8); o.pon(new RoundedBoxGeometry(1.2, 0.7, 0.08, 2, 0.03), '#fff', 0, 1.2, 0, Math.PI / 4); o.pon(new RoundedBoxGeometry(0.8, 0.12, 0.09, 2, 0.03), C.coral, 0.01, 1.2, 0.01, Math.PI / 4); } const m = o.hecha(); m.position.set(x, 0.06, z); if (t) m.userData.brinca = 1; tiendas[q] = { niv, m }; ciudad.add(m); }
}
export function zonaEn(px, py) { const [x, z] = aPiso(px, py), a = x - XC; if (Math.abs(a) > 12 || Math.abs(z) > 12) return null; return Object.keys(CEN).find(k => Math.sign(CEN[k][0]) === Math.sign(a) && Math.sign(CEN[k][1]) === Math.sign(z)); }
const andan = Array.from({ length: 64 }, (_, i) => ({ tono: i * 0.377 % 1, fase: i * 1.7, anda: 1, esc: 0.72, v: 0.55 + (i % 5) * 0.09, d: i % 2 ? 1 : -1 }));
function genteCiudad(e, t, gente, ventas) {
  const L = 9.2, P = L * 4; let i = 0; for (const k in CEN) { const n = Math.min(15, 5 + Math.round(ventas(k) / 8)), [cx, cz] = CEN[k]; for (let j = 0; j < n && i < andan.length; j++, i++) { const p = andan[i]; let u = ((p.fase * 7 + t * p.v * p.d) % P + P) % P; const l = Math.floor(u / L); u = u % L - L / 2; const q = L / 2; [p.x, p.z] = [[u, -q], [q, u], [-u, q], [-q, -u]][l]; p.x += XC + cx; p.z += cz; p.giro = [1.57, 0, -1.57, Math.PI][l] + (p.d < 0 ? Math.PI : 0); p.s = gente[k][j % 4]; p.compro = ventas(k) > 0 && j % 3 === 0; persona(p, t); } }
  tren.position.x = XC - 6 + Math.max(-1, Math.min(1, Math.sin(t * 0.35) * 2.2)) * 1.9;
}
export async function iniciar(canvas) {
  render = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); render.shadowMap.enabled = true; render.shadowMap.type = T.PCFSoftShadowMap;
  escena.add(new T.HemisphereLight('#eaf4ff', '#e9c9a0', 2.1)); sol = new T.DirectionalLight('#fff0d0', 2.3); sol.position.set(-9, 19, 9); sol.target.position.set(0, 0, 4); sol.castShadow = true; sol.shadow.mapSize.setScalar(TELE ? 1024 : 2048); sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.03; Object.assign(sol.shadow.camera, { left: -24, right: 24, top: 20, bottom: -20, near: 1, far: 60 }); escena.add(sol, sol.target);
  try { await Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('700 20px "Nunito"')]); } catch { /* sin fuente, sigue */ }
  barrio(); local(); multitud(); autos();
}
let tiempos = [];
export function dibuja(w, dt, t, x) {
  if (dt < 0.1) { tiempos.push(dt); if (tiempos.length > 70) { const m = tiempos.sort((a, b) => a - b)[35]; tiempos = []; if (m > 0.027 && dens > 0.55) { dens -= 0.15; medir(ancho, alto); } } }
  encuadra(dt); if (!foco) mueveAutos(dt); for (const n in cuerpo) cuerpo[n].count = 0;
  if (foco?.k === 'junta') for (const k in x.equipo) { const [a, b, g] = enPuesto(k); persona({ x: a, z: b, giro: g, tono: 0.02, fase: a, sentado: 1, eq: x.equipo[k], habla: x.habla === k, fichas: x.fichas(k), s: 'est' }, t); }
  else if (foco) genteCiudad(w.e, t, x.gente, x.ventas);
  else for (const p of w.gente) persona(p, t); if (!foco) for (let i = 0; i < w.e.cajas; i++) { baristas[i].ocupa = w.colas[i][0]?.listo ? 1 : 0; persona(baristas[i], t); }
  for (const n in cuerpo) { cuerpo[n].instanceMatrix.needsUpdate = true; if (cuerpo[n].instanceColor) cuerpo[n].instanceColor.needsUpdate = true; }
  for (const m of [...Object.values(partes), ...Object.values(tiendas).map(q => q.m), rotulo.m, rivalG, cartelG?.g]) if (m?.userData.brinca) { const k = m.userData.brinca -= dt * 1.6; if (k <= 0) { m.userData.brinca = 0; m.scale.setScalar(1); } else { const s = 1 + Math.sin(k * 16) * 0.12 * k; m.scale.set(1, s, 1); } }
  render.render(escena, cam);
}
