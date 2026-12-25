// Las palabras del oficio: salen punteadas la primera vez, se tocan y se explican con tus propios números.
import { S } from './sonido.js';
import { $, din, pct, crea } from './papeles.js';
import { FIJOS, margen, suma } from './simulacion.js';
const u = e => e.historial.at(-1);
export const PALABRAS = {
  cac: [/\bCAC\b/, 'CAC', 'Lo que te cuesta conseguir un cliente nuevo.', e => u(e)?.cac ? `La semana pasada gastaste ${din(u(e).anuncios)} en anuncios y llegaron ${u(e).altas}: ${din(u(e).cac)} cada uno.` : 'Si gastas $1,000 y llegan 10 personas, son $100 cada una.'],
  ltv: [/\bLTV\b/, 'LTV', 'Todo lo que te deja un cliente mientras se queda contigo.', e => u(e)?.ltv ? `Hoy, unos ${din(u(e).ltv)}. Debe ser bastante más de lo que cuesta traerlo.` : 'Si deja $100 por semana y se queda 10, son $1,000.'],
  churn: [/\bchurn\b/i, 'Churn', 'Qué parte de tus clientes se va. Como una cubeta con un hoyo: puedes echar más agua o tapar el hoyo.', e => u(e) ? `La semana pasada se fue el ${pct(u(e).churn)}.` : 'Si tienes 100 y se van 8, es 8%.'],
  margen: [/deja cada bolsa|cada bolsa (?:nos |te )?deja|dejaría|\bmargen\b/i, 'Margen', 'Lo que te queda de cada venta después de pagar lo que cuesta el producto.', e => `Vendes en ${din(e.precio)}; quitas café y envío, y quedan ${din(margen(e))}.`],
  fijos: [/costos fijos|\bfijos\b|\bnómina\b/i, 'Costos fijos', 'Lo que pagas aunque no vendas nada. La nómina son los sueldos.', () => `Aquí son ${din(FIJOS)} cada semana.`],
  equilibrio: [/punto de equilibrio|salimos tablas/i, 'Punto de equilibrio', 'Las ventas que necesitas para no ganar ni perder.', e => `Con tu precio de hoy: ${Math.ceil(FIJOS / Math.max(1, margen(e)))} bolsas por semana, sin contar anuncios.`],
  caja: [/en caja|\befectivo\b|quedarse sin caja/i, 'Caja', 'El dinero que sí tienes hoy. No es lo mismo que haber vendido: a veces te pagan después.', e => `Hoy tienes ${din(e.caja)}. Si llega a cero, se acaba el juego.`],
  suscripcion: [/suscripción/i, 'Suscripción', 'El cliente paga cada semana sin volver a decidirlo, hasta que cancela.', () => 'Como tu plan de música, pero con café.'],
  segmento: [/a quién le (?:vendes|vendemos|hablamos)|\bpúblico\b|\bsegmento\b/i, 'Segmento o público', 'Un grupo de personas parecidas en lo que quieren y en lo que pagan.', () => 'Estudiantes, gente de oficina y conocedores no compran por la misma razón.'],
  interes: [/\binter[eé]s(?:es)?\b|\d% semanal/i, 'Interés', 'La renta que pagas por usar dinero ajeno.', () => '1.5% semanal de $100,000 son $1,500 la primera semana. Al 3.5% serían $3,500.'],
  comision: [/\bcomisión\b/i, 'Comisión', 'Un cobro único por hacer el trámite, aparte del interés.', () => '2% de $100,000 son $2,000.'],
  credito: [/\bcrédito\b/i, 'Crédito', 'Dinero prestado que devuelves en pagos. Conviene si lo que haces con él deja más de lo que cuesta.', e => e.prestamos.length ? 'Ya tienes uno: míralo en Banco.' : 'Hoy no debes nada.'],
  cuota: [/\bcuota\b/i, 'Cuota', 'El pago fijo de cada semana: una parte baja la deuda y otra es interés.', () => 'Se paga vendas o no vendas.'],
  muestra: [/margen de error|una muestra|encuestar/i, 'Muestra', 'Las personas a las que preguntas para entender a todas las demás. Con muy pocas, el resultado engaña.', () => 'Preguntar a 10 amigos no es una muestra; a 600 personas al azar, sí.'],
  prueba: [/dos mensajes a la vez|Probar dos mensajes/i, 'Prueba A/B', 'Enseñas dos versiones a grupos parecidos y ves cuál trae más gente.', () => 'Así decide el dato y no quien habla más fuerte en la junta.'],
  marca: [/\bmarca\b/i, 'Marca', 'Lo que la gente recuerda y siente de ti antes de ver el precio.', e => `La tuya va en ${Math.round(e.marca)} de 100. Más marca hace rendir más tus anuncios.`],
  canal: [/\bcanal\b/i, 'Canal', 'El lugar donde te encuentra el cliente: redes, buscador, creadores o correo.', e => `Hoy repartes ${din(suma(e.gasto))} entre ellos.`],
  mayoreo: [/mayoreo|\bvolumen\b/i, 'Mayoreo o volumen', 'Vender mucho de una vez, a menor precio por pieza.', () => 'Te conviene solo si cada pieza todavía deja algo.']
};
let lee = () => null;
const saltar = 'button,mark,dfn,svg,input,h1,.desliza,.palabra,.libreta,#barra,#objetivo,#usar,#menu,.portada,summary';
function marca(raiz) {
  const e = lee(); if (!e || raiz.nodeType !== 1 || raiz.closest(saltar)) return;
  const sabe = e.hechos.libreta || (e.hechos.libreta = []), w = document.createTreeWalker(raiz, 4), n = [], ya = new Set();
  while (w.nextNode()) if (!w.currentNode.parentElement.closest(saltar)) n.push(w.currentNode);
  for (let t of n) for (const k in PALABRAS) {
    if (ya.has(k) || sabe.includes(k)) continue; const m = PALABRAS[k][0].exec(t.data); if (!m) continue;
    ya.add(k); const r = t.splitText(m.index); r.splitText(m[0].length); const d = crea('dfn'); d.dataset.k = k; d.tabIndex = 0; d.setAttribute('role', 'button'); d.textContent = r.data; r.replaceWith(d); break;
  }
}
export function explica(k) {
  const e = lee(), [, t, q, ej] = PALABRAS[k], c = $('palabra'), sabe = e.hechos.libreta || (e.hechos.libreta = []), nueva = !sabe.includes(k); if (nueva) sabe.push(k);
  S.pluma(); c.innerHTML = `<b>${t}</b><p>${q}</p><p class="ej">${ej(e)}</p><small>${nueva ? `Anotada en tu libreta: ${sabe.length} de ${Object.keys(PALABRAS).length}` : 'Toca para cerrar'}</small>`; c.hidden = false;
}
export function iniciar(estado) {
  lee = estado; const r = $('raiz'), c = $('palabra'), cierra = ev => { ev.stopPropagation(); ev.preventDefault(); c.hidden = true; S.papel(); };
  new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.isConnected) marca(n); }).observe(r, { childList: true, subtree: true });
  r.addEventListener('click', ev => { if (!c.hidden) return cierra(ev); const d = ev.target.closest?.('dfn'); if (d) { ev.stopPropagation(); ev.preventDefault(); explica(d.dataset.k); } }, true);
  addEventListener('keydown', ev => { if (!c.hidden) { ev.stopImmediatePropagation(); cierra(ev); } else if (ev.target.tagName === 'DFN' && (ev.key === 'Enter' || ev.key === ' ')) { ev.stopImmediatePropagation(); ev.preventDefault(); explica(ev.target.dataset.k); } }, true);
}
export const pagina = e => { const s = e.hechos.libreta || []; return `<h2>Tu libreta: ${s.length} de ${Object.keys(PALABRAS).length} palabras</h2>${s.length ? `<dl class="libreta">${s.map(k => `<dt><b>${PALABRAS[k][1]}</b><br>${PALABRAS[k][2]} ${PALABRAS[k][3](e)}</dt>`).join('')}</dl>` : '<p>Cuando veas una palabra punteada, tócala. Se explica con tus números y queda guardada aquí.</p>'}`; };
