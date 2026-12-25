// Sonidos hechos con el propio navegador. Tres volúmenes aparte: música, voces y efectos.
let c, sal, mus, fx, voz, oido, agua, ruido, mudo = false, compas = 0;
export const volumen = { musica: 0.8, voces: 1, efectos: 1 };
try { mudo = localStorage.getItem('sereno-mudo') === '1'; Object.assign(volumen, JSON.parse(localStorage.getItem('sereno-volumen') || '{}')); } catch (x) {}
const GANA = 1.4;
export function silencio(v) { if (v !== undefined) { mudo = v; try { localStorage.setItem('sereno-mudo', v ? '1' : '0'); } catch (x) {} if (c) sal.gain.setTargetAtTime(v ? 0 : GANA, c.currentTime, 0.05); } return mudo; }
export function ponVolumen(k, v) { volumen[k] = v; try { localStorage.setItem('sereno-volumen', JSON.stringify(volumen)); } catch (x) {} if (c) ({ musica: mus, voces: voz, efectos: fx })[k].gain.setTargetAtTime(v, c.currentTime, 0.04); }
// música de fondo: piano eléctrico suave, cuatro acordes con séptima y notas sueltas que cambian siempre
const ACORDES = [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 57, 60, 65, 69], [43, 53, 59, 64, 69]], hz = n => 440 * 2 ** ((n - 69) / 12);
function tecla(n, t, dur, vol) { for (const [m, g] of [[1, 1], [2, 0.22], [4, 0.05]]) { const o = c.createOscillator(), v = c.createGain(); o.frequency.value = hz(n) * m; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol * g, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + dur / m ** 0.5); o.connect(v).connect(mus); o.start(t); o.stop(t + dur + 0.05); } }
function musica(ya) {
  if (!c || c.state !== 'running' || mudo || document.hidden) return; const a = ACORDES[compas++ % 4], t = c.currentTime + 0.1;
  if (!ya && compas % 24 > 16) return;   // silencios largos para que no canse
  a.forEach((n, i) => tecla(n, t + i * 0.035, 3.4, i ? 0.022 : 0.05)); for (const k of [1.5, 2.25, 3]) if (Math.random() < 0.55) tecla(a[1 + Math.floor(Math.random() * 4)] + 12, t + k, 1.4, 0.02);
}
export function despertar() {
  if (c) { if (c.state === 'suspended') c.resume(); return; }
  try {
    c = new (window.AudioContext || window.webkitAudioContext)(); sal = c.createGain(); sal.gain.value = mudo ? 0 : GANA;
    const tope = c.createDynamicsCompressor(); tope.threshold.value = -8; tope.ratio.value = 8; sal.connect(tope).connect(c.destination);
    const canal = v => { const g = c.createGain(); g.gain.value = v; g.connect(sal); return g; }; mus = canal(volumen.musica); fx = canal(volumen.efectos); voz = canal(volumen.voces);
    ruido = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const fondo = (f, q, g, tipo = 'lowpass') => { const s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = ruido; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = q; v.gain.value = g; s.connect(b).connect(v).connect(fx); s.start(0, Math.random()); return v; };
    fondo(110, 0.5, 0.05); fondo(420, 0.4, 0.008); agua = [[fondo(900, 0.3, 0), 0.05], [fondo(5200, 0.4, 0, 'bandpass'), 0.03]];   // aire, ciudad y lluvia en el vidrio
    // el cuarto: un eco corto para las voces
    const eco = c.createConvolver(), im = c.createBuffer(2, c.sampleRate * 0.35, c.sampleRate), eg = c.createGain(); for (let k = 0; k < 2; k++) { const e = im.getChannelData(k); for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * Math.exp(-i / c.sampleRate * 17); } eco.buffer = im; eg.gain.value = 0.11; voz.connect(eco).connect(eg).connect(sal);
    setInterval(musica, 3600); document.addEventListener('visibilitychange', () => document.hidden ? c.suspend() : c.resume());
  } catch (x) { c = null; }
}
export const probarMusica = () => musica(true);
export function lluvia(v) { if (agua && Math.abs((agua.v ?? 0) - v) > 0.01) { agua.v = v; agua.forEach(([g, m]) => g.gain.setTargetAtTime(m * v, c.currentTime, 0.4)); } }

/* ---------- voces ---------- */
let indice = {}; const guardadas = new Map();
export async function cargarVoces() { try { indice = await (await fetch('voz/indice.json')).json(); } catch (x) {} }
// lo que se dice se busca por quién y qué, sin importar las cifras, que solo salen en pantalla
export function claveDe(quien, texto) {
  let t = texto; if (t[0] !== '@') t = t.replace(/<[^>]+>/g, '').toLowerCase().replace(/[-$\d.,%#]*[\d#][\d.,%]*/g, ' 0 ').replace(/[^a-záéíóúüñ0]+/g, ' ').trim();
  let h = 2166136261; for (const k of quien + '|' + t) h = Math.imul(h ^ k.codePointAt(0), 16777619) >>> 0; return h.toString(16).padStart(8, '0');
}
const trae = k => { if (!guardadas.has(k)) guardadas.set(k, fetch(`voz/${k}.mp3`).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).catch(() => null)); return guardadas.get(k); };
export const duracion = (q, t) => indice[claveDe(q, t)] || 0;
// lugar() → { lado: -1..1, cerca: 0..1 }. Devuelve algo con boca(), dur, parar() y fin.
export function decir(quien, texto, lugar) {
  const k = claveDe(quien, texto), dur = indice[k]; if (!dur || !c || !(volumen.voces > 0) || mudo) return null;
  let s, an, tiempo, frec, vivo = true, listo; const h = { dur, fin: new Promise(r => { listo = r; }), parar() { if (!vivo) return; vivo = false; if (s) { const g = s.vol.gain; g.setTargetAtTime(0, c.currentTime, 0.03); s.stop(c.currentTime + 0.15); } mus.gain.setTargetAtTime(volumen.musica, c.currentTime, 0.4); listo(); },
    boca() {
      if (!an) return { abre: 0, ancho: 0 }; if (lugar) { const l = lugar(); s.pan && s.pan.pan.setTargetAtTime(l.lado * 0.6, c.currentTime, 0.1); s.vol.gain.setTargetAtTime(vivo ? l.cerca : 0, c.currentTime, 0.1); }
      an.getFloatTimeDomainData(tiempo); let e = 0; for (const v of tiempo) e += v * v; e = Math.sqrt(e / tiempo.length); an.getFloatFrequencyData(frec);
      const banda = (a, b) => { let m = -120; const q = c.sampleRate / an.fftSize; for (let i = Math.max(1, a / q | 0); i < b / q; i++) m = Math.max(m, frec[i]); return m; };
      const o = banda(300, 900), a = banda(900, 1700), i = banda(1900, 3200);   // o/u: redonda; e/i: estirada
      return { abre: Math.min(1, Math.pow(e * 6.2, 0.75)), ancho: e < 0.012 ? 0 : Math.max(-1, Math.min(1, (Math.max(i, a - 6) - o + 13) / 13)) };
    } };
  mus.gain.setTargetAtTime(volumen.musica * 0.45, c.currentTime, 0.15);
  trae(k).then(b => { if (!b) return h.parar(); if (!vivo) return; s = c.createBufferSource(); s.buffer = b; an = c.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.3; tiempo = new Float32Array(1024); frec = new Float32Array(512); s.vol = c.createGain(); s.vol.gain.value = lugar ? lugar().cerca : 1; s.connect(an); let n = s.connect(s.vol); if (c.createStereoPanner) { s.pan = c.createStereoPanner(); n = n.connect(s.pan); } n.connect(voz); s.onended = () => h.parar(); s.start(); });
  return h;
}

/* ---------- efectos ---------- */
function soplo(f, q, dur, vol, tipo = 'bandpass', cuando = 0, f2) {
  if (!c) return; const t = c.currentTime + cuando, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain();
  s.buffer = ruido; b.type = tipo; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q;
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, dur / 4)); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(v).connect(fx); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
function tono(f, dur, vol, cuando = 0, tipo = 'sine') {
  if (!c) return; const t = c.currentTime + cuando, o = c.createOscillator(), v = c.createGain(); o.type = tipo; o.frequency.value = f;
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(v).connect(fx); o.start(t); o.stop(t + dur + 0.02);
}
export const S = {
  logro: () => [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.35, 0.07, i * 0.09)),
  paso: (v = 1) => { soplo(170 + Math.random() * 60, 1.2, 0.09, 0.22 * v, 'lowpass'); soplo(1500, 1, 0.03, 0.025 * v); },
  puerta: si => { soplo(si ? 1500 : 700, 3, 0.05, 0.22); soplo(si ? 260 : 130, 1, si ? 0.5 : 0.18, si ? 0.07 : 0.6, 'lowpass', si ? 0.08 : 0.55); },
  papel: () => soplo(3200, 0.7, 0.16, 0.13, 'bandpass', 0, 5200),
  deja: () => { soplo(260, 1, 0.07, 0.35, 'lowpass'); soplo(2600, 0.8, 0.05, 0.08); },
  clic: () => soplo(2400, 3, 0.025, 0.2), rueda: () => soplo(3800, 6, 0.018, 0.16),
  pluma: () => soplo(4200 + Math.random() * 900, 2, 0.05, 0.05), marca: () => soplo(1900, 1.4, 0.13, 0.12, 'bandpass', 0, 2600),
  imprime: () => { for (let i = 0; i < 5; i++) soplo(2100, 5, 0.03, 0.16, 'bandpass', i * 0.034); },
  rasga: () => soplo(1400, 0.6, 0.3, 0.4, 'bandpass', 0, 5000), sello: () => { soplo(120, 1, 0.14, 0.9, 'lowpass'); soplo(900, 1, 0.05, 0.2); },
  luz: () => { soplo(1800, 4, 0.02, 0.4); soplo(500, 2, 0.05, 0.3, 'lowpass', 0.01); }, vibra: () => { for (const k of [0, 0.3]) tono(165, 0.18, 0.12, k, 'square'); },
  pago: () => { tono(660, 0.1, 0.08); tono(990, 0.18, 0.08, 0.09); }, no: () => tono(190, 0.16, 0.12, 0, 'triangle')
};
