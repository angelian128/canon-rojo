// La junta: cuatro personas, cuatro propuestas y solo tres fichas de prioridad.
import { din } from './misiones.js';
import { cara } from './telefono.js';
export const EQUIPO = {
  ines: { n: 'Inés', q: 'Análisis', cara: ['#c98a5f', '#3a2a2a', 'trenza', '#4b7bec'], c: ['#c98a5f', '#3a2a2a', '#4b7bec'] },
  kenji: { n: 'Kenji', q: 'Diseño', cara: ['#f6c9a3', '#1f1d2e', 'corto', '#2fb5a5'], c: ['#f6c9a3', '#1f1d2e', '#2fb5a5'] },
  rodrigo: { n: 'Rodrigo', q: 'Ventas', cara: ['#e0a276', '#6a4327', 'corto', '#ff7d5a'], c: ['#e0a276', '#6a4327', '#ff7d5a'] },
  amara: { n: 'Amara', q: 'Finanzas', cara: ['#8a5534', '#1f1d2e', 'chongo', '#7a6be0'], c: ['#8a5534', '#1f1d2e', '#7a6be0'] }
};
const mil = w => Math.max(0.1, w.minutos()), pct = x => Math.round(x * 100) + '%';
// n: propuesta. mide: el número que debe moverse. alto: si es bueno que suba. duda: lo que cuenta la gráfica cuando escuchas a la persona
export const IDEAS = {
  anuncios: { n: 'Afinar los anuncios', lema: 'Nos ven, pero les hablamos mal. Dame prioridad y rinden más.', kpi: 'Clientes por anuncios', mide: (e, w) => ['volantes', 'redes', 'mapa', 'creador'].reduce((a, k) => a + w.sumaDe('canal', k), 0) / mil(w), alto: 1, f: x => x.toFixed(1) + '/min', duda: (e, w) => `Los anuncios nos traen ${(IDEAS.anuncios.mide(e, w)).toFixed(1)} clientes por minuto y cuestan ${din(w.suma('pub') / mil(w))}.` },
  voz: { n: 'Que nos volteen a ver', lema: 'Una fachada que nadie nota es una pared.', kpi: 'Gente que se fija', mide: (e, w) => w.suma('fijan') / Math.max(1, w.suma('pasan')), alto: 1, f: pct, duda: (e, w) => `De cada 100 que pasan, se fijan ${Math.round(IDEAS.voz.mide(e, w) * 100)}. ${IDEAS.voz.mide(e, w) > 0.75 ? 'Bueno… ya casi todos.' : 'Los demás ni voltean.'}` },
  trato: { n: 'Recordar a cada cliente', lema: 'Si sabemos su nombre, vuelven.', kpi: 'Clientes frecuentes', mide: e => e.leales, alto: 1, f: x => String(Math.floor(x)), duda: (e, w) => `Tenemos ${Math.floor(e.leales)} frecuentes. ${w.suma('vuelven')} de las últimas ${w.suma('compran')} compras fueron suyas.` },
  rapidez: { n: 'Sacar la fila más rápido', lema: 'Cada persona que se va de la fila es dinero caminando.', kpi: 'Ventas por minuto', mide: (e, w) => w.suma('compran') / mil(w), alto: 1, f: x => x.toFixed(1), duda: (e, w) => { const f = w.suma('fila'); return f > 4 ? `En el último minuto y medio se fueron ${f} por la fila.` : `Se fueron ${f} por la fila. La verdad… no es tan grave.`; } },
  cruzada: { n: 'Ofrecer algo más en cada venta', lema: '«¿Se lo acompaño con pan?» Cinco palabras, puro margen.', kpi: 'Lo que deja cada venta', mide: (e, w) => w.suma('compran') ? (w.suma('venta') - w.suma('costo')) / w.suma('compran') : 0, alto: 1, f: x => din(x), duda: (e, w) => `Hoy cada venta deja ${din(IDEAS.cruzada.mide(e, w))}. Con pan deja mucho más.` },
  ahorro: { n: 'Cortar el desperdicio', lema: 'No hay que vender más. Hay que tirar menos.', kpi: 'Costo de cada venta', mide: (e, w) => w.suma('compran') ? w.suma('costo') / w.suma('compran') : 0, alto: 0, f: x => '$' + x.toFixed(1), duda: (e, w) => `Cada venta nos cuesta ${'$' + IDEAS.ahorro.mide(e, w).toFixed(1)}. Se tira leche, pan y café.` }
};
export const DURA = 150, FICHAS = 3;
const medio = e => Object.values(e.animo).reduce((a, b) => a + b, 0) / 4;
// cada quien defiende lo de su área; cambia un poco según cómo va el negocio
export function propuestas(e, w) { const c = e.camp, ruido = c && (!c.fin || e.t - (c.f ?? 0) < 110), ads = w.suma('pub') > 5 && !ruido, fila = w.suma('fila') / Math.max(1, w.suma('entran') + w.suma('fila')); return { ines: ads ? 'anuncios' : 'trato', kenji: 'voz', rodrigo: fila > 0.1 ? 'rapidez' : 'cruzada', amara: ads ? (e.t % 200 < 100 ? 'ahorro' : 'trato') : 'ahorro' }; }
let j = null, dijo = null;
export const enJunta = () => !!j, oidos = () => j?.oido.length || 0, quienes = () => Object.keys(EQUIPO);
export function abreJunta(e, w) { j = { p: propuestas(e, w), f: {}, oido: [] }; dijo = null; }
export const limpia = () => { j = null; dijo = null; };
export const recien = () => { const d = dijo; dijo = null; return d; };   // para la burbuja sobre la cabeza
export const equipo = Object.fromEntries(Object.keys(EQUIPO).map(k => [k, EQUIPO[k].c])), fichas = k => j?.f[k] || 0, lema = k => IDEAS[j.p[k]].lema;
const usadas = () => Object.values(j.f).reduce((a, b) => a + b, 0);
export function html(e) {
  const l = FICHAS - usadas(); return `<div class="blo fic"><h3>${l ? `Te ${l === 1 ? 'queda' : 'quedan'} ${l} ${l === 1 ? 'ficha' : 'fichas'}` : 'Ya repartiste tus fichas'} <span class="monedas" aria-hidden="true">${'<i></i>'.repeat(l)}</span></h3><p>Juntar fichas en una sola idea pesa mucho más que repartirlas. Hay tiempo para escuchar a ${2 - j.oido.length || 'nadie'} más.</p></div>`
    + Object.keys(EQUIPO).map(k => { const g = EQUIPO[k], i = IDEAS[j.p[k]], n = j.f[k] || 0, o = j.oido.includes(k); return `<div class="blo pro ${n ? 'con' : ''}"><div class="pq"><span class="cara">${cara(g.cara)}</span><div><b>${g.n}</b> <small>${g.q}</small><h3>${i.n}</h3></div></div><p>«${o ? i.dato : i.lema}»</p><div class="pf"><button data-a="oye:${k}" ${o || j.oido.length >= 2 ? 'disabled' : ''}>${o ? 'Ya te dio el dato' : 'Pedirle un dato'}</button><span class="mas"><button data-a="ficha:${k}:-1" aria-label="Quitar ficha a ${g.n}" ${n ? '' : 'disabled'}>−</button><span class="monedas" aria-label="${n} fichas">${'<i></i>'.repeat(n)}${'<i class="v"></i>'.repeat(3 - n)}</span><button data-a="ficha:${k}:1" aria-label="Dar ficha a ${g.n}" ${l ? '' : 'disabled'}>+</button></span></div></div>`; }).join('')
    + `<button class="pr" data-a="cierrajunta" ${l ? 'disabled' : ''}>Cerrar la junta</button>`;
}
export function resumen(e) {   // lo que se ve en Equipo entre junta y junta
  const p = e.plan, a = medio(e); let h = `<div class="blo"><h3>Junta de estrategia</h3>`;
  if (p && !p.fin) h += `<p>Prioridad: <b>${IDEAS[p.pri].n}</b>. Se revisa en ${Math.ceil(p.t)} s.</p><div class="barra"><u style="width:${(1 - p.t / DURA) * 100}%"></u></div>`;
  else { if (p) h += `<p>${p.texto}</p>`; h += `<button class="pr az" data-a="junta">Convocar junta</button>`; }
  return h + `<p></p><p>Ánimo del equipo: ${a >= 70 ? 'alto, atienden más rápido' : a >= 48 ? 'normal' : 'bajo, atienden más lento'}. A nadie le gusta que nunca le hagan caso.</p><div class="ani">${Object.keys(EQUIPO).map(k => `<div><span class="cara">${cara(EQUIPO[k].cara)}</span><span class="barra"><u style="width:${e.animo[k]}%"></u></span><small>${EQUIPO[k].n}</small></div>`).join('')}</div></div>`;
}
export const HAZ = {
  oye(e, w, k) { if (j.oido.length >= 2) return; j.oido.push(k); const i = IDEAS[j.p[k]]; i.dato = i.duda(e, w); e.animo[k] = Math.min(100, e.animo[k] + 4); dijo = [k, i.dato]; },
  ficha(e, w, k, d) { const n = (j.f[k] || 0) + +d; if (n < 0 || +d > 0 && usadas() >= FICHAS) return; j.f[k] = n; if (+d > 0) dijo = [k, n === 3 ? '¡Con todo!' : n === 2 ? 'Así sí se puede.' : 'Algo es algo.']; },
  cierrajunta(e, w) {
    const f = {}; for (const k in EQUIPO) { const n = j.f[k] || 0; if (n) f[j.p[k]] = (f[j.p[k]] || 0) + n; e.animo[k] = Math.max(5, Math.min(100, e.animo[k] + (n ? 5 * n : -9))); }
    const pri = Object.keys(f).sort((a, b) => f[b] - f[a])[0]; const ya = e.plan, i = IDEAS[pri], hoy = i.mide(e, w);
    // si repites una prioridad que no alcanzó, se compara contra el punto de partida, no contra lo que ya empujaste
    e.plan = { t: DURA, f, pri, antes: ya?.pri === pri && !ya.bien ? (i.alto ? Math.min : Math.max)(ya.antes, hoy) : hoy, fin: 0 }; j = null; return 'cierra';
  }
};
export function corre(e, w, dt, avisa) {
  const p = e.plan; if (!p || p.fin || (p.t -= dt) > 0) return; const i = IDEAS[p.pri], d = i.mide(e, w), c = (d - p.antes) / Math.max(0.001, Math.abs(p.antes)) * (i.alto ? 1 : -1); p.fin = 1; p.bien = c >= 0.06 ? 1 : 0; e.cuenta.juntas = (e.cuenta.juntas || 0) + 1;
  if (p.bien) e.habito[p.pri] = Math.min(2, (e.habito[p.pri] || 0) + 0.6);
  p.texto = `${i.kpi}: de ${i.f(p.antes)} a ${i.f(d)}. ${p.bien ? 'Funcionó, y una parte se queda como costumbre.' : p.f[p.pri] < 2 ? 'Casi no se movió: repartiste las fichas entre todo.' : p.pri === 'rapidez' ? 'Casi no se movió: la fila no era lo que te frenaba.' : 'Casi no se movió. Quizá no era lo que hoy te frena.'}`; avisa('plan', p);
}
