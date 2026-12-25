// Lo creativo que se puede medir: frases, cartel y bebida. Sin pantalla, se prueba con Node.
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const nuevo = () => ({ frases: { precio: '', rapido: '', calidad: '' }, cartel: { t: 'calidad', fondo: '#2b2a55', trama: 'liso', letra: '#ffc23d', y: 0.2, figs: [], puesto: null }, bebida: { n: '', base: null, sabor: null, fin: null, color: '#f7a531', cata: null, venta: 0 } });
/* ---------- frases ---------- */
const HECHAS = ['calidad', 'el mejor', 'la mejor', 'los mejores', 'número uno', 'numero uno', 'innova', 'pasión', 'pasion', 'experiencia', 'único', 'unico', 'única', 'excelencia', 'líder', 'para ti', 'como nunca', 'servicio', 'solucion', 'te espera'];
const CONCRETAS = ['minuto', 'segundo', 'hoy', 'ayer', 'mañana', 'lunes', 'esquina', 'calle', 'taza', 'grano', 'pan', 'leche', 'espuma', 'humo', 'olor', 'huele', 'calient', 'frí', 'tosta', 'moli', 'peso', 'moneda', 'cambio', 'camión', 'clase', 'examen', 'junta', 'oficina', 'abuel', 'mesa', 'silla', 'fila', 'sueño', 'dorm', 'despert', 'barrio', 'manos', 'boca', 'lengua', 'nariz', 'sorbo', 'azúcar', 'miel', 'canela', 'chocolate', 'lluvia', 'sol', 'recreo', 'tarea', 'reloj', 'prisa', 'corr'];
export function filo(t) {   // tres señales que sí se pueden medir en una frase de calle
  const s = (t || '').trim(), b = s.toLowerCase(), p = s ? s.split(/\s+/).length : 0; return [
    { k: 'corta', ok: p >= 2 && p <= 7 && s.length <= 38, si: 'Se lee de un vistazo.', no: p < 2 ? 'Escribe al menos dos palabras.' : 'Muy larga para leerla caminando: máximo 7 palabras.' },
    { k: 'concreta', ok: /\d/.test(b) || CONCRETAS.some(x => b.includes(x)), si: 'Se puede imaginar.', no: 'No se puede ver, oler ni contar. Mete un número, un momento o un objeto.' },
    { k: 'tuya', ok: !!s && !HECHAS.some(x => b.includes(x)), si: 'No suena a frase hecha.', no: 'Esa palabra la dice todo mundo. Busca otra forma.' }];
}
export const puntos = l => l.filter(x => x.ok).length;
/* ---------- cartel ---------- */
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export function revisa(c, frase, caja = null) {   // caja: rectángulo que ocupa el texto, de 0 a 1
  const f = [...c.figs].sort((a, b) => b.e - a.e), k = caja || { x: 0.06, y: c.y, w: 0.88, h: 0.2 }, pega = c.figs.some(g => { const r = g.e * 0.36, y = r * 0.75; return g.x + r > k.x && g.x - r < k.x + k.w && g.y + y > k.y && g.y - y < k.y + k.h; }); return [
    { k: 'lee', ok: contraste(c.letra, c.fondo) >= 4.5, si: 'La letra resalta del fondo.', no: 'La letra se pierde en el fondo. Usa uno claro y otro oscuro.' },
    { k: 'uno', ok: f.length > 0 && f.length <= 5 && (f.length === 1 || f[0].e >= f[1].e * 1.35), si: 'Hay un protagonista claro.', no: !f.length ? 'Falta una figura que llame la atención.' : f.length > 5 ? 'Son demasiadas cosas. Quita algunas.' : 'Todo pesa igual. Haz una figura mucho más grande.' },
    { k: 'aire', ok: !pega, si: 'Nada tapa la frase.', no: 'Una figura choca con la frase. Sepáralas.' },
    { k: 'dice', ok: puntos(filo(frase)) >= 2, si: 'La frase dice algo concreto.', no: 'La frase todavía es débil. Afínala en Frases.' }];
}
/* ---------- bebida ---------- */
export const BASE = { leche: { n: 'Café con leche', g: { est: 0.7, ofi: 0.8, fam: 0.7 }, o: 0 }, frio: { n: 'Café frío', g: { est: 0.85, ofi: 0.65, fam: 0.5 }, o: 0.2 }, choco: { n: 'Chocolate', g: { est: 0.75, ofi: 0.4, fam: 0.95 }, o: 0.2 }, te: { n: 'Té negro', g: { est: 0.45, ofi: 0.65, fam: 0.55 }, o: 0.4 } };
export const SABOR = { vainilla: { n: 'Vainilla', g: { est: 0.7, ofi: 0.65, fam: 0.8 }, o: 0 }, canela: { n: 'Canela', g: { est: 0.55, ofi: 0.6, fam: 0.9 }, o: 0.15 }, mazapan: { n: 'Mazapán', g: { est: 0.95, ofi: 0.45, fam: 0.8 }, o: 0.55 }, naranja: { n: 'Naranja', g: { est: 0.55, ofi: 0.75, fam: 0.6 }, o: 0.65 }, jamaica: { n: 'Jamaica', g: { est: 0.65, ofi: 0.6, fam: 0.65 }, o: 0.75 }, chile: { n: 'Chile', g: { est: 0.6, ofi: 0.35, fam: 0.3 }, o: 0.95 } };
export const FIN = { espuma: { n: 'Espuma', g: { est: 0.6, ofi: 0.85, fam: 0.65 }, o: 0.1 }, galleta: { n: 'Galleta', g: { est: 0.75, ofi: 0.5, fam: 0.95 }, o: 0.3 }, perlas: { n: 'Perlas de tapioca', g: { est: 0.95, ofi: 0.35, fam: 0.55 }, o: 0.6 }, nieve: { n: 'Nieve de limón', g: { est: 0.7, ofi: 0.6, fam: 0.7 }, o: 0.85 } };
const JUNTOS = { 'choco,chile': 0.32, 'frio,naranja': 0.18, 'choco,naranja': 0.16, 'te,jamaica': 0.16, 'choco,mazapan': 0.1, 'frio,mazapan': 0.12, 'te,canela': 0.12, 'leche,canela': 0.1, 'te,mazapan': -0.2, 'leche,jamaica': -0.3, 'leche,naranja': -0.15, 'leche,chile': -0.15, 'te,nieve': 0.12, 'frio,nieve': 0.08, 'leche,nieve': -0.3, 'jamaica,nieve': 0.1, 'choco,nieve': -0.1, 'naranja,nieve': 0.1, 'mazapan,galleta': 0.08, 'canela,galleta': 0.08 };
export const lista = b => !!(b.base && b.sabor && b.fin), par = (a, b) => JUNTOS[a + ',' + b] || 0;
export const util = (b, s) => Math.max(0, Math.min(1, (BASE[b.base].g[s] + SABOR[b.sabor].g[s] + FIN[b.fin].g[s]) / 3 + par(b.base, b.sabor) + par(b.base, b.fin) + par(b.sabor, b.fin)));
export const original = b => Math.min(1, (BASE[b.base].o + SABOR[b.sabor].o + FIN[b.fin].o) / 1.7);
// crear es las dos cosas: si solo es rara no se antoja; si solo se antoja, ya existe
export const pide = (b, s) => 0.04 + 0.34 * util(b, s) * (0.35 + 0.65 * original(b));
export function cata(b, s, azar = Math.random) { let gusta = 0, nueva = 0; const u = util(b, s), o = original(b); for (let i = 0; i < 20; i++) { if (azar() < u) gusta++; if (azar() < o) nueva++; } return { gusta, nueva, s }; }
export const VALE = 28, CUESTA = 9;
