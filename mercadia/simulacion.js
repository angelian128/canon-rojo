// Economía del juego. No toca pantalla: solo recibe el estado y lo cambia.
export const SEMANAS = 8, META = 800, FIJOS = 42000, ENVIO = 25;
export const SEGMENTOS = {
  est: { n: 'Estudiantes', wtp: 150, tope: 1300, pista: 'Compran barato y ven todo en redes.' },
  ofi: { n: 'Gente de oficina', wtp: 225, tope: 1100, pista: 'Quieren resolver rápido; buscan en internet.' },
  con: { n: 'Conocedores', wtp: 330, tope: 420, pista: 'Pocos, exigentes; confían en creadores.' }
};
export const MENSAJES = {
  precio: { n: 'Buen café que sí te alcanza', para: 'est' },
  practico: { n: 'Tu café de la semana, sin salir', para: 'ofi' },
  origen: { n: 'Origen único, tostado esta semana', para: 'con' }
};
export const CANALES = {
  redes: { n: 'Redes sociales', ef: { est: 1, ofi: 0.35, con: 0.25 } },
  buscador: { n: 'Buscador', ef: { est: 0.3, ofi: 1, con: 0.6 } },
  creadores: { n: 'Creadores de contenido', ef: { est: 0.45, ofi: 0.3, con: 1 } },
  correo: { n: 'Correo a clientes', ef: { est: 0.1, ofi: 0.25, con: 0.2 } }
};
export function nuevo() {
  return {
    semana: 1, caja: 200000, clientes: { est: 60, ofi: 60, con: 30 },
    precio: 210, costo: 75, calidad: 1, marca: 5, estrategia: null, juntaSemana: 0,
    gasto: { redes: 5000, buscador: 5000, creadores: 0, correo: 0 },
    estudio: false, medios: false, prestamos: [], historial: [], movimientos: [], correos: [], hechos: {}, wtpExtra: {}, fin: null
  };
}
export const suma = o => Object.values(o).reduce((a, b) => a + b, 0);
export const total = e => suma(e.clientes);
export function mover(e, concepto, monto) {
  e.caja += monto;
  e.movimientos.unshift({ s: e.semana, c: concepto, m: Math.round(monto) });
  e.movimientos.length = Math.min(e.movimientos.length, 40);
}
export function prestamo(e, banco, monto, tasa, plazo, comision) {
  // cuota fija que paga capital e interés
  const cuota = monto * tasa / (1 - Math.pow(1 + tasa, -plazo));
  e.prestamos.push({ banco, saldo: monto, tasa, cuota, resta: plazo });
  mover(e, `Préstamo ${banco}`, monto);
  if (comision) mover(e, `Comisión ${banco}`, -comision);
  return cuota;
}
export const costoCredito = (monto, tasa, plazo, comision = 0) => monto * tasa / (1 - Math.pow(1 + tasa, -plazo)) * plazo + comision - monto;
const acepta = (precio, wtp) => 1 / (1 + Math.exp((precio - wtp) / (0.13 * wtp)));

export function cerrarSemana(e) {
  const st = e.estrategia, altas = {}, bajas = {}, porCanal = {};
  for (const c in CANALES) porCanal[c] = 0;
  for (const s in SEGMENTOS) {
    const g = SEGMENTOS[s], wtp = g.wtp * (e.wtpExtra[s] || 1);
    const foco = !st ? 0.4 : st.seg === s ? 1 : 0.2;
    const msj = !st ? 0.6 : MENSAJES[st.msj].para === s ? 1 : 0.5;
    const espacio = Math.max(0, 1 - e.clientes[s] / g.tope);
    let n = 0;
    for (const c in CANALES) {
      const x = 44 * CANALES[c].ef[s] * Math.sqrt(e.gasto[c] / 1000) * foco * msj * acepta(e.precio, wtp) * espacio * (1 + e.marca / 120) * (e.medios && c !== 'correo' ? 1.15 : 1);
      porCanal[c] += x; n += x;
    }
    altas[s] = Math.round(n);
    const baja = (0.085 / e.calidad) * (e.precio > wtp ? 1.7 : 1) * (e.gasto.correo >= 4000 ? 0.7 : 1);
    bajas[s] = Math.round(e.clientes[s] * Math.min(0.5, baja));
    e.clientes[s] = Math.max(0, e.clientes[s] + altas[s] - bajas[s]);
  }
  const cl = total(e), anuncios = suma(e.gasto);
  const ingresos = cl * e.precio, variable = cl * (e.costo + ENVIO);
  mover(e, 'Ventas', ingresos);
  mover(e, 'Café y envíos', -variable);
  mover(e, 'Nómina y renta', -FIJOS);
  if (anuncios) mover(e, 'Publicidad', -anuncios);
  let pagos = 0, intereses = 0;
  e.prestamos.forEach(p => {
    if (!p.resta) return;
    const interes = p.saldo * p.tasa;
    p.saldo = Math.max(0, p.saldo + interes - p.cuota); p.resta--;
    if (!p.resta) p.saldo = 0;
    pagos += p.cuota; intereses += interes;
    mover(e, `Cuota ${p.banco}`, -p.cuota);
  });
  e.marca = Math.min(100, e.marca * 0.97 + Math.sqrt((e.gasto.creadores + e.gasto.redes * 0.5) / 1000) * 0.9);
  const nAltas = suma(altas), nBajas = suma(bajas);
  const margen = e.precio - e.costo - ENVIO;
  const churn = nBajas / Math.max(1, cl - nAltas + nBajas);
  const r = {
    semana: e.semana, clientes: cl, altas: nAltas, bajas: nBajas, ingresos, variable, anuncios, pagos,
    intereses: Math.round(intereses), ganancia: Math.round(ingresos - variable - FIJOS - anuncios - intereses), caja: Math.round(e.caja), precio: e.precio,
    cac: nAltas ? Math.round(anuncios / nAltas) : null, churn, ltv: Math.round(margen / Math.max(0.02, churn)), porCanal, altasSeg: altas, margen
  };
  e.historial.push(r);
  if (e.caja < 0) e.fin = 'quiebra';
  else if (e.semana >= SEMANAS) e.fin = cl >= META && r.ganancia > 0 ? 'logro' : 'corto';
  e.semana++;
  return r;
}
