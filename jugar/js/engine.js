/* ISEKARD · Motor de reglas (estado puro y clonable) + IA */
(function (G) {
'use strict';
const DB = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : G.DB;
const { BYID, LOCBYID, LOCATIONS, CARDS } = DB;

const MAXHAND = 7;
function rnd(st) { // mulberry32 dentro del estado (clonable)
  st.seed = (st.seed + 0x6D2B79F5) | 0; let t = st.seed;
  t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const pick = (st, a) => a.length ? a[Math.floor(rnd(st) * a.length)] : null;
function shuffle(st, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(st) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const D = c => BYID[c.id];

function mkCard(st, id, owner) { return { uid: ++st.uidc, id, owner, loc: -1, buff: 0, costMod: 0, revealed: false, pow: 0, base: BYID[id].power, turn: 0 }; }

function newGame(deck0, deck1, seed) {
  const st = { seed: seed || (Math.random() * 2 ** 31) | 0, uidc: 0, turn: 0, maxTurn: 6, energy: [0, 0], bonus: [0, 0],
    hands: [[], []], decks: [[], []], board: [[[], []], [[], []], [[], []]], played: [], log: [], destroyedPow: 0, discarded: [[], []], revc: 0, stake: 1, pend: 0, snapped: [false, false], over: false, retreat: -1 };
  const locs = shuffle(st, LOCATIONS.slice()).slice(0, 3);
  st.locs = locs.map(l => ({ id: l.id, revealed: false }));
  [deck0, deck1].forEach((d, s) => { st.decks[s] = shuffle(st, d.map(id => mkCard(st, id, s))); for (let i = 0; i < 3; i++) draw(st, s); });
  return st;
}
/* ---------- MODOS DE JUEGO CON REGLAS PROPIAS (st.md) ----------
   Se llama justo después de newGame y antes del primer startTurn:
   - tormenta: pocos turnos, energía al azar (la misma para los dos), se roban 2 cartas por turno y no hay OMEN
   - santuario: carrera de puntos. Al acabar cada turno, cada ubicación da 1 punto a quien la va ganando y el altar da 3; el altar cambia de sitio cada turno y cada OMEN le suma 1
   - triple: las tres ubicaciones son la misma y se ven desde el turno 1
   - arena: cada jugador lleva un guardián con un poder que actúa solo */
const GUARDIANES = ['dragon', 'hada', 'golem', 'zorro', 'capitana', 'bruja'];
const TRIPLE_NO = ['none', 'no_play', 'late_lock', 'turn7', 'void', 'swap3', 'energy']; // ubicaciones que repetidas tres veces no funcionan o no hacen nada
const triplePool = () => LOCATIONS.filter(l => !TRIPLE_NO.includes(l.fx));
function setMode(st, md) { if (!md || !md.k) return st; st.md = md.k; const num = (v, d, lo, hi) => (isFinite(+v) && +v >= lo && +v <= hi ? Math.round(+v) : d);
  const sinFx = fx => { const used = st.locs.map(l => l.id); st.locs.forEach((l, i) => { if (fx.includes(LOCBYID[l.id].fx)) { const o = pick(st, LOCATIONS.filter(x => !fx.includes(x.fx) && !used.includes(x.id))); if (o) { used.push(o.id); st.locs[i] = { id: o.id, revealed: false }; } } }); };
  if (st.md === 'tormenta') { st.maxTurn = num(md.turnos, 3, 3, 5); st.noSnap = true; st.xdraw = 1; sinFx(['turn7', 'late_lock']); st.ene = Array.from({ length: st.maxTurn }, (_, i) => 3 + 2 * i + Math.floor(rnd(st) * 3)); draw(st, 0); draw(st, 1); }
  else if (st.md === 'santuario') { st.maxTurn = num(md.turnos, 8, 5, 10); st.meta = num(md.puntos, 14, 6, 40); st.pts = [0, 0]; st.altar = -1; st.altarV = 3; sinFx(['turn7', 'late_lock']); }
  else if (st.md === 'triple') { const L0 = triplePool(), lo = L0.find(l => l.id === md.loc) || pick(st, L0); if (lo) st.locs = [0, 1, 2].map(() => ({ id: lo.id, revealed: false })); }
  else if (st.md === 'arena') st.gua = [0, 1].map(s => (md.gua && GUARDIANES.includes(md.gua[s]) ? md.gua[s] : pick(st, GUARDIANES)));
  return st; }
// poderes de los guardianes: unos actúan al empezar el turno y otros al terminarlo. st.gfx apunta lo que ha pasado para que la pantalla lo enseñe
function guardStart(st) { st.gfx = []; if (!st.gua) return; for (let s = 0; s < 2; s++) { const g = st.gua[s], T = st.turn;
  if (g === 'dragon' && T >= 5) { st.energy[s] += 1; st.gfx.push({ s, g }); }
  if (g === 'hada' && (T === 2 || T === 4) && st.decks[s].length && st.hands[s].length < MAXHAND) { draw(st, s); st.gfx.push({ s, g }); }
  if (g === 'zorro' && (T === 2 || T === 4)) { const h = shuffle(st, st.hands[s].filter(c => costOf(st, c) > 0)).slice(0, 2); h.forEach(x => x.costMod -= 1); if (h.length) st.gfx.push({ s, g, u: h[0].uid }); }
  if (g === 'capitana' && T === 5) { const o = [0, 1, 2].filter(l => st.board[l][s].length < cap(st, l)); if (o.length) { const gap = l => locPower(st, l, s) - locPower(st, l, 1 - s), l = o.reduce((a, b) => (gap(b) < gap(a) ? b : a)), t = summon(st, s, l, 4); if (t) st.gfx.push({ s, g, u: t.uid }); } } } }
function guardEnd(st) { if (!st.gua) return; st.gfx = []; const vis = s => allCards(st).filter(c => c.owner === s && c.revealed); for (let s = 0; s < 2; s++) { const g = st.gua[s];
  if (g === 'golem' && st.turn % 2 === 0) { const m = vis(s); if (m.length) { const x = m.reduce((a, b) => (b.pow < a.pow ? b : a)); x.buff += 1; st.gfx.push({ s, g, u: x.uid }); } }
  if (g === 'bruja' && (st.turn === 3 || st.turn === 5)) { const f = vis(1 - s); if (f.length) { const x = f.reduce((a, b) => (b.pow > a.pow ? b : a)); x.buff -= 2; st.gfx.push({ s, g, u: x.uid }); } } } recompute(st); }
// duelo del altar: reparto de puntos al final del turno. st.gan = [ubicación, bando, puntos]
function scoreTurn(st) { if (!st.pts) return; st.gan = []; for (let l = 0; l < 3; l++) { if (!st.locs[l].revealed) continue; const w = locWinner(st, l); if (w < 0) continue; const v = l === st.altar ? st.altarV : 1; st.pts[w] += v; st.gan.push([l, w, v]); } }
const isOver = st => st.turn >= st.maxTurn || !!(st.pts && Math.max(st.pts[0], st.pts[1]) >= st.meta && st.pts[0] !== st.pts[1]);
function draw(st, s, n = 1) { for (let i = 0; i < n; i++) { if (!st.decks[s].length || st.hands[s].length >= MAXHAND) return; st.hands[s].push(st.decks[s].shift()); } }
const L = (st, l) => LOCBYID[st.locs[l].id];
const fxOn = (st, l, fx) => st.locs[l].revealed && L(st, l).fx === fx;
function cap(st, l) { if (fxOn(st, l, 'cap2')) return 2; if (fxOn(st, l, 'cap3')) return 3; return 4; }
function costOf(st, c, l) { let k = D(c).cost + c.costMod; if (l != null && l >= 0 && fxOn(st, l, 'cheap')) k -= 1; return Math.max(0, k); }
function allCards(st) { const r = []; st.board.forEach(lo => lo.forEach(side => side.forEach(c => r.push(c)))); return r; }
function locked(st, s, l) {
  if (st.locs[l].sealed || fxOn(st, l, 'no_play') || (fxOn(st, l, 'late_lock') && st.turn > 4)) return true;
  return st.board[l][1 - s].some(c => c.revealed && D(c).ab === 'o_lock');
}
function canPlay(st, s, c, l) {
  if (st.over) return false;
  if (costOf(st, c, l) > st.energy[s]) return false;
  if (st.board[l][s].length >= cap(st, l)) return false;
  if (locked(st, s, l)) return false;
  return true;
}
function play(st, s, uid, l) {
  const i = st.hands[s].findIndex(c => c.uid === uid); if (i < 0) return false;
  const c = st.hands[s][i]; if (!canPlay(st, s, c, l)) return false;
  st.energy[s] -= costOf(st, c, l); c.paid = costOf(st, c, l);
  st.hands[s].splice(i, 1); c.loc = l; c.turn = st.turn; c.revealed = false;
  st.board[l][s].push(c); st.played.push({ uid, s, l });
  return true;
}
function unplay(st, s, uid) { // deshacer una carta no revelada
  for (let l = 0; l < 3; l++) { const a = st.board[l][s]; const i = a.findIndex(c => c.uid === uid && !c.revealed);
    if (i >= 0) { const c = a.splice(i, 1)[0]; st.energy[s] += c.paid || 0; c.loc = -1; st.hands[s].push(c); st.played = st.played.filter(p => p.uid !== uid); return true; } }
  return false;
}
// Acróbata del Viento: una vez por partida su dueño la mueve a otra ubicación y gana +n
function canMoveCard(st, s, c, k) { return !!(c && !st.over && c.owner === s && c.revealed && c.loc >= 0 && !c.moved && D(c).ab === 'm_acrobat' && k >= 0 && k < 3 && k !== c.loc && st.board[k][s].length < cap(st, k)); }
function moveCard(st, s, uid, k) { const c = findCard(st, uid); if (!canMoveCard(st, s, c, k)) return false; const a = st.board[c.loc][s]; a.splice(a.indexOf(c), 1); c.loc = k; c.moved = true; c.buff += D(c).n; st.board[k][s].push(c); log(st, { k: 'move', id: c.id }); log(st, { k: 'acro', uid: c.uid, l: k }); recompute(st); return true; }
function findCard(st, uid) { for (const c of allCards(st)) if (c.uid === uid) return c; return null; }

/* ---------- Recalcular poder (efectos continuos) ---------- */
function recompute(st) {
  const cards = allCards(st);
  for (const c of cards) c.pow = c.revealed ? c.base + c.buff : 0;
  // Supresor Arcano: anula los efectos Continuos del rival en su ubicación
  const sup = [0, 1, 2].map(l => [0, 1].map(s => st.board[l][1 - s].some(x => x.revealed && D(x).ab === 'o_suppress')));
  for (let l = 0; l < 3; l++) for (let s = 0; s < 2; s++) for (const c of st.board[l][s]) {
    if (!c.revealed) continue;
    const d = D(c), n = d.n, mine = st.board[l][s].filter(x => x.revealed), foe = st.board[l][1 - s].filter(x => x.revealed);
    if (sup[l][s] && (d.ab.startsWith('o_') || (d.fn && d.fn.continuo))) continue;
    if (d.fn) userFn(st, c, 'continuo');
    switch (d.ab) {
      case 'o_here': mine.forEach(x => { if (x !== c) x.pow += n; }); break;
      case 'o_other': for (let k = 0; k < 3; k++) if (k !== l) st.board[k][s].forEach(x => { if (x.revealed) x.pow += n; }); break;
      case 'o_enemy_here': foe.forEach(x => x.pow -= n); break;
      case 'o_per_ally': c.pow += n * (mine.length - 1); break;
      case 'o_per_hand': c.pow += n * st.hands[s].length; break;
      case 'o_alone': if (mine.length === 1) c.pow += n; break;
      case 'o_full': if (mine.length >= cap(st, l)) c.pow += n; break; // solo cuentan las cartas ya reveladas
      case 'o_cheap': cards.forEach(x => { if (x.owner === s && x.revealed && D(x).cost >= 1 && D(x).cost <= 2) x.pow += n; }); break;
      case 'o_mid': if (l === 1) c.pow += n; break;
      case 'o_enemy_count': c.pow += n * foe.length; break;
      case 'o_three_fac': if (new Set(mine.map(x => D(x).faction)).size >= 3) c.pow += n; break;
      case 'o_deck_small': if (st.decks[s].length <= 3) c.pow += n; break;
      case 'o_same_cost': c.pow += n * mine.filter(x => x !== c && D(x).cost === d.cost).length; break;
      case 'o_enemy_full': if (foe.length >= cap(st, l)) c.pow += n; break;
      case 'o_buffed': c.pow += n * mine.filter(x => x !== c && x.buff > 0).length; break;
      case 'o_animals': cards.forEach(x => { if (x.owner === s && x.revealed && D(x).animal) x.pow += n; }); break;
      case 'o_center_all': st.board[1][s].forEach(x => { if (x.revealed) x.pow += n; }); break;
      case 'o_first': if (st.board[l][s][0] === c) c.pow += n; break;
      case 'o_vanilla': cards.forEach(x => { if (x.owner === s && x.revealed && D(x).ab === 'none') x.pow += n; }); break;
      case 'o_tokens': cards.forEach(x => { if (x.owner === s && x.revealed && D(x).token) x.pow += n; }); break;
      case 'o_left': if (l === 0) c.pow += n; break;
      case 'o_right': if (l === 2) c.pow += n; break;
      case 'o_more': if (mine.length > foe.length) c.pow += n; break;
      case 'o_empty_foe': if (!foe.length) c.pow += n; break;
      case 'o_per_loc': c.pow += n * [0, 1, 2].filter(k => k !== l && st.board[k][s].some(x => x.revealed)).length; break;
      case 'o_adjacent': [l - 1, l + 1].forEach(k => { if (k >= 0 && k < 3) st.board[k][s].forEach(x => { if (x.revealed) x.pow += n; }); }); break;
      case 'o_faction': cards.forEach(x => { if (x !== c && x.owner === s && x.revealed && D(x).faction === d.faction && !D(x).token) x.pow += n; }); break;
      case 'o_turn': c.pow += n * Math.min(st.turn, st.maxTurn); break;
      case 'o_enemy_costly': foe.forEach(x => { if (D(x).cost >= 4) x.pow -= n; }); break;
      case 'o_hand_small': if (st.hands[s].length <= 2) c.pow += n; break;
      case 'o_costly': cards.forEach(x => { if (x.owner === s && x.revealed && D(x).cost >= 5) x.pow += n; }); break;
      case 'o_destroyed_sum': c.pow += st.destroyedPow || 0; break; // Coloso Devorador
    }
  }
  for (let l = 0; l < 3; l++) {
    if (!st.locs[l].revealed) continue;
    const lo = L(st, l);
    for (let s = 0; s < 2; s++) for (const c of st.board[l][s]) {
      if (!c.revealed) continue; const d = D(c);
      if (lo.fx === 'buff_all') c.pow += lo.n;
      if (lo.fx === 'nerf_all') c.pow -= lo.n;
      if (lo.fx === 'cheap_bonus' && d.cost === 1) c.pow += lo.n;
      if (lo.fx === 'big_bonus' && d.cost >= 5) c.pow += lo.n;
      if (lo.fx === 'ongoing_bonus' && d.ab.startsWith('o_')) c.pow += lo.n;
      if (lo.fx === 'nerf_low' && c.base <= 3) c.pow -= lo.n;
    }
  }
  // Titán de Piedra: +n por cada ubicación que su dueño va ganando (se mira al final, con el resto ya calculado)
  const tit = cards.filter(c => c.revealed && D(c).ab === 'o_per_winning' && !sup[c.loc][c.owner]);
  if (tit.length) { const won = [0, 1].map(s => [0, 1, 2].filter(l => locWinner(st, l) === s).length); tit.forEach(c => c.pow += D(c).n * won[c.owner]); }
}
function locPower(st, l, s) { const p = st.board[l][s].reduce((a, c) => a + (c.revealed ? c.pow : 0), 0); return fxOn(st, l, 'double') ? p * 2 : p; } // Nexo Cósmico: el total de cada lado se duplica
function totalPower(st, s) { let t = 0; for (let l = 0; l < 3; l++) t += locPower(st, l, s); return t; }
function locWinner(st, l) { // -1 empate
  const a = locPower(st, l, 0), b = locPower(st, l, 1);
  if (a === b) return -1;
  const inv = fxOn(st, l, 'inverse');
  return (a > b) !== inv ? 0 : 1;
}
function standing(st) { // quién va ganando
  if (st.pts && st.pts[0] !== st.pts[1]) return st.pts[0] > st.pts[1] ? 0 : 1; // duelo del altar: mandan los puntos
  const w = [0, 0]; for (let l = 0; l < 3; l++) { const x = locWinner(st, l); if (x >= 0) w[x]++; }
  if (w[0] !== w[1]) return w[0] > w[1] ? 0 : 1;
  const t0 = totalPower(st, 0), t1 = totalPower(st, 1);
  if (t0 !== t1) return t0 > t1 ? 0 : 1;
  return -1;
}

/* ---------- Revelar ---------- */
function log(st, msg) { st.log.push(msg); if (st.log.length > 60) st.log.shift(); }
function summon(st, s, l, n, id) { // id: ficha propia de la carta que invoca; si no hay, un Destello
  if (st.board[l][s].length >= cap(st, l)) return null;
  const t = mkCard(st, id && BYID[id] && BYID[id].token ? id : 'token', s); t.base = n; t.loc = l; t.revealed = true; t.turn = st.turn; st.board[l][s].push(t); return t;
}
function destroy(st, c) { if (!c || c.destroyed || !(c.loc >= 0)) return false;
  if (fxOn(st, c.loc, 'shield')) { log(st, { k: 'locfx', id: st.locs[c.loc].id, l: c.loc, uid: c.uid }); return false; } // Bastión de Hielo: aquí no se destruye nada
  const a = st.board[c.loc][c.owner], i = a.indexOf(c), l0 = c.loc; if (i >= 0) a.splice(i, 1); st.destroyedPow = (st.destroyedPow || 0) + Math.max(0, c.pow); c.destroyed = true; log(st, { k: 'destroy', id: c.id });
  if (D(c).ab === 'd_phoenix' && st.hands[c.owner].length < MAXHAND) { // Fénix Eterno: vuelve a la mano con el doble de poder y 1 menos de coste
    c.destroyed = false; c.loc = -1; c.revealed = false; c.base = Math.max(1, c.base * 2); c.buff = 0; c.costMod -= 1; st.hands[c.owner].push(c); log(st, { k: 'phoenix', uid: c.uid, l: l0, s: c.owner }); }
  return true; }
// quitar una carta del tablero sin destruirla (fusiones)
function removeCard(st, c) { const a = st.board[c.loc] && st.board[c.loc][c.owner], i = a ? a.indexOf(c) : -1; if (i < 0) return false; a.splice(i, 1); c.loc = -1; c.merged = true; return true; }
// descartar desde la mano: queda apuntada (Jinete Espectral) y el Impulso Astral se juega solo
function discard(st, s, x) { const h = st.hands[s], i = h.indexOf(x); if (i < 0) return false; h.splice(i, 1); (st.discarded = st.discarded || [[], []])[s].push(x.id); log(st, { k: 'discard', id: x.id, s, uid: x.uid });
  if (D(x).ab === 'x_astral') { const k = pick(st, [0, 1, 2].filter(k => st.board[k][s].length < cap(st, k))); if (k != null) { x.loc = k; x.owner = s; x.revealed = true; x.turn = st.turn; x.buff += D(x).n; st.board[k][s].push(x); log(st, { k: 'astral', uid: x.uid, l: k, s }); } }
  return true; }

// ---------- habilidades escritas por el usuario (js/cartas-nuevas.js) ----------
// j es lo que recibe cada función: datos de la jugada y acciones seguras. En 'continuo' sumar() no es permanente: se recalcula cada vez.
function userApi(st, c, mode, fx) {
  const s = c.owner, l = c.loc, d = D(c), vis = a => a.filter(x => x.revealed), side = w => w === 'rival' ? 1 - s : s;
  const add = (x, n) => { if (!x || !isFinite(n)) return; if (mode === 'continuo') x.pow += n; else { x.buff += n; if (fx && x !== c) fx.push(x.uid); } };
  return { carta: c, valor: d.n, turno: st.turn, ultimoTurno: st.maxTurn, lugar: l,
    mias: () => vis(st.board[l][s]).filter(x => x !== c), rivales: () => vis(st.board[l][1 - s]),
    todasMias: () => allCards(st).filter(x => x.owner === s && x.revealed && x !== c), todasRivales: () => allCards(st).filter(x => x.owner !== s && x.revealed),
    miasEn: k => (k >= 0 && k < 3 ? vis(st.board[k][s]).filter(x => x !== c) : []), rivalesEn: k => (k >= 0 && k < 3 ? vis(st.board[k][1 - s]) : []),
    coste: x => D(x).cost, poder: x => x.pow, nombre: x => D(x).name, faccion: x => D(x).faction, sinHabilidad: x => D(x).ab === 'none', esCreada: x => !!D(x).token,
    cartasEnMano: w => st.hands[side(w)].length, cartasEnMazo: w => st.decks[side(w)].length, poderAqui: w => locPower(st, l, side(w)), voyGanandoAqui: () => locWinner(st, l) === s, huecosAqui: w => cap(st, l) - st.board[l][side(w)].length,
    azar: a => pick(st, a || []), sumar: add, sumarme: n => add(c, n), restar: (x, n) => add(x, -n),
    invocar: (pow, w, id) => { if (mode === 'continuo') return null; const t = d.noTok ? null : summon(st, side(w), l, Math.round(+pow || 0), id || d.tok); if (t && fx) fx.push(t.uid); return t; },
    robar: n => { if (mode !== 'continuo') draw(st, s, n || 1); }, energiaExtra: n => { if (mode !== 'continuo') st.bonus[s] += Math.round(+n || 0); },
    darCarta: id => { if (mode === 'continuo' || !BYID[id] || st.hands[s].length >= MAXHAND) return false; st.hands[s].push(mkCard(st, id, s)); return true; },
    destruir: x => { if (mode !== 'continuo' && x && x !== c && x.loc >= 0 && !x.destroyed) destroy(st, x); },
    miMano: () => st.hands[s].slice(), manoRival: () => st.hands[1 - s].slice(),
    cambiarCoste: (x, k) => { if (mode !== 'continuo' && x && isFinite(k)) x.costMod += Math.round(k); },
    mover: (x, k) => { k = Math.round(+k); if (mode === 'continuo' || !x || !(k >= 0 && k < 3) || !(x.loc >= 0) || x.loc === k || x.destroyed) return false; const from = st.board[x.loc][x.owner], i = from.indexOf(x); if (i < 0 || st.board[k][x.owner].length >= cap(st, k)) return false; from.splice(i, 1); x.loc = k; st.board[k][x.owner].push(x); log(st, { k: 'move', id: x.id }); if (fx && x !== c) fx.push(x.uid); return true; },
    devolver: x => { if (mode === 'continuo' || !x || !(x.loc >= 0) || x.destroyed || st.hands[x.owner].length >= MAXHAND) return false; const from = st.board[x.loc][x.owner], i = from.indexOf(x); if (i < 0) return false; from.splice(i, 1); x.loc = -1; x.revealed = false; st.hands[x.owner].push(x); log(st, { k: 'move', id: x.id }); return true; },
    descartar: x => { if (mode === 'continuo' || !x) return false; for (let k = 0; k < 2; k++) if (st.hands[k].includes(x)) return discard(st, k, x); return false; },
    bloquear: k => { k = k == null ? l : Math.round(+k); if (mode !== 'continuo' && k >= 0 && k < 3) st.locs[k].sealed = true; },
    huecosEn: (k, w) => (k >= 0 && k < 3 ? cap(st, k) - st.board[k][side(w)].length : 0), otrasUbicaciones: () => [0, 1, 2].filter(k => k !== c.loc) };
}
function userFn(st, c, mode, fx) { const d = D(c), f = d.fn && d.fn[mode]; if (!f) return; try { f(userApi(st, c, mode, fx)); } catch (e) { if (!userFn.warned) { userFn.warned = 1; if (typeof console !== 'undefined') console.warn('[cartas-nuevas] error en la habilidad de ' + d.id + ' (' + mode + '): ' + e.message); } } }
function revealCard(st, uid) {
  const c = findCard(st, uid); if (!c || c.revealed) return null;
  c.revealed = true; const s = c.owner, l = c.loc, d = D(c), n = d.n, fx = [];
  recompute(st);
  if (fxOn(st, l, 'reveal_bonus')) c.buff += L(st, l).n;
  if (fxOn(st, l, 'draw_on_play')) draw(st, s);
  const mine = () => st.board[l][s].filter(x => x.revealed && x !== c);
  const foe = () => st.board[l][1 - s].filter(x => x.revealed);
  const myAll = () => allCards(st).filter(x => x.owner === s && x.revealed && x !== c);
  if (st.nextBuff && st.nextBuff[s] && d.ab !== 'r_buff_next') { c.buff += st.nextBuff[s]; st.nextBuff[s] = 0; } // bonus guardado por una carta anterior ('la siguiente carta que reveles')
  c.revN = st.revc = (st.revc || 0) + 1;
  runReveal(st, c, fx);
  // ubicaciones de la expansión que actúan al revelar aquí
  if (c.loc === l && fxOn(st, l, 'clone_hand') && st.hands[s].length < MAXHAND) { st.hands[s].push(mkCard(st, c.id, s)); log(st, { k: 'locfx', id: st.locs[l].id, l, uid: c.uid }); } // Laboratorio de Clonación
  if (c.loc === l && fxOn(st, l, 'fuse')) { let g = 0; const o = st.board[l][s].filter(x => x.revealed && x !== c); o.forEach(x => { g += x.pow; removeCard(st, x); }); if (o.length) { c.buff += g; log(st, { k: 'locfx', id: st.locs[l].id, l, uid: c.uid }); } } // Cámara de Fusión
  recompute(st);
  return { card: c, fx };
}
// efecto "Al revelar" de una carta (separado para que el Cronomante pueda repetirlo)
function runReveal(st, c, fx) {
  const s = c.owner, l = c.loc, d = D(c), n = d.n; if (!(l >= 0)) return;
  const mine = () => st.board[l][s].filter(x => x.revealed && x !== c);
  const foe = () => st.board[l][1 - s].filter(x => x.revealed);
  const myAll = () => allCards(st).filter(x => x.owner === s && x.revealed && x !== c);
  if (d.fn) userFn(st, c, 'alRevelar', fx);
  switch (d.ab) {
    case 'r_buff_here': mine().forEach(x => { x.buff += n; fx.push(x.uid); }); break;
    case 'r_buff_random': { const x = pick(st, myAll()); if (x) { x.buff += n; fx.push(x.uid); } break; }
    case 'r_buff_each_loc': for (let k = 0; k < 3; k++) if (k !== l) { const x = pick(st, st.board[k][s].filter(y => y.revealed)); if (x) { x.buff += n; fx.push(x.uid); } } break;
    case 'r_debuff_one': { const x = pick(st, foe()); if (x) { x.buff -= n; fx.push(x.uid); } break; }
    case 'r_debuff_here': foe().forEach(x => { x.buff -= n; fx.push(x.uid); }); break;
    case 'r_debuff_all': allCards(st).filter(x => x.owner !== s && x.revealed).forEach(x => { x.buff -= n; fx.push(x.uid); }); break;
    case 'r_draw': draw(st, s, n); break;
    case 'r_energy': st.bonus[s] += n; break;
    case 'r_cost_down': { const h = st.hands[s].filter(x => costOf(st, x) > 0); shuffle(st, h).slice(0, n).forEach(x => x.costMod -= 1); break; }
    case 'r_hand_buff': st.hands[s].forEach(x => x.buff += n); break;
    case 'r_summon': for (let k = 0; k < 3; k++) if (k !== l) { const t = d.noTok ? null : summon(st, s, k, n, d.tok); if (t) fx.push(t.uid); } break;
    case 'r_summon_here': { const t = d.noTok ? null : summon(st, s, l, n, d.tok); if (t) fx.push(t.uid); break; }
    case 'r_destroy_weak': { const f = foe(); if (f.length) { const m = Math.min(...f.map(x => x.pow)); destroy(st, f.find(x => x.pow === m)); } break; }
    case 'r_devour': { let g = 0; mine().forEach(x => { const p = Math.max(0, x.pow); if (destroy(st, x)) g += p; }); c.buff += g; break; }
    case 'r_steal': foe().forEach(x => { x.buff -= n; c.buff += n; fx.push(x.uid); }); break;
    case 'r_last_turn': if (st.turn >= st.maxTurn) c.buff += n; break;
    case 'r_if_alone': if (mine().length === 0) c.buff += n; break;
    case 'r_if_outnumbered': if (foe().length > mine().length + 1) c.buff += n; break;
    case 'r_move_enemy': { const x = pick(st, foe()); if (x) { const opts = [0, 1, 2].filter(k => k !== l && st.board[k][x.owner].length < cap(st, k)); const k = pick(st, opts);
      if (k != null) { st.board[l][x.owner].splice(st.board[l][x.owner].indexOf(x), 1); x.loc = k; st.board[k][x.owner].push(x); fx.push(x.uid); log(st, { k: 'move', id: x.id }); } } break; }
    case 'r_discard_gain': { if (st.hands[s].length) { const x = pick(st, st.hands[s]); discard(st, s, x); c.buff += n; } break; }
    case 'r_echo': if (st.hands[s].length < MAXHAND) st.hands[s].push(mkCard(st, c.id, s)); break;
    case 'r_quake': st.board[l].forEach(side => side.forEach(x => { if (x !== c && x.revealed) { x.buff -= n; fx.push(x.uid); } })); break;
    case 'r_turn_scale': c.buff += n * (st.turn - 1); break;
    case 'r_hand_size': c.buff += n * st.hands[s].length; break;
    case 'r_buff_cheap_here': mine().forEach(x => { if (D(x).cost >= 1 && D(x).cost <= 2) { x.buff += n; fx.push(x.uid); } }); break;
    case 'r_swap_power': { const f = foe(); if (f.length) { const x = f.reduce((a, b) => b.pow < a.pow ? b : a), a = c.pow, b = x.pow; c.buff += b - a; x.buff += a - b; fx.push(x.uid); } break; }
    case 'r_clone': { const k = pick(st, [0, 1, 2].filter(k => k !== l && st.board[k][s].length < cap(st, k))); if (k != null) { const t = mkCard(st, c.id, s); t.loc = k; t.revealed = true; t.turn = st.turn; st.board[k][s].push(t); fx.push(t.uid); } break; }
    case 'r_buff_deck': st.decks[s].forEach(x => x.buff += n); break;
    case 'r_mill_foe': st.decks[1 - s].splice(0, n); break;
    case 'r_buff_costly': myAll().filter(x => D(x).cost >= 4).forEach(x => { x.buff += n; fx.push(x.uid); }); break;
    case 'r_level': { const f = foe(); if (f.length > 1) { const m = Math.min(...f.map(x => x.pow)); f.forEach(x => { if (x.pow > m) { x.buff -= x.pow - m; fx.push(x.uid); } }); } break; }
    case 'r_cleanse': foe().forEach(x => { if (x.buff > 0) { x.buff = 0; fx.push(x.uid); } }); break;
    case 'r_turns_left': c.buff += n * Math.max(0, st.maxTurn - st.turn); break;
    case 'r_bounce_foe': { const f = foe().filter(x => !D(x).token); if (f.length && st.hands[1 - s].length < MAXHAND) { const x = f.reduce((a, b) => b.pow < a.pow ? b : a); st.board[l][1 - s].splice(st.board[l][1 - s].indexOf(x), 1); x.loc = -1; x.revealed = false; st.hands[1 - s].push(x); log(st, { k: 'move', id: x.id }); } break; }
    case 'r_draw_both': draw(st, s, n); draw(st, 1 - s, 1); break;
    case 'r_free_card': { const x = pick(st, st.hands[s].filter(y => D(y).cost + y.costMod > 0)); if (x) x.costMod = -D(x).cost; break; }
    case 'r_gamble': c.buff += rnd(st) < .5 ? n : -2; break;
    case 'r_transform': { const f = foe().filter(x => !D(x).token); if (f.length) { const x = f.reduce((a, b) => b.pow < a.pow ? b : a); x.id = 'token'; x.base = 1; x.buff = 0; x.costMod = 0; fx.push(x.uid); } break; }
    case 'r_assassin': { const f = foe(); if (f.length) destroy(st, f.reduce((a, b) => b.pow > a.pow ? b : a)); break; }
    case 'r_clog': for (let i = 0; i < n && st.hands[1 - s].length < MAXHAND; i++) st.hands[1 - s].push(mkCard(st, 'token', 1 - s)); break;
    case 'r_per_empty': c.buff += n * Math.max(0, cap(st, l) - st.board[l][s].length); break;
    case 'r_per_deck': c.buff += n * st.decks[s].length; break;
    case 'r_all_locs': if ([0, 1, 2].every(k => st.board[k][s].length > 0)) c.buff += n; break;
    case 'r_buff_next': st.nextBuff = st.nextBuff || [0, 0]; st.nextBuff[s] += n; break;
    case 'r_gift_vanilla': for (let i = 0; i < n && st.hands[s].length < MAXHAND; i++) st.hands[s].push(mkCard(st, 'recluta', s)); break;
    case 'r_gen_random': { const x = pick(st, CARDS.filter(y => y.cost === n && y.ab !== 'none')); if (x && st.hands[s].length < MAXHAND) st.hands[s].push(mkCard(st, x.id, s)); break; }
    case 'r_gen_copy_foe': { const x = pick(st, foe().filter(y => !D(y).token)); if (x && st.hands[s].length < MAXHAND) st.hands[s].push(mkCard(st, x.id, s)); break; }
    case 'r_gen_faction': { const x = pick(st, CARDS.filter(y => y.faction === d.faction && y.id !== c.id && y.ab !== 'none')); if (x && st.hands[s].length < MAXHAND) st.hands[s].push(mkCard(st, x.id, s)); break; }
    case 'r_summon_foe': { const t = d.noTok ? null : summon(st, 1 - s, l, n, d.tok); if (t) fx.push(t.uid); break; }
    case 'r_fill': { let t; while ((t = d.noTok ? null : summon(st, s, l, n, d.tok))) fx.push(t.uid); break; }
    case 'r_buff_tokens': myAll().filter(x => D(x).token).forEach(x => { x.buff += n; fx.push(x.uid); }); break;
    case 'r_buff_vanilla': myAll().filter(x => D(x).ab === 'none').forEach(x => { x.buff += n; fx.push(x.uid); }); break;
    case 'r_buff_strong': { const m = mine(); if (m.length) { const x = m.reduce((a, b) => b.pow > a.pow ? b : a); x.buff += n; fx.push(x.uid); } break; }
    case 'r_buff_weak': { const m = myAll(); if (m.length) { const x = m.reduce((a, b) => b.pow < a.pow ? b : a); x.buff += n; fx.push(x.uid); } break; }
    case 'r_debuff_strong': { const f = foe(); if (f.length) { const x = f.reduce((a, b) => b.pow > a.pow ? b : a); x.buff -= n; fx.push(x.uid); } break; }
    case 'r_debuff_cheap': foe().forEach(x => { if (D(x).cost >= 1 && D(x).cost <= 2) { x.buff -= n; fx.push(x.uid); } }); break;
    case 'r_return': { const m = mine().filter(x => !D(x).token); if (m.length && st.hands[s].length < MAXHAND) { const x = m.reduce((a, b) => b.pow < a.pow ? b : a); st.board[l][s].splice(st.board[l][s].indexOf(x), 1); x.loc = -1; x.revealed = false; x.costMod -= 1; st.hands[s].push(x); log(st, { k: 'move', id: x.id }); } break; }
    case 'r_destroy_tokens': { let g = 0; mine().filter(x => D(x).token).forEach(x => { if (destroy(st, x)) g += n; }); c.buff += g; break; }
    case 'r_tutor_high': case 'r_tutor_low': { const dk = st.decks[s]; if (dk.length && st.hands[s].length < MAXHAND) { const hi = d.ab === 'r_tutor_high', x = dk.reduce((a, b) => (hi ? D(b).cost > D(a).cost : D(b).cost < D(a).cost) ? b : a); dk.splice(dk.indexOf(x), 1); st.hands[s].push(x); } break; }
    case 'r_cost_up_foe': shuffle(st, st.hands[1 - s].slice()).slice(0, n).forEach(x => x.costMod += 1); break;
    case 'r_discard_foe': { const h = st.hands[1 - s]; if (h.length) { const x = pick(st, h); discard(st, 1 - s, x); } break; }
    case 'r_per_foe': c.buff += n * foe().length; break;
    case 'r_per_won': c.buff += n * [0, 1, 2].filter(k => locWinner(st, k) === s).length; break;
    case 'r_copy_power': { const o = [...mine(), ...foe()]; if (o.length) c.buff += Math.max(...o.map(x => x.pow)) - c.base; break; }
    case 'r_hop': { const k = pick(st, [0, 1, 2].filter(k => k !== l && st.board[k][s].length < cap(st, k))); c.buff += n; if (k != null) { st.board[l][s].splice(st.board[l][s].indexOf(c), 1); c.loc = k; st.board[k][s].push(c); } break; }
    case 'r_move_ally': { const x = pick(st, mine()), k = x ? pick(st, [0, 1, 2].filter(k => k !== l && st.board[k][s].length < cap(st, k))) : null; if (k != null) { st.board[l][s].splice(st.board[l][s].indexOf(x), 1); x.loc = k; st.board[k][s].push(x); x.buff += n; fx.push(x.uid); } break; }
    case 'r_lock_loc': st.locs[l].sealed = true; break;
    case 'r_if_full': if (st.board[l][s].length >= cap(st, l)) c.buff += n; break;
    case 'r_if_losing': if (locPower(st, l, s) < locPower(st, l, 1 - s)) c.buff += n; break;
    case 'r_if_winning': if (locPower(st, l, s) > locPower(st, l, 1 - s)) c.buff += n; break;
    case 'r_on_curve': if (c.turn === d.cost) c.buff += n; break;
    case 'r_late': if (c.turn >= 5) c.buff += n; break;
    case 'r_early': if (c.turn <= 3) c.buff += n; break;
    case 'r_double_one': { const m = mine(); if (m.length) { const x = m.reduce((a, b) => b.pow > a.pow ? b : a); if (x.pow > 0) { x.buff += x.pow; fx.push(x.uid); } } break; }
    // ───── expansión ─────
    case 'r_fireballs': for (let i = 0; i < 2; i++) { const x = pick(st, foe()); if (x) { x.buff -= n; fx.push(x.uid); } } break; // Piromago
    case 'r_rerun_last': { const m = mine().filter(x => { const e = D(x); return e.ab !== 'r_rerun_last' && (e.ab.startsWith('r_') || (e.fn && e.fn.alRevelar)); }); // Cronomante
      if (m.length) { const x = m.reduce((a, b) => ((b.revN || 0) > (a.revN || 0) ? b : a)); fx.push(x.uid); runReveal(st, x, fx); recompute(st); } break; }
    case 'r_shadow_clones': for (let k = 0; k < 3; k++) if (k !== l) { const t = d.noTok ? null : summon(st, s, k, n, d.tok || 'tsombra'); if (t) fx.push(t.uid); } break; // Invocador de Sombras
    case 'r_reaper': { const m = mine(); if (m.length) { const x = m.reduce((a, b) => b.pow < a.pow ? b : a), p = Math.max(0, x.pow); if (destroy(st, x)) c.buff += p; } break; } // Segador Carmesí
    case 'r_discard_high': { const h = st.hands[s]; if (h.length) discard(st, s, h.reduce((a, b) => costOf(st, b) > costOf(st, a) ? b : a)); break; } // Espectro del Vacío
    case 'r_raise_discard': { const id = pick(st, ((st.discarded || [[], []])[s] || []).filter(i => BYID[i])); if (id && st.board[l][s].length < cap(st, l)) { const t = mkCard(st, id, s); t.loc = l; t.revealed = true; t.turn = st.turn; st.board[l][s].push(t); fx.push(t.uid); } break; } // Jinete Espectral
    // expansión «Fusión y Habilidad»
    case 'r_gift_sausage': for (let i = 0; i < Math.max(1, n) && st.hands[s].length < MAXHAND; i++) st.hands[s].push(mkCard(st, 'tsalchi', s)); break; // Perro Salchicha
    case 'f_sausage': case 'f_merge_low': case 'f_merge_high': case 'f_merge_twin': { const m = mine(); if (!m.length) break; // sin otra carta tuya aquí se queda como una carta normal
      let x; if (d.ab === 'f_sausage') { const dog = m.filter(y => y.id === 'nv01'), real = m.filter(y => !D(y).token); x = pick(st, dog.length ? dog : real.length ? real : m); }
      else if (d.ab === 'f_merge_low') x = m.reduce((a, y) => y.pow < a.pow ? y : a); else if (d.ab === 'f_merge_high') x = m.reduce((a, y) => y.pow > a.pow ? y : a); else x = pick(st, m);
      x.buff += c.base + c.buff + (d.ab === 'f_merge_low' || d.ab === 'f_merge_high' ? n : 0); fx.push(x.uid); removeCard(st, c); log(st, { k: 'merge', uid: c.uid, to: x.uid });
      if (d.ab === 'f_merge_twin' && st.hands[s].length < MAXHAND) st.hands[s].push(mkCard(st, c.id, s)); break; }
    case 's_bless': case 's_storm': case 's_draw': { if (d.ab === 's_bless') mine().forEach(x => { x.buff += n; fx.push(x.uid); }); else if (d.ab === 's_storm') foe().forEach(x => { x.buff -= n; fx.push(x.uid); }); else draw(st, s, n);
      removeCard(st, c); log(st, { k: 'spell', uid: c.uid, l }); break; } // las cartas de habilidad hacen su efecto y desaparecen sin dejar hueco
    case 'r_symbiote': { const m = mine(), pref = m.filter(x => !D(x).token), x = pick(st, pref.length ? pref : m); if (x) { x.buff += c.base + c.buff; fx.push(x.uid); removeCard(st, c); log(st, { k: 'merge', uid: c.uid, to: x.uid }); } break; } // Simbionte Vivo
    case 'r_plasma_core': { let g = 0; mine().forEach(x => { g += x.pow; fx.push(x.uid); removeCard(st, x); }); c.buff += g; break; } // Núcleo de Plasma
    case 'r_architect': for (let i = 0; i < n && st.hands[s].length < MAXHAND; i++) { const x = pick(st, CARDS.filter(y => y.cost === 1 && !y.token && y.id !== c.id)); if (x) { const t = mkCard(st, x.id, s); t.costMod = -1; st.hands[s].push(t); } } break; // Arquitecto de Mundos
    case 'r_pull_enemy': { if (st.board[l][1 - s].length >= cap(st, l)) break; const x = pick(st, allCards(st).filter(y => y.owner !== s && y.revealed && y.loc !== l)); // Vórtice Gravitacional
      if (x) { const a = st.board[x.loc][x.owner]; a.splice(a.indexOf(x), 1); x.loc = l; st.board[l][x.owner].push(x); fx.push(x.uid); log(st, { k: 'move', id: x.id }); } break; }
    case 'r_reshape': { const used = new Set(st.locs.map(o => o.id)), nl = pick(st, LOCATIONS.filter(o => !used.has(o.id))); // Entidad Suprema
      if (nl) { const old = st.locs[l].id; st.locs[l] = { id: nl.id, revealed: true, revTurn: st.turn, sealed: st.locs[l].sealed }; log(st, { k: 'reshape', id: nl.id, from: old, l }); locOnReveal(st, l); }
      if (st.hands[s].length < MAXHAND) st.hands[s].push(mkCard(st, 'tsupremo', s)); break; }
  }
}
function revealOrder(st) {
  const first = standing(st) === -1 ? (rnd(st) < .5 ? 0 : 1) : standing(st);
  const turnPlays = st.played.slice();
  return [...turnPlays.filter(p => p.s === first), ...turnPlays.filter(p => p.s !== first)].map(p => p.uid);
}
// quién cambia a quién al acabar el turno: st.eot = [{ u: carta que actúa, d: { carta afectada: diferencia de poder } }], para animar el cambio en la carta que toca
const buffsOf = st => { const m = {}; allCards(st).forEach(c => m[c.uid] = c.buff); st.hands.forEach(h => h.forEach(c => m[c.uid] = c.buff)); return m; };
function endOfTurn(st) { st.eot = [];
  for (let l = 0; l < 3; l++) for (let s = 0; s < 2; s++) for (const c of st.board[l][s].slice()) {
    if (!c.revealed) continue; const d = D(c), acts = !!d.fn || (d.ab || '').startsWith('p_'), b0 = acts ? buffsOf(st) : null;
    if (d.fn) userFn(st, c, 'finDeTurno');
    if (d.ab === 'p_grow') c.buff += d.n;
    if (d.ab === 'p_steal') { const x = pick(st, st.board[l][1 - s].filter(y => y.revealed)); if (x) { x.buff -= d.n; c.buff += d.n; } }
    if (d.ab === 'p_roam') { const k = pick(st, [0, 1, 2].filter(k => k !== l && st.board[k][s].length < cap(st, k))); if (k != null) { st.board[l][s].splice(st.board[l][s].indexOf(c), 1); c.loc = k; st.board[k][s].push(c); c.buff += d.n; log(st, { k: 'move', id: c.id }); } }
    if (d.ab === 'p_discount') { const x = pick(st, st.hands[s].filter(y => D(y).cost + y.costMod > 0)); if (x) x.costMod -= 1; }
    if (d.ab === 'p_grow_alone' && st.board[l][s].filter(y => y.revealed).length === 1) c.buff += d.n;
    if (d.ab === 'p_summon' && !d.noTok) summon(st, s, l, d.n, d.tok); // noTok: carta marcada en el editor como "no crea fichas"
    if (d.ab === 'p_buff_hand') { const x = pick(st, st.hands[s]); if (x) x.buff += d.n; }
    if (d.ab === 'p_shrink') c.buff -= d.n;
    if (d.ab === 'p_spread') { const x = pick(st, allCards(st).filter(y => y.owner === s && y.revealed && y.loc !== l)); if (x) x.buff += d.n; }
    if (d.ab === 'p_drain') { const x = pick(st, st.board[l][1 - s].filter(y => y.revealed)); if (x) x.buff -= d.n; }
    if (d.ab === 'p_bless') { const x = pick(st, st.board[l][s].filter(y => y.revealed && y !== c)); if (x) x.buff += d.n; }
    if (acts) { const b1 = buffsOf(st), q = {}; Object.keys(b1).forEach(u => { if (b0[u] != null && b1[u] !== b0[u]) q[u] = b1[u] - b0[u]; }); if (Object.keys(q).length || (d.ab || '').startsWith('p_')) st.eot.push({ u: c.uid, d: q }); }
  }
  for (let l = 0; l < 3; l++) {
    if (fxOn(st, l, 'champion')) { recompute(st); const all = st.board[l][0].concat(st.board[l][1]).filter(c => c.revealed); if (all.length) { const m = Math.max(...all.map(c => c.pow)), x = pick(st, all.filter(c => c.pow === m)); x.buff += L(st, l).n || 2; log(st, { k: 'locfx', id: st.locs[l].id, l, uid: x.uid }); } } // Arena de los Campeones
    if (fxOn(st, l, 'erupt') && st.turn === 4) { recompute(st); const all = st.board[l][0].concat(st.board[l][1]).filter(c => c.revealed); if (all.length) { const m = Math.min(...all.map(c => c.pow)), x = pick(st, all.filter(c => c.pow === m)); log(st, { k: 'locfx', id: st.locs[l].id, l, uid: x.uid }); destroy(st, x); } } // Cráter Volcánico
  }
  for (let l = 0; l < 3; l++) if (fxOn(st, l, 'grow_all')) { let hit = 0; st.board[l].forEach(side => side.forEach(c => { if (c.revealed) { c.buff += 1; hit++; } })); if (hit) log(st, { k: 'locfx', id: st.locs[l].id, l }); }
  st.played = [];
  if (st.turn === 3 && [0, 1, 2].some(l => fxOn(st, l, 'swap3'))) { const h = st.hands[0]; st.hands[0] = st.hands[1]; st.hands[1] = h; st.hands.forEach((a, s) => a.forEach(x => x.owner = s)); const l = [0, 1, 2].find(k => fxOn(st, k, 'swap3')); log(st, { k: 'locfx', id: st.locs[l].id, l }); st.swapped = st.turn; } // Grieta Dimensional: al TERMINAR el turno 3 los jugadores se cambian las manos
  recompute(st); guardEnd(st); scoreTurn(st);
}
function revealLocation(st, l) {
  if (l < 0 || l > 2 || st.locs[l].revealed) return;
  st.locs[l].revealed = true; st.locs[l].revTurn = st.turn; locOnReveal(st, l);
  log(st, { k: 'loc', id: L(st, l).id });
  recompute(st);
}
function locOnReveal(st, l) { const lo = L(st, l);
  if (lo.fx === 'turn7') st.maxTurn = Math.max(st.maxTurn, 7);
  for (let s = 0; s < 2; s++) while (st.board[l][s].length > cap(st, l)) {
    const c = st.board[l][s].pop(), opts = [0, 1, 2].filter(k => k !== l && st.board[k][s].length < cap(st, k)), k = pick(st, opts);
    if (k != null) { c.loc = k; st.board[k][s].push(c); log(st, { k: 'move', id: c.id }); }
    else { c.loc = -1; c.revealed = false; st.hands[s].push(c); st.played = st.played.filter(p => p.uid !== c.uid); }
  }
  if (lo.fx === 'tokens') { summon(st, 0, l, lo.n); summon(st, 1, l, lo.n); log(st, { k: 'locfx', id: lo.id, l }); }
  if (lo.fx === 'forest') { summon(st, 0, l, lo.n || 1, 'tespiritu'); summon(st, 1, l, lo.n || 1, 'tespiritu'); log(st, { k: 'locfx', id: lo.id, l }); } // Bosque Ancestral
  if (lo.fx === 'void') { for (let s = 0; s < 2; s++) { const x = pick(st, st.hands[s]); if (x) discard(st, s, x); } log(st, { k: 'locfx', id: lo.id, l }); } // Abismo del Vacío
  recompute(st);
}
function startTurn(st) {
  st.turn++;
  if (st.md === 'triple' && st.turn === 1) for (let l = 0; l < 3; l++) revealLocation(st, l);
  if (st.turn <= 3) revealLocation(st, st.turn - 1);
  for (let s = 0; s < 2; s++) {
    draw(st, s); if (st.xdraw) draw(st, s, st.xdraw);
    const oasis = [0, 1, 2].some(l => fxOn(st, l, 'energy') && st.locs[l].revTurn < st.turn) ? 1 : 0; // el turno en que se revela no da energía: el turno 1 siempre es 1
    st.energy[s] = (st.ene ? st.ene[Math.min(st.turn, st.ene.length) - 1] : st.turn) + st.bonus[s] + oasis + (st.fast || 0); st.bonus[s] = 0; // st.fast: energía extra por turno en el modo de partida rápida
  }
  if (st.cafe && st.turn >= 5) st.stake = Math.min(8, st.stake * 2); // café de apuestas: la apuesta se dobla sola al terminar los turnos 4 y 5 (y otra vez al acabar la partida)
  if (st.pts) { if (st.pend > 0) st.altarV += st.pend; const o = [0, 1, 2].filter(l => st.locs[l].revealed && l !== st.altar); if (o.length) st.altar = pick(st, o); st.gan = []; } // el altar cambia de ubicación cada turno; cada OMEN del turno anterior le suma 1 punto
  while (st.pend > 0) { st.stake = Math.min(8, st.stake * 2); st.pend--; } // un OMEN lanzado el turno anterior dobla los cubos ahora, al pasar de ronda
  recompute(st); guardStart(st); recompute(st);
}
/* CUBOS EN JUEGO (como en Marvel Snap):
   - la partida empieza valiendo 1 cubo y, si se juega hasta el final, vale el doble (2);
   - cada OMEN dobla los cubos, pero solo desde el turno siguiente: quien se retira en el mismo turno pierde lo que valía antes;
   - un OMEN lanzado en el último turno cuenta si la partida se termina.
   Así: sin OMEN 1 (retirada) o 2 (final); con un OMEN 2 o 4; con los dos OMEN 4 u 8. */
function allIn(st, s) { if (st.over || st.allin) return false; st.allin = true; st.pend = Math.max(st.pend || 0, 3); return true; } // café de apuestas: la apuesta sube al máximo (8 veces) al pasar de turno
function snap(st, s) { if (st.snapped[s] || st.over || st.noSnap) return false; st.snapped[s] = true; st.pend = (st.pend || 0) + 1; return true; }
function finalStake(st) { return Math.min(8, st.stake * Math.pow(2, (st.pend || 0) + 1)); } // lo que valdrá la partida si se juega hasta el final
function result(st) {
  if (st.retreat >= 0) return { winner: 1 - st.retreat, cubes: st.stake, retreat: true };
  const w = standing(st);
  return { winner: w, cubes: w === -1 ? 0 : finalStake(st) };
}

/* ---------- IA ---------- */
function evalState(st, s) {
  recompute(st);
  let v = 0;
  for (let l = 0; l < 3; l++) {
    let diff = locPower(st, l, s) - locPower(st, l, 1 - s);
    if (fxOn(st, l, 'inverse')) diff = -diff;
    v += Math.tanh(diff / 5) * (st.pts && l === st.altar ? 18 : 10) + diff * 0.15;
  }
  // valor de cartas que crecerán
  const left = st.maxTurn - st.turn;
  allCards(st).forEach(c => { if (c.owner === s && c.revealed) { const d = D(c); if (d.ab === 'p_grow' || d.ab === 'p_bless') v += d.n * left * 0.6; if (d.ab === 'p_drain') v += d.n * left * 0.5; } });
  v += st.hands[s].length * 0.3 + st.bonus[s] * 0.8;
  return v;
}
function aiPlan(st, s = 1, noise = 1.2) {
  let guard = 0;
  while (guard++ < 10) {
    let best = null, bestV = -1e9;
    const sim = () => { const cl = structuredClone(st); cl.board.forEach(lo => lo[1 - s].forEach(c => { if (!c.revealed) c.hiddenFoe = true; })); cl.board.forEach((lo, l) => { lo[1 - s] = lo[1 - s].filter(c => !c.hiddenFoe); }); cl.played.filter(p => p.s === s).forEach(p => revealCard(cl, p.uid)); return cl; };
    const baseV = evalState(sim(), s);
    for (const c of st.hands[s]) for (let l = 0; l < 3; l++) {
      if (!canPlay(st, s, c, l)) continue;
      const cl = sim();
      if (!play(cl, s, c.uid, l)) continue; revealCard(cl, c.uid);
      let v = evalState(cl, s) - baseV + costOf(st, c, l) * 0.9 + Math.random() * noise;
      if (D(c).ab === 'o_lock' && st.board[l][1 - s].length < cap(st, l)) v += 3;
      if (v > bestV) { bestV = v; best = { c, l }; }
    }
    if (!best || bestV < 0.2) break;
    play(st, s, best.c.uid, best.l);
  }
  // Acróbata del Viento de la IA: se mueve (una vez) a la ubicación que va perdiendo por menos
  for (const c of allCards(st)) { if (c.owner !== s || !c.revealed || c.moved || D(c).ab !== 'm_acrobat' || st.turn < 3 || Math.random() > .6) continue;
    const opts = [0, 1, 2].filter(k => canMoveCard(st, s, c, k)), gap = k => locPower(st, k, 1 - s) - locPower(st, k, s), lose = opts.filter(k => gap(k) >= 0);
    if (lose.length) moveCard(st, s, c.uid, lose.reduce((a, b) => gap(b) < gap(a) ? b : a)); }
}
function aiWantsSnap(st, s = 1) {
  if (st.snapped[s] || st.turn < 3 || st.over || st.noSnap) return false;
  const v = evalState(structuredClone(st), s);
  return v > 14 + (6 - st.turn) * 2 && Math.random() < 0.7;
}
function aiWantsRetreat(st, s = 1) {
  if (st.pts || st.noSnap || st.turn < st.maxTurn - 1 || finalStake(st) < 4) return false;
  return evalState(structuredClone(st), s) < -18;
}

const canPlayAny = (st, s, c) => [0, 1, 2].some(l => canPlay(st, s, c, l));
const API = { setMode, isOver, GUARDIANES, triplePool, canMoveCard, moveCard, canPlayAny, newGame, draw, canPlay, play, unplay, costOf, revealCard, revealOrder, endOfTurn, startTurn, recompute, locPower, totalPower, locWinner, standing, result, aiPlan, snap, allIn, finalStake, aiWantsSnap, aiWantsRetreat, cap, locked, findCard, D, L, allCards };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.ENG = API;
})(typeof window !== 'undefined' ? window : globalThis);

