import { corre, ritmoCamp } from './tratos.js';
import { corre as correCiudad } from './ciudad.js';
import { corre as correPlan } from './juntas.js';
import { nuevo as arteNuevo, filo, puntos, pide, VALE, CUESTA } from './arte.js';
// El barrio: quién pasa, quién entra, cuánto paga y si regresa. No dibuja nada.
export const SEG = {
  est: { n: 'Estudiantes', flujo: 0.42, paga: 45, paciencia: 17, gusto: { precio: 1, rapido: 0.55, calidad: 0.4 } },
  ofi: { n: 'Oficina', flujo: 0.36, paga: 58, paciencia: 10, gusto: { precio: 0.5, rapido: 1, calidad: 0.6 } },
  fam: { n: 'Familias', flujo: 0.22, paga: 74, paciencia: 20, gusto: { precio: 0.55, rapido: 0.4, calidad: 1 } }
};
export const MSJ = { precio: { n: 'Café rico y barato', c: 'Precio' }, rapido: { n: 'Listo en 2 minutos', c: 'Rapidez' }, calidad: { n: 'Tostado hoy, aquí', c: 'Calidad' } };
// la frase que escribió quien juega, o la de siempre
export const frase = (e, k) => e.arte?.frases[k]?.trim() || MSJ[k].n;
const pluma = (e, k) => e.arte?.frases[k]?.trim() ? 0.92 + 0.16 * puntos(filo(e.arte.frases[k])) / 3 : 1;
export const CAN = {
  volantes: { n: 'Volantes', d: 'Repartidos en la esquina', costo: 70, ef: { est: 0.6, ofi: 0.45, fam: 0.5 } },
  redes: { n: 'Redes sociales', d: 'Videos cortos y anuncios', costo: 110, ef: { est: 1.5, ofi: 0.45, fam: 0.35 } },
  mapa: { n: 'Mapa y buscador', d: 'Sales cuando buscan café cerca', costo: 120, ef: { est: 0.3, ofi: 1.5, fam: 0.7 } },
  creador: { n: 'Creadora local', d: 'Recomienda lugares del barrio', costo: 150, ef: { est: 0.6, ofi: 0.25, fam: 1.7 } }
};
// Mejoras: costo base, cuánto sube cada nivel, tope
export const MEJ = {
  barra: { n: 'Barra de espresso', d: 'Mejor café: la gente acepta pagar más y sale más rápido', base: 180, k: 1.62, max: 12, desde: 0 },
  letrero: { n: 'Letrero', d: 'Más gente que pasa se fija en ti', base: 160, k: 1.75, max: 8, desde: 2 },
  pan: { n: 'Pastelería', d: 'Muchos clientes suman un pan a su café', base: 700, k: 1.7, max: 8, desde: 9 },
  mesas: { n: 'Mesas y terraza', d: 'Quien se sienta espera con más calma y vuelve más', base: 520, k: 1.8, max: 5, desde: 16 },
  tarjeta: { n: 'Tarjeta de cliente', d: 'Al décimo café, uno gratis: más gente regresa', base: 900, k: 1.9, max: 5, desde: 16 },
  grano: { n: 'Café para llevar a casa', d: 'Pocas ventas, pero grandes', base: 1600, k: 1.8, max: 6, desde: 17 }
};
export const EQ = { cajas: { n: 'Barista', d: 'Abre otra caja. Cobra sueldo aunque no haya nadie', base: 420, k: 2.3, max: 4, desde: 1 }, curso: { n: 'Curso de barista', d: 'Atienden más rápido', base: 380, k: 1.7, max: 8, desde: 1 } };
export const COSTO = { pan: 13, grano: 95 }, SUELDO = 45, RENTA = 40, CAJAS = [-2.6, -0.6, 1.4, 3.4];
export const nuevo = () => ({ v: 3, mk: 'ganancia', dinero: 120, mision: 0, visto: -1, barra: 1, letrero: 0, pan: 0, mesas: 0, tarjeta: 0, grano: 0, cajas: 0, curso: 0, precio: 40, seg: null, msj: null, canal: { volantes: 0, redes: 0, mapa: 0, creador: 0 }, leales: 0, fama: 0, rival: 0, t: 0, prueba: null, cuenta: {}, prov: { id: 'chuy', costo: 14, cal: 0 }, prestamos: [], porCobrar: [], cotiza: {}, tratos: {}, credito: 50, camp: null, modulos: { clientes: 0, futuro: 0 }, marca: null, pron: null, hist: [], visita: {}, plan: null, habito: {}, animo: { ines: 60, kenji: 60, rodrigo: 60, amara: 60 }, ciudad: null, arte: arteNuevo(), vio: {}, hice: {}, guia: 1, enc: null, sabe: {}, origen: {}, his: {}, sello: Date.now() });
export const precioMej = (e, k) => { const m = MEJ[k] || EQ[k], n = k === 'barra' ? e.barra - 1 : e[k]; return n >= m.max - (k === 'barra' ? 1 : 0) ? null : Math.round(m.base * m.k ** n / 10) * 10; };
export const paga = (e, s) => SEG[s].paga * (1 + 0.055 * (e.barra - 1)) * (1 + e.prov.cal) * (e.rival ? 1 - (s === 'est' ? 0.32 : 0.16) * (1 - 0.7 * distinto(e)) : 1);
// frente a un rival barato, lo que pesa es tener otra razón para venir
export const distinto = e => Math.min(1, (e.msj && e.msj !== 'precio' ? 0.35 : 0) + (e.prov.cal > 0 ? 0.25 : 0) + Math.min(0.2, e.tarjeta * 0.05) + Math.min(0.15, e.curso * 0.03) + (e.arte?.bebida.venta ? 0.2 : 0));
export const acepta = (e, s, p = e.precio) => 1 / (1 + Math.exp((p - paga(e, s)) / (0.12 * paga(e, s))));
// Lo que empuja el plan de la junta (más lo que ya se quedó como costumbre)
const PESO = [0, 1, 2.6, 4.5, 4.5];
export const empuje = (e, k) => (e.plan && !e.plan.fin ? PESO[e.plan.f[k] || 0] : 0) + (e.habito[k] || 0);
const animo = e => 1 + ((e.animo.ines + e.animo.kenji + e.animo.rodrigo + e.animo.amara) / 4 - 60) / 400;
const taza = e => e.prov.costo * (1 - 0.03 * empuje(e, 'ahorro'));
export const conoce = e => Math.min(0.92, 0.36 + 0.07 * e.letrero + e.fama * 0.0025 + 0.04 * empuje(e, 'voz') + (e.ciudad ? e.ciudad.marca * 0.0015 : 0) + ver(e) * 0.05);
const ver = e => Math.max(0, ((e.arte?.cartel.puesto?.p || 0) - 1) / 3);   // qué tan bien funciona el cartel, de 0 a 1
const tira = e => (1 + 0.15 * empuje(e, 'anuncios')) * (1 + 0.12 * ver(e));
export const encaja = (e, s, m = e.msj) => (m ? 0.12 + 0.88 * SEG[s].gusto[m] * pluma(e, m) : 0.42) * (e.seg ? (e.seg === s ? 1.22 : 0.86) : 1);
export const atiende = e => 4.4 / (1 + 0.1 * (e.barra - 1) + 0.16 * e.curso) / (1 + 0.1 * empuje(e, 'rapidez')) / animo(e);   // segundos por cliente
export const gastoCanales = e => Object.keys(CAN).reduce((a, c) => a + CAN[c].costo * e.canal[c], 0);
export const CUOTA = { clientes: 15, futuro: 25 };   // lo que cobra Brújula por minuto
export const fijos = e => RENTA + SUELDO * e.cajas + (e.modulos.clientes ? CUOTA.clientes : 0) + (e.modulos.futuro ? CUOTA.futuro : 0);
const llegan = 62;   // personas por minuto en la banqueta

/* ---------- mundo en movimiento ---------- */
export const cadaPaso = [];   // otros módulos (encuesta.js) se apuntan aquí; importarlos daría un ciclo
export function crear(e, avisa = () => {}, azar = Math.random) {
  const w = { e, gente: [], colas: [[], [], [], []], ocupado: [0, 0, 0, 0], sillas: [], t: 0, prox: 1, proxLeal: 3, proxCanal: {}, cubo: [], apuro: 0, manual: 0, ultimo: 0 };
  let n = 0; const LADOS = [-19, 19];
  const cubo = () => { const k = Math.floor(w.t / 10); let c = w.cubo.at(-1); if (!c || c.k !== k) { c = { k, pasan: 0, fijan: 0, entran: 0, compran: 0, vuelven: 0, fila: 0, nuevos: 0, venta: 0, costo: 0, fijo: 0, pub: 0, interes: 0, canal: {}, gasto: {}, seg: {}, compro: {}, deja: {}, no: {} }; w.cubo.push(c); if (w.cubo.length > 10) w.cubo.shift(); } return c; };
  w.suma = k => w.cubo.reduce((a, c) => a + (c[k] || 0), 0); w.sumaDe = (k, x) => w.cubo.reduce((a, c) => a + (c[k][x] || 0), 0); w.minutos = () => Math.max(1 / 6, Math.min(w.t, w.cubo.length * 10 - 10 + w.t % 10) / 60);
  w.ganancia = () => (w.suma('venta') - w.suma('costo') - w.suma('fijo') - w.suma('pub') - w.suma('interes')) / w.minutos();
  const abiertas = () => Math.max(1, e.cajas);
  function elige(ef) { const p = Object.keys(SEG).map(s => [s, ef ? ef[s] * SEG[s].flujo : SEG[s].flujo]), t = p.reduce((a, x) => a + x[1], 0); let r = azar() * t; for (const [s, v] of p) if ((r -= v) <= 0) return s; return 'est'; }
  function nace(s, canal, leal) {
    const c = cubo(), lado = azar() < 0.5 ? 0 : 1, z = 6.3 + azar() * 1.5, p = { id: ++n, s, canal, leal, lado, x: LADOS[lado], z, z0: z, vel: 1.35 + azar() * 0.6, est: 'pasa', ruta: [], espera: 0, idea: '', giro: lado ? -Math.PI / 2 : Math.PI / 2, tono: azar(), fase: azar() * 6, anda: 1 };
    let entra = false; const a = acepta(e, s), m = encaja(e, s);
    if (leal) { entra = azar() < 0.55 + 0.45 * a; p.idea = entra ? 'Vengo seguido. Ya me conocen.' : 'Subieron los precios… hoy no.'; }
    else if (canal) { entra = azar() < 0.35 + 0.65 * a * Math.min(1, m); p.idea = entra ? `Los vi en ${({ volantes: 'un volante', redes: 'redes', mapa: 'el mapa', creador: 'un video de Nat', agencia: 'la campaña' })[canal]}.` : a < 0.5 ? 'En persona se ve caro.' : 'El anuncio prometía otra cosa.'; }
    else { c.pasan++; c.seg[s] = (c.seg[s] || 0) + 1; if (e.mision === 0 && !w.colas[0].length && !w.gente.some(g => g.est === 'entra') || azar() < conoce(e)) { c.fijan++; const q = e.mision ? azar() : 0; entra = q < a * Math.min(1, m); p.idea = entra ? '¡Un café! Justo lo que quería.' : a < 0.45 ? 'Se ve bien, pero está caro para mí.' : m < 0.6 ? (e.msj ? `«${frase(e, e.msj)}» no es lo que busco.` : 'No entiendo qué tiene de especial.') : 'Hoy no se me antoja.'; if (!entra) { const r = q >= a ? 'caro' : 'msj'; c.no[r] = (c.no[r] || 0) + 1; } } else { p.idea = '¿Había una cafetería aquí?'; c.no.ver = (c.no.ver || 0) + 1; } }
    if (e.prueba && !leal && !canal && !e.prueba.fin && s === (e.seg || s)) { const pr = e.prueba, k = pr.n[0] <= pr.n[1] ? 0 : 1; pr.n[k]++; p.cartel = k; if (azar() < Math.min(0.95, encaja(e, s, pr.m[k]) * 0.55)) pr.si[k]++; if (pr.n[0] + pr.n[1] >= pr.meta) { pr.fin = 1; e.cuenta.pruebas = (e.cuenta.pruebas || 0) + 1; avisa('prueba', pr); } }
    if (entra) { p.est = 'entra'; p.ruta = [[(azar() - 0.5) * 0.8, 5.4], [0, 3.9]]; } else p.ruta = [[LADOS[1 - lado], z]];
    w.gente.push(p); return p;
  }
  const lugarCola = (c, i) => [CAJAS[c] + (i % 2 ? 0.12 : -0.05), 0.55 + i * 0.82];
  const seVa = (p, idea) => { if (idea) p.idea = idea; p.est = 'sale'; const x = LADOS[azar() < 0.5 ? 0 : 1]; p.ruta = [[0.45, 3.7], [0.4, 5.4], [x, p.z0]]; };
  function cobra(p, c) {
    const b = cubo(), pan = e.pan && azar() < 0.26 + 0.05 * e.pan + 0.06 * empuje(e, 'cruzada'), gr = e.grano && azar() < 0.05 + 0.015 * e.grano, gratis = p.leal && e.tarjeta && azar() < 0.1; let v = gratis ? 0 : e.precio, k = taza(e);
    if (pan) { v += Math.round(34 * (1 + 0.07 * (e.pan - 1))); k += COSTO.pan; } const lleva = e.arte?.bebida.venta ? e.arte.bebida.lleva : null, beb = lleva && azar() < pide(lleva, p.s); if (beb) { v += VALE; k += CUESTA; e.cuenta.bebidas = (e.cuenta.bebidas || 0) + 1; } if (gr) { v += 210; k += COSTO.grano; }
    b.compran++; b.compro[p.s] = (b.compro[p.s] || 0) + 1; b.deja[p.s] = (b.deja[p.s] || 0) + v - k; if (p.canal === 'agencia' && e.camp) e.camp.n++; b.venta += v; b.costo += k; e.dinero += v - k; if (p.leal) b.vuelven++; else { b.nuevos++; if (p.canal) b.canal[p.canal] = (b.canal[p.canal] || 0) + 1; }
    const og = e.origen[p.leal ? 'leal' : p.canal || 'calle'] ??= {}; og[p.s] = (og[p.s] || 0) + 1; e.cuenta.ventas = (e.cuenta.ventas || 0) + 1; p.compro = { pan, gr, beb: beb ? lleva.color : null }; e.fama = Math.min(100, e.fama + 0.05);
    const pac = SEG[p.s].paciencia * (1 + 0.08 * e.mesas), bien = p.espera < pac * 0.55; p.idea = bien ? (beb && azar() < 0.7 ? `¡Qué buena está «${lleva.n}»!` : gratis ? '¡Me tocó gratis! Así sí regreso.' : pan ? 'El pan se veía irresistible.' : 'Rápido y rico.') : 'Rico, pero esperé mucho.';
    if (!p.leal && azar() < (bien ? 0.13 : 0.03) + 0.03 * empuje(e, 'trato') + 0.055 * e.tarjeta + 0.02 * e.mesas) { e.leales++; p.nuevoLeal = true; }
    avisa('venta', { p, v, c, pan, gr, gratis });
    const s = w.sillas.findIndex((q, i) => !q && i < 4 + e.mesas * 2); if (s >= 0 && azar() < 0.4) { w.sillas[s] = p; p.silla = s; p.est = 'mesa'; p.ruta = [[SILLAS[s][0] > 0 ? 1.9 : -1.7, 2.6], SILLAS[s].slice(0, 2)]; if (s >= 8) p.ruta = [[0.4, 3.7], [0.4, 5.3], SILLAS[s].slice(0, 2)]; p.resta = 9 + azar() * 9; } else seVa(p);
  }
  // tocar la barra: tú también preparas café
  w.toca = () => { const c = w.colas.findIndex(q => q[0]?.listo); w.manual = Math.min(3, w.manual + 1); return c >= 0; };
  w.paso = dt => {
    w.t += dt; e.t += dt; const b = cubo(), fi = fijos(e) * dt / 60, pu = gastoCanales(e) * dt / 60; b.fijo += fi; b.pub += pu; e.dinero -= fi + pu; b.interes += corre(e, dt, avisa); correCiudad(e, dt, avisa, azar); correPlan(e, w, dt, avisa); for (const f of cadaPaso) f(e, dt, avisa, azar); for (const c in CAN) b.gasto[c] = (b.gasto[c] || 0) + CAN[c].costo * e.canal[c] * dt / 60;
    if (e.dinero < 0) { e.dinero = 0; if (gastoCanales(e)) { for (const c in e.canal) e.canal[c] = 0; avisa('sinCaja'); } }
    e.fama = Math.max(0, e.fama - dt * 0.012 + dt * 0.02 * Math.sqrt(e.canal.creador + e.canal.redes * 0.5)); e.leales = Math.max(0, e.leales - e.leales * dt / 60 * Math.max(0.045, 0.14 - 0.012 * e.tarjeta - 0.008 * e.mesas));
    if ((w.prox -= dt) <= 0) { w.prox = 60 / llegan * (0.5 + azar()); nace(elige()); }
    if (e.leales >= 1 && (w.proxLeal -= dt * e.leales * 0.42 / 60) <= 0) { w.proxLeal = 0.5 + azar(); nace(elige(e.seg ? { est: 0.6, ofi: 0.6, fam: 0.6, [e.seg]: 2 } : null), null, true); }
    for (const c in CAN) if (e.canal[c]) { w.proxCanal[c] = (w.proxCanal[c] ?? 1) - dt * 5.2 * tira(e) * Math.sqrt(e.canal[c]) * Object.keys(SEG).reduce((a, s) => a + CAN[c].ef[s] * (e.seg ? (e.seg === s ? 1.5 : 0.25) : 0.45), 0) / 60; if (w.proxCanal[c] <= 0) { w.proxCanal[c] += 0.6 + azar() * 0.8; const ef = {}; for (const s in SEG) ef[s] = CAN[c].ef[s] * (e.seg ? (e.seg === s ? 1.5 : 0.25) : 0.45) / SEG[s].flujo; nace(elige(ef), c); } }
    const k = e.camp; if (k && !k.fin) {
      if (k.t > 0) { const g = k.pre * dt / 90; b.pub += g; b.gasto.agencia = (b.gasto.agencia || 0) + g; w.proxCamp = (w.proxCamp ?? 0.5) - dt * ritmoCamp(k) / 60; if (w.proxCamp <= 0) { w.proxCamp += 0.6 + azar() * 0.8; nace(k.seg, 'agencia'); } }
      if ((k.t -= dt) < -25) { k.fin = 1; k.f = e.t; avisa('campana', k); }
    }
    if ((w.anota = (w.anota || 0) + dt) >= 20) { w.anota = 0; e.hist.push([Math.round(e.t), Math.round(w.ganancia()), Math.round(e.dinero), Math.round(e.leales)]); if (e.hist.length > 45) e.hist.shift(); }
    if (e.pron && !e.pron.fin && (e.pron.t -= dt) <= 0) { e.pron.fin = 1; e.pron.real = Math.round(w.ganancia()); avisa('pronostico', e.pron); }
    for (const p of w.gente) {
      p.anda = 0; if (p.ruta.length) { const [x, z] = p.ruta[0], dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), k = p.vel * (p.est === 'pasa' || p.est === 'sale' ? 1.15 : 1.4) * dt; if (l <= k) { p.x = x; p.z = z; p.ruta.shift(); } else { p.x += dx / l * k; p.z += dz / l * k; p.anda = 1; const g = Math.atan2(dx, dz); p.giro += Math.atan2(Math.sin(g - p.giro), Math.cos(g - p.giro)) * Math.min(1, dt * 9); } }
      if (p.est === 'entra' && !p.ruta.length) {
        let c = 0; for (let i = 1; i < abiertas(); i++) if (w.colas[i].length < w.colas[c].length) c = i; const tope = 6;
        if (w.colas[c].length >= tope || w.colas[c].length > 2 && w.colas[c].length * atiende(e) > SEG[p.s].paciencia * (1.15 + azar() * 0.5)) { b.fila++; p.enojo = 3; avisa('fila', p); seVa(p, '¡Qué fila! Mejor me voy.'); } else { b.entran++; p.est = 'cola'; p.c = c; w.colas[c].push(p); }
      } else if (p.est === 'cola') {
        const q = w.colas[p.c], i = q.indexOf(p), [x, z] = lugarCola(p.c, i); if (Math.hypot(x - p.x, z - p.z) > 0.06) p.ruta = [[x, z]]; else { p.ruta = []; const g = Math.PI; p.giro += Math.atan2(Math.sin(g - p.giro), Math.cos(g - p.giro)) * Math.min(1, dt * 9); }
        p.espera += dt; p.listo = i === 0 && !p.ruta.length; p.humor = 1 - p.espera / (SEG[p.s].paciencia * (1 + 0.08 * e.mesas) * 1.5);
        if (i > 0 && p.humor <= 0) { q.splice(i, 1); b.fila++; p.enojo = 3; avisa('fila', p); seVa(p, 'Me cansé de esperar.'); }
      } else if (p.est === 'mesa' && !p.ruta.length) { p.giro = SILLAS[p.silla][2]; p.sentado = 1; if ((p.resta -= dt) <= 0) { p.sentado = 0; w.sillas[p.silla] = null; if (p.silla >= 8) { p.est = 'sale'; p.ruta = [[LADOS[azar() < 0.5 ? 0 : 1], p.z0]]; } else seVa(p); } }
      if (p.enojo > 0) p.enojo -= dt;
    }
    for (let c = 0; c < abiertas(); c++) {
      const p = w.colas[c][0]; if (!p?.listo) { w.ocupado[c] = 0; continue; } const auto = e.cajas > c;
      if (auto) w.ocupado[c] += dt / atiende(e) * (w.apuro > 0 ? 1.8 : 1); if (w.manual > 0) { w.ocupado[c] += 0.34 * Math.ceil(w.manual); w.manual = 0; }
      if (w.ocupado[c] >= 1) { w.ocupado[c] = 0; w.colas[c].shift(); cobra(p, c); }
    }
    w.apuro = Math.max(0, w.apuro - dt); w.gente = w.gente.filter(p => p.ruta.length || (p.est !== 'pasa' && p.est !== 'sale'));
    if (w.t - w.ultimo > 1) { w.ultimo = w.t; avisa('segundo'); }
  };
  return w;
}
// mesas: x, z, hacia dónde mira. Las primeras 8 adentro, las demás en la terraza
export const SILLAS = [[-5.0, 1.55, 0], [-5.0, 3.05, Math.PI], [5.0, 1.55, 0], [5.0, 3.05, Math.PI], [-3.3, 1.75, 0], [-3.3, 3.25, Math.PI], [3.35, 1.75, 0], [3.35, 3.25, Math.PI], [-4.4, 5.0, 1.57], [-3.0, 5.0, -1.57], [3.0, 5.0, 1.57], [4.4, 5.0, -1.57], [-6.4, 5.0, 1.57], [-5.2, 5.0, -1.57]];
// lo que deja un cliente mientras sigue viniendo, y lo que costó traerlo
export const margenVisita = w => w.suma('compran') ? (w.suma('venta') - w.suma('costo')) / w.suma('compran') : 0;
export const valorCliente = (w, e) => { const q = 0.13 + 0.055 * e.tarjeta + 0.02 * e.mesas, ch = Math.max(0.045, 0.14 - 0.012 * e.tarjeta - 0.008 * e.mesas); return margenVisita(w) * (1 + q * 0.42 / ch); };
export const cac = (w, c) => { const g = c ? w.sumaDe('gasto', c) : w.suma('pub'), n = c ? w.sumaDe('canal', c) : [...Object.keys(CAN), 'agencia'].reduce((a, k) => a + w.sumaDe('canal', k), 0); return n ? g / n : g > 20 ? Infinity : null; };

// Pronóstico: la misma lógica del barrio, pero en promedios. x cambia precio, anuncios o cajas sin tocar el negocio real
export function predice(e, x = {}) {
  const f = { ...e, ...x, canal: { ...e.canal, ...x.canal } }; let n = 0, viejos = 0;
  for (const s in SEG) { const a = acepta(f, s), m = Math.min(1, encaja(f, s)); n += llegan * SEG[s].flujo * conoce(f) * a * m; }
  for (const c in CAN) if (f.canal[c]) { const p = Object.keys(SEG).map(s => [s, CAN[c].ef[s] * (f.seg ? (f.seg === s ? 1.5 : 0.25) : 0.45)]), t = p.reduce((a, q) => a + q[1], 0); for (const [s, v] of p) n += 5.2 * tira(f) * Math.sqrt(f.canal[c]) * v * (0.35 + 0.65 * acepta(f, s) * Math.min(1, encaja(f, s))) * (t ? 1 : 0); }
  { const pe = f.seg ? { est: 0.6 * 0.42, ofi: 0.6 * 0.36, fam: 0.6 * 0.22, [f.seg]: 2 * SEG[f.seg].flujo } : { est: 0.42, ofi: 0.36, fam: 0.22 }, t = Object.values(pe).reduce((a, b) => a + b, 0); for (const s in pe) viejos += f.leales * 0.42 * pe[s] / t * (0.55 + 0.45 * acepta(f, s)); }
  const cabe = Math.max(1, f.cajas) * 60 / atiende(f) * 0.9, quieren = n + viejos, ventas = Math.min(cabe, quieren);
  const extra = (f.pan ? (0.26 + 0.05 * f.pan + 0.06 * empuje(f, 'cruzada')) * (34 * (1 + 0.07 * (f.pan - 1)) - COSTO.pan) : 0) + (f.grano ? (0.05 + 0.015 * f.grano) * (210 - COSTO.grano) : 0) + (f.arte?.bebida.venta ? pide(f.arte.bebida.lleva, f.seg || 'est') * (VALE - CUESTA) * 0.9 : 0) - (f.tarjeta && quieren ? 0.1 * viejos / quieren * f.precio : 0);
  return { ventas, sobra: Math.max(0, quieren - cabe), gan: Math.round(ventas * (f.precio - taza(f) + extra) - fijos(f) - gastoCanales(f)) };
}
