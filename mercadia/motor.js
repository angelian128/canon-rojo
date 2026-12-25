'use strict';
const PISTAS = [LIC, MAE, DOC, ...ESPECIALIDADES];
const CLAVE = 'mercadia-v1';
let save = { est: {}, errores: [] };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(CLAVE)) || {}); } catch (e) {}
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(save)); } catch (e) {} };

const $ = id => document.getElementById(id);
const app = $('app');
const azar = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const mezclar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = azar(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uno = a => a[azar(0, a.length - 1)];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
let reloj = null;

function el(tag, props = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...hijos.filter(h => h !== null && h !== false));
  return e;
}
const boton = (texto, fn, clase = '') => el('button', { type: 'button', class: clase, onclick: fn }, texto);

/* ---------- progreso ---------- */
const id = (p, i) => `${p.id}-${i}`;
const estrellas = (p, i) => save.est[id(p, i)] || 0;
const completa = p => p.niveles.every((_, i) => estrellas(p, i) > 0);
function pistaAbierta(p) {
  if (p === LIC) return true;
  if (p === MAE) return completa(LIC);
  if (p === DOC) return completa(MAE);
  return completa(DOC);
}
const nivelAbierto = (p, i) => pistaAbierta(p) && (i === 0 || estrellas(p, i - 1) > 0);
const totalEstrellas = () => Object.values(save.est).reduce((a, b) => a + b, 0);
function rango() {
  if (ESPECIALIDADES.every(completa)) return 'Leyenda de Mercadia';
  if (ESPECIALIDADES.some(completa)) return 'Especialista';
  if (completa(DOC)) return 'Doctorado';
  if (completa(MAE)) return 'Maestría';
  if (completa(LIC)) return 'Licenciatura';
  return 'Practicante';
}

function pantalla(titulo, volver, color) {
  clearInterval(reloj);
  app.innerHTML = '';
  $('titulo').textContent = titulo;
  $('marcador').textContent = '★ ' + totalEstrellas();
  $('atras').hidden = !volver;
  $('atras').onclick = volver;
  document.documentElement.style.setProperty('--c', color || '#7c8cff');
  window.scrollTo(0, 0);
}
const barra = f => el('div', { class: 'barra' }, el('i', { style: `width:${Math.round(f * 100)}%` }));

/* ---------- mapa ---------- */
function inicio() {
  pantalla('Mercadia');
  const total = PISTAS.reduce((s, p) => s + p.niveles.length, 0);
  const hechos = PISTAS.reduce((s, p) => s + p.niveles.filter((_, i) => estrellas(p, i)).length, 0);
  app.append(el('div', { class: 'caja' },
    el('h2', {}, `Tu rango: ${rango()}`),
    el('p', { class: 'tenue' }, `Diriges una agencia en la ciudad de Mercadia. Cada nivel superado trae clientes más difíciles. ${hechos} de ${total} niveles.`),
    barra(hechos / total)));
  PISTAS.forEach((p, n) => {
    if (n === 3) app.append(el('h3', {}, 'Especialidades (se abren al terminar el Doctorado)'));
    const h = p.niveles.filter((_, i) => estrellas(p, i)).length;
    const b = boton('', () => pista(p), 'rama');
    b.style.setProperty('--c', p.color);
    b.disabled = !pistaAbierta(p);
    b.append(el('b', {}, `${b.disabled ? '🔒' : p.icono} ${p.nombre}`), el('span', { class: 'tenue' }, `${p.lema} · ${h}/${p.niveles.length}`));
    app.append(b);
  });
  if (save.errores.length) app.append(boton(`🔁 Repasar mis errores (${save.errores.length})`, repaso, 'principal'));
}

function pista(p) {
  pantalla(p.nombre, inicio, p.color);
  app.append(el('p', { class: 'tenue' }, p.intro));
  const mapa = el('div', { class: 'mapa' });
  p.niveles.forEach((n, i) => {
    const b = boton('', () => leccion(p, i));
    b.disabled = !nivelAbierto(p, i);
    const e = estrellas(p, i);
    b.append(el('span', { class: 'n' }, b.disabled ? '🔒' : String(i + 1)), el('span', { class: 't' }, n.t),
      el('span', { class: 'estrellas' }, e ? '★'.repeat(e) + '☆'.repeat(3 - e) : ''));
    mapa.append(b);
  });
  app.append(mapa);
}

function leccion(p, i) {
  const n = p.niveles[i];
  pantalla(`${i + 1}. ${n.t}`, () => pista(p), p.color);
  app.append(el('p', {}, el('b', {}, 'Cliente: '), n.cliente));
  n.lec.forEach(t => app.append(el('div', { class: 'caja nota', html: t })));
  app.append(boton('¡A jugar!', () => jugar(p, i), 'principal'));
}

function jugar(p, i) {
  const n = p.niveles[i];
  pantalla(n.t, () => pista(p), p.color);
  JUEGOS[n.tipo](n, (puntos, detalle) => fin(p, i, puntos, detalle), p);
}

// puntos: de 0 a 1
function fin(p, i, puntos, detalle) {
  const e = puntos >= 0.99 ? 3 : puntos >= 0.85 ? 2 : puntos >= 0.7 ? 1 : 0;
  const antes = completa(p);
  if (e > estrellas(p, i)) save.est[id(p, i)] = e;
  guardar();
  pantalla(e ? '¡Nivel superado!' : 'Casi', () => pista(p), p.color);
  app.append(el('div', { class: 'grande estrellas' }, '★'.repeat(e) + '☆'.repeat(3 - e)),
    el('p', {}, detalle || `Lograste ${Math.round(puntos * 100)}%.`),
    el('p', { class: 'tenue' }, e ? 'Puedes repetirlo para ganar más estrellas. Las preguntas y números cambian.' : 'Necesitas 70% para avanzar. Repasa la lección e inténtalo otra vez.'));
  if (!antes && completa(p)) app.append(el('div', { class: 'caja nota' }, `🎓 Terminaste ${p.nombre}. ${p === DOC ? '¡Se abrieron las 5 especialidades!' : p === LIC ? 'Se abrió la Maestría.' : p === MAE ? 'Se abrió el Doctorado.' : 'Ya eres especialista.'}`));
  if (e && i + 1 < p.niveles.length) app.append(boton('Siguiente nivel', () => leccion(p, i + 1), 'principal'));
  else if (e) app.append(boton('Ir al mapa', inicio, 'principal'));
  if (!e) app.append(boton('Ver la lección', () => leccion(p, i), 'principal'));
  app.append(boton('Jugar de nuevo', () => jugar(p, i), 'principal'));
}

/* ---------- preguntas ---------- */
// cada pregunta: [texto, [correcta, ...otras], explicación]
function anotar(q, bien) {
  const k = q[0];
  if (!todasLasPreguntas().some(x => x[0] === k)) return; // los cálculos cambian cada vez: no van al repaso
  const i = save.errores.indexOf(k);
  if (!bien && i < 0) save.errores.push(k);
  if (bien && i >= 0) save.errores.splice(i, 1);
  guardar();
}

function ronda(preguntas, { vidas = 0, segundos = 0 }, alTerminar) {
  let i = 0, aciertos = 0, quedan = vidas;
  const zona = el('div');
  app.append(zona);
  const siguiente = () => {
    if (i >= preguntas.length || (vidas && quedan <= 0)) return alTerminar(aciertos, preguntas.length, quedan);
    const q = preguntas[i];
    zona.innerHTML = '';
    zona.append(barra(i / preguntas.length));
    if (vidas) zona.append(el('p', {}, '❤️'.repeat(quedan)));
    const tiempo = el('p', { class: 'tenue' });
    if (segundos) zona.append(tiempo);
    zona.append(el('h2', {}, q[0]));
    const ops = el('div', { class: 'opciones' });
    const botones = [];
    const responder = elegido => {
      clearInterval(reloj);
      const bien = elegido === q[1][0];
      if (bien) aciertos++; else quedan--;
      anotar(q, bien);
      botones.forEach(b => { b.disabled = true; if (b.textContent === q[1][0]) b.classList.add('ok'); else if (b.textContent === elegido) b.classList.add('no'); });
      zona.append(el('div', { class: 'caja nota' }, el('b', {}, bien ? '✔ Correcto. ' : elegido === null ? '⏱ Se acabó el tiempo. ' : '✘ No. '), q[2]),
        boton('Continuar', () => { i++; siguiente(); window.scrollTo(0, 0); }, 'principal'));
    };
    const lista = q[1][0] === 'Verdadero' || q[1][0] === 'Falso' ? ['Verdadero', 'Falso'] : mezclar(q[1]);
    lista.forEach(o => { const b = boton(o, () => responder(o)); botones.push(b); ops.append(b); });
    zona.append(ops);
    if (segundos) {
      let s = segundos;
      tiempo.textContent = `⏱ ${s} s`;
      clearInterval(reloj);
      reloj = setInterval(() => { tiempo.textContent = `⏱ ${--s} s`; if (s <= 0) responder(null); }, 1000);
    }
  };
  siguiente();
}

const todasLasPreguntas = () => PISTAS.flatMap(p => p.niveles.flatMap(n => n.pool || []));

function repaso() {
  pantalla('Repaso de errores', inicio);
  const lista = mezclar(todasLasPreguntas().filter(q => save.errores.includes(q[0]))).slice(0, 8);
  if (!lista.length) { save.errores = []; guardar(); return inicio(); }
  ronda(lista, {}, (a, t) => { inicio(); app.prepend(el('div', { class: 'caja nota' }, `Repaso: ${a} de ${t}. Las que aciertas salen de la lista.`)); });
}

/* ---------- tipos de juego ---------- */
const JUEGOS = {
  quiz(n, fin) { ronda(mezclar(n.pool).slice(0, n.n || 6), {}, (a, t) => fin(a / t, `${a} de ${t} correctas.`)); },

  rapido(n, fin) {
    app.append(el('p', { class: 'tenue' }, 'Contrarreloj: verdadero o falso.'));
    ronda(mezclar(n.pool).slice(0, n.n || 8), { segundos: n.seg || 15 }, (a, t) => fin(a / t, `${a} de ${t} correctas.`));
  },

  jefe(n, fin, p) {
    const i = p.niveles.indexOf(n);
    const previas = p.niveles.slice(0, i).flatMap(x => x.pool || []);
    const lista = mezclar([...mezclar(n.pool || []).slice(0, 5), ...mezclar(previas).slice(0, 5)]);
    app.append(el('p', { class: 'tenue' }, 'Examen final: casos nuevos mezclados con lo anterior. Tienes 3 vidas.'));
    ronda(lista, { vidas: 3 }, (a, t, v) => fin(v > 0 ? [0, 0.75, 0.9, 1][v] : 0, v > 0 ? `${a} de ${t} correctas, con ${v} vida(s).` : 'Te quedaste sin vidas.'));
  },

  clasificar(n, fin) {
    const lista = mezclar(n.items).slice(0, n.n || 10);
    let i = 0, ok = 0;
    const zona = el('div'); app.append(zona);
    const paso = () => {
      if (i >= lista.length) return fin(ok / lista.length, `${ok} de ${lista.length} bien clasificadas.`);
      const [texto, cat, por] = lista[i];
      zona.innerHTML = '';
      const ops = el('div', { class: 'opciones' });
      const aviso = el('div');
      n.cats.forEach((c, k) => ops.append(boton(c, () => {
        [...ops.children].forEach((b, j) => { b.disabled = true; if (j === cat) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
        if (k === cat) ok++;
        aviso.append(el('div', { class: 'caja nota' }, (k === cat ? '✔ ' : `✘ Era «${n.cats[cat]}». `) + (por || '')), boton('Continuar', () => { i++; paso(); }, 'principal'));
      })));
      zona.append(barra(i / lista.length), el('p', { class: 'tenue' }, n.pregunta), el('div', { class: 'caja tarjeta' }, texto), ops, aviso);
    };
    paso();
  },

  parejas(n, fin) {
    const pares = mezclar(n.pares).slice(0, n.n || 6);
    let elegido = null, listos = 0, fallos = 0;
    const izq = el('div'), der = el('div');
    const aviso = el('p', { class: 'tenue' }, 'Toca un concepto y luego su definición.');
    pares.forEach(([t], k) => izq.append(el('button', { type: 'button', 'data-k': k, onclick: e => { [...izq.children].forEach(b => b.classList.remove('sel')); e.currentTarget.classList.add('sel'); elegido = e.currentTarget; } }, t)));
    mezclar(pares.map((x, k) => k)).forEach(k => {
      der.append(el('button', { type: 'button', 'data-k': k, onclick: e => {
        if (!elegido) { aviso.textContent = 'Primero toca un concepto de la izquierda.'; return; }
        const b = e.currentTarget;
        if (+elegido.dataset.k === k) {
          [elegido, b].forEach(x => { x.classList.remove('sel'); x.classList.add('ok'); x.disabled = true; });
          aviso.textContent = '✔ ¡Bien!'; elegido = null;
          if (++listos === pares.length) app.append(boton('Ver resultado', () => fin(pares.length / (pares.length + fallos * 0.5), `${fallos} fallo(s).`), 'principal'));
        } else { fallos++; aviso.textContent = '✘ Esa no es. Intenta otra.'; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 500); }
      } }, pares[k][1]));
    });
    app.append(aviso, el('div', { class: 'par' }, izq, der));
  },

  ordenar(n, fin) {
    const series = n.series || [n];
    let s = 0, fallos = 0, total = 0;
    const zona = el('div'); app.append(zona);
    const paso = () => {
      const { pregunta, pasos, por } = series[s];
      let k = 0;
      total += pasos.length;
      zona.innerHTML = '';
      const hecho = el('ol'), ops = el('div', { class: 'opciones' }), aviso = el('p', { class: 'tenue' }, 'Toca en orden, del primero al último.');
      mezclar(pasos).forEach(t => ops.append(boton(t, e => {
        const b = e.currentTarget;
        if (t !== pasos[k]) { fallos++; b.classList.add('no'); aviso.textContent = '✘ Todavía no toca ese.'; setTimeout(() => b.classList.remove('no'), 500); return; }
        b.remove(); hecho.append(el('li', {}, t)); aviso.textContent = '✔';
        if (++k === pasos.length) zona.append(el('div', { class: 'caja nota' }, por), boton('Continuar', () => {
          if (++s < series.length) paso(); else fin(total / (total + fallos), `${fallos} fallo(s).`);
        }, 'principal'));
      })));
      zona.append(el('h2', {}, pregunta), hecho, aviso, ops);
    };
    paso();
  },

  calculo(n, fin) {
    const gens = mezclar(n.gens);
    const total = n.n || 5;
    const preguntas = Array.from({ length: total }, (_, i) => {
      const { q, r, mal, u = '', e } = gens[i % gens.length]();
      const f = x => (u === '$' ? '$' : '') + (Math.round(x * 100) / 100).toLocaleString('es-MX') + (u && u !== '$' ? u : '');
      const ops = [f(r)];
      for (const m of [...mal, r * 1.25, r * 0.8, r * 1.5, r + 1, r * 2]) {
        if (ops.length === 4) break;
        if (Number.isFinite(m) && !ops.includes(f(m))) ops.push(f(m));
      }
      return [q, ops, e];
    });
    app.append(el('p', { class: 'tenue' }, 'Ten a la mano papel o calculadora.'));
    ronda(preguntas, {}, (a, t) => fin(a / t, `${a} de ${t} cálculos correctos.`));
  },

  precio(n, fin) {
    const costo = azar(n.costo[0], n.costo[1]);
    const tope = costo * azar(4, 6);             // precio al que ya nadie compra
    const b = azar(8, 20);
    const ventas = p => Math.max(0, Math.round(b * (tope - p)));
    const gana = p => (p - costo) * ventas(p) - (n.fijo ? n.fijo * b : 0);
    const optimo = (tope + costo) / 2;
    const max = gana(optimo);
    let quedan = n.intentos || 6, precio = costo * 2;
    const cuerpo = el('tbody');
    const salida = el('h2', {}, `$${precio}`);
    const rangoP = el('input', { type: 'range', min: costo, max: tope, value: precio, 'aria-label': 'Precio', oninput: e => { precio = +e.target.value; salida.textContent = `$${precio}`; } });
    const info = el('p', { class: 'tenue' }, `Te quedan ${quedan} pruebas de mercado.`);
    const probar = boton('Probar este precio', () => {
      cuerpo.prepend(el('tr', {}, ...[`$${precio}`, ventas(precio).toLocaleString('es-MX'), `$${gana(precio).toLocaleString('es-MX')}`].map(x => el('td', {}, x))));
      info.textContent = `Te quedan ${--quedan} pruebas de mercado.`;
      if (!quedan) probar.disabled = true;
    });
    app.append(el('p', {}, n.reto), el('p', { class: 'tenue' }, `Costo por unidad: $${costo}. Haz pruebas y deja fijo el precio con MÁS ganancia.`), salida, rangoP, info, probar,
      el('div', { class: 'tabla' }, el('table', {}, el('thead', {}, el('tr', {}, ...['Precio', 'Ventas', 'Ganancia'].map(x => el('th', {}, x)))), cuerpo)),
      boton('Lanzar con el precio actual', () => {
        const f = Math.max(0, gana(precio) / max);
        const pts = f >= 0.995 ? 1 : f >= 0.97 ? 0.9 : f >= 0.92 ? 0.75 : f * 0.7;
        fin(pts, `Elegiste $${precio}. El precio óptimo era cerca de $${Math.round(optimo)}. Capturaste ${Math.round(f * 100)}% de la ganancia posible.`);
      }, 'principal'));
  },

  presupuesto(n, fin) {
    const canales = n.canales;
    const fuerza = mezclar([2, 4, 7, 10]).slice(0, canales.length).map(k => k * (0.9 + Math.random() * 0.2) * 10);
    // canal trampa: la plataforma se atribuye ventas que igual habrían ocurrido
    let trampa = -1;
    if (n.trampa) { trampa = canales.length - 1; fuerza[trampa] = 18; }
    const B = 100, meses = n.meses || 5;
    const venta = (i, x) => fuerza[i] * Math.sqrt(x);
    const total = a => a.reduce((s, x, i) => s + venta(i, x), 0);
    const suma2 = fuerza.reduce((s, k) => s + k * k, 0);
    const max = total(fuerza.map(k => B * k * k / suma2));
    let reparto = canales.map(() => Math.floor(B / canales.length)), mes = 0, mejor = 0;
    const libre = el('p'), historial = el('div'), etiquetas = [];
    const lanzar = boton('', () => {
      mes++;
      const t = total(reparto);
      mejor = t / max;
      const filas = reparto.map((x, i) => el('tr', {}, el('td', {}, canales[i]), el('td', {}, `$${x} mil`), el('td', {}, `$${Math.round(venta(i, x))} mil`),
        n.trampa ? el('td', {}, `$${Math.round(i === trampa ? venta(i, x) + 14 * x : venta(i, x) * 1.1)} mil`) : null));
      historial.prepend(el('div', { class: 'caja tabla' }, el('b', {}, `Mes ${mes}: ventas reales $${Math.round(t)} mil`),
        el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Canal'), el('th', {}, 'Gasto'), el('th', {}, n.trampa ? 'Incremental' : 'Ventas'), n.trampa ? el('th', {}, 'Reporta') : null)), el('tbody', {}, ...filas))));
      if (mes >= meses) {
        lanzar.disabled = true;
        const pts = mejor >= 0.995 ? 1 : mejor >= 0.98 ? 0.9 : mejor >= 0.95 ? 0.75 : mejor * 0.7;
        app.append(boton('Ver resultado', () => fin(pts, `Tu último reparto logró ${Math.round(mejor * 100)}% de las ventas posibles. Clave: mueve dinero hacia donde el siguiente peso rinde más.`), 'principal'));
      }
      pintar();
    });
    const pintar = () => {
      const resto = B - reparto.reduce((a, b) => a + b, 0);
      etiquetas.forEach((e, i) => e.textContent = `$${reparto[i]} mil`);
      libre.textContent = `Sin asignar: $${resto} mil`;
      lanzar.textContent = mes >= meses ? 'Campaña terminada' : `Lanzar mes ${mes + 1} de ${meses}`;
    };
    app.append(el('p', {}, n.reto), el('p', { class: 'tenue' }, `Reparte $100 mil al mes. Cada canal rinde distinto y se satura. Cuenta tu reparto del último mes.`));
    canales.forEach((c, i) => {
      const e = el('b'); etiquetas.push(e);
      app.append(el('div', { class: 'fila' }, el('span', {}, c), e),
        el('input', { type: 'range', min: 0, max: B, value: reparto[i], 'aria-label': c, oninput: ev => {
          const otros = reparto.reduce((a, b, j) => j === i ? a : a + b, 0);
          reparto[i] = Math.min(+ev.target.value, B - otros);
          ev.target.value = reparto[i]; pintar();
        } }));
    });
    app.append(libre, lanzar, historial);
    pintar();
  },

  ab(n, fin) {
    const rondas = 5;
    let i = 0, ok = 0;
    const casos = mezclar(['a', 'b', 'no', uno(['a', 'b', 'no']), n.srm ? 'srm' : 'no']);
    const zona = el('div'); app.append(zona);
    const paso = () => {
      if (i >= rondas) return fin(ok / rondas, `${ok} de ${rondas} decisiones correctas.`);
      const tipo = casos[i];
      const N = azar(8, 20) * 1000;
      const pa = azar(40, 80) / 1000;
      const ee = Math.sqrt(2 * pa * (1 - pa) / N);
      const dif = tipo === 'a' ? -ee * 3.5 : tipo === 'b' ? ee * 3.5 : ee * 0.5 * uno([-1, 1]);
      const na = tipo === 'srm' ? Math.round(N * 1.18) : N + azar(-60, 60);
      const nb = tipo === 'srm' ? Math.round(N * 0.82) : N + azar(-60, 60);
      const ca = Math.round(na * pa), cb = Math.round(nb * (pa + (tipo === 'srm' ? ee * 3 : dif)));
      const x = ca / na, y = cb / nb, m = (ca + cb) / (na + nb);
      const z = (y - x) / Math.sqrt(m * (1 - m) * (1 / na + 1 / nb));
      const bien = tipo === 'srm' ? 3 : Math.abs(z) < 1.96 ? 2 : z > 0 ? 1 : 0;
      const ops = ['Gana A', 'Gana B', 'Aún no hay evidencia', ...(n.srm ? ['La prueba está rota: revisar el reparto'] : [])];
      const cont = el('div', { class: 'opciones' }), aviso = el('div');
      ops.forEach((o, k) => cont.append(boton(o, () => {
        [...cont.children].forEach((b, j) => { b.disabled = true; if (j === bien) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
        if (k === bien) ok++;
        aviso.append(el('div', { class: 'caja nota' }, bien === 3 ? 'El plan era 50/50 y los grupos quedaron muy desiguales (sample ratio mismatch): no confíes en el resultado.' : `z = ${z.toFixed(2)}. ${Math.abs(z) < 1.96 ? 'Como |z| < 1.96, la diferencia puede ser puro azar (95% de confianza).' : 'Como |z| ≥ 1.96, la diferencia es estadísticamente significativa al 95%.'}`),
          boton('Continuar', () => { i++; paso(); }, 'principal'));
      })));
      zona.innerHTML = '';
      zona.append(barra(i / rondas), el('p', {}, `Prueba terminada según el plan (reparto 50/50). ${n.srm ? 'Revisa todo antes de decidir.' : ''}`),
        el('div', { class: 'caja tabla' }, el('table', { html: `<thead><tr><th>Versión</th><th>Visitas</th><th>Compras</th><th>Conversión</th></tr></thead><tbody><tr><td>A</td><td>${na}</td><td>${ca}</td><td>${(x * 100).toFixed(2)}%</td></tr><tr><td>B</td><td>${nb}</td><td>${cb}</td><td>${(y * 100).toFixed(2)}%</td></tr></tbody>` })),
        cont, aviso);
    };
    paso();
  }
};

inicio();
