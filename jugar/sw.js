/* ISEKARD · permite instalar el juego en el móvil (Android / iPhone) y abrirlo aunque falle la conexión.
   Siempre intenta primero la versión de internet; solo si no hay red usa la última copia guardada. */
const CAJA = 'isekard-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; // el servidor del juego (cuentas, partidas) no se toca
  e.respondWith(fetch(r).then(res => { if (res.ok) { const copia = res.clone(); caches.open(CAJA).then(c => c.put(r, copia)).catch(() => {}); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || Response.error())));
});
