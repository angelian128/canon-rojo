// Una meta corta por semana, el sello si la logras y una pista de lo que viene.
import { din } from './papeles.js';
import { margen } from './simulacion.js';
const h = e => e.historial.at(-1);
export function nuevo(e) {
  const u = h(e), n = Object.values(e.clientes).reduce((a, b) => a + b, 0), mejor = Math.max(0, ...e.historial.map(r => r.ganancia));
  return { s: e.semana, ...[
    { k: 'altas', v: 60, t: 'que lleguen 60 clientes nuevos' },
    { k: 'cac', v: Math.max(60, Math.round((u?.cac || 150) * 0.95)), t: 0 },
    { k: 'bajas', v: Math.ceil(n * 0.065), t: 0 },
    { k: 'gana', v: Math.max(1, u?.ganancia || 0), t: u?.ganancia > 0 ? `ganar más de ${din(u.ganancia)}` : 'cerrar una semana con ganancia' },
    { k: 'margen', v: Math.round(margen(e)) + 5, t: 0 },
    { k: 'hotel', v: 150, t: 'venderle al hotel a $150 o más' },
    { k: 'crisis', v: 0, t: 'contestar la queja esta semana' },
    { k: 'gana', v: Math.max(1, mejor), t: `romper tu récord de ${din(Math.max(0, mejor))}` }
  ][Math.min(7, e.semana - 1)] };
}
export const texto = r => r.t || { cac: `traer cada cliente por menos de ${din(r.v)}`, bajas: `que se vayan menos de ${r.v} clientes`, margen: `que cada bolsa deje ${din(r.v)}` }[r.k];
export const logrado = (q, r, e, crisisAntes) => ({ altas: r.altas >= q.v, cac: r.cac > 0 && r.cac < q.v, bajas: r.bajas < q.v, gana: r.ganancia > q.v, margen: r.margen >= q.v, hotel: !!e.hotel && e.hotel.precio >= q.v, crisis: crisisAntes === 0 })[q.k];
export const PISTA = { 2: 'Kenji y Rodrigo traen una apuesta. Tú la desempatas.', 3: 'Alguien vio obras en el local de enfrente.', 4: 'Ernesto pidió verte en persona. No dijo para qué.', 5: 'Marisa llamó tres veces y colgó.', 6: 'Preguntaron por ti desde un hotel.', 7: 'Un video está dando vueltas por internet.', 8: 'Es la última. Ernesto ya está sacando cuentas.' };
