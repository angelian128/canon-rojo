// Cosas que el equipo va trayendo cuando el negocio mejora. Se quedan el resto de la partida.
import * as O from './oficina.js';
const { T } = O;
export const MEJORAS = [
  { id: 'marco', si: r => r.ganancia > 0, quien: 'kenji', t: 'Enmarqué tu primera semana con ganancia. Está junto a la puerta.' },
  { id: 'bocina', si: (r, e) => r.clientes >= 240 || e.hechos.mejoras?.marco && r.ganancia > 3000, quien: 'rodrigo', t: 'Trajimos una bocina. Con tantos clientes, ya nos la ganamos.' },
  { id: 'carrito', si: r => r.ganancia >= 6000, quien: 'ines', t: 'Llegó un carrito de café nuevo. Está junto a la ventana.' },
  { id: 'tiro', si: r => r.ganancia >= 12000, quien: 'rodrigo', t: 'Con esta ganancia alcanzó para un tiro al blanco. ¿Jugamos?' }
];
const MODELO = { bocina: ['bocina', -0.5, 0.92, 4.74, Math.PI + 0.25, 0.42], carrito: ['carrito', -0.9, 0, -4.35, 0.05, 1.05], tiro: ['tiro', -6.1, 1.72, 4.955, Math.PI, 0.46] }, LUZ = { bocina: 0.4, carrito: 0.34, tiro: 0.34 };
const puestas = {}; let sombra;
function mancha(w, d, x, z) {   // la sombra de contacto de lo que llegó después del horneado
  if (!sombra) { const l = O.lienzo(128, 128), g = l.ctx.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.6, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.ctx.fillStyle = g; l.ctx.fillRect(0, 0, 128, 128); sombra = l.tx; }
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: sombra, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, z); return m;
}
function hornea(o, v) { const n = o.geometry.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([v, v * 0.98, v * 0.95, v * 0.85], i * 4); o.geometry.setAttribute('luz', new T.BufferAttribute(a, 4)); o.material = O.horneado(o.material.clone(), false); o.castShadow = o.receiveShadow = true; }
async function trae(id, e) {
  const g = new T.Group();
  if (id === 'marco') {
    const l = O.lienzo(520, 680), x = l.ctx, r = e.hechos.mejoras.marco; x.fillStyle = '#f6f5f0'; x.fillRect(0, 0, 520, 680); x.fillStyle = '#fdfdfc'; x.shadowColor = '#0006'; x.shadowBlur = 14; x.fillRect(90, 80, 340, 470); x.shadowBlur = 0; x.fillStyle = O.TINTA; x.textAlign = 'center';
    x.font = `700 34px ${O.LETRA.ticket}`; x.fillText('CAFÉ SERENO', 260, 150); x.font = `500 21px ${O.LETRA.ticket}`; x.fillText(`Semana ${r.s}`, 260, 196); x.fillRect(124, 222, 272, 3); x.font = `700 30px ${O.LETRA.ticket}`; x.fillText('GANASTE', 260, 300); x.font = `700 44px ${O.LETRA.ticket}`; x.fillText('$' + Math.round(r.g).toLocaleString('es-MX'), 260, 366);
    O.sello(x, 260, 462, 38, O.AZUL, '#fdfdfc'); x.fillStyle = O.AZUL; x.font = `64px ${O.LETRA.mano}`; x.fillText('la primera', 260, 628);
    const f = new T.Mesh(new T.PlaneGeometry(0.34, 0.445), new T.MeshStandardMaterial({ map: l.tx, roughness: 0.4 })), b = new T.Mesh(new T.BoxGeometry(0.38, 0.485, 0.025), new T.MeshStandardMaterial({ color: '#1a1a1c', roughness: 0.5 })); f.position.z = 0.0135; g.add(b, f); g.position.set(-0.05, 1.62, 4.985); g.rotation.y = Math.PI;
    g.traverse(o => o.isMesh && hornea(o, 0.33));
  } else {
    const [n, x, y, z, giro, alto] = MODELO[id], m = (await O.lgltf.loadAsync(`escena/${n}.glb`)).scene, c = new T.Box3().setFromObject(m), t = c.getSize(new T.Vector3()), k = alto / (id === 'bocina' ? t.x : t.y);
    m.scale.multiplyScalar(k); m.position.set(-(c.min.x + c.max.x) / 2 * k, -(id === 'tiro' ? (c.min.y + c.max.y) / 2 : c.min.y) * k, id === 'tiro' ? -c.min.z * k : -(c.min.z + c.max.z) / 2 * k); g.add(m); g.position.set(x, y, z); g.rotation.y = giro; m.traverse(o => o.isMesh && hornea(o, LUZ[id]));
    if (id === 'carrito') { g.userData.mancha = mancha(t.x * k * 1.35, t.z * k * 1.6, x, z); O.escena.add(g.userData.mancha); O.choca(x, z, t.x * k, t.z * k); O.rehacerMapa(); }
  }
  O.escena.add(g); return g;
}
// deja la oficina como dice la partida
export function acomodarMejoras(e) {
  const t = e.hechos.mejoras || {};
  for (const m of MEJORAS) {
    if (t[m.id] && !puestas[m.id]) { puestas[m.id] = 1; trae(m.id, e).then(g => { puestas[m.id] = g; g.visible = !!e.hechos.mejoras?.[m.id]; }).catch(() => { delete puestas[m.id]; }); }
    const g = puestas[m.id]; if (g?.isObject3D) { g.visible = !!t[m.id]; if (g.userData.mancha) g.userData.mancha.visible = g.visible; if (m.id === 'marco' && !t.marco) { O.escena.remove(g); delete puestas.marco; } }
  }
}
// al cerrar la semana: a lo más una cosa nueva
export function ganar(e, r) { const t = e.hechos.mejoras ||= {}, m = MEJORAS.find(x => !t[x.id] && x.si(r, e)); if (!m) return null; t[m.id] = { s: r.semana, g: r.ganancia }; return m; }
