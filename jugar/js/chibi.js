/* ISEKARD · personajes anime en SVG por piezas (v2: proporciones y detalle más realistas) */
(function (G) {
'use strict';
let UID = 0;
const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { a = hex(a); b = hex(b); return toHex(a.map((v, i) => v + (b[i] - v) * t)); };
const lite = (c, t = .3) => mix(c, '#ffffff', t);
const dark = (c, t = .3) => mix(c, '#1b1140', t);
const SKIN = { fair: '#ffe3d2', peach: '#fbd3b8', tan: '#e3ae88', brown: '#b07a58', pale: '#f1e9fb' };
const FR0 = {
  messy: [[57, 8], [47, 26], [40, -12], [27, -1], [16, -18], [2, 9], [-8, -18], [-22, -2], [-32, -14], [-45, 24], [-57, 8]],
  blunt: [[57, 12], [49, 28], [42, -7], [28, -4], [20, -7], [6, -4], [0, -7], [-6, -4], [-20, -7], [-28, -4], [-42, -7], [-49, 28], [-57, 12]],
  side: [[57, 6], [48, 24], [42, -14], [22, -1], [8, -24], [-30, 3], [-40, -12], [-47, 26], [-57, 8]],
  part: [[57, 8], [47, 28], [38, -8], [22, -4], [0, -50], [-22, -4], [-38, -8], [-47, 28], [-57, 8]],
  spiky: [[57, 2], [51, 14], [43, -14], [33, 1], [24, -20], [12, 3], [2, -22], [-10, 5], [-18, -20], [-30, 1], [-40, -14], [-51, 14], [-57, 2]],
  swept: [[57, 0], [50, 10], [44, -18], [30, -12], [16, -30], [-8, -14], [-24, -28], [-40, -6], [-46, -18], [-51, 10], [-57, 0]],
};
const FRINGE = {}; for (const k in FR0) FRINGE[k] = FR0[k].map(([x, y]) => [+(x * .9).toFixed(1), +(y * .92 - 6).toFixed(1)]);
function fringePath(seq) {
  const a = seq[0], z = seq[seq.length - 1];
  let d = `M ${z[0]},${z[1]} C -61,-48 -38,-77 0,-77 C 38,-77 61,-48 ${a[0]},${a[1]}`;
  for (let i = 1; i < seq.length; i++) {
    const q = seq[i - 1], p = seq[i], tip = i % 2 === 1;
    const cx = tip ? q[0] + (p[0] - q[0]) * .15 : q[0] + (p[0] - q[0]) * .75, cy = tip ? q[1] + (p[1] - q[1]) * .65 : q[1] + (p[1] - q[1]) * .45;
    d += ` Q ${cx.toFixed(1)},${cy.toFixed(1)} ${p[0]},${p[1]}`;
  }
  return d + ' Z';
}
const TOP = { santa: -122, strawhat: -92, tiara: -86, band: -78, visor: -78, witch: -150, crown: -108, cat: -98, halo: -112, phones: -88, bow: -96, horns: -98, beret: -98, goggles: -78, flower: -80, clip: -78 };
const HK = .86, HEADT = `translate(0,${(46 * (1 - HK)).toFixed(2)}) scale(${HK})`;
function topOf(s) { if (s.food) return -76; /* el vapor de la Salchicha no cuenta: si no, la ficha salía del marco aunque no estuviera mejorada */ if (s.animal) { const e = (ANIMALS[s.animal] || {}).ears, hat = ({ santa: -112, wizard: -128, tophat: -96, strawhat: -92, mortar: -80, pirate: -84, phones: -76 })[s.head] || (s.head ? -84 : 0); return Math.min(e === 'long' ? -118 : e === 'point' || e === 'tuft' ? -84 : e === 'horn' ? -92 : -68, hat || 0); } let t = -78; if (s.ahoge) t = -106; if (s.back === 'buns') t = Math.min(t, -86); if (s.head && TOP[s.head] < t) t = TOP[s.head]; return 46 * (1 - HK) + HK * t; }
// codo y mano: desplazamiento en x desde el hombro (hacia fuera) e y absoluta
const POSE = { down: [5, 160], hip: [-2, 133], raise: [24, 34], wave: [32, 46], hold: [-28, 112], point: [70, 72], chest: [-26, 100], grip: [34, 96], mic: [-22, 94] };
const PROT = { sword: 14, staff: 5, mic: -13, spear: 6, axe: 10, wand: 20 }; // inclinación del objeto agarrado (grados, hacia fuera)

function draw(s) {
  if (s.food === 'salchicha') return drawSausage(s); // ficha con forma de comida (Salchicha)
  if (s.animal) return drawAnimal(s);
  const u = 'c' + (++UID), fem = s.sex !== 'm';
  const skin = SKIN[s.skin] || s.skin || SKIN.fair, skinS = mix(skin, '#b8506a', .3), OL = s.ink || '#2b1b3d';
  const H = s.hair, HS = dark(H, .34), HL = lite(H, .5), H2 = s.hair2 || HS;
  const c1 = s.c1 || '#6a5acd', c2 = s.c2 || '#ffffff', c3 = s.c3 || '#ffd76a', E = s.eye || '#3aa0ff';
  const SW = 1.7;
  const st = (w = SW) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const S = (d, fill, w = SW, x = '') => `<path d="${d}" fill="${fill}" ${st(w)} ${x}/>`;
  const F = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
  const L = (d, col, w = 1.4, x = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const defs = [], o = [];
  const lg = (id, a, b, x2 = 0, y2 = 1) => { defs.push(`<linearGradient id="${u}${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`); return `url(#${u}${id})`; };
  const clip = (id, d) => { defs.push(`<clipPath id="${u}${id}"><path d="${d}"/></clipPath>`); return `clip-path="url(#${u}${id})"`; };
  const gHair = lg('h', lite(H, .1), H2), gSkin = lg('s', skin, mix(skin, skinS, .3)), gC1 = lg('a', lite(c1, .14), dark(c1, .2));
  const metal = (id, c) => { defs.push(`<linearGradient id="${u}${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lite(c, .65)}"/><stop offset=".45" stop-color="${c}"/><stop offset=".6" stop-color="${lite(c, .35)}"/><stop offset="1" stop-color="${dark(c, .35)}"/></linearGradient>`); return `url(#${u}${id})`; };
  const strands = (cl, xs, y0, y1, sway = 5) => `<g ${cl}>${xs.map((x, i) => L(`M ${x},${y0} C ${x + sway},${y0 + (y1 - y0) * .33} ${x - sway},${y0 + (y1 - y0) * .66} ${x + (i % 2 ? 2 : -2)},${y1}`, i % 3 ? HS : HL, 1.1, `opacity="${i % 3 ? .5 : .45}"`)).join('')}</g>`;

  /* ---------- pelo trasero ---------- */
  const back = s.back || (fem ? 'short' : 'crop');
  o.push(`<g transform="${HEADT}">`);
  const BK = {
    short: 'M -51,4 C -59,-48 -38,-79 0,-79 C 38,-79 59,-48 51,4 C 53,18 50,28 45,38 L 41,27 L 35,40 L 0,44 L -35,40 L -41,27 L -45,38 C -50,28 -53,18 -51,4 Z',
    bob: 'M -51,0 C -61,-50 -38,-79 0,-79 C 38,-79 61,-50 51,0 C 59,24 57,46 42,58 C 44,49 40,43 34,41 L -34,41 C -40,43 -44,49 -42,58 C -57,46 -59,24 -51,0 Z',
    crop: 'M -48,8 C -57,-48 -38,-79 0,-79 C 38,-79 57,-48 48,8 L 46,20 L 42,8 L -42,8 L -46,20 Z',
    long: 'M -51,0 C -61,-50 -38,-79 0,-79 C 38,-79 61,-50 51,0 C 61,40 57,84 69,132 C 60,130 54,124 50,116 C 50,142 55,160 61,176 C 44,170 36,150 34,126 L -34,126 C -36,150 -44,170 -61,176 C -55,160 -50,142 -50,116 C -54,124 -60,130 -69,132 C -57,84 -61,40 -51,0 Z',
  };
  const bpath = BK[back] || BK.short;
  if (back === 'twin') { const tl = sx => { const d = `M ${sx * 44},-10 C ${sx * 74},-6 ${sx * 84},40 ${sx * 76},90 C ${sx * 72},118 ${sx * 80},140 ${sx * 88},156 C ${sx * 66},150 ${sx * 54},128 ${sx * 56},94 C ${sx * 58},56 ${sx * 54},26 ${sx * 42},10 Z`; return S(d, gHair) + strands(clip('tw' + (sx > 0 ? 1 : 0), d), [sx * 58, sx * 66, sx * 74], -4, 150, 5) + `<ellipse cx="${sx * 50}" cy="2" rx="6" ry="7.5" fill="${c3}" ${st(1.3)}/>`; }; o.push(tl(-1), tl(1)); }
  if (back === 'pony') { const d = 'M 30,-58 C 72,-72 94,-32 85,18 C 79,54 86,84 97,102 C 72,97 60,70 62,36 C 64,4 54,-22 34,-34 Z'; o.push(S(d, gHair), strands(clip('pt', d), [52, 62, 72, 82], -50, 96, 8)); }
  if (back === 'buns') { const b = sx => `<circle cx="${sx * 42}" cy="-66" r="18" fill="${gHair}" ${st()}/>` + L(`M ${sx * 42 - 11},-72 q 10,-12 22,-2 M ${sx * 42 - 12},-62 q 12,8 23,-2`, HS, 1.1, 'opacity=".55"') + L(`M ${sx * 42 - 8},-77 q 7,-6 15,-2`, HL, 2.4, 'opacity=".6"'); o.push(b(-1), b(1)); }
  o.push(S(bpath, gHair));
  if (back === 'long') o.push(strands(clip('bk', bpath), [-58, -50, -42, 42, 50, 58], 20, 174, 6));
  if (back === 'bob') o.push(strands(clip('bk', bpath), [-52, -45, 45, 52], 10, 56, 3));

  o.push('</g>');
  /* ---------- cuerpo ---------- */
  const W = fem ? 30 : 40, nk = fem ? 7 : 10.5;
  const TORSO = fem
    ? 'M -8,61 C -16,65 -25,65 -31,72 C -35,82 -31,98 -25,108 C -20,116 -19,124 -20,132 C -22,146 -28,160 -30,182 L 30,182 C 28,160 22,146 20,132 C 19,124 20,116 25,108 C 31,98 35,82 31,72 C 25,65 16,65 8,61 Z'
    : 'M -11,61 C -20,65 -34,66 -41,75 C -44,92 -39,112 -34,132 L -32,182 L 32,182 L 34,132 C 39,112 44,92 41,75 C 34,66 20,65 11,61 Z';
  const fit = s.outfit || 'jacket';
  if (fit === 'robe') { const d = `M ${-W + 4},64 C ${-W - 30},84 ${-W - 36},130 ${-W - 40},186 L ${W + 40},186 C ${W + 36},130 ${W + 30},84 ${W - 4},64 Z`; o.push(S(d, dark(c1, .38)), strands(clip('cp', d), [-W - 24, -W - 12, W + 12, W + 24], 80, 186, 4).replace(new RegExp(HS, 'g'), dark(c1, .6)).replace(new RegExp(HL, 'g'), dark(c1, .2))); }
  o.push(S(`M ${-nk},40 L ${-nk - 1.5},62 Q 0,68 ${nk + 1.5},62 L ${nk},40 Z`, gSkin), F(`M ${-nk},40 L ${-nk - .6},52 Q 0,60 ${nk + .6},52 L ${nk},40 Z`, skinS, 'opacity=".55"'));
  const over = [];
  const tc = clip('t', TORSO), fold = dark(fit === 'sailor' ? '#c8d0ee' : fit === 'robe' ? c2 : c1, .4);
  const shade = `<path d="M 6,60 C 30,80 26,150 34,184 L 60,184 L 60,60 Z" fill="${OL}" opacity=".13"/>`;
  if (fit === 'jacket') {
    o.push(S(TORSO, gC1), `<g ${tc}>${F('M -9,58 L -11,184 L 11,184 L 9,58 Z', c2)}${F('M -9,58 Q 0,76 9,58 L 9,70 Q 0,84 -9,70 Z', mix(c2, OL, .12))}
      ${L('M -9,58 L -11,184 M 9,58 L 11,184', OL, 1.3)}${L('M -10,96 L -11,184 M 10,96 L 11,184', lite(c1, .5), 2.4, 'opacity=".5"')}
      ${F(`M ${-W - 6},120 L -10,116 L -10.4,126 L ${-W - 6},131 Z M ${W + 6},120 L 10,116 L 10.4,126 L ${W + 6},131 Z`, c3)}
      ${L(`M ${-W + 6},96 q 6,6 12,4 M ${W - 6},96 q -6,6 -12,4 M ${-W + 4},146 q 8,-4 12,-10 M ${W - 4},146 q -8,-4 -12,-10`, fold, 1.2, 'opacity=".6"')}${shade}</g>`);
    over.push(S(`M -9,57 L ${-nk - 12},60 L ${-nk - 9},78 L -8,70 Z`, lite(c1, .12)), S(`M 9,57 L ${nk + 12},60 L ${nk + 9},78 L 8,70 Z`, lite(c1, .12)), L('M -3,70 V 90 M 3,70 V 90', mix(c2, OL, .4), 1.1));
  } else if (fit === 'sailor') {
    o.push(S(TORSO, lg('w', '#ffffff', '#dfe5fb')), `<g ${tc}>${L(`M ${-W + 8},100 q 6,8 14,8 M ${W - 8},100 q -6,8 -14,8 M -14,140 q 4,-8 2,-18 M 14,140 q -4,-8 -2,-18`, fold, 1.2, 'opacity=".55"')}${F(`M -40,150 H 40 V 162 H -40 Z`, c1)}${shade}</g>`);
    over.push(S(`M -8,58 L ${-W + 1},68 L ${-W + 4},84 L -3,106 L 0,100 L 3,106 L ${W - 4},84 L ${W - 1},68 L 8,58 L 0,92 Z`, gC1), L(`M ${-W + 5},72 L -4,98 M ${W - 5},72 L 4,98`, c2, 1.6));
    over.push(S('M 0,100 L -13,94 L -12,110 Z', c3), S('M 0,100 L 13,94 L 12,110 Z', c3), S('M -3,102 L -7,128 L 0,122 L 7,128 L 3,102 Z', c3), `<ellipse cx="0" cy="101" rx="4" ry="4.5" fill="${lite(c3, .25)}" ${st()}/>`);
  } else if (fit === 'armor') {
    const m = metal('m', c2);
    o.push(S(TORSO, dark(c1, .5)), `<g ${tc}>${S(`M ${-W + 3},66 C ${-W + 1},92 ${-W + 8},110 0,122 C ${W - 8},110 ${W - 1},92 ${W - 3},66 Q 0,58 ${-W + 3},66 Z`, m)}
      ${L('M 0,66 V 120', dark(c2, .45), 1.3)}${L(`M ${-W + 9},74 C ${-W + 8},90 ${-W + 12},102 -6,112`, '#fff', 2.2, 'opacity=".6"')}
      ${[126, 138, 150].map((y, i) => S(`M ${-W + 4 + i},${y} Q 0,${y + 9} ${W - 4 - i},${y} L ${W - 5 - i},${y + 11} Q 0,${y + 20} ${-W + 5 + i},${y + 11} Z`, m, 1.4)).join('')}
      ${[-1, 1].map(k => `<circle cx="${k * (W - 9)}" cy="74" r="1.8" fill="${c3}" ${st(1)}/>`).join('')}${shade}</g>`);
    over.push(S(`M ${-nk - 5},56 Q 0,70 ${nk + 5},56 L ${nk + 7},64 Q 0,80 ${-nk - 7},64 Z`, m), S('M 0,84 l 6,8 l -6,9 l -6,-9 Z', c3, 1.4), F('M 0,86 l 3,6 l -3,2 Z', lite(c3, .6)));
  } else if (fit === 'robe') {
    o.push(S(TORSO, lg('w', lite(c2, .1), dark(c2, .16))), `<g ${tc}>${S('M -12,56 L 4,112 L -2,116 L -22,60 Z', c3, 1.3)}${S('M 12,56 L -8,122 L -1,124 L 22,60 Z', c3, 1.3)}
      ${F(`M -40,126 H 40 V 142 H -40 Z`, c1)}${L('M -40,126 H 40 M -40,142 H 40', OL, 1.2)}${S('M -5,124 h 10 v 20 h -10 Z', lite(c3, .3), 1.3)}
      ${L(`M -12,150 q -2,16 -6,32 M 6,150 q 2,16 0,32 M ${-W + 8},98 q 4,10 12,12 M ${W - 8},98 q -4,10 -10,14`, fold, 1.2, 'opacity=".5"')}${shade}</g>`);
    over.push(S('M 0,62 l 7,8 l -7,9 l -7,-9 Z', metal('g', c3), 1.4));
  } else if (fit === 'dress') {
    o.push(S(TORSO, gC1), `<g ${tc}>${F('M -13,56 Q 0,84 13,56 L 16,62 Q 0,96 -16,62 Z', c2)}${L('M -16,62 Q 0,96 16,62', OL, 1.2)}
      ${[104, 114, 124].map(y => L(`M -6,${y} L 6,${y + 6} M 6,${y} L -6,${y + 6}`, c2, 1.5)).join('')}${F('M -40,134 H 40 V 142 H -40 Z', c3)}
      ${L('M -16,146 q -4,18 -10,36 M 0,146 v 36 M 16,146 q 4,18 10,36', fold, 1.2, 'opacity=".5"')}${shade}</g>`);
  } else if (fit === 'gala' && fem) { // vestido de gala sin hombros, con guantes largos
    const top = 'M -44,90 Q -17,78 0,92 Q 17,78 44,90 V 190 H -44 Z';
    o.push(S(TORSO, gSkin), `<g ${tc}>${F(top, gC1)}${L('M -44,90 Q -17,78 0,92 Q 17,78 44,90', OL, 1.3)}${L('M -40,95 Q -17,84 0,97 Q 17,84 40,95', lite(c1, .5), 1.6, 'opacity=".7"')}
      ${F('M -44,126 H 44 V 138 H -44 Z', c3)}${L('M -44,126 H 44 M -44,138 H 44', OL, 1.1)}${S('M 12,132 l 12,-9 l 2,16 Z', c3, 1.1)}${S('M 12,132 l -10,-8 l -2,15 Z', c3, 1.1)}<circle cx="12" cy="132" r="3.4" fill="${lite(c3, .5)}" ${st(1)}/>
      ${L('M -18,142 q -4,20 -10,42 M -4,142 q 0,20 -2,42 M 18,142 q 5,20 10,42', dark(c1, .45), 1.2, 'opacity=".55"')}${[[-14, 108], [8, 114], [-4, 154], [16, 160], [-20, 170]].map(q => `<path d="M ${q[0]},${q[1] - 4} l 1.2,2.8 l 2.8,1.2 l -2.8,1.2 l -1.2,2.8 l -1.2,-2.8 l -2.8,-1.2 l 2.8,-1.2 Z" fill="#fff" opacity=".9"/>`).join('')}${shade}</g>`);
    over.push(L('M -10,62 Q 0,76 10,62', c3, 1.6), S('M 0,70 l 4,5 l -4,6 l -4,-6 Z', lite(c1, .25), 1.1));
  } else if (fit === 'gala') { // esmoquin con pajarita y solapas de raso
    o.push(S(TORSO, gC1), `<g ${tc}>${F('M -12,56 L 0,126 L 12,56 Z', c2)}${L('M 0,76 V 124', mix(c2, OL, .25), 1)}${[86, 98, 110].map(y => `<circle cx="0" cy="${y}" r="1.7" fill="${OL}"/>`).join('')}
      ${S(`M -12,56 C ${-W + 2},74 ${-W + 6},100 -1,130 C -8,104 -10,80 -5,62 Z`, lite(c1, .22), 1.2)}${S(`M 12,56 C ${W - 2},74 ${W - 6},100 1,130 C 8,104 10,80 5,62 Z`, lite(c1, .22), 1.2)}${L('M 0,130 V 190', OL, 1.2)}
      ${S(`M ${W - 16},98 l 10,-2 l 1,7 l -10,2 Z`, c3, 1)}<circle cx="-7" cy="146" r="2.2" fill="${lite(c1, .4)}" ${st(1)}/>${shade}</g>`);
    over.push(S('M 0,66 L -13,59 L -12,74 Z', c3, 1.2), S('M 0,66 L 13,59 L 12,74 Z', c3, 1.2), `<ellipse cx="0" cy="66.5" rx="3.4" ry="4" fill="${dark(c3, .2)}" ${st(1.1)}/>`);
  } else if (fit === 'shadow') { // traje de sombra: correas cruzadas, runa y bufanda larga
    o.push(S(TORSO, lg('sh', lite(c1, .12), dark(c1, .3))), `<g ${tc}>${S(`M ${-W - 4},70 L ${W - 10},150 L ${W - 2},144 L ${-W + 4},64 Z`, c2, 1.1)}${S(`M ${W + 4},70 L ${-W + 10},150 L ${-W + 2},144 L ${W - 4},64 Z`, c2, 1.1)}
      <circle cx="0" cy="106" r="11" fill="${dark(c1, .4)}" ${st(1.2)}/><circle cx="0" cy="106" r="16" fill="${c3}" opacity=".22"/>${L('M 0,98 V 114 M -7,102 L 7,110 M -7,110 L 7,102', c3, 1.8)}
      ${F('M -44,150 H 44 V 160 H -44 Z', c2)}${L('M -44,150 H 44 M -44,160 H 44', OL, 1.1)}${[-18, -6, 6, 18].map(x => `<rect x="${x - 2}" y="152" width="4" height="6" fill="${c3}" opacity=".8"/>`).join('')}${shade}</g>`);
    const sc = lg('sf', lite(c3, .1), dark(c3, .3));
    over.push(S(`M ${-nk - 12},50 C ${-nk - 16},62 ${-nk - 6},74 0,76 C ${nk + 6},74 ${nk + 16},62 ${nk + 12},50 C ${nk + 4},58 ${-nk - 4},58 ${-nk - 12},50 Z`, sc), S(`M ${nk + 6},66 C ${nk + 26},74 ${nk + 34},100 ${nk + 30},134 L ${nk + 20},126 L ${nk + 16},138 C ${nk + 18},106 ${nk + 14},84 ${nk},74 Z`, sc), L(`M ${-nk - 6},60 Q 0,68 ${nk + 6},60 M ${nk + 14},78 q 8,20 6,44`, dark(c3, .5), 1.1, 'opacity=".6"'));
  } else if (fit === 'cyber') { // techwear con paneles y tiras luminosas
    o.push(S(TORSO, lg('cy', lite(c1, .16), dark(c1, .2))), `<g ${tc}>${L('M 0,58 V 190', OL, 1.4)}${L(`M ${-W + 4},84 L -8,104 L -8,150 L ${-W + 8},168 M ${W - 4},84 L 8,104 L 8,150 L ${W - 8},168`, lite(c1, .35), 1.2)}
      ${L(`M ${-W + 2},74 L -6,96 M ${W - 2},74 L 6,96`, c2, 3.4, 'opacity=".28"')}${L(`M ${-W + 2},74 L -6,96 M ${W - 2},74 L 6,96`, c2, 1.5)}${L('M -18,128 H -6 M 6,128 H 18', c3, 2.2)}
      <rect x="-15" y="110" width="30" height="8" rx="2" fill="${dark(c1, .5)}" ${st(1)}/>${[-10, -4, 2, 8].map((x, i) => `<rect x="${x}" y="112" width="4" height="4" fill="${i % 2 ? c3 : c2}"/>`).join('')}
      ${L(`M ${-W},160 H ${W}`, c2, 3.4, 'opacity=".28"')}${L(`M ${-W},160 H ${W}`, c2, 1.4)}${shade}</g>`);
    over.push(S(`M ${-nk - 11},52 L ${-nk - 13},70 L -3,78 L -3,62 Z`, lite(c1, .2)), S(`M ${nk + 11},52 L ${nk + 13},70 L 3,78 L 3,62 Z`, lite(c1, .2)), L(`M ${-nk - 11},56 L -3,66 M ${nk + 11},56 L 3,66`, c2, 1.3));
  } else if (fit === 'summer' && fem) { // vestido de tirantes con flores
    const top = 'M -44,84 Q -18,92 0,86 Q 18,92 44,84 V 190 H -44 Z';
    o.push(S(TORSO, gSkin), `<g ${tc}>${F(top, gC1)}${L('M -44,84 Q -18,92 0,86 Q 18,92 44,84', c2, 2.6)}${L(`M ${-W + 9},66 L -15,88 M ${W - 9},66 L 15,88`, OL, 4.6)}${L(`M ${-W + 9},66 L -15,88 M ${W - 9},66 L 15,88`, c1, 2.8)}
      ${F('M -44,128 H 44 V 134 H -44 Z', c2)}${[[-12, 106], [10, 112], [-2, 150], [14, 164], [-18, 172], [-6, 118]].map(q => [0, 72, 144, 216, 288].map(a => `<ellipse cx="${q[0]}" cy="${q[1] - 3.2}" rx="1.9" ry="3" fill="${c3}" transform="rotate(${a} ${q[0]} ${q[1]})"/>`).join('') + `<circle cx="${q[0]}" cy="${q[1]}" r="1.5" fill="${c2}"/>`).join('')}
      ${L('M -14,138 q -3,22 -8,46 M 12,138 q 4,22 8,46', dark(c1, .45), 1.2, 'opacity=".5"')}${shade}</g>`);
  } else if (fit === 'summer') { // camisa tropical abierta sobre camiseta
    o.push(S(TORSO, lg('tee', '#ffffff', '#e2e8fb')), `<g ${tc}>${L('M -9,60 Q 0,72 9,60', mix('#ffffff', OL, .3), 1.6)}${S(`M -8,58 L ${-W - 6},64 L ${-W - 6},190 L -12,190 L -10,96 Z`, gC1, 1.2)}${S(`M 8,58 L ${W + 6},64 L ${W + 6},190 L 12,190 L 10,96 Z`, gC1, 1.2)}
      ${[[-26, 92], [-20, 132], [-30, 162], [24, 100], [28, 142], [20, 170]].map((q, i) => `<path d="M ${q[0]},${q[1] - 7} Q ${q[0] + 6},${q[1]} ${q[0]},${q[1] + 7} Q ${q[0] - 6},${q[1]} ${q[0]},${q[1] - 7} Z" fill="${i % 2 ? c3 : c2}" opacity=".9" transform="rotate(${i * 50} ${q[0]} ${q[1]})"/>`).join('')}${shade}</g>`);
    over.push(S(`M -8,57 L ${-nk - 13},58 L ${-nk - 10},78 L -9,72 Z`, lite(c1, .15)), S(`M 8,57 L ${nk + 13},58 L ${nk + 10},78 L 9,72 Z`, lite(c1, .15)));
  } else { // abrigo
    o.push(S(TORSO, gC1), `<g ${tc}>${F('M -10,56 L 0,118 L 10,56 Z', c2)}${S('M -3.5,66 L 3.5,66 L 5,104 L 0,112 L -5,104 Z', c3, 1.2)}${S('M -4,62 h 8 l -1.5,7 h -5 Z', dark(c3, .15), 1.2)}
      ${S(`M -10,56 L ${-W + 8},84 L -1,124 L -6,92 Z`, dark(c1, .22), 1.3)}${S(`M 10,56 L ${W - 8},84 L 1,124 L 6,92 Z`, dark(c1, .22), 1.3)}${L('M 0,124 V 184', OL, 1.2)}
      ${[136, 154].map(y => `<circle cx="-8" cy="${y}" r="2.2" fill="${c3}" ${st(1)}/><circle cx="8" cy="${y}" r="2.2" fill="${c3}" ${st(1)}/>`).join('')}
      ${L(`M ${-W + 6},104 q 6,8 12,8 M ${W - 6},104 q -6,8 -12,8`, fold, 1.2, 'opacity=".55"')}${shade}</g>`);
  }

  /* ---------- brazos (mangas) y prendas sobre los hombros ---------- */
  // proporciones: el codo cae a la altura de la cintura y el antebrazo es algo más corto que el brazo
  const sy = 76, aw = fem ? 12.5 : 17, L1 = fem ? 45 : 48, L2 = fem ? 40 : 42, aL = s.armL || 'down', aR = s.armR || 'down';
  const bare = fit === 'summer' || (fit === 'gala' && fem);
  const sleeve = bare ? skin : fit === 'sailor' ? '#f1f4ff' : fit === 'armor' ? dark(c1, .35) : fit === 'robe' ? c2 : c1;
  const r1 = v => +v.toFixed(1);
  const pts = (sx, pose) => {
    const t = POSE[pose] || POSE.down, S0 = [sx * (W - 3), sy]; let tx = sx * t[0], ty = t[1] - sy, d = Math.hypot(tx, ty); const mx = (L1 + L2) * .985, mn = Math.abs(L1 - L2) + 4;
    if (d > mx) { tx *= mx / d; ty *= mx / d; d = mx; } if (d < mn) { tx *= mn / d; ty *= mn / d; d = mn; }
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a)), ux = tx / d, uy = ty / d, mx2 = S0[0] + ux * a, my2 = S0[1] + uy * a;
    const A = [mx2 - uy * hh, my2 + ux * hh], B = [mx2 + uy * hh, my2 - ux * hh], sc = q => sx * q[0] + q[1]; // el codo apunta hacia fuera y hacia abajo
    const E = sc(A) >= sc(B) ? A : B; return [S0, E.map(r1), [r1(S0[0] + tx), r1(S0[1] + ty)]];
  };
  const limb = (p, q, w1, w2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, P = (v, m) => `${r1(v[0] + nx * m)},${r1(v[1] + ny * m)}`; return `M ${P(p, w1 / 2)} L ${P(q, w2 / 2)} L ${P(q, -w2 / 2)} L ${P(p, -w1 / 2)} Z`; };
  const arm = (sx, pose) => {
    const [a, e, h] = pts(sx, pose), k = sx > 0 ? 1 : 0, len = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1, dx = (h[0] - e[0]) / len, dy = (h[1] - e[1]) / len, nx = -dy, ny = dx;
    const sd = dark(sleeve, .45), wE = aw * .92, wW = aw * .7, gs = lg('sv' + k, lite(sleeve, .1), dark(sleeve, .16), sx > 0 ? 1 : 0, 0);
    const joint = (q, r, f) => `<circle cx="${q[0]}" cy="${q[1]}" r="${r1(r)}" fill="${f}" ${st()}/>`, cover = (q, r, f) => `<circle cx="${q[0]}" cy="${q[1]}" r="${r1(r)}" fill="${f}"/>`;
    let under = joint(a, aw / 2, sleeve) + joint(e, wE / 2, sleeve) + S(limb(a, e, aw, wE), gs), ov = '';
    if (fit === 'robe') { // manga ancha de túnica: se abre hacia la muñeca
      const a1 = aw * .62, a2 = aw * 1.15, w = [e[0] + dx * len * .86, e[1] + dy * len * .86], P = (p, m) => `${(p[0] + nx * m).toFixed(1)},${(p[1] + ny * m).toFixed(1)}`;
      under += `<circle cx="${e[0]}" cy="${e[1]}" r="${aw * .62}" fill="${sleeve}"/>` + S(`M ${P(e, a1)} L ${P(w, a2)} Q ${(w[0] + dx * 5).toFixed(1)},${(w[1] + dy * 5).toFixed(1)} ${P(w, -a2)} L ${P(e, -a1)} Z`, lg('sl' + k, sleeve, dark(sleeve, .18)))
        + `<ellipse cx="${w[0].toFixed(1)}" cy="${w[1].toFixed(1)}" rx="3.4" ry="${(a2 - 1).toFixed(1)}" fill="${dark(sleeve, .5)}" transform="rotate(${(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(0)} ${w[0].toFixed(1)} ${w[1].toFixed(1)})"/>`
        + L(`M ${P(w, a2 - 2.5)} L ${P(w, -a2 + 2.5)}`, c3, 2, `transform="translate(${(-dx * 5).toFixed(1)},${(-dy * 5).toFixed(1)})"`) + L(`M ${P(e, a1 * .3)} L ${P([e[0] + dx * len * .55, e[1] + dy * len * .55], a2 * .5)} M ${P(e, -a1 * .4)} L ${P([e[0] + dx * len * .5, e[1] + dy * len * .5], -a2 * .45)}`, sd, 1.1, 'opacity=".5"');
    } else {
      const w2 = [e[0] + dx * len * .7, e[1] + dy * len * .7], wC = wE + (wW - wE) * .7;
      under += S(limb(e, h, wE, wW), gs) + cover(e, wE / 2 - SW * .6, sleeve) + cover(a, aw / 2 - SW * .6, sleeve)
        + L(`M ${e[0] - sx * 4},${e[1] - 5} q ${sx * 4},5 ${sx * 8},3 M ${e[0] - sx * 5},${e[1]} q ${sx * 4},4 ${sx * 7},2`, sd, 1.1, 'opacity=".6"') + L(`M ${a[0] - sx * 2},${sy + 9} q ${sx * 4},6 ${sx * 2},14`, sd, 1, 'opacity=".45"');
      if (fit === 'armor') { const m = metal('v' + k, c2);
        under += joint(e, wE / 2 + 1.2, m) + S(limb([e[0] + dx * 3, e[1] + dy * 3], h, wE + 3, wW + 3.4), m) + L(`M ${r1(e[0] + dx * 9 + nx * 2)},${r1(e[1] + dy * 9 + ny * 2)} L ${r1(h[0] - dx * 4 + nx * 1.4)},${r1(h[1] - dy * 4 + ny * 1.4)}`, '#fff', 1.5, 'opacity=".55"')
          + L(`M ${r1(h[0] - dx * 5 + nx * (wW / 2 + 1.3))},${r1(h[1] - dy * 5 + ny * (wW / 2 + 1.3))} L ${r1(h[0] - dx * 5 - nx * (wW / 2 + 1.3))},${r1(h[1] - dy * 5 - ny * (wW / 2 + 1.3))}`, dark(c2, .45), 1.1)
;
        const ux = (e[0] - a[0]), uy = (e[1] - a[1]), th = Math.atan2(-ux, uy) * 180 / Math.PI * .6, ps = aw / 15, gold = metal('pg' + k, c3), dk = dark(c2, .45);
        const lame = (d, hi) => S(d, m, 1.3) + L(hi, '#fff', 1.4, 'opacity=".65"');
        ov = `<g transform="translate(${a[0] + sx * 1},${sy - 3}) rotate(${th.toFixed(1)}) scale(${sx * ps},${ps})">`
          + lame('M -10,17 C -3,12 9,12 14,19 L 12.5,31 C 7,25 -3,25 -9.5,28 Z', 'M -6,19 C -1,16 6,16 10,20')
          + lame('M -12,7 C -4,1 10,1 16,9 L 14.5,22 C 8,15 -4,15 -11,19 Z', 'M -8,9 C -2,5 7,5 12,10')
          + S('M -17,-3 C -17,-19 5,-25 16,-12 C 20,-6 19,4 17,12 C 9,4 -7,3 -17,9 Z', m)
          + F('M 4,-21 C 12,-19 18,-10 17,12 C 13,7 9,5 6,4 C 10,-4 9,-14 4,-21 Z', OL, 'opacity=".16"')
          + L('M -11,-9 C -5,-17 4,-18 10,-12', '#fff', 2, 'opacity=".75"') + L('M -13,-2 C -12,-8 -9,-12 -6,-14', '#fff', 1.2, 'opacity=".5"')
          + L('M -2,-20 C 1,-10 1,-2 -1,4', dk, 1, 'opacity=".55"')
          + L('M -17,9 C -7,3 9,4 17,12', OL, 5) + `<path d="M -17,9 C -7,3 9,4 17,12" fill="none" stroke="${gold}" stroke-width="2.8" stroke-linecap="round"/>`
          + [[-10, 1.5], [0, -.5], [10, 3]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="1.5" fill="${lite(c2, .6)}" stroke="${OL}" stroke-width=".8"/>`).join('') + '</g>';  }
      else if (fit === 'gala' && fem) under += S(limb([e[0] - dx * 6, e[1] - dy * 6], h, wE + 1.4, wW + 1.4), lg('gl' + k, lite(c2, .1), dark(c2, .16)), 1.2) + L(`M ${r1(e[0] - dx * 6 + nx * (wE / 2 + .7))},${r1(e[1] - dy * 6 + ny * (wE / 2 + .7))} L ${r1(e[0] - dx * 6 - nx * (wE / 2 + .7))},${r1(e[1] - dy * 6 - ny * (wE / 2 + .7))}`, c3, 2);
      else if (fit === 'summer') { under += L(`M ${r1(w2[0] + nx * wC * .55)},${r1(w2[1] + ny * wC * .55)} L ${r1(w2[0] - nx * wC * .55)},${r1(w2[1] - ny * wC * .55)}`, OL, 4.4) + L(`M ${r1(w2[0] + nx * wC * .55)},${r1(w2[1] + ny * wC * .55)} L ${r1(w2[0] - nx * wC * .55)},${r1(w2[1] - ny * wC * .55)}`, c3, 2.6);
        ov = S(`M ${a[0] - sx * 9},${sy - 9} C ${a[0] + sx * 3},${sy - 14} ${a[0] + sx * 12},${sy - 6} ${a[0] + sx * 12},${sy + 14} L ${a[0] - sx * 9},${sy + 16} Z`, fem ? c2 : gC1, 1.2); if (fem) ov = ''; }
      else if (fit === 'shadow') under += [.25, .4, .55, .7, .85].map(q => { const m = [e[0] + dx * len * q, e[1] + dy * len * q], ww = (wE + (wW - wE) * q) / 2; return L(`M ${r1(m[0] + nx * ww)},${r1(m[1] + ny * ww)} L ${r1(m[0] - nx * ww + dx * 3)},${r1(m[1] - ny * ww + dy * 3)}`, c2, 2.2); }).join('') + S(limb(w2, h, wC + 1.4, wW + 1.4), dark(c1, .4), 1.2);
      else if (fit === 'cyber') under += L(`M ${a} L ${e} L ${h}`, c2, 3.6, 'opacity=".25"') + L(`M ${a} L ${e} L ${h}`, c2, 1.4) + S(limb(w2, h, wC + 1.8, wW + 1.8), dark(c1, .35), 1.2) + L(`M ${r1(w2[0] + dx * 4 + nx * wC * .5)},${r1(w2[1] + dy * 4 + ny * wC * .5)} L ${r1(w2[0] + dx * 4 - nx * wC * .5)},${r1(w2[1] + dy * 4 - ny * wC * .5)}`, c3, 1.8);
      else if (fit === 'dress') ov = `<ellipse cx="${a[0] + sx * 3}" cy="${sy + 5}" rx="11" ry="12" fill="${gC1}" ${st()}/>` + L(`M ${a[0] - 3},${sy - 1} q 4,6 2,13 M ${a[0] + sx * 6},${sy - 3} q 3,7 0,14`, dark(c1, .45), 1.1, 'opacity=".6"') + L(`M ${a[0] - sx * 6},${sy + 16} q ${sx * 9},4 ${sx * 18},-2`, c2, 2.2);
      else { const cc = fit === 'sailor' ? c1 : c3; under += S(limb(w2, h, wC + 1.6, wW + 1.6), cc, 1.3) + (fit === 'sailor' ? L(`M ${r1(w2[0] + dx * 4 + nx * wC * .5)},${r1(w2[1] + dy * 4 + ny * wC * .5)} L ${r1(w2[0] + dx * 4 - nx * wC * .5)},${r1(w2[1] + dy * 4 - ny * wC * .5)}`, c2, 1.4) : ''); }
    }
    return [under, ov];
  };
  const mantle = (sx, pose) => { // capa corta que cae sobre hombro y brazo hasta el codo
    const [a, e] = pts(sx, pose), ex = e[0] + sx * (aw * .5 + 4), k = sx > 0 ? 1 : 0;
    const d = `M ${sx * 4},57 C ${sx * (W - 6)},55 ${a[0] + sx * 9},${sy - 14} ${a[0] + sx * 11},${sy - 1} C ${a[0] + sx * 13},${sy + 10} ${ex + sx * 1},${e[1] - 14} ${ex},${e[1] - 1} Q ${ex + sx * 1},${e[1] + 11} ${e[0] + sx * 1},${e[1] + 14} C ${e[0] - sx * 12},${e[1] + 12} ${sx * 18},${Math.max(e[1], 102) + 10} ${sx * 5},100 Q ${sx * 1},86 ${sx * 2},72 Z`;
    return S(d, gC1) + `<g ${clip('mt' + k, d)}><path d="${d}" fill="none" stroke="${c3}" stroke-width="6"/><path d="${d}" fill="none" stroke="${dark(c3, .35)}" stroke-width="1" transform="translate(${-sx * 2.4},-2.6)" opacity=".5"/>
      ${L(`M ${a[0] + sx * 2},${sy - 8} C ${a[0] + sx * 8},${sy + 8} ${e[0] + sx * 4},${e[1] - 18} ${e[0] + sx * 2},${e[1] + 8} M ${sx * 14},66 C ${sx * 22},82 ${sx * 22},92 ${sx * 16},104 M ${a[0] - sx * 6},${sy - 4} C ${a[0] - sx * 2},${sy + 14} ${(a[0] + e[0]) / 2 - sx * 4},${(sy + e[1]) / 2 + 6} ${e[0] - sx * 8},${e[1] + 10}`, dark(c1, .55), 1.1, 'opacity=".55"')}
      ${L(`M ${a[0] + sx * 6},${sy - 4} C ${a[0] + sx * 10},${sy + 8} ${ex - sx * 3},${e[1] - 16} ${ex - sx * 4},${e[1] - 2}`, lite(c1, .5), 2.4, 'opacity=".45"')}<path d="M ${sx * 2},56 L ${sx * 30},110 L ${sx * 2},110 Z" fill="${OL}" opacity=".12"/></g>` + `<path d="${d}" fill="none" ${st()}/>`;
  };
  { const A = arm(-1, aL), B = arm(1, aR); o.push(A[0], B[0]); if (fit === 'robe') o.push(mantle(-1, aL), mantle(1, aR)); o.push(...over, A[1], B[1]); }
  /* ---------- cabeza ---------- */
  o.push(`<g transform="${HEADT}">`);
  const FACE = fem ? 'M -45,-8 C -47,-48 -26,-62 0,-62 C 26,-62 47,-48 45,-8 C 44,16 31,37 11,47 Q 0,52 -11,47 C -31,37 -44,16 -45,-8 Z'
    : 'M -45,-10 C -47,-50 -26,-64 0,-64 C 26,-64 47,-50 45,-10 C 45,14 39,33 17,49 Q 0,58 -17,49 C -39,33 -45,14 -45,-10 Z';
  o.push(`<ellipse cx="-45" cy="9" rx="6" ry="9" fill="${skin}" ${st()}/><ellipse cx="45" cy="9" rx="6" ry="9" fill="${skin}" ${st()}/>`, L('M -46,5 q -3,4 0,8 M 46,5 q 3,4 0,8', skinS, 1.2));
  const bangs = fringePath(FRINGE[s.bangs] || FRINGE.messy), fc = clip('f', FACE), bc = clip('b', bangs);
  o.push(S(FACE, gSkin), `<g ${fc}><path d="${bangs}" fill="${skinS}" opacity=".5" transform="translate(0,6)"/><path d="M 20,-70 C 52,-40 50,20 10,56 L 60,56 L 60,-70 Z" fill="${skinS}" opacity=".16"/></g>`);
  if (s.blush !== false && (fem || s.blush)) o.push(`<ellipse cx="-29" cy="27" rx="9" ry="5" fill="#ff6f8f" opacity=".3"/><ellipse cx="29" cy="27" rx="9" ry="5" fill="#ff6f8f" opacity=".3"/>`);
  // ojos
  const eyeT = s.eyes || (fem ? 'round' : 'sharp'), ey = fem ? 8 : 6, ex = 21;
  const eye = (cx, m) => {
    if (eyeT === 'happy') return L(`M ${cx - 11},${ey + 3} Q ${cx},${ey - 10} ${cx + 11},${ey + 3}`, OL, 2.6);
    const big = eyeT === 'round', id = `y${m > 0 ? 1 : 0}`;
    const open = big ? 'M -12,2 C -9,-10 6,-13 13,-3 C 12,8 5,13 -3,13 C -9,13 -12,8 -12,2 Z' : 'M -12,1 C -8,-7 6,-10 13,-4 C 12,5 5,9 -2,9 C -8,9 -12,6 -12,1 Z';
    const lash = big ? 'M -13.5,3 C -10,-11 6,-15 14,-4 L 18,-8 L 15.5,-1 C 9,-10 -6,-9 -11.5,3 Z' : 'M -13.5,2 C -9,-9 6,-12 15,-5 L 17,-7 L 15,-2 C 8,-8 -6,-7 -11.5,2 Z';
    const iry = big ? 10.5 : 8.6, c = clip(id, open);
    return `<g transform="translate(${cx},${ey}) scale(${m},1)${eyeT === 'sharp' ? ' rotate(-5)' : ''}"><path d="${open}" fill="#fff"/><g ${c}>
      <ellipse cx="1" cy="1" rx="8.2" ry="${iry}" fill="${lg('e' + id, dark(E, .6), lite(E, .15))}" stroke="${dark(E, .7)}" stroke-width="1"/>
      <ellipse cx="1" cy="1.5" rx="3.3" ry="${iry * .46}" fill="${dark(E, .85)}"/><ellipse cx="1" cy="${iry * .72}" rx="5" ry="2.6" fill="${lite(E, .65)}" opacity=".8"/>
      <rect x="-14" y="-16" width="30" height="10" fill="${OL}" opacity=".3"/></g>
      <path d="${lash}" fill="${OL}"/>${fem ? L('M 12,-7 l 5,-5 M 8,-10.5 l 2.5,-5.5', OL, 1.3) : ''}
      ${L(big ? 'M -7,13.5 Q 3,15 10,9' : 'M -6,9.5 Q 3,11 10,6', OL, 1, 'opacity=".5"')}${L(big ? 'M -9,-11 Q 3,-18 13,-10' : 'M -8,-10 Q 3,-15 13,-9', skinS, 1.1, 'opacity=".8"')}</g>
      <circle cx="${cx - 2.5}" cy="${ey - 3.5}" r="${big ? 3 : 2.2}" fill="#fff"/><circle cx="${cx + 4}" cy="${ey + 5}" r="1.2" fill="#fff"/>`;
  };
  o.push(eye(-ex, -1), eye(ex, 1));
  o.push(L('M 1,22 q -3,5 1,7', mix(skinS, OL, .25), 1.3, 'opacity=".75"'));
  // boca
  const my = fem ? 37 : 39, lip = mix(skin, '#e0506e', fem ? .55 : .3);
  const M = {
    smile: F(`M -7.5,${my} Q 0,${my + 5.5} 7.5,${my} Q 0,${my + 2.5} -7.5,${my} Z`, lip) + L(`M -8.5,${my - .5} Q 0,${my + 4.5} 8.5,${my - .5}`, OL, 1.4) + L(`M -3,${my + 7} h 6`, skinS, 1.2, 'opacity=".7"'),
    open: S(`M -8,${my - 1} Q 0,${my + 1} 8,${my - 1} Q 6.5,${my + 9} 0,${my + 9} Q -6.5,${my + 9} -8,${my - 1} Z`, '#8f2a44', 1.3) + F(`M -6.6,${my - .3} Q 0,${my + 1.6} 6.6,${my - .3} L 5.6,${my + 2} Q 0,${my + 3.4} -5.6,${my + 2} Z`, '#fff') + F(`M -4,${my + 6.5} Q 0,${my + 4} 4,${my + 6.5} Q 2,${my + 8.6} 0,${my + 8.6} Q -2,${my + 8.6} -4,${my + 6.5} Z`, '#f47a94'),
    grin: S(`M -10,${my - 1} Q 0,${my + 2} 10,${my - 1} Q 8,${my + 8} 0,${my + 8} Q -8,${my + 8} -10,${my - 1} Z`, '#fff', 1.3) + L(`M -8.6,${my + 3} Q 0,${my + 5.5} 8.6,${my + 3}`, OL, .8, 'opacity=".45"') + L(`M -3,${my + 11} h 6`, skinS, 1.2, 'opacity=".7"'),
    smirk: L(`M -6,${my + 1} Q 2,${my + 4} 9,${my - 2}`, OL, 1.5) + L(`M 9,${my - 2} l 1.5,-1.5`, OL, 1.2) + L(`M -2,${my + 7} h 6`, skinS, 1.2, 'opacity=".7"'),
    flat: L(`M -6,${my + 1} Q 0,${my + 2} 6,${my + 1}`, OL, 1.5) + L(`M -3,${my + 7} h 6`, skinS, 1.2, 'opacity=".7"'),
    o: `<ellipse cx="0" cy="${my + 2}" rx="3.2" ry="4" fill="#8f2a44" ${st(1.3)}/>`,
  };
  o.push(M[s.mouth] || M.smile);
  // mechones laterales
  if (s.locks) { const ll = s.locks === 'long' ? 92 : 50, lk = sx => S(`M ${sx * 45},-24 C ${sx * 55},-4 ${sx * 53},34 ${sx * 46},${ll} C ${sx * 41},40 ${sx * 40},10 ${sx * 38},-14 Z`, gHair) + L(`M ${sx * 46},-10 C ${sx * 49},10 ${sx * 48},30 ${sx * 45},${ll - 14}`, HS, 1, 'opacity=".5"'); o.push(lk(-1), lk(1)); }
  // flequillo con mechones
  const seq = FRINGE[s.bangs] || FRINGE.messy, crown = [s.bangs === 'side' ? 16 : s.bangs === 'swept' ? 22 : 3, -76];
  o.push(S(bangs, gHair), `<g ${bc}>${seq.slice(1, -1).map((p, i) => L(`M ${crown[0]},${crown[1]} Q ${(crown[0] + p[0]) / 2 + (p[0] > crown[0] ? 7 : -7)},${(crown[1] + p[1]) / 2 - 8} ${p[0]},${p[1]}`, i % 2 ? HS : HL, i % 2 ? 1.1 : 1.6, `opacity="${i % 2 ? .5 : .4}"`)).join('')}
    <path d="M -40,-42 Q 0,-64 40,-42" fill="none" stroke="${HL}" stroke-width="5" stroke-linecap="round" stroke-dasharray="14 5 8 5 20 5 10 5 16 60" opacity=".55"/>
    <path d="M -53,-6 C -60,-48 -40,-74 -6,-77 C -36,-64 -46,-36 -44,2 Z" fill="${HS}" opacity=".4"/></g>`);
  if (s.ahoge) o.push(S('M -4,-75 Q -6,-98 18,-104 Q 4,-92 5,-75 Z', gHair));
  const by = fem ? -15 : -12, bw = s.brows || (fem ? 'soft' : 'firm'), bc2 = mix(HS, OL, .5);
  o.push(bw === 'angry' ? L(`M -31,${by - 4} L -13,${by + 2} M 31,${by - 4} L 13,${by + 2}`, bc2, fem ? 1.8 : 2.8) : bw === 'firm' ? L(`M -31,${by - 1} L -13,${by + 1} M 31,${by - 1} L 13,${by + 1}`, bc2, 2.8) : L(`M -31,${by + 1} Q -22,${by - 4} -13,${by} M 31,${by + 1} Q 22,${by - 4} 13,${by}`, bc2, 1.6));

  /* ---------- accesorio de cabeza ---------- */
  const hd = s.head;
  if (hd === 'witch') { const cone = 'M -40,-52 C -32,-98 -12,-136 24,-148 C 12,-128 28,-106 40,-52 C 16,-44 -16,-44 -40,-52 Z'; o.push(S('M -76,-46 C -40,-68 40,-68 76,-46 C 52,-34 -52,-34 -76,-46 Z', dark(c1, .28)), S(cone, gC1), `<g ${clip('wh', cone)}>${L('M -22,-66 C -12,-100 -2,-122 16,-140', lite(c1, .45), 3, 'opacity=".45"')}${L('M 4,-128 q 10,10 22,6 M -6,-104 q 14,10 30,4', dark(c1, .5), 1.1, 'opacity=".6"')}<path d="M 12,-150 C 26,-110 30,-80 44,-50 L 60,-50 L 40,-150 Z" fill="${OL}" opacity=".18"/></g>`,
    S('M -40,-54 C -16,-46 16,-46 40,-54 L 38,-65 C 16,-57 -16,-57 -38,-65 Z', c3, 1.4), S('M -6,-63 h 12 v 11 h -12 Z', metal('bk', '#e8c860'), 1.3)); }
  if (hd === 'tiara') o.push(S('M -30,-58 Q 0,-74 30,-58 L 27,-52 Q 0,-66 -27,-52 Z', metal('ti', '#f2c040'), 1.2), S('M 0,-86 l 6,10 l -6,9 l -6,-9 Z', lite(c1, .3), 1.2), F('M 0,-83 l 3,7 l -3,2 Z', '#fff', 'opacity=".8"'), [-16, 16].map(x => `<circle cx="${x}" cy="-64" r="2.6" fill="#fff" ${st(1)}/>`).join(''));
  if (hd === 'band') o.push(L('M -52,-30 Q 0,-46 52,-30', OL, 10.5), L('M -52,-30 Q 0,-46 52,-30', dark(c3, .15), 7.6), S('M -15,-45 h 30 v 11 h -30 Z', metal('bd', '#b8c0d8'), 1.2), L('M -6,-39.5 h 12 M 0,-43 v 7', dark(c1, .2), 1.4),
    S('M 50,-32 C 70,-34 84,-22 96,-28 C 86,-14 70,-18 54,-22 Z', dark(c3, .15), 1.2), S('M 51,-27 C 68,-22 76,-6 90,-6 C 76,2 62,-8 52,-20 Z', dark(c3, .3), 1.2));
  if (hd === 'visor') o.push(L('M -50,-38 Q 0,-54 50,-38', OL, 12), L('M -50,-38 Q 0,-54 50,-38', dark(c1, .2), 9), L('M -40,-41 Q 0,-55 40,-41', c2, 5.4, 'opacity=".3"'), L('M -40,-41 Q 0,-55 40,-41', c2, 2.6), `<circle cx="-50" cy="-36" r="5" fill="${c3}" ${st(1.2)}/><circle cx="50" cy="-36" r="5" fill="${c3}" ${st(1.2)}/>`);
  if (hd === 'strawhat') { const cr = 'M -44,-56 C -44,-92 44,-92 44,-56 C 20,-48 -20,-48 -44,-56 Z'; o.push(S('M -86,-46 C -46,-70 46,-70 86,-46 C 56,-30 -56,-30 -86,-46 Z', lg('sw1', '#ffe9a8', '#e8b85a')), L('M -70,-46 C -40,-58 40,-58 70,-46 M -56,-40 C -30,-50 30,-50 56,-40', '#b8842e', 1, 'opacity=".5"'), S(cr, lg('sw2', '#fff0b8', '#e8b85a')),
    `<g ${clip('sw', cr)}>${L('M -40,-70 Q 0,-82 40,-70 M -34,-80 Q 0,-90 34,-80', '#b8842e', 1, 'opacity=".5"')}</g>`, S('M -44,-58 C -20,-50 20,-50 44,-58 L 43,-67 C 20,-59 -20,-59 -43,-67 Z', c3, 1.2), S('M 34,-62 l 16,6 l -4,-9 l 8,-6 Z', c3, 1.1)); }
  if (hd === 'cat') { const ear = sx => S(`M ${sx * 46},-50 L ${sx * 50},-96 L ${sx * 16},-72 Z`, gHair) + F(`M ${sx * 43},-58 L ${sx * 46},-84 L ${sx * 27},-70 Z`, '#ff9bb8'); o.push(ear(-1), ear(1)); }
  if (hd === 'horns') { const h = sx => S(`M ${sx * 32},-66 C ${sx * 38},-90 ${sx * 58},-98 ${sx * 68},-86 C ${sx * 56},-86 ${sx * 51},-78 ${sx * 49},-58 Z`, metal('hn' + (sx > 0 ? 1 : 0), c3)); o.push(h(-1), h(1)); }
  if (hd === 'crown') o.push(S('M -24,-72 L -29,-100 L -13,-87 L 0,-108 L 13,-87 L 29,-100 L 24,-72 Z', metal('cr', '#f2c040')), `<circle cx="0" cy="-83" r="4" fill="${c1}" ${st(1.2)}/><circle cx="-1.2" cy="-84.2" r="1.2" fill="#fff"/>`);
  if (hd === 'halo') o.push(`<ellipse cx="0" cy="-100" rx="30" ry="8" fill="none" stroke="${OL}" stroke-width="6.5"/><ellipse cx="0" cy="-100" rx="30" ry="8" fill="none" stroke="#fff3a0" stroke-width="4"/>`);
  if (hd === 'phones') o.push(L('M -52,-2 C -60,-62 -28,-86 0,-86 C 28,-86 60,-62 52,-2', OL, 7.5), L('M -52,-2 C -60,-62 -28,-86 0,-86 C 28,-86 60,-62 52,-2', dark(c1, .15), 4.5), L('M -26,-78 Q 0,-90 26,-78', lite(c1, .5), 2, 'opacity=".7"'),
    [-1, 1].map(k => `<ellipse cx="${k * 54}" cy="10" rx="9.5" ry="15" fill="${metal('ph' + k, c1)}" ${st()}/><ellipse cx="${k * 50}" cy="10" rx="5" ry="12.5" fill="${dark(c1, .55)}" ${st(1.2)}/><circle cx="${k * 58}" cy="10" r="3" fill="${c3}" ${st(1)}/>`).join(''));
  if (hd === 'bow') o.push(S('M 0,-74 L -30,-94 L -27,-60 Z', c3), S('M 0,-74 L 30,-94 L 27,-60 Z', c3), L('M -6,-76 L -22,-84 M 6,-76 L 22,-84', dark(c3, .4), 1.1), `<ellipse cx="0" cy="-74" rx="5.5" ry="6.5" fill="${lite(c3, .25)}" ${st()}/>`);
  if (hd === 'clip') o.push(S('M 26,-34 l 15,5 l -2.2,7 l -15,-5 Z', c3, 1.3), S('M 23.5,-23 l 15,5 l -2.2,7 l -15,-5 Z', lite(c3, .4), 1.3));
  if (hd === 'flower') o.push([0, 72, 144, 216, 288].map(a => `<ellipse cx="-36" cy="-58" rx="6" ry="9.5" fill="${c3}" ${st(1.2)} transform="rotate(${a} -36 -48)"/>`).join(''), `<circle cx="-36" cy="-48" r="5" fill="#fff6a8" ${st(1.2)}/>`);
  if (hd === 'goggles') o.push(L('M -52,-34 Q 0,-50 52,-34', OL, 9), L('M -52,-34 Q 0,-50 52,-34', dark(c1, .3), 6), [-1, 1].map(k => `<ellipse cx="${k * 20}" cy="-42" rx="15" ry="10.5" fill="${metal('gg' + k, '#9aa4c0')}" ${st()}/><ellipse cx="${k * 20}" cy="-42" rx="11" ry="7" fill="${lite(c3, .25)}" ${st(1.2)}/>`).join(''), L('M -27,-45 q 5,-4 10,-2 M 13,-45 q 5,-4 10,-2', '#fff', 2, 'opacity=".8"'));
  if (hd === 'santa') o.push(S('M -47,-52 C -46,-96 -8,-120 30,-106 C 54,-98 68,-78 74,-54 C 62,-66 52,-70 46,-52 C 18,-64 -18,-66 -47,-52 Z', lg('sn1', '#f25252', '#b0182c')), L('M -30,-76 C -18,-98 4,-108 24,-102', '#ff9a9a', 3, 'opacity=".5"'), S('M -54,-48 C -30,-66 30,-66 54,-48 C 57,-40 55,-35 50,-33 C 20,-46 -20,-46 -50,-33 C -55,-35 -57,-40 -54,-48 Z', lg('sn2', '#ffffff', '#dfe6f4')), `<circle cx="75" cy="-50" r="9.5" fill="#fff" ${st(1.6)}/>`);
  if (hd === 'beret') o.push(S('M -47,-52 C -64,-86 -18,-100 14,-93 C 50,-86 62,-62 45,-49 C 18,-62 -18,-64 -47,-52 Z', gC1), L('M -36,-70 C -26,-84 -6,-90 12,-86', lite(c1, .45), 3, 'opacity=".45"'), L('M 6,-94 q 3,-9 10,-8', OL, 1.8));

  o.push('</g>');
  /* ---------- brazos, manos y objeto ---------- */
  const hctr = (sx, pose) => { const [, e, h] = pts(sx, pose), an = Math.atan2(h[1] - e[1], h[0] - e[0]); return [h[0] + Math.cos(an) * 6, h[1] + Math.sin(an) * 6, an, h]; };
  // devuelve [detrás del objeto, delante del objeto]; al agarrar, el puño se orienta según el eje del objeto
  const hand = (sx, pose, kind) => {
    const [hx, hy, an, h] = hctr(sx, pose), hs = fem ? .95 : 1.15, fist = kind && PROT[kind] != null;
    const gaunt = fit === 'armor', fl = gaunt ? metal('hd' + (sx > 0 ? 1 : 0), c2) : skin, ln = gaunt ? dark(c2, .5) : mix(skinS, OL, .2), w = 1.1;
    const P = (d, x = '') => `<path d="${d}" fill="${fl}" stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" ${x}/>`;
    if (fist) {
      const rot = sx * PROT[kind] * Math.PI / 180, up = [Math.sin(rot), -Math.cos(rot)];
      let al = rot; if (Math.cos(al - an) < 0) al += Math.PI;             // nudillos hacia delante del antebrazo
      const sy2 = (Math.sin(al) * up[0] - Math.cos(al) * up[1]) > 0 ? 1 : -1; // pulgar hacia la punta del objeto
      const T = `transform="translate(${hx.toFixed(1)},${hy.toFixed(1)}) rotate(${(al * 180 / Math.PI).toFixed(0)}) scale(${hs},${sy2 * hs})"`;
      const wr = `M ${h[0].toFixed(1)},${h[1].toFixed(1)} L ${(hx - Math.cos(al) * 5 * hs).toFixed(1)},${(hy - Math.sin(al) * 5 * hs).toFixed(1)}`;
      const back = L(wr, OL, 8.4 * hs + 2.2) + `<path d="${wr}" fill="none" stroke="${fl}" stroke-width="${8.4 * hs}" stroke-linecap="round"/>` + `<g ${T}>${P('M -8.5,-5.4 C -4,-6.9 2,-6.9 5,-5.8 C 7,-4 7,4 5,5.8 C 2,6.8 -4,6.5 -8.5,5 Z')}${L('M -5.5,-3.6 q 2,3.6 0,7.2', ln, .9, 'opacity=".5"')}</g>`;
      const front = `<g ${T}>` + [0, 1, 2, 3].map(i => `<path d="M -4.2,${-6.2 + i * 3.1} H ${3.6 - (i === 3 ? 1 : i === 0 ? .5 : 0)} a 1.55,1.55 0 0 1 0,3.1 H -4.2 Z" fill="${fl}" stroke="${OL}" stroke-width="${w}" stroke-linejoin="round"/>`).join('')
        + L('M 1.2,-5.4 v 1.6 M 1.6,-2.3 v 1.6 M 1.6,.8 v 1.6 M 1,3.9 v 1.5', ln, .8, 'opacity=".7"')
        + P('M -7.5,-5.6 C -4.5,-9.4 2.4,-9.6 5.6,-6 C 5.4,-4 3.4,-3.6 1.8,-4.6 C 0,-5.8 -3,-5.5 -5.8,-3.6 Z') + L('M 2.6,-7.6 q 1.6,.6 2.2,1.8', ln, .8, 'opacity=".7"') + '</g>';
      return [back, front];
    }
    const fg = [[-4.5, 8.4, 4], [-1.5, 10, 9], [1.5, 9.4, 14], [4.3, 7.4, 20]];
    const g = P('M -10,-3.6 L -5,-4.2 L -5,4.2 L -10,3.6 Z') + fg.map(([y, l, c]) => P(`M 6.5,${y - 1.55} H ${6.5 + l - 1.55} a 1.55,1.55 0 0 1 0,3.1 H 6.5 Z`, `transform="rotate(${c} 6.5 ${y})"`)).join('')
      + P('M -6,-4.6 C -2,-6.2 5,-6.6 8.2,-5.8 C 9.4,-2 9.4,2.5 8.2,5.4 C 4,6.6 -2,6.2 -6,4.6 Z')
      + L('M 7.6,-3 q 1,1.4 .6,2.8 M 7.8,.2 q .8,1.3 .2,2.6', ln, .8, 'opacity=".65"') + L('M -2,1.5 q 3,1.2 5.5,-.5', ln, .9, 'opacity=".5"')
      + fg.slice(0, 3).map(([y, l, c]) => L(`M ${6.5 + l * .5},${y - 1} v 2`, ln, .7, `opacity=".6" transform="rotate(${c} 6.5 ${y})"`)).join('')
      + P('M -3.5,-4.4 C -1,-9.5 5.5,-11.5 9,-9.6 C 10.4,-8.2 9,-6.4 6.4,-6 C 4,-5.6 2,-4.2 0,-2.4 Z') + L('M 6.6,-9.2 q 1.6,.4 2,1.6', ln, .8, 'opacity=".65"');
    return ['', `<g transform="translate(${(hx - Math.cos(an)).toFixed(1)},${(hy - Math.sin(an)).toFixed(1)}) rotate(${(an * 180 / Math.PI).toFixed(0)}) scale(${hs},${-sx * hs})">${g}</g>`];
  };
  const prop = (sx, pose, kind) => {
    const hc = hctr(sx, pose), x = +hc[0].toFixed(1), y0 = +hc[1].toFixed(1), y = y0 - (kind === 'sword' || kind === 'mic' ? 5 : kind === 'book' || kind === 'orb' ? -4 : 0), RT = `rotate(${sx * (PROT[kind] || 0)} ${x} ${y0})`;
    if (kind === 'sword') return `<g transform="${RT}">` + S(`M ${x - 5},${y - 12} L ${x - 5},${y - 104} L ${x},${y - 118} L ${x + 5},${y - 104} L ${x + 5},${y - 12} Z`, '#f3f6ff') + F(`M ${x},${y - 12} L ${x},${y - 118} L ${x + 5},${y - 104} L ${x + 5},${y - 12} Z`, '#aab4d2') + L(`M ${x},${y - 108} V ${y - 14}`, '#7f8cb4', 1) + L(`M ${x - 3},${y - 96} V ${y - 30}`, '#fff', 1.2, 'opacity=".9"')
      + S(`M ${x - 17},${y - 15} Q ${x - 19},${y - 9} ${x - 13},${y - 8} H ${x + 13} Q ${x + 19},${y - 9} ${x + 17},${y - 15} Q ${x},${y - 10} ${x - 17},${y - 15} Z`, metal('sg', '#e8b83a')) + S(`M ${x - 3.2},${y - 8} h 6.4 v 26 h -6.4 Z`, '#5b3a2e', 1.3) + L(`M ${x - 3},${y - 3} l 6,4 M ${x - 3},${y + 4} l 6,4 M ${x - 3},${y + 11} l 6,4`, '#c79a6a', 1.1) + `<circle cx="${x}" cy="${y + 21}" r="4.6" fill="${metal('sp', '#e8b83a')}" ${st(1.3)}/></g>`;
    if (kind === 'staff') return `<g transform="${RT}">` + L(`M ${x},${y + 74} V ${y - 70}`, OL, 7.5) + L(`M ${x},${y + 74} V ${y - 70}`, '#8a5a3c', 4.5) + L(`M ${x - 1.2},${y + 70} V ${y - 66}`, '#c99468', 1.2, 'opacity=".8"') + S(`M ${x - 4.5},${y - 62} h 9 v 6 h -9 Z`, metal('f1', '#e8c860'), 1.2) + S(`M ${x - 4.5},${y + 28} h 9 v 5 h -9 Z`, metal('f2', '#e8c860'), 1.2)
      + S(`M ${x - 3},${y - 68} C ${x - 22},${y - 74} ${x - 24},${y - 104} ${x - 6},${y - 112} C ${x - 15},${y - 100} ${x - 13},${y - 82} ${x},${y - 78} C ${x + 13},${y - 82} ${x + 15},${y - 100} ${x + 6},${y - 112} C ${x + 24},${y - 104} ${x + 22},${y - 74} ${x + 3},${y - 68} Z`, metal('f3', '#e8c860'), 1.3)
      + `<circle cx="${x}" cy="${y - 96}" r="16" fill="${c3}" opacity=".3"/>` + S(`M ${x},${y - 110} L ${x + 8},${y - 98} L ${x},${y - 84} L ${x - 8},${y - 98} Z`, lite(c3, .3), 1.3) + F(`M ${x},${y - 110} L ${x + 8},${y - 98} L ${x},${y - 96} Z`, '#fff', 'opacity=".75"') + F(`M ${x},${y - 84} L ${x + 8},${y - 98} L ${x},${y - 96} Z`, dark(c3, .2), 'opacity=".6"') + '</g>';
    if (kind === 'spear') return `<g transform="${RT}">` + L(`M ${x},${y + 66} V ${y - 84}`, OL, 6.6) + L(`M ${x},${y + 66} V ${y - 84}`, '#8a5a3c', 3.8) + L(`M ${x - 1},${y + 62} V ${y - 80}`, '#c99468', 1, 'opacity=".8"') + S(`M ${x - 4},${y - 86} h 8 v 6 h -8 Z`, metal('s1', '#e8c860'), 1.2) + S(`M ${x},${y - 122} L ${x + 8},${y - 98} L ${x},${y - 86} L ${x - 8},${y - 98} Z`, '#f3f6ff') + F(`M ${x},${y - 122} L ${x + 8},${y - 98} L ${x},${y - 86} Z`, '#aab4d2') + L(`M ${x},${y - 118} V ${y - 88}`, '#7f8cb4', 1) + '</g>';
    if (kind === 'axe') return `<g transform="${RT}">` + L(`M ${x},${y + 34} V ${y - 70}`, OL, 7.4) + L(`M ${x},${y + 34} V ${y - 70}`, '#7a4e34', 4.4) + L(`M ${x - 1.2},${y + 30} V ${y - 66}`, '#c99468', 1.1, 'opacity=".7"') + S(`M ${x - 3},${y - 68} L ${x + sx * 6},${y - 70} C ${x + sx * 30},${y - 84} ${x + sx * 34},${y - 38} ${x + sx * 6},${y - 44} L ${x - 3},${y - 46} Z`, metal('ax', '#cfd6e6')) + L(`M ${x + sx * 22},${y - 74} C ${x + sx * 31},${y - 62} ${x + sx * 30},${y - 50} ${x + sx * 22},${y - 42}`, '#fff', 1.6, 'opacity=".8"') + S(`M ${x - 4.5},${y - 72} h 9 v 30 h -9 Z`, metal('ax2', '#e8c860'), 1.2) + '</g>';
    if (kind === 'wand') return `<g transform="${RT}">` + L(`M ${x},${y + 14} V ${y - 40}`, OL, 5) + L(`M ${x},${y + 14} V ${y - 40}`, '#f4f0ff', 2.6) + S(`M ${x - 3},${y - 42} h 6 v 5 h -6 Z`, metal('wd', '#e8c860'), 1.1) + `<circle cx="${x}" cy="${y - 52}" r="13" fill="${c3}" opacity=".3"/>` + S(`M ${x},${y - 64} L ${x + 4},${y - 56} L ${x + 12},${y - 52} L ${x + 4},${y - 48} L ${x},${y - 40} L ${x - 4},${y - 48} L ${x - 12},${y - 52} L ${x - 4},${y - 56} Z`, lite(c3, .35), 1.2) + '</g>';
    if (kind === 'mic') return `<g transform="${RT}">` + S(`M ${x - 4},${y - 12} L ${x - 3},${y + 22} h 6 L ${x + 4},${y - 12} Z`, metal('mc', '#3c3f55')) + S(`M ${x - 5.5},${y - 16} h 11 v 5 h -11 Z`, metal('mr', '#c8ccd8'), 1.2) + `<ellipse cx="${x}" cy="${y - 26}" rx="9.5" ry="11" fill="${metal('mh', '#9ca3b8')}" ${st()}/>` + L(`M ${x - 8},${y - 30} q 8,5 16,0 M ${x - 9},${y - 24} q 9,5 18,0 M ${x - 4},${y - 36} q -4,10 0,20 M ${x + 4},${y - 36} q 4,10 0,20`, '#5a6078', .8, 'opacity=".8"') + '</g>';
    if (kind === 'book') return S(`M ${x - 19},${y - 14} h 38 v 30 h -38 Z`, c1) + F(`M ${x - 16},${y + 12} h 34 v 3 h -34 Z`, '#fff') + L(`M ${x - 14},${y - 14} v 30`, dark(c1, .5), 1.2) + S(`M ${x + 2},${y - 5} l 6,6 l -6,6 l -6,-6 Z`, metal('bk2', c3), 1.2);
    if (kind === 'orb') return `<circle cx="${x}" cy="${y - 18}" r="24" fill="${c3}" opacity=".25"/><circle cx="${x}" cy="${y - 18}" r="15" fill="${lg('ob', lite(c3, .7), dark(c3, .1))}" ${st()}/><ellipse cx="${x - 5}" cy="${y - 24}" rx="4.5" ry="3" fill="#fff" opacity=".9"/>`;
    return '';
  };
  // rasgos de criatura sobre un personaje: look.mon = ['skull', 'tusks', ...]
  { const mon = Array.isArray(s.mon) ? s.mon : s.mon ? [s.mon] : [], has = k => mon.includes(k), bone = '#f4f0e0', E2m = (cx, cy, rx, ry, fill, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${x}/>`;
    if (has('wingsFairy')) o.unshift([-1, 1].map(k => `<path d="M ${k * 20},74 C ${k * 60},10 ${k * 122},0 ${k * 132},44 C ${k * 136},80 ${k * 84},98 ${k * 22},92 Z" fill="#e6fbff" opacity=".8" ${st(1.4)}/><path d="M ${k * 22},96 C ${k * 70},100 ${k * 112},120 ${k * 104},150 C ${k * 96},172 ${k * 50},150 ${k * 22},116 Z" fill="${lite(c3, .6)}" opacity=".75" ${st(1.4)}/>` + L(`M ${k * 26},80 C ${k * 60},50 ${k * 96},36 ${k * 122},40 M ${k * 28},104 C ${k * 56},114 ${k * 80},128 ${k * 96},146`, '#fff', 1.2, 'opacity=".9"')).join(''));
    if (has('wingsBat')) o.unshift([-1, 1].map(k => S(`M ${k * 18},72 C ${k * 50},26 ${k * 98},8 ${k * 130},26 C ${k * 116},38 ${k * 116},54 ${k * 124},72 C ${k * 106},64 ${k * 98},74 ${k * 100},94 C ${k * 86},82 ${k * 74},86 ${k * 72},104 C ${k * 58},90 ${k * 36},90 ${k * 20},104 Z`, lg('wb' + (k > 0 ? 1 : 0), mix(c1, '#d8364a', .35), dark(c1, .35))) + L(`M ${k * 22},76 C ${k * 60},50 ${k * 100},30 ${k * 128},28 M ${k * 24},80 C ${k * 60},70 ${k * 84},74 ${k * 100},92`, OL, 1.1, 'opacity=".5"')).join(''));
    if (has('tail')) o.unshift(L('M 20,150 C 70,160 100,140 96,104', OL, 7.4), L('M 20,150 C 70,160 100,140 96,104', dark(skin, .25), 4.6), S('M 96,108 L 84,86 L 97,92 L 108,82 L 104,108 Z', dark(skin, .25), 1.3));
    if (has('ghost')) o.push(S('M -44,104 C -52,140 -52,170 -46,198 L -30,184 L -14,198 L 2,184 L 18,198 L 34,184 L 48,198 C 54,170 54,140 46,104 C 20,114 -20,114 -44,104 Z', lg('gh', '#ffffff', lite(c1, .1))), L('M -30,128 Q -24,150 -30,172 M 4,126 Q 10,150 4,176 M 30,128 Q 36,150 30,170', mix('#ffffff', OL, .25), 1.2, 'opacity=".5"'));
    if (has('bandages')) { defs.push(`<clipPath id="${u}bf"><path d="${FACE}"/></clipPath>`); const B = '#eadfbe'; o.push(`<g clip-path="url(#${u}bf)">` + [[-56, -34, 12], [-22, -10, -8], [22, 34, 6], [40, 54, -5]].map(q => `<path d="M -52,${q[0]} L 52,${q[0] + q[2]} L 52,${q[1] + q[2]} L -52,${q[1]} Z" fill="${B}" ${st(1.2)}/>` + L(`M -40,${(q[0] + q[1]) / 2} L 40,${(q[0] + q[1]) / 2 + q[2]}`, '#b8a678', 1, 'opacity=".7"')).join('') + '</g>', [84, 100, 116, 132, 148].map((y, i) => L(`M -30,${y} Q 0,${y + (i % 2 ? 7 : -5)} 30,${y + (i % 2 ? -3 : 5)}`, '#b8a678', 1.8, 'opacity=".8"')).join(''), S('M 34,60 L 46,96 L 38,98 L 28,64 Z', B, 1.2)); }
    if (has('skull')) o.push(E2m(-21, ey + 1, 14, 15, '#1a1420'), E2m(21, ey + 1, 14, 15, '#1a1420'), `<circle cx="-20" cy="${ey + 2}" r="3.4" fill="${E}"/><circle cx="22" cy="${ey + 2}" r="3.4" fill="${E}"/>`, S(`M 0,${my - 18} L -5,${my - 8} L 0,${my - 10} L 5,${my - 8} Z`, '#1a1420', 1), S(`M -15,${my - 3} H 15 V ${my + 8} Q 0,${my + 12} -15,${my + 8} Z`, bone, 1.3), L(`M -9,${my - 3} V ${my + 9} M -3,${my - 3} V ${my + 10} M 3,${my - 3} V ${my + 10} M 9,${my - 3} V ${my + 9} M -15,${my + 3} H 15`, OL, 1), L('M -44,-2 Q -40,14 -30,26 M 44,-2 Q 40,14 30,26', mix(bone, OL, .35), 1.4, 'opacity=".7"'));
    if (has('stitches')) o.push(E2m(-27, 24, 11, 8, mix(skin, '#4a6a4a', .45), 'opacity=".8"'), L('M -34,-34 L -8,-28', OL, 1.6), L('M -30,-39 l 2,9 M -23,-37 l 2,9 M -16,-36 l 2,9', OL, 1.3), L('M 22,26 L 38,18', OL, 1.5), L('M 26,20 l 3,7 M 32,17 l 3,7', OL, 1.2), E2m(34, 52, 6, 4, mix(skin, '#4a6a4a', .5), 'opacity=".7"'));
    if (has('tusks')) o.push(S(`M -13,${my + 4} L -10,${my - 9} L -5,${my + 3} Z`, '#fff8e0', 1.2), S(`M 13,${my + 4} L 10,${my - 9} L 5,${my + 3} Z`, '#fff8e0', 1.2));
    if (has('ears')) o.push([-1, 1].map(k => S(`M ${k * 43},-4 C ${k * 60},-16 ${k * 80},-26 ${k * 92},-36 C ${k * 84},-10 ${k * 66},10 ${k * 45},16 Z`, skin) + L(`M ${k * 50},4 C ${k * 62},-4 ${k * 74},-14 ${k * 82},-24`, skinS, 1.3)).join(''));
    if (has('antennae')) o.push([-1, 1].map(k => L(`M ${k * 14},-58 C ${k * 16},-78 ${k * 22},-90 ${k * 30},-98`, OL, 4.4) + L(`M ${k * 14},-58 C ${k * 16},-78 ${k * 22},-90 ${k * 30},-98`, skin, 2.2) + `<circle cx="${k * 31}" cy="-100" r="6.5" fill="${c3}" ${st(1.3)}/><circle cx="${k * 29}" cy="-102" r="2" fill="#fff"/>`).join(''));
    if (has('alienEyes')) o.push([-1, 1].map(k => E2m(k * 21, ey, 16, 16, skin) + `<ellipse cx="${k * 21}" cy="${ey}" rx="12" ry="17" fill="#101018" ${st(1.2)} transform="rotate(${k * 20} ${k * 21} ${ey})"/><ellipse cx="${k * 17}" cy="${ey - 7}" rx="3.4" ry="5" fill="#fff" opacity=".9" transform="rotate(${k * 20} ${k * 21} ${ey})"/>`).join(''));
    if (has('cyclops')) o.push(E2m(-21, ey, 17, 17, skin), E2m(21, ey, 17, 17, skin), `<ellipse cx="0" cy="${ey - 2}" rx="20" ry="17" fill="#fff" ${st(1.6)}/><circle cx="0" cy="${ey - 1}" r="10.5" fill="${lg('cy', dark(E, .5), lite(E, .2))}" stroke="${dark(E, .7)}" stroke-width="1"/><circle cx="0" cy="${ey - 1}" r="4.6" fill="${dark(E, .85)}"/><circle cx="-4" cy="${ey - 6}" r="3" fill="#fff"/>`, L(`M -22,${ey - 22} Q 0,${ey - 30} 22,${ey - 22}`, OL, 3));
    if (has('antlers')) o.push([-1, 1].map(k => L(`M ${k * 22},-56 C ${k * 26},-78 ${k * 36},-92 ${k * 52},-100 M ${k * 30},-80 L ${k * 20},-98 M ${k * 40},-92 L ${k * 44},-112 M ${k * 34},-86 L ${k * 56},-84`, OL, 6.4) + L(`M ${k * 22},-56 C ${k * 26},-78 ${k * 36},-92 ${k * 52},-100 M ${k * 30},-80 L ${k * 20},-98 M ${k * 40},-92 L ${k * 44},-112 M ${k * 34},-86 L ${k * 56},-84`, '#8a5a3c', 3.6) + S(`M ${k * 52},-100 q ${k * 10},-10 ${k * 16},2 q ${k * -8},6 ${k * -16},-2 Z`, '#6fd08a', 1.1) + S(`M ${k * 20},-98 q ${k * -8},-10 ${k * 2},-16 q ${k * 6},8 ${k * -2},16 Z`, '#6fd08a', 1.1)).join('')); }
  const ps = s.propSide === 'L' ? -1 : 1;
  { const HL2 = hand(-1, aL, ps < 0 ? s.prop : null), HR2 = hand(1, aR, ps > 0 ? s.prop : null); o.push(HL2[0], HR2[0]); if (s.prop) o.push(prop(ps, ps < 0 ? aL : aR, s.prop)); o.push(HL2[1], HR2[1]); }
  return `<defs>${defs.join('')}</defs><g transform="rotate(${s.tilt || 0})">${o.join('')}</g>`;
}
/* ---------- animales: mismo trazo y ojos que los personajes, cuerpo y rasgos por especie ---------- */
const ANIMALS = { ardilla: { ears: 'point', tail: 'bushy', face: 'muzzle', whisk: 1, item: 'acorn', teeth: 1 }, perro: { ears: 'flop', tail: 'short', face: 'muzzle', item: 'bone', tongue: 1, patch: 1 }, gato: { ears: 'point', tail: 'thin', face: 'muzzle', whisk: 1, stripes: 1 },
  dragon: { ears: 'horn', tail: 'reptile', face: 'snout', wings: 1, scales: 1, fangs: 1 }, cocodrilo: { ears: 'none', tail: 'reptile', face: 'snout', scales: 1, teeth2: 1, long: 1 }, nutria: { ears: 'small', tail: 'thick', face: 'muzzle', whisk: 1, item: 'fish' },
  raton: { ears: 'round', tail: 'thin', face: 'muzzle', whisk: 1, item: 'cheese', teeth: 1 }, mapache: { ears: 'round2', tail: 'ringed', face: 'muzzle', mask: 1, whisk: 1 }, lagarto: { ears: 'none', tail: 'reptile', face: 'snout', crest: 1, scales: 1 },
  pajaro: { ears: 'none', tail: 'feather', face: 'beak', wingArms: 1, crestF: 1 }, zorro: { ears: 'point', tail: 'bushy', face: 'muzzle', cheeks: 1, tip: 1 }, conejo: { ears: 'long', tail: 'puff', face: 'muzzle', whisk: 1, teeth: 1, item: 'carrot' },
  buho: { ears: 'tuft', tail: 'none', face: 'beak', wingArms: 1, discs: 1, chest: 1 }, lobo: { ears: 'point', tail: 'bushy', face: 'muzzle', cheeks: 1, fangs: 1 }, oso: { ears: 'round2', tail: 'none', face: 'muzzle', item: 'honey' },
  panda: { ears: 'round2', tail: 'none', face: 'muzzle', panda: 1, item: 'bamboo' }, pinguino: { ears: 'none', tail: 'none', face: 'beak', wingArms: 1, pface: 1 }, rana: { ears: 'none', tail: 'none', face: 'frog', topEyes: 1 },
  tortuga: { ears: 'none', tail: 'short', face: 'snoutS', shell: 1 }, erizo: { ears: 'small', tail: 'none', face: 'muzzle', spines: 1 },
  // criaturas: se dibujan combinando los mismos rasgos (orejas, cola, cara, alas, escamas, caparazón...)
  hombrelobo: { ears: 'point', tail: 'bushy', face: 'muzzle', cheeks: 1, fangs: 1 }, wyvern: { ears: 'horn', tail: 'reptile', face: 'snout', wings: 1, scales: 1, fangs: 1, crest: 1 }, quimera: { ears: 'horn', tail: 'reptile', face: 'muzzle', wings: 1, fangs: 1, cheeks: 1, maneL: 1 },
  kappa: { ears: 'none', tail: 'short', face: 'beak', shell: 1, dish: 1 }, unicornio: { ears: 'point', tail: 'bushy', face: 'horse', mane: 1, uni: 1 }, pegaso: { ears: 'point', tail: 'bushy', face: 'horse', mane: 1, wings: 1 }, alicornio: { ears: 'point', tail: 'bushy', face: 'horse', mane: 1, wings: 1, uni: 1 },
  fenix: { ears: 'none', tail: 'feather', face: 'beak', wingArms: 1, crestF: 1, flame: 1 }, grifo: { ears: 'tuft', tail: 'thin', face: 'beak', wings: 1 }, kraken: { ears: 'none', tail: 'none', face: 'frog', dome: 1, tent: 1 }, basilisco: { ears: 'none', tail: 'reptile', face: 'snout', crest: 1, scales: 1, fangs: 1 },
  cerbero: { ears: 'point', tail: 'thin', face: 'muzzle', fangs: 1, heads: 'dog' }, hidra: { ears: 'none', tail: 'reptile', face: 'snout', scales: 1, teeth2: 1, crest: 1, heads: 'snake' }, yeti: { ears: 'round2', tail: 'none', face: 'muzzle', fangs: 1 }, kitsune: { ears: 'point', tail: 'bushy', face: 'muzzle', cheeks: 1, tip: 1, whisk: 1, tails: 1 },
  gargola: { ears: 'horn', tail: 'thin', face: 'muzzle', wings: 1, fangs: 1 }, murcielago: { ears: 'point', tail: 'none', face: 'muzzle', wings: 1, fangs: 1 }, tengu: { ears: 'none', tail: 'feather', face: 'tengu', wingArms: 1 }, salamandra: { ears: 'none', tail: 'reptile', face: 'frog', topEyes: 1, spots: 1 },
  teckel: { ears: 'flopL', tail: 'thin', face: 'muzzle', item: 'sausage', tongue: 1, dots: 1 } }; // perro salchicha: orejas largas caídas, cejas de fuego y su salchicha
function drawAnimal(s) {
  const u = 'a' + (++UID), A = ANIMALS[s.animal] || ANIMALS.gato, OL = s.ink || '#2b1b3d', fur = s.hair, fur2 = s.hair2 || dark(fur, .35), bel = s.c2 || '#fff3dc', acc = s.c3 || '#ffcf4a', E = s.eye || '#3a8eff', SW = 1.7;
  const st = (w = SW) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, S = (d, f, w = SW, x = '') => `<path d="${d}" fill="${f}" ${st(w)} ${x}/>`, F = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, L = (d, c, w = 1.4, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const defs = [], o = [], lg = (id, a, b) => { defs.push(`<linearGradient id="${u}${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`); return `url(#${u}${id})`; };
  const clip = (id, d) => { defs.push(`<clipPath id="${u}${id}"><path d="${d}"/></clipPath>`); return `clip-path="url(#${u}${id})"`; }, gF = lg('f', lite(fur, .14), mix(fur, fur2, .55)), E2 = (cx, cy, rx, ry, f, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${x}/>`;
  const dk = mix(fur2, OL, .35), fit = s.outfit;
  /* cola */
  if (A.tails) o.push([-46, -24, 22].map(a => S('M 30,170 C 84,176 112,128 96,84 C 90,60 70,56 62,72 C 82,84 78,124 44,138 Z', gF, SW, `transform="rotate(${a} 30 170)"`) + S('M 96,84 C 90,60 70,56 62,72 C 74,74 80,82 84,92 Z', '#fff', 1.2, `transform="rotate(${a} 30 170)"`)).join('')); // varias colas (kitsune)
  if (A.tent) o.push([-1, 1].map(k => S(`M ${k * 30},150 C ${k * 74},152 ${k * 104},122 ${k * 94},90 C ${k * 90},76 ${k * 72},80 ${k * 76},94 C ${k * 80},116 ${k * 60},128 ${k * 30},126 Z`, gF) + S(`M ${k * 24},178 C ${k * 64},198 ${k * 110},190 ${k * 118},160 C ${k * 120},146 ${k * 102},144 ${k * 102},158 C ${k * 96},174 ${k * 62},172 ${k * 30},158 Z`, gF) + [[84, 104], [70, 118], [100, 168], [80, 178]].map(q => `<circle cx="${k * q[0]}" cy="${q[1]}" r="4" fill="${bel}" opacity=".85"/>`).join('')).join('')); // tentáculos (kraken)
  if (A.flame) o.push([-1, 1].map(k => S(`M ${k * 44},150 C ${k * 96},150 ${k * 118},96 ${k * 96},40 C ${k * 98},70 ${k * 84},84 ${k * 74},78 C ${k * 86},104 ${k * 70},124 ${k * 40},122 Z`, lg('fl' + (k > 0 ? 1 : 0), '#ffe27a', acc)) + S(`M ${k * 50},170 C ${k * 92},178 ${k * 124},150 ${k * 122},110 C ${k * 114},132 ${k * 100},140 ${k * 90},134 C ${k * 92},152 ${k * 74},160 ${k * 46},152 Z`, lg('fm' + (k > 0 ? 1 : 0), '#fff3b0', acc))).join('')); // llamas (fénix)
  if (A.tail === 'bushy') o.push(S('M 30,170 C 84,176 112,128 96,84 C 90,60 70,56 62,72 C 82,84 78,124 44,138 Z', gF), A.tip ? S('M 96,84 C 90,60 70,56 62,72 C 74,76 82,90 82,104 C 92,100 98,94 96,84 Z', bel, 1.3) : L('M 70,80 C 88,96 84,130 56,146', lite(fur, .4), 3, 'opacity=".5"'));
  if (A.tail === 'ringed') { const d = 'M 30,170 C 84,176 110,132 96,88 C 90,66 72,62 64,78 C 82,90 78,126 44,140 Z'; o.push(S(d, gF), `<g ${clip('tr', d)}>${[[92, 98], [88, 124], [72, 148]].map(q => `<path d="M ${q[0] - 30},${q[1] - 6} L ${q[0] + 16},${q[1] + 4}" stroke="${dk}" stroke-width="9"/>`).join('')}</g>`); }
  if (A.tail === 'thin') o.push(L('M 34,172 C 84,176 96,130 78,104 C 70,92 58,98 62,108', OL, 8.4), L('M 34,172 C 84,176 96,130 78,104 C 70,92 58,98 62,108', s.animal === 'raton' ? '#f4a8b8' : fur, 5));
  if (A.tail === 'thick') o.push(S('M 28,176 C 70,186 100,168 104,138 C 96,146 70,150 40,146 Z', gF));
  if (A.tail === 'reptile') o.push(S('M 26,178 C 76,190 112,164 108,120 C 106,106 96,104 94,114 C 96,140 70,152 38,148 Z', gF), [[100, 122], [96, 140], [84, 154]].map(q => S(`M ${q[0]},${q[1]} l 9,-7 l 1,11 Z`, acc, 1.1)).join(''));
  if (A.tail === 'feather') o.push([-16, 0, 16].map(a => S('M 30,172 C 60,176 92,160 100,134 C 78,138 52,142 38,150 Z', a ? fur2 : fur, 1.3, `transform="rotate(${a} 34 164)"`)).join(''));
  if (A.tail === 'puff') o.push(`<circle cx="46" cy="166" r="14" fill="${bel}" ${st()}/>`); if (A.tail === 'short') o.push(S('M 34,170 C 54,176 66,166 68,154 C 56,156 46,156 38,154 Z', gF));
  if (A.wings) { const w = k => S(`M ${k * 30},92 C ${k * 60},56 ${k * 96},60 ${k * 108},40 C ${k * 110},70 ${k * 104},88 ${k * 96},100 C ${k * 90},94 ${k * 84},98 ${k * 80},108 C ${k * 72},102 ${k * 64},108 ${k * 60},118 C ${k * 50},110 ${k * 40},112 ${k * 30},118 Z`, mix(fur2, acc, .35)) + L(`M ${k * 32},96 C ${k * 60},74 ${k * 86},70 ${k * 104},48 M ${k * 34},100 C ${k * 56},92 ${k * 70},96 ${k * 80},104`, OL, 1.1, 'opacity=".5"'); o.push(w(-1), w(1)); }
  if (A.shell) o.push(S('M -56,96 C -66,60 -30,46 0,46 C 30,46 66,60 56,96 C 62,150 40,184 0,186 C -40,184 -62,150 -56,96 Z', lg('sh', lite(acc, .2), dark(acc, .3))), L('M -50,100 Q 0,80 50,100 M -54,140 Q 0,126 54,140', dark(acc, .5), 1.4, 'opacity=".7"'));
  if (A.spines) { let d = 'M -52,186'; for (let i = 0; i <= 14; i++) { const a = Math.PI + i * Math.PI / 14, r1 = 84 + (i % 2) * 6; d += ` L ${(Math.cos(a - .09) * 62).toFixed(1)},${(40 + Math.sin(a - .09) * 78).toFixed(1)} L ${(Math.cos(a) * r1).toFixed(1)},${(36 + Math.sin(a) * (r1 + 20)).toFixed(1)}`; } o.push(S(d + ' L 52,186 Z', lg('sp', dk, mix(dk, OL, .4)))); }
  if (s.neck === 'cape') o.push(S('M -30,40 C -70,70 -84,130 -88,190 L 88,190 C 84,130 70,70 30,40 Z', lg('cp', lite(s.c3 || '#8a4fd0', .05), dark(s.c3 || '#8a4fd0', .45))), L('M -58,96 C -64,130 -66,160 -68,190 M 58,96 C 64,130 66,160 68,190 M -40,70 C -48,110 -50,150 -50,190 M 40,70 C 48,110 50,150 50,190', OL, 1.1, 'opacity=".35"'));
  /* cuerpo */
  const furry = A.face === 'muzzle', feath = A.wingArms, BODY = 'M -26,30 C -40,40 -56,78 -56,124 C -56,150 -50,172 -42,190 L 42,190 C 50,172 56,150 56,124 C 56,78 40,40 26,30 C 12,24 -12,24 -26,30 Z', bc = clip('b', BODY);
  o.push(S(BODY, gF), `<g ${bc}>${E2(0, 132, A.pface ? 36 : 29, 62, bel)}${furry ? `<path d="M -29,84 l 7,10 l 6,-8 l 6,10 l 5,-9 l 5,9 l 5,-10 l 6,8 l 7,-10 L 29,60 H -29 Z" fill="${bel}"/>` + L('M -29,84 l 7,10 l 6,-8 l 6,10 l 5,-9 l 5,9 l 5,-10 l 6,8 l 7,-10', mix(bel, fur2, .5), 1.2) + L('M -46,96 l 5,8 M -48,118 l 6,7 M -46,142 l 6,6 M 46,96 l -5,8 M 48,118 l -6,7 M 46,142 l -6,6', dk, 1.2, 'opacity=".4"') : ''}${feath && !A.chest ? [[-12, 96], [10, 96], [-2, 110], [-14, 124], [12, 124], [0, 138], [-10, 152], [10, 152]].map(q => L(`M ${q[0] - 5},${q[1]} q 5,6 10,0`, mix(bel, fur2, .45), 1.3)).join('') : ''}<ellipse cx="0" cy="52" rx="40" ry="14" fill="${OL}" opacity=".2"/>${A.scales ? [104, 120, 136, 152, 168].map(y => L(`M -22,${y} Q 0,${y + 7} 22,${y}`, mix(bel, OL, .25), 1.2)).join('') : ''}${A.chest ? [[-10, 104], [10, 104], [0, 118], [-12, 132], [12, 132], [0, 146]].map(q => L(`M ${q[0] - 5},${q[1]} q 5,6 10,0`, mix(bel, fur2, .6), 1.4)).join('') : ''}<path d="M 8,50 C 34,80 30,150 38,190 L 60,190 L 60,50 Z" fill="${OL}" opacity=".12"/></g>`);
  /* cuello: solo las mascotas llevan collar (look.neck); las variantes ponen su complemento */
  const mt = (id, c) => { defs.push(`<linearGradient id="${u}${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lite(c, .7)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${dark(c, .4)}"/></linearGradient>`); return `url(#${u}${id})`; };
  const NK = 'M -31,50 Q 0,68 31,50', nk = s.neck || { gala: 'bowtie', shadow: 'scarf', cyber: 'cyber', summer: 'lei' }[fit];
  if (nk === 'bowtie') o.push(S('M -30,48 Q 0,62 30,48 L 31,58 Q 0,73 -31,58 Z', '#ffffff', 1.2), S('M -3,60 L -19,51 C -22,56 -22,66 -18,72 Z', acc, 1.2), S('M 3,60 L 19,51 C 22,56 22,66 18,72 Z', acc, 1.2), L('M -6,60 L -15,57 M -6,63 L -15,67 M 6,60 L 15,57 M 6,63 L 15,67', dark(acc, .45), 1), `<rect x="-4.2" y="55.5" width="8.4" height="10" rx="2.6" fill="${dark(acc, .18)}" ${st(1.1)}/>`);
  else if (nk === 'scarf') { const g = lg('scf', lite(acc, .12), dark(acc, .3)); o.push(S('M 14,62 C 34,72 40,100 35,128 L 27,119 L 21,131 C 25,104 20,84 8,72 Z', g), S('M -33,44 C -22,60 22,60 33,44 C 38,52 34,66 22,72 C 8,79 -8,79 -22,72 C -34,66 -38,52 -33,44 Z', g), L('M -24,58 Q 0,70 24,58 M -14,66 Q 0,72 14,66 M 22,80 q 8,18 6,36', dark(acc, .55), 1.1, 'opacity=".6"'), L('M -27,50 Q 0,62 27,50', lite(acc, .5), 1.6, 'opacity=".5"')); }
  else if (nk === 'cyber') o.push(L(NK, OL, 9.4), L(NK, '#1c1a3a', 6.4), L('M -27,52 Q 0,67 27,52', '#3af0ff', 4, 'opacity=".3"'), L('M -27,52 Q 0,67 27,52', '#3af0ff', 1.5), S('M -7,56 h 14 l -2,10 h -10 Z', mt('cyc', '#4a4a6a'), 1.1), `<circle cx="0" cy="61" r="2.6" fill="${acc}"/><circle cx="0" cy="61" r="5" fill="${acc}" opacity=".3"/>`);
  else if (nk === 'lei') { const P = [[-30, 50], [-22, 60], [-12, 67], [0, 70], [12, 67], [22, 60], [30, 50]]; o.push(L('M -30,50 Q 0,76 30,50', '#5ac84a', 2.4), P.map((q, i) => [0, 72, 144, 216, 288].map(a => `<ellipse cx="${q[0]}" cy="${q[1] - 4}" rx="2.7" ry="4.2" fill="${['#ff7a9a', acc, '#ffffff'][i % 3]}" stroke="${OL}" stroke-width=".6" transform="rotate(${a + i * 20} ${q[0]} ${q[1]})"/>`).join('') + `<circle cx="${q[0]}" cy="${q[1]}" r="2" fill="#ffd24a" stroke="${OL}" stroke-width=".6"/>`).join('')); }
  else if (nk === 'medal') o.push(S('M -24,48 L -3,76 L 3,76 L -14,46 Z', acc, 1.1), S('M 24,48 L 3,76 L -3,76 L 14,46 Z', dark(acc, .2), 1.1), `<circle cx="0" cy="81" r="9" fill="${mt('mdl', '#f2c040')}" ${st(1.2)}/><circle cx="0" cy="81" r="5.4" fill="none" stroke="${dark('#f2c040', .4)}" stroke-width="1"/>`, L('M -4,78 q 3,-3 6,-1', '#fff', 1.3, 'opacity=".8"'));
  else if (nk === 'pearls') o.push([-28, -21, -13, -4.5, 4.5, 13, 21, 28].map(x => `<circle cx="${x}" cy="${(52 + (1 - (x / 31) ** 2) * 13).toFixed(1)}" r="4" fill="#fffaf0" ${st(.9)}/><circle cx="${x - 1.2}" cy="${(50.8 + (1 - (x / 31) ** 2) * 13).toFixed(1)}" r="1.2" fill="#fff"/>`).join(''), S('M 0,68 l 4.5,6 l -4.5,7 l -4.5,-7 Z', acc, 1));
  else if (nk === 'cape') o.push(S('M -32,44 C -22,58 22,58 32,44 L 34,56 C 22,70 -22,70 -34,56 Z', acc, 1.2), `<circle cx="0" cy="63" r="6" fill="${mt('clp', '#f2c040')}" ${st(1.1)}/><circle cx="-1.5" cy="61.5" r="1.6" fill="#fff"/>`);
  else if (nk === 'bandana') o.push(S('M -32,46 Q 0,60 32,46 L 30,56 L 0,88 L -30,56 Z', acc, 1.2), L('M -26,54 Q 0,66 26,54', lite(acc, .5), 1.4, 'opacity=".6"'), [[-10, 66], [8, 64], [0, 76]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="2" fill="#fff" opacity=".85"/>`).join(''));
  else if (nk === 'tie') o.push(S('M -30,48 Q 0,62 30,48 L 31,58 Q 0,73 -31,58 Z', '#ffffff', 1.2), S('M -5,60 L 5,60 L 7,66 L 4,96 L 0,102 L -4,96 L -7,66 Z', acc, 1.2), S('M -5,60 h 10 l -1.5,7 h -7 Z', dark(acc, .2), 1.1), L('M -2,72 l 4,6 M -2,82 l 4,6', lite(acc, .4), 1.2, 'opacity=".6"'));
  else if (nk === 'collar') o.push(L(NK, OL, 9), L(NK, acc, 6), L('M -27,49 Q 0,64 27,49', lite(acc, .5), 1.4, 'opacity=".6"'), S('M 9,55 l 8,-2.6 l 2.4,7 l -8,2.6 Z', mt('bkl', '#c8ccd8'), 1), L('M 0,62 v 4', OL, 2.2), S('M -6,66 h 12 a 2.5,2.5 0 0 1 2.5,2.5 v 5 a 6,6 0 0 1 -6,6 h -5 a 6,6 0 0 1 -6,-6 v -5 a 2.5,2.5 0 0 1 2.5,-2.5 Z', mt('tag', '#f2c040'), 1.1), L('M -4,71 q 3,-3 6,-1', '#fff', 1.3, 'opacity=".8"'));
  else if (nk === 'bell') o.push(L(NK, OL, 6.4), L(NK, acc, 3.8), `<circle cx="0" cy="66" r="6.6" fill="${mt('bel', '#f2c040')}" ${st(1.1)}/>`, L('M -6.2,65 h 12.4', OL, .9), `<circle cx="0" cy="69" r="1.3" fill="${OL}"/>`, L('M 0,69 v 3', OL, 1), L('M -3.5,62 q 2,-2 4,-1', '#fff', 1.2, 'opacity=".85"'));
  /* patas / alas */
  const wave = s.armR === 'wave' || s.armR === 'raise';
  if (A.wingArms) { const w = (k, up) => S(up ? `M ${k * 34},74 C ${k * 66},60 ${k * 84},30 ${k * 78},10 C ${k * 66},30 ${k * 52},44 ${k * 38},50 Z` : `M ${k * 36},70 C ${k * 60},84 ${k * 64},124 ${k * 50},150 C ${k * 42},130 ${k * 36},110 ${k * 34},92 Z`, A.pface ? fur : fur2) ; const wl = (k, up) => up ? L(`M ${k * 44},66 C ${k * 60},54 ${k * 70},38 ${k * 74},22 M ${k * 40},60 C ${k * 54},50 ${k * 62},40 ${k * 66},30`, OL, 1.1, 'opacity=".5"') : L(`M ${k * 42},84 C ${k * 54},100 ${k * 56},124 ${k * 50},140 M ${k * 39},96 C ${k * 46},108 ${k * 48},122 ${k * 46},132`, OL, 1.1, 'opacity=".5"'); o.push(w(-1, false), wl(-1, false), w(1, wave), wl(1, wave)); }
  else { const limb = (k, hx, hy) => { const d = `M ${k * 44},78 Q ${k * 54},${(78 + hy) / 2} ${hx},${hy}`; return L(d, OL, 21.4) + L(d, fur, 18) + L(d, lite(fur, .3), 3, 'opacity=".4" transform="translate(-2,-3)"'); };
    const paw = (x, y, a) => `<g transform="translate(${x},${y}) rotate(${a})"><ellipse rx="11.5" ry="13" fill="${gF}" ${st()}/>${L('M -4.5,5 v 6 M 0,6.5 v 6 M 4.5,5 v 6', dk, 1.1)}${A.scales ? L('M -4.5,12 l 0,4 M 0,13.5 l 0,4 M 4.5,12 l 0,4', '#fff', 1.6) : `<ellipse cx="0" cy="-2" rx="5" ry="4" fill="${mix(fur, '#ff9bb8', .55)}" opacity=".85"/>`}</g>`;
    o.push(limb(-1, -32, 112), paw(-30, 116, 14)); if (wave) o.push(limb(1, 60, 50), paw(62, 44, -160)); else o.push(limb(1, 32, 112), paw(30, 116, -14)); }
  const it = s.item === undefined ? A.item : s.item;
  if (it && !wave) { const x = 0, y = 112; o.push(it === 'acorn' ? S(`M ${x - 9},${y} C ${x - 9},${y + 16} ${x + 9},${y + 16} ${x + 9},${y} Z`, '#c8843a') + S(`M ${x - 11},${y} C ${x - 10},${y - 9} ${x + 10},${y - 9} ${x + 11},${y} Z`, '#7a4a22') + L(`M ${x},${y - 7} v -5`, OL, 2)
    : it === 'fish' ? S(`M ${x - 16},${y} C ${x - 6},${y - 10} ${x + 8},${y - 8} ${x + 12},${y} C ${x + 8},${y + 8} ${x - 6},${y + 10} ${x - 16},${y} Z`, '#8fd0ff') + S(`M ${x + 11},${y} l 9,-7 v 14 Z`, '#5aa8e0', 1.2) + `<circle cx="${x - 9}" cy="${y - 2}" r="1.6" fill="${OL}"/>`
    : it === 'bone' ? L(`M ${x - 12},${y} H ${x + 12}`, OL, 8) + L(`M ${x - 12},${y} H ${x + 12}`, '#fff8e8', 5) + [[-13, -4], [-13, 4], [13, -4], [13, 4]].map(q => `<circle cx="${x + q[0]}" cy="${y + q[1]}" r="4.4" fill="#fff8e8" ${st(1.2)}/>`).join('')
    : it === 'cheese' ? S(`M ${x - 14},${y + 8} L ${x + 14},${y + 8} L ${x + 14},${y - 4} L ${x - 4},${y - 10} Z`, '#ffd24a') + `<circle cx="${x + 4}" cy="${y + 1}" r="2.6" fill="#e8a820"/><circle cx="${x - 5}" cy="${y + 4}" r="1.8" fill="#e8a820"/>`
    : it === 'carrot' ? S(`M ${x - 5},${y - 8} L ${x + 5},${y - 8} L ${x},${y + 16} Z`, '#ff8a2a') + S(`M ${x},${y - 8} l -6,-9 l 6,3 l 6,-3 Z`, '#5ac84a', 1.2)
    : it === 'icecream' ? S(`M ${x - 8},${y} L ${x + 8},${y} L ${x},${y + 22} Z`, '#e8b06a') + L(`M ${x - 5},${y + 4} l 8,8 M ${x + 5},${y + 4} l -8,8`, '#b8782e', 1) + `<circle cx="${x}" cy="${y - 6}" r="10" fill="#ffb0c8" ${st(1.2)}/><circle cx="${x - 3}" cy="${y - 10}" r="2.6" fill="#fff" opacity=".8"/><circle cx="${x + 2}" cy="${y - 17}" r="3.4" fill="#e0364e" ${st(1)}/>`
    : it === 'ball' ? `<circle cx="${x}" cy="${y}" r="13" fill="#ff5f6a" ${st(1.2)}/>` + L(`M ${x - 12},${y - 4} Q ${x},${y + 6} ${x + 12},${y - 4} M ${x - 4},${y - 12} Q ${x + 6},${y} ${x - 4},${y + 12}`, '#fff', 2.2) + `<circle cx="${x - 5}" cy="${y - 6}" r="2.4" fill="#fff" opacity=".7"/>`
    : it === 'mic' ? S(`M ${x - 3.4},${y - 6} L ${x - 2.6},${y + 20} h 5.2 L ${x + 3.4},${y - 6} Z`, '#3c3f55', 1.1) + `<ellipse cx="${x}" cy="${y - 14}" rx="8.5" ry="10" fill="#aab0c4" ${st(1.2)}/>` + L(`M ${x - 7},${y - 17} q 7,4 14,0 M ${x - 8},${y - 11} q 8,4 16,0`, '#5a6078', .8)
    : it === 'sausage' ? `<g transform="translate(${x},${y}) rotate(-16)"><rect x="-23" y="-8.5" width="46" height="17" rx="8.5" fill="#d8582e" ${st(1.3)}/>` + L('M -16,-1 q 4,-6 8,0 t 8,0 t 8,0 t 8,0', '#ffd23a', 2.8) + L('M -15,-5 H 13', '#fff', 1.4, 'opacity=".55"') + '</g>'
    : it === 'honey' ? S(`M ${x - 11},${y - 8} h 22 l -2,20 h -18 Z`, '#ffb02a') + S(`M ${x - 13},${y - 12} h 26 v 5 h -26 Z`, '#fff3c8', 1.2) + L(`M ${x - 4},${y - 2} q 4,6 8,0`, '#fff3c8', 2)
    : L(`M ${x - 10},${y + 16} L ${x + 8},${y - 18}`, OL, 8) + L(`M ${x - 10},${y + 16} L ${x + 8},${y - 18}`, '#6fc85a', 5) + S(`M ${x + 8},${y - 18} q 12,-8 18,2 q -10,4 -18,-2 Z`, '#8fe07a', 1.1)); }
  /* orejas */
  const ear = { point: k => S(`M ${k * 44},-22 L ${k * 50},-74 L ${k * 12},-44 Z`, gF) + F(`M ${k * 40},-30 L ${k * 45},-62 L ${k * 22},-44 Z`, A.cheeks ? dk : '#ff9bb8'), round: k => `<circle cx="${k * 44}" cy="-38" r="24" fill="${gF}" ${st()}/><circle cx="${k * 44}" cy="-38" r="15" fill="#ffb0c0"/>`, round2: k => `<circle cx="${k * 40}" cy="-36" r="15" fill="${A.panda ? fur2 : gF}" ${st()}/>` + (A.panda ? '' : `<circle cx="${k * 40}" cy="-36" r="8" fill="${mix(fur, '#ff9bb8', .5)}"/>`),
    flopL: k => S(`M ${k * 26},-44 C ${k * 62},-52 ${k * 76},0 ${k * 68},50 C ${k * 64},66 ${k * 44},64 ${k * 40},44 C ${k * 38},12 ${k * 32},-18 ${k * 26},-30 Z`, fur2) + L(`M ${k * 40},-26 C ${k * 54},-6 ${k * 58},20 ${k * 54},44`, lite(fur2, .25), 2, 'opacity=".5"'),
    small: k => `<ellipse cx="${k * 42}" cy="-30" rx="10" ry="9" fill="${gF}" ${st()}/>`, flop: k => S(`M ${k * 30},-40 C ${k * 60},-46 ${k * 70},-10 ${k * 60},22 C ${k * 46},18 ${k * 38},-6 ${k * 34},-24 Z`, fur2), long: k => S(`M ${k * 14},-34 C ${k * 6},-80 ${k * 18},-112 ${k * 30},-110 C ${k * 44},-106 ${k * 40},-60 ${k * 34},-30 Z`, gF, SW, `transform="rotate(${k * 8} ${k * 24} -34)"`) + F(`M ${k * 20},-42 C ${k * 16},-76 ${k * 22},-98 ${k * 29},-98 C ${k * 36},-94 ${k * 34},-64 ${k * 30},-40 Z`, '#ffb0c0', `transform="rotate(${k * 8} ${k * 24} -34)"`),
    tuft: k => S(`M ${k * 26},-36 L ${k * 46},-74 L ${k * 48},-26 Z`, fur2), horn: k => S(`M ${k * 26},-38 C ${k * 30},-66 ${k * 48},-80 ${k * 58},-74 C ${k * 48},-68 ${k * 44},-52 ${k * 44},-32 Z`, lg('hn' + (k > 0 ? 1 : 0), '#fff3c8', '#e8b85a')) }[A.ears];
  if (A.heads) o.push([-1, 1].map(k => `<g transform="translate(${k * 60},-34) rotate(${k * 16}) scale(.6)">` + (A.heads === 'dog' ? S('M -40,-24 L -46,-72 L -10,-46 Z', gF) + S('M 40,-24 L 46,-72 L 10,-46 Z', gF) : [-14, 0, 14].map(x => S(`M ${x - 7},-40 L ${x},-64 L ${x + 7},-40 Z`, acc, 1.2)).join('')) + S('M -50,-2 C -52,-40 -28,-52 0,-52 C 28,-52 52,-40 50,-2 C 50,26 30,46 0,46 C -30,46 -50,26 -50,-2 Z', gF) + `<ellipse cx="-20" cy="-4" rx="9" ry="10" fill="#fff" ${st(1.4)}/><ellipse cx="20" cy="-4" rx="9" ry="10" fill="#fff" ${st(1.4)}/><circle cx="-19" cy="-3" r="4.5" fill="${OL}"/><circle cx="21" cy="-3" r="4.5" fill="${OL}"/><ellipse cx="0" cy="22" rx="18" ry="13" fill="${bel}" ${st(1.2)}/>` + S('M -6,14 Q 0,11 6,14 Q 4,20 0,21 Q -4,20 -6,14 Z', OL, 1) + S('M -9,28 l 2,7 l 3,-6 Z', '#fff', 1) + S('M 9,28 l -2,7 l -3,-6 Z', '#fff', 1) + L('M -30,-20 L -12,-14 M 30,-20 L 12,-14', OL, 2.8) + '</g>').join('')); // cabezas a los lados (cerbero, hidra)
  if (A.maneL) o.push(`<path d="M 0,-70 C 22,-76 34,-62 44,-58 C 62,-52 70,-34 68,-16 C 76,0 72,22 62,34 C 58,52 40,62 22,60 C 8,68 -8,68 -22,60 C -40,62 -58,52 -62,34 C -72,22 -76,0 -68,-16 C -70,-34 -62,-52 -44,-58 C -34,-62 -22,-76 0,-70 Z" fill="${lg('mn', lite(acc, .2), dark(acc, .25))}" ${st()}/>`); // melena de león (quimera)
  if (A.dome) o.push(S('M -42,-20 C -48,-84 -24,-120 0,-122 C 24,-120 48,-84 42,-20 Z', gF), E2(-16, -80, 7, 9, bel, 'opacity=".7"'), E2(14, -96, 5, 6, bel, 'opacity=".7"'), E2(20, -62, 6, 7, bel, 'opacity=".7"')); // manto del kraken
  if (ear) o.push(ear(-1), ear(1));
  if (A.crest) o.push([-18, -6, 6, 18].map(x => S(`M ${x - 7},-40 L ${x},-66 L ${x + 7},-40 Z`, acc, 1.2)).join('')); if (A.crestF) o.push(S('M -4,-44 C -14,-68 2,-82 14,-74 C 6,-70 6,-58 8,-44 Z', acc), S('M 4,-44 C 4,-64 18,-72 26,-62 C 18,-60 16,-52 16,-42 Z', fur2));
  if (A.uni) o.push(S('M -9,-42 L 0,-106 L 9,-42 Z', lg('un', '#fffbe0', '#f0c060')) + L('M -6,-60 L 5,-66 M -4,-76 L 4,-80 M -2,-90 L 2,-92', '#c8902a', 1.6)); // cuerno de unicornio
  /* cabeza */
  const HEAD = A.long ? 'M -44,-12 C -46,-44 -24,-52 0,-52 C 24,-52 46,-44 44,-12 C 46,10 40,38 24,46 C 8,52 -8,52 -24,46 C -40,38 -46,10 -44,-12 Z' : 'M -50,-2 C -52,-40 -28,-52 0,-52 C 28,-52 52,-40 50,-2 C 50,26 30,46 0,46 C -30,46 -50,26 -50,-2 Z', hc = clip('h', HEAD);
  if (furry && !A.spines) { const tf = k => S(`M ${k * 44},-4 L ${k * 62},2 L ${k * 50},9 L ${k * 62},18 L ${k * 47},22 L ${k * 54},32 L ${k * 36},32 Z`, A.cheeks || A.mask ? bel : gF, 1.5); o.push(tf(-1), tf(1)); }
  if (A.topEyes) o.push(`<circle cx="-24" cy="-40" r="19" fill="${gF}" ${st()}/><circle cx="24" cy="-40" r="19" fill="${gF}" ${st()}/>`);
  o.push(S(HEAD, gF), `<g ${hc}>${A.cheeks ? F('M -56,6 C -40,0 -22,10 0,30 C 22,10 40,0 56,6 L 56,56 L -56,56 Z', bel) : ''}${A.pface ? F('M 0,-30 C -40,-34 -44,20 -30,50 L 30,50 C 44,20 40,-34 0,-30 Z', bel) : ''}${A.discs ? `<circle cx="-22" cy="-2" r="24" fill="${bel}"/><circle cx="22" cy="-2" r="24" fill="${bel}"/>` : ''}
    ${A.mask ? F('M -56,-14 C -30,-24 -8,-10 0,-2 C 8,-10 30,-24 56,-14 L 56,12 C 34,16 12,14 0,10 C -12,14 -34,16 -56,12 Z', dk) + F('M -10,-52 L 0,-20 L 10,-52 Z', bel, 'opacity=".8"') : ''}${A.panda ? `<ellipse cx="-22" cy="0" rx="15" ry="19" fill="${fur2}" transform="rotate(18 -22 0)"/><ellipse cx="22" cy="0" rx="15" ry="19" fill="${fur2}" transform="rotate(-18 22 0)"/>` : ''}
    ${A.stripes ? L('M -8,-52 L -6,-34 M 0,-52 V -32 M 8,-52 L 6,-34 M -50,-6 L -36,-4 M -50,4 L -38,6 M 50,-6 L 36,-4 M 50,4 L 38,6', dk, 2.6) : ''}${A.patch ? E2(26, -8, 20, 22, fur2) : ''}<path d="M 20,-56 C 54,-30 52,20 14,52 L 60,52 L 60,-56 Z" fill="${OL}" opacity=".1"/><ellipse cx="-14" cy="-34" rx="20" ry="9" fill="#fff" opacity=".16" transform="rotate(-14 -14 -34)"/>${furry ? L('M -6,-50 l 2,8 M 2,-51 l 0,9 M 9,-50 l -2,8 M -40,-22 l 6,5 M -44,-10 l 7,3 M 40,-22 l -6,5 M 44,-10 l -7,3', dk, 1.2, 'opacity=".4"') : ''}${A.scales ? [[-30, -34], [-18, -40], [18, -40], [30, -34], [-36, -18], [36, -18], [0, -44]].map(q => `<path d="M ${q[0] - 4},${q[1]} q 4,-5 8,0 q -4,4 -8,0 Z" fill="${fur2}" opacity=".45"/>`).join('') : ''}${feath ? L('M -8,-48 q 4,5 8,0 q 4,5 8,0 M -30,-30 q 4,5 8,0 M 22,-30 q 4,5 8,0', mix(fur, fur2, .7), 1.2, 'opacity=".7"') : ''}</g>`);
  if (A.mane) o.push(S('M -18,-48 C -10,-74 18,-72 24,-50 C 14,-44 8,-32 4,-16 C -2,-30 -10,-42 -18,-48 Z', lg('mh', lite(acc, .25), acc)), S('M 34,-44 C 64,-36 72,4 62,48 C 56,26 50,10 44,0 C 46,-18 42,-34 34,-44 Z', lg('ms', lite(acc, .25), dark(acc, .15))), L('M 8,-62 C 4,-48 4,-36 4,-24 M 50,-26 C 58,-6 60,14 58,32', dark(acc, .3), 1.2, 'opacity=".6"')); // crin y flequillo de caballo
  if (A.dish) o.push([-30, -18, -6, 6, 18, 30].map(x => S(`M ${x - 8},-44 L ${x},-62 L ${x + 8},-44 Z`, dk, 1.2)).join(''), `<ellipse cx="0" cy="-50" rx="24" ry="8" fill="#bfeaff" ${st(1.4)}/><ellipse cx="-6" cy="-52" rx="9" ry="2.6" fill="#fff" opacity=".8"/>`); // plato de agua del kappa
  if (A.face === 'tengu') o.push(F('M -42,-14 C -30,-26 30,-26 42,-14 C 46,14 30,40 0,44 C -30,40 -46,14 -42,-14 Z', '#e0453a', 'opacity=".92"'));
  if (A.spots) o.push([[-30, -18, 7], [30, -22, 6], [0, -36, 5]].map(q => E2(q[0], q[1], q[2], q[2] * .8, acc)).join(''));
  /* ojos */
  const ey = A.topEyes ? -40 : A.face === 'snout' ? -14 : -3, ex = A.topEyes ? 24 : A.face === 'beak' ? 21 : 22, er = A.topEyes ? 9.5 : A.discs ? 12 : 10, happy = s.eyes === 'happy';
  const eye = (cx, k) => happy ? L(`M ${cx - 9},${ey + 3} Q ${cx},${ey - 9} ${cx + 9},${ey + 3}`, OL, 2.6) : `<ellipse cx="${cx}" cy="${ey}" rx="${er}" ry="${er * 1.12}" fill="#fff" ${st(1.4)}/><ellipse cx="${cx + k}" cy="${ey + 1}" rx="${er * .78}" ry="${er * .94}" fill="${lg('e' + (k > 0 ? 1 : 0), dark(E, .6), lite(E, .15))}"/><ellipse cx="${cx + k}" cy="${ey + 1.5}" rx="${er * .36}" ry="${A.scales ? er * .78 : er * .46}" fill="${dark(E, .85)}"/><circle cx="${cx - 2.5}" cy="${ey - 3.5}" r="${er * .3}" fill="#fff"/><circle cx="${cx + 3.5}" cy="${ey + 4.5}" r="${er * .13}" fill="#fff"/>` + L(`M ${cx - er},${ey - er * .5} Q ${cx},${ey - er * 1.5} ${cx + er},${ey - er * .5}`, OL, 2.6) + L(`M ${cx - er * .7},${ey + er * 1.1} Q ${cx},${ey + er * 1.4} ${cx + er * .7},${ey + er * 1.1}`, OL, 1, 'opacity=".4"') + L(`M ${cx + k * er},${ey - er * .5} l ${k * 4},-3`, OL, 1.6);
  o.push(eye(-ex, -1), eye(ex, 1)); if (A.dots) o.push(E2(-ex - 1, ey - 18, 6, 3.8, bel, `${st(1)}`), E2(ex + 1, ey - 18, 6, 3.8, bel, `${st(1)}`)); if (s.brows === 'angry') o.push(L(`M ${-ex - 10},${ey - 17} L ${-ex + 8},${ey - 11} M ${ex + 10},${ey - 17} L ${ex - 8},${ey - 11}`, OL, 2.8));
  if (!A.scales && !A.topEyes && s.blush !== false) o.push(E2(-34, 16, 8, 4.5, '#ff6f8f', 'opacity=".32"'), E2(34, 16, 8, 4.5, '#ff6f8f', 'opacity=".32"'));
  /* hocico, pico o morro */
  const open = s.mouth === 'open' || s.mouth === 'grin';
  if (A.face === 'muzzle') { o.push(`<ellipse cx="0" cy="22" rx="19" ry="14" fill="${A.cheeks || A.mask ? '#fff' : bel}" ${A.cheeks ? '' : st(1.2)}/>`, S('M -6,12 Q 0,9 6,12 Q 4,19 0,20 Q -4,19 -6,12 Z', s.animal === 'conejo' || s.animal === 'raton' ? '#ff8aa8' : OL, 1.1), L('M 0,20 V 25 M 0,25 Q -6,31 -11,26 M 0,25 Q 6,31 11,26', OL, 1.6), `<ellipse cx="-2" cy="12.6" rx="2.2" ry="1.2" fill="#fff" opacity=".7"/>`, L('M -14,30 q 2,3 5,3 M 14,30 q -2,3 -5,3', mix(bel, OL, .3), 1, 'opacity=".6"'));
    if (open || A.tongue) o.push(S('M -5,28 Q 0,27 5,28 Q 5,38 0,39 Q -5,38 -5,28 Z', '#ff7a94', 1.2)); if (A.teeth) o.push(S('M -3.5,26 h 7 v 6 h -7 Z', '#fff', 1.1), L('M 0,26 v 6', OL, .8)); if (A.fangs) o.push(S('M -9,27 l 2,7 l 2,-6 Z', '#fff', 1), S('M 9,27 l -2,7 l -2,-6 Z', '#fff', 1));
    if (A.whisk) o.push(L('M -20,20 L -40,16 M -20,24 L -40,26 M 20,20 L 40,16 M 20,24 L 40,26', OL, 1, 'opacity=".55"')); }
  else if (A.face === 'horse') o.push(`<ellipse cx="0" cy="27" rx="25" ry="19" fill="${bel}" ${st(1.3)}/>`, E2(-9, 24, 3, 4.2, OL, 'opacity=".75"'), E2(9, 24, 3, 4.2, OL, 'opacity=".75"'), L(open ? 'M -9,36 Q 0,43 9,36' : 'M -7,36 Q 0,40 7,36', OL, 1.5)) // morro de caballo
  else if (A.face === 'tengu') o.push(S('M -7,8 C 12,2 40,10 52,22 C 36,28 12,26 -7,20 Z', lg('tn', '#ff7a6a', '#c8241a')), L('M -12,32 Q 0,36 12,32', OL, 1.6)) // cara roja y nariz larga del tengu
  else if (A.face === 'beak') o.push(S('M -9,10 Q 0,5 9,10 Q 6,24 0,28 Q -6,24 -9,10 Z', lg('bk', '#ffd24a', '#f08a1c')), L('M -8,14 Q 0,18 8,14', dark('#f08a1c', .3), 1.2));
  else if (A.face === 'frog') o.push(L('M -30,14 Q 0,34 30,14', OL, 2.4), L('M -30,14 q -3,-3 -1,-6 M 30,14 q 3,-3 1,-6', OL, 1.8), open ? S('M -14,22 Q 0,30 14,22 Q 8,40 0,40 Q -8,40 -14,22 Z', '#ff7a94', 1.3) : '', `<circle cx="-5" cy="6" r="1.4" fill="${OL}"/><circle cx="5" cy="6" r="1.4" fill="${OL}"/>`);
  else { const w = A.long ? 30 : A.face === 'snoutS' ? 20 : 25; o.push(S(`M ${-w},6 C ${-w - 4},-6 ${-w * .5},-10 0,-10 C ${w * .5},-10 ${w + 4},-6 ${w},6 C ${w + 2},30 ${w * .6},44 0,44 C ${-w * .6},44 ${-w - 2},30 ${-w},6 Z`, lg('sn', lite(fur, .2), fur)), `<ellipse cx="-8" cy="2" rx="2.6" ry="3.4" fill="${OL}"/><ellipse cx="8" cy="2" rx="2.6" ry="3.4" fill="${OL}"/>`, L(`M ${-w + 3},22 Q 0,36 ${w - 3},22`, OL, 2));
    if (A.teeth2) o.push([-18, -11, -4, 4, 11, 18].map(x => S(`M ${x - 3},${24 + (4 - Math.abs(x) / 5)} l 3,7 l 3,-7 Z`, '#fff', 1)).join('')); if (A.fangs) o.push(S('M -14,27 l 3,8 l 3,-7 Z', '#fff', 1), S('M 14,27 l -3,8 l -3,-7 Z', '#fff', 1)); if (open) o.push(S('M -8,32 Q 0,30 8,32 Q 6,41 0,41 Q -6,41 -8,32 Z', '#ff7a94', 1.2)); }
  /* accesorio de cabeza: apoyado sobre el cráneo (y≈-52), bajo las orejas puntiagudas y sin tapar los ojos */
  const hd = s.head, fy = A.face === 'snout' ? -34 : A.topEyes ? -8 : -27, upEars = ['point', 'long', 'tuft', 'horn'].includes(A.ears), reEar = () => { if (ear && upEars) o.push(ear(-1), ear(1)); };
  if (hd === 'tiara' || hd === 'crown') { const g = mt('cr', '#f2c040'); o.push(`<g transform="rotate(-7 0 -50)">` + S('M -19,-45 Q 0,-54 19,-45 L 23,-66 L 11,-57 L 0,-73 L -11,-57 L -23,-66 Z', g, 1.3) + S('M -19,-45 Q 0,-54 19,-45 L 19.6,-50 Q 0,-59 -19.6,-50 Z', mt('cr2', '#e8a820'), 1) + [[-23, -66], [0, -73], [23, -66]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="2.6" fill="#fff6c0" ${st(.9)}/>`).join('') + S('M 0,-63 l 3.6,5 l -3.6,5 l -3.6,-5 Z', acc, 1) + F('M 0,-61.5 l 1.8,3.5 l -1.8,1 Z', '#fff', 'opacity=".8"') + L('M -14,-49 q 5,-4 10,-4', '#fff', 1.2, 'opacity=".7"') + '</g>'); }
  if (hd === 'band') { const bd = `M -47,${fy + 4} Q 0,${fy - 13} 47,${fy + 4}`, g = lg('bnd', lite(acc, .15), dark(acc, .25)); o.push(S(`M 44,${fy + 1} C 62,${fy - 6} 76,${fy + 6} 90,${fy - 2} C 82,${fy + 12} 64,${fy + 10} 48,${fy + 8} Z`, g, 1.2), S(`M 45,${fy + 5} C 60,${fy + 12} 68,${fy + 26} 82,${fy + 26} C 68,${fy + 34} 54,${fy + 22} 44,${fy + 11} Z`, dark(acc, .28), 1.2),
    L(bd, OL, 11), `<path d="${bd}" fill="none" stroke="${g}" stroke-width="8.2"/>`, L(`M -44,${fy + 1} Q 0,${fy - 16} 44,${fy + 1}`, lite(acc, .5), 1.3, 'opacity=".55"'), S(`M -12,${fy - 13} h 24 v 10 h -24 Z`, mt('plt', '#c8ccd8'), 1.1), `<circle cx="-9" cy="${fy - 8}" r="1" fill="${OL}"/><circle cx="9" cy="${fy - 8}" r="1" fill="${OL}"/>`, `<ellipse cx="46" cy="${fy + 5}" rx="4.6" ry="5.6" fill="${dark(acc, .12)}" ${st(1.1)}/>`); reEar(); }
  if (hd === 'visor') { const vy = fy - 3, vs = `M -40,${vy + 6} Q 0,${vy - 12} 40,${vy + 6} L 38,${vy + 15} Q 0,${vy - 1} -38,${vy + 15} Z`; defs.push(`<linearGradient id="${u}vz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8fbff"/><stop offset=".5" stop-color="#3af0ff"/><stop offset="1" stop-color="#1a7ad0"/></linearGradient>`);
    o.push(L(`M -49,${vy + 9} Q 0,${vy - 12} 49,${vy + 9}`, OL, 7.4), L(`M -49,${vy + 9} Q 0,${vy - 12} 49,${vy + 9}`, '#1c1a3a', 4.6), S(vs, `url(#${u}vz)`, 1.3), L(`M -30,${vy + 5} Q -14,${vy - 3} 0,${vy - 3}`, '#fff', 1.6, 'opacity=".8"'), `<path d="${vs}" fill="#3af0ff" opacity=".25" transform="translate(0,1) scale(1.06)"/>`, [-1, 1].map(k => `<rect x="${k * 46 - 4}" y="${vy + 3}" width="8" height="11" rx="2.5" fill="#2c2a50" ${st(1.1)}/><circle cx="${k * 46}" cy="${vy + 8.5}" r="2" fill="${acc}"/>`).join('')); reEar(); }
  if (hd === 'strawhat') { const cr = 'M -37,-41 C -39,-72 39,-72 37,-41 C 18,-35 -18,-35 -37,-41 Z', br = 'M -78,-33 C -46,-52 46,-52 78,-33 C 54,-19 -54,-19 -78,-33 Z';
    o.push(`<g transform="rotate(-5 0 -40)">` + S(br, lg('sw1', '#ffe9a8', '#dba850')) + `<g ${clip('swb', br)}>${L('M -64,-33 C -38,-45 38,-45 64,-33 M -50,-28 C -28,-38 28,-38 50,-28 M -70,-36 C -40,-50 40,-50 70,-36', '#b8842e', .9, 'opacity=".5"')}${[-60, -40, -20, 0, 20, 40, 60].map(x => L(`M ${x},-50 l ${x * .12},30`, '#b8842e', .7, 'opacity=".3"')).join('')}</g>`
      + S(cr, lg('sw2', '#fff0b8', '#e0b058')) + `<g ${clip('swc', cr)}>${L('M -34,-52 Q 0,-62 34,-52 M -30,-60 Q 0,-70 30,-60', '#b8842e', .9, 'opacity=".5"')}<path d="M 10,-74 C 34,-64 38,-50 36,-38 L 44,-38 L 44,-74 Z" fill="${OL}" opacity=".12"/></g>`
      + S('M -37,-43 C -18,-37 18,-37 37,-43 L 36.4,-51 C 18,-45 -18,-45 -36.4,-51 Z', acc, 1.2) + S('M 28,-48 l 15,5 l -5,-8 l 7,-6 Z', acc, 1.1) + L('M -30,-46 C -16,-42 0,-41 12,-42', lite(acc, .5), 1.2, 'opacity=".6"') + '</g>'); reEar(); }
  if (hd === 'tophat') { const cy2 = 'M -20,-49 C -21,-62 -23,-78 -25,-88 Q 0,-96 25,-88 C 23,-78 21,-62 20,-49 Q 0,-43 -20,-49 Z', g = lg('th', '#4a4468', '#17142c'); o.push(`<g transform="rotate(-8 0 -50)">` + S('M -34,-49 C -30,-58 30,-58 34,-49 C 30,-40 -30,-40 -34,-49 Z', g, 1.3) + S(cy2, g, 1.3) + `<g ${clip('thc', cy2)}><path d="M -22,-58 Q 0,-52 22,-58 L 22,-66 Q 0,-60 -22,-66 Z" fill="${acc}"/>${L('M -16,-84 C -14,-74 -13,-64 -13,-54', '#fff', 2.4, 'opacity=".3"')}</g>` + `<ellipse cx="0" cy="-89" rx="25" ry="5.5" fill="#5a5480" ${st(1.2)}/></g>`); }
  if (hd === 'pirate') { const ph = 'M -50,-38 C -44,-74 -18,-84 0,-70 C 18,-84 44,-74 50,-38 C 30,-50 -30,-50 -50,-38 Z'; o.push(S(ph, lg('pr', '#3a3550', '#14122a'), 1.3), L('M -46,-41 C -28,-52 28,-52 46,-41', '#f2c040', 2.4), `<circle cx="0" cy="-60" r="6.5" fill="#fffaf0" ${st(1)}/><circle cx="-2.4" cy="-61" r="1.5" fill="${OL}"/><circle cx="2.4" cy="-61" r="1.5" fill="${OL}"/>`, L('M -9,-52 L 9,-66 M 9,-52 L -9,-66', '#fffaf0', 2), S('M 30,-70 C 40,-92 58,-96 66,-84 C 54,-84 46,-76 42,-62 Z', acc, 1.1)); reEar(); }
  if (hd === 'santa') o.push(S('M -36,-42 C -34,-80 -4,-102 26,-90 C 46,-82 56,-64 60,-44 C 50,-54 42,-58 36,-42 C 14,-52 -14,-52 -36,-42 Z', lg('sna', '#f25252', '#b0182c'), 1.3), S('M -42,-38 C -22,-54 22,-54 42,-38 C 44,-31 43,-27 39,-25 C 16,-36 -16,-36 -39,-25 C -43,-27 -44,-31 -42,-38 Z', lg('snb', '#ffffff', '#dfe6f4'), 1.3), `<circle cx="61" cy="-40" r="8" fill="#fff" ${st(1.3)}/>`);
  if (hd === 'wizard') { const cn = 'M -34,-44 C -26,-84 -8,-116 22,-126 C 12,-108 24,-90 34,-44 C 14,-36 -14,-36 -34,-44 Z', c0 = '#4f36b4'; o.push(S('M -66,-38 C -36,-58 36,-58 66,-38 C 46,-27 -46,-27 -66,-38 Z', dark(c0, .3), 1.3), S(cn, lg('wz', lite(c0, .15), dark(c0, .25)), 1.3), `<g ${clip('wzc', cn)}>${L('M -20,-58 C -12,-86 -2,-104 14,-118', lite(c0, .5), 3, 'opacity=".45"')}<path d="M 10,-128 C 22,-96 26,-70 38,-44 L 50,-44 L 34,-128 Z" fill="${OL}" opacity=".18"/></g>`, S('M -34,-46 C -14,-38 14,-38 34,-46 L 32,-55 C 14,-47 -14,-47 -32,-55 Z', acc, 1.2), [[4, -84, 6], [-10, -66, 4], [14, -62, 3.4]].map(q => F(`M ${q[0]},${q[1] - q[2]} Q ${q[0]},${q[1]} ${q[0] + q[2]},${q[1]} Q ${q[0]},${q[1]} ${q[0]},${q[1] + q[2]} Q ${q[0]},${q[1]} ${q[0] - q[2]},${q[1]} Q ${q[0]},${q[1]} ${q[0]},${q[1] - q[2]} Z`, '#fff6a8')).join('')); reEar(); }
  if (hd === 'phones') { o.push(L('M -50,-4 C -58,-54 -26,-70 0,-70 C 26,-70 58,-54 50,-4', OL, 7.6), L('M -50,-4 C -58,-54 -26,-70 0,-70 C 26,-70 58,-54 50,-4', '#2c2a50', 4.6), L('M -24,-64 Q 0,-74 24,-64', '#3af0ff', 1.6)); reEar(); o.push([-1, 1].map(k => `<ellipse cx="${k * 52}" cy="4" rx="9.5" ry="15" fill="${mt('ph' + (k > 0 ? 1 : 0), '#3a3860')}" ${st()}/><ellipse cx="${k * 48}" cy="4" rx="5" ry="12.5" fill="#17142c" ${st(1.1)}/><circle cx="${k * 56}" cy="4" r="3.4" fill="${acc}" ${st(1)}/>`).join('')); }
  if (hd === 'shades') { const lz = k => `M ${k * ex - 12},${ey - 7} h 24 q 2,0 2,3 q 0,13 -12,13 h -4 q -12,0 -12,-13 q 0,-3 2,-3 Z`; defs.push(`<linearGradient id="${u}sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4670"/><stop offset=".5" stop-color="#17142c"/><stop offset="1" stop-color="${acc}"/></linearGradient>`);
    o.push(L(`M ${-ex + 12},${ey - 4} Q 0,${ey - 8} ${ex - 12},${ey - 4} M ${-ex - 13},${ey - 4} L -50,${ey - 8} M ${ex + 13},${ey - 4} L 50,${ey - 8}`, OL, 2.6), S(lz(-1), `url(#${u}sg)`, 1.3), S(lz(1), `url(#${u}sg)`, 1.3), L(`M ${-ex - 7},${ey - 3} l 6,7 M ${ex - 7},${ey - 3} l 6,7`, '#fff', 1.8, 'opacity=".55"')); }
  if (hd === 'flowercrown') { const P = [[-40, fy + 2], [-28, fy - 6], [-14, fy - 11], [0, fy - 13], [14, fy - 11], [28, fy - 6], [40, fy + 2]]; o.push(L(`M -46,${fy + 6} Q 0,${fy - 18} 46,${fy + 6}`, '#3f9a4a', 3.4), P.map((q, i) => [0, 72, 144, 216, 288].map(a => `<ellipse cx="${q[0]}" cy="${q[1] - 4.6}" rx="3" ry="4.8" fill="${['#ff7a9a', acc, '#ffffff', '#c58aff'][i % 4]}" stroke="${OL}" stroke-width=".6" transform="rotate(${a + i * 25} ${q[0]} ${q[1]})"/>`).join('') + `<circle cx="${q[0]}" cy="${q[1]}" r="2.3" fill="#ffd24a" stroke="${OL}" stroke-width=".6"/>`).join(''), [[-34, fy - 2], [34, fy - 2]].map(q => F(`M ${q[0]},${q[1]} q 6,-8 12,-2 q -6,4 -12,2 Z`, '#5ac84a')).join('')); reEar(); }
  if (hd === 'cap') { const dm = 'M -40,-36 C -42,-70 40,-72 40,-36 C 20,-42 -20,-42 -40,-36 Z'; o.push(`<g transform="rotate(-6 0 -40)">` + S('M 20,-40 C 44,-46 70,-40 78,-30 C 60,-28 40,-30 26,-33 Z', dark(acc, .2), 1.2) + S(dm, lg('cpp', lite(acc, .2), dark(acc, .15)), 1.3) + L('M 0,-64 V -41 M -22,-58 C -18,-50 -16,-46 -16,-40 M 22,-58 C 18,-50 16,-46 16,-40', dark(acc, .45), 1, 'opacity=".6"') + `<circle cx="0" cy="-65" r="3" fill="${dark(acc, .25)}" ${st(1)}/><circle cx="0" cy="-50" r="6" fill="#fff" ${st(1)}/></g>`); reEar(); }
  if (hd === 'snorkel') { const mk = `M ${-ex - 15},${ey - 12} h ${ex * 2 + 30} q 6,0 6,6 v 10 q 0,10 -10,10 h ${-ex * 2 - 22} q -10,0 -10,-10 v -10 q 0,-6 6,-6 Z`; o.push(L(`M ${-ex - 20},${ey} H -50 M ${ex + 20},${ey} H 50`, OL, 5), S(mk, acc, 1.3), `<path d="${mk}" fill="#bff4ff" opacity=".55" transform="translate(0,${ey + 1}) scale(.86,.74) translate(0,${-ey - 1})"/>`, L(`M ${-ex - 6},${ey - 5} l 7,7`, '#fff', 2, 'opacity=".7"'), L(`M 46,${ey + 20} C 62,${ey + 16} 60,${ey - 20} 58,${ey - 56}`, OL, 8), L(`M 46,${ey + 20} C 62,${ey + 16} 60,${ey - 20} 58,${ey - 56}`, '#ffd24a', 5), `<rect x="53" y="${ey - 64}" width="10" height="9" rx="2" fill="#ff5f6a" ${st(1.1)}/>`); }
  if (hd === 'sailor') o.push(`<g transform="rotate(-7 0 -46)">` + S('M -30,-46 C -36,-64 36,-64 30,-46 C 16,-41 -16,-41 -30,-46 Z', '#ffffff', 1.3) + S('M -30,-46 C -16,-41 16,-41 30,-46 L 29,-53 C 16,-48 -16,-48 -29,-53 Z', acc, 1.2) + S('M 16,-50 l 12,10 l 2,-12 Z', acc, 1.1) + L('M -20,-58 Q 0,-63 20,-58', '#c8d0e8', 1.2) + '</g>');
  if (hd === 'mortar') o.push(`<g transform="rotate(-6 0 -46)">` + S('M -24,-44 C -24,-56 24,-56 24,-44 C 12,-40 -12,-40 -24,-44 Z', '#2a2540', 1.3) + S('M -42,-58 L 0,-70 L 42,-58 L 0,-46 Z', lg('mb', '#4a4468', '#17142c'), 1.3) + L('M 0,-58 L 34,-54 V -36', acc, 2) + S('M 31,-36 h 6 l 2,12 h -10 Z', acc, 1) + `<circle cx="0" cy="-58" r="2.6" fill="${acc}" ${st(.9)}/></g>`);
  if (hd === 'bow') o.push(`<g transform="translate(28,-42) rotate(24)">` + S('M 0,0 L -17,-11 C -20,-5 -20,6 -16,11 Z', acc, 1.2) + S('M 0,0 L 17,-11 C 20,-5 20,6 16,11 Z', acc, 1.2) + L('M -4,-1 L -12,-5 M -4,2 L -12,6 M 4,-1 L 12,-5 M 4,2 L 12,6', dark(acc, .45), 1) + `<rect x="-4" y="-5" width="8" height="10" rx="2.6" fill="${lite(acc, .3)}" ${st(1.1)}/></g>`);
  return `<defs>${defs.join('')}</defs><g transform="rotate(${s.tilt || 0})">${o.join('')}</g>`;
}
/* ---------- Salchicha: ficha con forma de comida, mismo trazo y ojos que los personajes ---------- */
function drawSausage(s) {
  const u = 's' + (++UID), OL = s.ink || '#2b1b3d', c1 = s.c1 || '#d8582e', mus = s.c2 || '#ffd23a', E = s.eye || '#3a1a0c', SW = 1.8, defs = [], o = [];
  const st = (w = SW) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, S = (d, f, w = SW, x = '') => `<path d="${d}" fill="${f}" ${st(w)} ${x}/>`, L = (d, c, w = 1.4, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  defs.push(`<linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${lite(c1, .28)}"/><stop offset=".45" stop-color="${c1}"/><stop offset="1" stop-color="${dark(c1, .38)}"/></linearGradient>`);
  const BODY = 'M -46,-36 C -46,-62 -26,-84 0,-84 C 26,-84 46,-62 46,-36 L 46,140 C 46,166 26,188 0,188 C -26,188 -46,166 -46,140 Z';
  defs.push(`<clipPath id="${u}c"><path d="${BODY}"/></clipPath>`);
  o.push(L('M -14,-98 c -8,-10 8,-16 0,-28 M 4,-100 c -8,-10 8,-16 0,-30 M 22,-96 c -8,-10 8,-14 0,-24', '#ffffff', 3, 'opacity=".45"')); // vapor: recién asada
  o.push(S('M -6,-82 C -10,-96 10,-96 6,-82 Z', dark(c1, .25), 1.4), S('M -6,186 C -10,200 10,200 6,186 Z', dark(c1, .25), 1.4)); // puntas atadas
  const arm = (d, hx, hy) => L(d, OL, 15) + L(d, c1, 11) + `<circle cx="${hx}" cy="${hy}" r="8" fill="${lite(c1, .15)}" ${st(1.4)}/>`;
  o.push(arm('M -42,40 Q -64,58 -60,86', -60, 88));
  o.push(S(BODY, `url(#${u}b)`, 2), `<g clip-path="url(#${u}c)">` + [62, 98, 134].map(y => L(`M -50,${y + 14} L 50,${y - 14}`, dark(c1, .55), 8, 'opacity=".5"')).join('') + L('M 30,-60 C 44,-20 44,100 32,170', OL, 10, 'opacity=".12"') + '</g>');
  o.push(L('M -30,-44 C -38,0 -38,80 -30,132', '#ffffff', 6, 'opacity=".38"'), L('M -27,-60 q 6,-10 16,-14', '#ffffff', 4, 'opacity=".5"'));
  o.push(L('M -40,72 C -26,52 -14,98 2,80 C 16,64 26,102 40,86', OL, 11), L('M -40,72 C -26,52 -14,98 2,80 C 16,64 26,102 40,86', mus, 7), L('M -36,68 C -26,58 -18,80 -8,78', '#fff6b0', 2, 'opacity=".7"')); // mostaza
  o.push(arm(s.armR === 'down' ? 'M 42,40 Q 64,58 60,86' : 'M 42,26 Q 66,10 70,-14', s.armR === 'down' ? 60 : 70, s.armR === 'down' ? 88 : -16));
  const eye = (cx, k) => `<ellipse cx="${cx}" cy="-16" rx="10.5" ry="12.5" fill="#fff" ${st(1.5)}/><ellipse cx="${cx + k}" cy="-14.5" rx="8" ry="10" fill="${E}"/><circle cx="${cx - 2.5}" cy="-20" r="3.6" fill="#fff"/><circle cx="${cx + 3.5}" cy="-10" r="1.6" fill="#fff"/>`;
  o.push(eye(-18, -1), eye(18, 1), `<ellipse cx="-32" cy="6" rx="8" ry="4.5" fill="#ff6f8f" opacity=".45"/><ellipse cx="32" cy="6" rx="8" ry="4.5" fill="#ff6f8f" opacity=".45"/>`);
  o.push(S('M -11,4 Q 0,10 11,4 Q 9,22 0,22 Q -9,22 -11,4 Z', '#7a1a2a', 1.5), `<path d="M -6,15 Q 0,11 6,15 Q 4,21 0,21 Q -4,21 -6,15 Z" fill="#ff7a94"/>`);
  return `<defs>${defs.join('')}</defs><g transform="rotate(${s.tilt || 0})">${o.join('')}</g>`;
}
G.CHIBI = { ANIMALS, draw, mix, lite, dark, topOf };
})(typeof window !== 'undefined' ? window : globalThis);
