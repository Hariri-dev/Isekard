/* ISEKARD · carga del paquete de contenido.
   Hay dos orígenes: el archivo js/contenido.js que viene con el juego y, si el paquete indica una dirección "ota",
   una copia descargada de internet y guardada en el navegador. Se usa el que tenga el número de versión más alto. */
(function (G) {
'use strict';
const KEY = 'snapo_ota_pack', file = G.SNAPO_CONTENIDO && typeof G.SNAPO_CONTENIDO === 'object' ? G.SNAPO_CONTENIDO : {}, ver = p => +((p && p.version) || 0);
let ota = null; try { ota = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
// la página web descarga el contenido publicado antes de cargar el juego y lo deja en SNAPO_OTA_FRESCO (así enseña siempre lo último, aunque no quepa en el navegador)
const fresco = G.SNAPO_OTA_FRESCO && typeof G.SNAPO_OTA_FRESCO === 'object' ? G.SNAPO_OTA_FRESCO : null;
let P = file, src = 'archivo'; if (ota && typeof ota === 'object' && ver(ota) > ver(P)) { P = ota; src = 'ota'; } if (fresco && ver(fresco) > ver(P)) { P = fresco; src = 'ota'; }
// las habilidades escritas en el editor viajan como texto: aquí se convierten en funciones
const fn = code => { if (typeof code === 'function') return code; if (typeof code !== 'string' || !code.trim()) return null; try { return new Function('j', code); } catch (e) { console.warn('[contenido] habilidad con error de escritura:', e.message); return null; } };
// los archivos pesados (música, imágenes, fuentes) pueden vivir junto a contenido.json en el alojamiento: una ruta que empieza por "ota:" se lee desde allí
const base = String(file.ota || P.ota || '').replace(/[^/]*$/, ''), walk = o => { if (Array.isArray(o)) o.forEach((v, i) => { if (typeof v === 'string') { if (v.startsWith('ota:') && base) o[i] = base + v.slice(4); } else walk(v); }); else if (o && typeof o === 'object') Object.keys(o).forEach(k => { const v = o[k]; if (typeof v === 'string') { if (v.startsWith('ota:') && base) o[k] = base + v.slice(4); } else walk(v); }); };
const PP = JSON.parse(JSON.stringify(P)); walk(PP); if (!PP.servidor && file.servidor) PP.servidor = file.servidor; // un paquete recibido de internet nunca desconecta el juego de su servidor
const cards = (Array.isArray(PP.cartas) ? PP.cartas : []).map(c => { const o = Object.assign({}, c); ['alRevelar', 'continuo', 'finDeTurno'].forEach(k => { const f = fn(o[k]); if (f) o[k] = f; else delete o[k]; }); return o; });
G.SNAPO_PACK = Object.assign({}, PP, { origen: src }); G.SNAPO_CARTAS_NUEVAS = [...(Array.isArray(G.SNAPO_CARTAS_NUEVAS) ? G.SNAPO_CARTAS_NUEVAS : []), ...cards];
const SV = file.servidor || P.servidor || {}, srv = /^https?:\/\//.test(SV.url || '') && String(SV.clave || '').length > 10 ? String(SV.url).replace(/\/+$/, '') : '';
const url = String(file.ota || P.ota || '').trim() || (srv ? srv + '/rest/v1/rpc/contenido_actual' : ''); // sin dirección OTA propia, el contenido publicado desde el editor se lee del servidor
G.SNAPO_OTA = { url, version: ver(P), origen: src, auto: !!srv,
  // descarga el paquete publicado; si es más nuevo que el que se está usando, lo guarda para el próximo arranque y devuelve su versión
  async check() { if (!/^https?:\/\//.test(url)) return 0; const deSrv = srv && url.startsWith(srv + '/rest/'), r = deSrv ? await fetch(url, { method: 'POST', cache: 'no-store', headers: { apikey: SV.clave, 'Content-Type': 'application/json' }, body: '{}' }) : await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw Error('HTTP ' + r.status); const txt = await r.text(), j = JSON.parse(txt.replace(/^\s*window\.SNAPO_CONTENIDO\s*=\s*/, '').replace(/;\s*$/, '')); if (!j || typeof j !== 'object' || ver(j) <= ver(P)) return 0; localStorage.setItem(KEY, JSON.stringify(j)); return ver(j); },
  forget() { localStorage.removeItem(KEY); } };
})(typeof window !== 'undefined' ? window : globalThis);
