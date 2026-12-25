// La ciudad de la maestría: cuatro zonas, sucursales, marca, inversiones y experimentos. No dibuja nada.
export const ZONAS = {
  uni: { n: 'Ciudad Universitaria', c: 'Universidad', pista: 'Mucha gente y poco dinero.', flujo: 190, renta: 110, abre: 7000, u: { base: 1.3, p: -1.25, g: 0.3, s: 0.6 }, k: 150, gente: ['est', 'est', 'est', 'ofi'] },
  fin: { n: 'Distrito Financiero', c: 'Financiero', pista: 'Renta cara. Todos traen prisa.', flujo: 150, renta: 320, abre: 12000, u: { base: 0.1, p: -0.3, g: 0.6, s: 1.7 }, k: 220, gente: ['ofi', 'ofi', 'ofi', 'est'] },
  jar: { n: 'Los Jardines', c: 'Jardines', pista: 'Familias que se quedan a platicar.', flujo: 115, renta: 150, abre: 8500, u: { base: 0.2, p: -0.45, g: 1.7, s: -0.35 }, k: 120, gente: ['fam', 'fam', 'fam', 'est'] },
  tren: { n: 'La Estación', c: 'Estación', pista: 'Pasa muchísima gente y hay mucha competencia.', flujo: 250, renta: 260, abre: 11000, u: { base: -0.3, p: -0.75, g: 0.2, s: 1.6 }, k: 260, gente: ['ofi', 'est', 'fam', 'ofi'] }
};
export const PRECIOS = [35, 45, 60], ATR = { p: { n: 'Precio', o: ['$35', '$45', '$60'] }, g: { n: 'Grano', o: ['Normal', 'Fino'] }, s: { n: 'Servicio', o: ['Con calma', 'Rápido'] } };
export const nueva = () => ({ z: Object.fromEntries(Object.keys(ZONAS).map(k => [k, { ab: 0, estudio: 0, niv: 0, of: { p: 1, g: 0, s: 0 }, ads: 0, r: 1 }])), pru: {}, marca: 10, inv: 0, linea: null, proy: [], geo: null, lanz: null, sube: 0 });
export const abiertas = e => Object.keys(ZONAS).filter(k => e.ciudad?.z[k].ab);
export const util = (k, o, marca = 0) => { const u = ZONAS[k].u; return u.base + u.p * o.p + u.g * o.g + u.s * o.s + marca * 0.012; };
const logis = x => 1 / (1 + Math.exp(-x));
export const cabe = z => 20 + 40 * z.niv;
export function cuenta(e, k, x = {}) {   // resultado de una sucursal por minuto, en promedio
  const C = e.ciudad, Z = ZONAS[k], z = { ...C.z[k], ...x }, conoce = Math.min(0.92, 0.22 + 0.52 * (1 - Math.exp(-z.ads / Z.k)) + C.marca * 0.003), quieren = Z.flujo * conoce * logis(util(k, z.of, C.marca)) * (x.r ?? 1), ventas = Math.min(cabe(z), quieren), margen = PRECIOS[z.of.p] - (z.of.g ? 20 : 14), fijo = Z.renta + 90 * z.niv + (z.of.s ? 70 : 0);
  return { ventas, quieren, margen, fijo, gan: ventas * margen - fijo - z.ads, lleno: quieren > cabe(z) * 1.01 };
}
export const costoNivel = z => z.niv >= 4 ? null : Math.round(3200 * 1.7 ** (z.niv - 1) / 100) * 100;
// cuánto regresa el siguiente peso de anuncios
export const siguiente = (e, k) => { const a = e.ciudad.z[k].ads, f = x => { const c = cuenta(e, k, { ads: x }); return c.gan + x; }; return (f(a + 20) - f(a)) / 20; };
export function mejor(e, k) { let m = -Infinity, q = null; for (let p = 0; p < 3; p++) for (let g = 0; g < 2; g++) for (let s = 0; s < 2; s++) { const o = { p, g, s }, c = cuenta(e, k, { of: o, niv: 4 }).gan; if (c > m) { m = c; q = o; } } return [m, q]; }
export const acierto = (e, k) => Math.max(0, cuenta(e, k, { niv: 4 }).gan / Math.max(1, mejor(e, k)[0]));
/* ---------- que elijan: dos charolas ---------- */
export const PROBAR = 150;
export function elige(e, k, a, b, azar = Math.random) { const q = logis(util(k, a) - util(k, b)); let n = 0; for (let i = 0; i < 40; i++) if (azar() < q) n++; (e.ciudad.pru[k] ??= []).push({ a: { ...a }, b: { ...b }, n }); if (e.ciudad.pru[k].length > 12) e.ciudad.pru[k].shift(); return n; }
export function pesa(l) {   // regresión logística sobre las diferencias entre charolas
  const v = { p: 0, g: 0, s: 0 }, A = Object.keys(v); if (!l || l.length < 3) return null; const visto = Object.fromEntries(A.map(k => [k, l.some(t => t.a[k] !== t.b[k])]));
  for (let i = 0; i < 400; i++) { const d = { p: 0, g: 0, s: 0 }; for (const t of l) { const x = A.reduce((a, k) => a + v[k] * (t.a[k] - t.b[k]), 0), err = t.n / 40 - logis(x); for (const k of A) d[k] += err * (t.a[k] - t.b[k]); } for (const k of A) v[k] += 0.5 * (d[k] / l.length - 0.004 * v[k]); }
  const r = { p: Math.abs(v.p) * 2, g: Math.abs(v.g), s: Math.abs(v.s) }, t = r.p + r.g + r.s || 1; return { v, visto, imp: { p: r.p / t, g: r.g / t, s: r.s / t } };
}
/* ---------- marca ---------- */
export const ESCALON = [[0, 'Casi nadie te ubica'], [20, 'Te reconocen'], [40, 'Saben qué representas'], [60, 'Te prefieren'], [80, 'Te recomiendan']];
export const cumple = (l, o) => l === 'precio' ? o.p === 0 : l === 'rapido' ? o.s === 1 : l === 'calidad' ? o.g === 1 : false;
// Café Sereno también tiene que cumplir lo que promete la empresa
export const local = (e, l) => ({ precio: [e.precio <= 45, 'baja el café a $45 o menos'], rapido: [e.curso >= 3, 'lleva el curso de barista al nivel 3'], calidad: [e.prov.cal > 0, 'cámbiate a un proveedor de mejor grano'] })[l];
export const metas = e => { const C = e.ciudad; return C ? (abiertas(e).length >= 3) + (C.marca >= 60) + (C.gan >= 6000) : 0; };
export const GANCHO = { ve: { n: 'Se ve en la calle', d: 'Botella transparente: la gente pregunta qué es' }, raro: { n: 'Sorprende', d: 'Cambia de color al agitarla: muchos la prueban por curiosidad' }, vuelta: { n: 'Regresa', d: 'Devuelves la botella y te descuentan: gastas menos en promoverla' } };
export const coherencia = e => { const a = abiertas(e), l = e.ciudad.linea; if (!l) return 0; return (a.filter(k => cumple(l, e.ciudad.z[k].of)).length + (e.msj === l && local(e, l)[0] ? 1 : 0)) / (a.length + 1); };
export const ritmoMarca = (e) => 0.026 * Math.sqrt(e.ciudad.inv) * coherencia(e) ** 1.5 - 0.0028 * e.ciudad.marca;
/* ---------- inversiones ---------- */
export const TASA = 10;
export const PROY = {
  app: { n: 'Pedidos por celular', costo: 5000, espera: 0, flujo: 1500, dura: 5 }, tosta: { n: 'Tostadora propia', costo: 8000, espera: 2, flujo: 2200, dura: 7 },
  feria: { n: 'Café oficial de la feria', costo: 6000, espera: 3, flujo: 1400, dura: 5 }, camion: { n: 'Camioncito de café', costo: 4000, espera: 0, flujo: 2600, dura: 2 }
};
export const flujos = p => Array.from({ length: p.espera + p.dura }, (_, i) => i < p.espera ? 0 : p.flujo);
export const vpn = (p, t) => flujos(p).reduce((a, f, i) => a + f / (1 + t / 100) ** (i + 1), 0) - p.costo;
/* ---------- experimento por zonas ---------- */
export function experimenta(e, a, b, azar = Math.random) { const temp = Math.round((azar() < 0.3 ? -1 : 1) * (6 + azar() * 16)), ef = Math.round(6 + azar() * 20), base = k => Math.round(cuenta(e, k).ventas * 10), A = base(a), B = base(b), ru = () => (azar() - 0.5) * 2; e.ciudad.geo = { a, b, t: 35, ef, A0: A, B0: B, A1: Math.round(A * (1 + (temp + ef + ru()) / 100)), B1: Math.round(B * (1 + (temp + ru()) / 100)), fin: 0, bien: 0 }; }
export const real = g => (g.A1 / g.A0 - g.B1 / g.B0) * 100;
/* ---------- lanzamiento: curva de adopción ---------- */
export const MERCADO = 1000, TOPE = 1800, META = 600;
export const lanza = e => { const b = e.ciudad.boto || {}; e.ciudad.lanz = { nom: b.n || 'Café frío', col: b.c || '#4b7bec', g: b.g || null, n: 0, gasto: 0, m: 0, r: 0, h: [0], t: 0, fin: 0 }; };
export function difunde(l, dt) { const p = (l.g === 'raro' ? 1.35 : 1) * (0.008 + 0.16 * (1 - Math.exp(-l.m / 220))), q = (l.g === 've' ? 1.25 : 1) * (0.12 + 1.5 * (1 - Math.exp(-l.r / 220))), c = (l.g === 'vuelta' ? 0.75 : 1) * (l.m + l.r) * dt / 60; if (l.gasto + c > TOPE) { l.m = l.r = 0; } else l.gasto += c; l.n += (p + q * l.n / MERCADO) * (MERCADO - l.n) * dt / 60; }
/* ---------- reloj ---------- */
export function corre(e, dt, avisa, azar = Math.random) {
  const C = e.ciudad; if (!C) return; C.sube += dt; const nota = C.sube >= 1; if (nota) C.sube = 0; let g = 0;
  for (const k of abiertas(e)) { const z = C.z[k]; if (nota) z.r = Math.max(0.9, Math.min(1.1, z.r + (azar() - 0.5) * 0.03 + (1 - z.r) * 0.05)); g += cuenta(e, k, { r: z.r }).gan; }
  g -= C.inv; C.marca = Math.max(0, Math.min(100, C.marca + ritmoMarca(e) * dt));
  for (const p of C.proy) { const q = PROY[p.k], m0 = p.t / 60; p.t += dt; if (m0 >= q.espera && m0 < q.espera + q.dura) { g += q.flujo; p.dio = (p.dio || 0) + q.flujo * dt / 60; } }
  const l = C.lanz; if (l) { const antes = l.gasto; difunde(l, dt); e.dinero -= l.gasto - antes; g += l.n * 0.7; l.t += dt; if (l.t >= l.h.length * 6 && l.h.length < 90) l.h.push(Math.round(l.n)); if (!l.fin && l.n >= META) { l.fin = 1; avisa('lanzado', l); } }
  const x = C.geo; if (x && x.t > 0 && (x.t -= dt) <= 0) avisa('geo', x);
  C.gan = g; C.firme = metas(e) === 3 && e.mk === 'comite' ? (C.firme || 0) + dt : 0; e.dinero += g * dt / 60;
}
