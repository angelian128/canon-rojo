import * as O from './oficina.js';
import * as E from './simulacion.js';
import * as Mesa from './mesa.js';
import { S, despertar, decir, cargarVoces } from './sonido.js';
import { acomodarMejoras, ganar } from './mejoras.js';
import * as Manos from './manos.js';
import { abrirAjustes, cerrarAjustes, medir as medirRitmo } from './ajustes.js';
import * as Libreta from './libreta.js';
import * as Retos from './retos.js';
import { $, din, pct, espera, crea, boton, vista, punto, limita, conMarcas, deslizar, regateo, clausulas, firma, ticket } from './papeles.js';
const { SEGMENTOS, MENSAJES, CANALES, SEMANAS, META } = E;
const V = (x, y, z) => new O.T.Vector3(x, y, z), raiz = $('raiz'), CLAVE = 'sereno-v3';
let e = E.nuevo(), modo = 'menu', hoja = 'resumen';
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch (x) {} };
const leer = () => { try { const v = JSON.parse(localStorage.getItem(CLAVE)); return v && v.v === 2 ? v : null; } catch (x) { return null; } };
const fotos = {};

/* ---------- lo que siempre ves ---------- */
const sinLeer = () => e.correos.filter(c => !c.leido).length + Object.values(e.hechos.avisos || {}).filter(Boolean).length;
function pendiente() {
  if (!e.hechos.bienvenida) return 'Hablar con Ernesto';
  if (!e.hechos.compu) return 'Ver los números en mi compu';
  if (!e.estrategia) return 'Junta con el equipo (sala de vidrio)';
  if (e.hechos.cita === 'espera') return 'Helena, del banco, me espera de pie';
  if (e.hechos.revision === e.semana) return 'Ernesto quiere verme';
  if (e.correos.some(c => !c.leido)) return 'Leer mi correo';
  if (Object.values(e.hechos.avisos || {}).some(Boolean)) return 'Contestar el teléfono';
  return 'Repartir la publicidad. Luego, apagar la luz';
}
function pintar() {
  $('barra').hidden = $('objetivo').hidden = modo === 'menu'; $('barra').innerHTML = `<span>Sem ${Math.min(e.semana, SEMANAS)}/${SEMANAS}</span><span class="${e.caja < 40000 ? 'rojo' : ''}">${din(e.caja)}</span><span>${E.total(e)} clientes</span>`;
  if (e.reto?.s !== e.semana && !e.fin) e.reto = Retos.nuevo(e); $('objetivo').innerHTML = pendiente() + (e.reto && e.hechos.compu ? `<small>Reto: ${Retos.texto(e.reto)}</small>` : '');
  const x = O.pantalla.ctx, h = e.historial; x.fillStyle = '#fbfbf9'; x.fillRect(0, 0, 1024, 594); x.fillStyle = O.TINTA; x.fillRect(0, 0, 1024, 54); O.sello(x, 34, 27, 14, '#fbfbf9', O.TINTA); x.fillStyle = '#fbfbf9'; x.font = `700 26px ${O.LETRA.titulo}`; x.fillText('Brújula', 60, 36);
  x.fillStyle = O.TINTA; x.font = `700 88px ${O.LETRA.titulo}`; x.fillText(din(e.caja), 44, 168); x.font = `500 28px ${O.LETRA.titulo}`; x.fillText(`en caja, ${E.total(e)} clientes`, 48, 214);
  const d = h.map(r => r.ganancia), m = Math.max(20000, ...d.map(Math.abs)); x.fillRect(48, 410, 930, 3); d.forEach((v, i) => { x.fillStyle = v >= 0 ? O.AZUL : O.ROJO; const a = Math.abs(v) / m * 150; x.fillRect(60 + i * 115, v >= 0 ? 410 - a : 413, 78, a); }); O.pantalla.tx.needsUpdate = true;
  const p = O.pizarron.ctx, st = e.estrategia; p.fillStyle = '#f4f5f4'; p.fillRect(0, 0, 1024, 540); p.fillStyle = O.TINTA; p.font = `88px ${O.LETRA.mano}`; p.fillText(st ? 'El plan:' : 'Junta: ¿a quién?, ¿qué?, ¿a cuánto?', 60, 110, 900);
  if (st) { p.fillStyle = O.AZUL; p.fillText(SEGMENTOS[st.seg].n, 110, 220); p.fillText(`«${MENSAJES[st.msj].n}»`, 110, 320, 860); p.fillStyle = O.ROJO; p.fillText(din(e.precio), 110, 430); p.lineWidth = 6; p.strokeStyle = O.ROJO; p.beginPath(); p.ellipse(200, 402, 130, 56, -0.05, 0, 6.6); p.stroke(); } O.pizarron.tx.needsUpdate = true;
}

/* ---------- conversaciones ---------- */
const VOCES = { tostadores: ['Marisa', 'Tostadores del Valle'], estudio: ['Sofía', 'Pulso Investigación'], medios: ['Bruno', 'Agencia Altavoz'], creadora: ['Nat', 'Creadora de contenido'], meridiano: ['Helena', 'Banco Meridiano'], faro: ['Iván', 'Banco Faro'], hotel: ['Hotel Casa Limón', 'Compras'] };
const EQUIPO = ['ines', 'kenji', 'rodrigo', 'amara'];
const reposa = p => { if (!p.fase2 && /habla|escucha|piensa|saluda|rie/.test(p.actual)) O.hacer(p, p.sentado ? 'sentado' : 'parado'); };
function callar() { for (const p of Object.values(O.gente)) { p.hablando?.parar?.(); p.hablando = null; p.animo = { sonrie: 0.15, ceja: 0 }; reposa(p); } }
// el gesto sale de lo que dice
const animo = t => /preocupa|perd|quiebra|no puedo|nos fueron|helada|demasiado|malo|cartón|no es negocio/i.test(t) ? { sonrie: -0.35, ceja: -0.55 } : /por fin|vas bien|gust|favorita|construiste|cumpliste|sana|esa!|hola|buen|vámonos|ganamos|jugamos|enmarqué|llegó/i.test(t) ? { sonrie: 0.85, ceja: 0.45 } : /\?/.test(t) ? { sonrie: 0.2, ceja: 0.6 } : { sonrie: 0.2, ceja: 0.1 };
const lugar = p => () => { const c = O.camara, a = p.cont.position.x - c.position.x, b = p.cont.position.z - c.position.z, d = Math.hypot(a, b) || 1, m = c.matrixWorld.elements; return { lado: limita((a * m[0] + b * m[2]) / d, -1, 1), cerca: limita(1.2 - d * 0.13, 0.22, 1) }; };
// habla con su voz grabada; si no hay sonido, la boca se mueve al ritmo del texto
function habla(id, texto, clave) {
  callar(); const p = O.gente[id]; if (!p || !p.cont.visible) return null; const v = decir(id, clave || texto, lugar(p)), hasta = performance.now() + Math.min(9000, texto.length * 55);
  p.animo = animo(texto); p.hablando = v || { boca: t => performance.now() > hasta ? { abre: 0, ancho: 0 } : { abre: Math.max(0, Math.sin(t * 13 + p.fase) * 0.35 + Math.sin(t * 7.3) * 0.3 + 0.2), ancho: Math.sin(t * 5.1) * 0.7 } };
  if (!p.sentado && !p.fase2) O.hacer(p, ['habla1', 'habla2', 'habla3'][Math.floor(Math.random() * 3)]);
  const mio = p.hablando; (v ? v.fin : espera(Math.min(9000, texto.length * 55))).then(() => { if (p.hablando === mio) { p.hablando = null; reposa(p); if (!p.sentado && !p.fase2 && modo === 'charla') O.hacer(p, 'escucha'); } }); return v;
}
let avanza = null;
const nombre = id => O.FICHAS[id]?.n || id;
function linea(id, texto, clave) {
  const c = $('charla'); if (clave === '') callar(); else habla(id, texto, clave);
  c.innerHTML = `<div class="sub"><b>${nombre(id)}</b><p><span>${texto}</span></p></div><i class="sigue">${O.tactil ? 'toca' : 'clic'}</i>`; c.hidden = false;
  return new Promise(r => { const t0 = performance.now(); avanza = () => { if (performance.now() - t0 < 220) return; avanza = null; S.clic(); r(); }; });
}
// una frase con marcatextos se puede cuestionar; si no, la conversación sigue
async function di(id, texto, clave) {
  const [t, resp] = conMarcas(texto), vistas = new Set();
  for (;;) {
    let q = null; const p = linea(id, t, vistas.size ? '' : clave);
    $('charla').querySelectorAll('mark').forEach(m => { const i = +m.dataset.i; if (vistas.has(i)) m.className = 'vista'; else m.onclick = ev => { ev.stopPropagation(); q = i; S.marca(); m.classList.add('raya'); setTimeout(() => avanza?.(), 230); }; });
    await p; if (q === null) return vistas.size;
    vistas.add(q); e.hechos.dudas = (e.hechos.dudas || 0) + 1; await linea(id, resp[q]); if (vistas.size === resp.length) return vistas.size;
  }
}
$('charla').addEventListener('click', () => avanza?.());
function murmura(id, texto, clave) { const v = habla(id, texto, clave); const m = $('murmullo'); m.innerHTML = `<b>${nombre(id)}</b> <span>${texto}</span>`; m.hidden = false; return v; }
// un comentario al pasar: se borra solo si nadie más habló
let dichas = 0;
async function comenta(id, texto, clave) { const yo = ++dichas, v = murmura(id, texto, clave); await (v ? Promise.race([v.fin, espera(v.dur * 1000 + 2500)]) : espera(1400 + texto.length * 45)); await espera(500); if (yo === dichas && modo === 'andar') $('murmullo').hidden = true; }
function entrar(m) { modo = m; O.jugador.bloqueado = true; soltarTodo(); if (document.pointerLockElement) document.exitPointerLock(); $('usar').hidden = $('mira').hidden = $('objetivo').hidden = true; }
function salir() { modo = 'andar'; O.jugador.bloqueado = false; O.jugador.toma = null; O.foco.meta = 0; callar(); for (const i of ['charla', 'equipo', 'murmullo', 'mano']) $(i).hidden = true; $('mira').hidden = $('objetivo').hidden = false; ambiente(); guardar(); pintar(); vuelven(); if (e.hechos.cita === 'espera' && !O.gente.helena.cont.visible) llegaHelena(); }
function encuadre(p, d = 1.2) { const r = O.rostro(p), g = p.cont.rotation.y, q = Math.atan2(O.camara.position.x - r.x, O.camara.position.z - r.z) - g, a = g + limita(Math.atan2(Math.sin(q), Math.cos(q)), -0.7, 0.7); O.mirarA(V(r.x + Math.sin(a) * d, r.y + 0.03, r.z + Math.cos(a) * d), V(r.x, r.y - 0.13, r.z)); O.foco.dist = d; O.foco.meta = 0.55; }
async function hablarCon(id) {
  const p = O.gente[id]; entrar('charla'); if (!p.cont.visible) O.poner(p, O.VISITA.x, O.VISITA.z, O.VISITA.g, false); else if (p.fase2) O.poner(p, p.cont.position.x, p.cont.position.z, p.cont.rotation.y, p.sentado); if (id === 'helena') O.abrirPuerta(false);
  if (!p.sentado) mira(p); encuadre(p); pasaHora(0.04); await (id === 'ernesto' ? ernesto() : id === 'helena' ? helena() : consejo(id)); p.volteo = undefined; salir(); }

async function ernesto() {
  const v = E.evaluar(e);
  if (!e.hechos.bienvenida) {
    await di('ernesto', 'Por fin llegas. Esta oficina ya es tuya: yo pongo el dinero, tú diriges el marketing de Café Sereno.');
    await di('ernesto', `Vendemos café por suscripción, una bolsa a la semana. Son ${E.total(e)} clientes y [[perdemos dinero::Pagamos ${din(E.FIJOS)} de nómina y renta cada semana, vendas o no vendas. Con tan pocos clientes no alcanza.]].`);
    await di('ernesto', `Tienes ${SEMANAS} semanas. Al final quiero [[${din(META)} de ganancia semanal::Promedio de las últimas tres semanas. Una semana buena la tiene cualquiera.]] y [[clientes que se queden::Si apagas los anuncios al final para maquillar el número, lo voy a notar: los clientes se te van cayendo.]].`);
    await di('ernesto', 'Aquí hablamos con palabras raras. Si ves una <u>punteada</u>, tócala y te la explico con tus números. Se guarda en tu libreta.');
    await di('ernesto', 'Una cosa más. Cuando alguien te diga algo que suene raro, cuestiónalo. Aquí todos venden algo.');
    e.hechos.bienvenida = 1; correo('Inés, Análisis', 'Lo que sabemos y lo que no', 'Tenemos tres tipos de cliente. Lo que pagaría cada uno es una <b>suposición nuestra</b>. Si quieres saberlo de verdad, Sofía, de Pulso Investigación, está en los contactos de tu teléfono.');
  } else if (e.hechos.revision === e.semana) {
    delete e.hechos.revision; const u = e.historial.at(-1);
    await di('ernesto', `Mitad del camino. ${u.ganancia > 0 ? `Ganaste ${din(u.ganancia)} la semana pasada.` : `La semana pasada perdiste ${din(-u.ganancia)}.`}`);
    await di('ernesto', u.ganancia > META ? 'Vas bien. Ahora cuida que no dependa solo de los anuncios.' : u.cac && u.ltv > u.cac * 2.5 ? `Pierdes, pero [[por crecer::Cada cliente nuevo te cuesta ${din(u.cac)} y deja cerca de ${din(u.ltv)} mientras se queda. Eso es invertir, no tirar.]]. Lo acepto un rato más.` : `Me preocupa. Cada cliente [[cuesta ${u.cac ? din(u.cac) : 'mucho'}::Es lo que gastas en anuncios entre los clientes nuevos.]] y [[deja ${din(u.ltv)}::Lo que ganas por bolsa, por las semanas que suele quedarse.]]. Así no vale la pena traerlos.`);
  } else await di('ernesto', !e.historial.length ? 'Los números están en tu computadora. Las decisiones se toman en la sala de vidrio.' : v.prom >= META ? `Promedias ${din(v.prom)}. Si lo sostienes, cumpliste.` : `En promedio vas en ${din(v.prom)}. Necesito ${din(META)}.`);
}
async function consejo(id) {
  const h = e.historial.at(-1), st = e.estrategia;
  await di(id, {
    ines: !e.estudio ? 'Lo que tengo son [[estimaciones::Preguntamos a diez conocidos. Eso no es una muestra, es una plática.]]. Un estudio nos daría el dato.' : h?.cac ? `Traer un cliente costó ${din(h.cac)} y deja unos ${din(h.ltv)}. ${h.ltv > h.cac * 3 ? 'Es una relación sana.' : 'Está justo: el problema es el canal o el precio.'}` : 'Ya con el estudio, el precio deja de ser una apuesta.',
    kenji: !st ? 'Sin saber a quién le hablamos, solo puedo hacer cosas bonitas.' : e.prueba ? `La prueba dijo que «${MENSAJES[e.prueba.gana].n}» funciona ${e.prueba.claro ? 'mejor' : 'casi igual'}. ${e.prueba.claro ? 'Eso ya no es opinión.' : 'Puede ser pura suerte.'}` : 'Creo que el mensaje funciona, pero [[creo::Podemos probar dos mensajes a la vez desde tu computadora, en Campañas. Que decida la gente.]] no es lo mismo que saber.',
    rodrigo: h ? `Se nos fueron ${h.bajas} clientes. ${e.calidad > 1 ? 'Con el café nuevo se quejan menos.' : e.calidad < 1 ? 'Dicen que el café bajó de calidad, y tienen razón.' : 'Algunos dicen que el café es irregular. Marisa vende uno mejor.'}` : 'Dame un precio y salgo a vender.',
    amara: `Cada bolsa nos deja ${din(E.margen(e))}. Para pagar los ${din(E.FIJOS)} fijos hacen falta [[${Math.ceil(E.FIJOS / Math.max(1, E.margen(e)))} clientes::Es el punto de equilibrio: los costos fijos entre lo que deja cada bolsa. Debajo de ahí perdemos aunque trabajemos mucho.]], y eso sin anuncios.`
  }[id]);
}

/* ---------- el banco, en persona ---------- */
async function helena() {
  await di('helena', 'Mucho gusto. Le traje el contrato. Léalo completo; casi nadie lo hace.');
  $('charla').hidden = true; const m = $('mano'); let monto = 100000, destino = null, firmado = false; m.className = 'contrato'; m.innerHTML = ''; m.hidden = false; S.papel();
  const h = crea('div', 'papel'), cta = crea('p', 'cuentas'), r = crea('input'); r.type = 'range'; r.min = 50000; r.max = 200000; r.step = 10000; r.value = monto; r.setAttribute('aria-label', 'Monto del crédito');
  const cifra = crea('output', 'monto'), pinta = () => { monto = +r.value; const c = E.cuota(monto, 0.015, 10); cifra.textContent = din(monto); cta.innerHTML = `Paga <b>${din(c)}</b> cada semana durante 10 semanas, venda o no venda. Al final habrá pagado <b>${din(E.costoCredito(monto, 0.015, 10, monto * 0.02))}</b> de más: 1.5% semanal y 2% de comisión.`; };
  r.oninput = () => { S.rueda(); pinta(); };
  await new Promise(fin => {
    const cierre = crea('div', 'cierre'), devuelve = boton('Devolver sin firmar', () => fin()), sella = boton('Entregar firmado', () => { if (destino === null) { h.querySelector('.clausulas').classList.add('falta'); S.no(); return; } firmado = true; S.sello(); fin(); }, 'tinta'); sella.hidden = true;
    cierre.append(devuelve, sella);
    h.append(crea('h2', '', 'Banco Meridiano'), crea('p', '', 'Contrato de crédito a Café Sereno por'), cifra, r, cta, crea('p', 'guia', 'Tache el destino que <b>no</b> aplica:'), clausulas('Traer clientes que dejan más de lo que cuestan.', 'Cubrir lo que se pierde cada semana.', i => { destino = i; h.querySelector('.clausulas').classList.remove('falta'); }), firma(() => { sella.hidden = false; }), cierre); m.append(h); pinta();
  });
  m.hidden = true; encuadre(O.gente.helena);
  if (!firmado) await di('helena', 'Hace bien en pensarlo. Endeudarse sin plan sale caro.');
  else if (destino === 0 || !e.historial.length) { E.prestamo(e, 'Meridiano', monto, 0.015, 10, monto * 0.02, destino); await di('helena', destino === 0 ? 'Queda firmado. El dinero ya está en su cuenta.' : 'Se lo doy porque apenas empieza. Pero tapar pérdidas con deuda solo [[retrasa el problema::La pérdida sigue ahí la próxima semana, y además ahora me debe una cuota.]].'); }
  else await di('helena', 'No puedo aprobarlo. Si pierde cada semana, mi crédito solo compra tiempo. Arregle primero cuánto deja cada bolsa.');
  e.hechos.cita = 'lista'; seVa(O.gente.helena);
}

/* ---------- la junta ---------- */
const OPINA = () => { const c = e.costo + E.ENVIO, dato = k => e.estudio ? `El estudio dice hasta ${din(E.tope(e, k))}.` : 'No sé cuánto pagarían.';
  return {
    est: [['rodrigo', 'Este es el bueno. Son muchísimos y compran rápido.'], ['amara', `Cada bolsa nos cuesta ${din(c)}. ${e.costo > 65 ? 'Con ellos necesitas café más barato, o no queda nada.' : 'Con el café barato sí salen las cuentas.'}`], ['ines', dato('est')]],
    ofi: [['ines', `Tamaño medio, precio medio. ${dato('ofi')}`], ['rodrigo', 'Aburridos, pero pagan a tiempo.'], ['kenji', 'No quieren pensar en café. Quieren que no falte.']],
    con: [['amara', 'Pagan casi el doble. Me gusta.'], ['rodrigo', 'Son cuatro gatos.'], ['kenji', e.calidad < 1.2 ? 'Con el café que tenemos hoy, se van en dos semanas.' : 'Con el café de especialidad sí nos creen.'], ['ines', dato('con')]],
    precio: [['rodrigo', '¡Esa! El precio siempre vende.'], ['kenji', 'Vende a quien busca precio. A los demás les suena a café malo.']],
    practico: [['kenji', 'Habla de comodidad, no de café.'], ['ines', 'Le funciona a quien no tiene tiempo.']],
    origen: [['kenji', 'Es mi favorita. Pero solo le importa a quien sabe.'], ['rodrigo', '¿Origen qué? Mi mamá no compraría eso.']],
    precio1: [['amara', 'Así perdemos en cada bolsa. No.']], precio2: [['rodrigo', 'Vuela de los estantes.'], ['amara', 'Sí, y nosotros con él.']], precio3: [['ines', 'Está dentro de lo que ese grupo suele pagar.']], precio4: [['rodrigo', 'A ese precio me van a cerrar la puerta.'], ['kenji', 'Y ya nadie lo compra por impulso.']]
  }; };
let turno = 0;
async function opinan(k) { const yo = ++turno; await espera(500); for (const [q, t] of OPINA()[k] || []) { if (yo !== turno) return; const v = murmura(q, t); for (const x of EQUIPO) O.gente[x].objetivo = x === q ? null : O.rostro(O.gente[q]); await (v ? Promise.race([v.fin, espera(v.dur * 1000 + 2500)]).then(() => espera(380)) : espera(1500 + t.length * 42)); EQUIPO.forEach(x => O.gente[x].objetivo = null); } if (yo === turno) { callar(); $('murmullo').hidden = true; } }
function guia(t, botones = []) { const g = $('guia'); g.innerHTML = ''; if (t) g.append(crea('span', '', t)); botones.forEach(b => g.append(b)); g.hidden = !t && !botones.length; }
let paso = '';
const PASOS = { seg: 'Levanta un expediente. ¿Para quién es el café?', msj: 'Toma una bolsa y léela. ¿Qué les decimos?', precio: 'Desliza la etiqueta a los lados. ¿Cuánto cuesta?' };
const interfaz = { opina: k => opinan(k), lee(k, si) { if (si) { if (k !== 'precio') opinan(k); guia('', [boton('Ponerlo en el plan', () => Mesa.ponLeida(), 'tinta'), ...(k === 'precio' ? [] : [boton('Dejarlo', () => Mesa.dejaLeida())])]); } else { turno++; $('murmullo').hidden = true; callar(); guia(PASOS[paso]); } } };
async function junta() {
  entrar('junta'); O.foco.meta = 0;
  if (!e.hechos.bienvenida) { murmura('', 'Primero saluda a Ernesto. Está junto a tu escritorio.'); await espera(2200); return salir(); }
  if (e.juntaSemana === e.semana) { murmura('', 'Ya hubo junta esta semana. Ahora toca ver si funciona.'); await espera(2200); return salir(); }
  const ojo = V(2.66, 1.44, -2), mira = V(3.72, 0.97, -2);
  // el equipo se levanta y viene; tú los ves llegar. Si llevas prisa, se adelanta.
  pasaHora(0.2); const G = O.gente, fondo = V(6.45, 1.5, -2.05); O.jugador.x = ojo.x; O.jugador.z = ojo.z; O.mirarA(fondo, V(1.6, 1.2, -1.5)); let yaVan = false; murmura('rodrigo', '¡Vámonos!', '@voy');
  const vienen = Promise.all(EQUIPO.map(async (id, i) => { const p = G[id], s = O.SILLAS[[0, 2, 3, 1][i]]; await espera([700, 1500, 60, 2300][i]); if (yaVan) return; p.mirar = undefined; await O.ir(p, { x: s.x, z: s.z, g: s.g, s: true }, 1.3); }));
  setTimeout(() => { if (!yaVan && modo === 'junta') $('murmullo').hidden = true; }, 5200);
  await Promise.race([vienen, new Promise(si => guia('', [boton('Que ya estén sentados', () => si('salta'))]))]).then(async x => { yaVan = true; guia(''); $('murmullo').hidden = true; if (x === 'salta') await fundido(() => EQUIPO.forEach((id, i) => { const s = O.SILLAS[[0, 2, 3, 1][i]]; O.poner(G[id], s.x, s.z, s.g, true); })); });
  EQUIPO.forEach(id => G[id].mirar = true);
  const cara = async (id, t) => { const r = O.rostro(O.gente[id]); O.mirarA(V(r.x - 1.0, 1.27, -2), V(r.x, r.y - 0.1, r.z)); O.foco.dist = 1.3; O.foco.meta = 0.4; await di(id, t); $('charla').hidden = true; callar(); };
  const h = e.historial.at(-1);
  if (h) await cara('ines', `Llegaron ${h.altas} clientes y se fueron ${h.bajas}. ${h.cac ? `Cada nuevo costó [[${din(h.cac)}::Publicidad entre clientes nuevos. Compáralo con lo que deja cada uno: ${din(h.ltv)}.]].` : 'Sin anuncios.'}`);
  else await cara('amara', 'Antes de empezar: elegir a quién le vendemos es también decidir [[a quién no::Si le hablamos a todos, el mensaje no le habla a nadie y el dinero se reparte.]].');
  O.mirarA(ojo, mira); O.foco.meta = 0; Mesa.abrir(interfaz);
  paso = 'seg'; guia(PASOS.seg); const seg = await Mesa.publico(e, fotos); turno++; $('murmullo').hidden = true; await espera(500);
  paso = 'msj'; guia(PASOS.msj); const msj = await Mesa.mensaje(); turno++; $('murmullo').hidden = true; await espera(500);
  paso = 'precio'; guia(PASOS.precio); const precio = await Mesa.precio(e, seg); turno++; $('murmullo').hidden = true; guia(''); S.sello(); await espera(900);
  e.estrategia = { seg, msj }; e.precio = precio; e.juntaSemana = e.semana; e.prueba = null; pintar();
  await cara('ines', `Queda así: ${SEGMENTOS[seg].n.toLowerCase()}, a ${din(precio)}. Falta repartir la publicidad en tu computadora, en Campañas.`);
  Mesa.cerrar(); EQUIPO.forEach(id => { O.gente[id].mirar = undefined; O.gente[id].objetivo = null; }); Object.assign(O.jugador, { x: ojo.x, z: ojo.z }); salir();
}

/* ---------- teléfono ---------- */
const burbuja = (z, t, mia) => { const [h, r] = conMarcas(t), b = crea('p', mia ? 'mia' : '', h); b.querySelectorAll('mark').forEach(m => m.onclick = () => { if (m.className) return; m.className = 'raya'; S.marca(); burbuja(z, `Sobre «${m.textContent}»…`, true); setTimeout(() => burbuja(z, r[+m.dataset.i]), 520); e.hechos.dudas = (e.hechos.dudas || 0) + 1; }); z.append(b); z.scrollTop = z.scrollHeight; S.papel(); return b; };
const CAFES = [{ id: 'barato', n: 'De batalla', base: 60, cal: 0.75, d: 'Rinde. Sabe a poco.' }, { id: 'estandar', n: 'Estándar', base: 75, cal: 1, d: 'Lo que vendes hoy.' }, { id: 'especial', n: 'Especialidad', base: 98, cal: 1.3, d: 'Tostado por lote.' }];
const HILOS = {
  tostadores(z, a) {
    if (e.hechos.contrato) return burbuja(z, `Tienes 8 semanas pactadas a ${din(e.costo)}. Yo cumplo; tú también.`);
    burbuja(z, `Hoy te surto el ${CAFES.find(c => c.id === e.cafe).n.toLowerCase()} a ${din(e.costo)}. Prueba estos tres y dime.`);
    let cual = null, fijo = false; const lotes = crea('div', 'lotes'), sube = e.hechos.helada ? 10 : 0;
    CAFES.forEach(c => { const b = boton(`<b>${c.n}</b>${c.d}<em>${din(c.base + sube)}</em>`, () => { cual = c; [...lotes.children].forEach(k => k.classList.toggle('va', k === b)); arma(); }); lotes.append(b); });
    const caja = crea('div'); a.append(lotes, caja);
    const arma = () => { caja.innerHTML = ''; const b = cual.base + sube, ch = crea('label', 'trato', '<input type="checkbox"><span>Me comprometo a 8 semanas. No podré cambiar de café.</span>'); ch.firstChild.checked = fijo; ch.firstChild.onchange = ev => { fijo = ev.target.checked; S.pluma(); };
      caja.append(ch, regateo({ min: Math.round(b * 0.7), max: b, inicio: b, reserva: () => b * (fijo ? 0.87 : 0.955), unidad: 'por bolsa', nota: v => `Con tu precio de hoy, cada bolsa te dejaría ${din(e.precio - v - E.ENVIO)}.`, responde: (q, v) => burbuja(z, { va: `Va. ${din(v)} por bolsa.`, cerca: 'Casi. Súbele tantito.', lejos: fijo ? 'Con eso no pago ni el costal.' : 'Muy bajo. Si me aseguras volumen, puedo moverme más.', ultimo: `${din(v)}. Menos no puedo.` }[q]), trato: v => { e.costo = v; e.calidad = cual.cal; e.cafe = cual.id; if (fijo) e.hechos.contrato = 1; burbuja(z, cual.id === 'barato' ? 'Hecho. Te aviso: la gente nota el cambio.' : 'Hecho. Sale en la siguiente entrega.'); a.innerHTML = ''; fin(); } })); };
  },
  estudio(z, a) { if (e.estudio) return burbuja(z, 'Tu reporte está en Brújula, en Clientes.'); burbuja(z, 'Hola. Te propongo encuestar a [[600 personas::Con 600 el margen de error anda por 4%. Con 60 sería casi adivinar.]] y decirte cuánto pagaría cada grupo.'); burbuja(z, 'Úsalo antes de poner precio, no después.'); cobra(a, 'Estudio de mercado', 18000, () => { e.estudio = true; burbuja(z, 'Listo, ya lo tienes en Clientes.'); }); },
  medios(z, a) { if (e.medios) return burbuja(z, 'Tus campañas ya las llevamos nosotros.'); burbuja(z, 'Manejamos tus anuncios y rinden [[15% más::Comparado con zonas donde no trabajamos. Es real, pero es 15% de lo que TÚ gastes: si gastas poco, no te sale.]]. Un solo pago.'); burbuja(z, '[[Resultados garantizados::Bueno, garantizados no. Es una forma de decir.]], como siempre.'); cobra(a, 'Agencia Altavoz', 24000, () => { e.medios = true; burbuja(z, '¡Bienvenidos! Arrancamos hoy.'); }); },
  creadora(z, a) {
    if (e.hechos.nat) return burbuja(z, 'Ya salió la serie. ¡Gracias por no pedirme cosas raras!');
    burbuja(z, 'Tengo [[90 mil seguidores::Me ven unos 20 mil por video, y comentan 600. Es el número que importa.]] que aman el café. Serie de tres videos.');
    burbuja(z, 'Este es mi contrato. Tacha la que no quieras:'); let q = null; const caja = crea('div');
    a.append(clausulas('Digo en el video que es publicidad.', 'Lo digo como si fuera mi gusto personal.', i => { q = i; caja.innerHTML = ''; if (i === 1) burbuja(z, 'No. Mi gente confía en mí, y esconderlo es engañarla. Además es ilegal en muchos lugares.'); else cobra(caja, 'Serie con Nat', 15000, () => { e.marca = Math.min(100, e.marca + 14); e.hechos.nat = 1; burbuja(z, '¡Va! Grabo el jueves.'); }); }), caja);
  },
  meridiano(z, a) { if (e.hechos.cita) return burbuja(z, e.hechos.cita === 'espera' ? 'Ya estoy en su oficina.' : 'Por ahora su expediente está cerrado.'); burbuja(z, 'Presto entre $50,000 y $200,000 al [[1.5% semanal::A 10 semanas. Por cada $100,000 paga unos $10,400 de más, con comisión.]]. Pero lo platico en persona.'); a.append(deslizar('Desliza para darle cita hoy', () => { e.hechos.cita = 'espera'; a.innerHTML = ''; burbuja(z, 'Voy para allá.'); fin(); })); },
  faro(z, a) {
    if (e.hechos.faro) return burbuja(z, 'Con un crédito activo no puedo darle otro.'); burbuja(z, '¡Dinero HOY y [[sin preguntas::Si no pregunto es porque ya lo cobré en el interés.]]! Solo [[3.5%::Por semana. Sí, semanal. Más del doble que Meridiano.]] a 8 semanas.');
    const n = crea('div', 'regateo'), o = crea('output', 'oferta'), r = crea('input'), p = crea('p', 'nota'); r.type = 'range'; r.min = 30000; r.max = 120000; r.step = 10000; r.value = 80000; r.setAttribute('aria-label', 'Monto'); r.oninput = () => { S.rueda(); pin(); };
    const pin = () => { o.textContent = din(+r.value); p.innerHTML = `Pagas ${din(E.cuota(+r.value, 0.035, 8))} por semana. Te cuesta ${din(E.costoCredito(+r.value, 0.035, 8))}.`; }; pin();
    n.append(o, r, p, deslizar('Desliza para recibirlo', () => { E.prestamo(e, 'Faro', +r.value, 0.035, 8, 0); e.hechos.faro = 1; a.innerHTML = ''; burbuja(z, '¡Depositado!'); fin(); })); a.append(n);
  },
  hotel(z, a) {
    if (e.hotel) return burbuja(z, `Seguimos con ${e.hotel.bolsas} bolsas por semana a ${din(e.hotel.precio)}.`); if (e.semana > 7) return burbuja(z, 'Ya cerramos con otro proveedor. Suerte.');
    burbuja(z, 'Buen día. Queremos 140 bolsas cada semana para las habitaciones. ¿A cuánto?'); burbuja(z, 'Nuestra política es [[pagar a dos semanas::Usted compra el café hoy y nosotros le pagamos después. Revise que su caja aguante.]].');
    a.append(regateo({ vendo: true, min: 80, max: 260, paso: 2, inicio: Math.round(e.precio / 2) * 2, reserva: () => 152 + (e.calidad - 1) * 60 + Math.min(16, e.marca * 0.5), unidad: 'por bolsa', nota: v => { const m = v - e.costo - 6; return m > 0 ? `Te deja ${din(m)} por bolsa: ${din(m * 140)} a la semana.` : `Pierdes ${din(-m)} en cada bolsa.`; }, responde: (q, v) => burbuja(z, { va: `De acuerdo, ${din(v)}.`, cerca: 'Estamos cerca. Ajústelo un poco.', lejos: 'Por volumen esperamos un precio de mayoreo.', ultimo: `Nuestro tope es ${din(v)}.` }[q]), trato: v => { e.hotel = { bolsas: 140, precio: v }; a.innerHTML = ''; burbuja(z, 'Le mandamos la orden de compra.'); fin(); } }));
  }
};
const fin = () => { guardar(); pintar(); };
function cobra(a, que, monto, fn) { const c = crea('div', 'nota-cobro', `<span>${que}</span><b>${din(monto)}</b><small>Te quedarían ${din(e.caja - monto)}</small>`); a.append(c, deslizar(e.caja < monto ? 'No te alcanza' : 'Desliza para pagar', () => { E.mover(e, que, -monto); a.innerHTML = ''; fn(); fin(); }, e.caja < monto)); }
const DICE = { tostadores: 'Prueba estos tres y dime.', estudio: 'Cuánto pagaría cada grupo', medios: '¡Tus anuncios pueden rendir más!', creadora: '¿Grabamos algo?', meridiano: 'Crédito, con cita', faro: '¡DINERO HOY!', hotel: 'Queremos 140 bolsas por semana' };
function telefono() {
  entrar('tel'); O.foco.meta = 0.9; O.foco.dist = 0.4; const q = $('equipo'); q.className = 'tel'; q.hidden = false; S.papel();
  const lista = () => { q.innerHTML = ''; const cab = crea('header', '', '<b>Mensajes</b>'); cab.append(boton('Guardar', salir)); q.append(cab); const l = crea('div', 'contactos'); Object.keys(HILOS).filter(k => k !== 'hotel' || e.hechos.hotel).forEach(k => { const [n, o] = VOCES[k], av = (e.hechos.avisos || {})[k]; l.append(boton(`<i data-k="${k}">${n[0]}</i><span><b>${n}</b> ${o === 'Compras' ? '' : o}<small>${DICE[k]}</small></span>${av ? '<em></em>' : ''}`, () => hilo(k))); }); q.append(l); };
  const hilo = k => { if (e.hechos.avisos) e.hechos.avisos[k] = 0; q.innerHTML = ''; const cab = crea('header'); cab.append(boton('‹', lista, 'atras'), crea('b', '', VOCES[k][0]), boton('Guardar', salir)); const z = crea('div', 'hilo'), a = crea('div', 'accion'); q.append(cab, z, a); HILOS[k](z, a); };
  lista();
}

/* ---------- Brújula, el programa de la empresa ---------- */
const correo = (de, t, c, accion) => e.correos.push({ s: e.semana, de, t, c, accion, leido: false });
const ACCIONES = { detalle: ['Mandar un detalle a tus clientes', 9000, () => { e.hechos.detalle = e.semana; e.marca += 5; }, 'Enviado. Esta semana se irá menos gente.'], repone: ['Reponer las bolsas y pedir perdón', 7000, () => { e.crisis = 0; e.marca += 3; }, 'Lo repusiste el mismo día. Tres personas borraron su queja.'] };
function barras(datos, f, alto = 120) {
  const m = Math.max(...datos.map(Math.abs), 1), hay = datos.some(v => v < 0), cero = hay ? alto * 0.55 : alto - 20, k = (hay ? alto * 0.4 : alto - 44) / m;
  return `<svg class="barras" viewBox="0 0 480 ${alto}" role="img" aria-label="${datos.map((v, i) => `Semana ${i + 1}: ${f(v)}`).join(', ')}"><line x1="0" x2="480" y1="${cero}" y2="${cero}" stroke="currentColor"/>${datos.map((v, i) => { const h = Math.max(1.5, Math.abs(v) * k), u = i === datos.length - 1; return `<rect x="${i * 60 + 6}" width="48" y="${v >= 0 ? cero - h : cero}" height="${h}" fill="${v >= 0 ? '#1d3fc4' : '#d4281f'}"><title>Semana ${i + 1}: ${f(v)}</title></rect>${u ? `<text x="${limita(i * 60 + 30, 46, 434)}" y="${v >= 0 ? cero - h - 7 : cero + h + 17}" text-anchor="middle" font-weight="700" font-size="17" fill="currentColor">${f(v)}</text>` : ''}`; }).join('')}</svg>`;
}
const HOJAS = {
  resumen: ['Resumen', z => {
    const h = e.historial.at(-1), v = E.evaluar(e);
    z.innerHTML = `<h2>${!h ? 'Aún no cierras tu primera semana' : v.prom >= META ? 'Ya ganas lo que pidió Ernesto' : h.ganancia > 0 ? 'Ya ganas, pero falta para la meta' : h.ganancia + h.anuncios > 0 ? 'Pierdes por invertir en crecer' : 'El negocio pierde incluso sin anuncios'}</h2><div class="cifras grande"><div><b class="${e.caja < 40000 ? 'rojo' : ''}">${din(e.caja)}</b>en caja</div><div><b>${E.total(e)}</b>clientes</div><div><b>${din(E.margen(e))}</b>deja cada bolsa</div></div>${h ? `<h3>Ganancia por semana <small>meta ${din(META)} en promedio</small></h3>${barras(e.historial.map(r => r.ganancia), din)}<h3>Clientes</h3>${barras(e.historial.map(r => r.clientes), String, 100)}<dl><dt>Traer un cliente cuesta <small>CAC</small></dt><dd>${h.cac ? din(h.cac) : 'sin anuncios'}</dd><dt>Un cliente deja en total <small>LTV</small></dt><dd>${din(h.ltv)}</dd><dt>Se van cada semana <small>churn</small></dt><dd>${pct(h.churn)}</dd></dl>` : '<p>Al apagar la luz el fin de semana verás aquí tus ganancias, cuánto cuesta traer un cliente y cuántos se van.</p>'}`;
  }],
  clientes: ['Clientes', z => { z.innerHTML = `<h2>${e.estudio ? 'Lo que dijo el estudio' : 'Esto es lo que suponemos'}</h2><div class="tabla"><table><tr><th>Grupo</th><th>Hoy</th><th>Alcanzables</th><th>Pagan hasta</th></tr>${Object.entries(SEGMENTOS).map(([k, s]) => `<tr><td>${s.n}</td><td>${e.clientes[k]}</td><td>${e.estudio ? e.gente[k].tope : 'sin dato'}</td><td>${e.estudio ? din(E.tope(e, k)) : `${din(s.wtp * 0.8)} a ${din(s.wtp * 1.25)}`}</td></tr>`).join('')}</table></div><p>${e.estudio ? 'El precio máximo cambia si mejoras el café o si un competidor baja los suyos.' : 'Pulso Investigación puede darte el dato. Está en tu teléfono.'}</p>`; }],
  campanas: ['Campañas', z => {
    z.innerHTML = '<h2>Publicidad de esta semana</h2>'; const tot = crea('p'), h = e.historial.at(-1);
    const pie = () => { const s = E.suma(e.gasto); tot.innerHTML = `Son <b>${din(s)}</b> por semana. Para recuperarlos necesitas vender <b>${Math.ceil(s / Math.max(1, E.margen(e)))}</b> bolsas más.${e.caja - s - E.FIJOS < 0 ? ` <b class="rojo">Ojo: si no vendes, no alcanza para la nómina de ${din(E.FIJOS)}.</b>` : ''}`; };
    Object.entries(CANALES).forEach(([k, c]) => { const g = h && h.porCanal[k] >= 1 && h.gasto[k] ? `la semana pasada: ${Math.round(h.porCanal[k])} clientes a ${din(h.gasto[k] / h.porCanal[k])}` : 'sin datos aún', f = crea('label', 'campo', `<span>${c.n}<small>${g}</small></span><input id="g-${k}" type="range" min="0" max="50000" step="1000" value="${e.gasto[k]}"><b>${din(e.gasto[k])}</b>`); f.children[1].oninput = ev => { e.gasto[k] = +ev.target.value; f.children[2].textContent = din(e.gasto[k]); S.rueda(); pie(); guardar(); }; z.append(f); });
    pie(); z.append(tot, crea('h3', '', 'Precio de la bolsa'));
    const p = crea('label', 'campo', `<span>A la venta<small>subirlo de golpe ahuyenta clientes</small></span><input id="precio" type="range" min="90" max="420" step="5" value="${e.precio}"><b>${din(e.precio)}</b>`); p.children[1].oninput = ev => { e.precio = +ev.target.value; p.children[2].textContent = din(e.precio); S.rueda(); pie(); guardar(); }; z.append(p);
    z.append(crea('h3', '', 'Probar dos mensajes'));
    if (e.prueba) { const r = e.prueba; z.append(crea('p', '', `${r.n} personas vieron cada uno. «${MENSAJES[r.a].n}» trajo <b>${r.ca}</b>; «${MENSAJES[r.b].n}», <b>${r.cb}</b>. ${r.claro ? `Gana «${MENSAJES[r.gana].n}»: una diferencia así casi nunca es suerte.` : 'La diferencia es tan chica que puede ser suerte. No decidas con esto.'}`)); }
    else if (!e.estrategia) z.append(crea('p', '', 'Primero define en junta a quién le vendes.'));
    else { const a = e.estrategia.msj; z.append(crea('p', '', `Muestra tu mensaje actual a la mitad y otro a la otra mitad. Que elijan ${SEGMENTOS[e.estrategia.seg].n.toLowerCase()}.`)); Object.keys(MENSAJES).filter(k => k !== a).forEach(b => z.append(deslizar(e.caja < 4000 ? 'No te alcanza' : `Contra «${MENSAJES[b].n}», $4,000`, () => { E.mover(e, 'Prueba de mensajes', -4000); e.prueba = E.probar(e, a, b, e.estrategia.seg); fin(); pagina(); }, e.caja < 4000))); }
  }],
  banco: ['Banco', z => {
    const deuda = e.prestamos.reduce((a, p) => a + p.saldo, 0);
    z.innerHTML = `<h2>${din(e.caja)} en la cuenta</h2>${e.porCobrar.length ? `<p>El hotel te debe ${din(e.porCobrar.reduce((a, p) => a + p.m, 0))}. Ya es venta, pero todavía no es dinero.</p>` : ''}${deuda ? `<p>Debes <b class="rojo">${din(deuda)}</b>.</p>` + e.prestamos.filter(p => p.resta).map(p => `<p>${p.banco}: ${p.resta} pagos de ${din(p.cuota)}.</p>`).join('') : '<p>No debes nada.</p>'}<div class="tabla mono"><table>${e.movimientos.map(m => `<tr><td>S${m.s} ${m.c}</td><td class="${m.m < 0 ? 'rojo' : ''}">${din(m.m)}</td></tr>`).join('')}</table></div>`;
  }],
  correo: ['Correo', z => { z.innerHTML = '<h2>Correo</h2>'; if (!e.correos.length) z.append(crea('p', '', 'Nada nuevo.')); [...e.correos].reverse().forEach(c => { c.leido = true; const f = crea('article', '', `<h3>${c.t}</h3><small>${c.de}, semana ${c.s}</small><p>${c.c}</p>`), a = c.accion && ACCIONES[c.accion]; if (c.hecho) f.append(crea('p', 'hecho', c.hecho)); else if (a && c.s === e.semana) f.append(deslizar(e.caja < a[1] ? 'No te alcanza' : `${a[0]}, ${din(a[1])}`, () => { E.mover(e, a[0], -a[1]); a[2](); c.hecho = a[3]; fin(); pagina(); }, e.caja < a[1])); z.append(f); }); pintar(); }],
  academia: ['Academia', z => { z.innerHTML = Libreta.pagina(e) + '<h3>Lecciones de la licenciatura</h3>' + LIC.niveles.filter(n => n.tipo !== 'jefe').map(n => `<details><summary>${n.t}</summary>${n.lec.map(l => `<p>${l}</p>`).join('')}</details>`).join(''); }]
};
function pagina() { const q = $('equipo'), l = q.querySelector('nav'), z = q.querySelector('.hoja'), n = e.correos.filter(c => !c.leido).length; l.innerHTML = ''; Object.entries(HOJAS).forEach(([k, [t]]) => l.append(boton(t + (k === 'correo' && n && hoja !== k ? ` <em>${n}</em>` : ''), () => { hoja = k; pagina(); }, k === hoja ? 'va' : ''))); z.innerHTML = ''; z.scrollTop = 0; HOJAS[hoja][1](z); }
async function computadora() {
  entrar('compu'); O.mirarA(V(-5.2, 1.15, -2.4), V(-4.43, 1.125, -2.4)); S.deja(); await espera(750); if (modo !== 'compu') return;
  const q = $('equipo'); q.className = 'compu'; q.hidden = false; q.innerHTML = ''; const c = crea('header', '', '<b>Brújula</b>'); c.append(boton('Levantarte', () => { if (e.hechos.bienvenida) e.hechos.compu = 1; salir(); })); q.append(c, crea('nav'), crea('div', 'hoja')); pagina();
}

/* ---------- apagar la luz: termina la semana ---------- */
function sucesos() {
  const av = e.hechos.avisos = e.hechos.avisos || {}; e.prueba = null;
  if (e.semana === 2) correo('Kenji, Diseño', 'Una apuesta', 'Rodrigo dice que el mensaje de precio siempre gana. Yo digo que depende del público. En <b>Campañas</b> puedes probar dos mensajes a la vez y salimos de dudas.');
  if (e.semana === 3) { e.rival = 3; correo('Rodrigo, Ventas', 'Grano Exprés bajó 20%', 'Desde hoy hay un café más barato que el nuestro, y la gente compara. Puedes bajar el precio en <b>Campañas</b>, consentir a los clientes que ya tienes o aguantar. Ojo: el rival puede bajar otra vez.', 'detalle'); }
  if (e.semana === 4) e.hechos.revision = 4;
  if (e.semana === 5) { if (e.hechos.contrato) correo('Marisa, Tostadores', 'Hubo helada', 'El café subió para todos. A ti te respeto el precio porque firmamos 8 semanas.'); else { e.costo += 10; e.hechos.helada = 1; correo('Marisa, Tostadores', 'Hubo helada', 'Se dañó la cosecha. Desde hoy cada bolsa te cuesta <b>$10 más</b>. Lo siento.'); av.tostadores = 1; } }
  if (e.semana === 6) { e.hechos.hotel = 1; av.hotel = 1; correo('Rodrigo, Ventas', '¡Un hotel!', 'Casa Limón quiere café para sus habitaciones. Te escribieron al teléfono. No regales el precio.'); }
  if (e.semana === 7) { e.crisis = 2; correo('Nat, creadora', 'Mira esto', e.calidad < 1 ? 'Un video de tu café <b>«sabe a cartón»</b> trae 200 mil vistas. Y con el café que compras, le creen.' : 'A alguien le llegó una bolsa abierta y su video trae 200 mil vistas. Fue un solo pedido, pero nadie ha contestado.', 'repone'); }
  if (e.semana === 8) correo('Amara, Finanzas', 'Última semana', `Ernesto promedia las semanas 6, 7 y 8. Llevas ${e.historial.slice(-2).map(r => din(r.ganancia)).join(' y ')}.`);
}
function comentarios(r) {
  const n = [], st = e.estrategia, ef = st && MENSAJES[st.msj].ef[st.seg], buen = Object.keys(CANALES).filter(k => r.gasto[k] > 0 && r.porCanal[k] >= 1).sort((a, b) => r.gasto[a] / r.porCanal[a] - r.gasto[b] / r.porCanal[b]);
  if (!st) n.push(['Kenji', 'Sin público ni mensaje, el anuncio le habla a nadie.']); else if (ef < 0.7) n.push(['Kenji', 'Ese mensaje no es lo que mueve a este público.']);
  if (r.margen < 40) n.push(['Amara', `Cada bolsa deja ${din(r.margen)}. Así no hay volumen que alcance.`]);
  if (r.cac && r.cac > r.ltv / 2.5) n.push(['Inés', `Traer a alguien cuesta ${din(r.cac)} y deja ${din(r.ltv)}. Muy justo.`]);
  if (r.churn > 0.1) n.push(['Rodrigo', `Se nos fueron ${r.bajas}. Eso duele más que no crecer.`]);
  if (r.hotel) n.push(['Amara', 'Lo del hotel ya es venta, pero el dinero llega en dos semanas.']);
  if (r.pagos) n.push(['Amara', `De los ${din(r.pagos)} al banco, ${din(r.intereses)} son intereses. Lo demás baja la deuda.`]);
  if (buen.length > 1) n.push(['Inés', `El cliente más barato vino de ${CANALES[buen[0]].n.toLowerCase()}. El más caro, de ${CANALES[buen.at(-1)].n.toLowerCase()}.`]);
  if (r.ganancia > 0) n.push(['Ernesto', 'Así sí.']);
  return n.slice(0, 3);
}
let apaga = 0, apagando = false;
async function cerrar() {
  apagando = false; entrar('cierre'); S.luz(); const reto = e.reto || Retos.nuevo(e), crisis = e.crisis, r = E.cerrarSemana(e), bien = Retos.logrado(reto, r, e, crisis); if (bien) { e.hechos.sellos = (e.hechos.sellos || 0) + 1; e.marca = Math.min(100, e.marca + 4); } if (e.hechos.cita === 'espera') delete e.hechos.cita; const nueva = !e.fin && ganar(e, r); if (!e.fin) sucesos(); e.hora = 0; guardar();
  await fundido(() => { acomodar(); O.jugador.toma = null; Object.assign(O.jugador, { x: 0.6, z: 3.3, giro: 0.5, alza: 0 }); }, async m => { await ticket(m, r, comentarios(r), { bien, t: Retos.texto(reto), sellos: e.hechos.sellos || 0, pista: e.fin ? '' : Retos.PISTA[e.semana] }, e.fin ? 'Llevárselo a Ernesto' : 'Arrancar el ticket'); ambiente(true); O.dia(1); apaga = 0; acomodarMejoras(e); });
  if (e.fin) return final(); salir(); if (sinLeer()) S.vibra(); manana(nueva);
}
async function final() {
  entrar('final'); const p = O.gente.ernesto; O.poner(p, 0.6, 0.4, 0, false); p.mirar = true; O.ir(p, { x: 0.6, z: 1.5, g: 0 }); O.camara.position.set(0.6, 1.64, 3); await espera(1500); encuadre(p); const v = E.evaluar(e), r = e.historial.at(-1);
  if (e.fin === 'logro') { await di('ernesto', `${din(v.prom)} por semana, y los clientes se quedan. Construiste un negocio, no una campaña.`); await di('ernesto', `Lo hiciste con ${SEGMENTOS[e.estrategia.seg].n.toLowerCase()}. Con otro público habría sido [[otra empresa::Otro café, otro precio, otro canal y otro mensaje. Por eso se elige primero a quién le vendes.]].`); }
  else if (e.fin === 'quiebra') await di('ernesto', `Nos quedamos sin efectivo en la semana ${r.semana}. No se quiebra por perder; se quiebra por [[quedarse sin caja::Puedes tener ventas y aun así no poder pagar la nómina el viernes.]] antes de corregir.`);
  else await di('ernesto', v.prom < META ? `Promediaste ${din(v.prom)} y pedí ${din(META)}. Seguimos de pie, pero no es negocio.` : `El número sale, pero pasaste de ${v.antes} a ${v.ahora} clientes. Eso es exprimir la empresa, no dirigirla.`);
  if (e.hechos.sellos) await di('ernesto', `Y cumpliste ${e.hechos.sellos} de ${e.historial.length} retos.`);
  const n = comentarios(r)[0]; if (e.fin !== 'logro' && n) await di('ernesto', `${n[0]} lo dijo bien: «${n[1]}» Empieza otra vez. La gente y los precios no serán los mismos.`, '@otravez');
  e = E.nuevo(); e.hechos.bienvenida = 1; arrancar();
}

/* ---------- quién está dónde ---------- */
const AGUA = { 2: 0.85, 5: 1, 7: 0.75 }, casa = id => { const i = EQUIPO.indexOf(id), q = O.PUESTOS[i]; return i < 0 ? { x: -2.6, z: -0.9, g: 0.35 } : { x: q.x, z: q.z, g: q.s > 0 ? 0 : Math.PI, s: true }; };
const ambiente = ya => O.ponerHora(e.hora || 0, AGUA[e.semana] || 0, ya), pasaHora = h => { e.hora = Math.min(0.84, (e.hora || 0) + h); };
function mira(p) { const c = O.camara.position; p.volteo = Math.atan2(c.x - p.cont.position.x, c.z - p.cont.position.z); }
// si se movieron de su lugar, regresan caminando
function vuelven() { [...EQUIPO, 'ernesto'].forEach((id, i) => { const p = O.gente[id], d = casa(id); if (p.fase2 || p.viene || Math.hypot(p.cont.position.x - d.x, p.cont.position.z - d.z) < 0.15 && !!d.s === !!p.sentado) return; setTimeout(() => { if (modo !== 'junta' && modo !== 'cierre' && modo !== 'final' && !(modo === 'charla' && p.volteo !== undefined) && !p.fase2) O.ir(p, d); }, 400 + i * 650); }); }
async function llegaHelena() { const p = O.gente.helena; p.mirar = undefined; O.abrirPuerta(true); O.entrarPor(p, 0.95, 6.7, { ...O.VISITA }).then(si => si && modo === 'andar' && comenta('helena', 'Buenas tardes. Vengo de Banco Meridiano.', '@hola')); await espera(3800); O.abrirPuerta(false); }
async function seVa(p) { p.volteo = undefined; await espera(700); const si = O.ir(p, { x: 0.95, z: 4.7, g: 0, fuera: 6.9 }); const t = setInterval(() => { if (!p.fase2) clearInterval(t); else if (p.cont.position.z > 2.9) { O.abrirPuerta(true); clearInterval(t); } }, 150); if (await si) O.quitar(p); O.abrirPuerta(false); }
// Ernesto viene a buscarte. La primera vez empieza a hablar en cuanto llega.
async function vieneErnesto(primera) {
  const p = O.gente.ernesto, sem = e.semana; p.viene = true; let si = false; for (let k = 0; k < 4 && modo === 'andar' && !si; k++) { const l = O.junto(p, 1.35); si = await O.ir(p, l, 1.2); if (Math.hypot(p.cont.position.x - O.jugador.x, p.cont.position.z - O.jugador.z) > 2.3) si = false; } p.viene = false;
  if (!si || modo !== 'andar' || e.semana !== sem) return; if (primera && !e.hechos.bienvenida) hablarCon('ernesto'); else if (!primera) comenta('ernesto', 'Te estaba buscando.', '@hola3');
}
async function manana(nueva) {
  const sem = e.semana, sigue = () => modo === 'andar' && e.semana === sem; await espera(1500); if (sigue() && AGUA[sem]) { await comenta('rodrigo', '¡Cómo llueve!', '@llueve'); }
  if (nueva && sigue()) await comenta(nueva.quien, nueva.t); if (e.hechos.revision === sem && sigue()) vieneErnesto(false);
}
// vida propia: de vez en cuando alguien se levanta por café, voltea o piensa
let proximo = 14;
function vidaPropia(dt) {
  if (modo !== 'andar' || (proximo -= dt) > 0) return; proximo = 9 + Math.random() * 12; const id = EQUIPO[Math.floor(Math.random() * 4)], p = O.gente[id]; if (p.fase2 || !p.sentado || p.hablando || EQUIPO.some(x => O.gente[x].fase2)) return;
  if (Math.random() < 0.45) { const s = e.semana; O.ir(p, { x: -1.7, z: 4.12, g: 0 }).then(async si => { if (!si) return; O.taza(p, true); O.hacer(p, 'bebe'); await espera(9000); O.taza(p, false); if (!p.fase2 && p.actual === 'bebe' && e.semana === s && modo !== 'junta') O.ir(p, casa(id)); }); }
  else { const q = Math.random() < 0.5 ? 'alrededor' : 'piensa'; O.hacer(p, q); setTimeout(() => { if (p.actual === q && !p.fase2) O.hacer(p, 'sentado'); }, 5500); }
}
function acomodar() { const G = O.gente; ['ines', 'kenji', 'rodrigo', 'amara'].forEach((id, i) => { const q = O.PUESTOS[i]; G[id].mirar = undefined; O.poner(G[id], q.x, q.z, q.s > 0 ? 0 : Math.PI, true); }); G.ernesto.mirar = undefined; for (const p of Object.values(G)) { p.volteo = undefined; p.objetivo = null; p.viene = false; O.taza(p, false); } const c = casa('ernesto'); if (e.hechos.bienvenida) O.poner(G.ernesto, c.x, c.z, c.g, false); else O.poner(G.ernesto, -1.2, -3.6, Math.PI - 0.3, false); O.abrirPuerta(false); if (e.hechos.cita === 'espera') O.poner(G.helena, O.VISITA.x, O.VISITA.z, O.VISITA.g, false); else O.quitar(G.helena); }
async function fundido(cambio, pantalla) { const v = $('velo'); v.className = ''; v.innerHTML = '<div></div>'; await espera(520); cambio(); if (pantalla) await pantalla(v.firstChild); else await espera(220); v.className = 'nada'; }
function arrancar() { ambiente(true); O.dia(1); acomodar(); acomodarMejoras(e); Object.assign(O.jugador, { x: -1.6, z: 1.6, giro: 0.38, alza: -0.03, toma: null }); $('velo').className = 'nada'; salir(); if (!e.hechos.bienvenida) setTimeout(() => { if (modo === 'andar' && !e.hechos.bienvenida) vieneErnesto(true); }, 1300); }

/* ---------- controles ---------- */
let ancho = 1, alto = 1, enMira = null;
function medir() { vista.girado = O.tactil && innerHeight > innerWidth; raiz.classList.toggle('girado', vista.girado); ancho = raiz.clientWidth; alto = raiz.clientHeight; O.medir(ancho, alto); }
const teclas = {}, dedos = new Map(), lz = $('lienzo'), ndc = p => new O.T.Vector2(p[0] / ancho * 2 - 1, 1 - p[1] / alto * 2);
const soltarTodo = () => { dedos.clear(); for (const k in teclas) teclas[k] = false; $('joy').hidden = true; O.mando.x = O.mando.z = 0; apagando = false; };
function presiona() { despertar(); if (modo !== 'andar' || !enMira) return; if (enMira.persona) return hablarCon(enMira.id); if (enMira.id === 'puerta') { if (e.hechos.bienvenida) apagando = true; else hablarCon('ernesto'); return; } const f = { compu: computadora, tel: telefono, junta }[enMira.id]; if (enMira.id !== 'tel') return f(); const o = enMira.p; toma = O.camara.position.clone().lerp(o, Math.min(1, 0.62 / O.camara.position.distanceTo(o))); entrar('toma'); espera(430).then(() => { toma = null; f(); }); }
const girar = (dx, dy, k) => { O.jugador.giro -= dx * k; O.jugador.alza = limita(O.jugador.alza - dy * k, -1.2, 1.1); };
lz.addEventListener('pointerdown', ev => {
  const p = punto(ev); despertar(); if (modo === 'junta') { lz.setPointerCapture(ev.pointerId); return Mesa.baja(ndc(p), p); } if (modo !== 'andar') return;
  if (ev.pointerType === 'mouse' && document.pointerLockElement === lz) return presiona();
  lz.setPointerCapture(ev.pointerId); const [x, y] = p, joy = ev.pointerType !== 'mouse' && x < ancho * 0.42 && ![...dedos.values()].some(d => d.joy); dedos.set(ev.pointerId, { x, y, x0: x, y0: y, joy });
  if (joy) { $('joy').hidden = false; Object.assign($('joy').style, { left: x + 'px', top: y + 'px' }); }
});
lz.addEventListener('pointermove', ev => {
  if (modo === 'junta') { const p = punto(ev); return Mesa.mueve(ndc(p), p); } if (modo !== 'andar') return; if (document.pointerLockElement === lz) return girar(ev.movementX, ev.movementY, 0.0022);
  const d = dedos.get(ev.pointerId); if (!d) return; const [x, y] = punto(ev);
  if (d.joy) { let a = (x - d.x0) / 45, b = (y - d.y0) / 45; const l = Math.hypot(a, b); if (l > 1) { a /= l; b /= l; } d.a = a; d.b = b; $('joy').firstElementChild.style.transform = `translate(${a * 34}px,${b * 34}px)`; } else girar(x - d.x, y - d.y, 0.0052);
  d.x = x; d.y = y;
});
const fuera = ev => { apagando = false; if (modo === 'junta') return Mesa.sube(); const d = dedos.get(ev.pointerId); dedos.delete(ev.pointerId); if (d?.joy) { $('joy').hidden = true; $('joy').firstElementChild.style.transform = ''; } };
lz.addEventListener('pointerup', fuera); lz.addEventListener('pointercancel', fuera);
lz.addEventListener('click', () => { if (modo !== 'andar' || O.tactil || document.pointerLockElement === lz) return; try { const p = lz.requestPointerLock(); if (p?.catch) p.catch(() => {}); } catch (x) {} });
$('usar').addEventListener('pointerdown', ev => { ev.preventDefault(); if (enMira?.id === 'puerta') { try { $('usar').setPointerCapture(ev.pointerId); } catch (x) {} presiona(); } });
$('usar').addEventListener('pointerup', () => { apagando = false; }); $('usar').addEventListener('pointercancel', () => { apagando = false; });
$('usar').addEventListener('click', () => { if (enMira?.id !== 'puerta') presiona(); });
addEventListener('keydown', ev => {
  if (/^(Arrow|Space)/.test(ev.code) && modo === 'andar') ev.preventDefault(); teclas[ev.code] = true; if (ev.repeat && modo !== 'junta') return;
  if (modo === 'junta' && !avanza) { const n = { Digit1: 0, Digit2: 1, Digit3: 2 }[ev.code]; if (n !== undefined) Mesa.ver(n); if (ev.code === 'ArrowLeft') Mesa.gira(-1); if (ev.code === 'ArrowRight') Mesa.gira(1); if (ev.code === 'Enter' && ev.target.tagName !== 'BUTTON') Mesa.ponLeida(); if (ev.code === 'Escape') Mesa.dejaLeida(); return; }
  if (ev.target.tagName === 'MARK' && ev.code === 'Enter') return ev.target.click();
  if (avanza && /^(Space|Enter|KeyE)$/.test(ev.code)) { ev.preventDefault(); return avanza(); }
  if (ev.code === 'Escape' && !$('ajustes').hidden) return cerrarAjustes(); if (ev.code === 'KeyM') abrirAjustes();
  if (ev.code === 'KeyE') presiona(); if (ev.code === 'Escape' && (modo === 'compu' || modo === 'tel') && !$('equipo').hidden) salir();
});
addEventListener('keyup', ev => { teclas[ev.code] = false; if (ev.code === 'KeyE') apagando = false; });
addEventListener('blur', soltarTodo); addEventListener('resize', medir);

let toma = null, salto = 0, previo = 0, n = 0, pie = 0;
function cuadro(ms) {
  requestAnimationFrame(cuadro); const real = Math.min(0.4, (ms - previo) / 1000 || 0), dt = Math.min(0.05, real); previo = ms; const j = [...dedos.values()].find(d => d.joy && d.a !== undefined);
  O.mando.x = (teclas.KeyD || teclas.ArrowRight ? 1 : 0) - (teclas.KeyA || teclas.ArrowLeft ? 1 : 0) + (j ? j.a : 0); O.mando.z = (teclas.KeyS || teclas.ArrowDown ? 1 : 0) - (teclas.KeyW || teclas.ArrowUp ? 1 : 0) + (j ? j.b : 0);
  if (modo === 'andar') { const a = apaga; apaga = limita(apaga + (apagando ? real / 1.5 : -real * 2), 0, 1); if (apaga !== a) { O.dia(1 - 0.96 * apaga); $('usar').style.setProperty('--p', apaga); } if (apaga >= 1) cerrar(); }
  Mesa.paso(dt);
  const ag = modo === 'junta' ? Mesa.agarre() : null;
  if (__prueba.fija) ; else if (ag) Manos.alcanza(ag, 0.5); else if (apagando) Manos.alcanza(V(1.72, 1.2, 4.9).lerp(O.camara.localToWorld(V(0.05, -0.12, -0.5)), 0.86), 0.25); else if (toma) Manos.alcanza(toma, 0.35); else Manos.baja();
  Manos.pasoManos(dt); vidaPropia(real); medirRitmo(ms);
  if (modo === 'andar') { const h = e.hora || 0; if (h < 0.84) { e.hora = Math.min(0.84, h + real * 0.0011); if (Math.floor(h * 100) !== Math.floor(e.hora * 100)) ambiente(); } }
  // la oficina no se redibuja si está tapada, y va despacio detrás del teléfono o el contrato
  const tapada = (modo === 'compu' && !$('equipo').hidden) || !!document.querySelector('.rollo'), detras = !$('mano').hidden || (modo === 'tel' && !$('equipo').hidden);
  if (!tapada && !(detras && ++salto % 12)) O.paso(detras ? Math.min(0.2, dt * 12) : dt, ms / 1000);
   if (Math.floor(O.jugador.paso / Math.PI) !== pie) { pie = Math.floor(O.jugador.paso / Math.PI); if (modo === 'andar') S.paso(); }
  if (modo === 'andar' && n++ % 5 === 0) { const a = enMira; enMira = O.enfrente(); $('usar').hidden = !enMira; if (enMira && enMira.id !== a?.id) $('usar').innerHTML = `${O.tactil ? '' : '<kbd>E</kbd>'}${enMira.t}`; }
}
window.__prueba = { Manos, O, E, Mesa, get e() { return e; }, set e(v) { e = v; }, get modo() { return modo; }, junta, computadora, telefono, cerrar, hablarCon, salir, pintar, acomodar, arrancar, sucesos, pasaHora, ambiente, ganar, acomodarMejoras, llegaHelena, manana };

Libreta.iniciar(() => e);
$('son').onclick = () => { abrirAjustes(); $('son').blur(); };
const voces = cargarVoces();

(async () => {
  try {
    const foto = k => new Promise((si, no) => { const i = new Image(); i.onload = () => { fotos[k] = i; si(); }; i.onerror = no; i.src = `escena/cliente_${k}.webp`; });
    await Promise.all([O.iniciar(lz, f => { $('carga').style.setProperty('--p', f); }), ...['est', 'ofi', 'con'].map(foto)]);
    await voces; medir(); Manos.hacerManos(O.gente.rodrigo); acomodar(); O.poner(O.gente.ernesto, -2.6, -0.9, 0.35, false); pintar(); Object.assign(O.jugador, { x: -1.6, z: 1.6, giro: 0.38 }); requestAnimationFrame(cuadro);
    const viejo = leer(); $('carga').hidden = true; O.jugador.bloqueado = true; $('velo').className = 'vista'; $('como').textContent = O.tactil ? 'Camina con el pulgar izquierdo y mira con el derecho.' : 'Camina con WASD, mira con el ratón y usa las cosas con E.';
    if (viejo && !viejo.fin && viejo.hechos.bienvenida) $('menu').append(boton(`Seguir en la semana ${viejo.semana}`, () => { despertar(); e = viejo; arrancar(); }, 'tinta'));
    $('menu').append(boton('Primer día de trabajo', () => { despertar(); e = E.nuevo(); arrancar(); }, $('menu').children.length ? '' : 'tinta'));
  } catch (x) { console.error(x); $('como').textContent = 'No se pudo abrir la oficina. Revisa tu conexión y recarga.'; }
})();
