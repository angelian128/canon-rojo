// Ajustes: imagen, volúmenes y un medidor para saber si tu equipo aguanta.
import * as O from './oficina.js';
import { S, despertar, silencio, volumen, ponVolumen, probarMusica, decir } from './sonido.js';
import { $, crea, boton } from './papeles.js';
let medidor = false, t0 = 0, n0 = 0, ultimo = 0;
const NOMBRES = { auto: 'Automática', baja: 'Baja', media: 'Media', alta: 'Alta' }, PRUEBA = { musica: probarMusica, voces: () => decir('ernesto', '@hola'), efectos: () => S.sello() };
const texto = () => { const [q, r] = O.calidadElegida(); return `Se ajusta sola si el juego va lento.${q === 'auto' ? ` Ahora usa la ${NOMBRES[r].toLowerCase()}.` : ''}`; };
export function abrirAjustes() {
  if (!$('ajustes').hidden) return cerrarAjustes(); despertar(); if (document.pointerLockElement) document.exitPointerLock();
  const n = $('ajustes'), h = crea('div', 'papel'), q = crea('div', 'niveles'), nota = crea('p', 'nota'); n.innerHTML = ''; n.hidden = false;
  const pinta = () => { [...q.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.q === O.calidadElegida()[0])); nota.textContent = { auto: texto(), baja: 'Para celulares sencillos. Quita desenfoque, brillos y sombras finas.', media: 'Buen equilibrio para la mayoría de los celulares.', alta: 'Para computadora o celular potente.' }[O.calidadElegida()[0]]; };
  for (const k in NOMBRES) { const b = boton(NOMBRES[k], () => { O.ponerCalidad(k); pinta(); }); b.dataset.q = k; q.append(b); }
  const vol = Object.entries({ musica: 'Música', voces: 'Voces', efectos: 'Efectos' }).map(([k, t]) => { const f = crea('label', 'campo', `<span>${t}</span>`), r = crea('input'), b = boton('Oír', () => { despertar(); if (silencio()) { silencio(false); mudo(); } PRUEBA[k](); }); r.type = 'range'; r.min = 0; r.max = 1; r.step = 0.05; r.value = volumen[k]; r.oninput = () => ponVolumen(k, +r.value); r.setAttribute('aria-label', t); f.append(r); const z = crea('div', 'vol'); z.append(f, b); return z; });
  const m = boton('', () => { silencio(!silencio()); mudo(); }), mudo = () => { m.textContent = silencio() ? 'Prender el sonido' : 'Silenciar todo'; }; mudo();
  const f = boton('', () => { medidor = !medidor; $('medidor').hidden = !medidor; fps(); }), fps = () => { f.textContent = medidor ? 'Ocultar el medidor' : 'Medir qué tan fluido va'; }; fps();
  const pie = crea('div', 'cierre'); pie.append(m, f, boton('Listo', cerrarAjustes, 'tinta'));
  h.append(crea('h2', '', 'Ajustes'), crea('h3', '', 'Imagen'), q, nota, crea('h3', '', 'Sonido'), ...vol, pie); n.append(h); pinta(); h.querySelector('.tinta').focus({ preventScroll: true });
}
export function cerrarAjustes() { $('ajustes').hidden = true; }
export function medir(ms) {
  if (!medidor) return; if (ms - t0 < 1000) return; const n = O.ritmo.cuadros, c = Math.round((n - n0) * 1000 / (ms - t0)); n0 = n; t0 = ms; if (c === ultimo) return; ultimo = c;
  const [q, r] = O.calidadElegida(); $('medidor').textContent = `${c} cuadros/s, ${c >= 45 ? 'fluido' : c >= 28 ? 'bien' : 'lento'} (${NOMBRES[q === 'auto' ? r : q].toLowerCase()})`;
}
