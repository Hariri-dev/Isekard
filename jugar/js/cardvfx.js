/* ISEKARD · CardVFXManager: efectos visuales y sonoros de partida con acabado de juego de cartas profesional.
   Módulo independiente: no toca el dibujo, los datos ni las reglas de las cartas. El juego (app.js) solo le avisa de lo que pasa:
     CardVFXManager.playEffect(tipo, cartaOrigen, cartasObjetivo, opciones)   tipos: fire, electric, cosmic, destroy, ice, summon
     CardVFXManager.archetype(carta, tipoDeHabilidad)                         elige el efecto que le toca a cada carta
     CardVFXManager.land(nodo, color)       impacto al soltar una carta en el tablero
     CardVFXManager.lift() / drag(x, y, color) / drop()   al coger y arrastrar
     CardVFXManager.stat(nodo, diferencia, 'power' | 'cost')   número que cambia
     CardVFXManager.aura(nodo, 'ongoing' | 'ready', color)   aura viva en el borde
   Capas: un lienzo a pantalla completa con mezcla aditiva (la luz se suma) + clases CSS 3D en las cartas. Sonido: Web Audio, sintetizado (sin archivos).
   Rendimiento: el lienzo solo dibuja mientras hay algo vivo; tope de partículas; en móviles (html.lite) la mitad de partículas y sin inclinación 3D. */
(function (G) {
'use strict';
const D = document, LITE = () => D.documentElement.classList.contains('lite'), CALM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
const rnd = (a, b) => a + Math.random() * (b - a), eo = q => 1 - Math.pow(1 - q, 3), ei = q => q * q, eio = q => q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rgb = c => { const m = /^#([0-9a-f]{6})$/i.exec(c || ''); const v = m ? parseInt(m[1], 16) : 0xffffff; return [v >> 16 & 255, v >> 8 & 255, v & 255]; }, rgba = (c, a) => `rgba(${rgb(c).join(',')},${clamp(a, 0, 1).toFixed(3)})`;
const ctr = n => { if (Array.isArray(n)) return { x: n[0], y: n[1], w: n[2] || 100, h: (n[2] || 100) * 1.38 }; const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, r }; };

/* ================= lienzo de luz ================= */
let cv = null, g = null, W = 0, H = 0, DPR = 1, raf = 0, last = 0; const items = [], MAX = 900;
// calidad adaptativa: si los efectos bajan de ~40 fps durante un par de segundos, se pasa a modo bajo (lienzo a resolución 1x, menos partículas, sin ambiente de zonas). En móvil (html.lite) se empieza ya en 1x
let LOW = false, fN = 0, fT = 0, slow = 0; const low = () => { if (LOW) return; LOW = true; D.documentElement.classList.add('vfx-low'); fit(); ZON = []; };
const fit = () => { if (!cv) return; DPR = LOW ? .6 : LITE() ? 1 : Math.min(2, G.devicePixelRatio || 1); /* en calidad baja el lienzo se pinta a menos resolución y el navegador lo estira (la luz es difusa: apenas se nota) */ W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); };
const layer = () => { if (cv && cv.isConnected) return; cv = D.createElement('canvas'); cv.id = 'cvfx'; D.body.append(cv); g = cv.getContext('2d'); fit(); };
addEventListener('resize', fit);
const Q = () => LOW ? .3 : LITE() ? .5 : 1;
const SPR = {}; const sprite = c => { if (SPR[c]) return SPR[c]; const s = D.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.2, rgba(c, .95)); gr.addColorStop(.5, rgba(c, .3)); gr.addColorStop(1, rgba(c, 0)); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return (SPR[c] = s); };
const SMK = {}; const smokeSpr = c => { if (SMK[c]) return SMK[c]; const s = D.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, rgba(c, .55)); gr.addColorStop(.6, rgba(c, .22)); gr.addColorStop(1, rgba(c, 0)); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return (SMK[c] = s); };
const glow = (x, y, r, c, a) => { if (LOW) { if (a < .06) return; r *= .72; } if (r <= .5 || a <= 0) return; g.globalAlpha = Math.min(1, a); g.drawImage(sprite(c), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
const loop = t => { const raw = (t - (last || t)) / 1000, dt = Math.min(.05, raw); last = t; if (!LOW && raw > 0 && !D.hidden) { fN++; fT += raw; if (fN >= 45) { if (fN / fT < 40) { if (++slow >= 2) low(); } else slow = 0; fN = 0; fT = 0; } } g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; it.t += dt; if (it.t >= it.d) items.splice(i, 1); }
  // primero lo que oscurece (humo, esquirlas) y después la luz, sumada encima
  for (const pass of [0, 1]) { g.globalCompositeOperation = pass ? 'lighter' : 'source-over';
    for (let i = 0; i < items.length; i++) { const it = items[i]; if (it.t < 0 || (it.dark ? 0 : 1) !== pass) continue; try { it.f(it.t / it.d, dt, it); } catch (e) { it.t = it.d; } } }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (items.length) raf = requestAnimationFrame(loop); else { raf = 0; last = 0; g.clearRect(0, 0, W, H); } };
const push = (d, f, delay = 0, dark) => { if (items.length > (LOW ? 220 : LITE() ? 450 : MAX)) return null; layer(); const o = { t: -delay, d, f, dark }; items.push(o); if (!raf) raf = requestAnimationFrame(loop); return o; };
const later = (ms, f) => setTimeout(f, ms);

/* ---------- piezas básicas ---------- */
const sparks = (x, y, c, n, o = {}) => { n = Math.max(1, Math.round(n * Q())); for (let i = 0; i < n; i++) { const a = o.dir != null ? o.dir + rnd(-(o.spread || .6), o.spread || .6) : rnd(0, Math.PI * 2), v = rnd(160, 520) * (o.sp || 1), life = rnd(.35, .8) * (o.life || 1), wd = rnd(1.2, 2.8) * (o.w || 1), hot = Math.random() < .35;
    const p = { x: x + (o.jx ? rnd(-o.jx, o.jx) : 0), y: y + (o.jy ? rnd(-o.jy, o.jy) : 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v };
    push(life, (q, dt) => { const k = Math.pow(o.drag || .06, dt); p.vx *= k; p.vy = p.vy * k + (o.grav != null ? o.grav : 380) * dt; p.x += p.vx * dt; p.y += p.vy * dt; const f = 1 - ei(q), L = .045;
      g.strokeStyle = rgba(hot ? '#ffffff' : c, f); g.lineWidth = wd * (1 - q * .6); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * L, p.y - p.vy * L); g.stroke(); glow(p.x, p.y, wd * 4, c, f * .55); }, o.delay || 0); } };
const motes = (x, y, c, n, rad, o = {}) => { n = Math.max(1, Math.round(n * Q())); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), r = rnd(0, rad), p = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * (o.flat || .6) }, vy = rnd(-90, -30) * (o.rise || 1), vx = rnd(-18, 18), s = rnd(3, 7) * (o.size || 1), ph = rnd(0, 6);
    push(rnd(.7, 1.3) * (o.life || 1), (q, dt) => { p.x += (vx + Math.sin(ph + q * 9) * 14) * dt; p.y += vy * dt; glow(p.x, p.y, s * (1 - q * .4), c, Math.sin(q * Math.PI) * .95); }, rnd(0, .25) + (o.delay || 0)); } };
const flash = (x, y, r, c, d = .35, delay = 0) => push(d, q => { glow(x, y, r * (.6 + eo(q) * .7), c, (1 - q) * 1.1); glow(x, y, r * .45 * (1 - q * .5), '#ffffff', (1 - q) * .9); }, delay);
const shock = (x, y, R, c, d = .6, delay = 0, w = .16) => push(d, q => { const r = R * (.12 + .88 * eo(q)), lw = Math.max(.5, R * w * (1 - q)); g.lineWidth = lw * 2.2; g.strokeStyle = rgba(c, (1 - q) * .35); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  g.lineWidth = lw; g.strokeStyle = rgba(c, (1 - q) * .95); g.stroke(); g.lineWidth = Math.max(.5, lw * .35); g.strokeStyle = rgba('#ffffff', (1 - q) * .8); g.beginPath(); g.arc(x, y, r * .97, 0, Math.PI * 2); g.stroke(); }, delay);
const smoke = (x, y, c, n, o = {}) => { n = Math.max(1, Math.round(n * Q())); for (let i = 0; i < n; i++) { const p = { x: x + rnd(-10, 10), y: y + rnd(-10, 10) }, vx = rnd(-40, 40), vy = rnd(-70, -20), s0 = rnd(14, 26) * (o.size || 1), rot = rnd(0, 6);
    push(rnd(.8, 1.4), (q, dt) => { p.x += vx * dt; p.y += vy * dt; const s = s0 * (1 + q * 1.6); g.globalAlpha = Math.sin(q * Math.PI) * (o.a || .55); g.save(); g.translate(p.x, p.y); g.rotate(rot + q); g.drawImage(smokeSpr(c), -s, -s, s * 2, s * 2); g.restore(); g.globalAlpha = 1; }, rnd(0, .15) + (o.delay || 0), true); } };
// rayo fractal (desplazamiento del punto medio) con ramas
const zig = (a, b, dsp, out) => { if (dsp < 5) { out.push(b); return; } const m = [(a[0] + b[0]) / 2 + rnd(-dsp, dsp), (a[1] + b[1]) / 2 + rnd(-dsp, dsp)]; zig(a, m, dsp / 2, out); zig(m, b, dsp / 2, out); };
const strokePath = (P, w, c, a) => { g.strokeStyle = rgba(c, a); g.lineWidth = w; g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); };
const lightning = (A, B, c, d = .5, delay = 0) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); let path = null, br = [], k = -1;
  const make = () => { path = [A]; zig(A, B, L * .2, path); br = []; for (let i = 0; i < 3; i++) { const s = path[Math.floor(rnd(.2, .8) * path.length)], an = Math.atan2(B[1] - A[1], B[0] - A[0]) + rnd(-1.1, 1.1), e = [s[0] + Math.cos(an) * L * rnd(.15, .35), s[1] + Math.sin(an) * L * rnd(.15, .35)], p2 = [s]; zig(s, e, L * .07, p2); br.push(p2); } };
  push(d, q => { const f = Math.floor(q * 6); if (f !== k) { k = f; make(); } const strobe = (f % 2 ? .55 : 1) * (1 - q * .7); strokePath(path, 16, c, strobe * .22); strokePath(path, 6, c, strobe * .9); strokePath(path, 2.2, '#ffffff', strobe);
    br.forEach(p2 => { strokePath(p2, 3.5, c, strobe * .6); strokePath(p2, 1.2, '#ffffff', strobe * .8); }); glow(A[0], A[1], 30, c, strobe); glow(B[0], B[1], 40, c, strobe); }, delay); };
// tiembla la cámara (el tablero entero) un instante
const shake = (k = 1) => { if (CALM) return; const n = D.getElementById('game') || D.body; n.style.setProperty('--cvk', k); n.classList.remove('cv-shake'); void n.offsetWidth; n.classList.add('cv-shake'); later(420, () => n.classList.remove('cv-shake')); };
const strobe = (c, a = .18) => { if (CALM) return; const f = D.createElement('div'); f.className = 'cv-strobe'; f.style.setProperty('--c', c); f.style.setProperty('--a', a); D.body.append(f); later(420, () => f.remove()); };
const cls = (n, k, ms) => { if (!n || Array.isArray(n)) return; n.classList.remove(k); void n.offsetWidth; n.classList.add(k); later(ms, () => n.classList.remove(k)); };

/* ================= sonido sintetizado ================= */
const AUD = () => { const A = G.AUDIO && G.AUDIO.state; return A && A.ctx && A.sfxOn && !A.muted && A.sfxGain ? A : null; };
const NB = {}; const noiseBuf = (c, s) => { if (NB[s]) return NB[s]; const n = Math.round(c.sampleRate * s), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return (NB[s] = b); };
const osc = (A, type, f0, f1, t, d, v, at = .005) => { const c = A.ctx, o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + d); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(v, t + at); e.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(e); e.connect(A.sfxGain); o.start(t); o.stop(t + d + .03); };
const nz = (A, t, d, v, ft = 'bandpass', f0 = 1200, f1, qv = 1, at = .004) => { const c = A.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = noiseBuf(c, 2); f.type = ft; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + d); f.Q.value = qv;
  e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(v, t + at); e.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(e); e.connect(A.sfxGain); s.start(t, rnd(0, 1.5)); s.stop(t + d + .03); };
const SND = {
  lift: (A, t) => { nz(A, t, .16, .12, 'bandpass', 600, 2400, 1.2, .02); osc(A, 'sine', 320, 520, t, .12, .06); },
  whoosh: (A, t) => nz(A, t, .22, .1, 'bandpass', 500, 1800, .9, .05),
  land: (A, t) => { osc(A, 'sine', 140, 42, t, .34, .55, .003); nz(A, t, .09, .35, 'lowpass', 2200, 300, .7); nz(A, t + .01, .05, .18, 'highpass', 3000, null, .7); osc(A, 'triangle', 90, 60, t, .2, .2); },
  fire: (A, t) => { nz(A, t, .45, .2, 'bandpass', 300, 1600, .7, .08); },
  boom: (A, t) => { osc(A, 'sine', 110, 30, t, .6, .6, .004); nz(A, t, .6, .45, 'lowpass', 1600, 120, .5); nz(A, t + .02, .25, .2, 'bandpass', 2500, 600, .6); },
  zap: (A, t) => { for (let i = 0; i < 6; i++) nz(A, t + i * .045 + rnd(0, .02), .05, .26, 'highpass', 2500 + rnd(0, 3000), null, 1.5, .002); osc(A, 'sawtooth', 1800, 120, t, .28, .08); osc(A, 'square', 60, 50, t, .3, .06); },
  arcane: (A, t) => { [0, 4, 7, 11, 14].forEach((k, i) => { const f = 440 * Math.pow(2, (k + 3) / 12); osc(A, 'sine', f, null, t + i * .06, .9, .07, .02); osc(A, 'sine', f * 2.01, null, t + i * .06, .5, .025, .02); }); nz(A, t, .7, .05, 'highpass', 6000, 9000, .5, .2); },
  slash: (A, t) => { nz(A, t, .22, .4, 'highpass', 1800, 7000, .8, .003); osc(A, 'triangle', 2400, 900, t + .02, .35, .06); osc(A, 'sine', 3800, 3600, t + .03, .5, .03); osc(A, 'sine', 90, 40, t, .25, .3); },
  ice: (A, t) => { [0, 7, 12, 19, 24].forEach((k, i) => osc(A, 'triangle', 1318 * Math.pow(2, k / 12), null, t + i * .05 + rnd(0, .02), .4, .06, .002)); nz(A, t, .18, .15, 'highpass', 4000, null, .7, .002); nz(A, t + .25, .5, .06, 'bandpass', 3000, 1500, .5, .1); },
  portal: (A, t) => { osc(A, 'sine', 120, 480, t, .7, .18, .15); osc(A, 'sawtooth', 60, 240, t, .7, .05, .2); nz(A, t, .7, .08, 'bandpass', 300, 2400, 2, .3); osc(A, 'sine', 90, 40, t + .62, .3, .35, .004); },
  up: (A, t) => { osc(A, 'triangle', 660, null, t, .12, .14); osc(A, 'triangle', 990, null, t + .07, .18, .14); osc(A, 'sine', 1980, null, t + .1, .3, .04); },
  down: (A, t) => { osc(A, 'square', 330, 180, t, .22, .08); osc(A, 'sine', 120, 60, t, .2, .2); }
};
const sfx = k => { const A = AUD(); if (!A || !SND[k]) return; try { SND[k](A, A.ctx.currentTime + .005); } catch (e) {} };

/* ================= efectos por arquetipo ================= */
const COL = { fire: '#ff7a2a', electric: '#7af0ff', cosmic: '#c58aff', cosmic2: '#ffd76a', destroy: '#ff2a4a', shadow: '#9a5cff', ice: '#9fe8ff', summon: '#8fb8ff' };
const targetsOf = (src, T) => (T || []).filter(Boolean).filter(n => n !== src).map(ctr);
const FX = {
  // bola de fuego con estela de brasas y humo; explosión ígnea al impactar
  fire(S, T, o) { const c = o.col || COL.fire, list = T.length ? T : [{ x: S.x, y: S.y - S.h * .9, w: S.w, h: S.h, air: true }]; sfx('fire'); flash(S.x, S.y, S.w * .6, c, .3);
    list.forEach((t, i) => { const d = .5, dl = i * .12, a = [S.x, S.y - S.h * .15], b = [t.x, t.y], cx = (a[0] + b[0]) / 2, cy = Math.min(a[1], b[1]) - Math.abs(b[0] - a[0]) * .25 - 40; let lx = a[0], ly = a[1];
      push(d, q => { const e = eio(q), u = 1 - e, x = u * u * a[0] + 2 * u * e * cx + e * e * b[0], y = u * u * a[1] + 2 * u * e * cy + e * e * b[1]; for (let k = 0; k < 3; k++) { const m = k / 3, px = lx + (x - lx) * m, py = ly + (y - ly) * m; glow(px + rnd(-4, 4), py + rnd(-4, 4), rnd(10, 18), '#ff4a1a', .5); } lx = x; ly = y;
        glow(x, y, 34, c, 1); glow(x, y, 18, '#ffe9a8', 1); glow(x, y, 9, '#ffffff', 1); if (Math.random() < .8) sparks(x, y, '#ffb04a', 1, { sp: .25, grav: -60, life: .8, w: .8 }); if (Math.random() < .25 * Q()) smoke(x, y, '#2a1a14', 1, { size: .6, a: .35 }); }, dl);
      later((d + dl) * 1000, () => { flash(b[0], b[1], 90, c, .45); flash(b[0], b[1], 50, '#ffe27a', .3); shock(b[0], b[1], t.w * .9, '#ff9a3a', .5, 0, .2); sparks(b[0], b[1], '#ffb04a', 28, { sp: 1.1, grav: 520 }); sparks(b[0], b[1], '#ff4a1a', 14, { sp: .7, grav: -120, life: 1.2 });
        for (let k = 0; k < Math.round(10 * Q()); k++) { const p = { x: b[0] + rnd(-20, 20), y: b[1] + rnd(-20, 20) }, vy = rnd(-120, -40), s = rnd(14, 28); push(rnd(.4, .7), (q, dt) => { p.y += vy * dt; glow(p.x, p.y, s * (1 - q * .5), q < .4 ? '#ffd76a' : '#ff4a1a', 1 - q); }); }
        smoke(b[0], b[1], '#24140f', 8, { size: 1.2 }); if (!t.air) { sfx('boom'); shake(o.heavy ? 1.3 : .8); cls(t.node, 'cv-hit', 520); } }); }); },
  // rayos fractales instantáneos, en cadena de carta a carta, con destellos estroboscópicos
  electric(S, T, o) { const c = o.col || COL.electric, chain = [[S.x, S.y], ...T.map(t => [t.x, t.y])]; sfx('zap'); strobe(c, .14); flash(S.x, S.y, S.w * .7, c, .35);
    if (chain.length < 2) { for (let i = 0; i < 4; i++) { const an = rnd(0, 6.28); lightning([S.x, S.y], [S.x + Math.cos(an) * S.w, S.y + Math.sin(an) * S.w], c, .35, i * .05); } shock(S.x, S.y, S.w, c, .5); return; }
    for (let i = 1; i < chain.length; i++) { const dl = (i - 1) * .08; lightning(chain[o.fan ? 0 : i - 1], chain[i], c, .5, dl); later(dl * 1000 + 40, () => { const t = T[i - 1]; flash(t.x, t.y, t.w * .7, c, .3); sparks(t.x, t.y, c, 16, { grav: 300 }); sparks(t.x, t.y, '#ffffff', 6, { sp: .6 }); cls(t.node, 'cv-zapped', 520); }); }
    shake(.5); },
  // vórtice púrpura y dorado, anillos rúnicos girando, haces de luz que suben y crepitar de energía
  cosmic(S, T, o) { const c = o.col || COL.cosmic, c2 = o.col2 || COL.cosmic2; sfx('arcane'); const R = S.w * .85;
    push(1.1, q => { const a = Math.sin(q * Math.PI); for (let i = 0; i < 3; i++) { const r = R * (.55 + i * .22) * (.6 + eo(Math.min(1, q * 2)) * .4), sp = (i % 2 ? -1 : 1) * (2 + i) * q;
        g.lineWidth = 1.6; g.strokeStyle = rgba(i === 1 ? c2 : c, a * .9); g.beginPath(); g.ellipse(S.x, S.y, r, r * .42, 0, 0, Math.PI * 2); g.stroke();
        const n = 10 + i * 4; for (let k = 0; k < n; k++) { const an = sp + k / n * Math.PI * 2, x = S.x + Math.cos(an) * r, y = S.y + Math.sin(an) * r * .42; g.save(); g.translate(x, y); g.rotate(an + Math.PI / 2); g.strokeStyle = rgba(i === 1 ? c2 : c, a); g.lineWidth = 1.4; g.beginPath();
          const rk = (k * 7 + i) % 4; if (rk === 0) { g.moveTo(-3, -4); g.lineTo(0, 4); g.lineTo(3, -4); } else if (rk === 1) { g.moveTo(0, -5); g.lineTo(0, 5); g.moveTo(-3, -1); g.lineTo(3, 1); } else if (rk === 2) { g.arc(0, 0, 3, 0, Math.PI * 1.5); } else { g.moveTo(-3, 4); g.lineTo(0, -4); g.lineTo(3, 4); g.moveTo(-2, 1); g.lineTo(2, 1); } g.stroke(); g.restore(); } }
      for (let k = 0; k < 5; k++) { const an = q * 9 + k * 1.256, r = R * .5 * (1 - q * .6); glow(S.x + Math.cos(an) * r, S.y + Math.sin(an) * r * .5, 10, k % 2 ? c2 : c, a); } glow(S.x, S.y, R * .7, c, a * .7); glow(S.x, S.y, R * .3, '#ffffff', a * .5); });
    krackle(S.x, S.y, c, R * 1.1, 0); krackle(S.x, S.y, c2, R * .9, .25);
    (T.length ? T : [S]).forEach((t, i) => { const dl = .25 + i * .1; if (t !== S) beamArc([S.x, S.y], [t.x, t.y], c2, dl);
      later((dl + (t !== S ? .3 : 0)) * 1000, () => { pillar(t.x, t.y, t.w, t.h, c, c2); motes(t.x, t.y + t.h * .3, c2, 16, t.w * .5, { rise: 1.4 }); cls(t.node, 'cv-blessed', 900); }); }); },
  // tajo diagonal afilado que atraviesa la carta; vibra y se rompe en esquirlas oscuras
  destroy(S, T, o) { const c = o.col || (o.shadow ? COL.shadow : COL.destroy), list = T.length ? T : [S]; sfx('slash');
    list.forEach((t, i) => { const dl = i * .1, L = Math.hypot(t.w, t.h) * 1.25, an = -.9 + rnd(-.15, .15), dx = Math.cos(an), dy = Math.sin(an), x0 = t.x - dx * L / 2, y0 = t.y - dy * L / 2;
      push(.42, q => { const e = eo(Math.min(1, q * 2.2)), f = q > .45 ? 1 - (q - .45) / .55 : 1, hx = x0 + dx * L * e, hy = y0 + dy * L * e, tx = x0 + dx * L * Math.max(0, e - .5), ty = y0 + dy * L * Math.max(0, e - .5);
        g.strokeStyle = rgba(c, f * .5); g.lineWidth = 14 * f; g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx, hy); g.stroke(); g.strokeStyle = rgba(c, f); g.lineWidth = 5 * f; g.stroke(); g.strokeStyle = rgba('#ffffff', f); g.lineWidth = 1.8; g.stroke(); glow(hx, hy, 26, c, f); }, dl);
      later(dl * 1000 + 120, () => { cls(t.node, 'cv-cut', 600); shards(t, o.shadow ? '#1a0b30' : '#2a0610', c); sparks(t.x, t.y, c, 22, { dir: an, spread: .5, sp: 1.2, grav: 300 }); sparks(t.x, t.y, c, 10, { dir: an + Math.PI, spread: .5, sp: .8, grav: 300 }); flash(t.x, t.y, t.w * .6, c, .25); smoke(t.x, t.y, '#120818', 6, { size: .9, a: .5 }); shake(.9); }); }); },
  // cristales de escarcha que crecen desde los bordes, niebla fría y destellos que sellan la carta
  ice(S, T, o) { const c = o.col || COL.ice, list = T.length ? T : [S]; sfx('ice');
    list.forEach((t, i) => { const dl = i * .1, x0 = t.x - t.w / 2, y0 = t.y - t.h / 2, n = Math.round(22 * Q()) + 6, cr = [];
      for (let k = 0; k < n; k++) { const side = k % 4, u = rnd(.05, .95), px = side === 0 ? x0 + t.w * u : side === 1 ? x0 + t.w : side === 2 ? x0 + t.w * u : x0, py = side === 0 ? y0 : side === 1 ? y0 + t.h * u : side === 2 ? y0 + t.h : y0 + t.h * u, inx = t.x - px, iny = t.y - py, l = Math.hypot(inx, iny) || 1;
        cr.push({ px, py, a: Math.atan2(iny, inx) + rnd(-.6, .6), len: rnd(.12, .3) * Math.min(t.w, t.h), wd: rnd(4, 9), dl: rnd(0, .25) }); }
      push(1.3, q => { const f = q > .75 ? 1 - (q - .75) / .25 : 1; cr.forEach(k => { const e = eo(clamp((q - k.dl) / .3, 0, 1)); if (!e) return; const L = k.len * e, ex = k.px + Math.cos(k.a) * L, ey = k.py + Math.sin(k.a) * L, nx = -Math.sin(k.a) * k.wd, ny = Math.cos(k.a) * k.wd;
          g.fillStyle = rgba(c, .22 * f); g.strokeStyle = rgba('#e8fbff', .85 * f); g.lineWidth = 1.2; g.beginPath(); g.moveTo(k.px + nx, k.py + ny); g.lineTo(ex, ey); g.lineTo(k.px - nx, k.py - ny); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(k.px, k.py); g.lineTo(ex, ey); g.strokeStyle = rgba('#ffffff', .6 * f); g.stroke(); });
        g.strokeStyle = rgba(c, .8 * f * Math.min(1, q * 4)); g.lineWidth = 2.5; g.strokeRect(x0 + 2, y0 + 2, t.w - 4, t.h - 4); if (Math.random() < .5) glow(x0 + rnd(0, t.w), y0 + rnd(0, t.h), rnd(4, 9), '#ffffff', f); }, dl);
      later(dl * 1000, () => { smoke(t.x, t.y + t.h * .3, '#cfefff', 8, { size: 1.3, a: .28 }); flash(t.x, t.y, t.w * .6, c, .3); sparks(t.x, t.y, '#e8fbff', 12, { sp: .5, grav: 60, life: 1.2, w: .8 }); cls(t.node, 'cv-frozen', 1300); }); }); },
  // portal dimensional que gira en el destino; la carta sale de él con una onda de choque
  summon(S, T, o) { const c = o.col || COL.summon, list = T.length ? T : [S]; sfx('portal');
    list.forEach((t, i) => { const dl = i * .12, R = t.w * .75;
      push(.95, q => { const a = Math.sin(q * Math.PI), r = R * (.25 + eo(Math.min(1, q * 1.6)) * .75); for (let k = 0; k < 4; k++) { const s = q * 8 + k * 1.57; g.lineWidth = 5 * a + 1; g.strokeStyle = rgba(k % 2 ? '#ffffff' : c, a * (k % 2 ? .7 : 1)); g.beginPath(); g.ellipse(t.x, t.y + t.h * .1, r * (1 - k * .14), r * .38 * (1 - k * .14), 0, s, s + 1.8); g.stroke(); }
        glow(t.x, t.y + t.h * .1, r * .9, c, a * .8); glow(t.x, t.y + t.h * .1, r * .35, '#ffffff', a * .7); }, dl);
      for (let k = 0; k < Math.round(20 * Q()); k++) { const a0 = rnd(0, 6.28), r0 = R * rnd(.8, 1.4); push(rnd(.5, .7), q => { const r = r0 * (1 - eo(q)), an = a0 + q * 6; glow(t.x + Math.cos(an) * r, t.y + t.h * .1 + Math.sin(an) * r * .4, 5, c, Math.sin(q * Math.PI)); }, dl + rnd(0, .25)); }
      later((dl + .55) * 1000, () => { cls(t.node, 'cv-emerge', 700); shock(t.x, t.y, R * 1.3, c, .6, 0, .18); sparks(t.x, t.y, c, 18, { grav: 260 }); flash(t.x, t.y, R * .7, c, .3); shake(.6); }); }); }
};
// crepitar de energía (racimos de puntos de luz que estallan y se apagan)
function krackle(x, y, c, R, delay) { const n = Math.round(9 * Q()); for (let k = 0; k < n; k++) { const an = rnd(0, 6.28), r = rnd(.3, 1) * R, cx = x + Math.cos(an) * r, cy = y + Math.sin(an) * r * .7, dots = Array.from({ length: 5 }, () => [rnd(-9, 9), rnd(-9, 9), rnd(2, 5)]);
    push(rnd(.35, .6), q => { const a = q < .3 ? q / .3 : 1 - (q - .3) / .7; dots.forEach(d => { g.fillStyle = rgba('#ffffff', a); g.beginPath(); g.arc(cx + d[0], cy + d[1], d[2] * .45, 0, 6.28); g.fill(); glow(cx + d[0], cy + d[1], d[2] * 3, c, a * .8); }); }, delay + rnd(0, .5)); } }
// haz de luz que sube sobre una carta
function pillar(x, y, w, h, c, c2) { push(.85, q => { const a = Math.sin(q * Math.PI), bot = y + h * .5, top = y - h * (.6 + eo(q) * 1.4), wd = w * .7 * (1 - q * .35), hh = bot - top;
  g.globalAlpha = a * .75; g.drawImage(sprite(c), x - wd / 2, top, wd, hh); g.globalAlpha = a * .6; g.drawImage(sprite(c2), x - wd * .25, top + hh * .1, wd * .5, hh * .9); g.globalAlpha = a * .5; g.drawImage(sprite('#ffffff'), x - wd * .08, top + hh * .15, wd * .16, hh * .8); g.globalAlpha = 1;
  for (let k = 0; k < 3; k++) { const yy = bot - ((q * 1.6 + k / 3) % 1) * hh; glow(x + Math.sin(yy * .05 + k) * wd * .2, yy, 6, c2, a); } }); shock(x, y + h * .45, w * .6, c2, .5, 0, .12); }
// haz curvo de una carta a otra (potenciar)
function beamArc(a, b, c, delay) { const cx = (a[0] + b[0]) / 2, cy = Math.min(a[1], b[1]) - 60; const pts = [];
  push(.45, q => { const e = eio(q), u = 1 - e, x = u * u * a[0] + 2 * u * e * cx + e * e * b[0], y = u * u * a[1] + 2 * u * e * cy + e * e * b[1]; pts.push([x, y]); if (pts.length > 18) pts.shift(); pts.forEach((p, i) => glow(p[0], p[1], 6 + i * .9, c, i / pts.length * .8)); glow(x, y, 20, '#ffffff', .8); }, delay); }
// esquirlas oscuras (la carta se rompe)
function shards(t, dark, edge) { const n = Math.round(18 * Q()); for (let k = 0; k < n; k++) { const p = { x: t.x + rnd(-t.w * .4, t.w * .4), y: t.y + rnd(-t.h * .4, t.h * .4) }, vx = rnd(-260, 260), vy = rnd(-320, -60), rot = rnd(0, 6), vr = rnd(-10, 10), s = rnd(5, 13), pts = [[rnd(-1, -.4), rnd(-1, -.2)], [rnd(.4, 1), rnd(-.6, 0)], [rnd(-.2, .4), rnd(.5, 1)]];
    push(rnd(.6, 1), (q, dt) => { p.x += vx * dt; p.y += vy * dt + 600 * q * dt; const r = rot + vr * q * .1 + vr * q; g.save(); g.translate(p.x, p.y); g.rotate(r); g.globalAlpha = 1 - q; g.fillStyle = dark; g.strokeStyle = edge; g.lineWidth = 1.2; g.beginPath(); pts.forEach((v, i) => i ? g.lineTo(v[0] * s, v[1] * s) : g.moveTo(v[0] * s, v[1] * s)); g.closePath(); g.fill(); g.stroke(); g.restore(); g.globalAlpha = 1; }, 0, true); } }

/* ================= interfaz pública ================= */
const M = {
  playEffect(type, src, targets, o = {}) { const f = FX[type]; if (!f || !src) return false; const S = ctr(src); S.node = Array.isArray(src) ? null : src; const T = (targets || []).filter(Boolean).filter(n => n !== src).map(n => { const c = ctr(n); c.node = Array.isArray(n) ? null : n; return c; });
    try { f(S, T, o); } catch (e) { console.warn('[vfx]', e); } return true; },
  // qué efecto le toca a cada carta: sale del tipo de su habilidad, ajustado por su facción y coste (siempre el mismo para la misma carta)
  archetype(card, kind) { const fac = card && card.faction, hot = fac === 'brasa' || fac === 'sol', cold = fac === 'escarcha' || fac === 'marea';
    const base = { bolt: hot ? 'fire' : 'electric', steal: 'electric', quake: 'fire', curse: cold ? 'ice' : 'destroy', slash: 'destroy', devour: 'destroy', lock: 'ice', buff: 'cosmic', aura: 'cosmic', self: hot ? 'fire' : cold ? 'ice' : 'cosmic', energy: 'cosmic', hand: 'cosmic', draw: 'cosmic', summon: 'summon', wind: 'summon' }[kind];
    if (!base) return null; const o = { heavy: card && card.cost >= 5 };
    if (base === 'electric' && fac === 'sol') o.col = '#ffe27a'; if (base === 'destroy' && (fac === 'nebula' || kind === 'curse' || kind === 'devour')) o.shadow = true; if (base === 'cosmic' && fac === 'brote') { o.col = '#5fe38a'; o.col2 = '#ffe27a'; } if (base === 'cosmic' && cold) { o.col = '#7ab8ff'; o.col2 = '#e8fbff'; }
    return { type: base, o }; },
  // impacto al soltar la carta: sube, cae golpeando, tiembla la cámara, onda y chispas desde los bordes
  land(node, col) { if (!node) return; const c = col || '#ffffff'; cls(node, 'cv-land', 620); sfx('whoosh');
    later(300, () => { const r = node.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; sfx('land'); shake(.55); shock(x, y, r.width * 1.05, c, .5, 0, .12); flash(x, y + r.height * .3, r.width * .55, c, .25);
      const n = Math.round(26 * Q()); for (let k = 0; k < n; k++) { const side = k % 4, u = Math.random(), px = side === 0 ? r.left + r.width * u : side === 1 ? r.right : side === 2 ? r.left + r.width * u : r.left, py = side === 0 ? r.top : side === 1 ? r.top + r.height * u : side === 2 ? r.bottom : r.top + r.height * u, dir = Math.atan2(py - y, px - x);
        sparks(px, py, c, 1, { dir, spread: .3, sp: .55, grav: 220, life: .7 }); }
      smoke(x, r.bottom - 6, '#d8ccff', 5, { size: .8, a: .16 }); }); },
  lift() { sfx('lift'); },
  drop() {},
  // estela de energía mientras se arrastra una carta
  drag(x, y, col) { if (LITE()) return; const c = col || '#9fd8ff'; push(.45, q => { glow(x, y, 16 * (1 - q), c, (1 - q) * .55); }); if (Math.random() < .35) sparks(x + rnd(-30, 30), y + rnd(-40, 40), c, 1, { sp: .15, grav: -40, life: .7, w: .7 }); },
  // número que cambia: salto elástico, destello y partículas (verde/dorado si mejora, rojo si empeora)
  stat(node, d, kind = 'power') { if (!node || !d) return; const good = kind === 'cost' ? d < 0 : d > 0, c = good ? (kind === 'cost' ? '#ffd76a' : '#5fff8f') : '#ff4a5a', r = node.getBoundingClientRect();
    const x = kind === 'cost' ? r.left + r.width * .14 : r.right - r.width * .14, y = r.top + r.width * .14; cls(node, good ? 'cv-num-up' : 'cv-num-down', 900); if (kind === 'cost') cls(node, 'cv-cost', 900);
    flash(x, y, r.width * .32, c, .4); shock(x, y, r.width * .4, c, .5, 0, .14); if (good) motes(x, y, c, 10, r.width * .2, { rise: 1.6, size: .9 }); else sparks(x, y, c, 10, { dir: Math.PI / 2, spread: 1, sp: .5, grav: 500 }); sfx(good ? 'up' : 'down'); },
  // aura viva en el borde (continuo: ámbar; lista para jugar: azul)
  aura(node, kind, col) { if (!node || node.querySelector('.cv-aura')) return; const a = D.createElement('div'); a.className = 'cv-aura ' + kind; if (col) a.style.setProperty('--ac', col); node.append(a); }
};

/* ================= inclinación 3D con brillo especular (mano y tablero) ================= */
// La carta entera se inclina hacia el ratón; encima flotan, a distintas alturas, el brillo holográfico y el reflejo especular, y la sombra se aleja al levantarla.
// La ilustración de la carta es un único dibujo: no se separa, se levanta entera.
const tiltSel = '#hand .card, #board .card[data-uid]:not(.staged)';
let tcur = null;
const addLayers = c => { const tl = c.querySelector('.tilt'); if (!tl || tl.querySelector('.cv-spec')) return tl; const h = D.createElement('div'); h.className = 'cv-holo'; const s = D.createElement('div'); s.className = 'cv-spec'; tl.append(h, s); return tl; };
const VARS = ['--tx', '--ty', '--mx', '--my', '--ta', '--sx', '--sy'], setT = (c, tx, ty, mx, my, ta) => { const s = c.style; s.setProperty('--tx', tx.toFixed(2) + 'deg'); s.setProperty('--ty', ty.toFixed(2) + 'deg'); s.setProperty('--mx', mx.toFixed(1) + '%'); s.setProperty('--my', my.toFixed(1) + '%'); s.setProperty('--ta', ta.toFixed(2)); s.setProperty('--sx', (-ty * .7).toFixed(1) + 'px'); s.setProperty('--sy', (16 + tx * .5).toFixed(1) + 'px'); };
const resetTilt = c => { if (!c) return; c.classList.remove('cv-tilt'); VARS.forEach(k => c.style.removeProperty(k)); };
D.addEventListener('pointermove', e => { if (LITE() || e.pointerType === 'touch') return; const c = e.target.closest && e.target.closest(tiltSel); if (c !== tcur) { resetTilt(tcur); tcur = c; } if (!c || c.classList.contains('cback')) return;
  const tl = addLayers(c); if (!tl) return; const r = c.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1); c.classList.add('cv-tilt'); setT(c, (.5 - y) * 22, (x - .5) * 26, x * 100, y * 100, Math.hypot(x - .5, y - .5) * 1.6); }, { passive: true });
D.addEventListener('pointerleave', () => { resetTilt(tcur); tcur = null; });
// la carta que se arrastra se balancea según la velocidad (como si tuviera peso) y lleva aura en el borde
let gl = null, gv = 0, gx = 0, gt = 0;
M.ghost = (node, x) => { if (node !== gl) { gl = node; gx = x; gv = 0; if (node) { node.classList.add('cv-drag'); addLayers(node); } } if (!node) return; const now = performance.now(), dt = Math.max(1, now - (gt || now)); gt = now; gv = gv * .8 + ((x - gx) / dt) * .2; gx = x; setT(node, 8, clamp(gv * 14, -24, 24), 50 + clamp(gv * 40, -40, 40), 30, .6); };

/* ================= EXPANSIÓN: firma visual de cada carta nueva, creación de cartas y zonas ================= */
Object.assign(SND, {
  tick: (A, t) => { for (let i = 0; i < 6; i++) osc(A, 'square', i % 2 ? 1500 : 1900, null, t + i * .07, .03, .05, .001); nz(A, t + .42, .35, .12, 'bandpass', 4000, 300, 1.5, .05); },
  gallop: (A, t) => { for (let i = 0; i < 6; i++) { osc(A, 'sine', 120, 50, t + i * .11 + (i % 2) * .04, .12, .3, .002); nz(A, t + i * .11, .05, .08, 'bandpass', 900, null, 2, .002); } },
  wind: (A, t) => { nz(A, t, .6, .18, 'bandpass', 400, 2600, 1.5, .12); nz(A, t + .1, .5, .08, 'bandpass', 1800, 600, 3, .1); },
  suck: (A, t) => { osc(A, 'sine', 600, 40, t, .7, .25, .02); nz(A, t, .7, .15, 'lowpass', 3000, 150, 1, .05); osc(A, 'sine', 50, 30, t + .65, .3, .4, .003); },
  plasma: (A, t) => { osc(A, 'sawtooth', 80, 900, t, .45, .08, .05); osc(A, 'sine', 160, 30, t + .45, .6, .55, .003); nz(A, t + .45, .5, .35, 'lowpass', 5000, 200, .5); },
  create: (A, t) => { [0, 5, 9, 12].forEach((k, i) => osc(A, 'sine', 880 * Math.pow(2, k / 12), null, t + i * .05, .45, .06, .01)); nz(A, t, .4, .05, 'highpass', 5000, 9000, .7, .1); },
  zone: (A, t) => { osc(A, 'sine', 70, 140, t, .9, .3, .08); [0, 7, 12].forEach((k, i) => osc(A, 'triangle', 330 * Math.pow(2, k / 12), null, t + .25 + i * .04, 1.1, .05, .05)); nz(A, t, .5, .12, 'bandpass', 300, 3000, .8, .2); },
  shield: (A, t) => { osc(A, 'triangle', 1200, 1600, t, .4, .08, .005); osc(A, 'sine', 2400, null, t + .02, .6, .03, .01); },
  slam: (A, t) => { osc(A, 'sine', 90, 25, t, .8, .7, .003); nz(A, t, .7, .5, 'lowpass', 1200, 80, .6); nz(A, t + .05, .3, .2, 'bandpass', 600, 200, 1); },
  rise: (A, t) => { osc(A, 'sine', 300, 1200, t, .8, .12, .1); [0, 4, 7, 12, 16].forEach((k, i) => osc(A, 'triangle', 523 * Math.pow(2, k / 12), null, t + .3 + i * .07, .5, .05, .01)); }
});
const P = n => { if (!n) return null; const c = ctr(n); c.node = Array.isArray(n) ? null : n; return c; };
const handPt = () => { const h = D.getElementById('hand'), r = h && h.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height * .55, w: 110, h: 150 } : { x: innerWidth / 2, y: innerHeight - 90, w: 110, h: 150 }; };
const ghostCard = (x, y, w, h, col, a, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = rgba(col, a); g.lineWidth = 2; g.fillStyle = rgba(col, a * .18); g.beginPath(); g.roundRect ? g.roundRect(-w / 2, -h / 2, w, h, w * .08) : g.rect(-w / 2, -h / 2, w, h); g.fill(); g.stroke(); g.restore(); };
const bez = (a, c, b, e) => { const u = 1 - e; return [u * u * a[0] + 2 * u * e * c[0] + e * e * b[0], u * u * a[1] + 2 * u * e * c[1] + e * e * b[1]]; };

// ---- firma de cada carta (VFXRegistry[id]) ----
const REG = {
  // Piromago: dos bolas de fuego que giran una alrededor de la otra hasta cada objetivo
  vx01(S, T) { sfx('fire'); const list = T.length ? T : [{ x: S.x, y: S.y - S.h, w: S.w, h: S.h, air: 1 }];
    list.forEach((t, i) => { const a = [S.x, S.y - S.h * .2], b = [t.x, t.y], c = [(a[0] + b[0]) / 2 + rnd(-60, 60), Math.min(a[1], b[1]) - 90], dl = i * .15;
      push(.6, q => { const e = eio(q), m = bez(a, c, b, e), ang = q * 22; for (let k = 0; k < 2; k++) { const ox = Math.cos(ang + k * Math.PI) * 14 * (1 - q * .5), oy = Math.sin(ang + k * Math.PI) * 14 * (1 - q * .5), x = m[0] + ox, y = m[1] + oy;
        glow(x, y, 22, k ? '#ff4a1a' : '#ffb04a', 1); glow(x, y, 8, '#ffffff', .9); if (Math.random() < .6 * Q()) glow(x - ox * 2 + rnd(-5, 5), y - oy * 2 + rnd(-5, 5), 9, '#ff6a2a', .6); } }, dl);
      later((dl + .6) * 1000, () => { flash(b[0], b[1], 70, '#ff7a2a', .35); sparks(b[0], b[1], '#ffb04a', 22, { grav: 420 }); shock(b[0], b[1], t.w * .7, '#ff9a3a', .45); smoke(b[0], b[1], '#24140f', 5); if (!t.air) { sfx('boom'); shake(.6); cls(t.node, 'cv-hit', 500); } }); }); },
  // Cronomante: esfera de reloj cuyas agujas giran hacia atrás y una cinta de tiempo que rebobina la otra carta
  vx02(S, T) { sfx('tick'); const R = S.w * .7, x = S.x, y = S.y;
    push(1.1, q => { const a = Math.sin(q * Math.PI); g.lineWidth = 2.5; g.strokeStyle = rgba('#ffd76a', a); g.beginPath(); g.arc(x, y, R, 0, 6.283); g.stroke(); g.lineWidth = 1; g.strokeStyle = rgba('#c58aff', a * .8); g.beginPath(); g.arc(x, y, R * .82, 0, 6.283); g.stroke();
      for (let k = 0; k < 12; k++) { const an = k / 12 * 6.283, r1 = R * (k % 3 ? .88 : .8); g.lineWidth = k % 3 ? 1.5 : 3; g.strokeStyle = rgba('#fff3c8', a); g.beginPath(); g.moveTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); g.lineTo(x + Math.cos(an) * R * .96, y + Math.sin(an) * R * .96); g.stroke(); }
      const h1 = -q * 14 - 1.57, h2 = -q * 3 - 1.57; g.lineWidth = 3; g.strokeStyle = rgba('#ffffff', a); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(h1) * R * .75, y + Math.sin(h1) * R * .75); g.stroke(); g.lineWidth = 5; g.strokeStyle = rgba('#ffd76a', a); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(h2) * R * .5, y + Math.sin(h2) * R * .5); g.stroke(); glow(x, y, R * .5, '#c58aff', a * .6); });
    T.slice(0, 1).forEach(t => { const a = [x, y], b = [t.x, t.y], c = [(x + t.x) / 2, Math.min(y, t.y) - 70], pts = [];
      push(.7, q => { const e = 1 - eio(q), m = bez(a, c, b, 1 - e); pts.push(m); if (pts.length > 26) pts.shift(); g.setLineDash([6, 6]); g.lineDashOffset = -q * 80; g.lineWidth = 3; g.strokeStyle = rgba('#ffd76a', .9); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.setLineDash([]); glow(m[0], m[1], 14, '#ffffff', 1); }, .35);
      later(1050, () => { push(.5, q => { const r = t.w * (1 - eo(q)) * .9; g.lineWidth = 3; g.strokeStyle = rgba('#c58aff', 1 - q); g.beginPath(); g.arc(t.x, t.y, r, 0, 6.283); g.stroke(); }); later(450, () => { shock(t.x, t.y, t.w, '#ffd76a', .5); cls(t.node, 'cv-blessed', 900); sfx('arcane'); }); }); }); },
  // Invocador de Sombras: tentáculos de humo oscuro que viajan a las otras ubicaciones y levantan siluetas con ojos violeta
  vx03(S, T) { sfx('portal'); const list = T.length ? T : [];
    list.forEach((t, i) => { const a = [S.x, S.y], b = [t.x, t.y + t.h * .2], c = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 60];
      push(.7, q => { const e = eio(q); for (let k = 0; k < 10; k++) { const u = Math.max(0, e - k * .04), m = bez(a, c, b, u); g.globalAlpha = .35 * (1 - k / 10); g.drawImage(smokeSpr('#140a24'), m[0] - 18, m[1] - 18, 36, 36); g.globalAlpha = 1; } }, i * .1, true);
      push(.7, q => { const m = bez(a, c, b, eio(q)); glow(m[0], m[1], 10, '#b98aff', 1); }, i * .1);
      later((i * .1 + .65) * 1000, () => { smoke(t.x, t.y + t.h * .35, '#120a20', 10, { size: 1.4, a: .7 }); push(1, q => { const a2 = Math.sin(q * Math.PI); glow(t.x - 9, t.y - t.h * .1, 5, '#b98aff', a2); glow(t.x + 9, t.y - t.h * .1, 5, '#b98aff', a2); }, .15); shock(t.x, t.y, t.w * .8, '#9a5cff', .5, .1); cls(t.node, 'cv-emerge', 700); }); });
    if (!list.length) smoke(S.x, S.y, '#120a20', 8); },
  // Guardián del Aura: cúpula de hexágonos dorados que se enciende en ola sobre sus aliadas de la ubicación
  vx04(S, T, I) { sfx('shield'); const r = I.colRect || { left: S.x - S.w, right: S.x + S.w, top: S.y - S.h, bottom: S.y + S.h * .6 }, cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, hw = (r.right - r.left) / 2, hh = (r.bottom - r.top) / 2, sz = 18, cells = [];
    for (let yy = -hh; yy <= hh; yy += sz * 1.5) for (let xx = -hw; xx <= hw; xx += sz * 1.732) { const ox = (Math.round(yy / (sz * 1.5)) % 2) * sz * .866; cells.push([cx + xx + ox, cy + yy, Math.hypot(xx + ox + cx - S.x, yy + cy - S.y)]); }
    const maxD = Math.max(...cells.map(c => c[2])) || 1;
    push(1.2, q => { cells.forEach(([x, y, d]) => { const k = clamp((q * 1.6 - d / maxD * .8) * 3, 0, 1) * (1 - Math.max(0, q - .7) / .3); if (k <= 0) return; g.strokeStyle = rgba('#ffd76a', k * .55); g.lineWidth = 1.3; g.beginPath(); for (let j = 0; j < 6; j++) { const an = j * 1.047 + .52, px = x + Math.cos(an) * sz * .9, py = y + Math.sin(an) * sz * .9; j ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.stroke(); }); glow(S.x, S.y, S.w * .7, '#ffd76a', Math.sin(q * Math.PI) * .6); });
    T.forEach(t => later(500, () => { cls(t.node, 'cv-blessed', 900); motes(t.x, t.y, '#ffe27a', 6, t.w * .4); })); },
  // Titán de Piedra: golpe al suelo con grietas incandescentes y trozos de roca que saltan
  vx05(S) { sfx('slam'); cls(S.node, 'cv-land', 620); later(300, () => { shake(1.4); const by = S.y + S.h * .45, cracks = Array.from({ length: 7 }, () => { const an = rnd(-Math.PI, 0), p = [[S.x, by]]; zig([S.x, by], [S.x + Math.cos(an) * rnd(80, 170), by + Math.sin(an) * rnd(10, 60) + 40], 22, p); return p; });
      push(1.1, q => { const a = 1 - ei(q); cracks.forEach(p => { strokePath(p, 6, '#ff7a2a', a * .45); strokePath(p, 2, '#ffd76a', a); }); });
      for (let k = 0; k < Math.round(14 * Q()); k++) { const p = { x: S.x + rnd(-30, 30), y: by }, vx = rnd(-220, 220), vy = rnd(-420, -160), s = rnd(5, 11), rot = rnd(0, 6), pts = [[-1, -.6], [.7, -1], [1, .5], [-.4, 1]];
        push(rnd(.7, 1.1), (q, dt) => { p.x += vx * dt; p.y += vy * dt + 900 * q * dt; g.save(); g.translate(p.x, p.y); g.rotate(rot + q * 6); g.globalAlpha = 1 - ei(q); g.fillStyle = '#5a4a3a'; g.strokeStyle = '#2a1e16'; g.beginPath(); pts.forEach((v, i) => i ? g.lineTo(v[0] * s, v[1] * s) : g.moveTo(v[0] * s, v[1] * s)); g.closePath(); g.fill(); g.stroke(); g.restore(); g.globalAlpha = 1; }, 0, true); }
      smoke(S.x, by, '#6a5a4a', 10, { size: 1.4, a: .45 }); shock(S.x, by, S.w * 1.6, '#ffb04a', .6, 0, .1); }); },
  // Supresor Arcano: sello de anulación rojo sobre el lado rival; la magia enemiga se apaga y la absorbe
  vx06(S, T, I) { sfx('shield'); const F = I.foeRect, x = F ? (F.left + F.right) / 2 : S.x, y = F ? (F.top + F.bottom) / 2 : S.y - S.h, R = F ? Math.min(F.right - F.left, F.bottom - F.top) * .5 : S.w;
    push(1.2, q => { const a = Math.sin(Math.min(1, q * 1.4) * Math.PI), r = R * (.5 + eo(Math.min(1, q * 2)) * .5); g.lineWidth = 5; g.strokeStyle = rgba('#ff3a4a', a); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke(); g.beginPath(); g.moveTo(x - r * .7, y + r * .7); g.lineTo(x + r * .7, y - r * .7); g.stroke();
      g.lineWidth = 1.2; g.setLineDash([4, 6]); g.lineDashOffset = q * 60; g.strokeStyle = rgba('#ffb0b8', a * .8); g.beginPath(); g.arc(x, y, r * 1.15, 0, 6.283); g.stroke(); g.setLineDash([]); glow(x, y, r, '#ff3a4a', a * .35); });
    I.foes.forEach(n => cls(n, 'cv-muted', 1300)); for (let k = 0; k < Math.round(14 * Q()); k++) { const p0 = [x + rnd(-R, R), y + rnd(-R * .6, R * .6)]; push(.7, q => { const e = ei(q), px = p0[0] + (S.x - p0[0]) * e, py = p0[1] + (S.y - p0[1]) * e; glow(px, py, 6, '#ff8a9a', 1 - q * .5); }, .3 + rnd(0, .3)); } },
  // Segador Carmesí: guadaña en media luna, la víctima se rompe y su alma roja vuela hasta el segador
  vx07(S, T, I) { sfx('slash'); const v = I.gone[0] || T[0]; if (!v) return; const R = v.w * 1.1, cx = v.x + v.w * .3, cy = v.y - v.h * .3;
    push(.45, q => { const e = eo(Math.min(1, q * 1.8)), f = q > .5 ? 1 - (q - .5) / .5 : 1, a0 = 2.2, a1 = a0 + 2.4 * e; g.lineWidth = 18 * f; g.strokeStyle = rgba('#ff2a4a', f * .4); g.beginPath(); g.arc(cx, cy, R, a0, a1); g.stroke(); g.lineWidth = 6 * f; g.strokeStyle = rgba('#ff4a5a', f); g.stroke(); g.lineWidth = 1.5; g.strokeStyle = rgba('#ffffff', f); g.stroke(); glow(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R, 24, '#ff2a4a', f); });
    later(150, () => { shards(v, '#2a0610', '#ff2a4a'); sparks(v.x, v.y, '#ff2a4a', 18, { grav: 260 }); shake(.8); for (let k = 0; k < 5; k++) { const c = [(v.x + S.x) / 2 + rnd(-60, 60), Math.min(v.y, S.y) - rnd(40, 100)], tr = []; push(.8, q => { const m = bez([v.x, v.y], c, [S.x, S.y], eio(q)); tr.unshift(m); if (tr.length > 10) tr.pop(); tr.forEach((p, i) => glow(p[0], p[1], 9 - i * .7, '#ff3a5a', (1 - i / 10) * .8)); }, .15 + k * .08); }
      later(1000, () => { flash(S.x, S.y, S.w * .6, '#ff2a4a', .35); cls(S.node, 'cv-blessed', 800); }); }); },
  // Fénix Eterno: alas de fuego que se abren al revelarse
  vx08(S) { sfx('fire'); for (const side of [-1, 1]) for (let k = 0; k < Math.round(22 * Q()); k++) { const t0 = k / 22, an = -Math.PI / 2 + side * (.3 + t0 * 1.4), len = S.w * (.6 + t0 * .9);
      push(.9, q => { const e = eo(Math.min(1, q * 1.5)), x = S.x + Math.cos(an) * len * e, y = S.y - S.h * .1 + Math.sin(an) * len * e * .7 + q * 30; glow(x, y, 12 * (1 - q * .6), t0 > .6 ? '#ff4a1a' : '#ffd76a', 1 - ei(q)); }, k * .012); }
    sparks(S.x, S.y, '#ffb04a', 14, { grav: -80, life: 1.2, sp: .5 }); flash(S.x, S.y, S.w * .6, '#ff9a3a', .4); },
  // Coloso Devorador: pozo de gravedad que se traga restos de luz de todo el tablero
  vx09(S) { sfx('suck'); const b = (D.getElementById('board') || D.body).getBoundingClientRect();
    for (let k = 0; k < Math.round(26 * Q()); k++) { const p0 = [rnd(b.left, b.right), rnd(b.top, b.bottom)], a0 = Math.atan2(p0[1] - S.y, p0[0] - S.x), r0 = Math.hypot(p0[0] - S.x, p0[1] - S.y);
      push(rnd(.7, 1.1), q => { const e = ei(q), r = r0 * (1 - e), an = a0 + e * 2.2; glow(S.x + Math.cos(an) * r, S.y + Math.sin(an) * r, 6 + 4 * e, '#7ad86a', .9); }, rnd(0, .4)); }
    push(1.3, q => { const a = Math.sin(q * Math.PI); g.globalCompositeOperation = 'source-over'; g.fillStyle = rgba('#081408', a * .6); g.beginPath(); g.arc(S.x, S.y, S.w * .35 * a, 0, 6.283); g.fill(); g.globalCompositeOperation = 'lighter'; g.lineWidth = 3; g.strokeStyle = rgba('#7ad86a', a); g.beginPath(); g.arc(S.x, S.y, S.w * .45 * a, q * 9, q * 9 + 4.5); g.stroke(); });
    later(1250, () => { flash(S.x, S.y, S.w * .7, '#7ad86a', .4); shake(.9); cls(S.node, 'cv-blessed', 800); }); },
  // Espectro del Vacío: agujero negro junto a la mano que se traga la carta descartada hacia un lado
  vx10(S) { sfx('suck'); const h = handPt(), hx = h.x + Math.min(innerWidth * .32, 330), hy = h.y - 10, cw = 70, ch = 96;
    push(1.4, q => { const a = Math.sin(Math.min(1, q * 1.2) * Math.PI), r = 46 * a; g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(2,0,8,.95)'; g.beginPath(); g.arc(hx, hy, r * .62, 0, 6.283); g.fill(); g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) { const s0 = q * 10 + k * 2.1; g.lineWidth = 3 - k * .7; g.strokeStyle = rgba(k ? '#9a5cff' : '#ffb0ff', a); g.beginPath(); g.ellipse(hx, hy, r * (1 - k * .12), r * .42 * (1 - k * .12), .3, s0, s0 + 3.6); g.stroke(); } glow(hx, hy, r * 1.2, '#6a3aff', a * .5); });
    push(.9, q => { const e = ei(q), x = h.x + (hx - h.x) * e, y = h.y + (hy - h.y) * e, s = 1 - e * .95; ghostCard(x, y, cw * s, ch * s, '#c58aff', 1 - e * .5, e * 6); }, .2);
    later(1250, () => { flash(hx, hy, 60, '#c58aff', .3); sparks(hx, hy, '#c58aff', 12, { sp: .6, grav: 0 }); }); },
  // Jinete Espectral: galope fantasmal que cruza la fila con chispas de herradura y trae la carta descartada
  vx11(S, T) { sfx('gallop'); const t = T[0] || S, y = t.y + t.h * .35, x0 = -60, x1 = t.x;
    push(.75, q => { const e = eio(q), x = x0 + (x1 - x0) * e; for (let k = 0; k < 8; k++) ghostCard(x - k * 26, y - 40 - Math.abs(Math.sin((q * 14) - k * .5)) * 12, 50 * (1 - k * .08), 34 * (1 - k * .08), '#7af0ff', (1 - k / 8) * .5, -.1); glow(x, y - 40, 30, '#7af0ff', .8); }, 0);
    for (let k = 0; k < 6; k++) later(80 + k * 110, () => { const x = x0 + (x1 - x0) * eio(Math.min(1, (80 + k * 110) / 750)); sparks(x, y, '#cff6ff', 6, { dir: -Math.PI / 2, spread: 1, sp: .5, grav: 700 }); });
    later(780, () => { shock(t.x, t.y, t.w, '#7af0ff', .5); flash(t.x, t.y, t.w * .6, '#cff6ff', .35); cls(t.node, 'cv-emerge', 700); smoke(t.x, t.y + t.h * .3, '#cfefff', 6, { a: .25 }); }); },
  // Impulso Astral: estrella fugaz que sale de la mano y cae en su ubicación
  vx12(S, T, I) { sfx('rise'); const h = handPt(), t = T[0] || S, a = [h.x, h.y], c = [(h.x + t.x) / 2 + rnd(-80, 80), Math.min(h.y, t.y) - 160], b = [t.x, t.y], tr = [];
    const star = (x, y, r, rot, al) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = rgba('#fff6c8', al); g.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * .42 : r, an = k * .628 - 1.571; k ? g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) : g.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); g.fill(); g.restore(); };
    push(.75, q => { const m = bez(a, c, b, eio(q)); tr.unshift(m); if (tr.length > 18) tr.pop(); tr.forEach((p, i) => glow(p[0], p[1], 14 - i * .6, '#7ab8ff', (1 - i / 18) * .8)); star(m[0], m[1], 16, q * 12, 1); glow(m[0], m[1], 26, '#ffe27a', .8); });
    later(740, () => { rays(t.x, t.y, t.w * 1.1, '#ffe27a'); shock(t.x, t.y, t.w, '#7ab8ff', .5); sparks(t.x, t.y, '#ffe27a', 16, { grav: 200 }); cls(t.node, 'cv-materialize', 800); }); },
  // Simbionte Vivo: zarcillos vivos que se enroscan hasta su aliada y le pasan toda su energía
  vx13(S, T) { sfx('arcane'); const t = T[0]; if (!t) return; const strands = Array.from({ length: 4 }, (_, k) => ({ ph: rnd(0, 6), amp: rnd(14, 30), k }));
    push(1.1, q => { const grow = eo(Math.min(1, q * 1.6)), f = q > .7 ? 1 - (q - .7) / .3 : 1; strands.forEach(st => { g.lineWidth = 3.5 - st.k * .5; g.strokeStyle = rgba(st.k % 2 ? '#2a8a3a' : '#9aff7a', f); g.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24 * grow, x = S.x + (t.x - S.x) * u, y = S.y + (t.y - S.y) * u, w = Math.sin(u * 9 + st.ph + q * 8) * st.amp * Math.sin(u * Math.PI); const nx = -(t.y - S.y), ny = t.x - S.x, L = Math.hypot(nx, ny) || 1; i ? g.lineTo(x + nx / L * w, y + ny / L * w) : g.moveTo(x, y); } g.stroke(); });
      const pu = (q * 2.5) % 1; glow(S.x + (t.x - S.x) * pu * grow, S.y + (t.y - S.y) * pu * grow, 12, '#cfffaa', f); });
    motes(S.x, S.y, '#9aff7a', 14, S.w * .4); later(900, () => { flash(t.x, t.y, t.w * .6, '#9aff7a', .4); shock(t.x, t.y, t.w * .9, '#7ad86a', .5); cls(t.node, 'cv-blessed', 900); }); },
  // Núcleo de Plasma: las cartas fusionadas vuelan atraídas, chocan en el centro y estallan en un destello nuclear
  vx14(S, T, I) { sfx('plasma'); const from = (I.gone.length ? I.gone : T).slice(0, 4);
    from.forEach((p, i) => push(.55, q => { const e = ei(q), x = p.x + (S.x - p.x) * e, y = p.y + (S.y - p.y) * e; ghostCard(x, y, p.w * (1 - e * .5), p.h * (1 - e * .5), '#5fe8ff', .9, e * (i % 2 ? 2 : -2)); glow(x, y, 20, '#5fe8ff', .6); }, i * .05));
    later(560, () => { strobe('#cff6ff', .22); flash(S.x, S.y, S.w * 1.3, '#5fe8ff', .5); flash(S.x, S.y, S.w * .7, '#ffffff', .35); shake(1.2); shock(S.x, S.y, S.w * 1.5, '#5fe8ff', .7, 0, .2);
      push(1, q => { const r = S.w * (.6 + q * .3), a = 1 - q; g.lineWidth = 3; g.strokeStyle = rgba('#ff7ad0', a); g.beginPath(); g.ellipse(S.x, S.y, r, r * .35, q * 3, 0, 6.283); g.stroke(); g.strokeStyle = rgba('#5fe8ff', a); g.beginPath(); g.ellipse(S.x, S.y, r * .9, r * .32, -q * 3 + 1, 0, 6.283); g.stroke(); });
      for (let k = 0; k < 4; k++) { const an = rnd(0, 6.28); lightning([S.x, S.y], [S.x + Math.cos(an) * S.w, S.y + Math.sin(an) * S.w * .6], '#5fe8ff', .3, k * .06); } sparks(S.x, S.y, '#ffffff', 20, { grav: 100 }); }); },
  // Acróbata del Viento: ráfaga de viento con estela fantasma al moverse
  vx15(S, T, I) { sfx('wind'); const from = I.from || { x: S.x - 200, y: S.y, w: S.w, h: S.h }, to = S;
    for (let k = 0; k < 6; k++) { const off = (k - 2.5) * 16; push(.6, q => { const e = eo(q), x0 = from.x + (to.x - from.x) * Math.max(0, e - .4), x1 = from.x + (to.x - from.x) * e, y0 = from.y + off + Math.sin(q * 6 + k) * 8, y1 = to.y + off; g.lineWidth = 2; g.strokeStyle = rgba('#e8fbff', (1 - q) * .8); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 30, x1, y1); g.stroke(); }, k * .03); }
    for (let k = 1; k <= 4; k++) { const u = k / 5; push(.5, q => ghostCard(from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u, to.w * .9, to.h * .9, '#9fe8ff', (1 - q) * .5 * u), k * .05); }
    later(450, () => { shock(to.x, to.y, to.w * .8, '#e8fbff', .45); cls(to.node, 'cv-blessed', 700); }); },
  // Arquitecto de Mundos: plano azul que se dibuja sobre la carta con compás y líneas de construcción
  vx16(S) { sfx('create'); const x0 = S.x - S.w * .8, y0 = S.y - S.h * .6, W2 = S.w * 1.6, H2 = S.h * 1.2;
    push(1.3, q => { const a = q < .8 ? 1 : 1 - (q - .8) / .2, e = eo(Math.min(1, q * 1.5)); g.lineWidth = 1; g.strokeStyle = rgba('#5fe8ff', a * .55); for (let i = 0; i <= 8; i++) { const x = x0 + W2 * i / 8, y = y0 + H2 * i / 8; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + H2 * e); g.stroke(); g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + W2 * e, y); g.stroke(); }
      g.lineWidth = 2; g.strokeStyle = rgba('#cff6ff', a); g.beginPath(); g.arc(S.x, S.y, S.w * .45, -1.57, -1.57 + 6.283 * e); g.stroke(); g.beginPath(); g.moveTo(S.x - S.w * .6, S.y + S.h * .35); g.lineTo(S.x + S.w * .6 * (2 * e - 1), S.y - S.h * .35 * (2 * e - 1)); g.stroke(); glow(S.x + Math.cos(-1.57 + 6.283 * e) * S.w * .45, S.y + Math.sin(-1.57 + 6.283 * e) * S.w * .45, 8, '#ffffff', a); }); },
  // Vórtice Gravitacional: lente de gravedad que arrastra la carta enemiga por una curva con estela
  vx17(S, T, I) { sfx('suck'); const t = T[0], from = t && I.pre[t.uid] ? { x: I.pre[t.uid][0], y: I.pre[t.uid][1], w: I.pre[t.uid][2], h: I.pre[t.uid][2] * 1.38 } : null, R = S.w * .9;
    push(1.1, q => { const a = Math.sin(q * Math.PI); for (let k = 0; k < 4; k++) { const r = R * (1 - ((q * 1.5 + k / 4) % 1)); g.lineWidth = 2; g.strokeStyle = rgba('#b98aff', a * (r / R)); g.beginPath(); g.ellipse(S.x, S.y, r, r * .55, q * 2, 0, 6.283); g.stroke(); } glow(S.x, S.y, R * .4, '#6a3aff', a * .8); });
    if (t && from) { const c = [(from.x + t.x) / 2, Math.min(from.y, t.y) - 80], tr = []; push(.8, q => { const m = bez([from.x, from.y], c, [t.x, t.y], ei(q)); tr.unshift(m); if (tr.length > 9) tr.pop(); tr.forEach((p, i) => ghostCard(p[0], p[1], t.w * .8, t.h * .8, '#b98aff', (1 - i / 9) * .45, ei(q) * 3)); }, .2);
      later(1000, () => { shock(t.x, t.y, t.w, '#b98aff', .5); cls(t.node, 'cv-hit', 500); shake(.6); }); } },
  // Entidad Suprema: la realidad de la ubicación se resquebraja en un caleidoscopio blanco y renace como otra
  vx18(S, T, I) { sfx('zone'); const r = I.locRect; if (!r) return; const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, cracks = Array.from({ length: 9 }, () => { const an = rnd(0, 6.28), p = [[cx, cy]]; zig([cx, cy], [cx + Math.cos(an) * (r.right - r.left) * .6, cy + Math.sin(an) * (r.bottom - r.top) * .7], 14, p); return p; });
    push(.9, q => { const a = q < .7 ? Math.min(1, q * 4) : 1 - (q - .7) / .3; cracks.forEach(p => { const n = Math.ceil(p.length * Math.min(1, q * 2.5)); strokePath(p.slice(0, n), 5, '#c58aff', a * .5); strokePath(p.slice(0, n), 1.6, '#ffffff', a); }); });
    later(600, () => { strobe('#ffffff', .3); rays(cx, cy, (r.right - r.left) * .7, '#ffe27a'); flash(cx, cy, (r.right - r.left) * .5, '#ffffff', .5); for (let k = 0; k < Math.round(14 * Q()); k++) { const p = { x: cx + rnd(-60, 60), y: cy + rnd(-30, 30) }, vx = rnd(-260, 260), vy = rnd(-260, 120), s = rnd(6, 14), c = ['#ff7ad0', '#7af0ff', '#ffe27a', '#c58aff'][k % 4]; push(.9, (q, dt) => { p.x += vx * dt; p.y += vy * dt; g.save(); g.translate(p.x, p.y); g.rotate(q * 8); g.fillStyle = rgba(c, 1 - q); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .8, s * .6); g.lineTo(-s * .8, s * .6); g.closePath(); g.fill(); g.restore(); }); } shake(1); }); }
};
// rayos de luz (destello estelar)
function rays(x, y, R, c) { const a0 = rnd(0, 6), n = 10; push(.8, q => { const L = R * (.4 + eo(q) * .9), a = Math.sin(q * Math.PI); for (let i = 0; i < n; i++) { const an = a0 + i / n * 6.283 + q * .5, wd = .05 + (i % 2) * .03, l = L * (i % 2 ? .7 : 1); g.fillStyle = rgba(c, a * .45); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an - wd) * l, y + Math.sin(an - wd) * l); g.lineTo(x + Math.cos(an + wd) * l, y + Math.sin(an + wd) * l); g.closePath(); g.fill(); } glow(x, y, R * .5, c, a); }); }
// Fénix renace: espiral de fuego dorado donde cayó y vuelo hasta la mano
M.phoenix = (from) => { const f = P(from) || { x: innerWidth / 2, y: innerHeight / 2, w: 100, h: 138 }, h = handPt(); sfx('rise');
  push(1, q => { for (let k = 0; k < 3; k++) { const an = q * 14 + k * 2.09, r = f.w * .6 * (1 - q * .5), y = f.y + f.h * .3 - q * f.h * .9; glow(f.x + Math.cos(an) * r, y + Math.sin(an) * r * .3, 14, k ? '#ff6a2a' : '#ffd76a', Math.sin(q * Math.PI)); } });
  const c = [(f.x + h.x) / 2, Math.min(f.y, h.y) - 140], tr = []; push(.8, q => { const m = bez([f.x, f.y - f.h * .5], c, [h.x, h.y], eio(q)); tr.unshift(m); if (tr.length > 16) tr.pop(); tr.forEach((p, i) => glow(p[0], p[1], 18 - i, i < 4 ? '#ffd76a' : '#ff4a1a', (1 - i / 16) * .85)); glow(m[0], m[1], 10, '#ffffff', 1); }, .8);
  later(1600, () => { flash(h.x, h.y, 80, '#ffb04a', .4); sparks(h.x, h.y, '#ffd76a', 16, { grav: -60, sp: .6 }); }); };
/* ---------- expansión «Fusión y Habilidad» ---------- */
SND.chomp = (A, t) => { nz(A, t, .09, .5, 'bandpass', 900, 300, 1.4, .002); osc(A, 'sine', 180, 70, t, .14, .35, .003); nz(A, t + .05, .06, .2, 'highpass', 2500, null, .8, .002); };
SND.sizzle = (A, t) => { nz(A, t, .7, .09, 'highpass', 4000, 6000, .6, .05); };
SND.bark = (A, t) => { osc(A, 'sawtooth', 520, 300, t, .1, .12, .004); osc(A, 'square', 780, 420, t + .01, .08, .05, .004); osc(A, 'sawtooth', 560, 320, t + .16, .11, .12, .004); };
// salchicha dibujada en el lienzo: cápsula con mostaza, marcas de parrilla y bocados (eaten: 0 entera, 1 comida)
function sausage(x, y, len, rot, eaten = 0, a = 1) { const w = len * .3, half = len / 2, cut = half - len * eaten; if (cut <= -half + w * .2) return; g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; g.translate(x, y); g.rotate(rot);
  const body = () => { g.beginPath(); g.moveTo(-half + w / 2, -w / 2); g.lineTo(half - w / 2, -w / 2); g.arc(half - w / 2, 0, w / 2, -1.571, 1.571); g.lineTo(-half + w / 2, w / 2); g.arc(-half + w / 2, 0, w / 2, 1.571, 4.712); g.closePath(); };
  if (eaten > 0) { const r = new Path2D(), p = new Path2D(); r.rect(-half - 4, -w, cut + half + 4, w * 2); g.clip(r); p.rect(-half - 9, -w * 2, len + 18, w * 4); [-.55, 0, .55].forEach(k => { p.moveTo(cut + w * .34, k * w * .9); p.arc(cut, k * w * .9, w * .34, 0, 6.283); }); g.clip(p, 'evenodd'); } // bocados: semicírculos mordidos en el extremo
  body(); const gr = g.createLinearGradient(0, -w / 2, 0, w / 2); gr.addColorStop(0, '#ff9a6a'); gr.addColorStop(.45, '#d8582e'); gr.addColorStop(1, '#8a2a14'); g.fillStyle = gr; g.fill(); g.lineWidth = Math.max(1.5, w * .09); g.strokeStyle = '#2b1b3d'; g.stroke();
  g.lineWidth = w * .14; g.strokeStyle = 'rgba(90,20,10,.45)'; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(k * len * .22 - w * .3, w * .4); g.lineTo(k * len * .22 + w * .3, -w * .4); g.stroke(); }
  g.lineWidth = w * .2; g.strokeStyle = '#ffd23a'; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 16; i++) { const u = -half * .78 + i / 16 * len * .78, v = Math.sin(i * 1.6) * w * .18; i ? g.lineTo(u, v) : g.moveTo(u, v); } g.stroke();
  g.lineWidth = w * .1; g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(-half * .7, -w * .3); g.lineTo(half * .55, -w * .3); g.stroke(); g.restore(); }
function yum(x, y, txt, c) { push(.75, q => { const s = .6 + eo(Math.min(1, q * 3)) * .6 - q * .15, a = q < .7 ? 1 : 1 - (q - .7) / .3; g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; g.translate(x, y - q * 40); g.rotate(-.12); g.scale(s, s); g.font = '900 30px "Lilita One", "Arial Black", sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#2b1b3d'; g.strokeText(txt, 0, 0); g.fillStyle = c; g.fillText(txt, 0, 0); g.restore(); }); }
function crumbs(x, y, n) { for (let i = 0; i < Math.round(n * Q()); i++) { const vx = rnd(-170, 170), vy = rnd(-260, -80), r = rnd(2.5, 5.5), c = ['#d8582e', '#ffd23a', '#8a2a14', '#ff9a6a'][i % 4]; push(rnd(.5, .8), (q, dt, o) => { const t = q * .7; g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 - q; g.fillStyle = c; g.beginPath(); g.arc(x + vx * t, y + vy * t + 520 * t * t, r * (1 - q * .4), 0, 6.283); g.fill(); g.restore(); }); } }
const FUSE = (cA, cB) => (S, T, I) => { const t = T[0]; sfx('arcane'); if (!t) { flash(S.x, S.y, S.w * .5, cA, .3); return; } const c = [(S.x + t.x) / 2, Math.min(S.y, t.y) - 70], tr = [];
  push(.6, q => { const m = bez([S.x, S.y], c, [t.x, t.y], eio(q)); tr.unshift(m); if (tr.length > 10) tr.pop(); tr.forEach((p, i) => ghostCard(p[0], p[1], S.w * (1 - q * .45), S.h * (1 - q * .45), i % 2 ? cB : cA, (1 - i / 10) * .5, q * 2)); glow(m[0], m[1], 26, cA, .8); });
  later(560, () => { sfx('portal'); push(.55, q => { const r = t.w * (.75 - q * .45), a = Math.sin(q * Math.PI); g.lineWidth = 4; [[cA, -1], [cB, 1]].forEach(([col, k]) => { g.strokeStyle = rgba(col, a); g.beginPath(); g.arc(t.x + k * r * .35 * (1 - q), t.y, r * .5, 0, 6.283); g.stroke(); }); });
    later(450, () => { flash(t.x, t.y, t.w * .7, cA, .4); shock(t.x, t.y, t.w * .9, cB, .5); motes(t.x, t.y, cB, 10, t.w * .4); cls(t.node, 'cv-blessed', 900); }); });
  return t; };
Object.assign(REG, {
  // Perro Salchicha: ladra y una salchicha recién asada sale volando hacia tu mano
  nv01(S) { sfx('bark'); const h = handPt(), c = [(S.x + h.x) / 2 + 40, Math.min(S.y, h.y) - 130]; flash(S.x, S.y - S.h * .2, S.w * .4, '#ffb04a', .3);
    push(.9, q => { const m = bez([S.x, S.y - S.h * .3], c, [h.x, h.y], eio(q)); sausage(m[0], m[1], 56 + q * 20, q * 7, 0, 1); glow(m[0], m[1], 20, '#ff9a4a', .5 * (1 - q)); });
    later(860, () => { flash(h.x, h.y, 60, '#ffb04a', .35); sparks(h.x, h.y, '#ffd23a', 10, { sp: .5 }); }); },
  // Salchicha: vuela hasta la carta con la que se fusiona y se la come en tres bocados (¡ÑAM!)
  tsalchi(S, T) { const t = T[0]; sfx('sizzle'); if (!t) { motes(S.x, S.y, '#ffb04a', 8, S.w * .3); return; } const L = Math.max(64, Math.min(120, t.w * 1.2)), top = [t.x - L * .45, t.y - t.h * .12], c = [(S.x + t.x) / 2, Math.min(S.y, t.y) - 110];
    push(.55, q => { const m = bez([S.x, S.y], c, top, eio(q)); sausage(m[0], m[1], L * (.7 + q * .3), -.5 + q * .5 + Math.sin(q * 12) * .15, 0, 1); for (let k = 0; k < 2; k++) glow(m[0] - 10 + k * 20, m[1] - 18 - q * 10, 8, '#ffffff', .25 * (1 - q)); });
    const bites = [.62, .92, 1.22]; push(1.25, q => { const tt = .55 + q * 1.25; let e = 0; bites.forEach(b => { if (tt >= b) e += 1 / 3; }); const wob = Math.sin(tt * 40) * .04 * (e < 1 ? 1 : 0); if (e < 1) sausage(top[0] + L * e, top[1], L, wob, e, 1); }, .55); // el mordisco siempre queda en la boca: la salchicha avanza lo que se come
    bites.forEach((b, i) => later(b * 1000, () => { sfx('chomp'); crumbs(top[0] + L * .5, top[1], 9); cls(t.node, 'cv-chomp', 300); if (i === 0) yum(t.x, t.y - t.h * .45, '¡ÑAM!', '#ffd23a'); if (i === 2) yum(t.x + 18, t.y - t.h * .6, '¡ÑAM ÑAM!', '#ff9a4a'); }));
    later(1500, () => { flash(t.x, t.y, t.w * .7, '#ffb04a', .45); shock(t.x, t.y, t.w * .9, '#ffd23a', .5); for (let k = 0; k < Math.round(5 * Q()); k++) { const x0 = t.x + rnd(-t.w * .4, t.w * .4), y0 = t.y - rnd(0, t.h * .2); push(1, q => glow(x0 + Math.sin(q * 8 + k) * 8, y0 - q * 70, 10, '#ff7ab0', (1 - q))); } cls(t.node, 'cv-blessed', 900); }); },
  nv02: FUSE('#ffb8e8', '#7af0ff'), nv03: FUSE('#ffcf4a', '#d8c8a8'),
  nv04(S, T, I) { const t = FUSE('#7ad8ff', '#ffffff')(S, T, I); const h = handPt(); later(900, () => { const from = t || S, c = [(from.x + h.x) / 2, Math.min(from.y, h.y) - 90]; push(.7, q => { const m = bez([from.x, from.y], c, [h.x, h.y], eio(q)); ghostCard(m[0], m[1], 50, 69, '#7ad8ff', .7 * (1 - q * .5), q * 3); glow(m[0], m[1], 14, '#ffffff', .6); }); }); },
  // Bendición del Alba: rayos de sol bajan sobre tus cartas de la ubicación
  nv05(S, T) { sfx('rise'); rays(S.x, S.y, S.w * .9, '#ffe27a'); flash(S.x, S.y, S.w * .6, '#fff3b0', .5); T.forEach((t, i) => later(250 + i * 90, () => { pillar(t.x, t.y, t.w, t.h, '#ffe27a', '#ffffff'); motes(t.x, t.y + t.h * .3, '#ffe27a', 10, t.w * .5, { rise: 1.4 }); cls(t.node, 'cv-blessed', 900); })); },
  // Ventisca Glacial: torbellino de nieve que barre las cartas enemigas
  nv06(S, T, I) { sfx('ice'); const r = I.foeRect || (T[0] && T[0].r), cx = r ? (r.left + r.right) / 2 : S.x, cy = r ? (r.top + r.bottom) / 2 : S.y - 120, w = r ? r.right - r.left : 220, hh = r ? r.bottom - r.top : 160;
    for (let k = 0; k < Math.round(40 * Q()); k++) { const y0 = cy + rnd(-hh * .6, hh * .6), sp = rnd(.8, 1.3), ph = rnd(0, 6); push(rnd(.7, 1.1), q => { const x = cx - w * .8 + q * w * 1.6 * sp, y = y0 + Math.sin(q * 9 + ph) * 12; glow(x, y, rnd(4, 8), '#e8fbff', Math.sin(q * Math.PI) * .9); }, rnd(0, .35)); }
    push(1, q => { const a = Math.sin(q * Math.PI) * .35; g.save(); g.globalCompositeOperation = 'source-over'; g.fillStyle = rgba('#d8f4ff', a * .5); g.fillRect(cx - w / 2, cy - hh / 2, w, hh); g.restore(); });
    T.forEach((t, i) => later(420 + i * 110, () => { shock(t.x, t.y, t.w * .8, '#7ad8ff', .45); sparks(t.x, t.y, '#e8fbff', 10, { sp: .6 }); cls(t.node, 'cv-hit', 500); })); later(400, () => shake(.4)); },
  // Pergamino Arcano: el pergamino se abre en runas y dos cartas vuelan a tu mano
  nv07(S, T, I) { sfx('arcane'); const h = handPt(); push(.7, q => { const a = Math.sin(q * Math.PI), wd = S.w * .9 * eo(Math.min(1, q * 2)); g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; g.fillStyle = '#f6e7c0'; g.strokeStyle = '#2b1b3d'; g.lineWidth = 2; g.beginPath(); g.rect(S.x - wd / 2, S.y - S.h * .25, wd, S.h * .5); g.fill(); g.stroke(); g.fillStyle = '#8a5ab0'; for (let k = 0; k < 5; k++) g.fillRect(S.x - wd * .35, S.y - S.h * .17 + k * S.h * .08, wd * .7 * (k % 2 ? .8 : 1), 2.5); g.restore(); glow(S.x, S.y, S.w * .5, '#c58aff', a * .6); });
    [0, 1].forEach(k => later(450 + k * 180, () => { const c = [(S.x + h.x) / 2 + (k ? 60 : -60), Math.min(S.y, h.y) - 120]; push(.6, q => { const m = bez([S.x, S.y], c, [h.x, h.y], eio(q)); ghostCard(m[0], m[1], 46, 63, '#c58aff', .8 * (1 - q * .4), q * 4); glow(m[0], m[1], 14, '#ffffff', .7); }); later(600, () => sparks(h.x, h.y, '#c58aff', 8, { sp: .5 })); })); }
});
M.registry = REG;
M.signature = (id, S, T, I) => { const f = REG[id]; if (!f || !S) return false; try { f(S, T || [], Object.assign({ gone: [], foes: [], pre: {} }, I || {})); } catch (e) { console.warn('[vfx ' + id + ']', e); } return true; };
M.pt = P;

/* ---------- creación de cartas (estilo Snap): prisma en el origen, haz curvo con estela y la carta se materializa girando ---------- */
M.create = (from, toNode, col = '#cfe8ff') => { const f = P(from) || handPt(), t = P(toNode); if (!t) return; sfx('create');
  push(.6, q => { const a = Math.sin(Math.min(1, q * 1.3) * Math.PI), s = 22 * (.5 + eo(Math.min(1, q * 2)) * .5); g.save(); g.translate(f.x, f.y); g.rotate(q * 4); g.lineWidth = 2.5; g.strokeStyle = rgba('#ffffff', a); g.fillStyle = rgba(col, a * .25); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .7, 0); g.lineTo(0, s); g.lineTo(-s * .7, 0); g.closePath(); g.fill(); g.stroke(); g.restore(); glow(f.x, f.y, s * 1.8, col, a * .8);
    for (let k = 0; k < 3; k++) glow(f.x + Math.cos(q * 9 + k * 2.1) * s * 1.4, f.y + Math.sin(q * 9 + k * 2.1) * s * 1.4, 4, ['#ff7ad0', '#7af0ff', '#ffe27a'][k], a); });
  const c = [(f.x + t.x) / 2 + rnd(-60, 60), Math.min(f.y, t.y) - 110], tr = [];
  push(.55, q => { const m = bez([f.x, f.y], c, [t.x, t.y], eio(q)); tr.unshift(m); if (tr.length > 20) tr.pop(); g.lineWidth = 3; g.strokeStyle = rgba(col, .7); g.beginPath(); tr.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); tr.forEach((p, i) => { if (i % 3 === 0) glow(p[0] + rnd(-4, 4), p[1] + rnd(-4, 4), 6, ['#ff7ad0', '#7af0ff', '#ffe27a'][i % 3], (1 - i / 20)); }); glow(m[0], m[1], 16, '#ffffff', 1); }, .3);
  later(850, () => { flash(t.x, t.y, t.w * .55, col, .3); shock(t.x, t.y, t.w * .8, col, .45, 0, .1); cls(t.node, 'cv-materialize', 800); }); };

/* ---------- zonas: revelado cinematográfico, efecto propio y ambiente continuo ---------- */
const ZC = { crater: '#ff7a2a', nexo: '#c58aff', clonacion: '#5fe8ff', santuario: '#ff7ad0', arena: '#ffcf4a', grieta: '#7af0ff', fusion: '#cff6ff', arboleda: '#9aff7a', abismo: '#9a5cff', bastion: '#cfefff' };
M.zoneReveal = (el, col, id) => { if (!el) return; const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, c = ZC[id] || col || '#ffe9a8'; sfx('zone'); cls(el, 'cv-zone-rev', 1000);
  later(420, () => { flash(x, y, r.width * .6, c, .45); shock(x, y, r.width * .75, c, .7, 0, .12); sparks(x, y, c, 24, { grav: 120, sp: .9 }); motes(x, y, c, 18, r.width * .4); rays(x, y, r.width * .7, c); }); };
const ZFX = {
  crater(r, m) { const x = r.cx, y = r.bottom - 8; sfx('boom'); shake(1.3); for (let k = 0; k < Math.round(30 * Q()); k++) sparks(x + rnd(-r.w * .3, r.w * .3), y, k % 3 ? '#ff6a2a' : '#ffd76a', 1, { dir: -Math.PI / 2, spread: .5, sp: 1.3, grav: 700, w: 1.6, life: 1.2 }); smoke(x, y - 20, '#2a140c', 12, { size: 1.6 }); flash(x, y, r.w * .5, '#ff4a1a', .6); },
  nexo(r) { shock(r.cx, r.cy, r.w * .6, '#c58aff', .7); motes(r.cx, r.cy, '#e8d8ff', 12, r.w * .3); },
  clonacion(r) { sfx('create'); push(.8, q => { const y = r.top + (r.bottom - r.top) * q; g.lineWidth = 3; g.strokeStyle = rgba('#5fe8ff', 1 - q * .5); g.beginPath(); g.moveTo(r.left, y); g.lineTo(r.right, y); g.stroke(); glow(r.cx, y, r.w * .3, '#5fe8ff', .4); }); },
  arena(r, m, n) { sfx('arcane'); const t = n ? P(n) : { x: r.cx, y: r.cy }; push(.5, q => { const a = 1 - q; g.lineWidth = 6 * a; g.strokeStyle = rgba('#ffd76a', a); g.beginPath(); g.moveTo(t.x, t.y - 400 * (1 - eo(q))); g.lineTo(t.x, t.y); g.stroke(); glow(t.x, t.y, 50, '#ffd76a', a); }); later(200, () => { flash(t.x, t.y, 60, '#ffe27a', .4); if (n) cls(n, 'cv-blessed', 900); }); },
  grieta(r) { sfx('suck'); strobe('#7af0ff', .2); swirlAt(r.cx, r.cy, r.w * .5, '#7af0ff'); const h = handPt(); for (let k = 0; k < 6; k++) push(.7, q => { const e = eio(q), x = h.x + (r.cx - h.x) * Math.sin(e * Math.PI), y = h.y + (r.cy - h.y) * Math.sin(e * Math.PI); ghostCard(x + (k - 3) * 30, y, 50, 70, '#7af0ff', .6, e * 4); }, k * .04); },
  fusion(r, m, n) { sfx('plasma'); const t = n ? P(n) : { x: r.cx, y: r.cy, w: 80 }; flash(t.x, t.y, 90, '#ffffff', .4); shock(t.x, t.y, 100, '#cff6ff', .6); strobe('#ffffff', .15); },
  arboleda(r) { sfx('rise'); for (let k = 0; k < Math.round(20 * Q()); k++) leaf(r.left + rnd(0, r.w), r.top - 10, true); },
  abismo(r) { sfx('suck'); swirlAt(r.cx, r.cy, r.w * .45, '#9a5cff', true); },
  bastion(r, m, n) { sfx('shield'); const t = n ? P(n) : { x: r.cx, y: r.cy, w: 90, h: 120 }; push(.8, q => { const a = 1 - q; g.lineWidth = 3; g.strokeStyle = rgba('#e8fbff', a); for (let k = 0; k < 6; k++) { const an = k * 1.047, an2 = an + 1.047, R = t.w * .7; g.beginPath(); g.moveTo(t.x + Math.cos(an) * R, t.y + Math.sin(an) * R); g.lineTo(t.x + Math.cos(an2) * R, t.y + Math.sin(an2) * R); g.stroke(); } glow(t.x, t.y, t.w * .7, '#9fe8ff', a * .7); }); sparks(t.x, t.y, '#ffffff', 10, { sp: .5, grav: 60 }); }
};
function swirlAt(x, y, R, c, dark) { push(1.1, q => { const a = Math.sin(q * Math.PI); if (dark) { g.globalCompositeOperation = 'source-over'; g.fillStyle = rgba('#050210', a * .85); g.beginPath(); g.arc(x, y, R * .35 * a, 0, 6.283); g.fill(); g.globalCompositeOperation = 'lighter'; } for (let k = 0; k < 3; k++) { const s = q * 9 + k * 2.09; g.lineWidth = 4 * a; g.strokeStyle = rgba(c, a); g.beginPath(); g.arc(x, y, R * (1 - k * .2) * (.5 + .5 * a), s, s + 2); g.stroke(); } glow(x, y, R * .6, c, a * .6); }); }
function leaf(x, y, fast) { const vx = rnd(-30, 30), vy = rnd(40, 90) * (fast ? 1.5 : 1), rot = rnd(0, 6), s = rnd(4, 7), c = Math.random() < .5 ? '#9aff7a' : '#ffe27a', life = rnd(1.4, 2.4);
  push(life, (q, dt, it) => { it.x = (it.x ?? x) + (vx + Math.sin(q * 12) * 30) * dt; it.y = (it.y ?? y) + vy * dt; g.save(); g.translate(it.x, it.y); g.rotate(rot + q * 8); g.fillStyle = rgba(c, Math.sin(q * Math.PI) * .9); g.beginPath(); g.ellipse(0, 0, s, s * .45, 0, 0, 6.283); g.fill(); g.restore(); glow(it.x, it.y, s * 1.6, c, Math.sin(q * Math.PI) * .4); }); }
M.zoneFx = (id, el, m, node) => { const f = ZFX[id]; if (!f || !el) return false; const b = el.getBoundingClientRect(), r = { left: b.left, right: b.right, top: b.top, bottom: b.bottom, w: b.width, cx: b.left + b.width / 2, cy: b.top + b.height / 2 }; try { f(r, m || {}, node || null); } catch (e) {} return true; };
// ambiente continuo de cada zona de la expansión (solo mientras se ve la partida)
let ZON = [], amb = null;
const ZAMB = {
  crater(z, dt) { if (Math.random() < 8 * dt * Q()) sparks(z.cx + rnd(-z.w * .4, z.w * .4), z.bottom - 4, Math.random() < .5 ? '#ff6a2a' : '#ffb04a', 1, { dir: -Math.PI / 2, spread: .3, sp: .25, grav: -40, life: 1.4, w: .8 }); glow(z.cx, z.bottom, z.w * .4, '#ff4a1a', .18 + Math.sin(z.t * 3) * .06); },
  nexo(z) { for (let k = 0; k < 4; k++) { const an = z.t * 1.2 + k * 1.571; glow(z.cx + Math.cos(an) * z.w * .42, z.cy + Math.sin(an) * z.h * .32, 5, k % 2 ? '#c58aff' : '#ffe27a', .8); } if (Math.random() < .08) glow(z.left + rnd(0, z.w), z.top + rnd(0, z.h), 3, '#ffffff', .9); },
  clonacion(z) { const y = z.top + (z.h * ((z.t * .35) % 1)); g.lineWidth = 1.5; g.strokeStyle = rgba('#5fe8ff', .45); g.beginPath(); g.moveTo(z.left + 6, y); g.lineTo(z.right - 6, y); g.stroke(); glow(z.cx, y, z.w * .2, '#5fe8ff', .12); },
  santuario(z) { const a = .28 + Math.sin(z.t * 2.4) * .12; g.setLineDash([9, 5]); g.lineDashOffset = -z.t * 30; g.lineWidth = 2.5; g.strokeStyle = rgba('#ff7ad0', a); g.beginPath(); g.moveTo(z.left + 8, z.top + 8); g.lineTo(z.right - 8, z.bottom - 8); g.moveTo(z.right - 8, z.top + 8); g.lineTo(z.left + 8, z.bottom - 8); g.stroke(); g.setLineDash([]); glow(z.cx, z.cy, 16, '#ff7ad0', a); },
  arena(z, dt) { if (Math.random() < 5 * dt * Q()) motes(z.left + rnd(0, z.w), z.bottom - 6, '#ffe27a', 1, 4, { rise: .6, size: .7 }); },
  grieta(z) { const a = .5 + Math.random() * .3; g.lineWidth = 2; g.strokeStyle = rgba('#7af0ff', a); g.beginPath(); for (let k = 0; k <= 8; k++) { const y = z.top + 6 + (z.h - 12) * k / 8, x = z.cx + Math.sin(k * 2.3 + z.t * 3) * 6; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); glow(z.cx, z.cy, z.h * .3, '#3a2a8a', .3); },
  fusion(z) { const d = Math.abs(Math.sin(z.t * 1.4)) * z.w * .28; glow(z.cx - d, z.cy, 7, '#5fe8ff', .9); glow(z.cx + d, z.cy, 7, '#ff7ad0', .9); if (d < 6) glow(z.cx, z.cy, 22, '#ffffff', .6); },
  arboleda(z, dt) { if (Math.random() < 2.2 * dt * Q()) leaf(z.left + rnd(0, z.w), z.top, false); },
  abismo(z) { g.globalCompositeOperation = 'source-over'; const by = z.bottom - z.h * .18; g.fillStyle = 'rgba(4,2,12,.3)'; g.beginPath(); g.ellipse(z.cx, by, z.h * .22, z.h * .09, 0, 0, 6.283); g.fill(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 6; k++) { const ph = (z.t * .5 + k / 6) % 1, r = z.h * .3 * (1 - ph), an = k * 1.05 + ph * 4; glow(z.cx + Math.cos(an) * r * 2.2, by + Math.sin(an) * r * .5, 4, '#9a5cff', ph); } },
  bastion(z) { if (Math.random() < .12) glow(z.left + rnd(0, z.w), z.top + rnd(0, z.h), rnd(2, 5), '#ffffff', 1); g.lineWidth = 1.5; g.strokeStyle = rgba('#cfefff', .3 + Math.sin(z.t * 2) * .1); g.strokeRect(z.left + 4, z.top + 4, z.w - 8, z.h - 8); }
};
M.zones = list => { if (LITE() || LOW) { ZON = []; return; } ZON = (list || []).filter(z => z && z.revealed && ZAMB[z.id] && z.el).map(z => { const b = z.el.getBoundingClientRect(); return { id: z.id, left: b.left, top: b.top, right: b.right, bottom: b.bottom, w: b.width, h: b.height, cx: b.left + b.width / 2, cy: b.top + b.height / 2, t: rnd(0, 10) }; });
  if (ZON.length && !amb) { amb = push(1e9, (q, dt) => { const gm = D.getElementById('game'); if (!ZON.length || !gm || !gm.offsetWidth || D.hidden) { amb.t = amb.d; amb = null; return; } ZON.forEach(z => { z.t += dt; try { ZAMB[z.id](z, dt); } catch (e) {} }); }); } };
M.zonesOff = () => { ZON = []; };
/* ================= dirección de escena: revelar, turno, zonas que cambian de dueño, OMEN y final ================= */
// abanico de rayos de luz que gira despacio (detrás de una carta grande, de una zona ganada o del OMEN)
const godrays = (x, y, R, c, d = .9, delay = 0, n = 14, a = .5) => { const a0 = rnd(0, 6), L = Array.from({ length: n }, () => [rnd(.55, 1), rnd(.05, .16)]); push(d, q => { const k = Math.sin(Math.pow(q, .55) * Math.PI) * a, r0 = R * eo(Math.min(1, q * 2.2)); const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(1, r0 * .56)); gr.addColorStop(0, rgba('#ffffff', k)); gr.addColorStop(.25, rgba(c, k * .8)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.beginPath(); L.forEach(([l, w], i) => { const an = a0 + i / n * 6.283 + q * .5; g.moveTo(x, y); g.lineTo(x + Math.cos(an - w) * r0 * l, y + Math.sin(an - w) * r0 * l); g.lineTo(x + Math.cos(an + w) * r0 * l, y + Math.sin(an + w) * r0 * l); g.closePath(); }); g.fill(); }, delay); };
// la luz del entorno se recoge en un punto (antes de un golpe)
const gather = (x, y, R, c, n, d = .38, delay = 0) => { n = Math.round(n * Q()); for (let i = 0; i < n; i++) { const an = rnd(0, 6.283), r = R * rnd(.7, 1.15), dl = rnd(0, d * .35); push(d - dl, q => { const e = ei(q), r1 = r * (1 - e), r2 = r * (1 - Math.max(0, e - .16)), x1 = x + Math.cos(an) * r1, y1 = y + Math.sin(an) * r1; g.lineWidth = 1 + q * 2; g.strokeStyle = rgba(i % 3 ? c : '#ffffff', q * .9); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x + Math.cos(an) * r2, y + Math.sin(an) * r2); g.stroke(); glow(x1, y1, 5, c, q * .7); }, delay + dl); } };
// destello alargado de lente
const lens = (x, y, w, c, d = .45, delay = 0) => push(d, q => { const a = 1 - q, L = w * (.5 + eo(q) * 1.1); g.save(); g.translate(x, y); g.scale(1, .02 + .02 * a); glow(0, 0, L, c, a); glow(0, 0, L * .7, '#ffffff', a); g.scale(1, 4); glow(0, 0, L * .6, c, a * .4); g.restore(); }, delay);
// cristales que saltan girando, con sus caras
const crystals = (x, y, c, n, o = {}) => { n = Math.round(n * Q()); for (let i = 0; i < n; i++) { const an = rnd(0, 6.283), v = rnd(180, 620) * (o.sp || 1), p = { x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 120 }, s = rnd(5, 13) * (o.size || 1), r0 = rnd(0, 6), w = rnd(-9, 9), t0 = rnd(0, 6); push(rnd(.7, 1.25), (q, dt) => { p.vx *= Math.pow(.25, dt); p.vy = p.vy * Math.pow(.25, dt) + 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const f = q < .7 ? 1 : (1 - q) / .3, sq = Math.abs(Math.cos(t0 + q * 9)) * .7 + .3; g.save(); g.translate(p.x, p.y); g.rotate(r0 + w * q); g.scale(sq, 1); g.globalAlpha = f; g.fillStyle = rgba(c, .75); g.beginPath(); g.moveTo(0, -s * 1.5); g.lineTo(s * .7, 0); g.lineTo(0, s * 1.5); g.lineTo(-s * .7, 0); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(0, -s * 1.5); g.lineTo(s * .7, 0); g.lineTo(0, 0); g.closePath(); g.fill(); g.restore(); g.globalAlpha = 1; glow(p.x, p.y, s * 2, c, f * .3); }); } };
const stageDim = (on, ms) => { const n = D.getElementById('game'); if (!n) return; n.classList.toggle('cine-dim', on); if (on) { clearTimeout(stageDim.t); stageDim.t = later(ms || 900, () => n.classList.remove('cine-dim')); } };
const punch = (k = 1.04) => { if (CALM || LITE()) return; const n = D.querySelector('#board'); if (n) n.animate([{ scale: 1 }, { scale: k, offset: .22, easing: 'ease-out' }, { scale: 1 }], { duration: 460, easing: 'cubic-bezier(.2,.8,.3,1)' }); };
const box4 = el => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, l: b.left, t: b.top, r: b.right, b: b.bottom }; };
// revelar: la luz se recoge en la carta mientras gira y estalla al caer. Cuanto más cuesta la carta, más grande es la entrada
M.reveal = (node, col, cost) => { if (!node) return; const c = col || '#ffd76a', big = cost >= 5, mid = cost >= 3, r = box4(node), hit = 660; if (CALM) { flash(r.x, r.y, r.w * .6, c, .3); return; }
  gather(r.x, r.y - 10, r.w * (big ? 1.7 : 1.15), c, big ? 30 : mid ? 18 : 10, .42); if (big) { stageDim(true, 1000); node.classList.add('cine-star'); later(1100, () => node.classList.remove('cine-star')); godrays(r.x, r.y, r.w * 2.6, c, 1.15, .3, 16, .55); }
  push(.2, q => glow(r.x, r.y - 12, r.w * (.35 + q * .5), '#ffffff', Math.sin(q * Math.PI) * .75), .24); lens(r.x, r.y - 12, r.w * (big ? 2.4 : 1.4), c, .4, .3);
  later(hit, () => { const b = node.isConnected ? box4(node) : r, by = b.b - 4; sfx(big ? 'slam' : 'land'); shake(big ? 1.5 : mid ? .7 : .35); if (big) punch(1.045);
    // onda aplastada contra la mesa, como polvo que se levanta alrededor de la carta
    push(.5, q => { const R = b.w * (big ? 1.7 : 1.05) * (.35 + .65 * eo(q)), a = 1 - q; for (const [lw, cc, k] of [[10, c, .4], [3, '#ffffff', .85]]) { g.lineWidth = lw * a + .5; g.strokeStyle = rgba(cc, a * k); g.beginPath(); g.ellipse(b.x, by, R, R * .34, 0, 0, 6.283); g.stroke(); } });
    flash(b.x, by, b.w * (big ? .9 : .5), c, .28); for (const s of [-1, 1]) { sparks(b.x + s * b.w * .4, by, c, big ? 16 : 7, { dir: s > 0 ? -.35 : Math.PI + .35, spread: .45, sp: big ? 1 : .6, grav: 420, life: .8 }); smoke(b.x + s * b.w * .45, by, '#d8ccff', big ? 5 : 2, { size: big ? 1.1 : .7, a: .2 }); }
    if (big) { shock(b.x, b.y, b.w * 1.7, c, .6, .04, .1); crystals(b.x, b.y, c, 12, { sp: .7, size: .8 }); motes(b.x, b.y, c, 14, b.w * .7, { life: 1.3 }); } }); };
// una zona cambia de dueño: un barrido de luz la recorre y el número ganador estalla
M.zoneLead = (el, side) => { if (!el) return; const c = side === 0 ? '#ffb04a' : side === 1 ? '#6fa8ff' : '#c9b8ff', r = box4(el), up = side === 1; cls(el, 'cine-lead', 700);
  push(.5, q => { const x = r.l + r.w * (eio(q) * 1.3 - .15), a = Math.sin(q * Math.PI), gr = g.createLinearGradient(x - r.w * .22, 0, x + r.w * .1, 0); gr.addColorStop(0, rgba(c, 0)); gr.addColorStop(.75, rgba(c, a * .55)); gr.addColorStop(.92, rgba('#ffffff', a * .8)); gr.addColorStop(1, rgba(c, 0)); g.save(); g.beginPath(); g.moveTo(r.l + r.w * .08, r.t); g.lineTo(r.l + r.w * .92, r.t); g.lineTo(r.r, r.t + r.h * .07); g.lineTo(r.r, r.t + r.h * .82); g.lineTo(r.x, r.b); g.lineTo(r.l, r.t + r.h * .82); g.lineTo(r.l, r.t + r.h * .07); g.closePath(); g.clip(); g.fillStyle = gr; g.fillRect(r.l, r.t, r.w, r.h); g.restore(); });
  if (side < 0) return; const n = el.querySelector(up ? '.lpm.opp' : '.lpm.me'); if (n) { const p = box4(n); shock(p.x, p.y, p.w * 1.5, c, .5, .12, .12); sparks(p.x, p.y, c, 14, { dir: up ? -Math.PI / 2 : Math.PI / 2, spread: 1.1, sp: .6, grav: up ? 300 : 120, delay: .12 }); flash(p.x, p.y, p.w, c, .35, .1); cls(n, 'cine-pop', 700); } };
// cartel de turno: una banda cruza la mesa y la energía nueva vuela a su sitio
M.turn = (label, sub, last, energyEl, n) => { const gm = D.getElementById('game'); if (!gm) return; const old = gm.querySelector('.cine-turn'); if (old) old.remove(); const w = D.createElement('div'); w.className = 'cine-turn' + (last ? ' last' : ''); const b = D.createElement('b'), s = D.createElement('small'), i = D.createElement('i'); b.textContent = label; s.textContent = sub || ''; w.append(i, b); if (sub) w.append(s); gm.append(w); later(last ? 1700 : 1150, () => w.remove());
  const c = last ? '#ff6a4a' : '#7ad0ff', x = innerWidth / 2, y = box4(gm).t + box4(gm).h * .42; later(130, () => { lens(x, y, innerWidth * .4, c, .55); if (last) { sparks(x, y, '#ffb04a', 24, { sp: .9, grav: 200 }); shake(.7); } });
  if (energyEl && energyEl.offsetWidth) { const e = box4(energyEl), k = Math.min(6, n || 1); for (let j = 0; j < k; j++) { const a = [x + (j - (k - 1) / 2) * 34, y + 10], ct = [(a[0] + e.x) / 2 + rnd(-60, 60), Math.min(a[1], e.y) - rnd(20, 90)], tr = []; push(.55, q => { const m = bez(a, ct, [e.x, e.y], eio(q)); tr.unshift(m); if (tr.length > 9) tr.pop(); tr.forEach((p, h) => glow(p[0], p[1], 11 - h, '#5fc8ff', (1 - h / 9) * .8)); glow(m[0], m[1], 6, '#ffffff', 1); }, .42 + j * .06); later(970 + j * 60, () => { flash(e.x, e.y, e.w * .5, '#5fc8ff', .25); if (j === k - 1) { cls(energyEl, 'cine-pop', 600); shock(e.x, e.y, e.w * .9, '#7ad0ff', .45, 0, .12); } }); } } };
// OMEN: cristales que se juntan, estallan y la apuesta nueva vuela al marcador
M.omen = (mine, stakeEl) => { const c = mine ? '#ffd47a' : '#8fd8ff', c2 = mine ? '#ff5fa2' : '#5a6af8', x = innerWidth / 2, y = innerHeight / 2, R = Math.min(innerWidth, innerHeight); if (CALM) return; gather(x, y, R * .75, c, 60, .34); godrays(x, y, R * .95, c, 1.3, .28, 18, .5);
  later(330, () => { strobe(c, .14); shake(1.6); punch(1.06); flash(x, y, R * .26, c, .22); shock(x, y, R * .85, c, .7, 0, .035); shock(x, y, R * .6, c2, .65, .1, .04); crystals(x, y, c, 26, { sp: 1.5, size: 1.4 }); crystals(x, y, c2, 14, { sp: 1.2, size: 1.1 }); sparks(x, y, '#ffffff', 30, { sp: 1.6, grav: 200 }); lens(x, y, R * 1.1, c, .7); });
  if (stakeEl && stakeEl.offsetWidth) later(1050, () => { const e = box4(stakeEl); for (let j = 0; j < 7; j++) { const a = [x + rnd(-50, 50), y + rnd(-30, 30)], ct = [(x + e.x) / 2 + rnd(-140, 140), (y + e.y) / 2 + rnd(-90, 90)], tr = []; push(.5, q => { const m = bez(a, ct, [e.x, e.y], eio(q)); tr.unshift(m); if (tr.length > 12) tr.pop(); tr.forEach((p, h) => glow(p[0], p[1], 14 - h, h % 2 ? c2 : c, (1 - h / 12) * .8)); }, j * .035); } later(620, () => { const f = box4(stakeEl); flash(f.x, f.y, f.w * .7, c, .4); shock(f.x, f.y, f.w * 1.1, c, .6, 0, .12); crystals(f.x, f.y, c, 10, { sp: .6, size: .8 }); cls(stakeEl, 'cine-pop', 700); sfx('up'); }); }); };
// final: cada zona se decide por turno, con su foco y su sello. Devuelve cuánto dura (ms)
M.finale = (cols, wins, winner) => { if (CALM) return 0; const step = 520; cols.forEach((col, l) => later(120 + l * step, () => { const el = col.querySelector('.locw'); if (!el) return; const s = wins[l], c = s === 0 ? '#ffc04a' : s === 1 ? '#6f9cff' : '#b8b0d8', r = box4(el), q = box4(col); D.querySelectorAll('#board .col').forEach(o => o.classList.toggle('cine-off', o !== col)); col.classList.add('cine-on'); sfx(s === 0 ? 'up' : 'land'); shake(.6);
      push(.75, t => { const a = Math.sin(Math.pow(t, .5) * Math.PI) * .42, w = q.w * (.32 + eo(t) * .2), gr = g.createLinearGradient(0, q.t - 40, 0, q.b); gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(q.x - w * .5, q.t - 60); g.lineTo(q.x + w * .5, q.t - 60); g.lineTo(q.x + w * 1.25, q.b); g.lineTo(q.x - w * 1.25, q.b); g.closePath(); g.fill(); });
      M.zoneLead(el, s); const mk = D.createElement('div'); mk.className = 'cine-seal s' + (s < 0 ? 2 : s); mk.textContent = s === 0 ? '✦' : s === 1 ? '✕' : '='; el.append(mk); later(170, () => { shock(r.x, r.y, r.w * .75, c, .55, 0, .12); if (s === 0) crystals(r.x, r.y, c, 9, { sp: .7 }); else sparks(r.x, r.y, c, 14, { sp: .7 }); });
      col.querySelectorAll(s === 0 ? '.slots.me .card' : s === 1 ? '.slots.opp .card' : '.x').forEach((n, i) => later(80 + i * 50, () => cls(n, 'cv-blessed', 800))); }));
  const end = 120 + cols.length * step; later(end + 60, () => { D.querySelectorAll('#board .col').forEach(o => o.classList.remove('cine-off', 'cine-on')); const x = innerWidth / 2, y = innerHeight * .45, R = Math.min(innerWidth, innerHeight), c = winner === 0 ? '#ffd76a' : winner === 1 ? '#6f8cff' : '#c9b8ff'; strobe(c, .3); punch(1.05); shock(x, y, R * .9, c, .8, 0, .035); if (winner === 0) { godrays(x, y, R * 1.1, c, 1.4, 0, 18, .5); crystals(x, y, c, 26, { sp: 1.5, size: 1.3 }); crystals(x, y, '#ff8fc8', 12, { sp: 1.3 }); } else shake(1.2); }); return end + 520; };
M._n = () => items.length; M.low = () => LOW; M.setLow = low; // (pruebas) cuántas piezas hay vivas

G.CardVFXManager = M;
})(typeof window !== 'undefined' ? window : globalThis);
