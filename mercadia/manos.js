// Tus manos: se recortan del mismo modelo de una persona (antebrazo y mano) y siguen a la cámara.
import * as O from './oficina.js';
const { T } = O;
const m = { grupo: null, brazo: null, dedos: {}, base: {}, pos: new T.Vector3(0.3, -0.6, -0.4), meta: new T.Vector3(0.3, -0.6, -0.4), gira: new T.Quaternion(), metaG: new T.Quaternion(), cierra: 0, metaC: 0.25, visto: false };
export const ajusteMano = m;
export function hacerManos(p) {
  const g = p.g, ant = g.getObjectByName('Bip01_R_Forearm'), nombres = new Set(); ant.traverse(b => nombres.add(b.name)); m.grupo = new T.Group(); m.grupo.visible = false; O.escena.add(m.grupo);
  g.updateMatrixWorld(true);
  // copia de los huesos del antebrazo hacia la mano
  const copia = {}, clona = (b, padre) => { const n = new T.Bone(); n.name = b.name; n.position.copy(b.position); n.quaternion.copy(b.quaternion); n.scale.copy(b.scale); padre.add(n); copia[b.name] = n; b.children.forEach(c => c.isBone && clona(c, n)); return n; };
  const caja = new T.Group(); caja.scale.setScalar(0.01); m.grupo.add(caja); m.brazo = clona(ant, caja); m.brazo.position.set(0, 0, 0);
  g.traverse(o => {
    if (!o.isSkinnedMesh) return; const q = o.geometry, si = q.attributes.skinIndex, sw = q.attributes.skinWeight, hs = o.skeleton.bones, ok = [];
    for (let v = 0; v < si.count; v++) { let w = 0; for (let k = 0; k < 4; k++) if (nombres.has(hs[si.getComponent(v, k)].name)) w += sw.getComponent(v, k); ok.push(w > 0.6); }
    const ix = q.index.array, nx = []; for (let i = 0; i < ix.length; i += 3) if (ok[ix[i]] && ok[ix[i + 1]] && ok[ix[i + 2]]) nx.push(ix[i], ix[i + 1], ix[i + 2]); if (!nx.length) return;
    const n = q.clone(); n.setIndex(nx); const mat = O.tenido(o.material.clone()); mat.side = T.DoubleSide; const s = new T.SkinnedMesh(n, mat); s.frustumCulled = false; s.castShadow = false; s.receiveShadow = true;
    const sk = new T.Skeleton(hs.map(h => copia[h.name] || m.brazo), o.skeleton.boneInverses); s.bind(sk, o.bindMatrix); m.grupo.add(s); (m.mats ||= []).push(mat);
  });
  for (const k in copia) if (/Finger/.test(k)) { m.dedos[k] = copia[k]; m.base[k] = copia[k].quaternion.clone(); } m.mano = copia.Bip01_R_Hand; m.manoB = m.mano.quaternion.clone();
}
const q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3();
// punto en el mundo, qué tan cerrada, y giro de la muñeca visto desde la cámara
export function alcanza(punto, cierra = 0.6, giro = [0, 0, 0]) { m.meta.copy(O.camara.worldToLocal(v.copy(punto))); m.metaC = cierra; m.metaG.setFromEuler(e.set(...giro)); if (!m.visto) { m.pos.set(m.meta.x * 0.5 + 0.28, -0.62, -0.3); m.gira.copy(m.metaG); } m.visto = true; }
export function baja() { m.visto = false; m.meta.set(0.3, -0.75, -0.3); m.metaC = 0.25; }
export function pasoManos(dt) {
  if (!m.grupo) return; const k = 1 - Math.exp(-dt * 11); m.pos.lerp(m.meta, k); m.gira.slerp(m.metaG, k); m.cierra += (m.metaC - m.cierra) * k; m.grupo.visible = m.visto || m.pos.y > -0.6; if (!m.grupo.visible) return;
  // la yema del índice cae en el punto pedido; el antebrazo entra desde abajo a la derecha
  m.grupo.position.set(0, 0, 0); m.grupo.quaternion.identity();
  for (const n in m.dedos) { const pulgar = /Finger0/.test(n); m.dedos[n].quaternion.copy(m.base[n]).multiply(q.setFromEuler(e.set(0, 0, -m.cierra * (pulgar ? 0.35 : 0.75)))); }
  m.grupo.updateMatrixWorld(true); const a = m.brazo.getWorldPosition(new T.Vector3()), i = m.dedos.Bip01_R_Finger11.getWorldPosition(new T.Vector3()).sub(a), quiere = m.pos.clone().sub(new T.Vector3(m.pos.x * 0.35 + 0.24, -0.42, -0.02)).normalize();
  const g = new T.Quaternion().setFromUnitVectors(i.clone().normalize(), quiere).premultiply(new T.Quaternion().setFromAxisAngle(quiere, (m.rodar ?? 0.25))); g.multiply(m.gira);
  O.camara.updateMatrixWorld(true); const gc = O.camara.quaternion.clone().multiply(g), largo = i.applyQuaternion(gc), fin = m.pos.clone().applyMatrix4(O.camara.matrixWorld);
  m.grupo.quaternion.copy(gc); m.grupo.position.copy(fin).sub(largo).sub(a.applyQuaternion(gc)); m.grupo.updateMatrixWorld(true);
}
