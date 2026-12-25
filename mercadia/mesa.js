// La junta: expedientes, bolsas y etiqueta de precio que se toman de la mesa y se ponen en el plan.
import * as O from './oficina.js';
import { S } from './sonido.js';
import { din, limita } from './papeles.js';
import { SEGMENTOS, FIJOS, margen, tope } from './simulacion.js';
const { T, LETRA, TINTA, AZUL } = O;
const ALTO = 0.762, PLAN = new T.Vector3(3.46, ALTO, -2);
const grupo = new T.Group(); grupo.visible = false; O.escena.add(grupo);
const plano = (q => (z = 0) => new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, -Math.PI / 2, z, 'YXZ')))();
const rayo = new T.Raycaster(), tablero = new T.Plane(new T.Vector3(0, 1, 0), -(ALTO + 0.07));
let cosas = [], plan, puestas = {}, tomada = null, leyendo = null, abajo = null, ui, tiempo = 0, bajado = false;
const papelMat = (tx, r = 0.75) => O.tenido(new T.MeshStandardMaterial({ map: tx, roughness: r, side: T.DoubleSide, envMapIntensity: 4.6, emissive: '#fff', emissiveMap: tx, emissiveIntensity: 0.16 }));
function hoja(l, w, h) { const g = new T.PlaneGeometry(w, h, 8, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.pow(p.getX(i) / w, 2) * 0.012 + Math.pow(Math.max(0, p.getY(i) / h), 3) * 0.02); g.computeVertexNormals(); const m = new T.Mesh(g, papelMat(l.tx)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
const quita = o => { grupo.remove(o); o.traverse(m => { if (m.isMesh) { m.geometry !== O.bolsaBase.geometry && m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } }); };

const FICHA = {
  est: { quien: 'Vale, 20 años', voz: '«Entre camiones y copias, el café tiene que rendir.»', datos: ['Compra en montón y por precio', 'Vive en redes', 'Perdona un café sencillo'] },
  ofi: { quien: 'Marcos, 34 años', voz: '«Si se acaba el café en lunes, se arruina la semana.»', datos: ['Quiere que nunca falte', 'Lo busca en internet', 'Nota si baja la calidad'] },
  con: { quien: 'Iñaki, 41 años', voz: '«¿Quién lo tostó, y qué día?»', datos: ['Son pocos y exigentes', 'Le cree a creadores que sigue', 'Un café regular lo ahuyenta'] }
};
function expediente(k, e, foto) {
  const l = O.lienzo(720, 960), x = l.ctx, f = FICHA[k];
  x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, 720, 960); x.strokeStyle = '#d9dcdf'; x.lineWidth = 2; for (let y = 460; y < 940; y += 62) { x.beginPath(); x.moveTo(44, y); x.lineTo(676, y); x.stroke(); }
  x.save(); x.translate(200, 216); x.rotate(-0.03); x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 14; x.fillRect(-150, -166, 300, 340); x.shadowBlur = 0; x.drawImage(foto, -134, -150, 268, 268); x.restore();
  x.fillStyle = '#9a9ea5'; x.fillRect(180, 34, 34, 60); x.fillStyle = '#c8ccd2'; x.fillRect(186, 38, 22, 50);
  x.fillStyle = TINTA; x.font = `700 47px ${LETRA.titulo}`; O.parrafo(x, SEGMENTOS[k].n, 390, 110, 300, 50); x.font = `500 28px ${LETRA.titulo}`; x.fillText(f.quien, 390, 224); x.font = `italic 500 27px ${LETRA.titulo}`; O.parrafo(x, f.voz, 390, 278, 296, 35);
  x.fillStyle = x.strokeStyle = '#12309f'; x.lineWidth = 1.6; x.font = `58px ${LETRA.mano}`; const tr = (t, a, b) => { x.fillText(t, a, b); x.strokeText(t, a, b); }; f.datos.forEach((d, i) => tr(d, 52, 512 + i * 62));
  const g = e.gente[k], base = SEGMENTOS[k].wtp; x.fillStyle = x.strokeStyle = e.estudio ? TINTA : '#c01c14';
  tr(e.estudio ? `Pagan hasta ${din(tope(e, k))}` : `¿Pagan ${din(base * 0.8)} o ${din(base * 1.25)}?`, 52, 760); tr(e.estudio ? `Hay ${g.tope} a nuestro alcance` : 'Cuántos son: ni idea', 52, 822);
  x.font = `500 22px ${LETRA.titulo}`; x.fillText(e.estudio ? 'Fuente: Pulso Investigación, 600 encuestas' : 'Sin estudio de mercado', 52, 900); return l;
}
function pintaPlan(marca) {
  const { ctx: x, tx } = plan.l; x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, 1200, 860); x.fillStyle = TINTA; x.font = `700 60px ${LETRA.titulo}`; x.fillText('Plan de la semana', 60, 96); x.fillRect(60, 122, 1080, 5);
  [['Para quién', puestas.seg], ['Qué le decimos', puestas.msj], ['A cuánto', puestas.precio]].forEach(([t, v], i) => {
    const a = 60 + i * 372, sig = marca && i === marca - 1; x.fillStyle = sig ? '#fff04d' : '#eef0f1'; x.fillRect(a, 160, 336, 620); x.fillStyle = TINTA; x.font = `500 34px ${LETRA.titulo}`; x.fillText(t, a + 20, 212);
    if (v) { x.fillStyle = AZUL; x.font = `64px ${LETRA.mano}`; O.parrafo(x, v, a + 22, 660, 300, 54); }
  }); tx.needsUpdate = true;
}
function cosa(o, casa, giro, datos) { grupo.add(o); o.position.copy(casa); o.quaternion.copy(giro); o.position.y += 0.02; const c = { o, casa, giro, meta: casa.clone(), mq: giro.clone(), esc: 1, ...datos }; o.traverse(m => m.userData.cosa = c); cosas.push(c); return c; }
export function abrir(interfaz) {
  ui = interfaz; cerrar(); grupo.visible = true; puestas = {};
  const l = O.lienzo(1200, 860); plan = { l, o: hoja(l, 0.62, 0.444) }; plan.o.position.copy(PLAN); plan.o.quaternion.copy(plano()); grupo.add(plan.o); pintaPlan(1);
}
export function cerrar() { [...grupo.children].forEach(quita); cosas = []; tomada = leyendo = abajo = null; grupo.visible = false; }
const casaDe = i => new T.Vector3(3.98 + (i === 1 ? 0.03 : 0), ALTO + 0.004, -2.42 + i * 0.42);
let resuelve;
const decide = () => new Promise(r => { resuelve = r; });
export async function publico(e, fotos) {
  ['est', 'ofi', 'con'].forEach((k, i) => cosa(hoja(expediente(k, e, fotos[k]), 0.27, 0.36), casaDe(i), plano((i - 1) * -0.07), { k, w: 0.27, alto: 0 }));
  pintaPlan(1); const k = await decide(); puestas.seg = SEGMENTOS[k].n; deja(k, 0, 0.42); pintaPlan(2); return k;
}
export async function mensaje() {
  ['precio', 'practico', 'origen'].forEach((k, i) => { const o = O.bolsaBase.clone(); o.material = O.tenido(new T.MeshStandardMaterial({ map: O.etiqueta(i), roughness: 0.4, envMapIntensity: 3.4 })); o.material.map.flipY = false; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; cosa(o, casaDe(i).setX(3.95), new T.Quaternion().setFromEuler(new T.Euler(0, -Math.PI / 2 + (i - 1) * 0.16, 0)), { k, bolsa: true, alto: 0.12 }); });
  const k = await decide(); puestas.msj = { precio: 'que sí les alcanza', practico: 'sin salir', origen: 'origen único' }[k]; deja(k, 1, 0.8); pintaPlan(3); return k;
}
// La etiqueta: deslizas a los lados y el precio corre; Amara hace la cuenta en su libreta.
export async function precio(e, seg) {
  const l = O.lienzo(640, 360), n = O.lienzo(520, 660), cinco = v => Math.round(v / 5) * 5; let v = cinco(e.precio), visto = 0;
  const c = cosa(hoja(l, 0.2, 0.1125), casaDe(1), plano(), { k: 'precio', w: 0.2, alto: 0, dial: true });
  const lib = cosa(hoja(n, 0.17, 0.216), new T.Vector3(3.9, ALTO + 0.004, -1.62), plano(-0.1), { k: 'libreta', fija: true, alto: 0 });
  const pinta = () => {
    let x = l.ctx; x.fillStyle = '#fff04d'; x.fillRect(0, 0, 640, 360); x.fillStyle = '#17181b'; x.beginPath(); x.arc(48, 180, 17, 0, 7); x.fill(); x.fillStyle = TINTA; x.textAlign = 'center'; x.font = `700 200px ${LETRA.titulo}`; x.fillText(din(v), 340, 232); x.font = `500 32px ${LETRA.titulo}`; x.fillText('la bolsa de 250 g', 340, 296);
    x.globalAlpha = 0.45; x.font = `700 52px ${LETRA.titulo}`; x.fillText('‹', 100, 200); x.fillText('›', 606, 200); x.globalAlpha = 1; x.textAlign = 'left'; l.tx.needsUpdate = true;
    x = n.ctx; x.fillStyle = '#fff7b8'; x.fillRect(0, 0, 520, 660); x.fillStyle = '#d4281f'; x.fillRect(56, 0, 2, 660); x.strokeStyle = '#bcd0e0'; for (let y = 90; y < 650; y += 62) { x.beginPath(); x.moveTo(0, y); x.lineTo(520, y); x.stroke(); }
    const m = margen(e, v); x.font = `56px ${LETRA.mano}`; x.fillStyle = TINTA; x.fillText(`precio   ${din(v)}`, 76, 80); x.fillText(`café    -${din(e.costo)}`, 76, 142); x.fillText('envío    -$22', 76, 204); x.fillRect(76, 218, 330, 4); x.fillStyle = m > 0 ? AZUL : '#d4281f'; x.fillText(m > 0 ? `nos deja  ${din(m)}` : `perdemos ${din(-m)}`, 76, 270);
    x.fillStyle = TINTA; O.parrafo(x, m > 0 ? `con ${Math.ceil(FIJOS / m)} clientes salimos tablas (sin anuncios)` : 'así, entre más vendes, más pierdes', 76, 390, 420, 58); n.tx.needsUpdate = true;
  };
  c.valor = () => v; c.mueve = d => { const a = limita(cinco(v + d * 5), 90, 420); if (a === v) return; v = a; S.rueda(); pinta(); const r = v / SEGMENTOS[seg].wtp, z = margen(e, v) <= 0 ? 1 : r < 0.72 ? 2 : r > 1.22 ? 4 : 3; if (z !== visto) { visto = z; ui.opina('precio' + z); } };
  pinta(); await new Promise(r => setTimeout(r, 500)); leer(c); lib.sujeta = [-0.215, 0.0];
  await decide(); puestas.precio = din(v); lib.sujeta = null; lib.meta.copy(lib.casa); deja('precio', 2, 0.75); pintaPlan(0); return v;
}
function deja(k, i, esc) {
  leyendo = tomada = null; S.deja();
  cosas.forEach(c => { if (c.lista || c.fija) return; if (c.k === k) { c.lista = true; c.esc = esc; c.meta.set(PLAN.x + (c.bolsa ? -0.03 : 0.035), ALTO + 0.012, PLAN.z - 0.195 + i * 0.192); c.mq.copy(c.bolsa ? c.giro : plano((i - 1) * 0.05)); } else { c.fuera = true; c.meta.set(4.55, ALTO + 0.01, c.casa.z); c.mq.copy(c.giro); } });
}
function leer(c) { if (leyendo && leyendo !== c) suelta(leyendo); leyendo = c; S.papel(); ui.lee(c.k, true); }
function suelta(c) { c.meta.copy(c.casa); c.mq.copy(c.giro); if (leyendo === c) leyendo = null; ui.lee(c.k, false); }
export function ponLeida() { if (leyendo && resuelve) { const k = leyendo.k, r = resuelve; resuelve = null; ui.lee(k, false); r(k); } }
export function dejaLeida() { if (leyendo && !leyendo.dial) suelta(leyendo); }
export const lista = () => cosas.filter(c => !c.lista && !c.fija && !c.fuera);
export function ver(i) { const c = lista()[i]; if (c) leer(c); }
export const valor = () => leyendo?.valor?.();
export function gira(d) { if (leyendo?.dial) leyendo.mueve(d); }
const pega = ndc => { rayo.setFromCamera(ndc, O.camara); return rayo.intersectObjects(lista().map(c => c.o), true)[0]?.object.userData.cosa; };
export function baja(ndc, px) { const c = pega(ndc); abajo = { c, px, x0: px[0], y0: px[1], resto: 0 }; if (!c && leyendo && !leyendo.dial) { suelta(leyendo); abajo = null; } }
export function mueve(ndc, px) {
  if (!abajo) return; const dx = px[0] - abajo.x0, dy = px[1] - abajo.y0;
  if (leyendo?.dial) { abajo.resto += px[0] - abajo.px[0]; const n = Math.trunc(abajo.resto / 13); if (n) { abajo.resto -= n * 13; leyendo.mueve(n); } abajo.px = px; return; }
  if (abajo.c && !tomada && Math.hypot(dx, dy) > 12) { tomada = abajo.c; if (leyendo) { ui.lee(leyendo.k, false); leyendo = null; } S.papel(); }
  if (tomada) { rayo.setFromCamera(ndc, O.camara); const p = rayo.ray.intersectPlane(tablero, new T.Vector3()); if (p) { p.x = limita(p.x, 3.1, 4.6); p.z = limita(p.z, -2.7, -1.3); tomada.meta.copy(p); tomada.mq.copy(tomada.giro); const s = Math.abs(p.x - PLAN.x) < 0.26 && Math.abs(p.z - PLAN.z) < 0.36; if (s !== bajado) { bajado = s; plan.o.material.color.set(s ? '#fffbd0' : '#fff'); } } }
}
export function sube() {
  if (!abajo) return; const c = abajo.c; abajo = null;
  if (tomada) { const t = tomada; tomada = null; plan.o.material.color.set('#fff'); if (bajado && resuelve) { bajado = false; const r = resuelve; resuelve = null; r(t.k); } else suelta(t); bajado = false; return; }
  if (c && !leyendo?.dial) { if (leyendo === c) suelta(c); else leer(c); }
}
const v = new T.Vector3(), d = new T.Vector3(), lado = new T.Vector3(), arriba = new T.Vector3();
// por dónde agarras lo que traes en la mano
export function agarre() { const c = tomada || leyendo; if (!c || c.fija) return null; const der = new T.Vector3(1, 0, 0).applyQuaternion(O.camara.quaternion), arr = new T.Vector3(0, 1, 0).applyQuaternion(O.camara.quaternion), b = new T.Box3().setFromObject(c.o).getSize(new T.Vector3()), w = c.w ? c.w * 0.47 : Math.max(b.x, b.z) * 0.4; return c.o.position.clone().addScaledVector(der, w).addScaledVector(arr, c.w ? -c.w * 0.32 : 0.02); }
export function paso(dt) {
  if (!grupo.visible) return; tiempo += dt; const k = 1 - Math.exp(-dt * 9), cam = O.camara, f = cam.aspect < 1.9 ? 1 : 0.94;
  cam.getWorldDirection(d); lado.set(1, 0, 0).applyQuaternion(cam.quaternion); arriba.set(0, 1, 0).applyQuaternion(cam.quaternion);
  for (const c of cosas) {
    if (c === leyendo || c.sujeta) { const [a, b] = c.sujeta || [c.dial ? 0.06 : 0, 0], z = (c.dial || c.sujeta ? 0.4 : c.bolsa ? 0.44 : 0.4) * f; c.meta.copy(cam.position).addScaledVector(d, z).addScaledVector(lado, a).addScaledVector(arriba, b + (c.bolsa ? -0.115 : c.dial || c.sujeta ? 0.02 : 0.016) + Math.sin(tiempo * 1.3) * 0.0015); c.mq.copy(cam.quaternion); if (c.bolsa) c.mq.multiply(new T.Quaternion().setFromEuler(new T.Euler(0.05, Math.sin(tiempo * 0.7) * 0.32, 0))); }
    c.o.position.lerp(c.meta, k); c.o.quaternion.slerp(c.mq, k); const s = c.o.scale.x + (c.esc - c.o.scale.x) * k; c.o.scale.setScalar(s);
  }
}
