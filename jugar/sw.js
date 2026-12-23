/* ISEKARD · permite instalar el juego en el móvil (Android / iPhone) y abrirlo aunque falle la conexión
   o aunque GitHub Pages responda "Rate limit exceeded" (error 429) durante un rato.
   - Imágenes, fuentes y sonidos: se guardan la primera vez y después se usan desde el móvil, sin volver a pedirlos.
   - Página, código y estilos: se pide la versión de internet; si no hay red, tarda más de 6 segundos o GitHub responde con un error,
     se usa la última copia guardada.
   Si cambias una imagen de img/ o art/ y quieres que todos la vuelvan a descargar, sube el número de CAJA (isekard-v14…). */
const CAJA = 'isekard-v14';
const FIJO = /\.(png|jpe?g|webp|gif|svg|ico|woff2?|ttf|otf|mp3|ogg|wav)$/i;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const guarda = (r, res) => { if (res && res.ok && res.type === 'basic') { const c = res.clone(); caches.open(CAJA).then(k => k.put(r, c)).catch(() => {}); } return res; };
const copia = r => caches.match(r, { ignoreSearch: true });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; /* el servidor del juego (cuentas, partidas) no se toca */
  if (FIJO.test(u.pathname)) { e.respondWith(copia(r).then(m => m || fetch(r).then(res => guarda(r, res)))); return; }
  e.respondWith(new Promise(ok => {
    let hecho = false; const da = x => { if (!hecho && x) { hecho = true; ok(x); } };
    const tm = setTimeout(() => copia(r).then(da), 6000); /* red muy lenta: la copia guardada */
    fetch(r).then(res => { clearTimeout(tm); if (res.ok) return da(guarda(r, res)); return copia(r).then(m => da(m || res)); }) /* 429, 5xx…: la copia guardada si la hay */
      .catch(() => { clearTimeout(tm); copia(r).then(m => da(m || Response.error())); });
  }));
});
