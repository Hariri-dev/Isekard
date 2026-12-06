/* ISEKARD · reproductor de efectos visuales propios (lo usan el juego y la vista previa del editor).
   Un efecto es una lista de pasos; cada paso se lanza sobre la carta que lo provoca o sobre las cartas afectadas. */
(function (G) {
'use strict';
let L = null;
const layer = () => { if (!L || !L.isConnected) { L = document.createElement('div'); L.style.cssText = 'position:fixed;inset:0;z-index:86;pointer-events:none;overflow:hidden'; document.body.append(L); } return L; };
const add = (cls, css, html, ms = 1000) => { const e = document.createElement('div'); e.className = 'vfx ' + cls; if (html) e.innerHTML = html; for (const k in css) k.startsWith('--') ? e.style.setProperty(k, css[k]) : e.style[k] = css[k]; layer().append(e); setTimeout(() => e.remove(), ms); return e; };
const ctr = n => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; };
const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;
const ring = (p, col, k, cls) => add('ring ' + cls, { left: p[0] + 'px', top: p[1] + 'px', width: p[2] * 1.5 * k + 'px', height: p[2] * 1.5 * k + 'px', '--c': col }, null, 1200);
const glyph = (p, g, col, cls, k) => add('glyph ' + cls, { left: p[0] + 'px', top: p[1] - p[2] * .5 + 'px', color: col, fontSize: Math.max(15, p[2] * .5 * k) + 'px' }, g, 1100);
const beam = (a, b, col) => add('beam', { left: a[0] + 'px', top: a[1] + 'px', width: Math.hypot(b[0] - a[0], b[1] - a[1]) + 'px', transform: `rotate(${Math.atan2(b[1] - a[1], b[0] - a[0])}rad)`, '--c': col }, null, 650);
const bolt = (a, b, col) => { const n = 7, pts = [a.slice(0, 2)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; for (let i = 1; i < n; i++) { const t = i / n, j = (Math.random() - .5) * 34; pts.push([a[0] + dx * t - dy / l * j, a[1] + dy * t + dx / l * j]); } pts.push(b.slice(0, 2)); const P = pts.map(q => q.map(v => v.toFixed(0)).join(',')).join(' ');
  add('bolt', { '--c': col }, `<svg><polyline points="${P}" fill="none" stroke="${col}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${P}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>`, 520); };
const particles = (p, col, k) => { const n = Math.round(22 * k); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = (40 + Math.random() * 90) * k, s = 4 + Math.random() * 7, e = add('', { left: p[0] + 'px', top: p[1] + 'px', width: s + 'px', height: s + 'px', borderRadius: i % 3 ? '50%' : '1px', background: i % 4 ? col : '#fff', boxShadow: `0 0 6px ${col}` }, null, 900);
    e.animate([{ transform: 'translate(0, 0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d + 30}px) scale(.2) rotate(${Math.random() * 360}deg)`, opacity: 0 }], { duration: 600 + Math.random() * 300, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards' }); } };
// imagen o GIF propio: aparece sobre la carta, crece un poco y se desvanece
const image = (p, src, k, ms) => { const w = p[2] * 1.5 * k, e = add('', { left: p[0] + 'px', top: p[1] + 'px', width: w + 'px' }, `<img src="${String(src).replace(/"/g, '')}" alt="" style="width:100%;display:block">`, ms + 60);
  e.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1)', offset: .15 }, { opacity: 1, transform: 'scale(1.04)', offset: .8 }, { opacity: 0, transform: 'scale(1.12)' }], { duration: ms, fill: 'forwards' }); };
function play(pasos, src, targets) { if (!src || !Array.isArray(pasos)) return false; const T = (targets || []).filter(Boolean);
  pasos.slice(0, 12).forEach(p => { const col = hex(p.color, '#ffd76a'), k = +p.tam > 0 ? Math.max(.3, Math.min(5, +p.tam)) : 1, where = p.sobre === 'afectadas' ? T : [src];
    setTimeout(() => { if (!src.isConnected) return; const P = ctr(src); where.forEach(n => { if (!n.isConnected) return; const q = ctr(n);
      if (p.tipo === 'anillo') ring(q, col, k, p.estilo === 'pulso' ? 'pulse' : p.estilo === 'oscuro' ? 'dark' : ''); else if (p.tipo === 'simbolo') glyph(q, String(p.simbolo || '✦').slice(0, 3), col, p.estilo === 'baja' ? 'down' : p.estilo === 'sello' ? 'stamp' : '', k);
      else if (p.tipo === 'particulas') particles(q, col, k); else if (p.tipo === 'tajo') add('slash', { left: q[0] + 'px', top: q[1] + 'px', '--c': col }, null, 420); else if (p.tipo === 'imagen' && p.img) image(q, p.img, k, Math.max(200, Math.min(5000, +p.dur || 900)));
      else if (p.tipo === 'temblor') { const c = n.closest('.col') || n; c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); setTimeout(() => c.classList.remove('shake'), 520); }
      else if ((p.tipo === 'haz' || p.tipo === 'rayo') && n !== src) (p.tipo === 'haz' ? beam : bolt)(P, q, col); }); }, Math.max(0, Math.min(3000, +p.retraso || 0))); }); return true; }
G.EFXLIB = { play };
})(window);
