/* ISEKARD · conexión con el servidor (un proyecto de Supabase): cuentas, progreso en la nube, hora del servidor, registro de canjes y salas para jugar en línea.
   Solo se activa si el paquete de contenido trae "servidor": { url, clave }. Sin eso el juego funciona como siempre, guardando en el navegador. */
(function (G) {
'use strict';
const cfg = (G.SNAPO_PACK || {}).servidor || {}, URL0 = String(cfg.url || '').trim().replace(/\/+$/, ''), KEY = String(cfg.clave || '').trim(), on = /^https?:\/\//.test(URL0) && KEY.length > 10, SK = 'snapo_sesion';
let ses = null; try { ses = JSON.parse(localStorage.getItem(SK)); } catch (e) {} if (!ses || !ses.access_token || !ses.uid) ses = null;
const keep = () => { try { if (ses) localStorage.setItem(SK, JSON.stringify(ses)); else localStorage.removeItem(SK); } catch (e) {} };
const setSes = j => { ses = { access_token: j.access_token, refresh_token: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user.id, email: j.user.email }; keep(); };
async function req(path, o = {}) { const h = { apikey: KEY, 'Content-Type': 'application/json' }; if (o.auth !== false && ses) h.Authorization = 'Bearer ' + ses.access_token; /* sin sesión basta la clave pública en "apikey" */ if (o.prefer) h.Prefer = o.prefer;
  const c = new AbortController(), tm = setTimeout(() => c.abort(), 10000);
  try { const r = await fetch(URL0 + path, { method: o.method || 'GET', headers: h, body: o.body ? JSON.stringify(o.body) : undefined, signal: c.signal, cache: 'no-store', keepalive: !!o.keep }), tx = await r.text(); let j = null; try { j = tx ? JSON.parse(tx) : null; } catch (e) {}
    if (!r.ok) { const e = Error((j && (j.msg || j.message || j.error_description || j.error)) || 'HTTP ' + r.status); e.status = r.status; throw e; } return j; }
  catch (e) { if (!e.status) e.red = true; throw e; } finally { clearTimeout(tm); } }
async function fresh() { if (!ses) return false; if (ses.exp - Date.now() > 60000) return true;
  try { setSes(await req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: ses.refresh_token } })); return true; } catch (e) { if (e.status >= 400 && e.status < 500) { ses = null; keep(); } throw e; } }
async function call(path, o) { if (!(await fresh())) { const e = Error('sin sesión'); e.status = 401; throw e; } return req(path, o); }
const q = encodeURIComponent, min = { prefer: 'return=minimal' };
G.NUBE = { on, user: () => ses ? { uid: ses.uid, email: ses.email } : null,
  async entrar(email, pass) { setSes(await req('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email, password: pass } })); },
  // devuelve true si la cuenta ya puede entrar, o false si el servidor pide confirmar el correo antes
  // devuelve true si la cuenta ya puede entrar, false si el servidor pide confirmar el correo antes, o 'existe' si ese correo ya tenía cuenta
  async registrar(email, pass) { const j = await req('/auth/v1/signup', { method: 'POST', auth: false, body: { email, password: pass } }); if (j && j.access_token) { setSes(j); return true; } const u = (j && j.user) || j; if (u && Array.isArray(u.identities) && !u.identities.length) return 'existe'; return false; },
  // contraseña olvidada: el servidor envía un correo con un código (y un enlace); con cualquiera de los dos se abre sesión y se pone la contraseña nueva
  // (el enlace del correo lleva a una página del servidor que enseña un código corto; ese código solo sirve junto con la clave que se guarda aquí)
  async recuperar(email) { const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), v = b64(crypto.getRandomValues(new Uint8Array(48))); let ch = v, how = 'plain';
    try { ch = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))); how = 's256'; } catch (e) {} try { localStorage.setItem('snapo_pkce', v); } catch (e) {}
    return req('/auth/v1/recover', { method: 'POST', auth: false, body: { email, code_challenge: ch, code_challenge_method: how } }); },
  async nuevaClave(email, codigo, pass) { const c = String(codigo).trim(), m = c.match(/[?&#]token(?:_hash)?=([^&#\s]+)/);
    if (m) setSes(await req('/auth/v1/verify', { method: 'POST', auth: false, body: { type: 'recovery', token_hash: decodeURIComponent(m[1]) } }));
    else { const ac = await req('/rest/v1/rpc/canjear_codigo', { method: 'POST', auth: false, body: { p_n: c } }); if (!ac) { const e = Error('código'); e.status = 400; throw e; } let v = ''; try { v = localStorage.getItem('snapo_pkce') || ''; } catch (e) {}
      setSes(await req('/auth/v1/token?grant_type=pkce', { method: 'POST', auth: false, body: { auth_code: ac, code_verifier: v } })); }
    await req('/auth/v1/user', { method: 'PUT', body: { password: pass } }); try { localStorage.removeItem('snapo_pkce'); } catch (e) {} },
  salir() { ses = null; keep(); },
  async cargar() { const r = await call(`/rest/v1/jugadores?id=eq.${ses.uid}&select=pid,nombre,progreso`); return (r && r[0]) || null; },
  // el servidor revisa lo ganado desde el último guardado; responde { ok: true } o { ok: false, motivo, progreso }
  guardar(S, alSalir) { return call('/rest/v1/rpc/guardar_progreso', { method: 'POST', keep: !!alSalir, body: { p: S, p_nombre: S.name, p_pid: S.pid } }); }, // alSalir: la petición sigue viva aunque se cierre o recargue la página
  reporte(tipo, texto, info) { return call('/rest/v1/rpc/enviar_reporte', { method: 'POST', body: { p_tipo: tipo, p_texto: texto, p_info: info || {} } }); },
  // solo cuentas administradoras: lista de reportes (null si la cuenta no lo es) y cambio de estado ('nuevo' | 'resuelto' | 'borrado')
  reportes() { return call('/rest/v1/rpc/ver_reportes', { method: 'POST', body: {} }); },
  marcarReporte(n, estado) { return call('/rest/v1/rpc/marcar_reporte', { method: 'POST', body: { p_n: n, p_estado: estado } }); },
  // el editor publica el contenido para todos los jugadores (solo cuentas administradoras). Responde { ok, version } o { ok: false, motivo: 'permiso' }
  publicar(pack) { return call('/rest/v1/rpc/publicar_contenido', { method: 'POST', body: { p: pack } }); },
  // el editor sube una imagen (o un sonido o una fuente) al almacén "contenido" del servidor y recibe su enlace público. Solo cuentas administradoras.
  // El nombre es la huella del archivo: si ya estaba subido, el servidor dice "Duplicate" y se usa el que hay.
  async subir(nombre, blob, tipo) { if (!(await fresh())) { const e = Error('sin sesión'); e.status = 401; throw e; } const pub = URL0 + '/storage/v1/object/public/contenido/' + nombre;
    const c = new AbortController(), tm = setTimeout(() => c.abort(), 60000);
    try { const r = await fetch(URL0 + '/storage/v1/object/contenido/' + nombre, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + ses.access_token, 'Content-Type': tipo, 'cache-control': 'max-age=31536000', 'x-upsert': 'false' }, body: blob, signal: c.signal }), tx = await r.text();
      if (r.ok || r.status === 409 || /Duplicate|already exists/i.test(tx)) return pub; const e = Error((() => { try { const j = JSON.parse(tx); return j.message || j.error || 'HTTP ' + r.status; } catch (x) { return 'HTTP ' + r.status; } })()); e.status = r.status; throw e; }
    catch (e) { if (!e.status) e.red = true; throw e; } finally { clearTimeout(tm); } },
  // primer nombre gratis; después cuesta lingotes, que descuenta el servidor. Responde { ok } o { ok: false, motivo: 'repetido' | 'lingotes' | 'formato' }
  // gremios: todas las acciones pasan por funciones del servidor (gremio_estado, gremio_crear, gremio_unirse…)
  gremio(f, b) { if (!/^[a-z_]+$/.test(f)) throw Error('gremio'); return call('/rest/v1/rpc/gremio_' + f, { method: 'POST', body: b || {} }); },
  nombre(n) { return call('/rest/v1/rpc/cambiar_nombre', { method: 'POST', body: { p_nombre: n } }); },
  async hora() { const t0 = Date.now(), ms = await req('/rest/v1/rpc/ahora', { method: 'POST', body: {} }); return +ms - (t0 + Date.now()) / 2; }, // diferencia entre la hora del servidor y la de este ordenador
  // compras con dinero real ya pagadas que aún no se han entregado a esta cuenta, y marcar una como entregada (el servidor solo lo acepta una vez)
  compras() { return call('/rest/v1/rpc/compras_pendientes', { method: 'POST', body: {} }); },
  entregar(n) { return call('/rest/v1/rpc/entregar_compra', { method: 'POST', body: { p_n: n } }); },
  canje(S, mensaje) { return call('/rest/v1/rpc/canjear', { method: 'POST', body: { p_mensaje: mensaje, p_nombre: S.name, p_pid: S.pid } }); },
  // canal en tiempo real del servidor (Supabase Realtime): lo que envía un jugador le llega al otro pasando por el servidor.
  // Así las partidas en línea funcionan en cualquier red (wifi, datos del móvil...), cosa que la conexión directa entre navegadores no garantiza.
  // Devuelve { send(obj), close(), onjoin, onmsg(obj), onclose }.
  canal(tema) { const T = 'realtime:' + tema, C = { onjoin: null, onmsg: null, onclose: null }; let ws = null, ref = 0, hb = 0, dentro = false, fin = false, caidas = 0;
    const tx = (topic, event, payload) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref) })); };
    const abrir = () => { try { ws = new WebSocket(URL0.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + q(KEY) + '&vsn=1.0.0'); } catch (e) { fin = true; if (C.onclose) C.onclose(); return; }
      ws.onopen = () => { tx(T, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, private: false } }); clearInterval(hb); hb = setInterval(() => tx('phoenix', 'heartbeat', {}), 25000); };
      ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (!m || m.topic !== T) return;
        if (m.event === 'phx_reply' && !dentro) { if (m.payload && m.payload.status === 'ok') { dentro = true; caidas = 0; if (C.onjoin) C.onjoin(); } else { C.close(); if (C.onclose) C.onclose(); } }
        else if (m.event === 'broadcast' && m.payload && m.payload.event === 'm' && C.onmsg) C.onmsg(m.payload.payload); };
      ws.onclose = () => { clearInterval(hb); dentro = false; if (fin) return; if (++caidas > 4) { fin = true; if (C.onclose) C.onclose(); return; } setTimeout(() => { if (!fin) abrir(); }, 1200); }; }; // si se cae la conexión se vuelve a entrar (hasta 4 veces seguidas)
    C.send = o => { if (dentro) tx(T, 'broadcast', { type: 'broadcast', event: 'm', payload: o }); }; C.close = () => { fin = true; clearInterval(hb); const w = ws; ws = null; try { if (w) w.close(); } catch (e) {} }; abrir(); return C; },
  sala: {
    crear(codigo, oferta, publica) { return call('/rest/v1/salas', { method: 'POST', ...min, body: { codigo, anfitrion: ses.uid, oferta, publica: !!publica, estado: 'esperando' } }); },
    async leer(codigo) { const r = await call(`/rest/v1/salas?codigo=eq.${q(codigo)}&select=codigo,oferta,respuesta,estado,creada`); return (r && r[0]) || null; },
    responder(codigo, respuesta) { return call(`/rest/v1/salas?codigo=eq.${q(codigo)}`, { method: 'PATCH', ...min, body: { respuesta, estado: 'lista' } }); },
    // la sala pública más antigua que sigue esperando (creada en los últimos dos minutos y medio y que no sea mía)
    async buscar(prefijo) { const r = await call(`/rest/v1/salas?publica=eq.true&estado=eq.esperando&anfitrion=neq.${ses.uid}&creada=gt.${q(new Date(Date.now() - 150000).toISOString())}&codigo=${prefijo ? 'like.' + q(prefijo) + '*' : 'not.like.EV*'}&select=codigo,creada&order=creada.asc&limit=1`); /* prefijo: cola de un modo especial (sus salas empiezan por EV…); sin prefijo, la cola normal, que no ve esas salas */ return (r && r[0]) || null; },
    // me la quedo: solo lo consigue un jugador, porque deja de estar "esperando"
    async tomar(codigo) { const r = await call(`/rest/v1/salas?codigo=eq.${q(codigo)}&estado=eq.esperando`, { method: 'PATCH', prefer: 'return=representation', body: { estado: 'tomada' } }); return (r && r[0]) || null; },
    borrar(codigo) { return call(`/rest/v1/salas?codigo=eq.${q(codigo)}`, { method: 'DELETE', ...min }); } } };
})(window);
