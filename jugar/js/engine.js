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
    hands: [[], []], decks: [[], []], board: [[[], []], [[], []], [[], []]], played: [], log: [], stake: 1, pend: 0, snapped: [false, false], over: false, retreat: -1 };
  const locs = shuffle(st, LOCATIONS.slice()).slice(0, 3);
  st.locs = locs.map(l => ({ id: l.id, revealed: false }));
  [deck0, deck1].forEach((d, s) => { st.decks[s] = shuffle(st, d.map(id => mkCard(st, id, s))); for (let i = 0; i < 3; i++) draw(st, s); });
  return st;
}
function draw(st, s, n = 1) { for (let i = 0; i < n; i++) { if (!st.decks[s].length || st.hands[s].length >= MAXHAND) return; st.hands[s].push(st.decks[s].shift()); } }
const L = (st, l) => LOCBYID[st.locs[l].id];
const fxOn = (st, l, fx) => st.locs[l].revealed && L(st, l).fx === fx;
function cap(st, l) { if (fxOn(st, l, 'cap2')) return 2; if (fxOn(st, l, 'cap3')) return 3; return 4; }
function costOf(st, c, l) { let k = D(c).cost + c.costMod; if (l != null && l >= 0 && fxOn(st, l, 'cheap')) k -= 1; return Math.max(0, k); }
function allCards(st) { const r = []; st.board.forEach(lo => lo.forEach(side => side.forEach(c => r.push(c)))); return r; }
function locked(st, s, l) {
  if (st.locs[l].sealed || (fxOn(st, l, 'late_lock') && st.turn > 4)) return true;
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
function findCard(st, uid) { for (const c of allCards(st)) if (c.uid === uid) return c; return null; }

/* ---------- Recalcular poder (efectos continuos) ---------- */
function recompute(st) {
  const cards = allCards(st);
  for (const c of cards) c.pow = c.revealed ? c.base + c.buff : 0;
  for (let l = 0; l < 3; l++) for (let s = 0; s < 2; s++) for (const c of st.board[l][s]) {
    if (!c.revealed) continue;
    const d = D(c), n = d.n, mine = st.board[l][s].filter(x => x.revealed), foe = st.board[l][1 - s].filter(x => x.revealed);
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
}
function locPower(st, l, s) { return st.board[l][s].reduce((a, c) => a + (c.revealed ? c.pow : 0), 0); }
function totalPower(st, s) { let t = 0; for (let l = 0; l < 3; l++) t += locPower(st, l, s); return t; }
function locWinner(st, l) { // -1 empate
  const a = locPower(st, l, 0), b = locPower(st, l, 1);
  if (a === b) return -1;
  const inv = fxOn(st, l, 'inverse');
  return (a > b) !== inv ? 0 : 1;
}
function standing(st) { // quién va ganando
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
function destroy(st, c) { const a = st.board[c.loc][c.owner]; const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); c.destroyed = true; log(st, { k: 'destroy', id: c.id }); }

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
    descartar: x => { if (mode === 'continuo' || !x) return false; for (const h of st.hands) { const i = h.indexOf(x); if (i >= 0) { h.splice(i, 1); return true; } } return false; },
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
    case 'r_devour': { let g = 0; mine().forEach(x => { g += Math.max(0, x.pow); destroy(st, x); }); c.buff += g; break; }
    case 'r_steal': foe().forEach(x => { x.buff -= n; c.buff += n; fx.push(x.uid); }); break;
    case 'r_last_turn': if (st.turn >= st.maxTurn) c.buff += n; break;
    case 'r_if_alone': if (mine().length === 0) c.buff += n; break;
    case 'r_if_outnumbered': if (foe().length > mine().length + 1) c.buff += n; break;
    case 'r_move_enemy': { const x = pick(st, foe()); if (x) { const opts = [0, 1, 2].filter(k => k !== l && st.board[k][x.owner].length < cap(st, k)); const k = pick(st, opts);
      if (k != null) { st.board[l][x.owner].splice(st.board[l][x.owner].indexOf(x), 1); x.loc = k; st.board[k][x.owner].push(x); fx.push(x.uid); log(st, { k: 'move', id: x.id }); } } break; }
    case 'r_discard_gain': { if (st.hands[s].length) { const x = pick(st, st.hands[s]); st.hands[s].splice(st.hands[s].indexOf(x), 1); c.buff += n; } break; }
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
    case 'r_destroy_tokens': { let g = 0; mine().filter(x => D(x).token).forEach(x => { g += n; destroy(st, x); }); c.buff += g; break; }
    case 'r_tutor_high': case 'r_tutor_low': { const dk = st.decks[s]; if (dk.length && st.hands[s].length < MAXHAND) { const hi = d.ab === 'r_tutor_high', x = dk.reduce((a, b) => (hi ? D(b).cost > D(a).cost : D(b).cost < D(a).cost) ? b : a); dk.splice(dk.indexOf(x), 1); st.hands[s].push(x); } break; }
    case 'r_cost_up_foe': shuffle(st, st.hands[1 - s].slice()).slice(0, n).forEach(x => x.costMod += 1); break;
    case 'r_discard_foe': { const h = st.hands[1 - s]; if (h.length) { const x = pick(st, h); h.splice(h.indexOf(x), 1); } break; }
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
  }
  recompute(st);
  return { card: c, fx };
}
function revealOrder(st) {
  const first = standing(st) === -1 ? (rnd(st) < .5 ? 0 : 1) : standing(st);
  const turnPlays = st.played.slice();
  return [...turnPlays.filter(p => p.s === first), ...turnPlays.filter(p => p.s !== first)].map(p => p.uid);
}
function endOfTurn(st) {
  for (let l = 0; l < 3; l++) for (let s = 0; s < 2; s++) for (const c of st.board[l][s].slice()) {
    if (!c.revealed) continue; const d = D(c);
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
  }
  for (let l = 0; l < 3; l++) if (fxOn(st, l, 'grow_all')) { let hit = 0; st.board[l].forEach(side => side.forEach(c => { if (c.revealed) { c.buff += 1; hit++; } })); if (hit) log(st, { k: 'locfx', id: st.locs[l].id, l }); }
  st.played = [];
  recompute(st);
}
function revealLocation(st, l) {
  if (l < 0 || l > 2 || st.locs[l].revealed) return;
  st.locs[l].revealed = true; st.locs[l].revTurn = st.turn; const lo = L(st, l);
  if (lo.fx === 'turn7') st.maxTurn = 7;
  for (let s = 0; s < 2; s++) while (st.board[l][s].length > cap(st, l)) {
    const c = st.board[l][s].pop(), opts = [0, 1, 2].filter(k => k !== l && st.board[k][s].length < cap(st, k)), k = pick(st, opts);
    if (k != null) { c.loc = k; st.board[k][s].push(c); log(st, { k: 'move', id: c.id }); }
    else { c.loc = -1; c.revealed = false; st.hands[s].push(c); st.played = st.played.filter(p => p.uid !== c.uid); }
  }
  if (lo.fx === 'tokens') { summon(st, 0, l, lo.n); summon(st, 1, l, lo.n); log(st, { k: 'locfx', id: lo.id, l }); }
  log(st, { k: 'loc', id: lo.id });
  recompute(st);
}
function startTurn(st) {
  st.turn++;
  if (st.turn <= 3) revealLocation(st, st.turn - 1);
  for (let s = 0; s < 2; s++) {
    draw(st, s);
    const oasis = [0, 1, 2].some(l => fxOn(st, l, 'energy') && st.locs[l].revTurn < st.turn) ? 1 : 0; // el turno en que se revela no da energía: el turno 1 siempre es 1
    st.energy[s] = st.turn + st.bonus[s] + oasis + (st.fast || 0); st.bonus[s] = 0; // st.fast: energía extra por turno en el modo de partida rápida
  }
  if (st.cafe && st.turn >= 5) st.stake = Math.min(8, st.stake * 2); // café de apuestas: la apuesta se dobla sola al terminar los turnos 4 y 5 (y otra vez al acabar la partida)
  while (st.pend > 0) { st.stake = Math.min(8, st.stake * 2); st.pend--; } // un OMEN lanzado el turno anterior dobla los cubos ahora, al pasar de ronda
  recompute(st);
}
/* CUBOS EN JUEGO (como en Marvel Snap):
   - la partida empieza valiendo 1 cubo y, si se juega hasta el final, vale el doble (2);
   - cada OMEN dobla los cubos, pero solo desde el turno siguiente: quien se retira en el mismo turno pierde lo que valía antes;
   - un OMEN lanzado en el último turno cuenta si la partida se termina.
   Así: sin OMEN 1 (retirada) o 2 (final); con un OMEN 2 o 4; con los dos OMEN 4 u 8. */
function allIn(st, s) { if (st.over || st.allin) return false; st.allin = true; st.pend = Math.max(st.pend || 0, 3); return true; } // café de apuestas: la apuesta sube al máximo (8 veces) al pasar de turno
function snap(st, s) { if (st.snapped[s] || st.over) return false; st.snapped[s] = true; st.pend = (st.pend || 0) + 1; return true; }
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
    v += Math.tanh(diff / 5) * 10 + diff * 0.15;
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
}
function aiWantsSnap(st, s = 1) {
  if (st.snapped[s] || st.turn < 3 || st.over) return false;
  const v = evalState(structuredClone(st), s);
  return v > 14 + (6 - st.turn) * 2 && Math.random() < 0.7;
}
function aiWantsRetreat(st, s = 1) {
  if (st.turn < st.maxTurn - 1 || finalStake(st) < 4) return false;
  return evalState(structuredClone(st), s) < -18;
}

const canPlayAny = (st, s, c) => [0, 1, 2].some(l => canPlay(st, s, c, l));
const API = { canPlayAny, newGame, draw, canPlay, play, unplay, costOf, revealCard, revealOrder, endOfTurn, startTurn, recompute, locPower, totalPower, locWinner, standing, result, aiPlan, snap, allIn, finalStake, aiWantsSnap, aiWantsRetreat, cap, locked, findCard, D, L, allCards };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.ENG = API;
})(typeof window !== 'undefined' ? window : globalThis);

