// Encuestas: tú escoges qué preguntar, cómo, a quién y a cuántos. Preguntar mal también da resultados, pero malos.
import { SEG, CAN, paga, acepta, cadaPaso } from './barrio.js';
const din = x => '$' + Math.round(x).toLocaleString('es-MX'), $ = q => document.querySelector(q);
export const COLC = { volantes: '#3a9d54', redes: '#8a5be0', mapa: '#d9482f', creador: '#0f9aa8', agencia: '#c2187a' }, VIA = { ...Object.fromEntries(Object.entries(CAN).map(([k, c]) => [k, c.n])), agencia: 'Campaña de Renata', calle: 'Iba pasando', leal: 'Ya te conocía' };
// t: cómo se pregunta. mal: qué le pasa a la respuesta si la pregunta está torcida
export const PREG = {
  importa: { n: 'Qué les importa', sirve: 'Para elegir tu mensaje', o: { precio: 'Precio', rapido: 'Rapidez', calidad: 'Calidad' }, v: [
    { t: '¿Verdad que lo más importante es un café de calidad?', mal: 'La pregunta ya traía la respuesta. Casi todos dijeron que sí por amabilidad.' },
    { t: 'La última vez que elegiste un café, ¿qué pesó más?' },
    { t: '¿Quieres que sea rápido y barato?', mal: 'Preguntaste dos cosas juntas. No hay forma de saber a cuál le dijeron que sí.' }] },
  canal: { n: 'Cómo se enteran', sirve: 'Para elegir dónde anunciarte', o: Object.fromEntries(Object.entries(CAN).map(([k, c]) => [k, c.n])), v: [
    { t: '¿Cómo conociste el último café nuevo al que fuiste?' },
    { t: 'Nos has visto en redes sociales, ¿no?', mal: 'Empujaste hacia una respuesta. Muchos dicen que sí aunque no se acuerden.' }] },
  pago: { n: 'Cuánto pagan', sirve: 'Para poner tu precio', v: [
    { t: '¿Cuánto pagarías por un café increíble?', mal: 'Imaginar no cuesta. La gente suele decir más de lo que de verdad paga.' },
    { t: '¿Cuánto pagaste por tu último café?' }] },
  irse: { n: 'Qué los haría irse', sirve: 'Para saber qué cuidar', o: { espera: 'Esperar mucho', caro: 'Que suba el precio', sabor: 'Que baje el sabor' }, v: [
    { t: 'La última vez que dejaste de ir a un lugar, ¿por qué fue?' },
    { t: '¿Volverías aquí siempre?', mal: 'Casi nadie te va a decir que no en tu cara. Pregunta por algo que ya pasó.' }] }
};
export const DONDE = { barra: { n: 'En la barra', d: 'Solo a quien ya te compra', mal: 'Solo oíste a quien ya te compra. Los que no entran siguen siendo un misterio.' }, calle: { n: 'En la calle', d: 'A cualquiera que pase' }, amigos: { n: 'A mis amistades', d: 'Ocho personas, gratis', mal: 'Tus amistades te quieren: contestan lo que te gusta oír.' } };
export const CUANTOS = [10, 40, 120], CADA = 2;
const cuesta = d => d.a === 'amigos' ? 0 : d.n * CADA, IRSE = { est: { espera: 0.25, caro: 0.6, sabor: 0.15 }, ofi: { espera: 0.65, caro: 0.15, sabor: 0.2 }, fam: { espera: 0.2, caro: 0.2, sabor: 0.6 } };
const saca = (p, azar) => { let r = azar() * Object.values(p).reduce((a, b) => a + b, 0); for (const k in p) if ((r -= p[k]) <= 0) return k; return Object.keys(p)[0]; };
const eleva = (o, x) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v ** x]));
function contesta(e, q, i, s, a, azar) {
  const torcida = !!PREG[q].v[i].mal, am = a === 'amigos';
  if (q === 'pago') return Math.round(paga({ ...e, barra: 1, rival: 0, prov: { cal: 0 } }, s) * (0.94 + (azar() - 0.5) * 0.24) * (torcida ? 1.21 : 1) * (am ? 1.25 : 1));
  if (q === 'importa') return torcida ? (i === 0 ? (azar() < 0.86 ? 'calidad' : saca(SEG[s].gusto, azar)) : azar() < 0.5 ? 'rapido' : 'precio') : am && azar() < 0.7 ? 'calidad' : saca(eleva(SEG[s].gusto, 2.4), azar);
  if (q === 'canal') return torcida ? (azar() < 0.72 ? 'redes' : saca(eleva(Object.fromEntries(Object.keys(CAN).map(c => [c, CAN[c].ef[s]])), 1.5), azar)) : azar() < 0.12 ? saca({ volantes: 1, redes: 1, mapa: 1, creador: 1 }, azar) : saca(eleva(Object.fromEntries(Object.keys(CAN).map(c => [c, CAN[c].ef[s]])), 1.5), azar);
  return torcida || am ? (azar() < 0.34 ? 'espera' : azar() < 0.5 ? 'caro' : 'sabor') : saca(IRSE[s], azar);
}
export function levanta(e, d, azar = Math.random) {   // d: { q: {pregunta: versión}, a, n }
  const r = {}, gente = { est: 0, ofi: 0, fam: 0 }, n = d.a === 'amigos' ? 8 : d.n; for (const q in d.q) r[q] = { est: {}, ofi: {}, fam: {} };
  for (let i = 0; i < n; i++) { const s = saca(Object.fromEntries(Object.keys(SEG).map(k => [k, SEG[k].flujo * (d.a === 'barra' ? acepta(e, k) * (e.seg === k ? 1.6 : 0.8) : 1)])), azar); gente[s]++; for (const q in d.q) { const x = contesta(e, q, d.q[q], s, d.a, azar), o = r[q][s]; if (q === 'pago') { o.t = (o.t || 0) + x; o.c = (o.c || 0) + 1; } else o[x] = (o[x] || 0) + 1; } }
  return { r, gente, n };
}
export const nota = d => (Object.keys(d.q).length >= 2 && Object.entries(d.q).every(([q, i]) => !PREG[q].v[i].mal) ? 1 : 0) + (d.a === 'calle' ? 1 : 0) + (d.n >= 40 && d.a !== 'amigos' ? 1 : 0);
export const margen = n => Math.round(98 / Math.sqrt(n));
export function corre(e, dt, avisa, azar) {
  const s = e.enc; if (!s || s.fin || (s.t -= dt) > 0) return; Object.assign(s, levanta(e, s, azar), { fin: 1, nota: nota(s) }); e.cuenta.encuestas = (e.cuenta.encuestas || 0) + 1; e.cuenta.encB = Math.max(e.cuenta.encB || 0, s.nota);
  for (const q in s.r) if (!PREG[q].v[s.q[q]].mal && s.a === 'calle') e.sabe[q] = { r: s.r[q], n: s.n }; avisa('encuesta', s);
}
cadaPaso.push(corre);
/* ---------- pantalla ---------- */
let toco = 0, d = { q: {}, a: 'calle', n: 10 }, abierta = null; export const limpia = () => { d = { q: {}, a: 'calle', n: 10 }; abierta = null; }, borrador = () => d, tocada = () => toco;
const tope = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0], suma = o => Object.values(o).reduce((a, b) => a + b, 0), pt = s => `<i class="pt" style="background:${{ est: '#ffc23d', ofi: '#4b7bec', fam: '#f7678f' }[s]}"></i>`;
export function tabla(q, r) { return Object.keys(SEG).map(s => { const o = r[s]; if (q === 'pago') return `<div class="li enl"><span>${pt(s)}${SEG[s].n}</span><b>${o.c ? `${din(o.t / o.c)} en promedio` : 'nadie contestó'}</b><span>${o.c || 0}</span></div>`; const t = tope(o), n = suma(o); return `<div class="li enl"><span>${pt(s)}${SEG[s].n}</span><b>${t ? `${PREG[q].o[t[0]]}, ${Math.round(t[1] / n * 100)}%` : 'nadie contestó'}</b><span>${n}</span></div>`; }).join(''); }
export const pista = (e, q) => e.sabe?.[q] ? `<div class="pis2"><b>Tu encuesta dice</b>${tabla(q, e.sabe[q].r)}</div>` : '';
export function html(e) {
  const s = e.enc; let h = '<button class="atras" data-a="atrasM">‹ Marketing</button>';
  if (s && !s.fin) return h + `<div class="blo"><h3>Preguntando: faltan ${Math.ceil(s.t)} s</h3><p>Puedes seguir jugando. Te aviso cuando terminen.</p><span class="barra"><u style="width:${100 - s.t / 25 * 100}%"></u></span></div>`;
  if (s) h += `<div class="blo"><h3 class="res">Contestaron ${s.n} personas</h3><p>${s.a === 'calle' ? `Cada porcentaje puede moverse unos ${margen(s.n)} puntos, y más dentro de cada grupo.` : DONDE[s.a].mal}</p>${Object.keys(s.r).map(q => `<h4>${PREG[q].v[s.q[q]].t}</h4>${tabla(q, s.r[q])}${PREG[q].v[s.q[q]].mal ? `<p class="mal2">${PREG[q].v[s.q[q]].mal}</p>` : ''}`).join('')}<p></p><p><b>Inés:</b> ${s.nota === 3 ? 'Buena encuesta. Ya puedes decidir con esto. Los datos quedan a la vista en Marketing.' : s.nota === 2 ? (s.n < 40 ? 'Vas bien, pero con tan poca gente puede ser suerte.' : s.a !== 'calle' ? 'Buenas preguntas, pero a las personas equivocadas.' : 'Bien elegida la gente. Revisa cómo preguntaste, y pregunta al menos dos cosas.') : 'Yo no decidiría con esto. Lee qué salió mal y hazla otra vez.'}</p></div>`;
  h += `<div class="blo"><h3>${s ? 'Haz otra' : 'Arma tu encuesta'}</h3><p>Abre un tema y elige cómo preguntarlo. Máximo tres: la gente trae prisa.</p>${Object.entries(PREG).map(([q, p], i, l) => `<div class="preg ${q in d.q ? 'on' : ''}"><button class="${!abierta && l.find(x => !(x[0] in d.q))?.[0] === q ? 'aqui' : ''}" data-a="tema:${q}" aria-expanded="${abierta === q}"><b>${p.n}</b><small>${q in d.q ? p.v[d.q[q]].t : p.sirve}</small></button>${abierta === q ? `<div class="frs aqui">${p.v.map((v, i) => `<button data-a="frase:${q}:${i}" class="${d.q[q] === i ? 'on' : ''}">${v.t}</button>`).join('')}${q in d.q ? `<button data-a="frase:${q}:x" class="qui">Quitar esta pregunta</button>` : ''}</div>` : ''}</div>`).join('')}</div>`;
  const c = cuesta(d), n = Object.keys(d.q).length; return h + `<div class="blo"><h3>¿A quién le preguntas?</h3><div class="op">${Object.entries(DONDE).map(([k, x]) => `<button data-a="donde:${k}" class="${d.a === k ? 'on' : ''}">${x.n}<small>${x.d}</small></button>`).join('')}</div>${d.a === 'amigos' ? '' : `<p></p><h3>¿A cuántas personas?</h3><div class="op">${CUANTOS.map(k => `<button data-a="cuantos:${k}" class="${d.n === k ? 'on' : ''}">${k}<small>${din(k * CADA)}</small></button>`).join('')}</div>`}<p></p><button class="pr" data-a="sal" ${n && e.dinero >= c ? '' : 'disabled'}>${n ? `Salir a preguntar${c ? ` por ${din(c)}` : ''}` : 'Elige al menos una pregunta'}</button></div>`;
}
export const HAZ = {
  tema(e, w, q) { toco = 1; abierta = abierta === q ? null : q; }, frase(e, w, q, i) { if (i === 'x') delete d.q[q]; else { if (!(q in d.q) && Object.keys(d.q).length >= 3) return 'Ya tienes tres. Quita una para cambiarla.'; d.q[q] = +i; } abierta = null; }, donde(e, w, k) { d.a = k; }, cuantos(e, w, n) { d.n = +n; },
  sal(e) { const c = cuesta(d); if (!Object.keys(d.q).length || e.dinero < c || e.enc && !e.enc.fin) return; e.dinero -= c; e.enc = { ...structuredClone(d), t: 25 }; d.q = {}; toco = 0; $('#cont').scrollTop = 0; return 'ok'; }
};
/* ---------- quién llega por dónde ---------- */
export function porCanal(e) {   // ventas por canal y grupo, desde que empezaste
  const o = e.origen || {}, l = Object.keys(VIA).filter(k => o[k]).map(k => [k, suma(o[k]), o[k]]).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...l.map(x => x[1])); if (!l.length) return '<p>Se llena cuando empiecen a comprarte.</p>';
  return `<div class="oris">${l.map(([k, n, x]) => { const g = tope(x), f = Math.round(g[1] / n * 100); return `<div class="ori"><span><i class="ban" style="background:${COLC[k] || (k === 'leal' ? '#ff3f6e' : '#c9c5d6')}"></i>${VIA[k]}</span><b>${n}</b><span class="pila" style="width:${Math.max(4, n / max * 100)}%">${Object.keys(SEG).map(s => x[s] ? `<u style="flex:${x[s]};background:${{ est: '#ffc23d', ofi: '#4b7bec', fam: '#f7678f' }[s]}"></u>` : '').join('')}</span><small>${n < 8 ? 'Todavía son pocos para saber' : f >= 55 ? `Sobre todo ${SEG[g[0]].n.toLowerCase()}: ${f}%` : 'Llegan de todo un poco'}</small></div>`; }).join('')}</div><p class="ley">${Object.keys(SEG).map(s => pt(s) + SEG[s].n).join(' ')}</p>`;
}
