// Permite jugar sin internet. Pide siempre la versión nueva; si no hay red (o tarda), usa la guardada.
const CAJA = 'canonrojo-9';
const BASE = ['./', 'juego.css', 'datos.js', 'giro.js', 'misiones.js', 'historia.js', 'habilidades.js', 'mundo.js', 'sonidos.js', 'sonido.js', 'juego.js', 'manifest.webmanifest', 'icono-192.png',
  'img/arena.webp', 'img/barro.webp', 'img/mancha.png', 'img/est.webp', 'img/est_s.webp', 'img/her.webp', 'img/her_s.webp', 'img/mon.webp', 'img/mon_s.webp', 'img/jef.webp', 'img/jef_s.webp',
  'img/lan.webp', 'img/lan_s.webp', 'img/mar.webp', 'img/mar_s.webp', 'img/arc.webp', 'img/arc_s.webp'];
// el sonido se guarda aparte: si falla, el juego se instala igual
const SONIDO = ['efectos', 'tema', 'dia', 'lejos', 'noche', 'pelea', 'jefe'].map(n => 'son/' + n + '.mp3');
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE).then(() => Promise.all(SONIDO.map(u => c.add(u).catch(() => {}))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('canonrojo-') && x !== CAJA).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), propio = u.origin === location.origin, letra = /(^|\.)(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || !(propio || letra)) return;
  e.respondWith((async () => {
    const c = await caches.open(CAJA), viejo = await c.match(e.request, {ignoreSearch: propio});
    if (letra && viejo) return viejo;
    const red = fetch(e.request, propio ? {cache: 'no-cache'} : undefined).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; });
    if (!viejo) return red;
    red.catch(() => {});
    return Promise.race([red, new Promise(ok => setTimeout(() => ok(viejo), 6000))]).catch(() => viejo);
  })());
});
