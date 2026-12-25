// Contactos del teléfono: a quién le compras, quién te presta, quién te anuncia y quién te compra por mayoreo.
import { SEG, MSJ, CAN } from './barrio.js';
const din = x => '$' + Math.round(x).toLocaleString('es-MX'), cen = x => '$' + (Math.round(x * 2) / 2).toLocaleString('es-MX');
// desde: nombre del nivel en que aparece. lista: lo que piden al inicio. piso: hasta dónde llegan sin argumentos.
export const GENTE = {
  chuy: { n: 'Chuy', q: 'Granos El Costal', t: 'prov', desde: 'trato', lista: 14, piso: 12.5, tope: 11, cal: 0, cara: ['#8b5a3c', '#2b2a35', 'gorra', '#4b7bec'], hola: 'Mi café es parejo, no falla. Es el que ya usas.' },
  itzel: { n: 'Itzel', q: 'Finca Nublada', t: 'prov', desde: 'trato', lista: 21, piso: 18.5, tope: 16.5, cal: 0.16, cara: ['#c98a5f', '#3a2a2a', 'trenza', '#3fae5c'], hola: 'Lo cosechamos y lo tostamos nosotros. La gente nota la diferencia y paga más.' },
  rapido: { n: 'Mayoreo Rápido', q: 'Café en costal', t: 'prov', desde: 'trato', lista: 10, piso: 9, tope: 8, cal: -0.15, cara: ['#f0c8a0', '#a9442f', 'corto', '#e2503f'], hola: 'El más barato de la ciudad. De sabor… pues es café.' },
  renata: { n: 'Renata', q: 'Agencia Relámpago', t: 'agencia', desde: 'brief', cara: ['#f6c9a3', '#a9442f', 'chongo', '#7a6be0'], hola: 'Dime a quién le hablamos, qué le decimos y dónde. Eso es un <b>brief</b>. Si está confuso, la campaña también.' },
  ofelia: { n: 'Ofelia', q: 'Banco Ladrillo', t: 'banco', desde: 'banco', lista: 16, piso: 13, tope: 9, veces: 9, ventas: 250, cara: ['#e0a276', '#8d8a86', 'corto', '#2b2a55'], hola: 'Prestamos barato, pero a quien demuestra que puede pagar. Tráeme números.' },
  tomas: { n: 'Tomás', q: 'Caja del Barrio', t: 'banco', desde: 'banco', lista: 24, piso: 20, tope: 15, veces: 6, ventas: 0, cara: ['#8a5534', '#1f1d2e', 'corto', '#2fb5a5'], hola: 'Aquí nos conocemos todos. Pedimos menos papeles y cobramos un poco más.' },
  presta: { n: 'PrestaYa', q: 'App de préstamos', t: 'banco', desde: 'banco', lista: 55, piso: 55, tope: 55, veces: 0, fijo: 2500, cara: ['#ffc23d', '#ffc23d', 'app', '#f7678f'], hola: '¡Dinero en segundos! Sin papeles, sin preguntas. *Consulta el costo total.' },
  bruno: { n: 'Bruno', q: 'Oficinas Torre Norte', t: 'empresa', desde: 'cobrar', lista: 26, piso: 30, tope: 36, cara: ['#fbdcc0', '#6a4327', 'corto', '#5d5b82'], hola: 'Queremos café para un evento. Eso sí: en la torre pagamos dos minutos después de recibir.' }
};
export const vende = g => g.t === 'empresa';   // con Bruno tú vendes: quieres subir, no bajar
export const TAZAS = 90, ESPERA = 120, PLAZOS = [5, 10, 15];
export const unidad = (g, x) => g.t === 'banco' ? (Math.round(x * 2) / 2) + '%' : cen(x);

/* ---------- negociar: propones una cifra y enseñas datos que te respaldan ---------- */
export function empieza(id) { const g = GENTE[id]; return { id, pide: g.lista, piso: g.piso, pac: 3, usa: [], oferta: g.lista, log: [{ d: 0, t: g.hola }], monto: 2000, plazo: 10 }; }
// Cada argumento se compara con tu negocio de verdad: si el dato es flojo, te resta
export const ARG = {
  volumen: { n: 'Cuánto café vendo', para: ['prov', 'empresa'], ve: (e, w) => { const v = Math.round(w.suma('compran') / w.minutos()); return [v >= 11, `Vendo ${v} cafés por minuto.`]; }, si: 'Ese volumen me conviene. Puedo moverme.', no: 'Eso es poquito para bajarte el precio.' },
  rival: { n: 'Lo que ofrece otro', para: ['prov', 'banco'], ve: (e, w, n) => { const g = GENTE[n.id], o = Object.keys(e.cotiza).filter(k => k !== n.id && GENTE[k].t === g.t).map(k => [e.cotiza[k], k]).sort((a, b) => a[0] - b[0])[0]; return o ? [o[0] < n.pide && (g.t !== 'prov' || GENTE[o[1]].cal >= g.cal - 0.2), `${GENTE[o[1]].q} me lo deja en ${unidad(g, o[0])}.`] : [false, 'Otros me lo dejan más barato… creo.']; }, si: 'No quiero perderte. Déjame ver qué hago.', no: 'No es lo mismo, y lo sabes.' },
  adelanto: { n: 'Pagar $300 por adelantado', para: ['prov'], cuesta: 300, ve: () => [true, 'Te pago $300 hoy mismo.'], si: 'Con dinero en mano se habla mejor.', no: '' },
  ganancia: { n: 'Mi ganancia por minuto', para: ['banco'], ve: (e, w, n) => { const g = w.ganancia(), c = cuota(n.monto, n.pide, n.plazo); return [g >= c * 2, `Gano ${din(g)} por minuto y pagaría ${din(c)}.`]; }, si: 'Ganas de sobra para pagar. Eso baja el riesgo.', no: 'Vas muy justo. Eso me preocupa.' },
  clientes: { n: 'Mis clientes frecuentes', para: ['banco', 'empresa'], ve: e => [e.leales >= 18, `Tengo ${Math.floor(e.leales)} clientes que vuelven siempre.`], si: 'Que regresen dice mucho de tu café.', no: 'Todavía son muy pocos.' },
  historial: { n: 'Mi historial de pagos', para: ['banco'], ve: e => [e.credito >= 58, e.credito >= 58 ? 'Ya pagué un préstamo completo y a tiempo.' : 'Casi no tengo historial.'], si: 'Pagas bien. Te mereces mejor tasa.', no: 'Sin historial no puedo hacer mucho.' }
};
export const argumentos = id => Object.keys(ARG).filter(k => ARG[k].para.includes(GENTE[id].t) && id !== 'presta');
export function argumenta(e, w, n, k) {
  if (n.usa.includes(k) || n.pac <= 0 || n.trato) return; const g = GENTE[n.id], a = ARG[k]; if (a.cuesta) { if (e.dinero < a.cuesta) return 'caja'; e.dinero -= a.cuesta; }
  const [bien, t] = a.ve(e, w, n), paso = (g.tope - g.piso) / 2; n.usa.push(k); n.log.push({ d: 1, t });
  if (bien) { n.piso = vende(g) ? Math.min(g.tope, n.piso + paso) : Math.max(g.tope, n.piso + paso); n.pide += (n.piso - n.pide) * 0.45; } else n.pac--;
  n.log.push({ d: 0, t: (bien ? a.si : a.no) + (n.pac <= 0 ? ` Última oferta: ${unidad(g, n.pide)}.` : '') }); anota(e, n); return bien;
}
export function propone(e, n) {
  if (n.pac <= 0 || n.trato) return; const g = GENTE[n.id], o = n.oferta, ok = vende(g) ? o <= n.piso : o >= n.piso; n.log.push({ d: 1, t: `¿Qué tal ${unidad(g, o)}?` });
  if (ok) { n.pide = o; n.log.push({ d: 0, t: `Va. ${unidad(g, o)}. ¿Lo cerramos?` }); n.listo = true; }
  else { n.pac--; const lejos = Math.abs(o - n.piso) / Math.abs(g.lista - g.tope || 1); n.pide += (n.piso - n.pide) * (lejos > 0.7 ? 0.1 : 0.4); n.log.push({ d: 0, t: n.pac <= 0 ? `Hasta aquí llego: ${unidad(g, n.pide)}. Tú dices.` : lejos > 0.7 ? 'Uy, no. Así no me sale ni cerca.' : `A ese precio no me sale. Puedo en ${unidad(g, n.pide)}.` }); }
  anota(e, n); return ok;
}
const anota = (e, n) => { n.pide = Math.round(n.pide * 2) / 2; e.cotiza[n.id] = n.pide; };

/* ---------- préstamos ---------- */
export const costoPrestamo = (monto, tasa, plazo) => monto * tasa / 100 * plazo / 10;   // la tasa es por cada 10 minutos
export const cuota = (monto, tasa, plazo) => (monto + costoPrestamo(monto, tasa, plazo)) / plazo;
export const deuda = e => e.prestamos.reduce((a, p) => a + p.saldo, 0), pagoMin = e => e.prestamos.reduce((a, p) => a + p.cuota, 0);
export function limite(e, w, id) { const g = GENTE[id]; if (g.fijo) return g.fijo; if ((e.cuenta.ventas || 0) < g.ventas) return 0; return Math.max(0, Math.floor((Math.max(0, w.ganancia()) * g.veces * (e.credito / 50) - deuda(e)) / 100) * 100); }

/* ---------- cerrar el trato ---------- */
export function cierra(e, w, n) {
  const g = GENTE[n.id]; if (n.trato) return; const ok = t => { n.trato = true; n.log.push({ d: 0, t }); e.tratos[g.t] = (e.tratos[g.t] || 0) + 1; return true; };
  if (g.t === 'prov') { e.prov = { id: n.id, costo: n.pide, cal: g.cal, menos: n.pide < g.lista }; return ok(`Trato hecho: ${cen(n.pide)} por taza. Mañana mismo te llega.`); }
  if (g.t === 'banco') { if (e.prestamos.some(p => p.id === n.id)) return 'ya'; if (n.monto > limite(e, w, n.id)) return 'limite'; const c = cuota(n.monto, n.pide, n.plazo); e.prestamos.push({ id: n.id, monto: n.monto, saldo: n.monto, cuota: c, interes: costoPrestamo(n.monto, n.pide, n.plazo) / n.plazo, resta: n.plazo * 60, plazo: n.plazo, falla: 0 }); e.dinero += n.monto; return ok(`Depositado: ${din(n.monto)}. Pagas ${din(c)} por minuto durante ${n.plazo} minutos.`); }
  const c = Math.round(TAZAS * (e.prov.costo + 4)); if (e.dinero < c) return 'caja'; e.dinero -= c; e.porCobrar.push({ m: Math.round(TAZAS * n.pide), c, t: ESPERA }); return ok(`Recibimos ${TAZAS} cafés. Te pagamos ${din(TAZAS * n.pide)} en 2 minutos.`);
}
export function liquida(e, i) { const p = e.prestamos[i]; if (!p || e.dinero < p.saldo) return false; e.dinero -= p.saldo; e.prestamos.splice(i, 1); e.credito = Math.min(100, e.credito + 6); return true; }
// corre con el reloj del negocio; devuelve lo que se pagó de intereses
export function corre(e, dt, avisa) {
  let inter = 0;
  for (const p of [...e.prestamos]) {
    const q = p.cuota * dt / 60, i = p.interes * dt / 60;
    if (e.dinero >= q) { e.dinero -= q; inter += i; p.saldo = Math.max(0, p.saldo - (q - i)); p.resta -= dt; }
    else { p.falla += dt; if (p.falla > 10) { p.falla = 0; p.saldo *= 1.04; p.resta += p.monto * 0.04 / p.cuota * 60; e.credito = Math.max(0, e.credito - 8); avisa('atraso', p); } }
    if (p.resta <= 0) { e.prestamos.splice(e.prestamos.indexOf(p), 1); e.credito = Math.min(100, e.credito + 10); e.cuenta.pagados = (e.cuenta.pagados || 0) + 1; avisa('pagado', p); }
  }
  for (const c of [...e.porCobrar]) if ((c.t -= dt) <= 0) { e.porCobrar.splice(e.porCobrar.indexOf(c), 1); e.dinero += c.m; e.cuenta.cobrados = (e.cuenta.cobrados || 0) + 1; avisa('cobro', c); }
  return inter;
}

/* ---------- la campaña de la agencia ---------- */
export const PRES = [300, 600, 1000], DURA = 90;
export const tino = b => b.seg && b.msj && b.can ? SEG[b.seg].gusto[b.msj] * Math.min(1.7, CAN[b.can].ef[b.seg]) / 1.6 : 0;   // de 0 a 1
export function opina(b) {
  if (!b.seg || !b.msj || !b.can) return 'Me falta información para arrancar.'; const m = SEG[b.seg].gusto[b.msj], c = CAN[b.can].ef[b.seg];
  return m < 0.7 && c < 0.8 ? 'Lo hago, pero ni el mensaje ni el lugar me suenan para ese público.' : m < 0.7 ? `¿Seguro que a ${SEG[b.seg].n.toLowerCase()} lo que más les importa es ${MSJ[b.msj].c.toLowerCase()}?` : c < 0.8 ? `Buen mensaje. ¿Pero ${SEG[b.seg].n.toLowerCase()} se enteran por ${CAN[b.can].n.toLowerCase()}?` : 'Clarísimo. Así da gusto trabajar.';
}
export function lanza(e, b) { if (e.camp && !e.camp.fin || e.dinero < b.pre || !tino(b)) return false; e.dinero -= b.pre; e.camp = { ...b, t: DURA, n: 0, tino: tino(b), fin: 0 }; e.tratos.agencia = (e.tratos.agencia || 0) + 1; return true; }
export const ritmoCamp = c => 1.15 * Math.sqrt(c.pre) * (0.1 + 0.9 * c.tino);   // personas por minuto
