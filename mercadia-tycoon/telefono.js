// El teléfono: lista de contactos y la plática con cada quien.
import * as T from './tratos.js';
import { SEG, MSJ, CAN, frase } from './barrio.js';
import { esc } from './arte.js';
import { conocidos, din } from './misiones.js';
const { GENTE } = T;
export function cara([piel, pelo, corte, ropa]) {
  if (corte === 'app') return `<svg viewBox="0 0 80 80"><rect width="80" height="80" fill="${ropa}"/><path d="M44 12L22 44h16l-4 24 24-34H42z" fill="#fff"/></svg>`;
  const atras = { trenza: `<path d="M56 40c10 6 6 20 8 34h-12z" fill="${pelo}"/>`, chongo: `<circle cx="40" cy="12" r="10" fill="${pelo}"/>`, corto: '', gorra: '', canas: '' }[corte];
  const frente = corte === 'gorra' ? `<path d="M19 32c0-13 9-20 21-20s21 7 21 20z" fill="${ropa}"/><rect x="36" y="28" width="32" height="6" rx="3" fill="${ropa}"/>` : corte === 'canas' ? `<path d="M19 38c-3-18 8-26 21-26s24 8 21 26c-3-3-4-7-5-11-10 2-22 1-31-2-2 4-3 9-6 13z" fill="${pelo}"/><path d="M27 34h9M44 34h9" stroke="${pelo}" stroke-width="3" stroke-linecap="round"/>` : `<path d="M19 38c-2-17 8-25 21-25s23 8 21 25c-6-3-10-7-13-12-7 6-18 9-29 12z" fill="${pelo}"/>`;
  return `<svg viewBox="0 0 80 80"><rect width="80" height="80" fill="#ffe1a0"/>${atras}<path d="M10 82c0-18 13-25 30-25s30 7 30 25z" fill="${ropa}"/><rect x="33" y="50" width="14" height="13" rx="6" fill="${piel}"/><ellipse cx="40" cy="38" rx="19" ry="21" fill="${piel}"/>${frente}<circle cx="33" cy="41" r="2.500" fill="#2b2a55"/><circle cx="47" cy="41" r="2.500" fill="#2b2a55"/><path d="M34 50c4 3 8 3 12 0" stroke="#2b2a55" stroke-width="2.200" fill="none" stroke-linecap="round"/></svg>`;
}
let id = null, neg = {}, brief = { seg: null, msj: null, can: null, pre: 600 };
export const limpia = () => { id = null; neg = {}; brief = { seg: null, msj: null, can: null, pre: 600 }; }, titulo = () => id ? GENTE[id].n : 'Contactos', enPlatica = () => !!id;
const TIPO = { prov: 'Proveedores de café', agencia: 'Publicidad', banco: 'Préstamos', empresa: 'Clientes de mayoreo' };
function estado(e, k) {
  const g = GENTE[k], p = e.prestamos.find(x => x.id === k);
  if (g.t === 'prov') return e.prov.id === k ? `Te vende a ${T.unidad(g, e.prov.costo)} la taza` : e.cotiza[k] ? `Te ofreció ${T.unidad(g, e.cotiza[k])}` : `Pide ${T.unidad(g, g.lista)} por taza`;
  if (g.t === 'banco') return p ? `Le debes ${din(p.saldo)}` : e.cotiza[k] ? `Te ofreció ${T.unidad(g, e.cotiza[k])}` : `Cobra ${T.unidad(g, g.lista)} cada 10 minutos`;
  if (g.t === 'agencia') return e.camp && !e.camp.fin ? 'Campaña en marcha' : 'Campañas de 90 segundos'; return e.porCobrar.length ? `Te debe ${din(e.porCobrar[0].m)}` : 'Quiere hacerte un pedido';
}
export function html(e, w) {
  if (!id) { const c = conocidos(e); return Object.keys(TIPO).filter(t => c.some(k => GENTE[k].t === t)).map(t => `<h3 class="gr">${TIPO[t]}</h3>` + c.filter(k => GENTE[k].t === t).map(k => `<button class="f co" data-a="con:${k}"><span class="cara">${cara(GENTE[k].cara)}</span><div><b>${GENTE[k].n}</b><p>${GENTE[k].q}</p></div><small>${estado(e, k)}</small></button>`).join('')).join(''); }
  const g = GENTE[id]; return `<button class="atras" data-a="lista">‹ Contactos</button>` + (g.t === 'agencia' ? agencia(e) : trato(e, w, g));
}
const burbujas = (g, l) => `<div class="chat">${l.slice(-7).map(x => `<p class="${x.d ? 'yo' : ''}">${x.t}</p>`).join('')}</div>`;
function trato(e, w, g) {
  let n = neg[id]; if (!n || n.fin && w.t - n.fin > 90) n = neg[id] = T.empieza(id);
  const viejo = g.t === 'banco' && e.prestamos.find(p => p.id === id), debe = g.t === 'empresa' && e.porCobrar[0]; let h = burbujas(g, n.log);
  if (viejo) return h + `<div class="blo"><div class="cu"><span>Te falta pagar</span><span>${din(viejo.saldo)}</span><span>Pago por minuto</span><span>${din(viejo.cuota)}</span><span>Termina en</span><span>${Math.ceil(viejo.resta / 60)} min</span></div><p></p><button class="pr az" data-a="liquida:${id}" ${e.dinero < viejo.saldo ? 'disabled' : ''}>Pagar todo hoy</button></div>`;
  if (debe) return h + `<div class="blo"><div class="cu"><span>Pusiste en café y vasos</span><span>${din(debe.c)}</span><span>Te van a pagar</span><span>${din(debe.m)}</span><span class="to">Llega en</span><span class="to">${Math.ceil(debe.t)} s</span></div></div>`;
  if (n.trato) return h + '<div class="blo"><p>Trato cerrado. Puedes volver a platicar en un rato.</p></div>';
  if (g.t === 'banco') {
    const lim = T.limite(e, w, id); if (lim < 500) return h + `<div class="blo"><p>${(e.cuenta.ventas || 0) < g.ventas ? `Te pide al menos ${g.ventas} ventas. Llevas ${e.cuenta.ventas || 0}.` : 'Con lo que ganas y lo que debes, todavía no te puede prestar.'}</p></div>`;
    n.monto = Math.min(n.monto, lim); const c = T.cuota(n.monto, n.pide, n.plazo), x = T.costoPrestamo(n.monto, n.pide, n.plazo);
    h += `<div class="blo"><h3>¿Cuánto pides?</h3><div class="precio"><span class="num">${din(n.monto)}</span><input type="range" id="mon" min="500" max="${lim}" step="100" value="${n.monto}" aria-label="Monto del préstamo"></div><div class="op">${T.PLAZOS.map(p => `<button data-a="plazo:${p}" class="${n.plazo === p ? 'on' : ''}">${p} minutos</button>`).join('')}</div><p></p><div class="cu" id="cuentas">${cuentas(n, c, x)}</div></div>`;
  }
  const arg = T.argumentos(id), ult = n.pac <= 0;
  if (id !== 'presta' && !ult && !n.listo) {
    const [a, b] = g.t === 'banco' ? [5, g.lista] : T.vende(g) ? [g.lista, 44] : [g.tope - 2, g.lista];
    h += `<div class="blo"><h3>Respáldate con un dato</h3><div class="args">${arg.map(k => `<button data-a="arg:${k}" ${n.usa.includes(k) ? 'disabled' : ''}>${T.ARG[k].n}</button>`).join('')}</div><h3>O propón una cifra</h3><div class="precio"><span class="num" id="ofv">${T.unidad(g, n.oferta)}</span><input type="range" id="ofe" min="${a}" max="${b}" step="0.5" value="${n.oferta}" aria-label="Tu oferta"><button class="pr az" data-a="propone">Proponer</button></div><p class="pac">Paciencia de ${g.n}: <span aria-label="${n.pac} de 3">${'●'.repeat(n.pac)}${'○'.repeat(3 - n.pac)}</span></p></div>`;
  }
  const co = Math.round(T.TAZAS * (e.prov.costo + 4));
  return h + `<div class="blo cierre">${g.t === 'empresa' ? `<div class="cu"><span>${T.TAZAS} cafés, pones hoy</span><span>${din(co)}</span><span>Cobras en 2 minutos</span><span>${din(T.TAZAS * n.pide)}</span></div><p></p>` : g.t === 'prov' ? `<p>${g.cal > 0 ? 'Mejor sabor: la gente acepta pagar 16% más.' : g.cal < 0 ? 'Peor sabor: la gente acepta pagar 15% menos.' : 'Sabor normal, como el de hoy.'} Hoy pagas ${T.unidad(g, e.prov.costo)}.</p>` : ''}<button class="pr" data-a="cierra" ${g.t === 'empresa' && e.dinero < co ? 'disabled' : ''}>${g.t === 'banco' ? 'Firmar préstamo' : `Aceptar ${T.unidad(g, n.pide)}`}</button></div>`;
}
const cuentas = (n, c, x) => `<span>Tasa cada 10 minutos</span><span>${T.unidad(GENTE[n.id], n.pide)}</span><span>Pagas por minuto</span><span>${din(c)}</span><span>Cuesta pedirlo</span><span class="mal">${din(x)}</span><span class="to">Pagas en total</span><span class="to">${din(n.monto + x)}</span>`;
function agencia(e) {
  const g = GENTE.renata, c = e.camp, b = brief, op = (campo, lista) => `<div class="op ${lista.length > 3 ? 'dos2' : ''}">${lista.map(([k, n]) => `<button data-a="brief:${campo}:${k}" class="${b[campo] == k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (c && !c.fin) return burbujas(g, [{ d: 0, t: c.t > 0 ? `Ya salió. Quedan ${Math.ceil(c.t)} segundos de campaña.` : 'Terminó. Estoy contando a los últimos que llegaron.' }]) + `<div class="blo"><div class="cu"><span>Clientes que llegaron</span><span>${c.n}</span><span class="to">Cada uno te cuesta</span><span class="to">${c.n ? din(c.pre / c.n) : '—'}</span></div></div>`;
  const log = [{ d: 0, t: g.hola }]; if (c) log.push({ d: 0, t: `La última trajo ${c.n} clientes${c.n ? `, a ${din(c.pre / c.n)} cada uno` : ''}. ${c.tino > 0.7 ? 'El brief estaba clarísimo.' : 'El brief no combinaba: revisa público, mensaje y lugar.'}` }); if (b.seg && b.msj && b.can) log.push({ d: 0, t: T.opina(b) });
  return burbujas(g, log) + `<div class="blo brief"><h3>¿A quién?</h3>${op('seg', Object.entries(SEG).map(([k, s]) => [k, s.n]))}<h3>¿Qué le decimos?</h3>${op('msj', Object.keys(MSJ).map(k => [k, esc(frase(e, k))]))}<h3>¿Dónde?</h3>${op('can', Object.entries(CAN).map(([k, x]) => [k, x.n]))}<h3>¿Cuánto inviertes?</h3>${op('pre', T.PRES.map(x => [x, din(x)]))}<p></p><button class="pr" data-a="lanza" ${!b.seg || !b.msj || !b.can || e.dinero < b.pre ? 'disabled' : ''}>Lanzar por ${din(b.pre)}</button></div>`;
}
export const HAZ = {
  con: (e, w, k) => { id = k; e.visita[k] = 1; }, lista: () => { id = null; }, plazo: (e, w, p) => { neg[id].plazo = +p; },
  arg: (e, w, k) => { const r = T.argumenta(e, w, neg[id], k); if (neg[id].pac <= 0) neg[id].fin = w.t; return r === 'caja' ? 'No te alcanza para adelantar.' : 0; },
  propone: (e, w) => { T.propone(e, neg[id]); if (neg[id].pac <= 0) neg[id].fin = w.t; },
  cierra: (e, w) => { const r = T.cierra(e, w, neg[id]); if (r === true) { neg[id].fin = w.t; return 'ok'; } return { caja: 'No te alcanza para surtir el pedido.', limite: 'Eso es más de lo que te presta.', ya: 'Ya tienes un préstamo ahí.' }[r]; },
  brief: (e, w, c, v) => { brief[c] = c === 'pre' ? +v : v; }, lanza: e => T.lanza(e, brief) ? 'ok' : 'No se pudo lanzar.',
  liquida: (e, w, k) => T.liquida(e, e.prestamos.findIndex(p => p.id === k)) ? 'Préstamo liquidado. Te ahorraste los intereses que faltaban.' : 'No te alcanza.'
};
// lo que cambia mientras mueves una barra, sin redibujar todo
export const donde = () => ({ con: id, platica: !!id, argumento: Object.values(neg).some(n => n.usa?.length) });
export function mueve(q, v) { const n = neg[id]; if (!n) return; if (q === 'ofe') { n.oferta = v; document.getElementById('ofv').textContent = T.unidad(GENTE[id], v); } else { n.monto = v; document.querySelector('#mon').previousElementSibling.textContent = din(v); document.getElementById('cuentas').innerHTML = cuentas(n, T.cuota(v, n.pide, n.plazo), T.costoPrestamo(v, n.pide, n.plazo)); } }
export const nuevos = e => conocidos(e).some(k => !e.visita[k]);
