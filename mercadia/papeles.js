// Piezas que se tocan: frases marcadas, deslizar para pagar, regateo, contrato, ticket.
import { S } from './sonido.js';
export const $ = id => document.getElementById(id);
export const din = x => (Math.round(x) < 0 ? '-$' : '$') + Math.abs(Math.round(x)).toLocaleString('es-MX');
export const pct = x => (x * 100).toFixed(1) + '%';
export const espera = ms => new Promise(r => setTimeout(r, ms));
export function crea(tag, clase, html) { const n = document.createElement(tag); if (clase) n.className = clase; if (html !== undefined) n.innerHTML = html; return n; }
export function boton(html, fn, clase) { const b = crea('button', clase, html); b.type = 'button'; b.onclick = ev => { S.clic(); fn(ev); }; return b; }
export const vista = { girado: false };
export const punto = ev => vista.girado ? [ev.clientY, innerWidth - ev.clientX] : [ev.clientX, ev.clientY];
export const limita = (x, a, b) => Math.max(a, Math.min(b, x));

// [[frase::respuesta]] se vuelve una frase con marcatextos que puedes cuestionar
export function conMarcas(texto) { const r = []; return [texto.replace(/\[\[(.+?)::(.+?)\]\]/g, (_, a, b) => { r.push(b); return `<mark role="button" tabindex="0" data-i="${r.length - 1}">${a}</mark>`; }), r]; }

export function deslizar(texto, fn, apagado) {
  const n = crea('div', 'desliza' + (apagado ? ' no' : ''), `<span>${texto}</span><i role="button" tabindex="${apagado ? -1 : 0}" aria-label="${texto.replace(/<[^>]+>/g, '')}"></i>`), i = n.lastChild;
  let x0 = null, d = 0, max = 0;
  const fin = () => { n.classList.add('hecho'); i.style.transform = `translateX(${max}px)`; S.pago(); setTimeout(fn, 330); };
  i.onpointerdown = ev => { if (apagado || n.classList.contains('hecho')) return; i.setPointerCapture(ev.pointerId); x0 = punto(ev)[0]; max = n.clientWidth - i.offsetWidth - 8; n.classList.add('va'); };
  i.onpointermove = ev => { if (x0 === null) return; d = limita(punto(ev)[0] - x0, 0, max); i.style.transform = `translateX(${d}px)`; n.firstChild.style.opacity = 1 - d / max; };
  i.onpointerup = i.onpointercancel = () => { if (x0 === null) return; x0 = null; n.classList.remove('va'); if (d > max * 0.86) fin(); else { i.style.transform = ''; n.firstChild.style.opacity = 1; } d = 0; };
  i.onkeydown = ev => { if ((ev.key === 'Enter' || ev.key === ' ') && !apagado && !n.classList.contains('hecho')) { ev.preventDefault(); max = n.clientWidth - i.offsetWidth - 8; fin(); } };
  return n;
}
// Regateo: mueves tu oferta y la otra persona contesta. Tiene un límite que no te dice y paciencia para tres intentos.
export function regateo({ min, max, paso = 1, inicio, reserva, vendo, unidad, nota, responde, trato }) {
  const n = crea('div', 'regateo'), num = crea('output', 'oferta'), r = crea('input'), pie = crea('p', 'nota'), pac = crea('div', 'paciencia', '<i></i><i></i><i></i>');
  r.type = 'range'; r.min = min; r.max = max; r.step = paso; r.value = inicio; r.setAttribute('aria-label', 'Tu oferta');
  let quedan = 3, cerrado = null;
  const pinta = () => { num.innerHTML = `${din(+r.value)} <small>${unidad}</small>`; pie.innerHTML = nota(+r.value); };
  r.oninput = () => { S.rueda(); pinta(); };
  const pide = boton('Poner la oferta sobre la mesa', () => {
    const v = +r.value, lim = reserva(), va = vendo ? v <= lim : v >= lim;
    if (va || cerrado !== null) { r.disabled = true; pide.remove(); n.append(deslizar(`Desliza para cerrar en ${din(v)}`, () => trato(v))); responde('va', v); return; }
    pac.children[--quedan].className = 'fuera'; S.no();
    if (!quedan) { cerrado = lim; r.value = vendo ? Math.floor(lim / paso) * paso : Math.ceil(lim / paso) * paso; if (!vendo) r.min = r.value; else r.max = r.value; pinta(); responde('ultimo', +r.value); } else responde(Math.abs(v - lim) / lim < 0.06 ? 'cerca' : 'lejos', v);
  }, 'tinta');
  n.append(num, r, pie, pac, pide); pinta(); n.refresca = pinta; return n;
}
// Dos cláusulas: tachas la que no aplica
export function clausulas(a, b, cambia) {
  const n = crea('div', 'clausulas'); let t = null;
  [a, b].forEach((x, i) => n.append(boton(x, () => { t = i; S.pluma(); [...n.children].forEach((c, k) => c.classList.toggle('tachada', k === i)); cambia(1 - i); })));
  return n;
}
export function firma(listo) {
  const n = crea('div', 'firma', '<canvas width="640" height="180" aria-label="Espacio para firmar" tabindex="0"></canvas><span>Firma aquí</span><svg class="pluma" viewBox="0 0 170 170" aria-hidden="true"><g transform="rotate(45 4 166)"><path d="M4 166l-4-17h8z" fill="#8d8f96"/><path d="M3 166h2l-.500-4h-1z" fill="#1d3fc4"/><path d="M0 149l-4-16h16l-4 16z" fill="#c9cbd1"/><rect x="-5" y="30" width="18" height="103" fill="#1b1c20"/><rect x="-2" y="30" width="4" height="103" fill="#4a4c55"/><rect x="-5" y="26" width="18" height="5" fill="#c9cbd1"/><rect x="-5" y="-40" width="18" height="66" rx="6" fill="#1b1c20"/><rect x="-2" y="-34" width="4" height="60" rx="2" fill="#4a4c55"/><rect x="13" y="-32" width="4" height="44" rx="2" fill="#c9cbd1"/></g></svg>'), c = n.firstChild, mano = n.lastChild, x = c.getContext('2d');
  let p = null, largo = 0, ok = false; x.strokeStyle = '#1d3fc4'; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round';
  const loc = ev => { const r = c.getBoundingClientRect(); return vista.girado ? [(ev.clientY - r.top) / r.height * 640, (1 - (ev.clientX - r.left) / r.width) * 180] : [(ev.clientX - r.left) / r.width * 640, (ev.clientY - r.top) / r.height * 180]; };
  const sigue = p => { mano.style.transform = `translate(${p[0] / 640 * c.clientWidth}px,${p[1] / 180 * c.clientHeight}px)`; mano.style.opacity = 1; };
  const basta = () => { if (!ok) { ok = true; n.classList.add('lista'); listo(); } };
  c.onpointerdown = ev => { if (n.classList.contains('cerrada')) return; c.setPointerCapture(ev.pointerId); p = loc(ev); sigue(p); };
  c.onpointermove = ev => { if (!p) { if (ev.pointerType === 'mouse' && !n.classList.contains('cerrada')) sigue(loc(ev)); return; } const q = loc(ev); sigue(q); const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < 3) return; x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke(); largo += d; if (Math.random() < 0.3) S.pluma(); p = q; };
  c.onpointerup = c.onpointercancel = ev => { p = null; if (largo > 260) basta(); if (ev?.pointerType !== 'mouse') mano.style.opacity = 0; }; c.onpointerleave = () => { if (!p) mano.style.opacity = 0; };
  c.onkeydown = ev => { if (ev.key === 'Enter') { x.beginPath(); x.moveTo(90, 120); x.bezierCurveTo(180, 10, 210, 190, 300, 80); x.bezierCurveTo(360, 20, 380, 160, 540, 70); x.stroke(); basta(); } };
  return n;
}
// El corte de la semana sale impreso, renglón por renglón
export async function ticket(donde, r, notas, reto, final) {
  const t = crea('div', 'ticket'), z = crea('div', 'rollo'), pone = async (a, b, c) => { const l = crea('div', 'ren ' + (c || '')); l.append(crea('span', '', a), crea('span', '', b ?? '')); t.append(l); S.imprime(); await espera(z.dataset.rapido ? 0 : 170); };
  z.append(t); donde.append(z); z.onpointerdown = () => { z.dataset.rapido = 1; };
  await pone('CAFÉ SERENO', '', 'grande'); await pone(`Corte de la semana ${r.semana}`, ''); await pone('', '', 'raya');
  await pone(`${r.clientes} clientes`, `+${r.altas} -${r.bajas}`); await pone('Ventas', din(r.ingresos)); await pone('Café y envíos', din(-r.cafe)); await pone('Nómina y renta', din(-38000)); await pone('Publicidad', din(-r.anuncios));
  if (r.intereses) await pone('Intereses', din(-r.intereses)); await pone('', '', 'raya');
  await pone(r.ganancia >= 0 ? 'GANASTE' : 'PERDISTE', din(Math.abs(r.ganancia)), 'total ' + (r.ganancia >= 0 ? '' : 'rojo')); await pone('En caja', din(r.caja));
  if (reto) { await pone('', '', 'raya'); t.append(crea('p', 'reto', `Reto: ${reto.t}`)); await espera(z.dataset.rapido ? 0 : 500); t.append(crea('p', 'sello ' + (reto.bien ? 'si' : 'no'), reto.bien ? 'Logrado' : 'Se escapó')); if (reto.bien) { S.sello(); setTimeout(S.logro, 260); t.append(crea('p', 'reto', `Tu marca sube 4 puntos. Llevas ${reto.sellos} ${reto.sellos === 1 ? 'sello' : 'sellos'}.`)); } }
  const lado = crea('div', 'notas'); z.append(lado);
  for (const [q, x] of notas) { await espera(z.dataset.rapido ? 60 : 420); S.pluma(); lado.append(crea('p', '', `${x} <b>${q}</b>`)); }
  if (reto?.pista) { await espera(z.dataset.rapido ? 60 : 600); lado.append(crea('p', 'pista', `<b>La próxima semana</b> ${reto.pista}`)); }
  await new Promise(ok => { const b = boton(final, () => { S.rasga(); z.classList.add('cortado'); setTimeout(ok, 520); }, 'arranca'); z.append(b); b.focus({ preventScroll: true }); });
}
