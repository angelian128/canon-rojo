// Todo el sonido se hace aquí, sin archivos.
let ac, sal, mus, on = true, paso = 0, cita = 0; const LL = 'lupe-sonido'; try { on = localStorage.getItem(LL) !== '0'; } catch { /* sin guardado */ }
export const suena = () => on;
export function despierta() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); sal = ac.createGain(); sal.gain.value = on ? 0.55 : 0; sal.connect(ac.destination); mus = ac.createGain(); mus.gain.value = 0.3; mus.connect(sal); cita = ac.currentTime + 0.1; setInterval(musica, 120); } if (ac.state === 'suspended') ac.resume(); }
export function alterna() { on = !on; try { localStorage.setItem(LL, on ? '1' : '0'); } catch { /* */ } despierta(); sal.gain.setTargetAtTime(on ? 0.55 : 0, ac.currentTime, 0.04); return on; }
function nota(f, t, d, v, tipo = 'triangle', a = sal, f2) { const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(a); o.start(t); o.stop(t + d + 0.02); }
function soplo(t, d, v, fr, a = sal) { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fr; g.gain.value = v; s.connect(f).connect(g).connect(a); s.start(t); }
const h = n => 440 * 2 ** ((n - 69) / 12), AC = [[48, 64, 67, 71], [45, 60, 64, 67], [50, 60, 65, 69], [43, 59, 65, 69]], ME = [76, 0, 79, 76, 0, 74, 72, 0, 72, 0, 76, 72, 0, 69, 0, 0, 77, 0, 81, 77, 0, 76, 74, 0, 74, 0, 71, 74, 0, 79, 0, 0];
function musica() { if (!on || document.hidden) { cita = ac.currentTime + 0.1; return; } while (cita < ac.currentTime + 0.35) { const p = paso % 32, a = AC[paso >> 3 & 3], t = cita; if (p % 4 === 0) nota(h(a[0] - (p % 8 ? 5 : 0)), t, 0.32, 0.3, 'triangle', mus); if (p % 4 === 2) for (const n of a.slice(1)) nota(h(n), t, 0.16, 0.08, 'triangle', mus); if (ME[p] && (paso >> 5) % 3) nota(h(ME[p]), t, 0.26, 0.11, 'sine', mus); soplo(t, 0.04, p % 2 ? 0.05 : 0.09, 7000, mus); paso++; cita += p % 2 ? 0.17 : 0.21; } }
let ult = 0;
export function sfx(q) {
  if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime;
  if (q === 'venta') { if (t - ult < 0.09) return; ult = t; nota(1320, t, 0.1, 0.09, 'sine'); nota(1760, t + 0.06, 0.16, 0.09, 'sine'); }
  else if (q === 'cafe') { soplo(t, 0.22, 0.16, 3200); nota(240, t, 0.09, 0.16, 'sine', sal, 160); }
  else if (q === 'compra') { nota(220, t, 0.12, 0.25, 'sine', sal, 110); [523, 659, 784].forEach((f, i) => nota(f, t + 0.05 + i * 0.06, 0.18, 0.12)); }
  else if (q === 'logro') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nota(f, t + i * 0.11, 0.3, 0.16));
  else if (q === 'no') nota(200, t, 0.16, 0.14, 'triangle', sal, 130); else nota(620, t, 0.06, 0.1, 'sine', sal, 780);
}
