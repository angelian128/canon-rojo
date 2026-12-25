import * as O from './oficina.js';
import * as S from './simulacion.js';
const { SEGMENTOS, MENSAJES, CANALES } = S;
const $ = id => document.getElementById(id), raiz = $('raiz');
const din = x => (x < 0 ? '-$' : '$') + Math.abs(Math.round(x)).toLocaleString('es-MX');
const pct = x => (x * 100).toFixed(1) + '%';
const V = (x, y, z) => new O.T.Vector3(x, y, z);
const CLAVE = 'mercadia-oficina-v1';
let e = S.nuevo(), modo = 'menu', vista = 'resumen';
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch (x) {} };
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch (x) { return null; } };
function crea(tag, clase, html) { const n = document.createElement(tag); if (clase) n.className = clase; if (html !== undefined) n.innerHTML = html; return n; }
function boton(html, fn, clase) { const b = crea('button', clase, html); b.type = 'button'; b.onclick = fn; return b; }

/* ---------- barra y objetivo ---------- */
function objetivo() {
  if (e.fin) return 'Etapa terminada';
  if (!e.hechos.bienvenida) return 'Habla con Ernesto, tu socio';
  if (!e.hechos.compu) return 'Revisa la computadora de tu escritorio';
  if (!e.estrategia) return 'Convoca una junta en la sala de vidrio';
  if (e.hechos.cita === 'espera') return 'Helena, del banco, te espera junto al sillón';
  if (e.correos.some(c => !c.leido)) return 'Tienes correos sin leer';
  return 'Ajusta campañas y cierra la semana en la puerta';
}
function pintar() {
  $('b-sem').textContent = `Semana ${Math.min(e.semana, S.SEMANAS)}/${S.SEMANAS}`;
  $('b-caja').textContent = din(e.caja);
  $('b-cli').textContent = `${S.total(e)} clientes`;
  $('objetivo').textContent = objetivo();
  monitorVivo();
}
function monitorVivo() {
  const { ctx: x, tx } = O.pantalla;
  x.fillStyle = '#10201d'; x.fillRect(0, 0, 768, 432);
  x.fillStyle = '#e0935a'; x.font = '700 30px Segoe UI,system-ui'; x.fillText('Brújula', 34, 52);
  [['Caja', din(e.caja)], ['Clientes', S.total(e)], ['Precio', din(e.precio)]].forEach(([a, b], i) => { x.fillStyle = '#9db5ae'; x.font = '20px system-ui'; x.fillText(a, 34 + i * 240, 108); x.fillStyle = '#eef2ee'; x.font = '700 38px system-ui'; x.fillText(b, 34 + i * 240, 150); });
  const d = [150, ...e.historial.map(h => h.clientes)], m = Math.max(...d, 300);
  x.strokeStyle = '#6fcfa8'; x.lineWidth = 6; x.beginPath(); d.forEach((v, i) => x.lineTo(40 + i * 86, 400 - v / m * 200)); x.stroke();
  x.fillStyle = '#6fcfa8'; d.forEach((v, i) => { x.beginPath(); x.arc(40 + i * 86, 400 - v / m * 200, 7, 0, 7); x.fill(); });
  tx.needsUpdate = true;
}

/* ---------- conversaciones ---------- */
function callar() { Object.values(O.gente).forEach(p => { p.hablando = false; if (/habla|escucha/.test(p.actual)) O.hacer(p, p.sentado ? 'sentado' : 'parado'); }); }
function decir(quien, texto, ops) {
  const c = $('charla'), p = O.gente[quien], f = O.FICHAS[quien];
  callar();
  if (p && p.cont.visible && !TELEFONO) { p.hablando = true; if (!p.sentado) O.hacer(p, Math.random() < 0.5 ? 'habla1' : 'habla2'); else if (Math.random() < 0.4) O.hacer(p, 'piensa'); setTimeout(() => p.hablando = false, Math.min(9000, texto.length * 55)); }
  c.innerHTML = '';
  const n = f || VOCES[quien] || { n: quien, rol: '' };
  c.append(crea('div', 'quien', `${n.n}<small>${n.rol}</small>`), crea('p', '', texto));
  const z = crea('div', 'ops' + (ops.length > 2 ? ' dos' : ''));
  ops.forEach(([t, fn, d, no]) => { const b = boton(t + (d ? `<small>${d}</small>` : ''), fn, ops.length === 1 ? 'fuerte' : ''); b.disabled = !!no; z.append(b); });
  c.append(z); c.hidden = false; c.scrollTop = 0;
}
const linea = (quien, texto, b = 'Continuar') => new Promise(r => decir(quien, texto, [[b, () => r()]]));
const elegir = (quien, texto, ops) => new Promise(r => decir(quien, texto, ops.map(([t, v, d, no]) => [t, () => r(v), d, no])));
let TELEFONO = false;
const VOCES = {
  tostadores: { n: 'Marisa', rol: 'Tostadores del Valle' }, medios: { n: 'Bruno', rol: 'Agencia Altavoz' }, estudio: { n: 'Sofía', rol: 'Pulso Investigación' }, faro: { n: 'Iván', rol: 'Banco Faro' }, meridiano: { n: 'Helena', rol: 'Banco Meridiano' }, creadora: { n: 'Nat', rol: 'Creadora de contenido' }
};
function entrar(m) { modo = m; O.jugador.bloqueado = true; soltarTodo(); if (document.pointerLockElement) document.exitPointerLock(); $('usar').hidden = $('mira').hidden = $('objetivo').hidden = true; }
function salir() { modo = 'andar'; O.jugador.bloqueado = false; O.jugador.toma = null; callar(); $('charla').hidden = $('equipo').hidden = true; $('mira').hidden = $('objetivo').hidden = false; guardar(); pintar(); }
function encuadre(p) { const r = O.rostro(p), g = p.cont.rotation.y, q = Math.atan2(O.camara.position.x - r.x, O.camara.position.z - r.z) - g, rel = Math.atan2(Math.sin(q), Math.cos(q)), a = g + Math.max(-0.75, Math.min(0.75, rel)), d = 1.25; O.mirarA(V(r.x + Math.sin(a) * d, r.y + 0.02, r.z + Math.cos(a) * d), V(r.x, r.y - 0.16, r.z)); }

async function hablarCon(id) {
  entrar('charla');
  encuadre(O.gente[id]);
  if (id === 'ernesto') await ernesto();
  else if (id === 'helena') await helena();
  else await consejo(id);
  salir();
}
async function ernesto() {
  if (!e.hechos.bienvenida) {
    await linea('ernesto', 'Por fin. Pasa, esta oficina ya es tuya. Yo puse el dinero de Café Sereno; tú vas a dirigir el marketing.');
    await linea('ernesto', `Vendemos bolsas de café por suscripción semanal. Hoy tenemos ${S.total(e)} clientes y estamos perdiendo dinero cada semana.`);
    await linea('ernesto', `Te doy ${S.SEMANAS} semanas. Quiero <b>${S.META} clientes</b> y que la última semana cierre <b>con ganancia</b>. Clientes que nos cuestan dinero no me sirven.`);
    const r = await elegir('ernesto', '¿Cómo piensas empezar?', [['Primero quiero ver los datos.', 1], ['Primero quiero escuchar al equipo.', 2], ['Quiero gastar fuerte en publicidad ya.', 3]]);
    await linea('ernesto', r === 1 ? 'Eso esperaba oír. Tu computadora tiene todo: caja, clientes y campañas.' : r === 2 ? 'Bien. Solo no olvides que cada quien defiende lo suyo. Contrasta con los datos de tu computadora.' : 'Cuidado. Gastar antes de saber a quién le vendes es la forma más rápida de quebrar. Mira tu computadora primero.');
    e.hechos.bienvenida = 1;
    e.correos.push({ s: 1, de: 'Inés, Análisis', t: 'Lo que sabemos y lo que no', c: 'Tenemos tres tipos de cliente, pero solo estimaciones de cuánto pagarían. Si quieres certeza, <b>Pulso Investigación</b> hace estudios de mercado. Está en tus contactos del teléfono.' });
  } else {
    const h = e.historial.at(-1);
    await linea('ernesto', !h ? 'Las decisiones se toman en la sala de juntas. Aquí ando si me necesitas.' : h.ganancia > 0 ? `La semana pasada ganamos ${din(h.ganancia)}. Me gusta. ¿Se sostiene si dejas de gastar en anuncios?` : `Perdimos ${din(-h.ganancia)} la semana pasada. Perder al crecer se vale un rato, si cada cliente deja más de lo que cuesta traerlo.`);
  }
}
async function consejo(id) {
  const h = e.historial.at(-1), st = e.estrategia;
  const t = {
    ines: !e.estudio ? 'Trabajo con estimaciones. Un estudio nos diría cuánto pagaría de verdad cada grupo.' : h && h.cac ? `Traer un cliente nos costó ${din(h.cac)} y deja unos ${din(h.ltv)} mientras se queda. ${h.ltv > h.cac * 3 ? 'Es una relación sana.' : 'Está muy justo: revisa canal o precio.'}` : 'Con el estudio ya puedes elegir con datos.',
    kenji: !st ? 'Sin saber a quién le hablamos, solo puedo hacer cosas bonitas. Convoca la junta.' : MENSAJES[st.msj].para === st.seg ? 'El mensaje y el público encajan. Se nota en las respuestas.' : `Algo no cuadra: «${MENSAJES[st.msj].n}» no es lo que mueve a ${SEGMENTOS[st.seg].n.toLowerCase()}.`,
    rodrigo: h ? `Se fueron ${h.bajas} clientes la semana pasada (${pct(h.churn)}). ${e.calidad > 1 ? 'Con el café nuevo se quejan menos.' : 'Muchos dicen que el café es irregular. Habla con el proveedor.'}` : 'Dame un precio claro y salgo a vender. Pero que no sea el más caro del mercado.',
    amara: `Cada semana pagamos ${din(S.FIJOS)} fijos y cada bolsa deja ${din(e.precio - e.costo - S.ENVIO)}. Sin contar publicidad, necesitamos ${Math.ceil(S.FIJOS / Math.max(1, e.precio - e.costo - S.ENVIO))} clientes solo para no perder.`
  }[id];
  await linea(id, t, 'Gracias');
}

/* ---------- banco en persona ---------- */
async function helena() {
  await linea('helena', 'Mucho gusto. Revisé sus números. Un banco no presta por entusiasmo: presta por capacidad de pago.');
  const costo = m => S.costoCredito(m, 0.015, 10, m * 0.02);
  const m = await elegir('helena', 'Le ofrezco 1.5% semanal a 10 semanas, con 2% de comisión. ¿Cuánto necesita?', [100000, 200000].map(x => [din(x), x, `Costo total del crédito: ${din(costo(x))}`]).concat([['Por ahora no', 0]]));
  if (!m) { await linea('helena', 'Prudente. Endeudarse sin un plan sale caro. Me llama cuando quiera.'); }
  else {
    const ok = await elegir('helena', `La cuota sería de ${din(m * 0.015 / (1 - Math.pow(1.015, -10)))} cada semana, venda o no venda. ¿Para qué lo quiere?`, [['Para invertir donde ya sé que cada cliente deja más de lo que cuesta', 1], ['Para cubrir las pérdidas de cada semana', 0]]);
    if (ok || e.historial.length === 0) { S.prestamo(e, 'Meridiano', m, 0.015, 10, m * 0.02); await linea('helena', ok ? 'Es la respuesta correcta. Firmado; el dinero ya está en su cuenta.' : 'Eso me preocupa, pero apenas empiezan. Firmado. Cuide ese dinero.'); }
    else await linea('helena', 'Entonces el crédito solo retrasa el problema. Arregle primero el margen y volvemos a hablar.');
  }
  e.hechos.cita = 'lista'; O.quitar(O.gente.helena);
}

/* ---------- junta de estrategia ---------- */
async function junta() {
  entrar('junta');
  if (!e.hechos.bienvenida) { await linea('Pendiente', 'Antes de reunir al equipo, habla con Ernesto. Está junto a tu escritorio.', 'Entendido'); return salir(); }
  if (e.juntaSemana === e.semana) { await linea('amara', 'Ya definimos el rumbo esta semana. Veamos resultados antes de cambiarlo otra vez.', 'De acuerdo'); return salir(); }
  await fundido(() => {
    ['ines', 'kenji', 'rodrigo', 'amara'].forEach((id, i) => { const s = O.SILLAS[i]; O.poner(O.gente[id], s.x, s.z, s.g, true); O.gente[id].mirar = true; });
    O.mirarA(O.CABECERA.clone(), V(4.6, 1.12, -2)); O.camara.position.copy(O.CABECERA); O.camara.lookAt(4.6, 1.12, -2);
  });
  const ve = id => { const r = O.rostro(O.gente[id]); O.mirarA(V(r.x - 1.05, 1.27, -2), V(r.x, r.y - 0.12, r.z)); };
  const di = async (id, t) => { ve(id); await linea(id, t); };
  const todos = () => O.mirarA(O.CABECERA.clone(), V(4.6, 1.12, -2));
  const dato = s => e.estudio ? `Pagan hasta ${din(SEGMENTOS[s].wtp)} aprox.` : 'Precio máximo sin confirmar.';
  const h = e.historial.at(-1);
  if (h) await di('ines', `Resumen: ${h.altas} clientes nuevos, ${h.bajas} se fueron. ${h.cac ? `Cada nuevo nos costó ${din(h.cac)}.` : 'No gastamos en publicidad.'}`);
  await di('rodrigo', 'Yo iría por estudiantes. Son muchísimos y compran rápido.');
  await di('amara', 'Son muchos, pero pagan poco. Cada bolsa cuesta ' + din(e.costo + S.ENVIO) + ' entre café y envío. Volumen sin margen no paga la nómina.');
  await di('ines', e.estudio ? `Con el estudio: estudiantes pagan ${din(150)}, oficina ${din(225)} y conocedores ${din(330)}. Conocedores hay pocos: unos ${SEGMENTOS.con.tope} alcanzables.` : 'No tengo el dato firme. Mi estimación es que la gente de oficina equilibra tamaño y precio, pero es eso: una estimación.');
  todos();
  const seg = await elegir('ines', '¿A quién le vendemos? Elegir uno es renunciar a hablarles a todos.', Object.entries(SEGMENTOS).map(([k, s]) => [s.n, k, `${s.pista} ${dato(k)}`]));
  await di('kenji', { est: 'Para estudiantes, el precio manda. Pero tengo tres ideas.', ofi: 'La gente de oficina no quiere pensar en café: quiere que no falte. Tengo tres ideas.', con: 'Los conocedores leen la etiqueta completa. Tengo tres ideas.' }[seg]);
  await di('rodrigo', 'A mí me gusta la del precio. Siempre vende.');
  todos();
  const msj = await elegir('kenji', '¿Cuál es nuestro mensaje?', Object.entries(MENSAJES).map(([k, m]) => [`«${m.n}»`, k]));
  await di('amara', `Falta el precio. Hoy es ${din(e.precio)}. Más barato trae gente; más caro deja margen por bolsa.`);
  todos();
  const w = SEGMENTOS[seg].wtp, ops = [0.8, 0.92, 1.08, 1.3].map(k => Math.round(w * k / 5) * 5);
  const precio = await elegir('amara', '¿A cuánto vendemos la bolsa?', ops.map(p => { const g = p - e.costo - S.ENVIO; return [din(p), p, g > 0 ? `Deja ${din(g)} por bolsa. Equilibrio: ${Math.ceil(S.FIJOS / g)} clientes, sin publicidad` : `Pierdes ${din(-g)} por bolsa`]; }));
  e.estrategia = { seg, msj }; e.precio = precio; e.juntaSemana = e.semana;
  await di('ines', `Entonces: ${SEGMENTOS[seg].n.toLowerCase()}, «${MENSAJES[msj].n}», a ${din(precio)}. Falta repartir la publicidad en tu computadora, en Campañas.`);
  await fundido(() => { acomodar(); O.jugador.toma = null; O.jugador.x = 1.1; O.jugador.z = -1.6; O.jugador.giro = 1.4; O.jugador.alza = 0; });
  salir();
}

/* ---------- teléfono ---------- */
const CONTACTOS = [
  ['tostadores', 'Proveedor de café', async () => {
    if (e.hechos.cafe) return linea('tostadores', 'Tu pedido va en camino. Cualquier cosa me avisas.', 'Colgar');
    const r = await elegir('tostadores', `Hoy te vendo mezcla estándar a ${din(e.costo)}. Tengo grano de especialidad a $98: tus clientes se quedarían más tiempo.`, [['Tomar especialidad a $98', 'si'], ['Negociar: compro 8 semanas seguras', 'neg', 'Compromiso a cambio de precio'], ['Pedir la más barata', 'bar', '$60 por bolsa'], ['Seguir igual', 'no']]);
    if (r === 'no') return;
    if (r === 'bar') { e.costo = 60; e.calidad = 0.75; await linea('tostadores', 'Te la dejo a $60. Te aviso que el sabor baja, y la gente lo nota.', 'Colgar'); }
    else { e.costo = r === 'neg' ? 90 : 98; e.calidad = 1.3; await linea('tostadores', r === 'neg' ? 'Con compromiso de volumen sí puedo: $90 la bolsa. Trato hecho.' : 'Perfecto, desde esta semana sale el grano nuevo.', 'Colgar'); }
    e.hechos.cafe = 1;
  }],
  ['estudio', 'Investigación de mercado', async () => {
    if (e.estudio) return linea('estudio', 'El reporte ya está en tu computadora, en Clientes.', 'Colgar');
    const r = await elegir('estudio', 'Encuestamos a 600 personas y te decimos cuánto pagaría cada grupo y cuántos hay. Cuesta $18,000.', [['Contratar', 1, din(18000), e.caja < 18000], ['Ahora no', 0]]);
    if (r) { S.mover(e, 'Estudio de mercado', -18000); e.estudio = true; await linea('estudio', 'Listo. Lo verás en Clientes. Úsalo antes de fijar precio, no después.', 'Colgar'); }
  }],
  ['medios', 'Agencia de medios', async () => {
    if (e.medios) return linea('medios', 'Tus campañas ya están optimizadas.', 'Colgar');
    const r = await elegir('medios', 'Manejamos tus anuncios y rinden cerca de 15% más. $24,000 una sola vez.', [['Contratar', 1, din(24000), e.caja < 24000], ['¿15% comparado con qué?', 2, 'Pedir pruebas'], ['No, gracias', 0]]);
    let k = r;
    if (r === 2) k = await elegir('medios', 'Buena pregunta. Comparamos zonas con y sin nuestro servicio. Si gastas poco en anuncios, no te conviene; te lo digo yo.', [['Contratar', 1, din(24000), e.caja < 24000], ['Lo pienso', 0]]);
    if (k) { S.mover(e, 'Agencia Altavoz', -24000); e.medios = true; }
  }],
  ['creadora', 'Creadora de contenido', async () => {
    if (e.hechos.nat) return linea('creadora', 'Ya grabé contigo este mes. ¡Salió padrísimo!', 'Colgar');
    const r = await elegir('creadora', 'Tengo 90 mil personas que aman el café. Te hago una serie por $15,000, avisando que es publicidad.', [['Trato', 1, 'Sube el reconocimiento de marca', e.caja < 15000], ['Solo si no dices que es pagado', 2], ['No, gracias', 0]]);
    if (r === 2) return linea('creadora', 'No. Mi comunidad confía en mí, y ocultarlo es engañarla. Además te puede meter en problemas.', 'Colgar');
    if (r) { S.mover(e, 'Serie con Nat', -15000); e.marca = Math.min(100, e.marca + 14); e.hechos.nat = 1; }
  }],
  ['meridiano', 'Banco: crédito con cita', async () => {
    if (e.hechos.cita) return linea('meridiano', e.hechos.cita === 'espera' ? 'Ya estoy en su oficina.' : 'Su expediente ya está cerrado por esta etapa.', 'Colgar');
    const r = await elegir('meridiano', 'Un crédito así lo platico en persona. ¿Le parece si paso a su oficina?', [['Sí, la espero', 1], ['Todavía no', 0]]);
    if (r) { e.hechos.cita = 'espera'; acomodar(); }
  }],
  ['faro', 'Banco: crédito inmediato', async () => {
    if (e.hechos.faro) return linea('faro', 'Con un crédito activo no puedo darle otro.', 'Colgar');
    const c = S.costoCredito(80000, 0.035, 8);
    const r = await elegir('faro', '¡$80,000 hoy mismo, sin preguntas! Solo 3.5% semanal a 8 semanas.', [['Aceptar', 1, `Costo total del crédito: ${din(c)}`], ['Comparar con el otro banco', 2], ['No', 0]]);
    if (r === 2) return linea('faro', `Bueno... $100,000 en Meridiano le costarían ${din(S.costoCredito(100000, 0.015, 10, 2000))}. Aquí paga la prisa.`, 'Colgar');
    if (r) { S.prestamo(e, 'Faro', 80000, 0.035, 8, 0); e.hechos.faro = 1; }
  }]
];
function telefono() {
  entrar('tel');
  const q = $('equipo'); q.className = 'tel'; q.hidden = false; q.innerHTML = '<h2>Contactos</h2>'; q.firstChild.style.cssText = 'display:flex;justify-content:space-between;align-items:center'; q.firstChild.append(boton('Guardar', salir, 'fuerte'));
  CONTACTOS.forEach(([id, d, fn]) => q.append(boton(`<i>${VOCES[id].n[0]}</i><span>${VOCES[id].n}, ${VOCES[id].rol}<small>${d}</small></span>`, async () => { q.hidden = true; TELEFONO = true; await fn(); TELEFONO = false; $('charla').hidden = true; guardar(); pintar(); telefono(); }, 'contacto')));
}

/* ---------- computadora: Brújula ---------- */
function grafica(nombre, datos, f) {
  const w = 300, h = 130, max = Math.max(...datos, 1), min = Math.min(0, ...datos), y = v => 104 - (v - min) / (max - min || 1) * 82, x = i => 10 + i * (270 / S.SEMANAS), u = datos.length - 1;
  return `<figure style="margin:0"><figcaption class="tenue">${nombre}</figcaption><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${nombre}: ${datos.map(f).join(', ')}"><line x1="10" x2="290" y1="${y(0)}" y2="${y(0)}" stroke="#2c4a44"/><polyline fill="none" stroke="#6fcfa8" stroke-width="2.5" points="${datos.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>${datos.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="#6fcfa8"><title>Semana ${i}: ${f(v)}</title></circle>`).join('')}<text x="${Math.min(x(u), 230)}" y="${y(datos[u]) - 10}" fill="#eef2ee" font-size="13" font-weight="700">${f(datos[u])}</text><text x="10" y="124" fill="#9db5ae" font-size="11">Inicio</text><text x="290" y="124" fill="#9db5ae" font-size="11" text-anchor="end">Semana ${S.SEMANAS}</text></svg></figure>`;
}
const PAGINAS = {
  resumen: ['Resumen', z => {
    const h = e.historial.at(-1);
    z.innerHTML = `<h2>Cómo va Café Sereno</h2><div class="cifras"><div><span>Caja</span><b>${din(e.caja)}</b></div><div><span>Clientes (meta ${S.META})</span><b>${S.total(e)}</b></div><div><span>Ganancia semanal</span><b class="${h ? h.ganancia > 0 ? 'bien' : 'mal' : ''}">${h ? din(h.ganancia) : 'Sin datos'}</b></div><div><span>Costo por cliente nuevo (CAC)</span><b>${h && h.cac ? din(h.cac) : 'Sin datos'}</b></div><div><span>Valor de cada cliente (LTV)</span><b>${h ? din(h.ltv) : 'Sin datos'}</b></div><div><span>Se van por semana</span><b>${h ? pct(h.churn) : 'Sin datos'}</b></div></div>
    <div class="graf">${grafica('Clientes', [150, ...e.historial.map(x => x.clientes)], v => String(v))}${grafica('Caja', [200000, ...e.historial.map(x => x.caja)], din)}</div>
    <h3>Estrategia actual</h3><p>${e.estrategia ? `${SEGMENTOS[e.estrategia.seg].n}, con «${MENSAJES[e.estrategia.msj].n}», a ${din(e.precio)} la bolsa.` : 'Sin definir. Convoca una junta con tu equipo.'}</p>`;
  }],
  clientes: ['Clientes', z => {
    z.innerHTML = `<h2>Quién nos compra</h2><p class="tenue">${e.estudio ? 'Datos del estudio de Pulso Investigación.' : 'Estimaciones del equipo. Un estudio de mercado daría cifras firmes.'}</p><div class="tabla"><table><tr><th>Grupo</th><th>Clientes</th><th>Alcanzables</th><th>Pagaría hasta</th></tr>${Object.entries(SEGMENTOS).map(([k, s]) => `<tr><td>${s.n}</td><td>${e.clientes[k]}</td><td>${e.estudio ? s.tope : '¿?'}</td><td>${e.estudio ? din(s.wtp * (e.wtpExtra[k] || 1)) : `${din(s.wtp * 0.75)} a ${din(s.wtp * 1.3)}`}</td></tr>`).join('')}</table></div>${Object.values(SEGMENTOS).map(s => `<div class="fila"><b>${s.n}</b><p class="tenue">${s.pista}</p></div>`).join('')}`;
  }],
  campanas: ['Campañas', z => {
    z.innerHTML = '<h2>Publicidad de esta semana</h2><p class="tenue">Cada canal llega a gente distinta y rinde menos mientras más le metes.</p>';
    const tot = crea('p');
    const suma = () => tot.innerHTML = `Total por semana: <b>${din(S.suma(e.gasto))}</b>. Tu caja aguanta unas <b>${S.suma(e.gasto) ? Math.max(0, Math.floor(e.caja / (S.suma(e.gasto) + 1))) : 'muchas'}</b> semanas de puro anuncio.`;
    Object.entries(CANALES).forEach(([k, c]) => {
      const f = crea('label', 'campo', `<span>${c.n}</span><input type="range" min="0" max="50000" step="1000" value="${e.gasto[k]}"><b>${din(e.gasto[k])}</b>`);
      f.children[1].oninput = ev => { e.gasto[k] = +ev.target.value; f.children[2].textContent = din(e.gasto[k]); suma(); guardar(); };
      z.append(f);
    });
    suma(); z.append(tot);
    const h = e.historial.at(-1);
    if (h) z.append(crea('div', 'tabla', `<h3>Qué trajo cada canal la semana pasada</h3><table><tr><th>Canal</th><th>Gasto</th><th>Clientes</th><th>Costo c/u</th></tr>${Object.entries(CANALES).map(([k, c]) => `<tr><td>${c.n}</td><td>${din(h.gasto[k])}</td><td>${Math.round(h.porCanal[k])}</td><td>${h.porCanal[k] >= 1 ? din(h.gasto[k] / h.porCanal[k]) : 'n/a'}</td></tr>`).join('')}</table>`));
  }],
  banco: ['Banco', z => {
    z.innerHTML = `<h2>Dinero</h2><div class="cifras"><div><span>Saldo</span><b>${din(e.caja)}</b></div><div><span>Deuda pendiente</span><b>${din(e.prestamos.reduce((a, p) => a + p.saldo, 0))}</b></div><div><span>Cuotas por semana</span><b>${din(e.prestamos.reduce((a, p) => a + (p.resta ? p.cuota : 0), 0))}</b></div></div>${e.prestamos.map(p => `<div class="fila">${p.banco}: debes ${din(p.saldo)} al ${pct(p.tasa)} semanal. Faltan ${p.resta} pagos.</div>`).join('')}<h3>Movimientos</h3><div class="tabla"><table>${e.movimientos.map(m => `<tr><td>Sem. ${m.s}, ${m.c}</td><td class="${m.m < 0 ? 'mal' : 'bien'}">${din(m.m)}</td></tr>`).join('') || '<tr><td>Aún no hay movimientos.</td></tr>'}</table></div><p class="tenue">Para pedir un crédito, llama a un banco desde tu teléfono.</p>`;
  }],
  correo: ['Correo', z => {
    z.innerHTML = '<h2>Correo</h2>';
    if (!e.correos.length) z.append(crea('p', 'tenue', 'No hay correos.'));
    [...e.correos].reverse().forEach(c => {
      c.leido = true;
      const f = crea('div', 'fila', `<b>${c.t}</b> <span class="tenue">${c.de}, semana ${c.s}</span><p>${c.c}</p>`);
      if (c.ops && !c.res) c.ops.forEach((o, i) => { const b = boton(o[0], () => { c.res = o[1]; EFECTOS[c.id](i); guardar(); pagina(); }); b.style.marginRight = '8px'; f.append(b); });
      if (c.res) f.append(crea('p', 'tenue', c.res));
      z.append(f);
    });
  }],
  academia: ['Academia', z => {
    z.innerHTML = '<h2>Academia</h2><p class="tenue">Los conceptos de Licenciatura, para consultar mientras decides.</p>' + LIC.niveles.filter(n => n.tipo !== 'jefe').map(n => `<details><summary>${n.t}</summary>${n.lec.map(l => `<p>${l}</p>`).join('')}</details>`).join('') + '<h3>Del tablero</h3><details><summary>CAC, LTV y punto de equilibrio</summary><p><b>CAC</b>: publicidad ÷ clientes nuevos. <b>LTV</b>: lo que deja un cliente por semana ÷ porcentaje que se va cada semana. Conviene que el LTV sea varias veces el CAC.</p><p><b>Equilibrio</b>: costos fijos ÷ lo que deja cada bolsa.</p></details>';
  }]
};
function pagina() {
  const l = $('equipo').querySelector('.lado'), z = $('equipo').querySelector('.hoja');
  const nuevos = e.correos.filter(c => !c.leido).length;
  l.innerHTML = '';
  Object.entries(PAGINAS).forEach(([k, [n]]) => l.append(boton(n + (k === 'correo' && nuevos && vista !== 'correo' ? `<em>${nuevos}</em>` : ''), () => { vista = k; pagina(); }, k === vista ? 'va' : '')));
  z.innerHTML = ''; z.scrollTop = 0; PAGINAS[vista][1](z);
}
function computadora() {
  entrar('compu');
  O.mirarA(V(-5.35, 1.2, -2.4), V(-4.4, 1.12, -2.4));
  setTimeout(() => {
    if (modo !== 'compu') return;
    const q = $('equipo'); q.className = ''; q.hidden = false; q.innerHTML = '';
    const c = crea('div', 'cab', '<b>Brújula, Café Sereno</b>'); c.append(boton('Levantarse', () => { if (e.hechos.bienvenida) e.hechos.compu = 1; salir(); }, 'fuerte'));
    q.append(c, crea('nav', 'lado'), crea('div', 'hoja')); pagina();
  }, 700);
}

/* ---------- cierre de semana ---------- */
const EFECTOS = {
  helada: i => { if (i === 0) e.costo += 14; else { e.precio += 14; e.costo += 14; } },
  rival: i => { if (i === 0) { e.precio = Math.round(e.precio * 0.85); } else if (i === 1) { S.mover(e, 'Regalo a clientes', -9000); e.marca += 6; } }
};
function eventos() {
  if (e.semana === 3) e.correos.push({ id: 'rival', s: 3, de: 'Rodrigo, Ventas', t: 'Un rival bajó precios', c: 'Grano Exprés vende 20% más barato desde hoy. ¿Qué hacemos?', ops: [['Bajar 15% nuestro precio', 'Bajaste el precio. Revisa cuánto deja ahora cada bolsa: el rival puede volver a bajar.'], ['Detalle para clientes actuales ($9,000)', 'Cuidaste a quienes ya compran sin tocar tu margen. La marca subió.'], ['No reaccionar', 'Mantuviste el rumbo. Quien compra por valor no se va solo por precio.']] });
  if (e.semana === 5) e.correos.push({ id: 'helada', s: 5, de: 'Marisa, Tostadores del Valle', t: 'Helada: sube el café', c: 'La cosecha se dañó. Desde esta semana cada bolsa cuesta $14 más.', ops: [['Absorber el aumento', 'Tu margen baja $14 por bolsa, pero no molestas a nadie.'], ['Subir $14 el precio', 'Mantienes margen. Fíjate si con ese precio llegan menos clientes.']] });
}
function lectura(r) {
  const t = [], st = e.estrategia;
  if (!st) t.push('Sin público ni mensaje definidos, la publicidad le habla a todos y convence a pocos.');
  else if (MENSAJES[st.msj].para !== st.seg) t.push(`El mensaje «${MENSAJES[st.msj].n}» no conecta con ${SEGMENTOS[st.seg].n.toLowerCase()}. Eso encarece cada cliente nuevo.`);
  if (st && r.precio > SEGMENTOS[st.seg].wtp * 1.1) t.push('El precio está por encima de lo que ese grupo suele aceptar.');
  if (r.cac && r.cac > r.ltv / 3) t.push(`Traer un cliente cuesta ${din(r.cac)} y deja ${din(r.ltv)}. La relación está muy justa.`);
  if (r.margen < 70) t.push(`Cada bolsa deja solo ${din(r.margen)}. Puedes llenarte de clientes y aun así perder.`);
  if (r.pagos > 0) t.push(`Pagaste ${din(r.pagos)} de créditos: ${din(r.intereses)} son intereses; el resto reduce tu deuda.`);
  if (r.ganancia > 0) t.push('Ya ganas dinero en la semana, con publicidad incluida.');
  else if (r.ganancia + r.anuncios > 0) t.push('Pierdes por invertir en crecer. Sin publicidad, la semana habría dado ganancia.');
  const mejor = Object.keys(CANALES).filter(k => r.gasto[k] > 0 && r.porCanal[k] >= 1).sort((a, b) => r.gasto[a] / r.porCanal[a] - r.gasto[b] / r.porCanal[b])[0];
  if (mejor) t.push(`El canal con clientes más baratos fue ${CANALES[mejor].n.toLowerCase()}.`);
  return t.slice(0, 4);
}
async function cerrar() {
  entrar('cierre');
  if (!e.hechos.bienvenida) { await linea('Pendiente', 'Habla con Ernesto antes de irte.', 'Entendido'); return salir(); }
  const falta = !e.estrategia ? 'Todavía no defines estrategia con tu equipo. ' : e.correos.some(c => c.ops && !c.res) ? 'Tienes un correo esperando tu decisión. ' : '';
  if (!await elegir('Fin de la semana', `${falta}¿Cerrar la semana ${e.semana}? Publicidad: ${din(S.suma(e.gasto))}. Precio: ${din(e.precio)}.`, [['Cerrar la semana', 1], ['Seguir trabajando', 0]])) return salir();
  const g = { ...e.gasto };
  // un correo sin responder también es una decisión
  const pend = e.correos.find(c => c.id === 'helada' && !c.res);
  if (pend) { EFECTOS.helada(0); pend.res = 'No respondiste: el aumento salió de tu margen.'; }
  const r = S.cerrarSemana(e); r.gasto = g;
  if (e.hechos.cita === 'espera') delete e.hechos.cita;
  eventos(); guardar();
  $('charla').hidden = true;
  await fundido(() => { acomodar(); O.jugador.toma = null; O.jugador.x = 0.6; O.jugador.z = 3.4; O.jugador.giro = 0.5; O.jugador.alza = 0; }, async m => {
    m.innerHTML = `<div style="max-width:620px;margin:auto;text-align:left"><h2>Semana ${r.semana}</h2><div class="cifras"><div><span>Clientes</span><b>${r.clientes}</b><span>+${r.altas} nuevos, ${r.bajas} se fueron</span></div><div><span>Ventas</span><b>${din(r.ingresos)}</b></div><div><span>Ganancia</span><b class="${r.ganancia > 0 ? 'bien' : 'mal'}">${din(r.ganancia)}</b></div><div><span>Caja</span><b class="${r.caja < 0 ? 'mal' : ''}">${din(r.caja)}</b></div></div>${lectura(r).map(t => `<p>${t}</p>`).join('')}</div>`;
    await new Promise(ok => { const b = boton(e.fin ? 'Ver el resultado final' : 'Empezar la semana', ok, 'fuerte'); m.firstChild.append(b); });
  });
  if (e.fin) return final();
  salir();
}
async function final() {
  entrar('final');
  const p = O.gente.ernesto; O.poner(p, 0.6, 1.4, 0, false); p.mirar = true; O.camara.position.set(0.6, 1.64, 3.2); encuadre(p);
  const r = e.historial.at(-1);
  await linea('ernesto', e.fin === 'logro' ? `Lo lograste: ${r.clientes} clientes y una semana con ganancia de ${din(r.ganancia)}. Construiste un negocio, no solo anuncios.` : e.fin === 'quiebra' ? `Nos quedamos sin caja en la semana ${r.semana}. No se quiebra por perder; se quiebra por quedarse sin efectivo antes de corregir.` : r.clientes < S.META ? `Seguimos de pie, pero con ${r.clientes} clientes no llegamos a ${S.META}.` : `Llegamos a ${r.clientes} clientes, pero cada semana perdemos dinero. Eso no lo puedo sostener.`);
  const m = e.fin === 'logro' ? 'Etapa de Licenciatura aprobada. Puedes repetirla con otro público: es un negocio muy distinto.' : (lectura(r)[0] || '') + ' ¿Lo intentamos otra vez con lo que aprendiste?';
  await linea('ernesto', m, 'Empezar de nuevo');
  e = S.nuevo(); e.hechos.bienvenida = 1; arrancar();
}

/* ---------- escena: quién está dónde ---------- */
function acomodar() {
  const G = O.gente;
  ['ines', 'kenji', 'rodrigo', 'amara'].forEach((id, i) => { const q = O.PUESTOS[i]; G[id].mirar = undefined; O.poner(G[id], q.x, q.z, q.s > 0 ? 0 : Math.PI, true); });
  O.poner(G.ernesto, -2.6, -0.9, 0.35, false);
  if (e.hechos.cita === 'espera') O.poner(G.helena, O.VISITA.x, O.VISITA.z, O.VISITA.g, false); else O.quitar(G.helena);
}
async function fundido(cambio, pantalla) {
  const v = $('velo'); v.classList.remove('nada'); v.innerHTML = '<div></div>';
  await new Promise(r => setTimeout(r, 520)); cambio();
  if (pantalla) await pantalla(v.firstChild); else await new Promise(r => setTimeout(r, 200));
  v.classList.add('nada');
}
function arrancar() {
  acomodar();
  Object.assign(O.jugador, { x: -1.6, z: 1.6, giro: 0.38, alza: -0.03, toma: null });
  $('velo').classList.add('nada'); salir();
}

/* ---------- controles ---------- */
let girado = false, ancho = 1, alto = 1;
function medir() {
  girado = O.tactil && innerHeight > innerWidth;
  raiz.classList.toggle('girado', girado);
  ancho = raiz.clientWidth; alto = raiz.clientHeight; O.medir(ancho, alto);
}
const punto = ev => girado ? [ev.clientY, innerWidth - ev.clientX] : [ev.clientX, ev.clientY];
const teclas = {}, dedos = new Map();
const soltarTodo = () => { dedos.clear(); for (const k in teclas) teclas[k] = false; $('joy').hidden = true; O.mando.x = O.mando.z = 0; };
const lz = $('lienzo');
let enMira = null;
function usar() {
  if (modo !== 'andar' || !enMira) return;
  if (enMira.persona) hablarCon(enMira.id); else ({ compu: computadora, tel: telefono, junta, puerta: cerrar })[enMira.id]();
}
function girar(dx, dy, k) { O.jugador.giro -= dx * k; O.jugador.alza = Math.max(-1.2, Math.min(1.1, O.jugador.alza - dy * k)); }
lz.addEventListener('pointerdown', ev => {
  if (modo !== 'andar') return;
  const [x, y] = punto(ev);
  lz.setPointerCapture(ev.pointerId);
  const joy = ev.pointerType !== 'mouse' && x < ancho * 0.42 && ![...dedos.values()].some(d => d.joy);
  dedos.set(ev.pointerId, { x, y, x0: x, y0: y, joy, t: performance.now() });
  if (joy) { $('joy').hidden = false; Object.assign($('joy').style, { left: x + 'px', top: y + 'px' }); }
});
lz.addEventListener('pointermove', ev => {
  if (modo !== 'andar') return;
  if (document.pointerLockElement === lz) return girar(ev.movementX, ev.movementY, 0.0022);
  const d = dedos.get(ev.pointerId); if (!d) return;
  const [x, y] = punto(ev);
  if (d.joy) {
    let a = (x - d.x0) / 45, b = (y - d.y0) / 45; const l = Math.hypot(a, b); if (l > 1) { a /= l; b /= l; }
    d.a = a; d.b = b; $('joy').firstElementChild.style.transform = `translate(${a * 34}px,${b * 34}px)`;
  } else girar(x - d.x, y - d.y, 0.0052);
  d.x = x; d.y = y;
});
const fuera = ev => {
  const d = dedos.get(ev.pointerId); dedos.delete(ev.pointerId);
  if (d && d.joy) { $('joy').hidden = true; $('joy').firstElementChild.style.transform = ''; }
};
lz.addEventListener('pointerup', fuera); lz.addEventListener('pointercancel', fuera);
lz.addEventListener('click', ev => {
  if (modo !== 'andar' || ev.pointerType === 'touch' || O.tactil) return;
  if (document.pointerLockElement === lz) return usar();
  try { const p = lz.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (x) {}
});
addEventListener('keydown', ev => {
  if (/^(Arrow|Space)/.test(ev.code) && modo === 'andar') ev.preventDefault();
  teclas[ev.code] = true;
  if (ev.code === 'KeyE' && !ev.repeat) usar();
  if (ev.code === 'Escape' && (modo === 'compu' || modo === 'tel') && !$('equipo').hidden) salir();
});
addEventListener('keyup', ev => teclas[ev.code] = false);
addEventListener('blur', soltarTodo); addEventListener('resize', medir);
$('usar').onclick = usar;

let previo = 0, conteo = 0;
function cuadro(ms) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(0.05, (ms - previo) / 1000 || 0); previo = ms;
  const j = [...dedos.values()].find(d => d.joy && d.a !== undefined);
  O.mando.x = (teclas.KeyD || teclas.ArrowRight ? 1 : 0) - (teclas.KeyA || teclas.ArrowLeft ? 1 : 0) + (j ? j.a : 0);
  O.mando.z = (teclas.KeyS || teclas.ArrowDown ? 1 : 0) - (teclas.KeyW || teclas.ArrowUp ? 1 : 0) + (j ? j.b : 0);
  O.paso(dt, ms / 1000);
  if (modo === 'andar' && conteo++ % 5 === 0) {
    enMira = O.enfrente();
    $('usar').hidden = !enMira;
    if (enMira) $('usar').textContent = enMira.t + (O.tactil ? '' : '  [E]');
  }
}
window.__prueba = { O, S, get e() { return e; }, set e(v) { e = v; }, junta, computadora, telefono, cerrar, hablarCon, salir, pintar, acomodar, arrancar };

(async () => {
  try {
    await O.iniciar(lz, f => $('carga').textContent = `Llega tu equipo… ${Math.round(f * 100)}%`);
    medir(); acomodar(); monitorVivo();
    Object.assign(O.jugador, { x: -1.6, z: 1.6, giro: 0.38 });
    requestAnimationFrame(cuadro);
    const viejo = leer();
    $('carga').innerHTML = `Diriges el marketing de una marca de café. Tienes ${S.SEMANAS} semanas.<br><span class="tenue">${O.tactil ? 'Dedo izquierdo: caminar. Dedo derecho: mirar.' : 'WASD para caminar, ratón para mirar, E para usar. Esc suelta el ratón.'}</span>`;
    if (viejo && viejo.hechos && !viejo.fin && viejo.hechos.bienvenida) $('menu').append(boton(`Continuar en la semana ${viejo.semana}`, () => { e = viejo; arrancar(); }, 'fuerte'));
    $('menu').append(boton('Empezar de cero', () => { e = S.nuevo(); arrancar(); }, $('menu').children.length ? '' : 'fuerte'));
  } catch (x) { console.error(x); $('carga').textContent = 'No se pudo cargar la oficina. Revisa tu conexión y recarga la página.'; }
})();
