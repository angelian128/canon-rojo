// Sonidos hechos con el propio navegador, sin archivos.
let c, sal, ruido, mudo = false, compas = 0;
try { mudo = localStorage.getItem('sereno-mudo') === '1'; } catch (x) {}
export function silencio(v) { if (v !== undefined) { mudo = v; try { localStorage.setItem('sereno-mudo', v ? '1' : '0'); } catch (x) {} if (c) sal.gain.setTargetAtTime(v ? 0 : 1.4, c.currentTime, 0.05); } return mudo; }
// música de fondo: piano eléctrico suave, cuatro acordes con séptima y notas sueltas que cambian siempre
const ACORDES = [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 57, 60, 65, 69], [43, 53, 59, 64, 69]], hz = n => 440 * 2 ** ((n - 69) / 12);
function tecla(n, t, dur, vol) { for (const [m, g] of [[1, 1], [2, 0.22], [4, 0.05]]) { const o = c.createOscillator(), v = c.createGain(); o.frequency.value = hz(n) * m; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol * g, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + dur / m ** 0.5); o.connect(v).connect(sal); o.start(t); o.stop(t + dur + 0.05); } }
function musica() {
  if (!c || c.state !== 'running' || mudo || document.hidden) return; const a = ACORDES[compas++ % 4], t = c.currentTime + 0.1;
  if (compas % 24 > 16) return;   // silencios largos para que no canse
  a.forEach((n, i) => tecla(n, t + i * 0.035, 3.4, i ? 0.022 : 0.05)); for (const k of [1.5, 2.25, 3]) if (Math.random() < 0.55) tecla(a[1 + Math.floor(Math.random() * 4)] + 12, t + k, 1.4, 0.02);
}
export function despertar() {
  if (c) { if (c.state === 'suspended') c.resume(); return; }
  try {
    c = new (window.AudioContext || window.webkitAudioContext)(); sal = c.createGain(); sal.gain.value = mudo ? 0 : 1.4; sal.connect(c.destination);
    ruido = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // aire acondicionado y ciudad detrás del vidrio
    for (const [f, q, g] of [[110, 0.5, 0.05], [420, 0.4, 0.008]]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = ruido; s.loop = true; b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q; v.gain.value = g; s.connect(b).connect(v).connect(sal); s.start(); }
    setInterval(musica, 3600); document.addEventListener('visibilitychange', () => document.hidden ? c.suspend() : c.resume());
  } catch (x) { c = null; }
}
function soplo(f, q, dur, vol, tipo = 'bandpass', cuando = 0, f2) {
  if (!c) return; const t = c.currentTime + cuando, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain();
  s.buffer = ruido; b.type = tipo; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q;
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, dur / 4)); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(v).connect(sal); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
function tono(f, dur, vol, cuando = 0, tipo = 'sine') {
  if (!c) return; const t = c.currentTime + cuando, o = c.createOscillator(), v = c.createGain(); o.type = tipo; o.frequency.value = f;
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(v).connect(sal); o.start(t); o.stop(t + dur + 0.02);
}
export const S = {
  logro: () => [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.35, 0.07, i * 0.09)),
  paso: () => { soplo(170 + Math.random() * 60, 1.2, 0.09, 0.22, 'lowpass'); soplo(1500, 1, 0.03, 0.025); },
  papel: () => soplo(3200, 0.7, 0.16, 0.13, 'bandpass', 0, 5200),
  deja: () => { soplo(260, 1, 0.07, 0.35, 'lowpass'); soplo(2600, 0.8, 0.05, 0.08); },
  clic: () => soplo(2400, 3, 0.025, 0.2), rueda: () => soplo(3800, 6, 0.018, 0.16),
  pluma: () => soplo(4200 + Math.random() * 900, 2, 0.05, 0.05), marca: () => soplo(1900, 1.4, 0.13, 0.12, 'bandpass', 0, 2600),
  imprime: () => { for (let i = 0; i < 5; i++) soplo(2100, 5, 0.03, 0.16, 'bandpass', i * 0.034); },
  rasga: () => soplo(1400, 0.6, 0.3, 0.4, 'bandpass', 0, 5000), sello: () => { soplo(120, 1, 0.14, 0.9, 'lowpass'); soplo(900, 1, 0.05, 0.2); },
  luz: () => { soplo(1800, 4, 0.02, 0.4); soplo(500, 2, 0.05, 0.3, 'lowpass', 0.01); }, vibra: () => { for (const k of [0, 0.3]) tono(165, 0.18, 0.12, k, 'square'); },
  pago: () => { tono(660, 0.1, 0.08); tono(990, 0.18, 0.08, 0.09); }, no: () => tono(190, 0.16, 0.12, 0, 'triangle')
};
