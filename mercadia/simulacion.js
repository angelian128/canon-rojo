// Economía del juego. No toca pantalla: solo recibe el estado y lo cambia.
export const SEMANAS = 8, META = 12000, FIJOS = 38000, ENVIO = 22;
export const SEGMENTOS = {
  est: { n: 'Estudiantes', wtp: 165, tope: 2300, exige: 0.35, sensible: 1.5 },
  ofi: { n: 'Gente de oficina', wtp: 225, tope: 1050, exige: 1.25, sensible: 1 },
  con: { n: 'Conocedores', wtp: 312, tope: 430, exige: 1.7, sensible: 0.6 }
};
// qué tanto mueve cada mensaje a cada público
export const MENSAJES = {
  precio: { n: 'Buen café que sí te alcanza', ef: { est: 1, ofi: 0.66, con: 0.3 } },
  practico: { n: 'Tu café de la semana, sin salir', ef: { est: 0.6, ofi: 1, con: 0.5 } },
  origen: { n: 'Origen único, tostado esta semana', ef: { est: 0.4, ofi: 0.58, con: 1 } }
};
export const CANALES = {
  redes: { n: 'Redes sociales', ef: { est: 2.1, ofi: 0.4, con: 0.25 } },
  buscador: { n: 'Buscador', ef: { est: 0.4, ofi: 1.05, con: 0.5 } },
  creadores: { n: 'Creadores de contenido', ef: { est: 0.65, ofi: 0.3, con: 0.85 } },
  correo: { n: 'Correo a clientes', ef: { est: 0.1, ofi: 0.2, con: 0.15 } }
};
const varia = (x, r) => 1 + (r() * 2 - 1) * x;
export function nuevo(r = Math.random) {
  const gente = {};
  for (const s in SEGMENTOS) gente[s] = { wtp: Math.round(SEGMENTOS[s].wtp * varia(0.09, r)), tope: Math.round(SEGMENTOS[s].tope * varia(0.14, r) / 10) * 10 };
  return {
    v: 2, semana: 1, caja: 200000, clientes: { est: 60, ofi: 60, con: 30 }, gente,
    precio: 210, precioAntes: 210, costo: 75, calidad: 1, cafe: 'estandar', marca: 5, estrategia: null, juntaSemana: 0,
    gasto: { redes: 5000, buscador: 5000, creadores: 0, correo: 0 },
    estudio: false, medios: false, prueba: null, rival: 0, crisis: 0, hotel: null, porCobrar: [],
    prestamos: [], historial: [], movimientos: [], correos: [], hechos: {}, fin: null
  };
}
export const suma = o => Object.values(o).reduce((a, b) => a + b, 0);
export const total = e => suma(e.clientes);
export const margen = (e, precio = e.precio) => precio - e.costo - ENVIO;
export function mover(e, concepto, monto) {
  e.caja += monto;
  e.movimientos.unshift({ s: e.semana, c: concepto, m: Math.round(monto) });
  e.movimientos.length = Math.min(e.movimientos.length, 60);
}
export const cuota = (monto, tasa, plazo) => monto * tasa / (1 - Math.pow(1 + tasa, -plazo));
export const costoCredito = (monto, tasa, plazo, comision = 0) => cuota(monto, tasa, plazo) * plazo + comision - monto;
export function prestamo(e, banco, monto, tasa, plazo, comision, destino) {
  e.prestamos.push({ banco, saldo: monto, tasa, cuota: cuota(monto, tasa, plazo), resta: plazo, destino });
  mover(e, `Préstamo ${banco}`, monto);
  if (comision) mover(e, `Comisión ${banco}`, -comision);
}
const acepta = (precio, wtp) => 1 / (1 + Math.exp((precio - wtp) / (0.12 * wtp)));
export const tope = (e, s) => e.gente[s].wtp * (e.rival > 0 ? 1 - 0.09 * SEGMENTOS[s].sensible : 1) * (1 + (e.calidad - 1) * 0.14 * SEGMENTOS[s].exige);

// Prueba A/B: cuánta gente responde a cada mensaje, con el azar normal de una muestra
export function probar(e, a, b, seg, r = Math.random) {
  const n = 1200, base = 0.052 * acepta(e.precio, tope(e, seg)) * 1.6;
  const mide = m => { const p = base * MENSAJES[m].ef[seg]; let c = 0; for (let i = 0; i < n; i++) if (r() < p) c++; return c; };
  const ca = mide(a), cb = mide(b), pa = ca / n, pb = cb / n, p = (ca + cb) / (2 * n);
  const z = p > 0 ? Math.abs(pa - pb) / Math.sqrt(2 * p * (1 - p) / n) : 0;
  return { a, b, seg, n, ca, cb, claro: z > 1.96, gana: pa >= pb ? a : b };
}

export function cerrarSemana(e) {
  const st = e.estrategia, altas = {}, bajas = {}, porCanal = {};
  for (const c in CANALES) porCanal[c] = 0;
  const alza = Math.max(0, e.precio / e.precioAntes - 1.04);
  for (const s in SEGMENTOS) {
    const w = tope(e, s), foco = !st ? 0.35 : st.seg === s ? 1 : 0.18, msj = !st ? 0.5 : MENSAJES[st.msj].ef[s];
    const espacio = Math.max(0, 1 - e.clientes[s] / e.gente[s].tope);
    let n = 0;
    for (const c in CANALES) {
      const x = 68 * CANALES[c].ef[s] * Math.sqrt(e.gasto[c] / 1000) * foco * msj * acepta(e.precio, w) * espacio * (1 + e.marca / 120) * (e.medios && c !== 'correo' ? 1.15 : 1) * (e.crisis > 0 ? 0.6 : 1);
      porCanal[c] += x; n += x;
    }
    altas[s] = Math.round(n);
    const baja = 0.075 / Math.pow(e.calidad, SEGMENTOS[s].exige) * (e.precio > w ? 1 + 3 * (e.precio / w - 1) + 0.3 : 1) * (e.gasto.correo >= 4000 ? 0.72 : 1) * (e.crisis > 0 ? 1.8 : 1) * (e.hechos.detalle === e.semana ? 0.55 : 1) + alza * 0.5 * SEGMENTOS[s].sensible;
    bajas[s] = Math.round(e.clientes[s] * Math.min(0.5, baja));
    e.clientes[s] = Math.max(0, e.clientes[s] + altas[s] - bajas[s]);
  }
  const cl = total(e), anuncios = suma(e.gasto);
  let ingresos = cl * e.precio, variable = cl * (e.costo + ENVIO);
  mover(e, 'Ventas', ingresos); mover(e, 'Café y envíos', -variable);
  // el hotel compra hoy y paga dos semanas después: hay venta, pero no efectivo
  let hotel = 0;
  if (e.hotel) {
    hotel = e.hotel.bolsas * e.hotel.precio; const c = e.hotel.bolsas * (e.costo + 6);
    ingresos += hotel; variable += c; mover(e, 'Café para el hotel', -c); e.porCobrar.push({ s: e.semana + 2, m: hotel });
  }
  e.porCobrar = e.porCobrar.filter(p => { if (p.s > e.semana) return true; mover(e, 'Pago del hotel', p.m); return false; });
  mover(e, 'Nómina y renta', -FIJOS);
  if (anuncios) mover(e, 'Publicidad', -anuncios);
  let pagos = 0, intereses = 0;
  e.prestamos.forEach(p => {
    if (!p.resta) return;
    const i = p.saldo * p.tasa;
    p.saldo = Math.max(0, p.saldo + i - p.cuota); p.resta--;
    if (!p.resta) p.saldo = 0;
    pagos += p.cuota; intereses += i; mover(e, `Cuota ${p.banco}`, -p.cuota);
  });
  e.marca = Math.min(100, e.marca * 0.97 + Math.sqrt((e.gasto.creadores + e.gasto.redes * 0.5) / 1000) * 0.9);
  const nA = suma(altas), nB = suma(bajas), m = margen(e), churn = nB / Math.max(1, cl - nA + nB);
  const r = {
    semana: e.semana, clientes: cl, altas: nA, bajas: nB, ingresos: Math.round(ingresos), hotel, cafe: Math.round(variable), anuncios, gasto: { ...e.gasto }, pagos: Math.round(pagos), intereses: Math.round(intereses),
    ganancia: Math.round(ingresos - variable - FIJOS - anuncios - intereses), caja: Math.round(e.caja), precio: e.precio,
    cac: nA ? Math.round(anuncios / nA) : null, churn, ltv: Math.round(m / Math.max(0.02, churn)), porCanal, margen: m
  };
  e.historial.push(r);
  e.precioAntes = e.precio;
  if (e.rival) e.rival--; if (e.crisis) e.crisis--;
  if (e.caja < 0) e.fin = 'quiebra';
  else if (e.semana >= SEMANAS) e.fin = evaluar(e).ok ? 'logro' : 'corto';
  e.semana++;
  return r;
}
// Ernesto no mira una sola semana: promedia las últimas tres y revisa que no estés dejando morir el negocio
export function evaluar(e) {
  const u = e.historial.slice(-3), prom = u.length ? Math.round(u.reduce((a, r) => a + r.ganancia, 0) / u.length) : 0;
  const antes = e.historial.at(-4)?.clientes ?? 150, ahora = total(e);
  return { prom, antes, ahora, sana: ahora >= antes * 0.95, ok: prom >= META && ahora >= antes * 0.95 };
}
