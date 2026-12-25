import * as B from './barrio.js';
import { MIS, avance as mideMision, din, nivel as nv, alDia, ETAPA } from './misiones.js';
import * as Tel from './telefono.js';
import * as Br from './brujula.js';
import { GENTE } from './tratos.js';
import * as M from './mundo.js';
import { despierta, alterna, suena, sfx } from './sonido.js';
const $ = s => document.querySelector(s), { SEG, MSJ, CAN, MEJ, EQ } = B, LLAVE = 'lupe-partida';
import * as A from './arte.js';
import * as Ta from './taller.js';
import { paso, AYUDA } from './guia.js';
import { FU, TEMAS, HICE } from './fuentes.js';
import { abiertas as abZ, PROY } from './ciudad.js';
import * as En from './encuesta.js';
import * as Hi from './historias.js';
import * as Ju from './juntas.js';
import * as Ci from './sucursales.js';
import { nueva as nuevaCiudad, cuenta as cuentaZ, ZONAS } from './ciudad.js';
const { esc } = A, frase = k => esc(B.frase(e, k));
const CARA = Tel.cara(['#f0c8a0', '#e4e0d8', 'canas', '#6b5a48']);
document.querySelectorAll('.cara').forEach(c => c.innerHTML = CARA);

/* ---------- partida ---------- */
function carga() { try { const g = JSON.parse(localStorage.getItem(LLAVE)); if (g?.v >= 1 && g.v <= 3) { alDia(g); const n = B.nuevo(); return conCiudad({ ...n, ...g, canal: { ...n.canal, ...g.canal }, modulos: { ...n.modulos, ...g.modulos }, animo: { ...n.animo, ...g.animo }, arte: { ...n.arte, ...g.arte } }); } } catch { /* empieza de cero */ } return B.nuevo(); }
function conCiudad(e) { if (!e.ciudad && e.mision >= nv('crecer')) e.ciudad = nuevaCiudad(); return e; }
let muestra = null;   // null: cargando. 0: jugando. Si no, la copia que se ve detrás del panel de inicio
let e = carga(), hoja = null, sigue = null, apretado = false, previo = '', enfria = 0;
const w = B.crear(e, avisa);
const guarda = () => { if (muestra === null) return; e.sello = Date.now(); e.enJuego = muestra === 0 ? { h: $('#taller').hidden ? $('#brujula').hidden ? hoja === 'junta' ? 'equipo' : hoja : 'datos' : 'taller' } : null; e.mk = MIS[e.mision]?.k || 'finM'; e.ganaba = Math.max(0, w.t > 40 ? w.ganancia() + Ci.total(e) : e.ganaba || 0); try { localStorage.setItem(LLAVE, JSON.stringify(e)); } catch { /* sin espacio */ } };
setInterval(guarda, 2500); document.addEventListener('visibilitychange', () => document.hidden && guarda()); addEventListener('pagehide', guarda);

// una meta cumplida se queda cumplida aunque el número baje antes de cobrarla
function avance(e, w) { const a = mideMision(e, w); if (a?.listo) e.logrado = e.mision; else if (a && e.logrado === e.mision) { a.listo = true; a.k = 1; } return a; }

/* ---------- avisos y dinero que vuela ---------- */
function aviso(t) { const d = document.createElement('div'); d.innerHTML = t; $('#avisos').append(d); while ($('#avisos').children.length > 2) $('#avisos').firstChild.remove(); setTimeout(() => d.remove(), 3600); }
function flota(x, y, z, t, c = '') { if ($('#vuelo').children.length > 45) return; const [a, b] = M.aPantalla(x, y, z), d = document.createElement('div'); d.className = 'b ' + c; d.textContent = t; d.style.transform = `translate(${a - 30}px,${b - 12}px)`; $('#vuelo').append(d); setTimeout(() => d.remove(), 1150); }
function confeti() { const cs = ['#ff7d5a', '#ffc23d', '#2fb5a5', '#4b7bec', '#f7678f']; for (let i = 0; i < 46; i++) { const d = document.createElement('i'), a = Math.random() * 6.3, r = 120 + Math.random() * 260; d.className = 'k'; d.style.cssText = `left:50%;top:42%;background:${cs[i % 5]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r + 160}px;--r:${Math.random() * 900}deg`; $('#vuelo').append(d); setTimeout(() => d.remove(), 2200); } }
function avisa(q, d) {
  if (q === 'venta') { flota(d.p.x, 1.9, d.p.z, d.gratis ? 'Gratis' : '+' + din(d.v), d.gr ? 'g' : ''); sfx('venta'); }
  else if (q === 'fila') flota(d.x, 1.9, d.z, 'Se fue', 'n');
  else if (q === 'prueba') { sfx('logro'); aviso('Terminó la prueba. Mira en Marketing cuál ganó.'); }
  else if (q === 'sinCaja') aviso('Te quedaste sin dinero: apagué tus anuncios.');
  else if (q === 'segundo') pinta();
  else if (q === 'atraso') { sfx('no'); aviso(`No te alcanzó para pagarle a ${GENTE[d.id].q}. Crece tu deuda y baja tu historial.`); }
  else if (q === 'pagado') { sfx('logro'); aviso(`Terminaste de pagarle a ${GENTE[d.id].q}. Sube tu historial.`); }
  else if (q === 'cobro') { sfx('logro'); aviso(`Torre Norte pagó ${din(d.m)}.`); }
  else if (q === 'campana') { sfx('compra'); aviso(`La campaña trajo ${d.n} clientes${d.n ? `, a ${din(d.pre / d.n)} cada uno` : ''}.`); }
  else if (q === 'encuesta') { if (hoja === 'encuesta') $('#cont').scrollTop = 0; sfx('logro'); aviso(`Contestaron ${d.n} personas. Míralo en Marketing, Encuestas.`); }
  else if (q === 'plan') { sfx(d.bien ? 'logro' : 'no'); aviso(d.texto); }
  else if (q === 'geo') { sfx('compra'); aviso('Terminó el experimento. Falta tu cálculo en Ciudad.'); }
  else if (q === 'lanzado') { sfx('logro'); aviso(`«${esc(d.nom)}» ya se contagia sola.`); }
  else if (q === 'pronostico') { sfx('compra'); aviso(`Calculaste ${din(d.esp)} por minuto y fueron ${din(d.real)}.`); }
}

/* ---------- Ernesto ---------- */
function platica(frases, boton = 'Va', al) {
  let i = 0; const pon = () => { const q = frases[i], s = q.s ? $(q.s) : null; $('#platica p').innerHTML = q.t || q; $('#platica .fin').textContent = i < frases.length - 1 ? 'Sigue' : boton; const r = s?.getBoundingClientRect(); $('#platica').classList.toggle('medio', !!r && r.top > innerHeight * 0.5); $('#platica').classList.toggle('bajo', !!r && r.top <= innerHeight * 0.5); aro(r); }; pon(); $('#platica').hidden = false;
  $('#platica .fin').onclick = () => { sfx('toque'); if (++i < frases.length) return pon(); $('#platica').hidden = true; aro(null); al?.(); };
}
const aro = r => { const a = $('#aro'), si = r && r.width && r.height; a.hidden = !si; if (si) a.style.cssText = `left:${r.left - 6}px;top:${r.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px`; };
const presenta = () => { const m = MIS[e.mision]; if (!m) return; e.visto = e.mision; conCiudad(e); if (m.rival && !e.rival) { e.rival = 1; M.actualiza(e); M.vista.mx = 6; M.vista.mz = 14; } const nue = Object.values({ ...MEJ, ...EQ }).filter(x => e.mision > 2 && x.desde === e.mision).map(x => x.n); platica(nue.length ? [...m.di, `También se abrió algo nuevo en Local: <b>${nue.join('</b> y <b>')}</b>.`] : m.di, 'A darle', () => { if (m.rival) { M.vista.mx = 0.6; M.vista.mz = 2.6; } pinta(); }); };
const DATOS = { SEG, GENTE, PROY, A, IDEAS: Ju.IDEAS, frase: B.frase, cac: B.cac, valor: B.valorCliente, margen: B.margenVisita, zonas: e => abZ(e).map(k => ZONAS[k].n).join(', ') };
function cobraMision() {
  const m = MIS[e.mision]; if (!m) return; try { e.hice[m.k] = HICE[m.k](e, w, DATOS); } catch { /* sin detalle */ }
  e.dinero += m.premio; e.mision++; const hn = Hi.HIS.find(h => nv(h.des) === e.mision); quieta = null; sfx('logro'); confeti(); abre(null);
  platica([`¡Lo lograste! Aquí tienes <b>${din(m.premio)}</b>.<span class="sb"><b>${m.idea}</b><br>${m.sabe}</span>`], e.mision < MIS.length ? 'Siguiente' : 'Gracias, Ernesto', () => {
    if (hn) setTimeout(() => aviso(`Historia nueva en el libro: ${hn.de}.`), 900);
    if (e.mision === ETAPA[0]) { confeti(); return platica(['Terminaste la <b>licenciatura</b>. Levantaste una cafetería que la gente elige aunque enfrente sea más barato.', 'Te preparé un resumen: qué aprendiste, cómo lo viviste y <b>de qué fuentes sale</b>.'], 'Ver lo que aprendí', () => reporte(0, () => platica(['Ahora empieza la <b>maestría</b>: ya no vas a atender un café, vas a dirigir una empresa en cuatro zonas de la ciudad.'], 'Empezar la maestría', presenta))); }
    if (e.mision < MIS.length) return presenta(); confeti(); platica(['Terminaste la <b>maestría</b>. Decides dónde competir, qué prometer y en qué gastar, y lo compruebas con datos.', 'Aquí está todo lo que aprendiste y de dónde sale. Después puedes seguir haciendo crecer la empresa.'], 'Ver lo que aprendí', () => reporte(1));
  });
  guarda(); pinta();
}

/* ---------- lo que aprendí, con fuentes ---------- */
let alCerrar = null; const limpio = t => { const q = t.replace(/^[^:.]{3,40}: /, ''); return q[0].toUpperCase() + q.slice(1); };
function reporte(et = 0, al = null) {
  alCerrar = al; const hechos = new Set(MIS.slice(0, e.mision).filter(m => (m.et || 0) === et).map(m => m.k)), de = k => MIS.find(m => m.k === k), fin = e.mision >= ETAPA[0] + (et ? ETAPA[1] : 0);
  const una = f => `<li>${f.u ? `<a href="${f.u}" target="_blank" rel="noopener">${f.t}</a>` : `<b>${f.t}</b>`}<small>${f.a}. ${f.r}</small></li>`;
  const cu = TEMAS.map(([t, l]) => [t, l.filter(k => hechos.has(k))]).filter(([, l]) => l.length).map(([t, l]) => `<h3>${t}</h3>` + l.map(k => { const m = de(k), f = FU[k]; return `<details><summary><b>${m.idea}</b><span>${limpio(m.sabe)}</span></summary>${e.hice[k] ? `<h4>Cómo lo viviste</h4><p>${esc(e.hice[k])}</p>` : ''}<h4>Qué dice la fuente</h4><p>${f.dice}</p><ul>${f.f.map(una).join('')}</ul>${f.ojo ? `<h4>Ojo</h4><p>${f.ojo}</p>` : ''}</details>`; }).join('')).join('');
  const hv = Hi.HIS.filter(h => e.his[h.k] === 2 && (nv(h.des) >= ETAPA[0] ? 1 : 0) === et); $('#rcont').innerHTML = `<div class="rtop"><h2>${fin ? `Tu ${et ? 'maestría' : 'licenciatura'}, en ${hechos.size} ideas` : 'Lo que has aprendido'}</h2>${e.mision > ETAPA[0] ? `<div class="tir">${[0, 1].map(i => `<button data-r="${i}" class="${i === et ? 'on' : ''}">${ETAPAS[i]}</button>`).join('')}</div>` : ''}<p>${hechos.size ? 'Toca una idea para ver cómo la viviste y de dónde sale.' : 'Aquí se va a juntar cada idea que termines.'} Los números del juego son inventados; las ideas y las fuentes son reales. Casi todas están en inglés.</p></div>${cu}${hv.length ? `<h3>Consejos que aplicaste</h3>${hv.map(h => `<details><summary><b>${h.de}</b><span>${h.l}</span></summary><h4>Tu reto</h4><p>${h.reto}.</p><ul>${h.f.filter(q => q[1]).map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul></details>`).join('')}` : ''}<p class="rpie">Esto es una introducción jugando, no equivale a un título. Para profundizar, empieza por los libros gratuitos de OpenStax.</p>`;
  $('#reporte').hidden = false; $('#rcont').scrollTop = 0; $('#rcierra').textContent = al ? 'Seguir' : 'Cerrar';
}
$('#rcierra').onclick = () => { sfx('toque'); $('#reporte').hidden = true; const f = alCerrar; alCerrar = null; f?.(); };
$('#rcont').addEventListener('click', v => { const b = v.target.closest('[data-r]'); if (b) { sfx('toque'); reporte(+b.dataset.r, alCerrar); } });

$('#mision').onclick = () => { despierta(); const a = avance(e, w); if (a?.listo) cobraMision(); else if (MIS[e.mision]) { sfx('toque'); e.guia = 1; quieta = null; platica(e.mision ? MIS[e.mision].di : MIS[0].di.slice(2), 'Ya', () => { const h = MIS[e.mision].abre; if (h && abiertas().includes(h)) abre(h); }); } };

/* ---------- pestañas ---------- */
const IC = { ciudad: '<path d="M3 21V9l6-3v15M9 21V3l7 3v15M16 21V11h5v10M2 21h20M12 9v.1M12 13v.1M12 17v.1"/>', contactos: '<path d="M7 3h10v18H7zM10.500 18h3"/>', local: '<path d="M3 10l2-6h14l2 6M4 10v10h16V10M9 20v-6h6v6"/>', equipo: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2.200.8 3.500 2.700 3.500 5.500"/>', marketing: '<path d="M4 10v5h4l9 5V5L8 10zM20.500 10v5M8 15l1.500 6"/>', datos: '<path d="M4 20V11M10 20V4M16 20v-6M21 20H3"/>' };
const TIT = { local: 'Local', equipo: 'Equipo', marketing: 'Marketing', contactos: 'Contactos', ciudad: 'Ciudad', datos: 'Brújula', encuesta: 'Encuesta' }, DESDE = { ciudad: nv('crecer'), equipo: 1, local: 2, marketing: 3, datos: nv('cac'), contactos: nv('trato') }, ADS = MIS.findIndex(m => m.idea === 'Costo por cliente');
const abiertas = () => ['local', 'equipo', 'marketing', 'contactos', 'ciudad', 'datos'].filter(k => e.mision >= DESDE[k]);
const nivel = k => k === 'barra' ? e.barra : e[k];
function ficha(k, m) { const c = B.precioMej(e, k), n = nivel(k); return `<div class="f"><div><b>${m.n}</b><p>${m.d}</p><div class="niv">${Array.from({ length: m.max }, (_, i) => `<i class="${i < n ? 's' : ''}"></i>`).join('')}</div></div>${c ? `<button class="pr" data-a="compra:${k}" ${e.dinero < c ? 'disabled' : ''}>${din(c)}</button>` : '<button class="pr" disabled>Lleno</button>'}</div>`; }
const linea = (n, k, v, c) => `<div class="li"><span>${n}</span><span class="barra"><u style="width:${Math.round(Math.min(1, k) * 100)}%;background:${c}"></u></span><span>${v}</span></div>`;
const pt = s => `<i class="pt" style="background:${M.COLOR[s]}"></i>`;
const VISTA = {
  local: () => Object.entries(MEJ).filter(([, m]) => e.mision >= m.desde).map(([k, m]) => ficha(k, m)).join(''),
  equipo: () => (e.mision >= nv('junta') ? Ju.resumen(e) : '') + Object.entries(EQ).map(([k, m]) => ficha(k, m)).join('') + `<div class="blo"><h3>Lo que pagas siempre</h3><div class="cu"><span>Renta</span><span>${din(B.RENTA)}/min</span><span>Sueldos</span><span>${din(B.SUELDO * e.cajas)}/min</span><span class="to">Costos fijos</span><span class="to">${din(B.fijos(e))}/min</span></div></div>`,
  marketing() {
    const enc = e.mision >= nv('encuesta') ? `<div class="blo"><h3>Pregúntale a la gente</h3><p>${e.enc && !e.enc.fin ? `Preguntando: faltan ${Math.ceil(e.enc.t)} s.` : 'Averigua qué quieren, cómo se enteran y cuánto pagan.'}</p><button class="pr az" data-a="encuesta">${e.enc?.fin ? 'Ver o hacer encuestas' : 'Encuestas'}</button></div>` : ''; if (e.mision < nv('seg')) return enc;
    let h = e.mision >= nv('crear') ? `<div class="blo tal"><h3>Tu taller</h3><p>Aquí creas: nadie más tiene lo que tú hagas.</p><div class="op">${[['frases', 'Frases', 'crear'], ['cartel', 'Cartel', 'cartel'], ['bebida', 'Bebida', 'bebida']].filter(q => e.mision >= nv(q[2])).map(([k, n]) => `<button data-a="taller:${k}">${n}</button>`).join('')}</div></div>` : '';
    h += `<div class="blo"><h3>¿A quién le hablas?</h3><p>Tu elección cambia quién se anima a entrar y a quién le llegan tus anuncios.</p><div class="op">${Object.entries(SEG).map(([k, s]) => `<button data-a="seg:${k}" aria-pressed="${e.seg === k}" class="${e.seg === k ? 'on' : ''}">${pt(k)}${s.n}<small>${{ est: 'Muchos, poco dinero', ofi: 'Con prisa', fam: 'Pocas, pagan más' }[k]}</small></button>`).join('')}</div></div>` + enc;
    if (e.mision >= nv('ab')) { const p = e.prueba; h += '<div class="blo"><h3>Mensaje del letrero</h3>' + En.pista(e, 'importa');
      if (p) { const r = p.n.map((n, i) => n ? p.si[i] / n : 0), g = r[0] >= r[1] ? 0 : 1; h += `<p>${p.fin ? `Ganó «${frase(p.m[g])}». ${Math.abs(r[0] - r[1]) < 0.08 ? 'La diferencia es chica: podría ser suerte.' : 'La diferencia es clara.'}` : `La mitad de la gente ve A y la otra mitad B. Van ${p.n[0] + p.n[1]} de ${p.meta} personas.`}</p>` + p.m.map((m, i) => linea(MSJ[m].c, r[i], Math.round(r[i] * 100) + '%', p.fin && i === g ? '#3fae5c' : '#4b7bec')).join('') + '<p></p>'; } else h += '<p>Elige dos y ponlos a prueba con gente real.</p>';
      if (!p || p.fin) h += `<div class="op">${Object.entries(MSJ).map(([k, m]) => `<button data-a="${p?.fin && !eligeAB ? 'msj' : 'ab'}:${k}" class="${(p?.fin && !eligeAB ? e.msj === k : ab.includes(k)) ? 'on' : ''}">${m.c}<small>${frase(k)}</small></button>`).join('')}</div><p></p>` + (p?.fin && !eligeAB ? '<p>Toca el mensaje que quieres dejar puesto.</p><button class="pr az" data-a="otra">Otra prueba</button>' : `<button class="pr az" data-a="prueba" ${ab.length < 2 ? 'disabled' : ''}>Poner a prueba</button>`); h += '</div>'; }
    if (e.mision >= nv('precio')) h += `<div class="blo"><h3>Precio del café</h3><p>Te cuesta ${din(e.prov.costo)}. Te quedan ${din(e.precio - e.prov.costo)} por taza.</p>${En.pista(e, 'pago')}<div class="precio"><span class="num" id="pv">$${e.precio}</span><button data-a="pr:-1" aria-label="Bajar">−</button><input type="range" id="pre" min="20" max="120" value="${e.precio}" aria-label="Precio del café"><button data-a="pr:1" aria-label="Subir">+</button></div><div id="ace">${aceptan()}</div></div>`;
    if (e.mision >= ADS) h += `<div class="blo"><h3>Anuncios</h3><p>Se pagan por minuto. Más nivel trae más gente, pero cada vez rinde menos.</p>${En.pista(e, 'canal')}${Object.entries(CAN).map(([k, c]) => { const x = B.cac(w, k); return `<div class="can"><b><i class="ban" style="background:${En.COLC[k]}"></i>${c.n}</b><small>${e.canal[k] ? `${din(c.costo * e.canal[k])}/min · ${x === null ? 'midiendo' : x === Infinity ? 'aún nadie' : din(x) + ' por cliente'}` : `${c.d}. ${din(c.costo)}/min`}</small><span class="sel">${[0, 1, 2, 3].map(n => `<button data-a="can:${k}:${n}" class="${e.canal[k] === n ? 'on' : ''}" aria-label="${c.n}, nivel ${n}">${n || 'No'}</button>`).join('')}</span></div>`; }).join('')}</div><div class="blo"><h3>De dónde llegan tus clientes</h3><p>Compras desde que abriste. En la calle, la banderita sobre su cabeza tiene el color del canal.</p>${En.porCanal(e)}</div>`;
    return h;
  },
  encuesta: () => En.html(e), contactos: () => Tel.html(e, w), ciudad: () => Ci.html(e), junta: () => Ju.html(e)
};
const aceptan = () => Object.keys(SEG).map(s => linea(pt(s) + SEG[s].n, B.acepta(e, s), Math.round(B.acepta(e, s) * 100) + '%', M.COLOR[s])).join('');
let ab = [], eligeAB = false, bprevio = '', tipT = 0;
const titulo = () => hoja === 'contactos' ? Tel.titulo() : hoja === 'ciudad' ? Ci.titulo() : hoja === 'junta' ? 'Junta de estrategia' : TIT[hoja];
let quieta = null, habla = null, turno = 0;   // quién habla en la junta
function abre(k) {
  const ta = k === 'taller'; $('#taller').hidden = !ta; if (ta) { k = null; Ta.monta(e); ayudaT(); }  const br = k === 'datos'; $('#brujula').hidden = !br; $('#tip').hidden = true; bprevio = ''; if (br) k = null; if (k !== 'junta') Ju.limpia(); hoja = k; const esc = k === 'junta' || k === 'ciudad' ? k : null; if (habla) $('#globo').hidden = true; habla = null; M.pone(esc, e); document.body.classList.toggle('escena', !!esc); document.body.classList.toggle('junta', k === 'junta'); $('#pines').hidden = k !== 'ciudad'; if (esc) { sigue = null; $('#globo').hidden = true; } $('#hoja').hidden = !k; previo = ''; if (k) { $('#hoja h2').textContent = titulo(); $('#cont').scrollTop = 0; } pinta(true); }
$('#cierra').onclick = () => { sfx('toque'); abre(null); };
$('#nav').onclick = v => { const k = v.target.closest('button')?.dataset.k; if (!k) return; despierta(); sfx('toque'); abre(hoja === k || k === 'datos' && !$('#brujula').hidden || k === 'marketing' && (!$('#taller').hidden || hoja === 'encuesta') ? (k === 'marketing' && (!$('#taller').hidden || hoja === 'encuesta') ? 'marketing' : null) : k); };
const HAZ = {
  taller(k) { Ta.ve(k); abre('taller'); }, encuesta() { abre('encuesta'); }, atrasM() { abre('marketing'); }, vio(k) { e.vio[k] = 1; },
  junta() { Ju.abreJunta(e, w); turno = 0; abre('junta'); },
  compra(k) { const c = B.precioMej(e, k); if (!c || e.dinero < c) return sfx('no'); e.dinero -= c; e[k]++; sfx('compra'); M.actualiza(e); },
  seg(k) { e.seg = k; aviso(`Ahora le hablas a: ${SEG[k].n}.`); }, msj(k) { e.msj = k; M.actualiza(e); },
  ab(k) { ab = ab.includes(k) ? ab.filter(x => x !== k) : [...ab.slice(-1), k]; }, otra() { eligeAB = true; ab = []; }, prueba() { if (ab.length < 2) return; e.prueba = { m: ab, n: [0, 0], si: [0, 0], meta: { ofi: 50, fam: 36 }[e.seg] || 60 }; ab = []; eligeAB = false; M.actualiza(e); },
  pr(d) { precio(e.precio + +d); }, can(k, n) { if (!+n && e.canal[k]) { const v = Object.keys(CAN).filter(c => e.canal[c]).map(c => [c, B.cac(w, c)]).filter(q => q[1] !== null); if (v.length > 1 && v.every(q => q[1] <= B.cac(w, k))) e.cuenta.apago = 1; } e.canal[k] = +n; }
};
function precio(p) { e.precio = Math.max(20, Math.min(120, Math.round(p))); M.actualiza(e); }
$('#cont').addEventListener('click', v => { const b = v.target.closest('[data-a]'); if (!b || b.disabled) return; despierta(); const [a, ...r] = b.dataset.a.split(':'); if (a !== 'compra') sfx('toque');
  if (HAZ[a]) HAZ[a](...r); else { const t = [En, Ju, Ci, Tel].find(m => m.HAZ[a]).HAZ[a](e, w, ...r); if (t === 'ok') sfx('compra'); else if (t === 'cierra') { sfx('logro'); abre('equipo'); aviso('Queda acordado. Todos a lo mismo.'); } else if (typeof t === 'string') aviso(t); const d = Ju.recien(); if (d) { turno = 9; habla = { k: d[0], t: d[1], hasta: performance.now() + 4200 }; }
    $('#hoja h2').textContent = titulo(); if (['con', 'lista', 'zona', 'sec'].includes(a)) $('#cont').scrollTop = 0; if (['abrez', 'crece'].includes(a)) M.pone('ciudad', e); }
  guarda(); pinta(true); if (['arg', 'propone', 'cierra', 'lanza'].includes(a)) $('#cont .chat')?.scrollIntoView({ block: 'nearest' }); });
$('#brujula').addEventListener('click', v => { const b = v.target.closest('[data-b]'); if (!b || b.disabled) return; despierta(); sfx('toque'); const [a, ...r] = b.dataset.b.split(':'), t = a === 'vio' ? HAZ.vio(...r) : Br.HAZ[a](e, w, ...r); if (t) aviso(t); if (a === 'hoja') $('#bcont').scrollTop = 0; if (a === 'aplica') { M.actualiza(e); $('#bcont').scrollTop = 0; } guarda(); pinta(true); });
$('#bcierra').onclick = () => { sfx('toque'); abre(null); };
$('#brujula').addEventListener('input', v => { if (v.target.id === 'ypr') Br.mueve(e, +v.target.value); });
$('#bcont').addEventListener('pointermove', Br.apunta); $('#bcont').addEventListener('pointerdown', Br.apunta); $('#bcont').addEventListener('pointerleave', v => { clearTimeout(tipT); tipT = setTimeout(() => { $('#tip').hidden = true; }, v.pointerType === 'mouse' ? 0 : 2500); }); $('#bcont').addEventListener('scroll', () => { $('#tip').hidden = true; });
$('#cont').addEventListener('input', v => { if (v.target.id === 'botn') return Ci.escribe(e, v.target.value); if (v.target.id === 'ofe' || v.target.id === 'mon') return Tel.mueve(v.target.id, +v.target.value); if (hoja === 'ciudad' && Ci.mueve(e, v.target.id, +v.target.value)) return; if (v.target.id !== 'pre') return; precio(+v.target.value); $('#pv').textContent = '$' + e.precio; $('#ace').innerHTML = aceptan(); });
addEventListener('pointerdown', () => apretado = true, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => setTimeout(() => apretado = false, 30), true);

/* ---------- libro de historias ---------- */
const pintaLibro = () => { $('#lcont').innerHTML = Hi.html(e, w, nv); };
function libro() { const l = Hi.porCobrar(e, w, nv)[0] || Hi.vistas(e, nv).filter(h => !e.his[h.k]).at(-1); Hi.abreH(l?.k || null); if (l && !e.his[l.k]) e.his[l.k] = 1; pintaLibro(); $('#libro').hidden = false; $('#lcont').scrollTop = 0; if (l) $('#lcont .his.ab')?.scrollIntoView({ block: 'start' }); }
$('#hist').onclick = () => { despierta(); sfx('toque'); libro(); }; $('#lcierra').onclick = () => { sfx('toque'); $('#libro').hidden = true; guarda(); pinta(true); };
$('#lcont').addEventListener('click', v => { const b = v.target.closest('[data-h]'); if (!b || b.disabled) return; const [a, k] = b.dataset.h.split(':'), t = Hi.HAZ[a](e, w, k); if (t) { sfx('logro'); confeti(); aviso(t); } else sfx('toque'); guarda(); pintaLibro(); $(`#lcont [data-h="lee:${k}"]`)?.focus({ preventScroll: true }); });

/* ---------- taller ---------- */
$('#taller').addEventListener('click', v => { const b = v.target.closest('[data-t],[data-b]'); if (!b || b.disabled) return; despierta(); sfx('toque'); if (b.dataset.b) { HAZ.vio(b.dataset.b.split(':')[1]); return ayudaT(); } const [a, ...r] = b.dataset.t.split(':'), t = Ta.HAZ[a](...r); if (['publica', 'vende'].includes(a)) { sfx('logro'); M.actualiza(e); } if (t) aviso(t); guarda(); Ta.monta(); ayudaT(); });
$('#taller').addEventListener('input', v => { Ta.escribe(v.target.id, v.target.value); M.actualiza(e); });
$('#taller').addEventListener('pointerdown', Ta.agarra); $('#taller').addEventListener('pointermove', Ta.mueve); $('#taller').addEventListener('pointerup', Ta.suelta); $('#taller').addEventListener('pointercancel', Ta.suelta);
$('#tcierra').onclick = () => { sfx('toque'); abre('marketing'); }; addEventListener('resize', () => { if (!$('#taller').hidden && document.activeElement?.tagName !== 'INPUT') Ta.monta(); });
function ayudaT() { $('#tayuda').innerHTML = tarjeta(Ta.enHoja(), 'b'); }
Ta.prepara();

/* ---------- guía: tarjetas de cada pantalla y el paso que sigue ---------- */
const tarjeta = (k, d) => AYUDA[k] && !e.vio[k] ? `<div class="ayu"><b>${AYUDA[k][0]}</b><p>${AYUDA[k][1]}</p><button data-${d}="vio:${k}">Entendido</button></div>` : '';
for (const [b, k] of [['#duda', () => hoja === 'ciudad' ? Ci.estado().sec : hoja], ['#bduda', () => Br.enHoja()], ['#tduda', () => Ta.enHoja()]]) $(b).onclick = () => { sfx('toque'); delete e.vio[k()]; $('#cont').scrollTop = $('#bcont').scrollTop = $('#tcont').scrollTop = 0; ayudaT(); pinta(true); };
let vaPaso = '', reloj = 0;
const NOM = { ...TIT, taller: 'el Taller' };
function guiar(dt) {
  if ((reloj -= dt) > 0) return; reloj = 0.15; const P = $('#paso'), m = MIS[e.mision]; if (!$('#platica').hidden) { P.hidden = true; return; }
  const no = !m || muestra || !e.guia || !$('#reporte').hidden || !$('#libro').hidden || quieta === m.k || avance(e, w)?.listo; P.hidden = !!no; document.body.classList.toggle('guiando', !no); if (no) return aro(null);
  const ta = !$('#taller').hidden, br = !$('#brujula').hidden, x = { taller: ta, enc: hoja === 'encuesta', nq: Object.keys(En.borrador().q).length, tema: En.tocada(), ab: ab.length, junta: Ju.enJunta(), oido: Ju.oidos() >= 2, br: br && Br.enHoja(), ...Tel.donde(), ...Ci.estado() }; if (hoja !== 'contactos') x.platica = x.con = null;
  const q = paso(m.k, e, w, x), en = ta ? 'taller' : br ? 'datos' : hoja; let s = q.s, t = q.t;
  if (q.tab && q.tab !== en) { if (q.tab === 'taller') { s = hoja === 'marketing' ? '[data-a^="taller:"]' : '#nav [data-k=marketing]'; t = 'Vuelve al <b>Taller</b>, en Marketing.'; } else if (q.tab === 'encuesta') { s = hoja === 'marketing' ? '[data-a=encuesta]' : '#nav [data-k=marketing]'; t = 'Vuelve a <b>Encuestas</b>, en Marketing.'; } else if (q.tab === 'junta') { s = hoja === 'equipo' ? '[data-a=junta]' : '#nav [data-k=equipo]'; t = 'Vuelve a la <b>junta</b>.'; } else { s = `#nav [data-k=${q.tab}]`; t = `Abre <b>${NOM[q.tab]}</b>.`; } }
  let el = s && [...document.querySelectorAll(s)].find(o => o.getClientRects().length);
  if (!el && en === 'ciudad' && s) { if (x.sec !== 'zonas') { s = '[data-a="sec:zonas"]'; t = 'Regresa a <b>Zonas</b>.'; } else { s = '#pines button'; t = 'Entra a una de tus <b>sucursales</b>.'; } el = $(s); }
  if (el?.disabled && /\$/.test(el.textContent)) t += ' <i>Junta un poco más de dinero.</i>';
  const id = m.k + q.i + s; if (id !== vaPaso) { vaPaso = id; const c = el?.closest('#cont,#bcont,#tcont'); if (c) { const a = el.getBoundingClientRect(), b = c.getBoundingClientRect(); if (a.bottom > b.bottom || a.top < b.top) el.scrollIntoView({ block: 'center' }); } }
  const h = `<span>${q.n > 1 ? `<small>Paso ${q.i + 1} de ${q.n}</small>` : ''}${t}</span>`; if (P.dataset.h !== h) $('#paso p').innerHTML = P.dataset.h = h;
  let rc = el?.getBoundingClientRect(); const c = el?.closest('#cont,#bcont,#tcont')?.getBoundingClientRect(); if (rc && c && (rc.bottom < c.top + 8 || rc.top > c.bottom - 8)) rc = null; aro(rc);
}
$('#paso button').onclick = () => { sfx('toque'); quieta = MIS[e.mision]?.k; aviso('Escondí la guía de este nivel. Toca tu meta para verla otra vez.'); };

/* ---------- lo que se ve en pantalla ---------- */
let navPrevio = '';
const enEtapa = () => { const et = MIS[e.mision].et || 0; return `${e.mision + 1 - (et ? ETAPA[0] : 0)} de ${ETAPA[et]}`; };
function pinta(ya) {
  const g = w.ganancia() + Ci.total(e), gn = $('#gan'); gn.textContent = w.t < 12 ? 'Abriendo' : `${g < 0 ? '−' : '+'}${din(Math.abs(g))} por minuto`; gn.className = g < 0 && w.t >= 12 ? 'm' : '';
  const hq = Hi.porCobrar(e, w, nv).length; $('#hist').hidden = !Hi.vistas(e, nv).length; $('#hist').className = hq ? 'co2' : Hi.nuevas(e, nv) ? 'pu' : '';
  const m = MIS[e.mision], a = avance(e, w); $('#mision').hidden = !m;
  if (m) { $('#mt').textContent = `${m.et ? 'Maestría' : 'Nivel'} ${enEtapa()} · ${m.t}`; $('#mp').textContent = a.listo ? 'Toca para cobrar' : m.pide; const u = x => m.u === '$' ? din(x) : x + (m.u || ''); $('#mn').textContent = a.listo ? '+' + din(m.premio) : m.dato ? m.dato(e, w) : m.y && !m.y(e) && a.a >= a.b ? 'Falta algo' : `${u(a.a)} / ${u(a.b)}`; $('#mb').style.width = a.k * 100 + '%'; $('#mision').classList.toggle('ya', a.listo); }
  const ab2 = abiertas(), puede = k => (k === 'contactos' && Tel.nuevos(e)) || (k === 'ciudad' && Ci.nuevos(e)) || (k === 'equipo' && e.mision >= nv('junta') && (!e.plan || e.plan.fin)) || (k === 'equipo' ? Object.keys(EQ) : k === 'local' ? Object.keys(MEJ).filter(x => e.mision >= MEJ[x].desde) : []).some(x => { const c = B.precioMej(e, x); return c && c <= e.dinero; }), nh = ab2.map(k => `<button data-k="${k}" class="${hoja === k || k === 'marketing' && (!$('#taller').hidden || hoja === 'encuesta') || k === 'datos' && !$('#brujula').hidden ? 'on' : ''} ${puede(k) ? 'pu' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${IC[k]}</svg>${TIT[k]}</button>`).join('');
  if (nh !== navPrevio && (ya || !apretado)) { $('#nav').innerHTML = navPrevio = nh; document.body.classList.toggle('sin-nav', !nh); }
  const ac = $('#accion'); ac.querySelector('span').textContent = e.cajas ? (w.apuro > 0 ? 'Rápido' : enfria > 0 ? Math.ceil(enfria) + ' s' : 'Apurar') : 'Preparar'; ac.disabled = !!e.cajas && enfria > 0;
  if (hoja && (ya || !apretado) && (ya || !(document.activeElement?.maxLength > 0 && $('#cont').contains(document.activeElement)))) { const h = tarjeta(hoja === 'ciudad' ? Ci.estado().sec : hoja, 'a') + VISTA[hoja](); if (h !== previo) { const f = document.activeElement, fa = f?.dataset?.a, fi = f?.id; $('#cont').innerHTML = previo = h; if (fa) $(`#cont [data-a="${fa}"]`)?.focus({ preventScroll: true }); else if (fi) document.getElementById(fi)?.focus({ preventScroll: true }); } }
  if (!$('#brujula').hidden && (ya || !apretado)) { const h = tarjeta(Br.enHoja(), 'b') + Br.html(e, w), t = Object.entries(Br.HOJAS).map(([k, n]) => `<button data-b="hoja:${k}" class="${Br.enHoja() === k ? 'on' : ''}">${n}</button>`).join(''); if (h + t !== bprevio) { const f = document.activeElement?.dataset?.b, fi = document.activeElement?.id; bprevio = h + t; if ($('#btabs').dataset.t !== t) $('#btabs').innerHTML = $('#btabs').dataset.t = t; $('#bcont').innerHTML = h; if (f) $(`#brujula [data-b="${f}"]`)?.focus({ preventScroll: true }); else if (fi === 'ypr') $('#ypr')?.focus({ preventScroll: true }); } }
}
function barra() { if (e.cajas) { if (enfria > 0) return; w.apuro = 12; enfria = 45; aviso('¡A correr! Doce segundos a toda velocidad.'); sfx('compra'); } else { const listo = w.toca(); sfx('cafe'); if (listo) flota(-2.6, 1.6, -0.4, 'Listo', 'n'); } pinta(); }
$('#accion').onclick = () => { despierta(); barra(); };
$('#son').onclick = () => $('#son').classList.toggle('no', !alterna()); $('#son').classList.toggle('no', !suena());

/* ---------- dedos y ratón ---------- */
const cv = $('#c'), ded = new Map(); let movio = 0, sep = 0;
cv.addEventListener('pointerdown', v => { despierta(); cv.setPointerCapture(v.pointerId); ded.set(v.pointerId, [v.clientX, v.clientY]); if (ded.size === 1) movio = 0; sep = 0; });
cv.addEventListener('pointermove', v => { const p = ded.get(v.pointerId); if (!p) return; const dx = v.clientX - p[0], dy = v.clientY - p[1]; p[0] = v.clientX; p[1] = v.clientY; if (ded.size > 1) { movio = 99; const [a, b] = [...ded.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (sep) M.acerca(d / sep); sep = d; } else { movio += Math.abs(dx) + Math.abs(dy); if (movio > 7) M.arrastra(dx, dy); } });
const suelta = v => { if (ded.delete(v.pointerId) && v.type === 'pointerup' && !ded.size && movio <= 7) toca(v.clientX, v.clientY); sep = 0; }; cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
cv.addEventListener('wheel', v => { v.preventDefault(); M.acerca(Math.exp(-v.deltaY * 0.0012)); }, { passive: false });
const PIN = Object.keys(ZONAS); $('#pines').innerHTML = PIN.map(k => `<button data-z="${k}"></button>`).join('');
const irZona = k => { sfx('toque'); Ci.veZona(k); $('#hoja h2').textContent = titulo(); $('#cont').scrollTop = 0; pinta(true); };
$('#pines').onclick = v => { const k = v.target.closest('button')?.dataset.z; if (k) { despierta(); irZona(k); } };
// acomoda la maqueta en el hueco que deja el panel, y encima los letreros o la plática
function escena3d() {
  const k = M.enfocado(); if (!k) return; const r = $('#hoja').getBoundingClientRect(), ho = innerWidth > innerHeight, y = ho ? 8 : 62 + ($('#mision').offsetHeight && !ho ? 66 : 0) + (ho ? 0 : $('#paso').offsetHeight); M.libre(0, y, ho ? r.left : innerWidth, (ho ? innerHeight : r.top) - y - 4);
  if (k === 'ciudad') { const lz = Ci.laZona(); M.miraZona(lz); [...$('#pines').children].forEach((b, i) => { const q = PIN[i], z = e.ciudad.z[q], c = z.ab ? cuentaZ(e, q, { r: z.r }).gan : 0, t = `${ZONAS[q].c}<small class="${c < 0 ? 'mal' : ''}">${z.ab ? `${c < 0 ? '−' : '+'}${din(Math.abs(c))}` : 'Se renta'}</small>`; if (b.dataset.t !== t) { b.innerHTML = b.dataset.t = t; } b.hidden = !!lz && lz !== q; const [a, d] = M.pinDe(q); b.style.transform = `translate(${a}px,${d}px) translate(-50%,-100%)`; }); return; }
  const n = performance.now(); if ((!habla || n > habla.hasta) && turno < 4) { const q = Ju.quienes()[turno++]; habla = { k: q, t: Ju.lema(q), hasta: n + 3600 }; } else if (habla && n > habla.hasta) habla = null;
  const gl = $('#globo'); gl.hidden = !habla; if (habla) { const h = `<small>${Ju.EQUIPO[habla.k].n}</small>${habla.t}`; if (gl.dataset.t !== h) gl.innerHTML = gl.dataset.t = h; const [a, b] = M.cabezaDe(habla.k), wd = gl.offsetWidth, x = Math.max(8, Math.min((ho ? r.left : innerWidth) - wd - 8, a - wd / 2)); gl.style.setProperty('--p', Math.max(14, Math.min(wd - 14, a - x)) + 'px'); gl.style.transform = `translate(${x}px,${Math.max(6, b - gl.offsetHeight - 8)}px)`; }
}
function toca(x, y) {
  if (muestra || M.enfocado() === 'junta') return;
  if (M.enfocado()) { const k = M.zonaEn(x, y); if (k) irZona(k); return; }
  let mejor = null, d = 34; for (const p of w.gente) { const [a, b] = M.aPantalla(p.x, 0.8, p.z), k = Math.hypot(a - x, (b - y) * 0.7); if (k < d) { d = k; mejor = p; } }
  const [px, pz] = M.aPiso(x, y); if (Math.abs(px) < 6 && pz > -4.6 && pz < 0.35 && (!mejor || !e.cajas)) return barra();
  sigue = mejor; if (mejor) { if (!mejor.oida) { mejor.oida = 1; e.cuenta.escucha = (e.cuenta.escucha || 0) + 1; } mejor.hasta = w.t + 4.5; sfx('toque'); delete $('#globo').dataset.t; $('#globo').style.removeProperty('--p'); $('#globo').innerHTML = `<small>${pt(mejor.s)}${{ est: 'Estudiante', ofi: 'Trabaja en oficina', fam: 'Familia del barrio' }[mejor.s]}${mejor.leal ? ' · ya te conoce' : mejor.canal ? ` · <i class="ban" style="background:${En.COLC[mejor.canal]}"></i>${En.VIA[mejor.canal]}` : ''}</small><span></span>`; } else $('#globo').hidden = true;
}
addEventListener('keydown', v => { if (muestra || v.target.tagName === 'INPUT') return; const f = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[v.key]; if (f) M.arrastra(...f); else if (v.key === 'Escape') abre(null); });

/* ---------- panel de inicio ---------- */
let junto = 0, verNiveles = false, seguro = false;
const ETAPAS = ['Licenciatura', 'Maestría', 'Doctorado', 'Especialidad'];
function inicio() {
  abre(null); sigue = null; $('#globo').hidden = true; verNiveles = seguro = false;
  // el negocio de verdad se queda en pausa; de fondo se ve una copia trabajando
  const copia = structuredClone(e); copia.cajas = Math.max(1, copia.cajas); copia.dinero = 1e6; muestra = B.crear(copia); for (let i = 0; i < 500; i++) muestra.paso(0.05); guarda();
  document.body.classList.add('inicio'); aro(null); $('#paso').hidden = true; $('#inicio').hidden = false; M.vista.mx = innerWidth > innerHeight ? -2.5 : 0.6; M.vista.mz = innerWidth > innerHeight ? 4.5 : 5.5; M.vista.mzoom = 1; portada();
}
function portada() {
  const n = e.mision, T = MIS.length, fin = n >= T, nueva = !n && !e.cuenta.ventas, m = MIS[n];
  const etapas = ETAPAS.map((t, i) => { const c = ETAPA[i], h = n - (i ? ETAPA[0] : 0), ya = c && h >= c, on = c && h >= 0 && !ya; return `<div class="${ya ? 'ok' : on ? 'on' : ''}">${t}<small>${!c ? 'Pronto' : ya ? 'Terminada' : on ? `${h} de ${c}` : `${c} niveles`}</small></div>`; }).join('');
  const num = i => i < ETAPA[0] ? i + 1 : i + 1 - ETAPA[0], lista = MIS.map((q, i) => `${i === ETAPA[0] ? '<h3 class="gr">Maestría</h3>' : ''}<div class="nv ${i < n ? 'ok' : i === n ? 'on' : ''}"><i>${num(i)}</i><div><b>${i <= n ? q.t : q.idea}</b><p>${i < n ? q.sabe : i === n ? q.pide + (q.u === '$' ? `: ${din(q.mide(e, w)[1])}` : '') : 'Bloqueado. Termina el nivel anterior.'}</p></div></div>`).join('');
  $('#inicio').innerHTML = `<div class="logo"><h1>MERCADIA</h1><span>Aprende marketing con Café Sereno</span></div><div class="ini"><div class="eta">${etapas}</div>${verNiveles ? `<div class="nvs">${lista}</div>` : ''}${nueva ? '' : '<p class="pau">Tu café está en pausa</p>'}<button class="jugar" data-i="jugar">${nueva ? 'Abrir el café' : 'Continuar'}<small>${fin ? `Sigue creciendo. Tienes ${din(e.dinero)}` : `Nivel ${num(n)}: ${m.t}${nueva ? '' : ` · ${din(e.dinero)}`}`}</small></button><div class="dos">${seguro ? '<button data-i="no">Mejor no</button><button class="ojo" data-i="borra">Sí, borrar mi avance</button>' : `<button data-i="niveles" aria-expanded="${verNiveles}">${verNiveles ? 'Ocultar niveles' : 'Ver niveles'}</button><button data-i="aprendi">Lo que aprendí</button><button data-i="historias">Historias reales</button><button data-i="guia">${e.guia ? 'Quitar guía' : 'Poner guía'}</button><button data-i="sonido">${suena() ? 'Quitar sonido' : 'Poner sonido'}</button>${nueva ? '' : '<button data-i="reinicia">Empezar de cero</button>'}`}</div></div>`;
  $('#inicio').classList.toggle('lista', verNiveles); if (verNiveles) { const l = $('.nvs'), o = l.querySelector('.on'); if (o) l.scrollTop = o.offsetTop - l.offsetTop - 60; }
}
function entra() {
  muestra = 0; $('#inicio').hidden = true; document.body.classList.remove('inicio'); M.vista.mx = 0.6; M.vista.mz = 2.6; mostrado = e.dinero; pinta(true);
  const j = junto; junto = 0; if (j > 20) { e.dinero += j; platica([`Mientras no estabas, el equipo siguió vendiendo y juntó <b>${din(j)}</b>.`], 'Qué bien', () => e.visto < e.mision && presenta()); } else if (e.visto < e.mision) presenta();
}
const INI = {
  jugar: entra, aprendi() { reporte(e.mision > ETAPA[0] ? 1 : 0); }, historias() { libro(); }, guia() { e.guia = e.guia ? 0 : 1; }, niveles() { verNiveles = !verNiveles; }, sonido() { $('#son').click(); }, reinicia() { seguro = true; }, no() { seguro = false; },
  borra() { for (const k in e) delete e[k]; Object.assign(e, B.nuevo()); Object.assign(w, { gente: [], colas: [[], [], [], []], ocupado: [0, 0, 0, 0], sillas: [], cubo: [], proxCanal: {}, t: 0, prox: 1, apuro: 0, manual: 0, ultimo: 0 }); junto = enfria = 0; Tel.limpia(); Br.limpia(); Ci.limpia(); Ta.limpia(); En.limpia(); quieta = null; ab = []; eligeAB = false; M.actualiza(e); inicio(); }
};
$('#inicio').onclick = v => { const k = v.target.closest('[data-i]')?.dataset.i; if (!k) return; despierta(); sfx('toque'); INI[k](); if (muestra) portada(); };
$('#casa').onclick = () => { despierta(); sfx('toque'); inicio(); };

/* ---------- arranque ---------- */
const GENTEZ = Object.fromEntries(Object.entries(ZONAS).map(([k, z]) => [k, z.gente]));
let antes = 0, mostrado = e.dinero;
function cuadro(t) {
  requestAnimationFrame(cuadro); t /= 1000; let dt = Math.min(0.1, t - antes || 0.016); antes = t;
  if (muestra) muestra.paso(dt / 2), muestra.paso(dt / 2); else if ($('#platica').hidden && $('#libro').hidden && $('#reporte').hidden && !Ju.enJunta()) { for (let r = dt; r > 0; r -= 0.05) w.paso(Math.min(0.05, r)); enfria = Math.max(0, enfria - dt); }
  mostrado += (e.dinero - mostrado) * Math.min(1, dt * 9); $('#din').textContent = din(Math.abs(mostrado - e.dinero) < 1 ? e.dinero : mostrado);
  guiar(dt); escena3d(); M.dibuja(muestra || w, dt, t, { equipo: Ju.equipo, fichas: Ju.fichas, habla: habla?.k, gente: GENTEZ, ventas: k => e.ciudad?.z[k].ab ? cuentaZ(e, k).ventas : 0 });
  if (sigue) { const gl = $('#globo'); if (!w.gente.includes(sigue) || w.t > sigue.hasta) { sigue = null; gl.hidden = true; } else { gl.hidden = false; const s = gl.querySelector('span'), tx = sigue.est === 'cola' ? (sigue.humor < 0.4 ? 'Esto va lentísimo…' : 'Ya casi me toca.') : sigue.idea; if (s.textContent !== tx) s.textContent = tx; const [a, b] = M.aPantalla(sigue.x, 2.1, sigue.z), wd = gl.offsetWidth; gl.style.transform = `translate(${Math.max(8, Math.min(innerWidth - wd - 8, a - wd / 2))}px,${b - gl.offsetHeight - 10}px)`; } }
}
try {
  // si el teléfono suelta la memoria del 3D, se espera un momento y, si no regresa, se recarga y sigue donde iba
  let perdida = 0; cv.addEventListener('webglcontextlost', v => { v.preventDefault(); guarda(); aviso('Recuperando la imagen…'); clearTimeout(perdida); perdida = setTimeout(() => { guarda(); location.reload(); }, 5000); }); cv.addEventListener('webglcontextrestored', () => clearTimeout(perdida));
  await M.iniciar(cv); const mide = () => M.medir(innerWidth, innerHeight); mide(); addEventListener('resize', mide); M.actualiza(e); pinta(); requestAnimationFrame(cuadro); $('#carga').classList.add('ya');
  const min = Math.min(60, (Date.now() - e.sello) / 60000); junto = e.cajas && min > 3 ? Math.round((e.ganaba || 0) * min * 0.15) : 0; const vuelve = e.enJuego && min < 45 ? e.enJuego : null;
  if (vuelve) { entra(); if ($('#platica').hidden && vuelve.h && (abiertas().includes(vuelve.h) || vuelve.h === 'taller' || vuelve.h === 'encuesta')) abre(vuelve.h); if (min < 3) aviso('La página se recargó. Sigues donde ibas.'); } else inicio();
} catch (x) { console.error(x); $('#carga span').textContent = 'No se pudo abrir el 3D en este navegador. Prueba con Chrome o Safari actualizado.'; }
window.__juego = { w, e, M, pinta, abre, guarda };
