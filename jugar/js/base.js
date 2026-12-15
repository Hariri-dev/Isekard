/* ISEKARD · valores de fábrica que comparten el juego y el editor: iconos, economía, misiones, conquista y calendario del pase.
   El paquete de contenido (contenido.js) puede cambiar cualquiera de ellos; aquí está lo que vale cuando no dice nada. */
(function (G) {
'use strict';
// NOMBRE DEL JUEGO de fábrica. Para cambiarlo sin tocar código: editor > Aspecto > Nombre del juego
const NOMBRE = 'ISEKARD';
const nombre = pack => { const n = pack && pack.juego && typeof pack.juego.nombre === 'string' ? pack.juego.nombre.replace(/[<>]/g, '').trim().slice(0, 24) : ''; return n || NOMBRE; };
// ICONO DEL JUEGO (el de la pestaña del navegador y el de «añadir a pantalla de inicio»). Para cambiarlo sin tocar código: editor > Nombre e icono del juego
const icono = pack => { const u = pack && pack.juego && typeof pack.juego.icono === 'string' ? pack.juego.icono.trim() : ''; return /^data:image\/(png|webp|jpeg|gif|svg\+xml)[;,]/i.test(u) || /^https:\/\/[^"'<>\s]+$/i.test(u) ? u : ''; };
const ponIcono = pack => { const u = icono(pack); if (!u || typeof document === 'undefined') return false; ['icon', 'apple-touch-icon'].forEach(r => { let l = document.querySelector('link[rel="' + r + '"]'); if (!l) { l = document.createElement('link'); l.rel = r; document.head.append(l); } l.removeAttribute('type'); l.href = u; }); return true; };
// MODOS ESPECIALES (uno por semana) y EVENTOS DE TEMPORADA de fábrica. Se cambian en el editor > Eventos
const MODOS = [['draft', 'Draft'], ['colina', 'Rey de la colina'], ['cafe', 'Café de apuestas'], ['prehechos', 'Mazos prehechos'], ['rapido', 'Partida rápida']];
const EVENTOS = [
  { id: 'navidad', n: { es: 'Navidad', en: 'Christmas', zh: '圣诞节', ja: 'クリスマス', ko: '크리스마스' }, desde: '12-01', hasta: '01-06', pSkin: 800, modos: ['prehechos', 'rapido', 'colina'], col: ['#c81c30', '#1f8a4c'], skin: 'navidad', skin2: 'invierno', bordes: ['navidad', 'nevada'] },
  { id: 'lunar', n: { es: 'Año Nuevo Lunar', en: 'Lunar New Year', zh: '春节', ja: '旧正月', ko: '설날' }, desde: '01-20', hasta: '02-20', modos: ['colina', 'cafe', 'draft'], col: ['#c81c24', '#d89a1c'], skin: 'lunar', skin2: 'jade', bordes: ['farolillo'] },
  { id: 'verano', n: { es: 'Verano', en: 'Summer', zh: '夏日', ja: '夏', ko: '여름' }, desde: '07-01', hasta: '08-31', modos: ['rapido', 'prehechos', 'draft'], col: ['#1fa8c8', '#e0a01c'], skin: 'verano', skin2: 'tropical', bordes: ['tropical'] },
  { id: 'halloween', n: { es: 'Halloween', en: 'Halloween', zh: '万圣节', ja: 'ハロウィン', ko: '핼러윈' }, desde: '10-18', hasta: '11-02', modos: ['cafe', 'draft', 'colina'], col: ['#e0601a', '#5a2a9a'], skin: 'halloween', skin2: 'vampiro', bordes: ['calabaza'] }];
const ICONOS = [
  { k: 'creditos', n: 'Créditos', t: 'ico', c: 'coin' }, { k: 'boosters', n: 'Boosters', t: 'ico', c: 'boost' }, { k: 'lingotes', n: 'Lingotes', t: 'ico', c: 'bar' }, { k: 'puntos', n: 'Puntos de personaje', t: 'ico', c: 'pp' }, { k: 'xp', n: 'Puntos de pase', t: 'ico', c: 'xp' }, { k: 'cofre', n: 'Cofre', t: 'cofre' }, { k: 'nivelColeccion', n: 'Nivel de colección (el número va encima, en la parte de abajo)', t: 'cl' },
  { k: 'tienda', n: 'Menú · Tienda', t: 'nav', tab: 'shop', g: '◈' }, { k: 'coleccion', n: 'Menú · Colección', t: 'nav', tab: 'collection', g: '❖' }, { k: 'jugar', n: 'Menú · Jugar', t: 'nav', tab: 'play', g: '▶' }, { k: 'modos', n: 'Menú · Modos', t: 'nav', tab: 'modes', g: '⚑' }, { k: 'pase', n: 'Menú · Pase', t: 'nav', tab: 'pass', g: '★' }, { k: 'misiones', n: 'Menú · Misiones', t: 'nav', tab: 'missions', g: '✔' },
  { k: 'buzon', n: 'Botón · Buzón', t: 'btn', s: '#mailBtn', g: '✉' }, { k: 'sonido', n: 'Botón · Sonido (en partida)', t: 'btn', s: '#gMute', g: '♪' }, { k: 'ajustes', n: 'Botón · Ajustes', t: 'btn', s: '#setBtn', g: '⚙' },
  { k: 'conquista', n: 'Puntos de conquista', t: 'ico', c: 'cqp' }, { k: 'energia', n: 'Energía (en partida; el número va encima)', t: 'css', s: '.energy', def: 'img/energia.svg' }, { k: 'omen', n: 'Cubos de OMEN (en partida y al recibir los cubos al final; el número va encima)', t: 'css', s: '.snap', x: '.ov-cube', def: 'img/omen.svg' },
  ...[['Bronce', '0'], ['Plata', '1'], ['Oro', '2'], ['Esmeralda', 'E'], ['Diamante', '3'], ['Leyenda', '4'], ['Omega', '5'], ['Infinito', '6']].map(r => ({ k: 'rango' + r[1], n: 'Rango · ' + r[0], t: 'img' })),
  ...['Gratuita', 'Plata', 'Oro', 'Diamante'].map((n, i) => ({ k: 'entrada' + i, n: 'Entrada de conquista · ' + n, t: 'img' })),
  ...MODOS.map(m => ({ k: 'modo_' + m[0], n: 'Emblema del modo · ' + m[1], t: 'img' })), { k: 'modo_conq', n: 'Emblema del modo · Conquista', t: 'img' }];
const url = v => String(v || '').replace(/["\\\n\r]/g, '');
// estilo para pintar un icono de moneda o el cofre con una imagen propia
const icoStyle = v => `background:url("${url(v)}") center/contain no-repeat;clip-path:none;border:0;border-radius:0;box-shadow:none`;
// aplica al juego los iconos del paquete
function aplicar(ic) { if (!ic || typeof ic !== 'object') return; let css = '.uic{width:1.2em;height:1.2em;object-fit:contain;vertical-align:-.22em;display:inline-block}';
  ICONOS.forEach(d => { const v = ic[d.k]; if (!v || typeof v !== 'string') return; const imp = icoStyle(v).replace(/;/g, '!important;') + '!important';
    if (d.t === 'cl') css += `:root{--clbg:url("${url(v)}")}`; else if (d.t === 'ico') css += `.ico.${d.c}{${imp}}`; else if (d.t === 'cofre') css += `.chest{${imp}}.chest::before,.chest::after{display:none!important}`;
    else if (d.t === 'img') return; /* rangos y entradas: los pinta el juego leyendo el paquete */ else if (d.t === 'css') css += `${d.s}${d.x ? ',' + d.x : ''}{${imp}}${d.s}::before,${d.s}::after{display:none!important}`;
    else { const img = () => { const i = document.createElement('img'); i.className = 'uic'; i.alt = ''; i.src = v; return i; };
      if (d.t === 'nav') { const b = document.querySelector(`#nav button[data-tab="${d.tab}"] i`); if (b) { b.textContent = ''; b.append(img()); } }
      else document.querySelectorAll(d.s).forEach(b => { [...b.childNodes].forEach(n => { if (n.nodeType === 3) n.remove(); }); b.prepend(img()); }); } });
  const st = document.createElement('style'); st.textContent = css; document.head.append(st); }
const ECO = { diario: 50, victoria: 5, boostVictoria: 12, boostEmpate: 8, boostDerrota: 6, misionesDia: 6, cqVidas: 8, buscarSeg: 120, turnoSeg: 45, cofreMisBoosters: 20, cofreMisCreditos: 25, cofreMisPuntos: 15, cofreMisLingotes: 10, cofreMisBorde: 1, cofreMisPlata: 1, cofreMisOro: 1, skinRepetida: 100, tituloRepetido: 50, precioCarta: 600, precioSobre: 400, precioReverso: 200, precioBorde: 500, precioIcono: 150, precioNombre: 1200, skinN: 600, skinR: 800, skinSR: 1000, skinSSR: 1300, skinSSSR: 1700, skinMR: 2200, mejoraB1: 10, mejoraC1: 25, mejoraB2: 150, mejoraC2: 50, mejoraB3: 300, mejoraC3: 100, mejoraB4: 500, mejoraC4: 200 };
const MIS = { games: [3, { g: 100, xp: 10 }], wins: [2, { g: 150, bars: 50, xp: 20 }], locs: [5, { g: 100, xp: 10 }], cost: [6, { g: 75, xp: 5 }], faction: [5, { g: 75, xp: 5 }], snap: [2, { g: 100, xp: 10 }], upgrade: [1, { g: 100, bars: 50, xp: 15 }], cubes: [4, { g: 150, xp: 20 }] }; // los puntos de pase de una misión van de 5 a 20
const MISN = { games: 'Jugar partidas', wins: 'Ganar partidas', locs: 'Ganar ubicaciones', cost: 'Jugar cartas de un coste', faction: 'Jugar cartas de una facción', snap: 'Lanzar OMEN', upgrade: 'Mejorar cartas', cubes: 'Ganar cubos' };
const CQP = { cq0: 40, cq1: 150, cq2: 350, cq3: 900 }, CQSHOP = { g: 40, b: 50, xp: 60, pp: 80, bars: 90, tk1: 120, tk2: 300, tk3: 650, titulo: 250, cofre: 10 }; // puntos de conquista por ganar cada torneo entero, y precios de la tienda de conquista
const CQ = { cq0: {}, cq1: {}, cq2: {}, cq3: {} }, CQN = { cq0: 'Torneo Gratuito (1 partida)', cq1: 'Torneo de Plata (2 partidas)', cq2: 'Torneo de Oro (3 partidas)', cq3: 'Torneo de Diamante (5 partidas)' };; // premio extra por ganar cada torneo, además de los puntos de conquista
// calendario: semanas desde el lunes 30-11-2026; una temporada de pase dura 3 semanas
// títulos de jugador. inicio: los tiene todo el mundo · conquista: salen 2 por temporada en la tienda de Conquista · pase: uno en el pase de cada temporada · cofre: salen en los cofres
const TITULOS = [
  { id: 'novato', es: 'Recién invocado', en: 'Freshly Summoned', origen: 'inicio' }, { id: 'aprendiz', es: 'Aprendiz de invocador', en: 'Apprentice Summoner', origen: 'inicio' }, { id: 'bicho', es: 'Bicho feo, no te entiendo', en: 'Ugly bug, I don\'t get you', origen: 'inicio' },
  { id: 'azote', es: 'Azote de torneos', en: 'Scourge of Tournaments', origen: 'conquista' }, { id: 'treszonas', es: 'Señor de las tres zonas', en: 'Lord of the Three Zones', origen: 'conquista' }, { id: 'entradas', es: 'Coleccionista de entradas', en: 'Ticket Hoarder', origen: 'conquista' }, { id: 'vidas', es: 'Vidas de sobra', en: 'Lives to Spare', origen: 'conquista' },
  { id: 'rompe', es: 'Rompetorneos', en: 'Tournament Breaker', origen: 'conquista' }, { id: 'firme', es: 'Nunca se retira', en: 'Never Retreats', origen: 'conquista' }, { id: 'conquis', es: 'Conquistador de otro mundo', en: 'Otherworld Conqueror', origen: 'conquista' }, { id: 'ochoymedia', es: 'Ocho vidas y media', en: 'Eight and a Half Lives', origen: 'conquista' },
  { id: 'viajero', es: 'Viajero de otro mundo', en: 'Otherworld Traveler', origen: 'pase' }, { id: 'heroe', es: 'Héroe a tiempo parcial', en: 'Part-Time Hero', origen: 'pase' }, { id: 'nivel1', es: 'Reencarnado a nivel 1', en: 'Reincarnated at Level 1', origen: 'pase' }, { id: 'prota', es: 'Protagonista sin querer', en: 'Accidental Protagonist', origen: 'pase' },
  { id: 'presagio', es: 'Ojo del presagio', en: 'Eye of the Omen', origen: 'cofre' }, { id: 'suerte', es: 'Suerte de principiante', en: 'Beginner\'s Luck', origen: 'cofre' }, { id: 'cofres', es: 'Abrecofres profesional', en: 'Professional Chest Opener', origen: 'cofre' }, { id: 'slimes', es: 'Amigo de los slimes', en: 'Friend of Slimes', origen: 'cofre' }, { id: 'villano', es: 'Villano de relleno', en: 'Filler Villain', origen: 'cofre' }];
const WEEK = 6048e5, EPOCH = new Date(2026, 10, 30).getTime(), temporada = n => ({ desde: EPOCH + (n - 1) * 3 * WEEK, hasta: EPOCH + n * 3 * WEEK });
// recompensa de fábrica de cada nivel del pase (20 niveles): 8 = carta de la temporada, 14 = borde, 20 = skin de esa carta
function pasoPase(n) { if (n === 8) return { tipo: 'carta' }; if (n === 11) return { tipo: 'titulo' }; if (n === 14) return { tipo: 'borde' }; if (n === 20) return { tipo: 'skin' }; const k = (n - 1) % 4, tier = Math.floor((n - 1) / 4);
  return k === 0 ? { tipo: 'boosters', cantidad: 20 + tier * 5 } : k === 1 ? { tipo: 'creditos', cantidad: 150 + tier * 50 } : k === 2 ? { tipo: 'puntos', cantidad: 100 + (tier >= 2 ? 50 : 0) + (tier >= 4 ? 50 : 0) } : { tipo: 'lingotes', cantidad: 100 + tier * 25 }; }
// Plan de cartas de fábrica. Cada carta nueva sale primero en un pase de temporada, luego en el sobre de expansión (la temporada siguiente), después en la tienda semanal y, al final, en el sobre de su tier.
//   PASSC: cartas principales de los pases 1 a 17 · RES: cartas guardadas para los pases siguientes (no salen antes en la tienda) · SHOPC: orden de la tienda semanal
//   XP_REL: las 18 cartas de la expansión (vx), 3 por pase a partir de la temporada 2 (índice 1), en los niveles 4, 12 y 16 de la senda gratis
const XP_REL = { vx01: 1, vx04: 1, vx15: 1, vx02: 2, vx07: 2, vx13: 2, vx03: 3, vx10: 3, vx14: 3, vx05: 4, vx06: 4, vx12: 4, vx08: 5, vx11: 5, vx16: 5, vx09: 6, vx17: 6, vx18: 6 }, RES_N = 24, XP_LV = [4, 12, 16];
function planCartas(CARDS) {
  const XS = CARDS.filter(c => c.extra).sort((a, b) => a.rel - b.rel), PASSC = XS.slice(0, 17), r = XS.slice(17).filter(c => !c.free), g = [r.filter(c => !c.animal && c.id[0] === 'x'), r.filter(c => c.animal), r.filter(c => !c.animal && c.id[0] !== 'x')], S0 = [];
  for (let i = 0; S0.length < r.length; i++) g.forEach(l => { if (l[i]) S0.push(l[i]); }); // la tienda semanal alterna personajes, animales y cartas nuevas
  const RES = []; for (let i = S0.length - 2; i >= 0 && RES.length < RES_N; i--) RES.push(S0[i]); // la última se quedó en la tienda la primera semana: se respeta
  const rs = new Set(RES.map(c => c.id)), SHOPC = S0.filter(c => !rs.has(c.id)), XPC = CARDS.filter(c => c.xpn && XP_REL[c.id] != null);
  const plan = p => ({ carta: (p < PASSC.length ? PASSC[p] : RES.length ? RES[(p - PASSC.length) % RES.length] : PASSC[p % PASSC.length]).id, extra: XPC.filter(c => XP_REL[c.id] === p).map(c => c.id) });
  const pasos = p => { const L = Array.from({ length: 20 }, (_, i) => pasoPase(i + 1)); plan(p).extra.slice(0, XP_LV.length).forEach((id, i) => { L[XP_LV[i] - 1] = { tipo: 'carta', carta: id }; }); return L; };
  return { PASSC, SHOPC, RES, plan, pasos, XP_REL };
}
const FONDOS_PERFIL = [{ id: 'nebulosa', nombre: 'Nebulosa', colores: ['#3a2a8a', '#8a3a9e', '#ff5fa2'] }, { id: 'oceano', nombre: 'Océano', colores: ['#0b2a6a', '#1f6fd0', '#4fe0ff'] }, { id: 'bosque', nombre: 'Bosque', colores: ['#0f3a2a', '#1f8a5a', '#9fe870'] }, { id: 'atardecer', nombre: 'Atardecer', colores: ['#5a1a6a', '#e8502a', '#ffc24a'] }, { id: 'medianoche', nombre: 'Medianoche', colores: ['#0a0626', '#1d1a5a', '#4a3aa8'] }, { id: 'tesoro', nombre: 'Tesoro', colores: ['#6a3a08', '#d89a1a', '#fff0a8'] }];
G.SNAPO_BASE = { MODOS, EVENTOS, TITULOS, CQP, CQSHOP, NOMBRE, nombre, icono, ponIcono, FONDOS_PERFIL, ICONOS, icoStyle, aplicar, ECO, MIS, MISN, CQ, CQN, WEEK, EPOCH, temporada, pasoPase, planCartas };
})(window);
