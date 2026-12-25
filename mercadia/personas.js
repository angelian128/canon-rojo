// La gente: cuerpos, caras, pasos y asientos. Quién está y a dónde va lo decide juego.js.
import * as T from 'three';
import { escena, camara, colisiones, ltex, lgltf, std, tenido, fino, jugador } from './oficina.js';
import { S } from './sonido.js';

export const FICHAS = {
  ines: { n: 'Inés', rol: 'Análisis', tex: 'f005', mov: 'f' }, kenji: { n: 'Kenji', rol: 'Diseño', tex: 'm017', mov: 'm' },
  rodrigo: { n: 'Rodrigo', rol: 'Ventas', tex: 'm025', mov: 'm' }, amara: { n: 'Amara', rol: 'Finanzas', tex: 'f014', mov: 'f' },
  ernesto: { n: 'Ernesto', rol: 'Socio inversionista', tex: 'm004', mov: 'm' }, helena: { n: 'Helena', rol: 'Banco Meridiano', tex: 'f015', mov: 'f' }
};
export const gente = {};
const lim = (x, a) => Math.max(-a, Math.min(a, x)), ang = a => Math.atan2(Math.sin(a), Math.cos(a)), acerca = (a, b, k) => a + (b - a) * k;
const ejeY = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), eje = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion();

/* ---------- movimientos ---------- */
// Al sentarse y levantarse, el cuerpo se desplaza dentro del clip. Se recalcula para que la silla sea siempre el origen.
const giroDe = (q, ref) => { const d = q.clone().multiply(ref.clone().invert()); return ang(2 * Math.atan2(d.y, d.w)); };
export function preparar(clips) {
  const de = n => clips.find(c => c.name === n), pista = (c, k) => c.tracks.find(t => t.name === 'Bip01.' + k);
  const llave = (t, i, C) => { const n = t.getValueSize(), k = i < 0 ? t.times.length - 1 : i, r = t.createInterpolant().evaluate(t.times[k]); return new C(...Array.from(r).slice(0, n)); };
  for (const c of clips) for (const t of c.tracks) if (!(t.values instanceof Float32Array)) t.values = Float32Array.from(t.values);
  const pie = llave(pista(de('parado'), 'quaternion'), 0, T.Quaternion), silla = llave(pista(de('sentado'), 'quaternion'), 0, T.Quaternion);
  const c = de('camina'), p = pista(c, 'position'), n = p.times.length, z0 = p.values[2], largo = p.values[n * 3 - 1] - z0;
  for (let i = 0; i < n; i++) p.values[i * 3 + 2] -= z0 + largo * p.times[i] / c.duration;
  const s = de('sienta'), sp = pista(s, 'position'), sq = pista(s, 'quaternion'), fin = llave(sp, -1, T.Vector3), y = -giroDe(llave(sq, -1, T.Quaternion), silla), gira = new T.Quaternion().setFromAxisAngle(ejeY, y), v = new T.Vector3(), q = new T.Quaternion();
  for (let i = 0; i < sp.times.length; i++) { v.fromArray(sp.values, i * 3); v.x -= fin.x; v.z -= fin.z; v.applyQuaternion(gira).toArray(sp.values, i * 3); }
  for (let i = 0; i < sq.times.length; i++) q.fromArray(sq.values, i * 4).premultiply(gira).toArray(sq.values, i * 4);
  const l = de('levanta'), a = llave(sp, 0, T.Vector3), b = llave(pista(l, 'position'), -1, T.Vector3);
  return { clips, vel: largo / c.duration / 100, antes: { x: a.x / 100, z: a.z / 100, g: giroDe(llave(sq, 0, T.Quaternion), pie) }, luego: { x: b.x / 100, z: b.z / 100, g: giroDe(llave(pista(l, 'quaternion'), -1, T.Quaternion), pie) } };
}
const UNA = /sienta|levanta|saluda|rie|duda/;
export function hacer(p, n, mezcla = 0.4, desde) {
  if (p.actual === n) return p.acc[n];
  const a = p.acc[n], v = p.acc[p.actual];
  a.reset(); a.timeScale = UNA.test(n) || n === 'camina' ? 1 : 0.9 + Math.random() * 0.15;
  a.setLoop(UNA.test(n) ? T.LoopOnce : n === 'camina' ? T.LoopRepeat : T.LoopPingPong, UNA.test(n) ? 1 : Infinity); a.clampWhenFinished = true;
  a.play(); a.time = desde ?? (UNA.test(n) || n === 'camina' ? 0 : Math.random() * 3);
  if (v) { if (mezcla) a.crossFadeFrom(v, mezcla); else v.stop(); }
  p.actual = n; return a;
}
const suelta = (p, si = false) => { const r = p.llega; p.llega = p.ruta = null; p.fase2 = null; r?.(si); };
export function poner(p, x, z, giro, sentado) {
  suelta(p); p.cont.visible = true; p.cont.position.set(x, 0, z); p.cont.rotation.y = giro; p.sentado = sentado;
  p.mezcla.stopAllAction(); p.actual = null; hacer(p, sentado ? 'sentado' : 'parado');
}
export const quitar = p => { suelta(p); p.cont.visible = false; };

/* ---------- caminar ---------- */
const PASO = 0.2, NX = 70, NZ = 50, aX = i => -7 + PASO / 2 + i * PASO, aZ = i => -5 + PASO / 2 + i * PASO;
const pasa = (x, z, m = 0.2) => x > -6.8 && x < 6.8 && z > -4.8 && z < 4.85 && !colisiones.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
let mapa = null;
function camino(ax, az, bx, bz) {
  if (!mapa) { mapa = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) mapa[j * NX + i] = pasa(aX(i), aZ(j)) ? 1 : 0; }
  const cerca = (x, z) => { let m = 0, d = 1e9; for (let k = 0; k < mapa.length; k++) if (mapa[k]) { const l = (aX(k % NX) - x) ** 2 + (aZ(Math.floor(k / NX)) - z) ** 2; if (l < d) { d = l; m = k; } } return m; };
  const A = cerca(ax, az), B = cerca(bx, bz), g = new Float32Array(NX * NZ).fill(1e9), de = new Int32Array(NX * NZ).fill(-1), abiertos = new Set([A]); g[A] = 0;
  const h = k => Math.hypot(k % NX - B % NX, Math.floor(k / NX) - Math.floor(B / NX));
  while (abiertos.size) {
    let k = -1, m = 1e9; for (const o of abiertos) { const f = g[o] + h(o); if (f < m) { m = f; k = o; } }
    if (k === B) break; abiertos.delete(k); const i = k % NX, j = Math.floor(k / NX);
    for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) {
      const u = i + di, w = j + dj, n = w * NX + u; if (!(di || dj) || u < 0 || w < 0 || u >= NX || w >= NZ || !mapa[n] || !mapa[j * NX + u] || !mapa[w * NX + i]) continue;
      const c = g[k] + Math.hypot(di, dj); if (c < g[n]) { g[n] = c; de[n] = k; abiertos.add(n); }
    }
  }
  const r = []; for (let k = B; k >= 0; k = de[k]) r.unshift([aX(k % NX), aZ(Math.floor(k / NX))]);
  // quita las esquinas que sobran cuando se ve directo de un punto a otro
  const recto = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.08); for (let i = 0; i <= n; i++) if (!pasa(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, 0.17)) return false; return true; };
  const s = [r[0]]; for (let i = 0; i < r.length - 1;) { let j = r.length - 1; while (j > i + 1 && !recto(r[i], r[j])) j--; s.push(r[j]); i = j; }
  s.push([bx, bz]); return s;
}
// d: { x, z, g, s } a dónde va, hacia dónde mira y si se sienta. Devuelve true si llegó.
const aFase = (p, f) => { p.fase2 = f; p.cuando = 0; };
export function ir(p, d, prisa = 1.12) {
  suelta(p); if (!p.cont.visible) return Promise.resolve(false); p.prisa = prisa; p.meta = d; p.andando = 0; p.espera = 0; p.quejas = 0;
  if (p.sentado && d.s && Math.hypot(d.x - p.cont.position.x, d.z - p.cont.position.z) < 0.05) return Promise.resolve(true);
  aFase(p, p.sentado ? 'levanta' : 'traza'); return new Promise(r => { p.llega = r; });
}
// un punto libre a cierta distancia de ti, del lado por donde viene
export function junto(p, dist) { const a0 = Math.atan2(p.cont.position.x - jugador.x, p.cont.position.z - jugador.z); for (let k = 0; k < 16; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4, x = jugador.x + Math.sin(a) * dist, z = jugador.z + Math.cos(a) * dist; if (pasa(x, z)) return { x, z, g: ang(a + Math.PI) }; } return { x: p.cont.position.x, z: p.cont.position.z, g: ang(a0 + Math.PI) }; }
export function taza(p, si) {
  if (!p.taza) { if (!si) return; const h = p.g.getObjectByName('Bip01_R_Hand'), m = new T.Mesh(new T.CylinderGeometry(3.6, 3.1, 8.4, 20), tenido(std({ color: '#7d3a26', roughness: 0.4 }))); m.castShadow = true; m.position.set(8.5, 3.2, 1); m.rotation.set(Math.PI / 2, 0, 0); h.add(m); p.taza = m; }
  p.taza.visible = si;
}
export const rehacerMapa = () => { mapa = null; };
export function entrarPor(p, x, z, d) { poner(p, x, z, Math.PI, false); return ir(p, d); }
const pone = (p, o) => { const g = p.cont.rotation.y, s = Math.sin(g), c = Math.cos(g); p.cont.position.x += o.x * c + o.z * s; p.cont.position.z += o.z * c - o.x * s; p.cont.rotation.y = ang(g + o.g); };
function viajar(p, dt) {
  const c = p.cont, d = p.meta, S0 = p.mv.antes; p.cuando += dt;
  if (p.fase2 === 'levanta') {
    const a = hacer(p, 'levanta', 0.25); a.timeScale = 1.7;
    if (a.time >= a.getClip().duration - 0.04) { pone(p, p.mv.luego); p.sentado = false; hacer(p, 'parado', 0, 0); aFase(p, 'traza'); }
  } else if (p.fase2 === 'traza') {
    let x = d.x, z = d.z; p.gf = d.g; if (d.s) { const s = Math.sin(d.g), q = Math.cos(d.g); x += S0.x * q + S0.z * s; z += S0.z * q - S0.x * s; p.gf = d.g + S0.g; }
    p.ruta = camino(c.position.x, c.position.z, x, z); if (d.fuera) p.ruta.push([d.x, d.fuera]); aFase(p, 'anda');
  } else if (p.fase2 === 'anda') {
    let q = p.ruta[0], dx = q[0] - c.position.x, dz = q[1] - c.position.z, l = Math.hypot(dx, dz); const ult = p.ruta.length === 1;
    if (l < (ult ? 0.04 : 0.22)) { p.ruta.shift(); if (!p.ruta.length) { hacer(p, 'parado', 0.3, 0); aFase(p, 'gira'); } return; }
    const dif = ang(Math.atan2(dx, dz) - c.rotation.y); c.rotation.y += lim(dif, dt * (l < 0.4 ? 9 : 4.5));
    // cede el paso si estás enfrente; si no te quitas, te rodea despacio
    const jx = jugador.x - c.position.x, jz = jugador.z - c.position.z, tapa = !jugador.toma && Math.hypot(jx, jz) < 0.85 && jx * dx + jz * dz > 0 && p.quejas < 2.2;
    if (tapa) p.quejas += dt;
    p.andando = acerca(p.andando, tapa ? 0 : Math.max(0, Math.cos(dif)) * (ult && l < 0.5 ? 0.45 + l : 1), 1 - Math.exp(-dt * 6));
    if (p.andando < 0.06 && tapa) hacer(p, 'parado', 0.3, 0); else { const a = hacer(p, 'camina', 0.3); a.timeScale = Math.max(0.35, p.andando) * p.prisa; }
    const k = Math.min(l, p.mv.vel * p.andando * p.prisa * dt); c.position.x += dx / l * k; c.position.z += dz / l * k;
    p.huella = (p.huella || 0) + k; if (p.huella > p.mv.vel * 0.6) { p.huella = 0; const lejos = Math.hypot(jx, jz); if (lejos < 7) S.paso(0.75 / (1 + lejos * 0.7)); }
  } else if (p.fase2 === 'gira') {
    const f = ang(p.gf - c.rotation.y); c.rotation.y += lim(f, dt * 4); if (Math.abs(f) > 0.02 || p.cuando < 0.32) return;
    if (!d.s) return suelta(p, true);
    c.position.set(d.x, 0, d.z); c.rotation.y = d.g; p.sentado = true; hacer(p, 'sienta', 0).timeScale = 1.6; aFase(p, 'sienta');
  } else if (p.fase2 === 'sienta') { const a = p.acc.sienta; if (a.time >= a.getClip().duration - 0.05) { hacer(p, 'sentado', 0.35, 0); suelta(p, true); } }
}

/* ---------- cuerpo y cara ---------- */
const textura = async (n, color) => { const t = await ltex.loadAsync('gente/' + n); if (color) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
// la piel deja pasar algo de luz: el borde de la sombra se vuelve rojizo en vez de cortarse en negro. Los poros rompen el brillo parejo.
const piel = m => tenido(m, s => { s.fragmentShader = s.fragmentShader
  .replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'float crudo = dot( geometryNormal, directLight.direction ); vec3 irradiance = ( vec3( dotNL ) + vec3( 0.32, 0.09, 0.05 ) * ( smoothstep( -0.45, 0.25, crudo ) - smoothstep( 0.05, 0.75, crudo ) ) ) * directLight.color;'))
  .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nvec2 poro = floor(vMapUv * 900.0); float gr = fract(sin(dot(poro, vec2(12.9898, 78.233))) * 43758.5453); roughnessFactor = clamp(roughnessFactor + (gr - 0.5) * 0.16, 0.2, 1.0);'); });
const CARA = ['LMouthCorner', 'RMouthCorner', 'LUpperlip', 'RUpperlip', 'MUpperLip', 'MBottomLip', 'LMouthBottom', 'RMouthBottom', 'LCheek', 'RCheek', 'LInnerEyebrow', 'RInnerEyebrow', 'LOuterEyebrow', 'ROuterEyebrow', 'MMiddleEyebrow', 'REyeBlinkBottom', 'LEyeBlinkBottom'];
export async function cargarPersona(id, mov) {
  const f = FICHAS[id], g = (await lgltf.loadAsync(`gente/${id}.glb`)).scene, mats = {}, pieles = [];
  g.traverse(o => { if (o.isMesh) pieles.push(o); });
  for (const o of pieles) {
    const n = o.material.name, cab = /head/.test(n);
    if (!mats[n]) {
      if (/opacity|glasses/.test(n)) { const lente = /glasses/.test(n); mats[n] = std({ map: await textura(lente ? `${n}_color.png`.replace('glasses_color', 'glasses_opacity_color') : fino() ? n + '_color_g.webp' : n + '_color.png', true), transparent: true, alphaTest: lente ? 0 : 0.5, side: T.DoubleSide, roughness: lente ? 0.15 : 0.5, depthWrite: !lente }); if (!lente) { mats[n].transparent = false; mats[n].alphaToCoverage = true; } tenido(mats[n]); }
      else { mats[n] = std({ map: await textura(cab && fino() ? n + '_color_g.webp' : n + '_color.jpg', true), normalMap: await textura(cab && fino() ? n + '_normal_g.webp' : n + '_normal.jpg'), roughness: cab ? 0.52 : 0.82 }); (cab ? piel : tenido)(mats[n]); }
    }
    o.material = mats[n]; o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
  }
  g.scale.setScalar(0.01);
  const cont = new T.Group(); cont.add(g); escena.add(cont); cont.updateMatrixWorld(true);
  const mezcla = new T.AnimationMixer(g), acc = {}; mov.clips.forEach(c => { acc[c.name] = mezcla.clipAction(c); });
  const hueso = n => g.getObjectByName('Bip01_' + n);
  const p = { id, ...f, cont, g, mezcla, acc, mv: mov, actual: null, cabeza: hueso('Head'), cuello: hueso('Neck'), pecho: hueso('Spine2'), quijada: hueso('MJaw'), ojos: [hueso('REye'), hueso('LEye')], parpados: [hueso('REyeBlinkTop'), hueso('LEyeBlinkTop')], hablando: null, giroY: 0, giroX: 0, ojoY: 0, ojoX: 0, salta: [0, 0], fase: Math.random() * 50, pest: 1 + Math.random() * 3, abre: 0, ancho: 0, sonrie: 0, ceja: 0, animo: { sonrie: 0.15, ceja: 0 }, cara: {}, huella: 0 };
  // desplazamientos de cada punto de la cara, en centímetros, medidos en su propio hueso
  for (const n of CARA) { const h = hueso(n); if (!h) continue; h.parent.getWorldQuaternion(q1).invert(); const e = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(q1); p.cara[n] = { h, b: h.position.clone(), x: e(1, 0, 0), y: e(0, 1, 0), z: e(0, 0, 1), o: new T.Vector3() }; }
  // brillo húmedo del ojo: una córnea transparente sobre cada globo
  const cornea = std({ color: '#000', transparent: true, opacity: 0.16, roughness: 0.04, depthWrite: false });
  p.ojos.forEach(o => { if (!o) return; o.getWorldPosition(v1); const m = new T.Mesh(new T.SphereGeometry(1.24, 18, 12), cornea); m.castShadow = false; o.add(m); m.scale.setScalar(1 / o.getWorldScale(v2).x / 100); });
  p.fijos = [p.cuello, p.cabeza, p.quijada, ...p.ojos, ...p.parpados].filter(Boolean).map(h => [h, h.quaternion.clone()]);
  p.mats = Object.values(mats); gente[id] = p; hacer(p, 'parado'); return p;
}
function girarMundo(h, e, a) { h.parent.getWorldQuaternion(q1); h.getWorldQuaternion(q2); q2.premultiply(q3.setFromAxisAngle(e, a)); h.quaternion.copy(q1.invert().multiply(q2)); h.updateMatrixWorld(true); }
export const rostro = p => { p.g.updateMatrixWorld(true); return p.cabeza.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.05, 0)); };
export const ajuste = { quijada: 0.24, parpado: 0.35 };
export function vivir(p, dt, t) {
  if (!p.cont.visible) return;
  if (p.fase2) viajar(p, dt); else if (p.volteo !== undefined && !p.sentado) p.cont.rotation.y += lim(ang(p.volteo - p.cont.rotation.y), dt * 2.6);
  for (const [h, q] of p.fijos) h.quaternion.copy(q);   // el mezclador no repone los huesos que no cambian: se deshace lo girado a mano
  p.mezcla.update(dt); for (const [h, q] of p.fijos) q.copy(h.quaternion);
  p.g.updateMatrixWorld(true);
  const lejos = Math.hypot(camara.position.x - p.cont.position.x, camara.position.z - p.cont.position.z);
  // cabeza y ojos: primero llegan los ojos, después el cuello
  const gira = p.cont.rotation.y; let my = 0, mx = 0;
  p.cabeza.getWorldPosition(v1); v2.copy(p.objetivo || camara.position).sub(v1); const rel = ang(Math.atan2(v2.x, v2.z) - gira);
  const quiere = p.objetivo || (p.mirar !== undefined ? p.mirar : lejos < (p.fase2 ? 3 : 4)) && Math.abs(rel) < 1.7;
  if (quiere) { my = lim(rel, 1.05); mx = lim(-Math.atan2(v2.y, Math.hypot(v2.x, v2.z)), 0.35); }
  const s = 1 - Math.exp(-dt * 3.6), so = 1 - Math.exp(-dt * 16); p.giroY += (my - p.giroY) * s; p.giroX += (mx - p.giroX) * s;
  // al hablar, la cabeza acompaña las sílabas fuertes
  const b = p.hablando?.boca?.(t) || null, ab = b ? b.abre : 0; p.abre += (ab - p.abre) * (1 - Math.exp(-dt * 22)); p.ancho += ((b ? b.ancho : 0) - p.ancho) * (1 - Math.exp(-dt * 14));
  p.nod = acerca(p.nod || 0, ab, 1 - Math.exp(-dt * 5));
  const a = gira + p.giroY; eje.set(Math.cos(a), 0, -Math.sin(a));
  girarMundo(p.cuello, ejeY, p.giroY * 0.4); girarMundo(p.cabeza, ejeY, p.giroY * 0.45 + Math.sin(t * 0.7 + p.fase) * 0.025); girarMundo(p.cabeza, eje, p.giroX * 0.8 + p.nod * 0.07 + Math.sin(t * 0.43 + p.fase) * 0.015);
  if (lejos > 6.5) return;   // de lejos no se nota la cara
  if (t > (p.salto || 0)) { p.salto = t + 0.5 + Math.random() * 2.2; p.salta = Math.random() < 0.72 && quiere ? [(Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.04] : [(Math.random() - 0.5) * 0.5, (Math.random() - 0.6) * 0.18]; }
  p.ojoY += (lim(my - p.giroY * 0.85 + p.salta[0], 0.45) - p.ojoY) * so; p.ojoX += (lim(mx - p.giroX * 0.8 + p.salta[1], 0.25) - p.ojoX) * so;
  for (const o of p.ojos) if (o) { girarMundo(o, ejeY, p.ojoY); girarMundo(o, eje, p.ojoX); }
  if (p.quijada) p.quijada.rotateZ(ajuste.quijada * p.abre);
  p.pest -= dt; const pk = p.pest < 0.16 ? Math.sin(Math.max(0, p.pest) / 0.16 * Math.PI) : 0; if (p.pest <= 0) p.pest = Math.random() < 0.15 ? 0.3 : 1.6 + Math.random() * 4.2;
  const baja = pk + Math.max(0, p.ojoX) * 0.7 + 0.05; p.parpados.forEach(h => h && h.rotateZ(-ajuste.parpado * Math.min(1, baja)));
  const sm = 1 - Math.exp(-dt * 3); p.sonrie += (p.animo.sonrie - p.sonrie) * sm; p.ceja += (p.animo.ceja + p.nod * 0.35 - p.ceja) * (1 - Math.exp(-dt * 6));
  const r = p.sonrie, w = p.ancho, ap = p.abre, m = (n, x, y, z) => { const c = p.cara[n]; if (c) { c.h.position.copy(c.b).addScaledVector(c.x, x).addScaledVector(c.y, y).addScaledVector(c.z, z); } };
  for (const [L, k] of [['L', 1], ['R', -1]]) {   // + hacia la izquierda de la persona
    m(L + 'MouthCorner', k * (r * 0.42 + w * 0.32), r * 0.42 - ap * 0.12, -r * 0.18 - w * 0.15); m(L + 'Cheek', k * r * 0.12, r * 0.3, r * 0.15);
    m(L + 'Upperlip', k * w * 0.12, ap * 0.12 + r * 0.06, -w * 0.15); m(L + 'MouthBottom', k * w * 0.14, -ap * 0.05 + r * 0.1, -w * 0.15);
    m(L + 'InnerEyebrow', 0, p.ceja * 0.3, 0); m(L + 'OuterEyebrow', 0, p.ceja * 0.2 + Math.max(0, p.ceja) * 0.1, 0); m(L + 'EyeBlinkBottom', 0, r * 0.1, 0);
  }
  m('MUpperLip', 0, ap * 0.14, -w * 0.18); m('MBottomLip', 0, -ap * 0.06, -w * 0.18); m('MMiddleEyebrow', 0, p.ceja * 0.22, 0);
}
