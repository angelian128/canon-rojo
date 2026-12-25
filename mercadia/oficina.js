// La oficina en 3D: muebles, luz, personas y cámara en primera persona.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { T };
export const tactil = matchMedia('(pointer:coarse)').matches;
export const escena = new T.Scene();
export const camara = new T.PerspectiveCamera(62, 1, 0.05, 120);
let render;

/* ---------- texturas hechas por código ---------- */
function lienzo(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const repetir = (t, x, y) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); return t; };
function grano(x, w, h, n, a) {
  for (let i = 0; i < n; i++) {
    x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`;
    x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}
const madera = (base, vetas) => lienzo(1024, 1024, (x, w, h) => {
  const alto = 128;
  for (let f = 0; f < 8; f++) {
    let px = -Math.random() * 400;
    while (px < w) {
      const largo = 380 + Math.random() * 260, l = (Math.random() - 0.5) * 9;
      x.fillStyle = `hsl(${base[0] + l * 0.4},${base[1]}%,${base[2] + l}%)`;
      x.fillRect(px, f * alto, largo, alto);
      x.save(); x.beginPath(); x.rect(px, f * alto, largo, alto); x.clip();
      for (let i = 0; i < 38; i++) {
        const y = f * alto + Math.random() * alto, o = Math.random() * 14;
        x.strokeStyle = `rgba(${vetas},${0.04 + Math.random() * 0.1})`; x.lineWidth = 0.6 + Math.random() * 1.8;
        x.beginPath(); x.moveTo(px, y); x.bezierCurveTo(px + largo * 0.3, y + o, px + largo * 0.6, y - o, px + largo, y + o * 0.4); x.stroke();
      }
      x.restore();
      x.fillStyle = 'rgba(20,10,5,.45)'; x.fillRect(px + largo - 1.5, f * alto, 1.5, alto);
      px += largo;
    }
    x.fillStyle = 'rgba(20,10,5,.45)'; x.fillRect(0, f * alto, w, 1.5);
  }
  grano(x, w, h, 5000, 0.05);
});
const tela = c => lienzo(256, 256, (x, w, h) => {
  x.fillStyle = c; x.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 2) { x.fillStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.07})`; x.fillRect(i, 0, 1, h); x.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; x.fillRect(0, i, w, 1); }
  grano(x, w, h, 3500, 0.12);
});
const yeso = c => lienzo(512, 512, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); grano(x, w, h, 9000, 0.025); });
const ciudad = () => lienzo(2048, 768, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#7fb0de'); g.addColorStop(0.55, '#cfe2f0'); g.addColorStop(0.8, '#f4e6d2'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.filter = 'blur(18px)'; x.fillStyle = 'rgba(255,255,255,.6)';
  for (let i = 0; i < 16; i++) { x.beginPath(); x.ellipse(Math.random() * w, 60 + Math.random() * 220, 90 + Math.random() * 160, 18 + Math.random() * 22, 0, 0, 7); x.fill(); }
  [[0.42, '#a9bccd', 5, 300], [0.5, '#8a9fb3', 3, 330], [0.6, '#6d8092', 1.6, 300]].forEach(([y, c, b, a], k) => {
    const capa = document.createElement('canvas'); capa.width = w; capa.height = h;
    const afuera = x; x = capa.getContext('2d');
    let px = -40;
    while (px < w) {
      const an = 55 + Math.random() * 100, al = a * (0.35 + Math.random() * 0.65), top = h * y + 230 - al;
      x.fillStyle = c; x.fillRect(px, top, an, h);
      x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(px, top, an * 0.3, h);
      for (let yy = top + 12; yy < h; yy += 15) for (let xx = px + 7; xx < px + an - 9; xx += 13) {
        x.fillStyle = Math.random() < 0.14 ? 'rgba(255,232,180,.75)' : `rgba(40,60,85,${0.18 + k * 0.1})`; x.fillRect(xx, yy, 7, 8);
      }
      px += an + Math.random() * 26;
    }
    x = afuera; x.filter = `blur(${b}px)`; x.drawImage(capa, 0, 0);
  });
});

/* ---------- materiales y piezas ---------- */
const M = {};
const std = (o) => new T.MeshStandardMaterial(o);
const colisiones = [];
export const usables = [];
const raiz = new T.Group();
escena.add(raiz);
function malla(g, m, x, y, z, padre = raiz, sombra = true) {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true;
  padre.add(o);
  return o;
}
const caja = (w, h, d, m, x, y, z, p, s) => malla(new T.BoxGeometry(w, h, d), m, x, y, z, p, s);
const suave = (w, h, d, r, m, x, y, z, p, s) => malla(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z, p, s);
const tubo = (a, b, h, m, x, y, z, p, s) => malla(new T.CylinderGeometry(a, b, h, 24), m, x, y, z, p, s);
const choca = (x, z, w, d) => colisiones.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
let sombraTex;
function contacto(x, z, w, d, a = 0.5, y = 0.006) {
  sombraTex = sombraTex || lienzo(128, 128, (c, W, H) => { c.filter = 'blur(12px)'; c.fillStyle = '#000'; c.fillRect(24, 24, W - 48, H - 48); });
  const o = malla(new T.PlaneGeometry(w * 1.5, d * 1.5), new T.MeshBasicMaterial({ map: sombraTex, transparent: true, opacity: a, depthWrite: false }), x, y, z, raiz, false);
  o.rotation.x = -Math.PI / 2; o.receiveShadow = false;
}

function silla(x, z, giro, m = M.telaGris) {
  const g = new T.Group();
  suave(0.48, 0.08, 0.46, 0.035, m, 0, 0.46, 0, g);
  const r = suave(0.45, 0.5, 0.06, 0.03, m, 0, 0.8, -0.24, g); r.rotation.x = -0.12;
  caja(0.05, 0.3, 0.03, M.negro, 0, 0.56, -0.25, g);
  tubo(0.025, 0.025, 0.34, M.cromo, 0, 0.27, 0, g);
  for (let i = 0; i < 5; i++) {
    const b = new T.Group(); b.rotation.y = i * Math.PI * 0.4; g.add(b);
    caja(0.035, 0.025, 0.28, M.negro, 0, 0.09, 0.14, b);
    malla(new T.SphereGeometry(0.03, 10, 8), M.negro, 0, 0.03, 0.27, b);
  }
  g.position.set(x, 0, z); g.rotation.y = giro; raiz.add(g);
  contacto(x, z, 0.6, 0.6, 0.45);
  return g;
}
function planta(x, z, e = 1) {
  const g = new T.Group();
  tubo(0.2, 0.15, 0.38, M.maceta, 0, 0.19, 0, g); tubo(0.18, 0.18, 0.02, M.tierra, 0, 0.375, 0, g);
  const hoja = new T.Shape(); hoja.moveTo(0, 0); hoja.bezierCurveTo(0.11, 0.12, 0.1, 0.34, 0, 0.5); hoja.bezierCurveTo(-0.1, 0.34, -0.11, 0.12, 0, 0);
  const geo = new T.ShapeGeometry(hoja, 8), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow(p.getY(i), 2) * 0.7 + Math.abs(p.getX(i)) * 0.5);
  geo.computeVertexNormals();
  for (let i = 0; i < 26; i++) {
    const t = new T.Group(); t.rotation.y = i * 2.4; t.rotation.z = 0;
    const alto = 0.4 + (i / 26) * 0.75, h = new T.Mesh(geo, i % 3 ? M.hoja : M.hoja2);
    h.castShadow = true; h.position.set(0, alto, 0.05); h.rotation.x = 1.25 - (i / 26) * 0.95; h.scale.setScalar(0.75 + (i % 4) * 0.12);
    t.add(h); g.add(t);
  }
  tubo(0.018, 0.025, 0.85, M.tallo, 0, 0.75, 0, g);
  g.scale.setScalar(e); g.position.set(x, 0, z); raiz.add(g); contacto(x, z, 0.55 * e, 0.55 * e, 0.55); choca(x, z, 0.4 * e, 0.4 * e);
}
function escritorio(x, z, w, d, m = M.mesa) {
  suave(w, 0.045, d, 0.012, m, x, 0.735, z);
  for (const s of [-1, 1]) { caja(0.045, 0.7, 0.045, M.negro, x + s * (w / 2 - 0.06), 0.36, z - d / 2 + 0.07); caja(0.045, 0.7, 0.045, M.negro, x + s * (w / 2 - 0.06), 0.36, z + d / 2 - 0.07); caja(0.03, 0.03, d - 0.1, M.negro, x + s * (w / 2 - 0.06), 0.69, z); }
  contacto(x, z, w, d, 0.4); choca(x, z, w, d);
}
function monitor(x, z, giro, mat, w = 0.62) {
  const g = new T.Group(), h = w * 0.58;
  suave(w, h, 0.03, 0.012, M.negro, 0, 0.36, 0, g);
  const p = malla(new T.PlaneGeometry(w - 0.025, h - 0.025), mat, 0, 0.36, 0.0165, g, false);
  caja(0.05, 0.2, 0.03, M.gris, 0, 0.12, -0.02, g); suave(0.24, 0.012, 0.18, 0.005, M.gris, 0, 0.008, 0, g);
  g.position.set(x, 0.757, z); g.rotation.y = giro; raiz.add(g);
  return p;
}
function trastos(x, z, giro) {
  const g = new T.Group();
  suave(0.42, 0.018, 0.14, 0.006, M.negro, 0, 0.01, 0, g);
  for (let f = 0; f < 4; f++) for (let k = 0; k < 13; k++) caja(0.026, 0.008, 0.026, M.tecla, -0.186 + k * 0.031, 0.022, -0.046 + f * 0.031, g, false);
  suave(0.06, 0.03, 0.1, 0.014, M.negro, 0.3, 0.016, 0, g);
  g.position.set(x, 0.757, z); g.rotation.y = giro; raiz.add(g);
}
function taza(x, y, z, m) {
  const g = new T.Group();
  tubo(0.04, 0.033, 0.09, m, 0, 0.045, 0, g); tubo(0.035, 0.035, 0.004, M.cafe, 0, 0.087, 0, g, false);
  malla(new T.TorusGeometry(0.024, 0.006, 8, 16), m, 0.045, 0.045, 0, g);
  g.position.set(x, y, z); raiz.add(g);
}
function cuadro(x, y, z, giro, w, h, dibujo) {
  const g = new T.Group();
  caja(w + 0.05, h + 0.05, 0.03, M.negro, 0, 0, 0, g);
  malla(new T.PlaneGeometry(w, h), std({ map: lienzo(512, Math.round(512 * h / w), dibujo), roughness: 0.6 }), 0, 0, 0.017, g, false);
  g.position.set(x, y, z); g.rotation.y = giro; raiz.add(g);
}

export let pantalla; // textura viva del monitor del jugador
const X0 = -7, X1 = 7, Z0 = -5, Z1 = 5, ALTO = 3;
function construir() {
  Object.assign(M, {
    piso: std({ map: repetir(madera([28, 34, 47], '60,30,10'), 4, 3), roughness: 0.42 }),
    muro: std({ map: repetir(yeso('#e9e5dd'), 3, 1), roughness: 0.95 }), acento: std({ map: repetir(yeso('#33504c'), 3, 1), roughness: 0.95 }),
    techo: std({ color: '#f1efea', roughness: 1, emissive: '#f1ebe0', emissiveIntensity: 0.28 }), mesa: std({ map: madera([30, 40, 38], '40,20,8'), roughness: 0.38 }), nogal: std({ map: madera([22, 38, 25], '20,8,2'), roughness: 0.32 }),
    negro: std({ color: '#17181b', roughness: 0.5, metalness: 0.2 }), gris: std({ color: '#8d9096', roughness: 0.4, metalness: 0.6 }), cromo: std({ color: '#d5d8dc', roughness: 0.18, metalness: 1 }), tecla: std({ color: '#2c2e33', roughness: 0.7 }),
    telaGris: std({ map: repetir(tela('#3b4048'), 2, 2), roughness: 1 }), telaSofa: std({ map: repetir(tela('#6f7f78'), 3, 2), roughness: 1 }), alfombra: std({ map: repetir(tela('#8a8478'), 8, 6), roughness: 1 }), cojin: std({ map: tela('#b9683c'), roughness: 1 }),
    blanco: std({ color: '#f4f2ee', roughness: 0.35 }), barro: std({ color: '#b9683c', roughness: 0.5 }), maceta: std({ color: '#d9d4ca', roughness: 0.75 }), tierra: std({ color: '#2d2018', roughness: 1 }), cafe: std({ color: '#2a1509', roughness: 0.2 }),
    hoja: std({ color: '#2f6b3a', roughness: 0.55, side: T.DoubleSide }), hoja2: std({ color: '#4b8a4a', roughness: 0.55, side: T.DoubleSide }), tallo: std({ color: '#5a6b3a', roughness: 0.9 }),
    vidrio: std({ color: '#dfeef0', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.13, depthWrite: false }), luz: new T.MeshBasicMaterial({ color: '#fffaf0' })
  });
  const p = malla(new T.PlaneGeometry(14, 10), M.piso, 0, 0, 0, raiz, false); p.rotation.x = -Math.PI / 2;
  caja(14.4, 0.12, 10.4, M.techo, 0, ALTO + 0.06, 0);
  // muros
  caja(14, ALTO, 0.1, M.muro, 0, ALTO / 2, Z1 + 0.05); caja(0.1, ALTO, 10, M.acento, X0 - 0.05, ALTO / 2, 0); caja(0.1, ALTO, 10, M.muro, X1 + 0.05, ALTO / 2, 0);
  // ventanal al norte
  caja(14, 0.5, 0.14, M.muro, 0, 0.25, Z0 - 0.05); caja(14, 0.35, 0.14, M.muro, 0, ALTO - 0.17, Z0 - 0.05);
  for (let x = X0; x <= X1; x += 2) caja(0.07, 2.2, 0.1, M.negro, x, 1.58, Z0 - 0.05);
  caja(14, 0.06, 0.1, M.negro, 0, 0.52, Z0 - 0.05); caja(14, 0.05, 0.1, M.negro, 0, 2.62, Z0 - 0.05); caja(14, 0.04, 0.3, M.blanco, 0, 0.51, Z0 + 0.12);
  const vista = ciudad(); repetir(vista, -2, 1);
  const fuera = new T.Mesh(new T.CylinderGeometry(26, 26, 20, 48, 1, true, Math.PI * 0.4, Math.PI * 1.2), new T.MeshBasicMaterial({ map: vista, side: T.BackSide, toneMapped: false })); fuera.position.set(0, 4.2, 0); escena.add(fuera);
  // zócalo
  for (const [w, d, x, z] of [[14, 0.02, 0, Z1 - 0.01], [0.02, 10, X0 + 0.01, 0], [0.02, 10, X1 - 0.01, 0]]) caja(w, 0.1, d, M.blanco, x, 0.05, z);
  // luces de techo
  for (const [x, z] of [[-4.4, -2], [-4.4, 2.6], [0, 0], [4.6, -2], [3.6, 3.2]]) { caja(1.5, 0.03, 0.3, M.blanco, x, ALTO - 0.02, z, raiz, false); caja(1.42, 0.012, 0.22, M.luz, x, ALTO - 0.038, z, raiz, false); }

  // sala de juntas: vidrio
  const vx = 1.9, vz = 0.9;
  for (const [x, z, w, d] of [[vx, (Z0 - 0.55) / 2, 0.02, -Z0 - 0.55 + 0], [(vx + X1) / 2, vz, X1 - vx, 0.02]]) malla(new T.BoxGeometry(w, 2.6, d), M.vidrio, x, 1.3, z, raiz, false);
  for (const z of [Z0, -2.8, -0.52, vz]) caja(0.05, 2.65, 0.05, M.negro, vx, 1.32, z);
  for (const x of [3.6, 5.3, X1]) caja(0.05, 2.65, 0.05, M.negro, x, 1.32, vz);
  caja(0.05, 0.05, vz - Z0, M.negro, vx, 2.65, (vz + Z0) / 2); caja(X1 - vx, 0.05, 0.05, M.negro, (vx + X1) / 2, 2.65, vz);
  choca(vx, (Z0 - 0.52) / 2, 0.08, -Z0 - 0.52); choca((vx + X1) / 2, vz, X1 - vx, 0.08);
  const al = malla(new T.PlaneGeometry(4.7, 5.2), M.alfombra, 4.45, 0.004, -2.1, raiz, false); al.rotation.x = -Math.PI / 2;
  suave(2.6, 0.06, 1.2, 0.025, M.nogal, 4.5, 0.73, -2); caja(1.5, 0.7, 0.08, M.negro, 4.5, 0.35, -2); contacto(4.5, -2, 2.6, 1.2, 0.5, 0.009); choca(4.5, -2, 2.6, 1.2);
  // pizarrón y pantalla de la sala
  caja(0.05, 1.15, 2.1, M.negro, X1 - 0.03, 1.6, -2); 
  const tablero = malla(new T.PlaneGeometry(2, 1.05), new T.MeshBasicMaterial({ map: lienzo(1024, 540, (x, w, h) => {
    x.fillStyle = '#10201d'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8c9a0'; x.font = '700 66px Georgia,serif'; x.fillText('Café Sereno', 70, 130);
    x.fillStyle = '#cfe0da'; x.font = '34px system-ui'; ['¿A quién le vendemos?', '¿Qué le decimos?', '¿A qué precio?'].forEach((s, i) => { x.fillStyle = '#d98b52'; x.fillText(String(i + 1), 74, 240 + i * 80); x.fillStyle = '#cfe0da'; x.fillText(s, 130, 240 + i * 80); });
  }) }), X1 - 0.058, 1.6, -2, raiz, false); tablero.rotation.y = -Math.PI / 2;

  // tu escritorio: te sientas de espaldas al muro verde, mirando a la oficina
  escritorio(-4.6, -2.4, 0.85, 1.9, M.nogal);
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 432;
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
  pantalla = { ctx: cv.getContext('2d'), tx };
  const mon = monitor(-4.45, -2.4, -Math.PI / 2, new T.MeshBasicMaterial({ map: tx, toneMapped: false }), 0.8);
  trastos(-4.78, -2.4, -Math.PI / 2);
  silla(-5.65, -2.1, Math.PI / 2 - 0.5);
  taza(-4.75, 0.757, -3.02, M.blanco);
  const tel = new T.Group(); suave(0.075, 0.01, 0.155, 0.004, M.negro, 0, 0, 0, tel); const pt = malla(new T.PlaneGeometry(0.066, 0.14), new T.MeshBasicMaterial({ color: '#5ea795' }), 0, 0.006, 0, tel, false); pt.rotation.x = -Math.PI / 2;
  tel.position.set(-4.8, 0.765, -1.78); tel.rotation.y = 1.3; raiz.add(tel);
  // libretas
  suave(0.2, 0.02, 0.28, 0.005, M.barro, -4.5, 0.768, -3.05); suave(0.19, 0.015, 0.26, 0.004, M.blanco, -4.51, 0.786, -3.04).rotation.y = 0.2;

  // equipo: cuatro escritorios
  const pan = new T.MeshBasicMaterial({ map: lienzo(512, 300, (x, w, h) => {
    x.fillStyle = '#f3f5f4'; x.fillRect(0, 0, w, h); x.fillStyle = '#223a36'; x.fillRect(0, 0, 90, h); x.fillStyle = '#5ea795';
    for (let i = 0; i < 9; i++) x.fillRect(120 + i * 40, 250 - 30 - i * 14 - Math.random() * 30, 26, 60 + i * 14); x.fillStyle = '#c4cecb'; for (let i = 0; i < 4; i++) x.fillRect(120, 24 + i * 18, 200 - i * 30, 8);
  }) });
  PUESTOS.forEach(q => {
    escritorio(q.x, q.z + q.s * 0.62, 1.5, 0.7);
    monitor(q.x + 0.3, q.z + q.s * 0.78, q.s > 0 ? Math.PI : 0, pan, 0.55); trastos(q.x + 0.3, q.z + q.s * 0.46, q.s > 0 ? Math.PI : 0);
    silla(q.x, q.z - q.s * 0.02, q.s > 0 ? 0 : Math.PI); taza(q.x - 0.5, 0.757, q.z + q.s * 0.6, q.x > 4 ? M.barro : M.blanco);
  });
  SILLAS.forEach(q => silla(q.x, q.z, q.g, M.telaGris));

  // sala de visitas
  const a2 = malla(new T.PlaneGeometry(3.2, 2.5), std({ map: repetir(tela('#cfc6b4'), 5, 4), roughness: 1 }), -4.7, 0.004, 3.1, raiz, false); a2.rotation.x = -Math.PI / 2;
  suave(2.1, 0.24, 0.85, 0.07, M.telaSofa, -4.9, 0.3, 4.4); suave(2.1, 0.55, 0.22, 0.08, M.telaSofa, -4.9, 0.6, 4.78);
  for (const s of [-1, 1]) { suave(0.2, 0.42, 0.85, 0.07, M.telaSofa, -4.9 + s * 1.05, 0.42, 4.4); suave(0.88, 0.16, 0.66, 0.06, M.telaSofa, -4.9 + s * 0.46, 0.47, 4.3); }
  const cj = suave(0.4, 0.4, 0.13, 0.06, M.cojin, -5.6, 0.72, 4.52); cj.rotation.set(-0.25, 0.3, 0.1);
  contacto(-4.9, 4.4, 2.3, 0.95, 0.55); choca(-4.9, 4.45, 2.3, 1);
  tubo(0.45, 0.45, 0.035, M.mesa, -4.9, 0.4, 2.95); for (let i = 0; i < 3; i++) { const l = tubo(0.018, 0.018, 0.4, M.negro, -4.9 + Math.cos(i * 2.1) * 0.28, 0.2, 2.95 + Math.sin(i * 2.1) * 0.28); l.rotation.z = Math.cos(i * 2.1) * 0.15; }
  contacto(-4.9, 2.95, 0.85, 0.85, 0.45); choca(-4.9, 2.95, 0.8, 0.8); taza(-4.75, 0.418, 3.05, M.blanco); suave(0.21, 0.012, 0.29, 0.004, M.barro, -5.08, 0.425, 2.85);
  // librero
  const lx = X0 + 0.17; for (let i = 0; i < 6; i++) caja(0.32, 0.03, 1.9, M.nogal, lx, 0.1 + i * 0.42, 0.6); for (const z of [-0.35, 1.55]) caja(0.32, 2.13, 0.03, M.nogal, lx, 1.14, z);
  const lomos = ['#b9683c', '#33504c', '#e6ddcb', '#7b8f88', '#2b3440', '#c9a25f', '#8c3f36'].map(c => std({ color: c, roughness: 0.8 }));
  for (let i = 0; i < 5; i++) { let z = -0.3; while (z < 1.4) { if (Math.random() < 0.14) { z += 0.18; continue; } const g = 0.022 + Math.random() * 0.03, h = 0.22 + Math.random() * 0.12; caja(0.2, h, g, lomos[Math.floor(Math.random() * 7)], lx + 0.02, 0.115 + i * 0.42 + h / 2, z + g / 2); z += g + 0.003; } }
  contacto(lx, 0.6, 0.4, 2, 0.5); choca(lx, 0.6, 0.4, 2);
  // barra de café
  suave(1.7, 0.05, 0.55, 0.01, M.blanco, -1.3, 0.92, 4.68); caja(1.64, 0.88, 0.5, M.acento, -1.3, 0.45, 4.71); contacto(-1.3, 4.65, 1.7, 0.6, 0.55); choca(-1.3, 4.7, 1.7, 0.6);
  suave(0.42, 0.4, 0.36, 0.03, M.cromo, -1.6, 1.15, 4.7); suave(0.3, 0.14, 0.05, 0.01, M.negro, -1.6, 1.22, 4.5); tubo(0.03, 0.03, 0.08, M.negro, -1.6, 1.08, 4.49); taza(-1.6, 0.945, 4.49, M.barro); taza(-1.05, 0.945, 4.62, M.blanco); taza(-0.92, 0.945, 4.7, M.blanco);
  for (let i = 0; i < 3; i++) { suave(0.13, 0.24, 0.08, 0.02, i % 2 ? M.barro : M.acento, -0.78 + i * 0.0, 1.06, 4.8 - i * 0.09); }
  // puerta de salida
  caja(1.05, 2.15, 0.05, M.negro, 0.95, 1.07, Z1 - 0.01); caja(0.93, 2.05, 0.05, M.nogal, 0.95, 1.03, Z1 - 0.03); tubo(0.012, 0.012, 0.14, M.cromo, 0.58, 1.02, Z1 - 0.09).rotation.x = 0;
  // cuadros
  cuadro(X0 + 0.03, 1.65, -2.4, Math.PI / 2, 1.5, 0.95, (x, w, h) => { x.fillStyle = '#efe6d6'; x.fillRect(0, 0, w, h); x.fillStyle = '#33504c'; x.beginPath(); x.arc(w * 0.36, h * 0.52, 84, 0, 7); x.fill(); x.fillStyle = '#b9683c'; x.beginPath(); x.arc(w * 0.56, h * 0.44, 66, 0, 7); x.fill(); x.fillStyle = '#2a1509'; x.fillRect(w * 0.2, h * 0.72, w * 0.62, 7); });
  cuadro(-4.9, 1.75, Z1 - 0.03, Math.PI, 1.3, 0.8, (x, w, h) => { x.fillStyle = '#2a1509'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8c9a0'; x.font = 'italic 700 74px Georgia,serif'; x.textAlign = 'center'; x.fillText('Café Sereno', w / 2, h / 2 + 8); x.font = '24px system-ui'; x.fillText('tostado con calma', w / 2, h / 2 + 58); });
  cuadro(4.1, 1.75, Z1 - 0.03, Math.PI, 0.7, 0.9, (x, w, h) => { x.fillStyle = '#d8dcd2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#33504c'; x.lineWidth = 9; for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(w / 2, h / 2, 40 + i * 28, 70 + i * 34, 0.5, 0, 7); x.stroke(); } });
  planta(-6.45, -4.4, 1.25); planta(-6.5, 2.3, 1); planta(6.5, 0.35, 0.95); planta(1.45, -4.45, 1.1); planta(6.5, 4.5, 1.2);

  usables.push(
    { id: 'compu', t: 'Usar computadora', p: new T.Vector3(-4.55, 1.1, -2.4), r: 2.1 },
    { id: 'tel', t: 'Usar teléfono', p: new T.Vector3(-4.8, 0.78, -1.78), r: 1.9 },
    { id: 'junta', t: 'Convocar junta', p: new T.Vector3(4.5, 0.9, -2), r: 3 },
    { id: 'puerta', t: 'Cerrar la semana', p: new T.Vector3(0.95, 1.1, Z1), r: 2.1 }
  );
}
// lugares del equipo (s: hacia dónde queda el escritorio) y sillas de la junta
export const PUESTOS = [{ x: 3, z: 2.1, s: 1 }, { x: 5.2, z: 2.1, s: 1 }, { x: 3, z: 4.15, s: -1 }, { x: 5.2, z: 4.15, s: -1 }];
export const SILLAS = [{ x: 3.9, z: -3, g: 0 }, { x: 5.1, z: -3, g: 0 }, { x: 3.9, z: -1, g: Math.PI }, { x: 5.1, z: -1, g: Math.PI }];
export const CABECERA = new T.Vector3(2.85, 1.22, -2);
export const VISITA = { x: -2.6, z: 2.6, g: -2.2 };

/* ---------- personas ---------- */
export const FICHAS = {
  ines: { n: 'Inés', rol: 'Análisis', tex: 'f005', mov: 'f' }, kenji: { n: 'Kenji', rol: 'Diseño', tex: 'm017', mov: 'm' },
  rodrigo: { n: 'Rodrigo', rol: 'Ventas', tex: 'm025', mov: 'm' }, amara: { n: 'Amara', rol: 'Finanzas', tex: 'f014', mov: 'f' },
  ernesto: { n: 'Ernesto', rol: 'Socio inversionista', tex: 'm004', mov: 'm' }, helena: { n: 'Helena', rol: 'Banco Meridiano', tex: 'f015', mov: 'f' }
};
export const gente = {};
const lgltf = new GLTFLoader(), ltex = new T.TextureLoader();
const textura = async (n, color) => { const t = await ltex.loadAsync('gente/' + n); if (color) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
async function cargarPersona(id, movs) {
  const f = FICHAS[id], g = (await lgltf.loadAsync(`gente/${id}.glb`)).scene, k = f.tex;
  const mats = {};
  const pieles = [];
  g.traverse(o => { if (o.isMesh) pieles.push(o); });
  for (const o of pieles) {
    const n = o.material.name;
    if (!mats[n]) {
      if (/opacity|glasses/.test(n)) mats[n] = std({ map: await textura(`${n}_color.png`.replace('glasses_color', 'glasses_opacity_color'), true), transparent: true, alphaTest: /glasses/.test(n) ? 0 : 0.35, side: T.DoubleSide, roughness: 0.7, depthWrite: !/glasses/.test(n) });
      else mats[n] = std({ map: await textura(n + '_color.jpg', true), normalMap: await textura(n + '_normal.jpg'), roughness: /head/.test(n) ? 0.62 : 0.85 });
    }
    o.material = mats[n]; o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
  }
  g.scale.setScalar(0.01);
  const cont = new T.Group(); cont.add(g); escena.add(cont);
  const mezcla = new T.AnimationMixer(g), acc = {};
  movs[f.mov].forEach(c => { const a = mezcla.clipAction(c); a.setLoop(T.LoopPingPong, Infinity); acc[c.name] = a; });
  const hueso = n => g.getObjectByName('Bip01_' + n);
  const p = { id, ...f, cont, g, mezcla, acc, actual: null, cabeza: hueso('Head'), cuello: hueso('Neck'), quijada: hueso('MJaw'), parpados: [hueso('REyeBlinkTop'), hueso('LEyeBlinkTop')], hablando: false, mira: 0, giroY: 0, giroX: 0, fase: Math.random() * 5, choque: null };
  gente[id] = p;
  hacer(p, 'parado');
  return p;
}
export function hacer(p, n) {
  if (p.actual === n) return;
  const a = p.acc[n], v = p.acc[p.actual];
  a.reset().play(); a.time = Math.random() * 3; a.timeScale = 0.9 + Math.random() * 0.15;
  if (v) a.crossFadeFrom(v, 0.4); 
  p.actual = n;
}
export function poner(p, x, z, giro, sentado) {
  p.cont.visible = true; p.cont.position.set(x, 0, z); p.cont.rotation.y = giro; p.sentado = sentado;
  p.mezcla.stopAllAction(); p.actual = null; hacer(p, sentado ? 'sentado' : 'parado');
}
export const quitar = p => { p.cont.visible = false; };
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), ejeY = new T.Vector3(0, 1, 0), ejeX = new T.Vector3();
const lim = (x, a) => Math.max(-a, Math.min(a, x));
const ang = a => Math.atan2(Math.sin(a), Math.cos(a));
function girarMundo(h, eje, a) { h.parent.getWorldQuaternion(q1); h.getWorldQuaternion(q2); q2.premultiply(new T.Quaternion().setFromAxisAngle(eje, a)); h.quaternion.copy(q1.invert().multiply(q2)); h.updateMatrixWorld(true); }
export const ajuste = { quijada: 0.16, parpado: 0.35 };
function vivir(p, dt, t) {
  if (!p.cont.visible) return;
  p.mezcla.update(dt);
  p.g.updateMatrixWorld(true);
  // voltear la cabeza hacia ti
  p.cabeza.getWorldPosition(v1); v2.copy(camara.position).sub(v1);
  const dist = v2.length(), rel = ang(Math.atan2(v2.x, v2.z) - p.cont.rotation.y);
  const quiere = p.mirar !== undefined ? p.mirar : dist < 4 && Math.abs(rel) < 1.7;
  const my = quiere ? lim(rel, 1.0) : 0, mx = quiere ? lim(-Math.atan2(v2.y, Math.hypot(v2.x, v2.z)), 0.3) : 0;
  const s = 1 - Math.exp(-dt * 4);
  p.giroY += (my - p.giroY) * s; p.giroX += (mx - p.giroX) * s;
  const a = p.cont.rotation.y + p.giroY; ejeX.set(Math.cos(a), 0, -Math.sin(a));
  girarMundo(p.cuello, ejeY, p.giroY * 0.4); girarMundo(p.cabeza, ejeY, p.giroY * 0.5); girarMundo(p.cabeza, ejeX, p.giroX * 0.8);
  if (p.hablando && p.quijada) p.quijada.rotateZ(-ajuste.quijada * Math.max(0, Math.sin(t * 13 + p.fase) * 0.5 + Math.sin(t * 7.3) * 0.5 + 0.25));
  const b = (t + p.fase) % 3.7;
  if (b < 0.14) p.parpados.forEach(h => h && h.rotateZ(-ajuste.parpado * Math.sin(b / 0.14 * Math.PI)));
}

/* ---------- cámara y movimiento ---------- */
export const jugador = { x: -3.1, z: 0.4, giro: -1.0, alza: -0.05, paso: 0, bloqueado: true, toma: null };
export const mando = { x: 0, z: 0 };
const libre = (x, z) => x > X0 + 0.3 && x < X1 - 0.3 && z > Z0 + 0.3 && z < Z1 - 0.3 &&
  !colisiones.some(([a, b, c, d]) => x > a - 0.24 && x < b + 0.24 && z > c - 0.24 && z < d + 0.24) &&
  !Object.values(gente).some(p => p.cont.visible && Math.hypot(p.cont.position.x - x, p.cont.position.z - z) < 0.5);
const meta = new T.Vector3(), mirando = new T.Vector3(), antesMira = new T.Vector3();
let enToma = false;
function andar(dt) {
  if (jugador.toma) {
    const k = 1 - Math.exp(-dt * 4);
    if (!enToma) { camara.getWorldDirection(antesMira); mirando.copy(camara.position).addScaledVector(antesMira, 2); enToma = true; }
    camara.position.lerp(jugador.toma.ojo, k); mirando.lerp(jugador.toma.a, k); camara.lookAt(mirando);
    return;
  }
  if (enToma) { enToma = false; camara.getWorldDirection(meta); jugador.giro = Math.atan2(-meta.x, -meta.z); jugador.alza = Math.asin(lim(meta.y, 0.99)); }
  if (!jugador.bloqueado) {
    const l = Math.hypot(mando.x, mando.z), v = 2.3 * Math.min(1, l);
    if (l > 0.08) {
      const s = Math.sin(jugador.giro), c = Math.cos(jugador.giro), a = mando.x / l, b = mando.z / l;
      const dx = (a * c + b * s) * v * dt, dz = (-a * s + b * c) * v * dt;
      if (libre(jugador.x + dx, jugador.z)) jugador.x += dx;
      if (libre(jugador.x, jugador.z + dz)) jugador.z += dz;
      jugador.paso += v * dt * 4.2;
    }
  }
  camara.position.set(jugador.x, 1.64 + Math.sin(jugador.paso) * 0.018, jugador.z);
  camara.rotation.set(jugador.alza, jugador.giro, 0, 'YXZ');
}
export function mirarA(ojo, a) { jugador.toma = { ojo, a }; }
export function rostro(p) { p.g.updateMatrixWorld(true); return p.cabeza.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.05, 0)); }
// lo que tienes enfrente: objetos y personas
export function enfrente(filtro) {
  const d = camara.getWorldDirection(new T.Vector3());
  let mejor = null, pts = 0.86;
  const lista = [...usables, ...Object.values(gente).filter(p => p.cont.visible).map(p => ({ id: p.id, persona: p, t: `Hablar con ${p.n}`, p: rostro(p), r: 2.4 }))];
  for (const o of lista) {
    if (filtro && !filtro(o)) continue;
    const v = o.p.clone().sub(camara.position), l = v.length();
    if (l > o.r) continue;
    const c = v.normalize().dot(d);
    if (c > pts) { pts = c; mejor = o; }
  }
  return mejor;
}

let sol, cuadroN = 0;
export function medir(w, h) {
  render.setPixelRatio(Math.min(devicePixelRatio, tactil ? 1.5 : 2));
  render.setSize(w, h, false);
  camara.aspect = w / h; camara.fov = w / h < 1.2 ? 72 : 60; camara.updateProjectionMatrix();
}
export async function iniciar(canvas, avance) {
  render = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  render.shadowMap.enabled = true; render.shadowMap.type = T.PCFSoftShadowMap; render.shadowMap.autoUpdate = false;
  render.toneMapping = T.ACESFilmicToneMapping; render.toneMappingExposure = 1.0;
  const pm = new T.PMREMGenerator(render);
  escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.background = new T.Color('#cfe2f0');
  construir();
  // el entorno ilumina suave; el sol entra por el ventanal
  escena.traverse(o => { if (o.isMesh && o.material.envMapIntensity !== undefined) o.material.envMapIntensity = 0.55; });
  escena.add(new T.HemisphereLight('#f6f7ff', '#c9b49a', 1.05));
  sol = new T.DirectionalLight('#ffe3ba', 3.2);
  sol.position.set(-5, 7.5, -11); sol.target.position.set(0.5, 0, 0); sol.castShadow = true;
  sol.shadow.mapSize.set(tactil ? 1024 : 2048, tactil ? 1024 : 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 26 });
  escena.add(sol, sol.target);
  for (const [x, z] of [[-4.4, 1.6], [4.4, -1.6], [2.6, 3.2]]) { const l = new T.PointLight('#fff0da', 5, 7, 1.8); l.position.set(x, 2.7, z); escena.add(l); }
  const movs = {};
  await Promise.all(['f', 'm'].map(async s => { movs[s] = (await lgltf.loadAsync(`gente/mov_${s}.glb`)).animations; movs[s].forEach(c => c.tracks = c.tracks.filter(k => k.name.startsWith('Bip01'))); }));
  let n = 0; const ids = Object.keys(FICHAS);
  await Promise.all(ids.map(id => cargarPersona(id, movs).then(() => avance(++n / ids.length))));
  Object.values(gente).forEach(p => p.g.traverse(o => { if (o.isMesh) o.material.envMapIntensity = 0.6; }));
}
export function paso(dt, t) {
  andar(dt);
  for (const id in gente) vivir(gente[id], dt, t);
  if (cuadroN++ % (tactil ? 4 : 2) === 0) render.shadowMap.needsUpdate = true;
  render.render(escena, camara);
}
