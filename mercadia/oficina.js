// La oficina en 3D: escena horneada en Blender, personas, cámara en primera persona e imagen final.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export { T };
export const tactil = matchMedia('(pointer:coarse)').matches;
export const escena = new T.Scene();
export const camara = new T.PerspectiveCamera(62, 1, 0.05, 120);
let render;
const std = o => new T.MeshStandardMaterial(o);

/* ---------- dibujos que cambian durante la partida ---------- */
export function lienzo(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  return { c, ctx: c.getContext('2d'), tx, w, h };
}
export const pantalla = lienzo(1024, 594);   // tu monitor
export const pizarron = lienzo(1024, 540);   // el pizarrón de la sala
export const TINTA = '#1b1c20', AZUL = '#1d3fc4', ROJO = '#d4281f', MARCA = '#fff04d';
export const LETRA = { titulo: '"Familjen Grotesk",system-ui,sans-serif', mano: '"Reenie Beanie","Segoe Print",cursive', ticket: '"Martian Mono",ui-monospace,monospace' };
export function parrafo(x, t, px, py, ancho, alto) {
  let l = '';
  for (const p of t.split(' ')) { if (x.measureText(l + p).width > ancho && l) { x.fillText(l, px, py); py += alto; l = ''; } l += p + ' '; }
  x.fillText(l, px, py); return py + alto;
}
// el sello de la marca: una taza vista desde arriba que también es luna
export function sello(x, cx, cy, r, a, b) {
  x.fillStyle = a; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  x.fillStyle = b; x.beginPath(); x.arc(cx + r * 0.3, cy - r * 0.16, r * 0.74, 0, 7); x.fill();
}
export const BOLSAS = [
  { fondo: '#f4c22b', tinta: '#1b1c20', t: ['Buen café', 'que sí', 'te alcanza'] },
  { fondo: '#e9e9e6', tinta: '#1d3fc4', t: ['Tu café de', 'la semana,', 'sin salir'] },
  { fondo: '#7d1f2b', tinta: '#f3e9dc', t: ['Origen único,', 'tostado esta', 'semana'] }
];
export function etiqueta(i) {
  const l = lienzo(1024, 944), x = l.ctx, b = BOLSAS[i];
  x.fillStyle = b.fondo; x.fillRect(0, 0, 1024, 944);
  x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, 70, 1024, 5); x.fillRect(0, 84, 1024, 3);
  for (const o of [0, 512]) {
    sello(x, o + 118, 232, 62, b.tinta, b.fondo);
    x.fillStyle = b.tinta; x.font = `700 58px ${LETRA.titulo}`; x.fillText('Sereno', o + 200, 252);
    x.font = `700 72px ${LETRA.titulo}`; b.t.forEach((t, k) => x.fillText(t, o + 56, 450 + k * 78, 420));
    x.fillRect(o + 56, 700, 400, 4); x.font = `500 26px ${LETRA.titulo}`; x.fillText('Café en grano', o + 56, 748); x.fillText('250 g', o + 392, 748);
  }
  return l.tx;
}
function cartel(i) {
  const [w, h] = [[900, 600], [600, 840], [600, 840]][i], l = lienzo(w, h), x = l.ctx;
  if (i === 0) { x.fillStyle = '#f4c22b'; x.fillRect(0, 0, w, h); sello(x, 640, 300, 210, TINTA, '#f4c22b'); x.fillStyle = TINTA; x.font = `700 112px ${LETRA.titulo}`; x.fillText('Sereno', 50, 130); x.font = `500 34px ${LETRA.titulo}`; x.fillText('Café para', 54, 500); x.fillText('quien madruga', 54, 542); }
  if (i === 1) { x.fillStyle = '#d4281f'; x.fillRect(0, 0, w, h); x.fillStyle = '#f7f6f2'; for (let k = 0; k < 9; k++) { x.beginPath(); x.ellipse(110 + (k % 3) * 190, 190 + Math.floor(k / 3) * 190, 66, 88, 0.5, 0, 7); x.fill(); } x.strokeStyle = '#d4281f'; x.lineWidth = 12; for (let k = 0; k < 9; k++) { const a = 110 + (k % 3) * 190, b = 190 + Math.floor(k / 3) * 190; x.beginPath(); x.moveTo(a + 38, b - 74); x.bezierCurveTo(a - 30, b - 20, a + 30, b + 20, a - 38, b + 74); x.stroke(); } x.font = `700 58px ${LETRA.titulo}`; x.fillStyle = '#f7f6f2'; x.fillText('Grano por grano', 48, 780); }
  if (i === 2) { x.fillStyle = '#f7f6f2'; x.fillRect(0, 0, w, h); x.fillStyle = AZUL; x.font = `700 300px ${LETRA.titulo}`; x.fillText('6:10', 20, 360, 560); x.font = `500 46px ${LETRA.titulo}`; x.fillText('de la mañana.', 40, 450); x.fillText('Ya huele.', 40, 508); sello(x, 460, 700, 70, AZUL, '#f7f6f2'); }
  return l.tx;
}
function grafico(i) {
  const l = lienzo(512, 296), x = l.ctx; x.fillStyle = '#f5f6f7'; x.fillRect(0, 0, 512, 296); x.fillStyle = '#dfe2e6'; x.fillRect(0, 0, 512, 26);
  if (i === 0) for (let f = 0; f < 11; f++) for (let c = 0; c < 6; c++) { x.fillStyle = f ? '#c9ced4' : '#1d3fc4'; x.fillRect(16 + c * 82, 40 + f * 22, 30 + (f * 7 + c * 13) % 40, 9); }
  if (i === 1) { x.fillStyle = '#2a2c31'; x.fillRect(0, 26, 512, 270); BOLSAS.forEach((b, k) => { x.fillStyle = b.fondo; x.fillRect(110 + k * 105, 74, 84, 160); sello(x, 152 + k * 105, 130, 20, b.tinta, b.fondo); }); }
  if (i === 2) for (let f = 0; f < 6; f++) { x.fillStyle = '#c9ced4'; x.beginPath(); x.arc(32, 58 + f * 40, 11, 0, 7); x.fill(); x.fillRect(54, 48 + f * 40, 120 + f * 37 % 90, 8); x.fillStyle = '#e2e5e9'; x.fillRect(54, 62 + f * 40, 330 - f * 23, 7); }
  if (i === 3) { x.fillStyle = '#1d3fc4'; for (let k = 0; k < 12; k++) { const h = 40 + k * 11 + (k * 29) % 34; x.fillRect(34 + k * 37, 272 - h, 22, h); } }
  return l.tx;
}

/* ---------- escena horneada ---------- */
const colisiones = [];
export const usables = [];
const choca = (x, z, w, d) => colisiones.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
const X0 = -7, X1 = 7, Z0 = -5, Z1 = 5;
const uDia = { value: 1 }, uMapa = { value: null };
export let bolsaBase;
let fondoMat, sol;
// La luz que rebota ya viene calculada: en un mapa para la construcción y en cada vértice para los muebles.
function horneado(m, enMapa) {
  m.onBeforeCompile = s => {
    s.uniforms.uDia = uDia; if (enMapa) s.uniforms.uMapa = uMapa;
    s.vertexShader = s.vertexShader.replace('void main() {', enMapa ? 'varying vec2 vLm;void main(){vLm=uv1;' : 'attribute vec3 luz;varying vec3 vLuz;void main(){vLuz=luz;');
    s.vertexShader = s.vertexShader.replace('void main(){', 'varying vec3 vMundo;void main(){').replace('#include <project_vertex>', '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vMundo;uniform float uDia;${enMapa ? 'uniform sampler2D uMapa;varying vec2 vLm;' : 'varying vec3 vLuz;'}void main(){`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        // por la altura de la ventana, el sol nunca pasa de este plano inclinado
        float sol = 1.0 - smoothstep(0.0, 0.06, vMundo.y - 2.7 + (vMundo.z + 5.0) * 0.682);
        reflectedLight.directDiffuse *= sol; reflectedLight.directSpecular *= sol;`)
      .replace('#include <lights_fragment_maps>', `
        vec3 hor = ${enMapa ? 'texture2D(uMapa, vLm).rgb' : 'vLuz'}; hor = (hor * hor * 4.0 + vec3(0.03, 0.028, 0.026)) * uDia;
        irradiance += hor * PI;
        float tapado = smoothstep(0.0, 0.42, dot(hor, vec3(0.33)));
        radiance += min(getIBLRadiance(geometryViewDir, geometryNormal, material.roughness), vec3(${enMapa ? '0.55' : '3.0'})) * tapado;`);
  };
  m.customProgramCacheKey = () => 'h' + enMapa;
  return m;
}
// acomoda la imagen de una pantalla o cuadro plano según hacia dónde mira
function derecho(o) {
  o.updateWorldMatrix(true, false); const p = o.geometry.attributes.position, nr = new T.Vector3().fromBufferAttribute(o.geometry.attributes.normal, 0).transformDirection(o.matrixWorld), der = new T.Vector3(0, 1, 0).cross(nr).normalize(), arr = nr.clone().cross(der), v = new T.Vector3(), a = [], b = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); a.push(v.dot(der)); b.push(v.dot(arr)); }
  const [a0, a1, b0, b1] = [Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b)];
  o.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(a.flatMap((x, i) => [(x - a0) / (a1 - a0), 1 - (b[i] - b0) / (b1 - b0)])), 2));
}
const lgltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), ltex = new T.TextureLoader();
async function construir() {
  const [g, mapa, ciudad] = await Promise.all([lgltf.loadAsync('escena/oficina.glb'), ltex.loadAsync('escena/luz.webp'), ltex.loadAsync('escena/ciudad.webp')]);
  mapa.flipY = false; mapa.colorSpace = T.NoColorSpace; mapa.generateMipmaps = false; mapa.minFilter = T.LinearFilter; uMapa.value = mapa;
  const vivos = { monitor: pantalla.tx, pizarron: pizarron.tx, cartel0: cartel(0), cartel1: cartel(1), cartel2: cartel(2) };
  for (let i = 0; i < 4; i++) vivos['pantalla' + i] = grafico(i);
  const et = [0, 1, 2].map(etiqueta), hechos = new Map();
  const lista = []; g.scene.traverse(o => o.isMesh && lista.push(o));
  for (const o of lista) {
    let n = o.name; for (let p = o; p && !/^(cascaron|p_|cartel|pantalla|monitor|pizarron|telpantalla|bolsa|BOLSA)/.test(n); p = p.parent) n = p.name;
    if (n.startsWith('BOLSA')) {   // la compresión deja su escala en el nodo: aquí se aplica a la geometría
      o.updateWorldMatrix(true, false); const q = o.geometry; for (const k of ['position', 'normal']) { const c = q.attributes[k], fl = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { fl[i * 3] = c.getX(i); fl[i * 3 + 1] = c.getY(i); fl[i * 3 + 2] = c.getZ(i); } q.setAttribute(k, new T.BufferAttribute(fl, 3)); }
      q.applyMatrix4(o.matrixWorld); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); o.userData.suelta = true; bolsaBase = o; continue;
    }
    const mapeado = n.startsWith('cascaron');
    if (o.geometry.attributes.color) { o.geometry.setAttribute('luz', o.geometry.attributes.color); o.geometry.deleteAttribute('color'); }
    if (vivos[n]) derecho(o);
    if (/^(monitor|pantalla|telpantalla)/.test(n)) { o.material = new T.MeshBasicMaterial(n.startsWith('tel') ? { color: '#26407f' } : { map: vivos[n] }); if (o.material.map) { o.material.map.flipY = false; o.material.color.setScalar(1.15); } o.castShadow = false; continue; }
    if (/^(pizarron|cartel)/.test(n)) o.geometry.setAttribute('luz', new T.BufferAttribute(new Float32Array(o.geometry.attributes.position.count * 3).fill(0.33), 3));
    const clave = o.material.name + mapeado + (vivos[n] || n.startsWith('bolsa') ? n.slice(0, 7) : '');
    if (!hechos.has(clave)) {
      const m = o.material.clone(); m.vertexColors = false; m.envMapIntensity = 1;
      if (vivos[n]) { m.map = vivos[n]; m.map.flipY = false; m.color.set('#fff'); m.roughness = n === 'pizarron' ? 0.22 : 0.5; }
      if (n.startsWith('bolsa')) { m.map = et[+n[5]]; m.map.flipY = false; m.color.set('#fff'); m.roughness = 0.42; }
      if (m.transparent || m.alphaTest) { m.transparent = false; m.alphaTest = 0.45; m.side = T.DoubleSide; }
      if (m.emissiveIntensity > 1) m.emissiveIntensity = 3;
      if (/piso/.test(m.name)) { m.roughness = 0.62; m.normalScale.setScalar(0.5); }
      for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = tactil ? 4 : 8;
      hechos.set(clave, horneado(m, mapeado));
    }
    o.material = hechos.get(clave); o.castShadow = !/luz|foco/.test(o.material.name); o.receiveShadow = true;
  }
  bolsaBase.removeFromParent(); escena.add(g.scene);
  // vista de la ciudad
  ciudad.colorSpace = T.SRGBColorSpace; ciudad.wrapS = T.RepeatWrapping; ciudad.repeat.x = -1;
  const R = 40, y0 = 1.6 + R * Math.tan(-15 * Math.PI / 180), y1 = 1.6 + R * Math.tan(27 * Math.PI / 180);
  fondoMat = new T.MeshBasicMaterial({ map: ciudad, side: T.BackSide, color: new T.Color(1.7, 1.7, 1.75) });
  const f = new T.Mesh(new T.CylinderGeometry(R, R, y1 - y0, 60, 1, true, Math.PI - Math.PI * 105 / 180, Math.PI * 210 / 180), fondoMat); f.position.y = (y0 + y1) / 2; escena.add(f);
  // vidrio de la sala y del ventanal
  const vid = std({ color: '#0a0d0d', roughness: 0.03, transparent: true, opacity: 0.07, depthWrite: false }), vidrio = (w, h, x, y, z, g) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), vid); o.position.set(x, y, z); o.rotation.y = g; o.material.side = T.DoubleSide; escena.add(o); };
  vidrio(2.2, 2.6, 1.9, 1.3, -3.9, Math.PI / 2); vidrio(2.28, 2.6, 1.9, 1.3, -1.66, Math.PI / 2); vidrio(5.1, 2.6, 4.45, 1.3, 0.9, 0); vidrio(14, 2.1, 0, 1.58, Z0 - 0.08, 0);
  // por dónde no se puede pasar
  [[-4.6, -2.4, 0.85, 1.9], [-5.72, -2.25, 0.7, 0.7], [1.9, -3.9, 0.08, 2.2], [1.9, 0.2, 0.08, 1.4], [4.45, 0.9, 5.1, 0.08], [4.5, -2, 2.6, 1.2], [-4.9, 4.5, 2, 0.9], [-6.2, 2.95, 0.8, 0.8], [-4.85, 2.95, 1.2, 0.6], [-6.73, 0.6, 0.5, 1.9], [-1.35, 4.7, 2.3, 0.6], [-2.85, 4.66, 0.5, 0.5], [-6.45, -4.4, 0.5, 0.5], [1.42, -4.42, 0.5, 0.5], [6.5, 4.45, 0.5, 0.5], [6.5, 0.35, 0.5, 0.5], [-6.55, 2.07, 0.5, 0.5]].forEach(c => choca(...c));
  PUESTOS.forEach(q => { choca(q.x, q.z + q.s * 0.62, 1.5, 0.7); choca(q.x, q.z, 0.5, 0.5); }); SILLAS.forEach(q => choca(q.x, q.z, 0.45, 0.5));
  usables.push(
    { id: 'compu', t: 'Sentarte a la computadora', p: new T.Vector3(-4.45, 1.1, -2.4), r: 2.1 },
    { id: 'tel', t: 'Tomar el teléfono', p: new T.Vector3(-4.8, 0.78, -1.8), r: 1.9 },
    { id: 'junta', t: 'Llamar a junta', p: new T.Vector3(4.5, 0.9, -2), r: 3 },
    { id: 'puerta', t: 'Mantén para apagar la luz e irte', p: new T.Vector3(1.3, 1.15, Z1), r: 2.1 }
  );
}
export const PUESTOS = [{ x: 3, z: 2.1, s: 1 }, { x: 5.2, z: 2.1, s: 1 }, { x: 3, z: 4.15, s: -1 }, { x: 5.2, z: 4.15, s: -1 }];
export const SILLAS = [{ x: 3.9, z: -3, g: 0 }, { x: 5.1, z: -3, g: 0 }, { x: 3.9, z: -1, g: Math.PI }, { x: 5.1, z: -1, g: Math.PI }];
export const CABECERA = new T.Vector3(2.85, 1.3, -2);
export const VISITA = { x: -2.6, z: 2.6, g: -2.2 };

/* ---------- personas ---------- */
export const FICHAS = {
  ines: { n: 'Inés', rol: 'Análisis', tex: 'f005', mov: 'f' }, kenji: { n: 'Kenji', rol: 'Diseño', tex: 'm017', mov: 'm' },
  rodrigo: { n: 'Rodrigo', rol: 'Ventas', tex: 'm025', mov: 'm' }, amara: { n: 'Amara', rol: 'Finanzas', tex: 'f014', mov: 'f' },
  ernesto: { n: 'Ernesto', rol: 'Socio inversionista', tex: 'm004', mov: 'm' }, helena: { n: 'Helena', rol: 'Banco Meridiano', tex: 'f015', mov: 'f' }
};
export const gente = {};
const textura = async (n, color) => { const t = await ltex.loadAsync('gente/' + n); if (color) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
// la piel deja pasar algo de luz: el borde de la sombra se vuelve rojizo en vez de cortarse en negro
function piel(m) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'float crudo = dot( geometryNormal, directLight.direction ); vec3 irradiance = ( vec3( dotNL ) + vec3( 0.32, 0.09, 0.05 ) * ( smoothstep( -0.45, 0.25, crudo ) - smoothstep( 0.05, 0.75, crudo ) ) ) * directLight.color;')); };
}
async function cargarPersona(id, movs) {
  const f = FICHAS[id], g = (await lgltf.loadAsync(`gente/${id}.glb`)).scene, k = f.tex;
  const mats = {};
  const pieles = [];
  g.traverse(o => { if (o.isMesh) pieles.push(o); });
  for (const o of pieles) {
    const n = o.material.name;
    if (!mats[n]) {
      if (/opacity|glasses/.test(n)) mats[n] = std({ map: await textura(`${n}_color.png`.replace('glasses_color', 'glasses_opacity_color'), true), transparent: true, alphaTest: /glasses/.test(n) ? 0 : 0.35, side: T.DoubleSide, roughness: 0.7, depthWrite: !/glasses/.test(n) });
      else mats[n] = std({ map: await textura(n + '_color.jpg', true), normalMap: await textura(n + '_normal.jpg'), roughness: /head/.test(n) ? 0.5 : 0.8 }); if (/head/.test(n)) piel(mats[n]);
    }
    o.material = mats[n]; o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
  }
  g.scale.setScalar(0.01);
  const cont = new T.Group(); cont.add(g); escena.add(cont);
  const mezcla = new T.AnimationMixer(g), acc = {};
  movs[f.mov].forEach(c => { const a = mezcla.clipAction(c); a.setLoop(T.LoopPingPong, Infinity); acc[c.name] = a; });
  const hueso = n => g.getObjectByName('Bip01_' + n);
  const p = { id, ...f, cont, g, mezcla, acc, actual: null, cabeza: hueso('Head'), cuello: hueso('Neck'), quijada: hueso('MJaw'), parpados: [hueso('REyeBlinkTop'), hueso('LEyeBlinkTop')], hablando: false, mira: 0, giroY: 0, giroX: 0, fase: Math.random() * 5, choque: null };
  p.mats = Object.values(mats); gente[id] = p;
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

let blanco, final, lienzoFinal, camFinal, calidad = 1, tiempos = [];
export const foco = { fuerza: 0, meta: 0, dist: 2 };
export const dia = v => { uDia.value = v; };
const FINAL = `
uniform sampler2D tColor, tDepth; uniform vec2 px; uniform float cerca, lejos, foco, fuerza, t; varying vec2 vUv;
float dist(vec2 u){ float z = texture2D(tDepth, u).x * 2.0 - 1.0; return 2.0 * cerca * lejos / (lejos + cerca - z * (lejos - cerca)); }
float disco(float d){ return clamp(abs(d - foco) / d * fuerza, 0.0, 1.0); }
float azar(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + t) * 43758.5453); }
void main(){
  vec3 c = texture2D(tColor, vUv).rgb;
  if (fuerza > 0.01) {
    float d0 = dist(vUv), r0 = disco(d0); float w = 1.0 / (1.0 + dot(c, vec3(0.33))), giro = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.283; vec3 s = c * w;
    for (int i = 1; i < 23; i++) {
      float k = float(i), r = sqrt(k / 22.0), a = k * 2.39996 + giro; vec2 u = vUv + vec2(cos(a), sin(a)) * r * 1.0 * px * 10.0;
      float d1 = dist(u), r1 = disco(d1); float p = d1 > d0 ? min(r1, r0 * 1.2) : r1; p = smoothstep(r - 0.12, r + 0.12, p);
      vec3 m = textureLod(tColor, u, r0 * 1.6).rgb; p /= 1.0 + dot(m, vec3(0.33)); s += m * p; w += p;
    }
    c = s / w;
  }
  // resplandor de la ventana y las lámparas
  vec3 b = vec3(0.0); for (int i = 0; i < 6; i++) { float a = float(i) * 1.047 + 0.3; b += max(textureLod(tColor, vUv + vec2(cos(a), sin(a)) * px * 26.0, 4.0).rgb - 1.1, 0.0) + max(textureLod(tColor, vUv + vec2(sin(a), cos(a)) * px * 70.0, 5.5).rgb - 1.1, 0.0); }
  c += min(b / 12.0, vec3(3.0)) * 0.22;
  vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.55;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), gl_FragColor.rgb, 1.22);
  gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(1.24));
  #include <colorspace_fragment>
  gl_FragColor.rgb += (azar(gl_FragCoord.xy) - 0.5) * 0.022;
}`;
let AN = 1, AL = 1;
export function medir(w, h) {
  AN = w; AL = h;
  render.setPixelRatio(Math.min(devicePixelRatio, tactil ? 1.5 : 1.75) * calidad);
  render.setSize(w, h, false);
  const v = render.getDrawingBufferSize(new T.Vector2()); blanco.setSize(v.x, v.y); final.uniforms.px.value.set(1 / h * v.y / v.x, 1 / h);
  camara.aspect = w / h; camara.fov = w / h < 1.2 ? 72 : 58; camara.updateProjectionMatrix();
}
// el cuarto visto en 360° desde el centro: da reflejos y luz correcta a la gente
async function entorno() {
  const im = (await ltex.loadAsync('escena/entorno.webp')).image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, a = new Float32Array(d.length);
  for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) { const o = (y * c.width + i) * 4, f = ((c.height - 1 - y) * c.width + i) * 4; for (let k = 0; k < 3; k++) { const v = d[o + k] / 255; a[f + k] = v * v * v * v * 16; } const g = a[f] * 0.25 + a[f + 1] * 0.6 + a[f + 2] * 0.15; for (let k = 0; k < 3; k++) a[f + k] += (g * [1.03, 1, 0.95][k] - a[f + k]) * 0.6; a[f + 3] = 1; }
  const tx = new T.DataTexture(a, c.width, c.height, T.RGBAFormat, T.FloatType); tx.mapping = T.EquirectangularReflectionMapping; tx.magFilter = tx.minFilter = T.LinearFilter; tx.needsUpdate = true;
  const pm = new T.PMREMGenerator(render), r = pm.fromEquirectangular(tx).texture; tx.dispose(); return r;
}
let cuadroN = 0;
export async function iniciar(canvas, avance) {
  render = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  render.shadowMap.enabled = true; render.shadowMap.type = T.PCFSoftShadowMap; render.shadowMap.autoUpdate = false;
  render.toneMapping = T.AgXToneMapping; render.toneMappingExposure = 1.7;
  blanco = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: tactil ? 2 : 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) });
  final = new T.ShaderMaterial({ uniforms: { tColor: { value: blanco.texture }, tDepth: { value: blanco.depthTexture }, px: { value: new T.Vector2() }, cerca: { value: camara.near }, lejos: { value: camara.far }, foco: { value: 2 }, fuerza: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FINAL, depthTest: false, depthWrite: false });
  lienzoFinal = new T.Scene(); const pl = new T.Mesh(new T.PlaneGeometry(2, 2), final); pl.frustumCulled = false; lienzoFinal.add(pl); camFinal = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  escena.background = new T.Color('#1d1a17');
  let n = 0; const pasos = 9, listo = p => p.then(v => (avance(++n / pasos), v));
  try { await Promise.all(['700 40px "Familjen Grotesk"', '500 40px "Familjen Grotesk"', '40px "Reenie Beanie"', '500 20px "Martian Mono"'].map(f => document.fonts.load(f))); } catch (x) {}
  const [env] = await Promise.all([listo(entorno()), listo(construir())]);
  escena.environment = env;
  sol = new T.DirectionalLight(new T.Color(1, 0.86, 0.68), 9);
  sol.position.set(-5, 7, -13.5); sol.target.position.set(0.5, -0.5, -2.5); sol.castShadow = true;
  sol.shadow.mapSize.set(tactil ? 1536 : 3072, tactil ? 1536 : 3072); sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.02; sol.shadow.radius = 2.5;
  Object.assign(sol.shadow.camera, { left: -10, right: 10, top: 9, bottom: -8, near: 1, far: 34 }); escena.add(sol, sol.target);
  const movs = {};
  await listo(Promise.all(['f', 'm'].map(async s => { movs[s] = (await lgltf.loadAsync(`gente/mov_${s}.glb`)).animations; movs[s].forEach(c => c.tracks = c.tracks.filter(k => k.name.startsWith('Bip01'))); })));
  await Promise.all(Object.keys(FICHAS).map(id => listo(cargarPersona(id, movs))));
}
export function paso(dt, t) {
  andar(dt);
  for (const id in gente) vivir(gente[id], dt, t);
  const v = uDia.value; sol.intensity = 9 * v; fondoMat.color.setRGB(1.7 * v, 1.7 * v, 1.75 * v); render.toneMappingExposure = 1.7;
  Object.values(gente).forEach(p => p.cont.visible && p.mats.forEach(m => m.envMapIntensity = v * 3.3));
  foco.fuerza += (foco.meta - foco.fuerza) * (1 - Math.exp(-dt * 3));
  final.uniforms.fuerza.value = foco.fuerza; final.uniforms.foco.value += (foco.dist - final.uniforms.foco.value) * (1 - Math.exp(-dt * 5)); final.uniforms.t.value = t % 10;
  if (cuadroN++ % (tactil ? 4 : 2) === 0) render.shadowMap.needsUpdate = true;
  render.setRenderTarget(blanco); render.render(escena, camara); render.setRenderTarget(null); render.render(lienzoFinal, camFinal);
  // si el equipo va justo, baja la resolución antes que la fluidez
  if (dt > 0 && dt <= 0.05 && cuadroN > 60) { tiempos.push(dt); if (tiempos.length === 50) { const m = tiempos.sort((a, b) => a - b)[25]; tiempos = []; if (m > 0.03 && calidad > 0.55) { calidad = Math.max(0.55, calidad - 0.15); medir(AN, AL); } } }
}
