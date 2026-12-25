// Brújula: el programa de datos del negocio. Solo lee; lo único que cambia el juego es aplicar un plan.
import * as B from './barrio.js';
import * as T from './tratos.js';
import { din } from './misiones.js';
import { porCanal } from './encuesta.js';
import { abiertas as abZ, cuenta as cuentaZ, ZONAS } from './ciudad.js';
const { SEG, CAN } = B, COL = { est: '#d99a00', ofi: '#4b7bec', fam: '#e0487a' }, AZUL = '#4b7bec';
const sig = x => (x < 0 ? '−' : '') + din(Math.abs(x)), corto = x => (x < 0 ? '−' : '') + '$' + (Math.abs(x) >= 1000 ? (Math.abs(x) / 1000).toFixed(Math.abs(x) >= 10000 ? 0 : 1) + ' mil' : Math.round(Math.abs(x)));
export const HOJAS = { resumen: 'Resumen', clientes: 'Clientes', anuncios: 'Anuncios', dinero: 'Dinero', ysi: '¿Y si…?' };
let hoja = 'resumen', tabla = false, plan = null; export let graf = {};
export const ve = k => { hoja = k; tabla = false; }, enHoja = () => hoja;
const bloque = (t, c, p = '') => `<section><h3>${t}</h3>${p ? `<p>${p}</p>` : ''}${c}</section>`;
const barras = (fs, max = Math.max(1, ...fs.map(f => f[1]))) => `<div class="bs">${fs.map(([n, v, t, c, d]) => `<div class="br" ${d ? `data-tip="${d}"` : ''}><span>${n}</span><span class="pista"><u style="width:${Math.max(0, v / max * 100)}%;background:${c || AZUL}"></u></span><b>${t}</b></div>`).join('')}</div>`;
// una sola serie por gráfica: el título dice qué es
function linea(id, datos, alto = 130, corte = null) {
  if (datos.length < 3) return '<p class="vacio">Se llena mientras vendes. Vuelve en un minuto.</p>'; const A = 560, iz = 52, ys = datos.map(d => d[1]), lo = Math.min(0, ...ys), hi = Math.max(1, ...ys), rg = hi - lo, X = i => iz + i / (datos.length - 1) * (A - iz - 12), Y = v => 12 + (1 - (v - lo) / rg) * (alto - 34); graf[id] = { datos, A, iz };
  const pasos = [lo, lo + rg / 2, hi], pts = datos.map((d, i) => `${X(i).toFixed(1)},${Y(d[1]).toFixed(1)}`), k = corte ?? datos.length - 1;
  return `<div class="gr2" data-g="${id}"><svg viewBox="0 0 ${A} ${alto}" role="img" aria-label="De ${sig(ys[0])} a ${sig(ys.at(-1))}">${pasos.map(v => `<line x1="${iz}" x2="${A - 12}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e6e8ef"/><text x="${iz - 7}" y="${Y(v) + 4}" text-anchor="end">${corto(v)}</text>`).join('')}<text x="${iz}" y="${alto - 4}">${datos[0][0]}</text><text x="${A - 12}" y="${alto - 4}" text-anchor="end">${datos.at(-1)[0]}</text><polyline points="${pts.slice(0, k + 1).join(' ')}" fill="none" stroke="${AZUL}" stroke-width="2.500" stroke-linejoin="round"/>${corte !== null ? `<polyline points="${pts.slice(k).join(' ')}" fill="none" stroke="${AZUL}" stroke-width="2.500" stroke-dasharray="6 5"/>` : ''}<circle cx="${X(datos.length - 1)}" cy="${Y(ys.at(-1))}" r="4.500" fill="${AZUL}" stroke="#fff" stroke-width="2"/><g class="mira" visibility="hidden"><line y1="8" y2="${alto - 22}" stroke="#8a90a3"/><circle r="5" fill="${AZUL}" stroke="#fff" stroke-width="2"/></g></svg></div>`;
}
export function apunta(ev) {   // cursor sobre las gráficas
  const tip = document.getElementById('tip'), z = ev.target.closest?.('[data-tip]'), g = ev.target.closest?.('[data-g]'); document.querySelectorAll('#brujula .mira').forEach(m => m.setAttribute('visibility', 'hidden')); let t = z?.dataset.tip;
  if (g && graf[g.dataset.g]) { const { datos, A, iz } = graf[g.dataset.g], s = g.firstElementChild, r = s.getBoundingClientRect(), i = Math.max(0, Math.min(datos.length - 1, Math.round(((ev.clientX - r.left) / r.width * A - iz) / (A - iz - 12) * (datos.length - 1)))), [x, y] = s.querySelector('polyline').getAttribute('points').split(' ')[i]?.split(',') || []; t = `${datos[i][0]}: ${sig(datos[i][1])}`; if (x) { const m = s.querySelector('.mira'); m.setAttribute('visibility', 'visible'); m.firstElementChild.setAttribute('x1', x); m.firstElementChild.setAttribute('x2', x); m.lastElementChild.setAttribute('cx', x); m.lastElementChild.setAttribute('cy', y); } }
  tip.hidden = !t; if (t) { tip.textContent = t; tip.style.transform = `translate(${Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, ev.clientX - tip.offsetWidth / 2))}px,${ev.clientY - 44}px)`; }
}
const hace = (e, t) => { const s = Math.round(e.t - t); return s < 25 ? 'ahora' : s < 90 ? `hace ${s} s` : `hace ${Math.round(s / 60)} min`; };
const modulo = (k, n, d) => `<section class="mod"><h3>${n}</h3><p>${d}</p><button class="pr az" data-b="modulo:${k}">Conectar por ${din(B.CUOTA[k])}/min</button></section>`;
const quitar = k => `<p class="pie">Este módulo cobra ${din(B.CUOTA[k])} por minuto. <button data-b="modulo:${k}">Desconectar</button></p>`;
function empresa(e, g) { const l = e.ciudad ? abZ(e) : []; if (!l.length) return ''; const f = [['Café Sereno', g], ...l.map(k => [ZONAS[k].n, cuentaZ(e, k).gan])]; return bloque('Toda la empresa', barras(f.map(([n, v]) => [n, Math.max(0, v), sig(v)])) + (e.ciudad.inv ? `<p></p><p>Además pones ${din(e.ciudad.inv)} por minuto en la marca.</p>` : ''), 'Ganancia por minuto de cada local.'); }
const V = {
  resumen(e, w) {
    const s = k => w.suma(k), m = w.minutos(), g = w.ganancia(), h = e.hist, G = h.map(x => [hace(e, x[0]), x[1]]), C = h.map(x => [hace(e, x[0]), x[2]]);
    return `<div class="fichas"><div><small>Ganancia por minuto</small><b class="${g < 0 ? 'mal' : ''}">${sig(g)}</b></div><div><small>Ventas por minuto</small><b>${(s('compran') / m).toFixed(1)}</b></div><div><small>Cada venta te deja</small><b>${din(B.margenVisita(w))}</b></div><div><small>Clientes frecuentes</small><b>${Math.floor(e.leales)}</b></div></div>`
      + empresa(e, g) + bloque(e.ciudad ? 'Embudo de Café Sereno' : 'Embudo', barras([['Pasan', s('pasan'), s('pasan')], ['Se fijan', s('fijan'), s('fijan')], ['Entran', s('entran'), s('entran')], ['Compran', s('compran'), s('compran')], ['Se van por la fila', s('fila'), s('fila'), '#c93a2b']]), `Último minuto y medio. «Entran» también cuenta a quien llegó por anuncios o ya te conocía: ${s('vuelven')} compras fueron de clientes que volvieron.`)
      + bloque('Ganancia por minuto', linea('gan', G)) + bloque('Dinero en caja', linea('caja', C))
      + (h.length > 2 ? `<button class="ver" data-b="tabla">${tabla ? 'Ocultar tabla' : 'Ver como tabla'}</button>${tabla ? `<table><tr><th>Cuándo</th><th>Ganancia/min</th><th>Caja</th></tr>${h.slice().reverse().slice(0, 15).map(x => `<tr><td>${hace(e, x[0])}</td><td>${sig(x[1])}</td><td>${din(x[2])}</td></tr>`).join('')}</table>` : ''}` : '');
  },
  clientes(e, w) {
    if (!e.modulos.clientes) return modulo('clientes', 'Módulo de clientes', 'Une la caja con quién compra. Te dice cuánto deja cada grupo y por qué los demás no entran.'); const D = k => w.sumaDe('deja', k), N = k => w.sumaDe('compro', k), m = w.minutos(), no = k => w.sumaDe('no', k);
    return bloque('Lo que deja cada grupo por minuto', barras(Object.keys(SEG).map(k => [SEG[k].n, D(k) / m, din(D(k) / m), COL[k], `${SEG[k].n}: ${N(k)} compras, ${N(k) ? din(D(k) / N(k)) : '$0'} por compra`])) + `<table><tr><th>Grupo</th><th>Compras</th><th>Deja por compra</th></tr>${Object.keys(SEG).map(k => `<tr><td><i class="pt" style="background:${COL[k]}"></i>${SEG[k].n}</td><td>${N(k)}</td><td>${N(k) ? din(D(k) / N(k)) : '—'}</td></tr>`).join('')}</table>`, 'Ya descontado el café y el pan. Es lo que ayuda a pagar renta y sueldos.')
      + bloque('¿Cuál es tu mejor grupo?', `<div class="op">${Object.keys(SEG).map(k => `<button data-b="marca:${k}" class="${e.marca?.seg === k ? 'on' : ''}">${SEG[k].n}</button>`).join('')}</div>${e.marca ? `<p>${e.marca.t}</p>` : ''}`, 'Márcalo para tenerlo presente en tus decisiones.')
      + bloque('Por qué no entran', barras([['No te vieron', no('ver'), no('ver')], ['Está caro', no('caro'), no('caro')], ['No les dice nada', no('msj'), no('msj')], ['Mucha fila', w.suma('fila'), w.suma('fila')]]), 'Personas en el último minuto y medio.') + quitar('clientes');
  },
  anuncios(e, w) {
    const l = B.valorCliente(w, e), c = B.cac(w), fs = Object.keys(CAN).filter(k => w.sumaDe('gasto', k) > 0).map(k => { const x = B.cac(w, k); return [CAN[k].n, x === Infinity || x === null ? 0 : x, x === null ? 'midiendo' : x === Infinity ? 'nadie aún' : din(x), AZUL, `${CAN[k].n}: ${din(w.sumaDe('gasto', k))} gastados, ${w.sumaDe('canal', k)} clientes`]; });
    return bloque('Lo que cuesta cada cliente nuevo', fs.length ? barras(fs) : '<p class="vacio">No tienes anuncios prendidos. Se encienden en Marketing.</p>', 'Entre más corta la barra, mejor.')
      + bloque('Quién llega por cada canal', porCanal(e), 'Compras desde que abriste, incluida la gente que llegó sin anuncio.')
      + bloque('¿Conviene?', `<div class="cu"><span>Traer uno nuevo cuesta</span><span>${c === null ? 'sin anuncios' : c === Infinity ? 'aún nadie' : din(c)}</span><span>Un cliente te deja en total</span><span>${w.suma('compran') ? din(l) : '—'}</span>${c && c !== Infinity ? `<span class="to">Vale</span><span class="to ${l / c >= 3 ? 'bien' : 'mal'}">${(l / c).toFixed(1)} veces lo que cuesta</span>` : ''}</div>`, 'Que valga al menos 3 veces lo que cuesta.')
      + (e.camp ? bloque('Campaña de la agencia', `<div class="cu"><span>${SEG[e.camp.seg].n}, ${CAN[e.camp.can].n.toLowerCase()}</span><span>${din(e.camp.pre)}</span><span>Clientes</span><span>${e.camp.n}</span><span>Costo de cada uno</span><span>${e.camp.n ? din(e.camp.pre / e.camp.n) : '—'}</span></div>`) : '');
  },
  dinero(e, w) {
    const m = w.minutos(), v = k => w.suma(k) / m, g = w.ganancia(), cap = e.prestamos.reduce((a, p) => a + p.cuota - p.interes, 0), F = []; let caja = e.dinero;
    for (let i = 0; i <= 10; i++) { F.push([i ? `en ${i * 30} s` : 'ahora', Math.round(caja)]); let pr = 0; for (const p of e.prestamos) pr += Math.min(30, Math.max(0, p.resta - i * 30)) / 60 * (p.cuota - p.interes); caja += g / 2 - pr + e.porCobrar.filter(c => c.t > i * 30 && c.t <= i * 30 + 30).reduce((a, c) => a + c.m, 0); }
    const fila = (n, x, s = '−') => `<span>${n}</span><span>${s}${din(x)}</span>`;
    return bloque('Por minuto', `<div class="cu">${fila('Ventas', v('venta'), '')}${fila('Café, pan y vasos', v('costo'))}${fila('Renta, sueldos y Brújula', v('fijo'))}${fila('Anuncios', v('pub'))}${v('interes') > 0.5 ? fila('Intereses', v('interes')) : ''}<span class="to">Ganancia</span><span class="to ${g < 0 ? 'mal' : 'bien'}">${sig(g)}</span>${cap ? `${fila('Devolver lo prestado', cap)}<span class="to">Lo que de verdad entra a tu caja</span><span class="to">${sig(g - cap)}</span>` : ''}</div>`)
      + bloque('Tu caja en los próximos 5 minutos', linea('flujo', F, 130, 0), 'Si todo sigue como hoy. Incluye pagos de préstamos y lo que te deben.')
      + (e.prestamos.length ? bloque('Préstamos', e.prestamos.map(p => `<div class="cu"><span>${T.GENTE[p.id].q}</span><span>${din(p.saldo)}</span><span>Faltan ${Math.ceil(p.resta / 60)} min</span><span>${din(p.cuota)}/min</span></div>`).join('')) + '' : '')
      + (e.porCobrar.length ? bloque('Te deben', e.porCobrar.map(c => `<div class="cu"><span>Torre Norte, en ${Math.ceil(c.t)} s</span><span>${din(c.m)}</span></div>`).join('')) : '')
      + bloque('Tu historial de crédito', barras([['Confianza', e.credito, `${Math.round(e.credito)} de 100`]], 100), 'Sube cuando pagas completo. Baja si te atrasas. Con más confianza te prestan más y más barato.');
  },
  ysi(e, w) {
    if (!e.modulos.futuro) return modulo('futuro', 'Módulo de pronóstico', 'Prueba un precio y unos anuncios sin arriesgar nada, y mira cuánto ganarías.'); plan ??= { precio: e.precio, canal: { ...e.canal } }; const p = e.pron;
    let h = ''; if (p) { const er = Math.round(Math.abs(p.real - p.esp) / Math.max(1, Math.abs(p.esp)) * 100); h += bloque(p.fin ? `Te equivocaste por ${er}%` : `Comprobando: faltan ${Math.ceil(p.t)} s`, barras([['Calculaste', Math.max(0, p.esp), sig(p.esp)], [p.fin ? 'Pasó' : 'Va en', Math.max(0, p.fin ? p.real : w.ganancia()), sig(p.fin ? p.real : w.ganancia()), '#2fb5a5']]), p.fin ? (er < 20 ? 'Buen pronóstico: ya puedes decidir con él.' : 'Algo cambió en el camino: compras, préstamos o suerte. Haz otro.') : 'No muevas nada más, o no sabrás qué causó el cambio.'); }
    h += bloque('Arma un plan', `<div class="precio"><span class="num" id="ypv">$${plan.precio}</span><input type="range" id="ypr" min="20" max="120" value="${plan.precio}" aria-label="Precio en el plan"></div>${Object.keys(CAN).map(k => `<div class="can"><b>${CAN[k].n}</b><small>${din(CAN[k].costo)}/min por nivel</small><span class="sel">${[0, 1, 2, 3].map(n => `<button data-b="ycan:${k}:${n}" class="${plan.canal[k] === n ? 'on' : ''}" aria-label="${CAN[k].n}, nivel ${n}">${n || 'No'}</button>`).join('')}</span></div>`).join('')}`, 'Aquí nada es real todavía.');
    return h + `<section id="ysal">${salida(e)}</section>` + quitar('futuro');
  }
};
function salida(e) {
  const a = B.predice(e), b = B.predice(e, plan), igual = plan.precio === e.precio && Object.keys(CAN).every(k => plan.canal[k] === e.canal[k]), u = (b.gan + B.fijos(e) + B.gastoCanales({ ...e, canal: plan.canal })) / Math.max(0.1, b.ventas), min = u > 0 ? (B.fijos(e) + B.gastoCanales({ ...e, canal: plan.canal })) / u : Infinity;
  return `<h3>Ganarías ${sig(b.gan)} por minuto</h3>${barras([['Hoy', Math.max(0, a.gan), sig(a.gan)], ['Con el plan', Math.max(0, b.gan), sig(b.gan), '#2fb5a5']])}<p>Puede variar 15% para arriba o para abajo. ${b.sobra > 1 ? `Perderías ${Math.round(b.sobra)} clientes por minuto en la fila: te falta equipo. ` : ''}Con ${min === Infinity ? 'ese precio nunca recuperas tus gastos' : `${Math.ceil(min)} ventas por minuto ya no pierdes`}.</p><button class="pr" data-b="aplica">${igual ? 'Comprobar lo de hoy' : 'Aplicar y comprobar'}</button>`;
}
export function html(e, w) { return V[hoja](e, w); }
export const mueve = (e, v) => { plan.precio = v; document.getElementById('ypv').textContent = '$' + v; document.getElementById('ysal').innerHTML = salida(e); };
export const limpia = () => { hoja = 'resumen'; plan = null; tabla = false; };
export const HAZ = {
  hoja: (e, w, k) => ve(k), tabla: () => { tabla = !tabla; }, modulo: (e, w, k) => { e.modulos[k] = e.modulos[k] ? 0 : 1; if (k === 'futuro') plan = null; }, ycan: (e, w, k, n) => { plan.canal[k] = +n; },
  marca(e, w, k) { const o = Object.keys(SEG).sort((a, b) => w.sumaDe('deja', b) - w.sumaDe('deja', a)), D = x => w.sumaDe('deja', x) / w.minutos(); e.marca = { seg: k, bien: k === o[0] ? 1 : 0, t: k === o[0] ? `Correcto: te dejan ${din(D(k))} por minuto.` : `${SEG[k].n} deja ${din(D(k))} por minuto. Hay otro grupo que deja más: mira la gráfica de arriba.` }; },
  aplica(e) { const b = B.predice(e, plan); e.precio = plan.precio; e.canal = { ...plan.canal }; e.pron = { esp: b.gan, t: 110, fin: 0 }; return 'Plan aplicado. En dos minutos vemos si acertaste.'; }
};
