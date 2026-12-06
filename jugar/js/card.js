/* ISEKARD · composición de la carta (marco, escena de fondo, personaje, placa y pie) */
(function (G) {
'use strict';
const { draw, lite, dark, mix, topOf } = G.CHIBI;
let UID = 0;
const FACTIONS = {
  nebula: { es: 'Nébula', en: 'Nebula', frame: '#9a86f0', plate: '#4a32a8', ink: '#24154f', glow: '#ffd76a', name: ['#ffffff', '#ffc4ea'] },
  sol: { es: 'Sol', en: 'Sun', frame: '#ffb84d', plate: '#c84a1c', ink: '#4a1a12', glow: '#fff6c8', name: ['#ffffff', '#ffe58a'] },
  marea: { es: 'Marea', en: 'Tide', frame: '#58c8ee', plate: '#1855b0', ink: '#0d2152', glow: '#fff6a8', name: ['#ffffff', '#a8f0ff'] },
  brote: { es: 'Brote', en: 'Sprout', frame: '#7ed66a', plate: '#1f8a4c', ink: '#123a24', glow: '#ffffff', name: ['#ffffff', '#e2ff9a'] },
  brasa: { es: 'Brasa', en: 'Ember', frame: '#ff6f7d', plate: '#a81f3c', ink: '#3d0f24', glow: '#ffe45c', name: ['#ffffff', '#ffd0a8'] },
  escarcha: { es: 'Escarcha', en: 'Frost', frame: '#cfe0ff', plate: '#5a74d0', ink: '#232a5c', glow: '#ffffff', name: ['#ffffff', '#cfe8ff'] },
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// bordes especiales (se consiguen en la tienda o en el pase): colores del marco + adornos propios
const BORDERS = {
  oro: { es: 'Oro imperial', en: 'Imperial gold', g: ['#fff6c8', '#f0b830', '#9a640c', '#ffe27a', '#c98a10', '#fff0a8'], c: '#ffe27a' },
  cristal: { es: 'Cristal', en: 'Crystal', g: ['#f2ffff', '#9fe8ff', '#3f9ede', '#e0f8ff', '#6fc8f0', '#f2ffff'], c: '#dffaff' },
  llama: { es: 'Llama', en: 'Flame', g: ['#ffe680', '#ff8a2a', '#c8241a', '#ffb04a', '#8a1408', '#ff6a2a'], c: '#ffd24a' },
  floral: { es: 'Floral', en: 'Floral', g: ['#f0ffd8', '#7fd688', '#2f8a4a', '#c8f0a0', '#3aa060', '#e0ffc0'], c: '#ffb8d8' },
  arcade: { es: 'Arcade', en: 'Arcade', g: ['#7af0ff', '#c58aff', '#ff5fa2', '#7af0ff', '#c58aff', '#ff5fa2'], c: '#7af0ff' },
  galaxia: { es: 'Galaxia', en: 'Galaxy', g: ['#241a66', '#6a3ad0', '#ff7ad0', '#2a2a8a', '#4ad8ff', '#6a3ad0'], c: '#ffffff' },
  // estos usan el adorno de uno de los de arriba ("deco") con sus propios colores y, algunos, movimiento
  sakura: { es: 'Sakura', en: 'Sakura', g: ['#fff0f6', '#ffb3d1', '#e0589a', '#ffd6e8', '#c93f86', '#fff0f6'], c: '#ffe0ee', deco: 'floral', anim: 'brillo' },
  aurora: { es: 'Aurora', en: 'Aurora', g: ['#7affd0', '#3ac8ff', '#8a5cff', '#5fffb0', '#c58aff', '#7affd0'], c: '#d8fff2', deco: 'cristal', anim: 'giro' },
  obsidiana: { es: 'Obsidiana', en: 'Obsidian', g: ['#4a4466', '#17132a', '#7a3ad0', '#2a2440', '#0d0a1c', '#5a4a8a'], c: '#c58aff', deco: 'galaxia' },
  dragon: { es: 'Dragón', en: 'Dragon', g: ['#ffe9a0', '#e0322a', '#7a0f14', '#ffc23a', '#a81c1c', '#ffd76a'], c: '#ffd76a', deco: 'llama', anim: 'latido' },
  escarchado: { es: 'Escarchado', en: 'Frosted', g: ['#ffffff', '#cfe8ff', '#7ab0f0', '#f2fbff', '#9fd0ff', '#ffffff'], c: '#ffffff', deco: 'cristal', anim: 'brillo' },
  jade: { es: 'Jade', en: 'Jade', g: ['#eaffd8', '#4fd0a0', '#167a5c', '#ffe27a', '#2fa07a', '#c8ffe0'], c: '#ffe9a8', deco: 'oro' },
  arcoiris: { es: 'Arcoíris', en: 'Rainbow', g: ['#ff5f6d', '#ffc371', '#5fff8f', '#4ad8ff', '#8a5cff', '#ff5fa2'], c: '#ffffff', deco: 'arcade', anim: 'giro' },
  eclipse: { es: 'Eclipse', en: 'Eclipse', g: ['#1a1030', '#ff8a2a', '#2a1a4a', '#0d0820', '#ffd76a', '#3a2466'], c: '#ffb04a', deco: 'galaxia', anim: 'latido' },
};
// bordes y skins añadidos desde el editor. Un borde nuevo son sus colores más uno de los adornos que ya existen (o ninguno);
// una skin nueva se dibuja como la skin que indique "como" y usa su propia imagen art/<carta>/<skin>.png si existe
const SKALIAS = {}, SKNAMES = {};
const ARTX = {}, FSC = { name: 1, text: 1 }; // ajustes de arte por carta (fondo, personaje recortado, 3D) y escala de las letras de la carta
const imgOk = v => typeof v === 'string' && v.trim().length > 4 ? v.trim().replace(/["<>\n\r]/g, '') : '';
const MOVS = ['giro', 'brillo', 'latido']; // movimientos que el editor puede poner a un borde o a un reverso
function packExtras(SKINS) { const PK = (typeof window !== 'undefined' && window.SNAPO_PACK) || {}, ok = id => /^[a-z][a-z0-9]{1,11}$/.test(String(id || '')), hex = x => /^#[0-9a-f]{6}$/i.test(String(x || ''));
  (Array.isArray(PK.bordes) ? PK.bordes : []).forEach(o => { if (!o || !ok(o.id)) return; const g = (Array.isArray(o.colores) ? o.colores : []).filter(hex), B0 = BORDERS[o.id];
    if (B0) { if (B0.custom) return; /* un borde del juego: se le cambia el nombre, los colores, el brillo o el precio */ if (o.nombre) B0.es = B0.en = String(o.nombre); if (g.length >= 2) { for (let i = 0; g.length < 6; i++) g.push(g[i % 2 === 0 ? 0 : 1]); B0.g = g; } if (hex(o.brillo)) B0.c = o.brillo; if (o.precio !== '' && o.precio != null && +o.precio >= 0) B0.price = Math.round(+o.precio); if (MOVS.includes(o.movimiento)) B0.anim = o.movimiento; if (imgOk(o.img)) B0.img = imgOk(o.img); return; }
    if (g.length < 2) { if (!imgOk(o.img)) return; g.push('#d8d0f0', '#8f7be8'); } /* con dibujo propio no hacen falta colores */ for (let i = 0; g.length < 6; i++) g.push(g[i % 2 === 0 ? 0 : 1]);
    BORDERS[o.id] = { img: imgOk(o.img), es: String(o.nombre || o.id), en: String(o.nombre || o.id), g, c: hex(o.brillo) ? o.brillo : '#ffffff', deco: BORDERS[o.adorno] && !BORDERS[o.adorno].custom ? o.adorno : 'liso', price: Math.max(0, Math.round(+o.precio || 0)), custom: true, anim: MOVS.includes(o.movimiento) ? o.movimiento : '' }; });
  (Array.isArray(PK.skins) ? PK.skins : []).forEach(o => { if (!o || !ok(o.id) || SKINS.includes(o.id)) return; SKALIAS[o.id] = ['gala', 'sombra', 'neon', 'verano'].includes(o.como) ? o.como : 'gala'; SKNAMES[o.id] = String(o.nombre || o.id); SKINS.push(o.id); });
  (Array.isArray(PK.arte) ? PK.arte : []).forEach(o => { if (!o || !o.carta) return; const key = o.skin && o.skin !== 'base' ? o.carta + '_' + o.skin : o.carta, X = ARTX[key] = ARTX[key] || {};
    if (o.img) { if (o.tipo === 'fondo') X.bg = o.img; else if (o.tipo === 'personaje') X.chr = o.img; else ART[key] = o.img; } if (o.d3) X.d3 = o.d3; if (isFinite(+o.escala) && +o.escala > 0) X.s = +o.escala; if (isFinite(+o.x) && +o.x) X.x = +o.x; if (isFinite(+o.y) && +o.y) X.y = +o.y; });
  const T = PK.tipografia || {}, fam = (o, d) => (o && o.fuente ? `'${String(o.fuente).replace(/['"<>]/g, '')}', ` : '') + d, scl = o => (o && +o.escala > 0 ? Math.max(.5, Math.min(2, +o.escala)) : 1);
  TITLE = fam(T.cartaNombre, TITLE); TEXT = fam(T.cartaTexto, TEXT); FSC.name = scl(T.cartaNombre); FSC.text = scl(T.cartaTexto); }
function borderDeco(key0, cn, ink) { const B = BORDERS[key0], c = B.c, key = B.custom ? B.deco : B.deco || key0; let d = `<rect x="5" y="5" width="290" height="390" rx="20" fill="none" stroke="${c}" stroke-width="1.4" opacity=".9"/>`;
  if (key === 'oro') d += cn.map(([x, y, a, b]) => `<path d="M ${x - a * 4},${y + b * 60} C ${x - a * 4},${y + b * 24} ${x + a * 8},${y + b * 4} ${x + a * 60},${y - b * 4} M ${x + a * 2},${y + b * 40} C ${x + a * 14},${y + b * 36} ${x + a * 18},${y + b * 26} ${x + a * 10},${y + b * 20} M ${x + a * 40},${y + b * 2} C ${x + a * 36},${y + b * 14} ${x + a * 26},${y + b * 18} ${x + a * 20},${y + b * 10}" fill="none" stroke="#7a4a06" stroke-width="2.4" stroke-linecap="round"/><path d="M ${x + a * 4},${y - b * 6} l ${a * 9},${b * 9} l ${-a * 9},${b * 9} l ${-a * 9},${-b * 9} Z" fill="#ff4a6a" stroke="${ink}" stroke-width="1.5"/>`).join('') + `<path d="M 126,3 L 134,-14 L 142,-3 L 150,-22 L 158,-3 L 166,-14 L 174,3 Z" fill="#ffe27a" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="150" cy="-6" r="3" fill="#ff4a6a"/><path d="M 110,10 H 124 M 176,10 H 190 M 110,391 H 190" stroke="#7a4a06" stroke-width="2.2" stroke-linecap="round"/>`;
  else if (key === 'cristal') d += cn.map(([x, y, a, b]) => `<path d="M ${x - a * 6},${y - b * 6} L ${x + a * 30},${y - b * 2} L ${x + a * 12},${y + b * 10} L ${x + a * 16},${y + b * 34} L ${x - a * 2},${y + b * 18} Z" fill="#eaffff" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round" opacity=".95"/><path d="M ${x - a * 6},${y - b * 6} L ${x + a * 12},${y + b * 10} M ${x + a * 12},${y + b * 10} L ${x - a * 2},${y + b * 18}" stroke="#5fb8e8" stroke-width="1.2" fill="none"/>`).join('') + [80, 150, 220].map(x => `<path d="M ${x},-4 l 6,10 l -6,10 l -6,-10 Z" fill="#dffaff" stroke="${ink}" stroke-width="1.3"/><path d="M ${x},384 l 6,10 l -6,10 l -6,-10 Z" fill="#dffaff" stroke="${ink}" stroke-width="1.3"/>`).join('');
  else if (key === 'llama') d += [26, 66, 106, 150, 194, 234, 274].map((x, i) => { const h = i % 2 ? 16 : 26; return `<path d="M ${x - 10},6 C ${x - 12},${-h * .4} ${x - 2},${-h * .5} ${x},${-h} C ${x + 3},${-h * .5} ${x + 12},${-h * .3} ${x + 10},6 Z" fill="#ff7a1a" stroke="${ink}" stroke-width="1.4" stroke-linejoin="round"/><path d="M ${x - 4},6 C ${x - 5},${-h * .2} ${x},${-h * .3} ${x},${-h * .55} C ${x + 2},${-h * .3} ${x + 5},${-h * .1} ${x + 4},6 Z" fill="#ffe27a"/>`; }).join('') + cn.slice(2).map(([x, y, a]) => `<path d="M ${x - a * 4},${y + 6} C ${x + a * 10},${y + 2} ${x + a * 14},${y - 14} ${x + a * 6},${y - 30} C ${x + a * 22},${y - 20} ${x + a * 30},${y - 6} ${x + a * 40},${y + 6} Z" fill="#ff7a1a" stroke="${ink}" stroke-width="1.4" stroke-linejoin="round"/>`).join('');
  else if (key === 'floral') { const fl = (x, y, r, col) => [0, 72, 144, 216, 288].map(g => `<ellipse cx="${x}" cy="${y - r}" rx="${r * .62}" ry="${r}" fill="${col}" stroke="${ink}" stroke-width="1.1" transform="rotate(${g} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * .5}" fill="#ffe27a" stroke="${ink}" stroke-width="1"/>`;
    d += cn.map(([x, y, a, b]) => `<path d="M ${x},${y + b * 70} C ${x - a * 6},${y + b * 40} ${x + a * 6},${y + b * 22} ${x},${y} C ${x + a * 22},${y - b * 6} ${x + a * 40},${y + b * 6} ${x + a * 70},${y}" fill="none" stroke="#1f6a36" stroke-width="2.6" stroke-linecap="round"/><path d="M ${x},${y + b * 44} q ${a * 14},${-b * 2} ${a * 14},${-b * 14} q ${-a * 12},${b * 2} ${-a * 14},${b * 14} Z M ${x + a * 44},${y} q ${-a * 2},${b * 14} ${-a * 14},${b * 14} q ${a * 2},${-b * 12} ${a * 14},${-b * 14} Z" fill="#8fe08a" stroke="${ink}" stroke-width="1.1"/>` + fl(x + a * 2, y + b * 2, 8.5, '#ffb8d8') + fl(x + a * 30, y - b * 1, 5, '#fff') + fl(x - a * 1, y + b * 28, 5, '#ffd0e8')).join(''); }
  else if (key === 'arcade') { let q = ''; for (let i = 0; i < 14; i++) { const x = 22 + i * 19.7, col = ['#7af0ff', '#ff5fa2', '#ffe27a'][i % 3]; q += `<rect x="${x.toFixed(1)}" y="4" width="9" height="9" fill="${col}" stroke="${ink}" stroke-width="1"/><rect x="${x.toFixed(1)}" y="387" width="9" height="9" fill="${col}" stroke="${ink}" stroke-width="1"/>`; } for (let i = 0; i < 17; i++) { const y = 30 + i * 20.6, col = ['#ff5fa2', '#ffe27a', '#7af0ff'][i % 3]; q += `<rect x="3" y="${y.toFixed(1)}" width="8" height="8" fill="${col}" stroke="${ink}" stroke-width="1"/><rect x="289" y="${y.toFixed(1)}" width="8" height="8" fill="${col}" stroke="${ink}" stroke-width="1"/>`; }
    d += q + cn.map(([x, y, a, b]) => `<path d="M ${x - a * 8},${y - b * 8} h ${a * 24} v ${b * 8} h ${-a * 8} v ${b * 8} h ${-a * 8} v ${b * 8} h ${-a * 8} Z" fill="#fff" stroke="${ink}" stroke-width="1.4"/>`).join(''); }
  else if (key === 'galaxia') { let q = ''; const R = rng(77); for (let i = 0; i < 26; i++) { const side = i % 4, tt = 20 + R() * 260, x = side === 0 ? tt : side === 1 ? tt : side === 2 ? 3 + R() * 9 : 288 + R() * 9, y = side === 0 ? 3 + R() * 9 : side === 1 ? 388 + R() * 9 : 20 + R() * 360; q += star4(x, y, 2.2 + R() * 3.2, i % 5 ? '#fff' : '#ffd0f0', .95); }
    d += q + `<ellipse cx="150" cy="4" rx="34" ry="9" fill="none" stroke="#ffd0f0" stroke-width="2" transform="rotate(-12 150 4)"/><circle cx="150" cy="4" r="9" fill="#ff9ad8" stroke="${ink}" stroke-width="1.6"/><path d="M 143,1 q 7,3 14,0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".8"/>` + cn.map(([x, y, a, b]) => `<path d="M ${x - a * 4},${y + b * 46} A 50 50 0 0 ${a * b > 0 ? 1 : 0} ${x + a * 46},${y - b * 4}" fill="none" stroke="#7af0ff" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round"/>` + star4(x + a * 2, y + b * 2, 9, '#fff')).join(''); }
  return d; }
const star4 = (x, y, r, f, o = 1) => `<path d="M ${x},${y - r} Q ${x},${y} ${x + r},${y} Q ${x},${y} ${x},${y + r} Q ${x},${y} ${x - r},${y} Q ${x},${y} ${x},${y - r} Z" fill="${f}" opacity="${o}"/>`;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = a; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
let TITLE = `'Bonum','Lora','Georgia',serif`, TEXT = `'Gillius','Montserrat','Segoe UI',sans-serif`;
const ART = {};
const f1 = n => n.toFixed(1);

/* ---------- escenas de fondo: ventana x 18..282, y 20..366 (el panel tapa desde ~285) ---------- */
const ITEMS = {
  stars: (R, c) => star4(0, 0, 3 + R() * 6, R() < .3 ? c : '#fff', .6 + R() * .4),
  notes: (R, c) => `<g transform="rotate(${R() * 30 - 15}) scale(${.8 + R() * .7})" opacity=".9"><ellipse cx="0" cy="8" rx="5" ry="3.6" fill="${c}" transform="rotate(-20 0 8)"/><path d="M 4.4,7 V -10 q 6,1 8,7" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/></g>`,
  bubbles: (R) => { const r = 3 + R() * 8; return `<circle r="${f1(r)}" fill="#fff" opacity=".14"/><circle r="${f1(r)}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".7"/><circle cx="${f1(-r * .35)}" cy="${f1(-r * .35)}" r="${f1(r * .22)}" fill="#fff" opacity=".9"/>`; },
  embers: (R, c) => `<circle r="${f1(1.5 + R() * 3)}" fill="${R() < .5 ? c : '#fff3b0'}" opacity="${f1(.5 + R() * .5)}"/>`,
  petals: (R, c) => `<ellipse rx="${f1(3 + R() * 3)}" ry="${f1(6 + R() * 4)}" fill="${c}" opacity=".85" transform="rotate(${f1(R() * 180)})"/>`,
  leaves: (R, c) => `<path d="M 0,-8 Q 7,0 0,8 Q -7,0 0,-8 Z" fill="${c}" opacity=".85" transform="rotate(${f1(R() * 180)}) scale(${f1(.8 + R() * .8)})"/>`,
  snow: (R) => `<g opacity="${f1(.6 + R() * .4)}" transform="scale(${f1(.6 + R())})"><path d="M -5,0 H 5 M 0,-5 V 5 M -3.5,-3.5 L 3.5,3.5 M -3.5,3.5 L 3.5,-3.5" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/></g>`,
};
function scatter(R, kind, n, c, y0 = 26, y1 = 270) { let s = ''; for (let i = 0; i < n; i++) { const left = R() < .5; s += `<g transform="translate(${f1(left ? 24 + R() * 70 : 206 + R() * 70)},${f1(y0 + R() * (y1 - y0))})">${ITEMS[kind](R, c)}</g>`; } return s; }
const sky = (u, c) => `<defs><linearGradient id="${u}sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs><rect x="18" y="20" width="264" height="346" fill="url(#${u}sk)"/>`;
const SCENES = {
  observatorio(R, u, b) { // noche, luna, constelaciones y torres
    const c = b.sky || ['#140c4a', '#4a2a9a', '#c86ad0']; let s = sky(u, c);
    for (let i = 0; i < 60; i++) s += `<circle cx="${f1(18 + R() * 264)}" cy="${f1(20 + R() * 220)}" r="${f1(.5 + R() * 1.1)}" fill="#fff" opacity="${f1(.3 + R() * .7)}"/>`;
    s += `<circle cx="226" cy="78" r="44" fill="#fff6d8" opacity=".18"/><circle cx="226" cy="78" r="34" fill="#fff3c8"/><circle cx="214" cy="68" r="7" fill="#e8d49a" opacity=".6"/><circle cx="238" cy="90" r="5" fill="#e8d49a" opacity=".6"/><circle cx="232" cy="64" r="3" fill="#e8d49a" opacity=".6"/>`;
    const P = [[36, 60], [62, 44], [84, 70], [70, 100], [44, 118]]; s += `<path d="M ${P.map(p => p.join(',')).join(' L ')}" fill="none" stroke="#fff" stroke-width="1" opacity=".5" stroke-dasharray="3 3"/>` + P.map(p => star4(p[0], p[1], 5, '#fff')).join('');
    s += `<path d="M 18,258 Q 80,236 150,252 T 282,240 V 366 H 18 Z" fill="${dark(c[1], .45)}"/>`;
    s += `<g fill="${dark(c[0], .2)}"><path d="M 30,300 V 214 q 14,-22 28,0 V 300 Z"/><rect x="26" y="226" width="36" height="5"/><path d="M 232,300 V 196 l 16,-26 l 16,26 V 300 Z"/><rect x="246" y="150" width="2.5" height="24"/></g>`;
    s += `<rect x="40" y="238" width="7" height="11" rx="3.5" fill="#ffe27a"/><rect x="244" y="212" width="8" height="12" rx="4" fill="#ffe27a"/><path d="M 34,214 L 20,180" stroke="${dark(c[0], .2)}" stroke-width="5" stroke-linecap="round"/>`;
    return s + scatter(R, b.items || 'stars', 8, '#ffd76a');
  },
  ocaso(R, u, b) { // puesta de sol, castillo y estandartes
    const c = b.sky || ['#d8402a', '#ff9a3c', '#ffe9a0']; let s = sky(u, c);
    s += `<circle cx="96" cy="196" r="78" fill="#fff6c8" opacity=".35"/><circle cx="96" cy="196" r="54" fill="#fffbe0"/>`;
    for (let i = 0; i < 12; i++) { const a = -Math.PI + i * Math.PI / 11; s += `<path d="M ${f1(96 + Math.cos(a) * 70)},${f1(196 + Math.sin(a) * 70)} L ${f1(96 + Math.cos(a - .05) * 240)},${f1(196 + Math.sin(a - .05) * 240)} L ${f1(96 + Math.cos(a + .05) * 240)},${f1(196 + Math.sin(a + .05) * 240)} Z" fill="#fff" opacity=".12"/>`; }
    [[40, 70, 60], [190, 52, 80], [150, 120, 50]].forEach(([x, y, w]) => s += `<path d="M ${x},${y} h ${w} a 7,7 0 0 1 0,14 h ${-w * .6} a 6,6 0 0 1 0,12 h ${-w * .5} a 6,6 0 0 1 0,-12 h 6 a 7,7 0 0 1 ${-w * .5 + 6},-14 Z" fill="#fff" opacity=".45"/>`);
    const d = dark(c[0], .55);
    s += `<path d="M 18,262 Q 90,238 160,256 T 282,246 V 366 H 18 Z" fill="${dark(c[0], .3)}"/><g fill="${d}"><path d="M 196,300 V 190 h 7 v -9 h 7 v 9 h 8 v -9 h 7 v 9 h 7 V 300 Z"/><path d="M 236,300 V 150 h 6 v -9 h 7 v 9 h 8 v -9 h 7 v 9 h 6 V 300 Z"/><path d="M 244,141 L 253,112 L 262,141 Z"/><rect x="252" y="92" width="2" height="22"/></g>`;
    s += `<path d="M 254,93 q 12,2 22,-2 v 12 q -10,4 -22,2 Z" fill="${b.banner || '#fff3c8'}"/><rect x="246" y="170" width="7" height="12" rx="3.5" fill="#ffe27a"/><rect x="206" y="214" width="7" height="12" rx="3.5" fill="#ffe27a"/>`;
    s += `<path d="M 50,96 q 5,-5 10,0 q 5,-5 10,0 M 78,116 q 4,-4 8,0 q 4,-4 8,0" fill="none" stroke="${d}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
    return s + scatter(R, b.items || 'embers', 14, '#ffd24a');
  },
  escenario(R, u, b) { // mar de noche con focos y ecualizador
    const c = b.sky || ['#0a1f6a', '#1a7ac8', '#7fe6f0']; let s = sky(u, c);
    [[60, -14, '#ff7ac0'], [150, 0, '#fff6a8'], [240, 14, '#7af0ff']].forEach(([x, a, col]) => s += `<path d="M ${x - 6},20 L ${x + 6},20 L ${x + 50},300 L ${x - 50},300 Z" fill="${col}" opacity=".16" transform="rotate(${a} ${x} 20)"/>`);
    for (let i = 0; i < 16; i++) { const h = 14 + R() * 62, x = 24 + i * 16; s += `<rect x="${x}" y="${f1(236 - h)}" width="10" height="${f1(h)}" rx="2" fill="#fff" opacity="${f1(.14 + R() * .16)}"/>`; }
    ['#2a9ae0', '#1a70c8', '#12509e'].forEach((col, i) => { const y = 236 + i * 20; s += `<path d="M 18,${y} q 16,-12 33,0 t 33,0 t 33,0 t 33,0 t 33,0 t 33,0 t 33,0 t 33,0 V 366 H 18 Z" fill="${col}"/><path d="M 18,${y} q 16,-12 33,0 t 33,0 t 33,0 t 33,0 t 33,0 t 33,0 t 33,0 t 33,0" fill="none" stroke="#fff" stroke-width="1.6" opacity=".55"/>`; });
    return s + scatter(R, 'bubbles', 9, '#fff', 60, 250) + scatter(R, b.items || 'notes', 7, '#fff6a8', 40, 200);
  },
  bosque(R, u, b) { const c = b.sky || ['#0f4a34', '#3fa86a', '#e8ff9a']; let s = sky(u, c);
    for (let i = 0; i < 5; i++) { const x = 40 + i * 52 + R() * 20; s += `<path d="M ${f1(x)},20 L ${f1(x + 16)},20 L ${f1(x + 60)},366 L ${f1(x - 30)},366 Z" fill="#fff" opacity=".1"/>`; }
    [[26, 20, .5], [70, 13, .34], [236, 18, .45], [272, 24, .55]].forEach(([x, w, d]) => s += `<path d="M ${x - w / 2},366 C ${x - w / 3},240 ${x - w / 2},120 ${x - w * .3},20 H ${x + w * .4} C ${x + w / 2},140 ${x + w / 3},250 ${x + w / 2},366 Z" fill="${dark(c[0], d)}"/><path d="M ${x},150 q ${w},-20 ${w * 1.6},-46" stroke="${dark(c[0], d)}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    for (let i = 0; i < 9; i++) s += `<ellipse cx="${f1(18 + R() * 264)}" cy="${f1(20 + R() * 34)}" rx="${f1(26 + R() * 22)}" ry="${f1(14 + R() * 10)}" fill="${i % 2 ? dark(c[1], .3) : dark(c[0], .1)}"/>`;
    s += `<path d="M 18,262 Q 90,244 150,258 T 282,250 V 366 H 18 Z" fill="${dark(c[0], .25)}"/>`;
    for (let i = 0; i < 12; i++) { const x = 22 + R() * 256, y = 60 + R() * 190; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="#f4ff9a" opacity=".2"/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.6" fill="#fbffd0"/>`; }
    return s + scatter(R, b.items || 'leaves', 8, '#c8f07a'); },
  jardin(R, u, b) { const c = b.sky || ['#6fc8f0', '#bfeaff', '#fff3d0']; let s = sky(u, c);
    [[30, 60, 70], [180, 44, 90], [120, 110, 56]].forEach(([x, y, w]) => s += `<path d="M ${x},${y} h ${w} a 8,8 0 0 1 0,16 h ${-w} a 8,8 0 0 1 0,-16 Z M ${x + w * .2},${y - 9} h ${w * .5} a 9,9 0 0 1 0,18 h ${-w * .5} a 9,9 0 0 1 0,-18 Z" fill="#fff" opacity=".8"/>`);
    s += `<path d="M 18,250 Q 80,226 150,244 T 282,232 V 366 H 18 Z" fill="#7fd06a"/><path d="M 18,268 Q 100,250 170,264 T 282,256 V 366 H 18 Z" fill="#58b85a"/>`;
    for (let x = 22; x < 282; x += 15) s += `<path d="M ${x},262 v -34 l 4.5,-7 l 4.5,7 v 34 Z" fill="#fff" stroke="#c8d0e8" stroke-width="1"/>`; s += `<rect x="18" y="236" width="264" height="5" fill="#fff" stroke="#c8d0e8" stroke-width="1"/>`;
    const fc = ['#ff7aa8', '#ffd24a', '#c58aff', '#ff9a5c', '#ffffff'];
    for (let i = 0; i < 14; i++) { const left = R() < .5, x = left ? 22 + R() * 70 : 208 + R() * 70, y = 180 + R() * 80, col = fc[i % 5]; s += `<path d="M ${f1(x)},${f1(y)} V 290" stroke="#3f9a4a" stroke-width="2"/>` + [0, 72, 144, 216, 288].map(a => `<ellipse cx="${f1(x)}" cy="${f1(y - 6)}" rx="3.6" ry="6" fill="${col}" transform="rotate(${a} ${f1(x)} ${f1(y)})"/>`).join('') + `<circle cx="${f1(x)}" cy="${f1(y)}" r="3" fill="#fff3a0"/>`; }
    return s + scatter(R, b.items || 'petals', 9, '#ffb0d0'); },
  volcan(R, u, b) { const c = b.sky || ['#2a0a1e', '#a8243a', '#ff9a3c']; let s = sky(u, c);
    for (let i = 0; i < 5; i++) s += `<ellipse cx="${f1(120 + R() * 70)}" cy="${f1(40 + i * 16)}" rx="${f1(50 - i * 6 + R() * 16)}" ry="${f1(16 - i * 1.5)}" fill="${dark(c[0], .1)}" opacity=".7"/>`;
    s += `<path d="M 18,300 L 96,150 Q 110,128 122,140 L 150,128 L 178,142 Q 192,130 204,150 L 282,300 Z" fill="${dark(c[0], .35)}"/><path d="M 122,140 L 150,128 L 178,142 L 170,168 L 158,150 L 150,176 L 140,152 L 130,166 Z" fill="#ffb03a"/><path d="M 150,176 q 6,40 -4,70 M 170,168 q 16,30 30,44" stroke="#ff7a2a" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    s += `<circle cx="150" cy="130" r="46" fill="#ffd24a" opacity=".18"/><path d="M 18,266 Q 90,246 150,262 T 282,252 V 366 H 18 Z" fill="${dark(c[0], .55)}"/><path d="M 40,290 q 30,-10 60,-2 M 200,280 q 30,-8 62,0" stroke="#ff7a2a" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`;
    return s + scatter(R, b.items || 'embers', 18, '#ff9a3c'); },
  nieve(R, u, b) { const c = b.sky || ['#22306e', '#6f9ae0', '#eaf6ff']; let s = sky(u, c);
    ['#7af0c8', '#9ad0ff', '#c8a8ff'].forEach((col, i) => s += `<path d="M 18,${50 + i * 22} C 80,${10 + i * 26} 140,${90 + i * 16} 200,${44 + i * 20} S 262,${30 + i * 26} 282,${60 + i * 20}" stroke="${col}" stroke-width="${16 - i * 3}" fill="none" opacity=".28" stroke-linecap="round"/>`);
    s += `<path d="M 18,290 L 70,170 L 104,226 L 150,140 L 204,236 L 240,180 L 282,260 V 366 H 18 Z" fill="${dark(c[1], .3)}"/><path d="M 70,170 L 84,194 L 74,200 L 66,192 L 58,202 Z M 150,140 L 170,176 L 158,186 L 148,174 L 138,188 L 132,172 Z M 240,180 L 254,206 L 242,210 L 234,202 L 228,208 Z" fill="#fff"/>`;
    s += `<path d="M 18,264 Q 90,246 150,260 T 282,250 V 366 H 18 Z" fill="#eaf6ff"/><g fill="${dark(c[0], .1)}"><path d="M 36,270 l 12,-40 l 12,40 Z M 40,250 l 8,-30 l 8,30 Z"/><path d="M 244,266 l 13,-46 l 13,46 Z M 249,244 l 8,-32 l 8,32 Z"/></g>`;
    return s + scatter(R, b.items || 'snow', 16, '#fff'); },
  ciudad(R, u, b) { const c = b.sky || ['#1a1050', '#6a2aa8', '#ff6fae']; let s = sky(u, c);
    for (let i = 0; i < 30; i++) s += `<circle cx="${f1(18 + R() * 264)}" cy="${f1(20 + R() * 120)}" r="${f1(.5 + R())}" fill="#fff" opacity="${f1(.3 + R() * .6)}"/>`;
    [[18, '.2', 150], [18, '.45', 200]].forEach(([x0, d, base], k) => { let x = x0; while (x < 282) { const w = 22 + R() * 22, h = 50 + R() * (k ? 70 : 120), y = (k ? 290 : 280) - h; s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h + 90)}" fill="${dark(c[k ? 0 : 1], +d + .2)}"/>`; for (let wy = y + 8; wy < 280; wy += 12) for (let wx = x + 5; wx < x + w - 6; wx += 9) if (R() < .45) s += `<rect x="${f1(wx)}" y="${f1(wy)}" width="4" height="6" fill="${R() < .3 ? '#7af0ff' : '#ffe27a'}" opacity=".85"/>`; x += w + 2; } });
    s += `<path d="M 40,20 L 110,300 M 250,20 L 190,300" stroke="#fff" stroke-width="10" opacity=".08"/>`;
    return s + scatter(R, b.items || 'stars', 7, '#7af0ff'); },
  biblioteca(R, u, b) { const c = b.sky || ['#3a2418', '#7a4a2e', '#e8b070']; let s = sky(u, c);
    s += `<path d="M 110,300 V 110 Q 150,50 190,110 V 300 Z" fill="#ffe9b0"/><path d="M 110,300 V 110 Q 150,50 190,110 V 300 Z M 150,72 V 300 M 110,150 H 190 M 110,210 H 190" fill="none" stroke="${dark(c[0], .2)}" stroke-width="4"/><path d="M 96,366 L 120,110 Q 150,70 180,110 L 204,366 Z" fill="#fff3c8" opacity=".14"/>`;
    const bc = ['#b8321e', '#2450b8', '#2f7a4a', '#f0c24a', '#8a4fd0', '#d8dcec'];
    [[18, 86], [198, 84]].forEach(([x0, w]) => { s += `<rect x="${x0}" y="20" width="${w}" height="346" fill="${dark(c[0], .35)}"/>`; for (let y = 32; y < 290; y += 44) { let x = x0 + 4; while (x < x0 + w - 8) { const bw = 5 + R() * 6, bh = 26 + R() * 10; s += `<rect x="${f1(x)}" y="${f1(y + 36 - bh)}" width="${f1(bw)}" height="${f1(bh)}" fill="${bc[Math.floor(R() * 6)]}" stroke="${dark(c[0], .5)}" stroke-width=".8"/>`; x += bw + 1; } s += `<rect x="${x0}" y="${y + 36}" width="${w}" height="5" fill="${c[1]}"/>`; } });
    return s + scatter(R, b.items || 'stars', 8, '#ffe27a'); },
  nubes(R, u, b) { const c = b.sky || ['#5a9af0', '#a8d8ff', '#ffe6f2']; let s = sky(u, c);
    s += `<path d="M 30,236 A 120,120 0 0 1 270,236" fill="none" stroke="#ff8aa8" stroke-width="7" opacity=".5"/><path d="M 38,236 A 112,112 0 0 1 262,236" fill="none" stroke="#ffe27a" stroke-width="7" opacity=".5"/><path d="M 46,236 A 104,104 0 0 1 254,236" fill="none" stroke="#8fe8ff" stroke-width="7" opacity=".5"/>`;
    const cl = (x, y, k, o) => `<g transform="translate(${f1(x)},${f1(y)}) scale(${f1(k)})" opacity="${o}"><ellipse cx="0" cy="0" rx="34" ry="14" fill="#fff"/><circle cx="-14" cy="-8" r="14" fill="#fff"/><circle cx="6" cy="-14" r="18" fill="#fff"/><circle cx="24" cy="-4" r="11" fill="#fff"/></g>`;
    for (let i = 0; i < 6; i++) s += cl(i % 2 ? 40 + R() * 50 : 210 + R() * 50, 50 + i * 30 + R() * 10, .6 + R() * .6, .9);
    s += `<path d="M 208,150 h 56 l -10,22 q -18,12 -36,0 Z" fill="#8a6a4a"/><path d="M 204,150 q 32,-16 64,0 Z" fill="#7fd06a"/><rect x="230" y="118" width="12" height="26" fill="#fff"/><path d="M 226,120 L 236,104 L 246,120 Z" fill="#ff7a8a"/>`;
    for (let i = 0; i < 5; i++) s += cl(18 + i * 66, 262 + (i % 2) * 8, 1.3, 1);
    return s + scatter(R, b.items || 'stars', 8, '#fff6a8'); },
  desierto(R, u, b) { const c = b.sky || ['#f0763a', '#ffc45a', '#fff0b8']; let s = sky(u, c);
    s += `<circle cx="210" cy="96" r="60" fill="#fff" opacity=".25"/><circle cx="210" cy="96" r="40" fill="#fffbe0"/>`;
    s += `<g fill="${dark(c[0], .3)}"><path d="M 30,256 L 78,176 L 126,256 Z"/><path d="M 96,256 L 128,206 L 160,256 Z"/></g><path d="M 78,176 L 126,256 L 100,256 Z" fill="${dark(c[0], .5)}"/>`;
    s += `<path d="M 18,250 Q 80,224 150,246 T 282,228 V 366 H 18 Z" fill="${mix(c[1], '#d88a3a', .5)}"/><path d="M 18,272 Q 100,246 180,270 T 282,258 V 366 H 18 Z" fill="${mix(c[1], '#c8702a', .65)}"/>`;
    s += `<path d="M 252,262 C 250,230 254,200 258,180" stroke="#6a4a2a" stroke-width="5" fill="none" stroke-linecap="round"/>` + [-60, -25, 10, 45, 80].map(a => `<path d="M 258,180 q 22,-12 38,4 q -20,-2 -38,-4 Z" fill="#2f8a4a" transform="rotate(${a} 258 180)"/>`).join('');
    return s + scatter(R, b.items || 'embers', 10, '#fff6c8'); },
  /* --- escenas exclusivas de las variantes --- */
  salon(R, u, b) { const c = b.sky || ['#2a0c24', '#7a2444', '#f0b060'], cur = b.cur || '#a81c38', curD = dark(cur, .45); let s = sky(u, c);
    [70, 150, 230].forEach(x => s += `<path d="M ${x - 26},250 V 110 Q ${x},64 ${x + 26},110 V 250 Z" fill="#1a1450"/><path d="M ${x - 26},250 V 110 Q ${x},64 ${x + 26},110 V 250 Z M ${x},84 V 250 M ${x - 26},150 H ${x + 26}" fill="none" stroke="#f0c24a" stroke-width="2.5"/>${star4(x - 12, 126, 4, '#fff', .9)}${star4(x + 10, 180, 3, '#fff', .8)}`);
    s += `<path d="M 150,20 V 52" stroke="#f0c24a" stroke-width="2.5"/><path d="M 112,60 Q 150,84 188,60 M 122,58 Q 150,74 178,58" fill="none" stroke="#f0c24a" stroke-width="2.5"/>` + [112, 131, 150, 169, 188].map((x, i) => `<rect x="${x - 2}" y="${50 + Math.abs(i - 2) * 3}" width="4" height="10" fill="#fff6dc"/><circle cx="${x}" cy="${46 + Math.abs(i - 2) * 3}" r="9" fill="#ffe27a" opacity=".3"/><path d="M ${x},${42 + Math.abs(i - 2) * 3} q 3,5 0,8 q -3,-3 0,-8 Z" fill="#ffd24a"/>`).join('');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) s += `<path d="M ${18 + i * 33},${250 + j * 30} h 33 v 30 h -33 Z" fill="#fff" opacity=".1"/>`; s += `<rect x="18" y="246" width="264" height="5" fill="#f0c24a"/>`;
    [[18, 1], [282, -1]].forEach(([x, k]) => s += `<path d="M ${x},20 h ${k * 56} C ${x + k * 50},110 ${x + k * 22},170 ${x + k * 30},290 L ${x},300 Z" fill="${cur}"/><path d="M ${x + k * 18},20 C ${x + k * 20},120 ${x + k * 8},200 ${x + k * 12},292 M ${x + k * 38},20 C ${x + k * 36},110 ${x + k * 18},170 ${x + k * 22},292" fill="none" stroke="${curD}" stroke-width="2.5" opacity=".7"/><path d="M ${x},20 h ${k * 60} v 12 q ${-k * 30},14 ${-k * 60},0 Z" fill="#f0c24a"/>`);
    return s + scatter(R, 'stars', 9, '#ffe27a'); },
  ruinas(R, u, b) { const c = b.sky || ['#05030f', '#22104e', '#6a24a8'], mo = b.moon || '#e0364e', mx = b.mx || 92; let s = sky(u, c);
    for (let i = 0; i < 40; i++) s += `<circle cx="${f1(18 + R() * 264)}" cy="${f1(20 + R() * 180)}" r="${f1(.5 + R())}" fill="#fff" opacity="${f1(.2 + R() * .6)}"/>`;
    s += `<circle cx="${mx}" cy="92" r="62" fill="${mo}" opacity=".18"/><circle cx="${mx}" cy="92" r="44" fill="${mo}"/><circle cx="${mx - 14}" cy="80" r="9" fill="${dark(mo, .3)}" opacity=".6"/><circle cx="${mx + 14}" cy="104" r="6" fill="${dark(mo, .3)}" opacity=".6"/>`;
    const d = '#0c0820'; s += `<g fill="${d}"><path d="M 28,300 V 150 l 8,-10 l 10,6 l 8,-12 l 6,16 V 300 Z"/><rect x="24" y="176" width="42" height="6"/><path d="M 216,300 V 120 h 8 l 4,-12 l 8,10 l 10,-14 l 4,16 h 6 V 300 Z"/><rect x="210" y="150" width="54" height="7"/><path d="M 60,160 Q 140,96 216,132 l -2,10 Q 140,112 62,172 Z"/><path d="M 150,300 V 214 l 10,-8 l 8,6 V 300 Z"/></g>`;
    s += `<path d="M 18,262 Q 90,246 150,260 T 282,250 V 366 H 18 Z" fill="${d}"/>` + ['.22', '.14'].map((o, i) => `<path d="M 18,${236 + i * 22} q 40,-12 80,0 t 80,0 t 104,0 V ${256 + i * 22} H 18 Z" fill="${b.fog || '#b06af0'}" opacity="${o}"/>`).join('');
    s += `<path d="M 180,70 q 6,-6 12,0 q 6,-6 12,0 M 206,96 q 5,-5 10,0 q 5,-5 10,0 M 150,50 q 4,-4 8,0 q 4,-4 8,0" fill="none" stroke="${d}" stroke-width="2.2" stroke-linecap="round"/>`;
    return s + scatter(R, b.items || 'embers', 14, b.fog || '#c58aff'); },
  arcade(R, u, b) { const c = b.sky || ['#080624', '#3a1280', '#ff3fa8'], sn = b.sun || ['#ffe45c', '#ff3fa8'], g1 = b.grid || '#ff4fd0', g2 = b.line || '#3af0ff'; let s = sky(u, c);
    for (let i = 0; i < 30; i++) s += `<circle cx="${f1(18 + R() * 264)}" cy="${f1(20 + R() * 120)}" r="${f1(.5 + R())}" fill="#fff" opacity="${f1(.3 + R() * .6)}"/>`;
    s += `<defs><linearGradient id="${u}sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sn[0]}"/><stop offset="1" stop-color="${sn[1]}"/></linearGradient><clipPath id="${u}sc"><rect x="18" y="20" width="264" height="216"/></clipPath></defs><g clip-path="url(#${u}sc)"><circle cx="150" cy="226" r="78" fill="url(#${u}sn)"/>${[176, 192, 206, 218, 228].map((y, i) => `<rect x="60" y="${y}" width="180" height="${3 + i}" fill="${c[1]}"/>`).join('')}</g>`;
    s += `<path d="M 18,236 L 62,186 L 96,236 Z M 204,236 L 244,176 L 282,226 V 236 Z" fill="#150a40" stroke="${g2}" stroke-width="1.6"/><rect x="18" y="236" width="264" height="130" fill="#0c0630"/><path d="M 18,236 H 282" stroke="${g2}" stroke-width="2.5"/>`;
    for (let i = -8; i <= 8; i++) s += `<path d="M ${150 + i * 14},236 L ${150 + i * 70},366" stroke="${g1}" stroke-width="1.3" opacity=".8"/>`; [246, 260, 280, 308, 346].forEach(y => s += `<path d="M 18,${y} H 282" stroke="${g1}" stroke-width="1.3" opacity=".8"/>`);
    return s + scatter(R, b.items || 'notes', 7, g2, 30, 170); },
  playa(R, u, b) { const c = b.sky || ['#1f9af0', '#7fd8ff', '#fff3c8'], um = b.umb || '#ff5f7a', sea = b.sea || '#1f8ae0', sx = b.sx || 226; let s = sky(u, c);
    s += `<circle cx="${sx}" cy="${b.sy || 74}" r="50" fill="#fff" opacity=".3"/><circle cx="${sx}" cy="${b.sy || 74}" r="32" fill="#fffbe0"/>`;
    [[36, 60, 60], [120, 96, 50]].forEach(([x, y, w]) => s += `<path d="M ${x},${y} h ${w} a 8,8 0 0 1 0,16 h ${-w} a 8,8 0 0 1 0,-16 Z M ${x + w * .2},${y - 9} h ${w * .5} a 9,9 0 0 1 0,18 h ${-w * .5} a 9,9 0 0 1 0,-18 Z" fill="#fff" opacity=".85"/>`);
    s += `<rect x="18" y="196" width="264" height="60" fill="${sea}"/><rect x="18" y="196" width="264" height="10" fill="${lite(sea, .3)}"/>` + [212, 226, 240].map(y => `<path d="M 18,${y} q 11,-7 22,0 t 22,0 t 22,0 t 22,0 t 22,0 t 22,0 t 22,0 t 22,0 t 22,0 t 22,0 t 22,0 t 22,0" fill="none" stroke="#fff" stroke-width="1.6" opacity=".6"/>`).join('');
    s += `<path d="M 18,252 Q 90,238 150,250 T 282,244 V 366 H 18 Z" fill="#ffe6a8"/><path d="M 18,270 Q 100,258 180,268 T 282,262 V 366 H 18 Z" fill="#f6d488"/>`;
    s += `<path d="M 60,266 L 66,186" stroke="#8a5a3c" stroke-width="3.5" stroke-linecap="round"/><path d="M 22,196 Q 66,150 112,190 Z" fill="${um}"/><path d="M 44,186 Q 66,160 66,186 Z M 88,184 Q 70,160 66,186 Z" fill="#fff"/><path d="M 22,196 Q 66,150 112,190" fill="none" stroke="${dark(um, .4)}" stroke-width="1.5"/>`;
    s += `<path d="M 250,266 C 246,236 250,206 256,188" stroke="#6a4a2a" stroke-width="5" fill="none" stroke-linecap="round"/>` + [-70, -35, 0, 35, 75].map(a => `<path d="M 256,188 q 22,-12 38,4 q -20,-2 -38,-4 Z" fill="#2f9a4a" transform="rotate(${a} 256 188)"/>`).join('') + `<path d="M 196,274 l 3,7 l 7,1 l -5,5 l 1,7 l -6,-4 l -6,4 l 1,-7 l -5,-5 l 7,-1 Z" fill="#ff8a5c"/>`;
    return s + scatter(R, b.items || 'bubbles', 6, '#fff', 40, 180); },
};
function locSvg(loc) { const u = 'l' + (++UID), R = rng(hash(loc.id)), map = { garden: 'jardin', candy: 'nubes', forest: 'bosque', clock: 'ciudad', moon: 'observatorio', library: 'biblioteca', desert: 'desierto', sea: 'escenario', volcano: 'volcan', ice: 'nieve', sky: 'nubes', castle: 'ocaso' };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 60 264 170" preserveAspectRatio="xMidYMid slice">${SCENES[map[loc.art] || 'jardin'](R, u, { items: 'stars' })}</svg>`; }
function scene(card, u, R) { const b = card.bg || {}; return (SCENES[b.scene] || SCENES.observatorio)(R, u, b); }

function emblem(k, x, y, c) {
  const P = { nebula: star4(0, 0, 8, c), sol: `<circle r="4.2" fill="${c}"/>` + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="-1" y="-9" width="2" height="3.4" rx="1" fill="${c}" transform="rotate(${a})"/>`).join(''),
    marea: `<path d="M 0,-8 C 6,0 6,3 6,3.5 A 6,6 0 0 1 -6,3.5 C -6,3 -6,0 0,-8 Z" fill="${c}"/>`, brote: `<path d="M 0,8 C -9,2 -7,-7 0,-8 C 7,-7 9,2 0,8 Z" fill="${c}"/>`,
    brasa: `<path d="M 0,-9 C 7,-2 6,3 5,5 A 5.5,5.5 0 0 1 -5,5 C -6,2 -3,0 -3,-3 C -1,-2 0,-5 0,-9 Z" fill="${c}"/>`, escarcha: `<path d="M -8,0 H 8 M 0,-8 V 8 M -5.5,-5.5 L 5.5,5.5 M -5.5,5.5 L 5.5,-5.5" stroke="${c}" stroke-width="2" stroke-linecap="round"/>` };
  return `<g transform="translate(${x},${y})">${P[k] || P.nebula}</g>`;
}
function badge(kind, x, y, n, ink) {
  const col = kind === 'cost' ? ['#9fe8ff', '#2a74ea'] : kind === 'cup' ? ['#c8ff9a', '#2fae4a'] : kind === 'up' ? ['#d2ffa0', '#27a844'] : kind === 'down' ? ['#ffb0b0', '#d0304a'] : ['#ffe58a', '#ff7a1c'] /* poder por encima del original: verde · por debajo: rojo · igual: color normal */, id = 'b' + (++UID);
  const shape = kind === 'cost' || kind === 'cup' ? 'M 0,-25 A 25,25 0 1 1 -0.1,-25 Z' : 'M 0,-27 L 23,-13 L 23,13 L 0,27 L -23,13 L -23,-13 Z';
  return `<g transform="translate(${x},${y})"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col[0]}"/><stop offset="1" stop-color="${col[1]}"/></linearGradient></defs>
    <path d="${shape}" fill="${ink}" transform="translate(1.5,3)" opacity=".4"/><path d="${shape}" fill="url(#${id})" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="${shape}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".5" transform="scale(.82)"/>
    <text x="0" y="11.5" text-anchor="middle" font-family="${TITLE}" font-weight="900" font-size="31" fill="#fff" stroke="${ink}" stroke-width="3.2" paint-order="stroke" stroke-linejoin="round">${n}</text></g>`;
}

/* ---------- variantes (skins): mismo personaje con otro vestuario, paleta y escena ---------- */
const SKINS = ['base', 'gala', 'sombra', 'neon', 'verano']; packExtras(SKINS);
const pk = (a, h, sh) => a[(h >>> sh) % a.length];
// fondo de variante: misma familia de escena, pero con paleta, astro y detalles propios de cada carta
function skinBg(id, v, scene) { const h = hash(id + v + 'bg');
  if (v === 'gala') { const sc = scene || pk(['salon', 'salon', 'salon', 'biblioteca'], h, 2), P = pk([['#2a0c24', '#7a2444', '#f0b060', '#a81c38'], ['#0c1440', '#24448a', '#a8d0ff', '#1f4fb8'], ['#0c2a1c', '#1f6a4a', '#d8f0a8', '#1f8a4c'], ['#1c0c3a', '#5a2a9a', '#e8b8ff', '#6a2ab0'], ['#2a1c08', '#8a5a1c', '#ffe6a8', '#c8901c']], h, 5);
    return sc === 'salon' ? { scene: 'salon', sky: P.slice(0, 3), cur: P[3] } : { scene: 'biblioteca', sky: [P[0], P[1], P[2]], items: 'stars' }; }
  if (v === 'sombra') { const sc = scene || pk(['ruinas', 'ruinas', 'observatorio', 'ruinas', 'bosque'], h, 2), P = pk([['#05030f', '#22104e', '#6a24a8', '#e0364e', '#b06af0'], ['#020a14', '#0c2a4e', '#1f6a9a', '#7af0ff', '#3ab0e0'], ['#0a0a04', '#2a2a0c', '#6a5a1c', '#ffd24a', '#c8a030'], ['#0c0408', '#3a0c1c', '#8a1c3a', '#ff8a5c', '#e04a5a'], ['#04100a', '#0c3a2a', '#1f7a5a', '#b8ff9a', '#3ac88a']], h, 5);
    return sc === 'ruinas' ? { scene: 'ruinas', sky: P.slice(0, 3), moon: P[3], fog: P[4], mx: pk([92, 150, 208], h, 9) } : { scene: sc, sky: P.slice(0, 3), items: sc === 'bosque' ? 'leaves' : 'stars' }; }
  if (v === 'neon') { const sc = scene || pk(['arcade', 'arcade', 'ciudad', 'arcade'], h, 2), P = pk([[['#080624', '#3a1280', '#ff3fa8'], ['#ffe45c', '#ff3fa8'], '#ff4fd0', '#3af0ff'], [['#04101c', '#0c3a6a', '#3af0ff'], ['#b8ff9a', '#3af0ff'], '#3af0ff', '#b8ff9a'], [['#140424', '#4a0c6a', '#ff8a3c'], ['#fff3a0', '#ff5f3c'], '#ff8a3c', '#ffe45c'], [['#040c1c', '#1c1c7a', '#b06af0'], ['#ff9af0', '#8a4fff'], '#b06af0', '#ff9af0']], h, 5);
    return sc === 'arcade' ? { scene: 'arcade', sky: P[0], sun: P[1], grid: P[2], line: P[3], items: pk(['notes', 'stars'], h, 9) } : { scene: 'ciudad', sky: P[0], items: 'notes' }; }
  const sc = scene || pk(['playa', 'playa', 'playa', 'desierto', 'jardin'], h, 2), P = pk([[['#1f9af0', '#7fd8ff', '#fff3c8'], '#ff5f7a', '#1f8ae0'], [['#ff7a3c', '#ffc45a', '#fff0b8'], '#3ac8e0', '#e0703a'], [['#3a2a8a', '#c85a9a', '#ffc8a0'], '#ffd24a', '#5a3aa8'], [['#1fb8c8', '#a8f0e0', '#fffbe0'], '#ff8a2a', '#1fa0b0']], h, 5);
  return sc === 'playa' ? { scene: 'playa', sky: P[0], umb: P[1], sea: P[2], sx: pk([226, 150, 90], h, 9), sy: pk([74, 96, 130], h, 11) } : sc === 'jardin' ? { scene: 'jardin', items: 'petals' } : { scene: 'desierto', sky: P[0], items: 'stars' };
}
function applyVariant(card, v) { // cada carta combina a su manera el tema de la variante: colores, peinado, accesorio, pose y fondo
  const L = Object.assign({}, card.look), fem = L.sex !== 'm', h = hash(card.id + v); let bg = skinBg(card.id, v);
  if (v === 'gala') { const C = fem ? pk([['#a8204a', '#f0c24a'], ['#1f3fa8', '#cfd6e6'], ['#1f7a4c', '#f0c24a'], ['#6a2ab0', '#ffb0d0'], ['#1c1830', '#f0c24a'], ['#e8a020', '#ffffff']], h, 3) : pk([['#1c1830', '#c8324e'], ['#f4f0ff', '#1f3fa8'], ['#3a1028', '#f0c24a'], ['#14283a', '#3ac8e0'], ['#2a2a2a', '#7ed66a']], h, 3);
    Object.assign(L, { outfit: 'gala', c1: C[0], c2: '#ffffff', c3: C[1], head: fem ? pk(['tiara', 'tiara', 'crown', 'bow', 'flower'], h, 7) : pk([null, null, 'crown', 'clip'], h, 7), back: fem ? pk(['buns', 'buns', 'pony', 'long', 'bob'], h, 10) : L.back, locks: fem ? pk(['short', 'short', null], h, 13) : null, prop: null, armR: pk(['chest', 'chest', 'wave', 'down'], h, 15), armL: 'down', mouth: pk(['smile', 'smile', 'open', 'smirk'], h, 17), eyes: fem ? 'round' : 'sharp', brows: 'soft', ahoge: false }); }
  if (v === 'sombra') { const C = pk([['#1e1a30', '#4a4270', '#b06af0', '#e0364e'], ['#0c1c2a', '#24506a', '#3ac8e0', '#7af0ff'], ['#2a0c14', '#6a1c2c', '#ff5f4a', '#ffb02a'], ['#14200c', '#3a5a24', '#8ae04a', '#d8ff5c'], ['#1c1c1c', '#4a4a52', '#f0c24a', '#f0a02a']], h, 3);
    Object.assign(L, { outfit: 'shadow', hair: dark(L.hair, pk([.55, .4, .65], h, 7)), hair2: dark(L.hair2 || L.hair, .75), eye: C[3], c1: C[0], c2: C[1], c3: C[2], head: pk(['band', 'band', 'horns', 'goggles'], h, 9), bangs: pk(['swept', 'spiky', 'messy', 'side'], h, 12), brows: 'angry', mouth: pk(['flat', 'smirk', 'flat'], h, 15), eyes: 'sharp', blush: false, ahoge: false }); }
  if (v === 'neon') { const C = pk([['#3af0ff', '#ff4fd0'], ['#b8ff3a', '#b06af0'], ['#ff8a3c', '#3af0ff'], ['#ffe45c', '#3a8eff'], ['#ff5f9c', '#7affc8']], h, 3);
    Object.assign(L, { outfit: 'cyber', hair: mix(L.hair, C[1], .5), hair2: mix(L.hair2 || L.hair, '#3a2ad0', .55), c1: pk(['#15132e', '#1c1c24', '#24103a'], h, 6), c2: C[0], c3: C[1], head: pk(['visor', 'phones', 'visor', 'goggles'], h, 8), back: fem ? pk(['pony', 'twin', 'bob', 'short'], h, 11) : pk(['short', 'crop'], h, 11), bangs: pk(['spiky', 'side', 'messy', 'blunt'], h, 14), mouth: pk(['smirk', 'grin', 'open'], h, 17), ahoge: false, locks: null }); if (h % 3 === 0) { L.prop = 'mic'; L.armR = 'mic'; } }
  if (v === 'verano') { const C = fem ? pk([['#ff7a5c', '#ffe45c'], ['#1fb8c8', '#ffffff'], ['#ffd24a', '#ff7a9a'], ['#ff8ac0', '#fff6a8'], ['#5ac86a', '#ffe45c']], h, 3) : pk([['#1f9ad8', '#ffd24a'], ['#e04a3a', '#fff6a8'], ['#2fae6a', '#ff8a5c'], ['#ff8a2a', '#3af0ff'], ['#8a4fd0', '#ffe45c']], h, 3);
    Object.assign(L, { outfit: 'summer', c1: C[0], c2: '#ffffff', c3: C[1], head: pk(['strawhat', 'strawhat', 'flower', 'goggles', 'beret'], h, 7), prop: null, armR: pk(['wave', 'raise', 'chest', 'wave'], h, 10), armL: 'down', mouth: pk(['grin', 'open', 'smile'], h, 13), eyes: fem ? pk(['happy', 'round', 'round'], h, 15) : L.eyes, brows: 'soft', ahoge: h % 4 === 0, back: fem ? pk([L.back, 'twin', 'pony', 'bob'], h, 17) : L.back }); }
  if (L.animal) { // cada animal tiene sus propias variantes: conserva su pelaje y lleva sombrero, cuello, objeto y escena acordes con la especie
    const o = card.look, T = (ASKIN[L.animal] || {})[v]; Object.assign(L, { hair: v === 'sombra' ? dark(o.hair, .32) : o.hair, hair2: v === 'sombra' ? dark(o.hair2 || o.hair, .45) : o.hair2, c2: o.c2, eye: v === 'sombra' ? '#e0364e' : o.eye, brows: v === 'sombra' ? 'angry' : o.brows, blush: o.blush, eyes: o.eyes, mouth: v === 'sombra' ? 'smile' : v === 'verano' ? 'open' : o.mouth, armR: 'down' });
    L.c3 = { gala: '#c8324e', sombra: '#8a4fd0', neon: '#ff4fd0', verano: '#ffd24a' }[v];
    if (T) { L.head = T[0]; L.neck = T[1]; L.item = T[2] === undefined ? null : T[2]; if (T[2] === 'wave') { L.item = null; L.armR = 'wave'; } if (T[3]) bg = typeof T[3] === 'string' ? (['salon', 'ruinas', 'arcade', 'playa'].includes(T[3]) ? skinBg(card.id, v, T[3]) : { scene: T[3], items: SCI[T[3]] || 'stars' }) : T[3]; if (T[4]) L.c3 = T[4]; } }
  return Object.assign({}, card, { look: L, bg });
}
/* variantes por especie: [sombrero, cuello, objeto, escena, color del complemento] para gala, sombra, neón y verano */
const SCI = { jardin: 'petals', bosque: 'leaves', ciudad: 'notes', desierto: 'stars', biblioteca: 'stars', observatorio: 'stars' };
const NIGHT = (scene, items) => ({ scene, sky: ['#07041a', '#241260', '#6a2aa8'], items: items || 'stars' });
const ASKIN = {
  ardilla: { gala: ['tophat', 'bowtie', 'acorn', 'salon', '#7ed66a'], sombra: ['band', 'scarf', null, NIGHT('bosque', 'leaves')], neon: ['phones', 'cyber', 'wave', 'arcade'], verano: ['flowercrown', 'lei', 'icecream', 'jardin'] },
  perro: { gala: ['crown', 'medal', 'bone', 'salon'], sombra: ['pirate', 'bandana', null, 'ruinas', '#d8364a'], neon: ['cap', 'cyber', 'ball', 'ciudad'], verano: ['shades', 'lei', 'ball', 'playa'] },
  gato: { gala: ['tiara', 'pearls', null, 'salon', '#ff7ac0'], sombra: ['wizard', 'cape', null, 'observatorio'], neon: ['phones', 'cyber', 'mic', 'arcade'], verano: ['strawhat', 'bandana', 'fish', 'playa', '#ff7a5c'] },
  dragon: { gala: ['crown', 'cape', null, 'salon', '#f0c24a'], sombra: ['band', 'scarf', null, NIGHT('volcan', 'embers')], neon: ['visor', 'cyber', 'wave', 'arcade'], verano: ['shades', 'lei', 'icecream', 'playa'] },
  cocodrilo: { gala: ['tophat', 'bowtie', null, 'salon'], sombra: ['pirate', 'bandana', null, 'ruinas', '#d8364a'], neon: ['shades', 'cyber', 'wave', 'ciudad'], verano: ['snorkel', 'lei', 'ball', 'playa', '#ff7a5c'] },
  nutria: { gala: ['tiara', 'pearls', 'fish', 'salon', '#3ac8e0'], sombra: ['band', 'scarf', null, 'ruinas'], neon: ['visor', 'cyber', 'wave', 'arcade'], verano: ['snorkel', 'lei', 'fish', 'playa', '#3ac8e0'] },
  raton: { gala: ['tophat', 'bowtie', 'cheese', 'salon', '#ffcf4a'], sombra: ['wizard', 'cape', null, { scene: 'biblioteca', sky: ['#120a24', '#3a2458', '#8a5ab0'] }], neon: ['phones', 'cyber', 'wave', 'arcade'], verano: ['strawhat', 'bandana', 'icecream', 'playa', '#ff7a9a'] },
  mapache: { gala: ['tophat', 'tie', null, 'salon', '#8f7be8'], sombra: ['band', 'bandana', null, NIGHT('ciudad'), '#2c2640'], neon: ['cap', 'cyber', 'mic', 'arcade'], verano: ['shades', 'lei', 'icecream', 'playa'] },
  lagarto: { gala: ['crown', 'medal', null, 'salon'], sombra: ['band', 'scarf', null, NIGHT('desierto')], neon: ['visor', 'cyber', 'wave', 'arcade'], verano: ['shades', 'bandana', 'wave', 'desierto', '#ff7a5c'] },
  pajaro: { gala: ['tophat', 'bowtie', null, 'salon', '#ffb02a'], sombra: ['pirate', 'bandana', null, 'ruinas', '#d8364a'], neon: ['phones', 'cyber', 'wave', 'ciudad'], verano: ['sailor', 'lei', 'wave', 'playa', '#2450b8'] },
  zorro: { gala: ['tiara', 'pearls', null, 'salon', '#f0c24a'], sombra: ['band', 'scarf', null, 'ruinas'], neon: ['visor', 'cyber', 'wave', 'arcade'], verano: ['flowercrown', 'lei', 'wave', 'jardin'] },
  conejo: { gala: ['tophat', 'bowtie', 'carrot', 'salon', '#ff9ec4'], sombra: ['wizard', 'cape', null, 'observatorio'], neon: ['phones', 'cyber', 'wave', 'arcade'], verano: ['flowercrown', 'lei', 'carrot', 'jardin'] },
  buho: { gala: ['mortar', 'tie', null, 'biblioteca', '#f0c24a'], sombra: ['wizard', 'cape', null, 'observatorio'], neon: ['visor', 'cyber', 'wave', 'ciudad'], verano: ['strawhat', 'bandana', 'wave', 'jardin', '#ff7a5c'] },
  lobo: { gala: ['crown', 'cape', null, 'salon', '#6fc8f0'], sombra: ['band', 'scarf', null, NIGHT('nieve', 'snow')], neon: ['shades', 'cyber', 'wave', 'arcade'], verano: ['cap', 'bandana', 'ball', 'playa', '#3a8eff'] },
  oso: { gala: ['tophat', 'bowtie', 'honey', 'salon', '#ffcf4a'], sombra: ['pirate', 'bandana', null, 'ruinas', '#d8364a'], neon: ['phones', 'cyber', 'wave', 'ciudad'], verano: ['strawhat', 'lei', 'icecream', 'bosque'] },
  panda: { gala: ['tiara', 'pearls', 'bamboo', 'salon', '#7ed66a'], sombra: ['band', 'scarf', null, NIGHT('bosque', 'leaves'), '#d8364a'], neon: ['phones', 'cyber', 'mic', 'arcade'], verano: ['strawhat', 'lei', 'bamboo', 'jardin', '#7ed66a'] },
  pinguino: { gala: ['tophat', 'bowtie', null, 'salon', '#ffb02a'], sombra: ['pirate', 'bandana', null, NIGHT('nieve', 'snow'), '#d8364a'], neon: ['visor', 'cyber', 'wave', 'arcade'], verano: ['shades', 'lei', 'icecream', 'playa'] },
  rana: { gala: ['crown', 'cape', null, 'salon', '#c8324e'], sombra: ['wizard', 'cape', null, NIGHT('bosque', 'leaves')], neon: ['phones', 'cyber', 'mic', 'arcade'], verano: ['flowercrown', 'lei', 'wave', 'jardin'] },
  tortuga: { gala: ['tophat', 'bowtie', null, 'salon', '#8a5a3c'], sombra: ['band', 'scarf', null, 'ruinas', '#d8364a'], neon: ['shades', 'cyber', 'wave', 'ciudad'], verano: ['snorkel', 'lei', 'wave', 'playa', '#ff7a5c'] },
  erizo: { gala: ['tiara', 'pearls', null, 'salon', '#d8364a'], sombra: ['band', 'bandana', null, 'ruinas', '#2c2640'], neon: ['phones', 'cyber', 'wave', 'arcade'], verano: ['strawhat', 'lei', 'icecream', 'jardin'] },
};
/* retrato para iconos de perfil: solo la cabeza, centrada */
function portrait(card, skin) {
  { // con arte propio, el icono es un recorte de la imagen: el 60 % central del ancho, del 4 % al 50 % de la altura (donde va la cara)
    const key = skin && skin !== 'base' ? card.id + '_' + skin : card.id, AX = ARTX[key] || {}, src = AX.chr || ART[key];
    if (src) { const f = FACTIONS[card.faction] || FACTIONS.nebula, u = 'p' + (++UID), bgx = AX.bg || (ARTX[card.id] || {}).bg, im = h => `<image href="${esc(h)}" x="-33" y="-8" width="166" height="218" preserveAspectRatio="xMidYMid ${h === AX.chr ? 'meet' : 'slice'}"/>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${u}"><stop offset="0" stop-color="${lite(f.frame, .5)}"/><stop offset="1" stop-color="${f.plate}"/></radialGradient></defs><rect width="100" height="100" fill="url(#${u})"/>${AX.chr && bgx ? im(bgx) : ''}${im(src)}</svg>`; } }
  if (skin && skin !== 'base') card = applyVariant(card, SKALIAS[skin] || skin); const f = FACTIONS[card.faction] || FACTIONS.nebula, u = 'p' + (++UID);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-64 -76 128 128" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="${u}"><stop offset="0" stop-color="${lite(f.frame, .5)}"/><stop offset="1" stop-color="${f.plate}"/></radialGradient></defs><rect x="-64" y="-76" width="128" height="128" fill="url(#${u})"/>${star4(-44, -56, 9, '#fff', .6)}${star4(46, -40, 6, '#fff', .5)}${draw(Object.assign({ ink: '#2b1b3d' }, card.look, { tilt: 0, prop: null, armL: 'down', armR: 'down' }))}</svg>`;
}
/* ---------- reversos ---------- */
const BACKS = {
  estelar: { es: 'Estelar', en: 'Starry', c: ['#4a35b0', '#2d2080', '#8f7be8', '#ffd76a'], f: 'nebula' }, solar: { es: 'Solar', en: 'Solar', c: ['#f08a2a', '#b8421c', '#ffd98a', '#fff6c8'], f: 'sol' },
  oceano: { es: 'Océano', en: 'Ocean', c: ['#2a8af0', '#123a90', '#8fe0ff', '#ffffff'], f: 'marea' }, selva: { es: 'Selva', en: 'Jungle', c: ['#3fb86a', '#145a38', '#b8f08a', '#fff6a8'], f: 'brote' },
  magma: { es: 'Magma', en: 'Magma', c: ['#e0384e', '#5a0f28', '#ff9a6a', '#ffe45c'], f: 'brasa' }, glaciar: { es: 'Glaciar', en: 'Glacier', c: ['#cfe0ff', '#5a74d0', '#ffffff', '#7af0ff'], f: 'escarcha' },
  medianoche: { es: 'Medianoche', en: 'Midnight', c: ['#2c2640', '#0f0c22', '#c58aff', '#ff5fd0'], f: 'nebula' }, caramelo: { es: 'Caramelo', en: 'Candy', c: ['#ff8ac0', '#d0408a', '#fff0f8', '#7af0ff'], f: 'sol' },
  sakura: { es: 'Sakura', en: 'Sakura', c: ['#ffb3d1', '#c93f86', '#fff0f6', '#ffe27a'], f: 'brote', anim: 'brillo' }, aurora: { es: 'Aurora', en: 'Aurora', c: ['#3ac8a0', '#3a2a9a', '#7affd0', '#c58aff'], f: 'escarcha', anim: 'giro' },
  obsidiana: { es: 'Obsidiana', en: 'Obsidian', c: ['#2a2440', '#0d0a1c', '#7a3ad0', '#c58aff'], f: 'nebula' }, dragon: { es: 'Dragón', en: 'Dragon', c: ['#e0322a', '#5a0a10', '#ffc23a', '#fff0a8'], f: 'brasa', anim: 'latido' },
  tesoro: { es: 'Tesoro', en: 'Treasure', c: ['#f0b830', '#8a5a0c', '#fff6c8', '#ffffff'], f: 'sol', anim: 'brillo' }, abismo: { es: 'Abismo', en: 'Abyss', c: ['#0f3a6a', '#061428', '#4ad8ff', '#7af0ff'], f: 'marea' },
};
// reversos del editor: uno nuevo (4 colores + emblema) o cambios sobre uno del juego (nombre, colores, emblema, movimiento)
(function () { const PK = (typeof window !== 'undefined' && window.SNAPO_PACK) || {}, ok = id => /^[a-z][a-z0-9]{1,11}$/.test(String(id || '')), hex = x => /^#[0-9a-f]{6}$/i.test(String(x || ''));
  (Array.isArray(PK.reversos) ? PK.reversos : []).forEach(o => { if (!o || !ok(o.id)) return; const c = (Array.isArray(o.colores) ? o.colores : []).filter(hex), B0 = BACKS[o.id], f = FACTIONS[o.emblema] ? o.emblema : null, an = MOVS.includes(o.movimiento) ? o.movimiento : '';
    if (B0 && !B0.custom) { if (o.nombre) B0.es = B0.en = String(o.nombre); if (c.length >= 2) B0.c = [c[0], c[1], c[2] || c[0], c[3] || '#ffffff']; if (f) B0.f = f; if (an) B0.anim = an; if (imgOk(o.img)) B0.img = imgOk(o.img); return; }
    if (c.length < 2) { if (!imgOk(o.img)) return; c.push('#4a35b0', '#2d2080'); } BACKS[o.id] = { img: imgOk(o.img), es: String(o.nombre || o.id), en: String(o.nombre || o.id), c: [c[0], c[1], c[2] || c[0], c[3] || '#ffffff'], f: f || 'nebula', anim: an, custom: true }; });
})();
function back(kind) {
  const b = BACKS[kind] || BACKS.estelar, [c1, c2, c3, c4] = b.c, u = 'r' + (++UID), ink = '#150d33', an = b.anim || ''; let dots = '';
  const shine = an === 'brillo' ? `<path d="M -160,400 L -60,0 h 46 L -114,400 Z" fill="#fff" opacity=".32"><animateTransform attributeName="transform" type="translate" values="0 0;520 0;520 0" keyTimes="0;.45;1" dur="3.6s" repeatCount="indefinite"/></path>` : '';
  // reverso con dibujo propio: la imagen ocupa toda la carta (el juego le pone las esquinas redondas y el contorno)
  if (b.img) { const sway = an === 'giro'; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -40 328 454" class="cardsvg"><defs><clipPath id="${u}k"><rect x="0" y="0" width="300" height="400" rx="24"/></clipPath></defs><g clip-path="url(#${u}k)"><rect width="300" height="400" fill="${c2}"/><g>${sway ? '<animateTransform attributeName="transform" type="rotate" values="-2 150 200;2 150 200;-2 150 200" dur="5s" repeatCount="indefinite"/>' : ''}<image href="${b.img}" x="${sway ? -10 : 0}" y="${sway ? -12 : 0}" width="${sway ? 320 : 300}" height="${sway ? 424 : 400}" preserveAspectRatio="xMidYMid slice"/></g>${an === 'latido' ? '<rect width="300" height="400" fill="#fff" opacity="0"><animate attributeName="opacity" values="0;.24;0" dur="1.8s" repeatCount="indefinite"/></rect>' : ''}${shine}</g><rect x="0" y="0" width="300" height="400" rx="24" fill="none" stroke="${ink}" stroke-width="2.8"/></svg>`; }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; dots += star4(+(150 + Math.cos(a) * 96).toFixed(1), +(200 + Math.sin(a) * 96).toFixed(1), i % 2 ? 7 : 11, i % 2 ? c3 : c4, .9); }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -40 328 454" class="cardsvg"><defs><linearGradient id="${u}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lite(c1, .35)}"/><stop offset="1" stop-color="${dark(c1, .25)}"/></linearGradient>
    <radialGradient id="${u}b"><stop offset="0" stop-color="${lite(c2, .3)}"/><stop offset="1" stop-color="${c2}"/></radialGradient><pattern id="${u}p" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="14" fill="#fff"/></pattern></defs>
    <rect x="0" y="0" width="300" height="400" rx="24" fill="url(#${u}a)" stroke="${ink}" stroke-width="2.8"/><rect x="0" y="0" width="300" height="400" rx="24" fill="url(#${u}p)" opacity=".08"/>
    <rect x="16" y="16" width="268" height="368" rx="14" fill="url(#${u}b)" stroke="${ink}" stroke-width="2.2"/><rect x="26" y="26" width="248" height="348" rx="9" fill="none" stroke="${c3}" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" opacity=".8"/>
    <path d="M 150,70 L 250,200 L 150,330 L 50,200 Z" fill="${c1}" stroke="${ink}" stroke-width="2.2" opacity=".9"/><path d="M 150,92 L 232,200 L 150,308 L 68,200 Z" fill="none" stroke="${c3}" stroke-width="2"/>
    <g>${an === 'giro' ? '<animateTransform attributeName="transform" type="rotate" from="0 150 200" to="360 150 200" dur="16s" repeatCount="indefinite"/>' : ''}${dots}</g><circle cx="150" cy="200" r="46" fill="${c2}" stroke="${ink}" stroke-width="2.2"/><circle cx="150" cy="200" r="38" fill="none" stroke="${c4}" stroke-width="2">${an === 'latido' ? '<animate attributeName="r" values="38;44;38" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;.35;1" dur="1.8s" repeatCount="indefinite"/>' : ''}</circle><g transform="translate(150,200)"><g>${an === 'latido' ? '<animateTransform attributeName="transform" type="scale" values="1;1.14;1" dur="1.8s" repeatCount="indefinite"/>' : ''}<g transform="scale(3.4)">${emblem(b.f, 0, 0, c4)}</g></g></g>
    ${an === 'brillo' ? `<clipPath id="${u}k"><rect x="0" y="0" width="300" height="400" rx="24"/></clipPath><g clip-path="url(#${u}k)"><path d="M -160,400 L -60,0 h 46 L -114,400 Z" fill="#fff" opacity=".32"><animateTransform attributeName="transform" type="translate" values="0 0;520 0;520 0" keyTimes="0;.45;1" dur="3.6s" repeatCount="indefinite"/></path></g>` : ''}
    ${star4(46, 50, 13, c3)}${star4(254, 350, 13, c3)}${star4(254, 50, 8, c4)}${star4(46, 350, 8, c4)}</svg>`;
}

/* ---------- acabados de fondo (se desbloquean al reiniciar una carta Infinita) ---------- */
const FINS = ['normal', 'foil', 'prisma', 'tinta', 'oro', 'cosmos', 'cristal'], FLC = ['#ffffff', '#ffd76a', '#7af0ff', '#ff7ac0', '#b8ff9a', '#c58aff'];
function finish(fin, u, R, f) { // devuelve [sustituye la escena, svg]
  const stops = cs => cs.map((c, i) => `<stop offset="${(i / (cs.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join(''); let s = '';
  if (fin === 1) return [false, `<defs><linearGradient id="${u}fo" x1="0" y1="0" x2="1" y2="1">${stops(['#ff7ac0', '#ffe27a', '#7af0ff', '#c58aff', '#b8ff9a', '#ff7ac0', '#7af0ff'])}</linearGradient></defs><g class="fin-shift" style="mix-blend-mode:screen"><rect x="-140" y="20" width="580" height="346" fill="url(#${u}fo)" opacity=".55"/>${[-60, 40, 150, 260].map(x => `<path d="M ${x},366 L ${x + 120},20 h 26 L ${x + 26},366 Z" fill="#fff" opacity=".28"/>`).join('')}</g>`];
  if (fin === 2) { const cs = ['#ff7ac0', '#7af0ff', '#ffe27a', '#c58aff', '#b8ff9a', '#ffffff']; for (let y = 20, r = 0; y < 366; y += 38, r++) for (let x = 18 - (r % 2) * 22, i = 0; x < 282; x += 44, i++) s += `<path d="M ${x},${y + 38} l 22,-38 l 22,38 Z" fill="${cs[(i + r * 2) % 6]}" opacity="${f1(.18 + R() * .3)}"/><path d="M ${x + 22},${y} l 22,38 l 22,-38 Z" fill="${cs[(i * 3 + r) % 6]}" opacity="${f1(.12 + R() * .25)}"/>`; return [false, `<g style="mix-blend-mode:screen" class="fin-pulse">${s}</g>`]; }
  if (fin === 3) { s = `<rect x="18" y="20" width="264" height="346" fill="#0c0a18"/>`; for (let i = 0; i < 26; i++) { const x = 18 + R() * 264, y = 20 + R() * 300, l = 30 + R() * 90; s += `<path d="M ${f1(x)},${f1(y)} l ${f1(l)},${f1(-l * .6)}" stroke="#fff" stroke-width="${f1(.6 + R() * 1.8)}" opacity="${f1(.15 + R() * .5)}" stroke-linecap="round"/>`; }
    for (let i = 0; i < 9; i++) s += `<circle cx="${f1(18 + R() * 264)}" cy="${f1(20 + R() * 260)}" r="${f1(4 + R() * 22)}" fill="#fff" opacity="${f1(.05 + R() * .14)}"/>`; return [true, s + `<circle cx="150" cy="150" r="118" fill="none" stroke="#fff" stroke-width="2" opacity=".4" stroke-dasharray="6 9"/>`]; }
  if (fin === 4) { s = `<defs><radialGradient id="${u}au" cx=".5" cy=".4" r=".8">${stops(['#fffbe0', '#ffd24a', '#c8801a', '#7a4a10'])}</radialGradient></defs><rect x="18" y="20" width="264" height="346" fill="url(#${u}au)"/><g class="fin-spin" style="transform-origin:150px 150px">`; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; s += `<path d="M 150,150 L ${f1(150 + Math.cos(a - .07) * 400)},${f1(150 + Math.sin(a - .07) * 400)} L ${f1(150 + Math.cos(a + .07) * 400)},${f1(150 + Math.sin(a + .07) * 400)} Z" fill="#fff" opacity=".22"/>`; } return [true, s + '</g>']; }
  if (fin === 5) { s = `<defs><radialGradient id="${u}co" cx=".5" cy=".45" r=".8">${stops(['#5a2ab0', '#1c0c50', '#05020f'])}</radialGradient></defs><rect x="18" y="20" width="264" height="346" fill="url(#${u}co)"/><ellipse cx="90" cy="110" rx="110" ry="60" fill="#ff5fc8" opacity=".22"/><ellipse cx="220" cy="210" rx="110" ry="70" fill="#3ab0ff" opacity=".22"/>`; const cs = ['#fff', '#ffe27a', '#7af0ff', '#ff7ac0', '#c58aff'];
    for (let i = 0; i < 90; i++) s += `<circle class="${i % 4 ? '' : 'tw'}" cx="${f1(18 + R() * 264)}" cy="${f1(20 + R() * 346)}" r="${f1(.7 + R() * 2.4)}" fill="${cs[i % 5]}" opacity="${f1(.4 + R() * .6)}" style="animation-delay:${f1(-R() * 4)}s"/>`; return [true, s]; }
  s = `<defs><linearGradient id="${u}cr" x1="0" y1="0" x2="1" y2="1">${stops(['#f4fbff', '#a8d8ff', '#6a8af0'])}</linearGradient></defs><rect x="18" y="20" width="264" height="346" fill="url(#${u}cr)"/>`;
  for (let i = 0; i < 16; i++) { const x = 18 + R() * 264, y = 20 + R() * 346, w = 20 + R() * 60, h2 = 40 + R() * 110, a = R() * 180; s += `<path d="M 0,${f1(-h2 / 2)} L ${f1(w / 2)},0 L 0,${f1(h2 / 2)} L ${f1(-w / 2)},0 Z" fill="${i % 2 ? '#fff' : '#7fb8ff'}" opacity="${f1(.18 + R() * .35)}" transform="translate(${f1(x)},${f1(y)}) rotate(${f1(a)})"/>`; } return [true, s];
}
function flare(n, R) { const c = FLC[n % FLC.length], k = n % 3; let s = ''; for (let i = 0; i < 12; i++) { const x = +f1(24 + R() * 252), y = +f1(26 + R() * 250), r = +f1(3 + R() * 7); s += `<g class="flare" style="animation-delay:${f1(-R() * 3)}s;transform-origin:${f1(x)}px ${f1(y)}px">${k === 0 ? star4(x, y, r, c) : k === 1 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * .7)}" fill="none" stroke="${c}" stroke-width="1.6"/>` : `<path d="M ${f1(x)},${f1(y - r)} l ${f1(r * .6)},${f1(r)} l ${f1(-r * .6)},${f1(r)} l ${f1(-r * .6)},${f1(-r)} Z" fill="${c}"/>`}</g>`; } return s; }

/* card: {id,name,epithet,cost,power,faction,look,bg,num}  opt: {rarity 0-4, cost, pow, mini, hideCost, lang} */
function svg(card, opt = {}) {
  const skin = opt.skin && SKINS.includes(opt.skin) ? opt.skin : 'base'; if (skin !== 'base') card = applyVariant(card, SKALIAS[skin] || skin);
  const f = FACTIONS[card.faction] || FACTIONS.nebula, u = 'k' + (++UID), ink = f.ink, R = rng(hash(card.id + skin)), rar = opt.rarity || 0, out = rar >= 2, fs = opt.frame != null ? opt.frame : rar, BD = opt.border && BORDERS[opt.border] ? opt.border : null; // out: personaje en 3D (según rareza) · fs: estilo de borde elegido
  const look = card.look || {}, fr = f.frame, frL = lite(fr, .5), frD = dark(fr, .3), LW = 2.2;
  const WIN = 'M 30,20 H 270 Q 282,20 282,32 V 366 H 18 V 32 Q 18,20 30,20 Z';
  const OUT = 'M 24,0 H 276 Q 300,0 300,24 V 376 Q 300,400 276,400 H 24 Q 0,400 0,376 V 24 Q 0,0 24,0 Z';
  // colocación: la cabeza queda claramente dentro de la ventana, o claramente por fuera del marco
  let k = look.scale || 1.2, cy = Math.min(150, 36 - topOf(look) * k), dx3 = 0; if (cy + topOf(look) * k < 30 && cy + topOf(look) * k > -6) cy = -10 - topOf(look) * k; cy = Math.max(cy, 96);
  if (rar === 1) cy = Math.max(88, Math.min(cy, -12 - topOf(look) * k)); // Infrecuente: la cabeza rompe el borde superior del marco
  if (out) { // 3D: el personaje crece, la cabeza sobrepasa el marco por arriba y se desplaza hacia el lado de su brazo activo para romper también el lateral
    k *= 1.3; cy = -40 - topOf(look) * k; if (cy > 150) { k = 190 / -topOf(look); cy = 150; } cy = Math.max(cy, 76);
    dx3 = look.prop && look.armR !== 'chest' && look.armR !== 'mic' ? 26 : (look.armR === 'wave' || look.armR === 'raise' || look.armR === 'point') ? 20 : ((look.tilt || 0) >= 0 ? 14 : -14); }
  const breaks = cy + topOf(look) * k < 20;
  const defs = `
    <linearGradient id="${u}fr" x1="0" y1="0" x2="1" y2="1"${BD && BORDERS[BD].anim === 'brillo' ? ' spreadMethod="reflect"' : ''}>${BD && BORDERS[BD].anim ? { giro: '<animateTransform attributeName="gradientTransform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="5s" repeatCount="indefinite"/>', brillo: '<animateTransform attributeName="gradientTransform" type="translate" values="-.7 -.7;.7 .7;-.7 -.7" dur="4.5s" repeatCount="indefinite"/>', latido: '<animate attributeName="x2" values="1;.25;1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="y2" values="1;.25;1" dur="2.4s" repeatCount="indefinite"/>' }[BORDERS[BD].anim] : ''}${(BD ? BORDERS[BD].g : fs >= 4 ? ['#fff6c0', '#f2b830', '#ff8ad0', '#fff6c0', '#7af0ff', '#f2b830'] : fs === 3 ? [lite(fr, .8), fr, dark(fr, .5), lite(fr, .6), fr, dark(fr, .45)] : [frL, fr, frD]).map((c, i, a) => `<stop offset="${(i / (a.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('')}</linearGradient>
    <linearGradient id="${u}nm" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="${f.name[0]}"/><stop offset="1" stop-color="${f.name[1]}"/></linearGradient>
    <linearGradient id="${u}vg" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="${ink}" stop-opacity="0"/><stop offset="1" stop-color="${ink}" stop-opacity=".55"/></linearGradient>
    <pattern id="${u}stp" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="10" fill="#fff"/></pattern>
    <clipPath id="${u}win"><path d="${WIN}"/></clipPath>
    <clipPath id="${u}chr"><path d="${WIN}"/>${out ? '<rect x="-60" y="-90" width="420" height="378"/>' : breaks ? '<rect x="18" y="-40" width="264" height="64"/>' : ''}</clipPath>`;
  const fin = opt.fin | 0, FN = fin ? finish(fin, u, R, f) : null, BGX = (ARTX[skin === 'base' ? card.id : card.id + '_' + skin] || {}).bg || (ARTX[card.id] || {}).bg;
  const bg = `<g clip-path="url(#${u}win)"><g class="lay-bg">${FN && FN[0] ? '' : BGX ? `<image href="${esc(BGX)}" x="18" y="20" width="264" height="346" preserveAspectRatio="xMidYMid slice"/>` : scene(card, u, R)}${FN ? FN[1] : ''}</g>${fin ? flare(opt.flare | 0, R) : ''}<rect x="18" y="20" width="264" height="346" fill="url(#${u}vg)"/></g>`;
  const akey = skin === 'base' ? card.id : card.id + '_' + skin, img = ART[akey], AX = ARTX[akey] || {}; // cada variante usa su propio archivo: art/<id>_<variante>.png
  // arte propio: imagen completa, o personaje recortado (PNG transparente) sobre el fondo. Con rareza 3D el personaje puede sobresalir del marco;
  // escala y desplazamiento se ajustan por carta desde el editor
  const pop = out && AX.d3 !== 'no' && (AX.chr || AX.d3 === 'sobresale'), sc = (+AX.s > 0 ? +AX.s : 1) * (pop ? 1.14 : 1), tx = (+AX.x || 0), ty = (+AX.y || 0) - (pop ? 26 : 0);
  const imgEl = (href, clip) => `<g clip-path="url(#${u}${clip})"><g class="lay-chr"><image href="${esc(href)}" x="18" y="20" width="264" height="346" preserveAspectRatio="xMidYMid ${AX.chr ? 'meet' : 'slice'}" transform="translate(${f1(150 + tx)},${f1(366 + ty)}) scale(${f1(sc * 100) / 100}) translate(-150,-366)"${pop ? ' style="filter:drop-shadow(6px 8px 0 rgba(20,10,60,.35))"' : ''}/></g></g>`;
  const chr = AX.chr ? imgEl(AX.chr, pop ? 'chr' : 'win') : img ? (pop || AX.s || AX.x || AX.y ? imgEl(img, pop ? 'chr' : 'win') : `<image href="${esc(img)}" x="18" y="20" width="264" height="346" preserveAspectRatio="xMidYMid slice" clip-path="url(#${u}win)"/>`)
    : `<g clip-path="url(#${u}chr)"><g class="lay-chr"><g transform="translate(${150 + (look.dx || 0) + dx3},${f1(cy)}) scale(${f1(k * 100) / 100})" style="filter:drop-shadow(${out ? '7px 9px 0 rgba(20,10,60,.38)' : '3px 4px 0 rgba(20,10,60,.28)'})">${draw(Object.assign({ ink: '#2b1b3d' }, look))}</g></g></g>`;
  const name = card.name || '', ep = card.epithet || '', up = name.toUpperCase(), wide = t => (t.match(/[\u1100-\uffdc]/g) || []).length, nw = up.length * 21 + wide(up) * 10, nmax = 200; // los caracteres chinos, japoneses y coreanos ocupan más
  const PL = 'M -124,-23 H 110 L 122,-11 V 23 H -112 L -124,11 Z';
  const panel = `<g clip-path="url(#${u}win)"><path d="M 18,300 L 282,286 V 366 H 18 Z" fill="${dark(f.plate, .5)}"/><path d="M 18,300 L 282,286 V 366 H 18 Z" fill="url(#${u}stp)" opacity=".05"/><path d="M 18,300 L 282,286" stroke="${ink}" stroke-width="${LW}"/><path d="M 18,304 L 282,290" stroke="${lite(f.plate, .3)}" stroke-width="1.4" opacity=".7"/></g>`;
  const plate = `<g transform="translate(150,293) rotate(-3)"><path d="${PL}" fill="${ink}" transform="translate(3,4)" opacity=".45"/><path d="${PL}" fill="${f.plate}" stroke="${ink}" stroke-width="${LW}" stroke-linejoin="round"/>
    <path d="${PL}" fill="url(#${u}stp)" opacity=".06"/><path d="M -117,-17 H 106" stroke="${lite(f.plate, .55)}" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>
    <text x="-2" y="11" text-anchor="middle" font-family="${TITLE}" font-style="italic" font-weight="900" font-size="${f1(30 * FSC.name)}" letter-spacing=".5" fill="url(#${u}nm)" stroke="${ink}" stroke-width="3.6" paint-order="stroke" stroke-linejoin="round" ${nw > nmax ? `textLength="${nmax}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(up)}</text>
    ${star4(114, -24, 12, f.glow)}${star4(114, -24, 5.5, '#fff')}</g>`;
  const pill = opt.mini ? '' : `<g transform="translate(150,338)"><rect x="-116" y="-14" width="232" height="28" rx="14" fill="${ink}" opacity=".4" transform="translate(1.5,2.5)"/>
    <rect x="-116" y="-14" width="232" height="28" rx="14" fill="${lite(fr, .82)}" stroke="${ink}" stroke-width="${LW}"/><circle cx="-100" cy="0" r="9.5" fill="${f.plate}" stroke="${ink}" stroke-width="1.8"/>${emblem(card.faction, -100, 0, f.glow).replace('<g ', '<g style="transform-box:fill-box" ')}
    <text x="9" y="4.6" text-anchor="middle" font-family="${TEXT}" font-weight="700" font-size="${f1(12.5 * FSC.text)}" fill="${ink}" ${ep.length * 7.2 + wide(ep) * 5.6 > 186 ? 'textLength="186" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(ep)}</text></g>`;
  const frame = `<path fill-rule="evenodd" d="${OUT} ${WIN}" fill="url(#${u}fr)"/><path fill-rule="evenodd" d="${OUT} ${WIN}" fill="url(#${u}stp)" opacity=".09"/>
    <path d="${OUT}" fill="none" stroke="${ink}" stroke-width="${LW + .6}"/><path d="M 26,5.5 H 274 Q 294.5,5.5 294.5,26 V 130" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    <path d="M 5.5,270 V 374 Q 5.5,394.5 26,394.5 H 150" fill="none" stroke="${frD}" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;
  const winLine = `<path d="${WIN}" fill="none" stroke="${ink}" stroke-width="${LW}"/>`;
  const foot = `<g>${emblem(card.faction, 30, 383, dark(fr, .62))}<text x="44" y="387.5" font-family="${TITLE}" font-weight="800" font-size="11" letter-spacing="2.2" fill="${dark(fr, .62)}">${esc((opt.fac || f[opt.lang] || f.es).toUpperCase())}</text>
    <text x="272" y="387.5" text-anchor="end" font-family="${TITLE}" font-weight="800" font-size="11" letter-spacing="1.5" fill="${dark(fr, .62)}">Nº ${String(card.num || 1).padStart(2, '0')}</text>
    <path d="M 132,383 H 226" stroke="${dark(fr, .62)}" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="1 5" opacity=".7"/></g>`;
  const cost = opt.cost != null ? opt.cost : card.cost, pow = opt.pow != null ? opt.pow : card.power;
  const pwb = badge(pow > card.power ? 'up' : pow < card.power ? 'down' : 'pow', 276, 20, pow, ink), cob = opt.hideCost ? '' : badge(cost < card.cost ? 'cup' : 'cost', 24, 20, cost, ink), badges = opt.mini ? (cob ? `<g transform="translate(36,28) scale(1.6) translate(-24,-20)">${cob}</g>` : '') + `<g transform="translate(262,30) scale(1.7) translate(-276,-20)">${pwb}</g>` : cob + pwb; // en las cartas pequeñas de la partida (mano y tablero) el coste y el poder van mucho más grandes
  const cn = [[10, 10, 1, 1], [290, 10, -1, 1], [10, 390, 1, -1], [290, 390, -1, -1]], dkc = dark(fr, .55);
  let deco = '';
  if (fs >= 1) deco += `<rect x="5" y="5" width="290" height="390" rx="20" fill="none" stroke="${fs >= 4 ? '#fff' : frL}" stroke-width="1.4" opacity=".85"/>` + cn.map(q => star4(q[0], q[1], 6, fs >= 4 ? '#fff' : frL)).join('');
  if (fs === 2) deco += cn.map(([x, y, a, b]) => `<path d="M ${x + a * 2},${y + b * 34} V ${y + b * 12} Q ${x + a * 2},${y + b * 2} ${x + a * 12},${y + b * 2} H ${x + a * 34}" fill="none" stroke="${f.glow}" stroke-width="2.6" stroke-linecap="round"/>`).join('');
  if (fs >= 3) deco += cn.map(([x, y, a, b]) => `<path d="M ${x - a * 2},${y + b * 50} C ${x - a * 2},${y + b * 22} ${x + a * 6},${y + b * 10} ${x + a * 22},${y + b * 6} C ${x + a * 12},${y + b * 12} ${x + a * 8},${y + b * 20} ${x + a * 8},${y + b * 30} M ${x + a * 50},${y - b * 2} C ${x + a * 30},${y - b * 2} ${x + a * 16},${y + b * 4} ${x + a * 8},${y + b * 12}" fill="none" stroke="${fs >= 4 ? '#fff' : dkc}" stroke-width="2.2" stroke-linecap="round" opacity=".9"/><circle cx="${x + a * 3}" cy="${y + b * 3}" r="4.5" fill="${f.glow}" stroke="${ink}" stroke-width="1.4"/>`).join('')
    + `<path d="M 150,2 l 9,8 l -9,9 l -9,-9 Z" fill="${f.glow}" stroke="${ink}" stroke-width="1.6"/><path d="M 120,10 H 136 M 164,10 H 180 M 8,150 V 250 M 292,150 V 250" stroke="${fs >= 4 ? '#fff' : dkc}" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>`;
  if (fs >= 4) deco = `<path d="${OUT}" fill="none" stroke="${f.glow}" stroke-width="9" opacity=".45"/>` + deco + [60, 105, 195, 240].map(x => star4(x, 10, 4.5, '#fff') + star4(x, 391, 4.5, '#fff')).join('') + [70, 120, 280, 330].map(y => star4(9, y, 4.5, '#fff') + star4(291, y, 4.5, '#fff')).join('')
    + `<path d="M 132,2 L 138,-12 L 144,-2 L 150,-18 L 156,-2 L 162,-12 L 168,2 Z" fill="#ffe27a" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="150" cy="-4" r="2.6" fill="#ff5fa2"/>`;
  if (BD) deco = borderDeco(BD, cn, ink); // un borde especial sustituye a los adornos de rareza
  const neon = fs >= 2 ? `<path d="${WIN}" fill="none" stroke="${f.glow}" stroke-width="7" opacity=".35"/><path d="${WIN}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".9" transform="translate(150,193) scale(.972) translate(-150,-193)"/>` : '';
  const body = (out || breaks) ? `${bg}${frame}${deco}${winLine}${neon}${chr}${panel}<path d="M 18,300 V 366 H 282 V 286" fill="none" stroke="${ink}" stroke-width="${LW}"/>` : `${bg}${chr}${panel}${frame}${deco}${winLine}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -40 328 454" class="cardsvg"><defs>${defs}</defs>${body}${BD && BORDERS[BD].img ? `<image href="${BORDERS[BD].img}" x="0" y="0" width="300" height="400" preserveAspectRatio="none"/>` : ''}${fs >= 4 && !BD ? `<path class="fr-run" d="${OUT}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" pathLength="400" stroke-dasharray="46 154"/>` : ''}${plate}${pill}${foot}${badges}</svg>`;
}
function probeArt(keys) { // comprueba de 12 en 12 qué imágenes existen. Clave 'ne01' o 'ne01_gala' -> art/ne01/base.png o art/ne01/gala.png (y, por compatibilidad, art/ne01.png o art/ne01_gala.png)
  const R = G.SNAPO_ART_ROOT || '', one = k => new Promise(res => { const j = k.indexOf('_'), id = j < 0 ? k : k.slice(0, j), sk = j < 0 ? 'base' : k.slice(j + 1), urls = [];
    ['png', 'webp', 'jpg', 'jpeg'].forEach(x => urls.push(`${R}art/${id}/${sk}.${x}`)); ['png', 'webp', 'jpg'].forEach(x => urls.push(`${R}art/${k}.${x}`));
    (function next(i) { if (i >= urls.length) return res(); const im = new Image(); im.onload = () => { ART[k] = im.src; res(); }; im.onerror = () => next(i + 1); im.src = urls[i]; })(0); });
  return (async () => { for (let i = 0; i < keys.length; i += 12) await Promise.all(keys.slice(i, i + 12).map(one)); })();
}
G.CARD = { MOVS, ARTX, SKNAMES, SKALIAS, BORDERS, FINS, svg, FACTIONS, SCENES, probeArt, ART, badge, locSvg, star4, SKINS, applyVariant, portrait, BACKS, back };
})(typeof window !== 'undefined' ? window : globalThis);
