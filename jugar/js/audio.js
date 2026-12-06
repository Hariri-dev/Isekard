/* ISEKARD · Audio retro sintetizado (Web Audio API) */
(function (G) {
'use strict';
const A = { ctx: null, master: null, musicGain: null, sfxGain: null, musicOn: true, sfxOn: true, musicVol: 1, sfxVol: 1, muted: false, timer: null, step: 0 };
function init() {
  if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  A.ctx = new AC();
  A.master = A.ctx.createGain(); A.master.gain.value = A.muted ? 0 : 0.8; A.master.connect(A.ctx.destination);
  A.musicGain = A.ctx.createGain(); A.musicGain.gain.value = A.musicOn ? 0.26 * A.musicVol : 0; A.musicGain.connect(A.master);
  A.sfxGain = A.ctx.createGain(); A.sfxGain.gain.value = A.sfxOn ? 0.5 * A.sfxVol : 0; A.sfxGain.connect(A.master);
  startMusic(); syncFile();
}
function tone(freq, t0, dur, type = 'square', vol = .3, dest, slideTo) {
  const c = A.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest || A.sfxGain); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(t0, dur, vol = .2) {
  const c = A.ctx, n = c.sampleRate * dur, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g); g.connect(A.sfxGain); s.start(t0);
}
const N = n => 440 * Math.pow(2, (n - 69) / 12);
const SFX = {
  click: t => tone(880, t, .05, 'square', .15),
  hover: t => tone(1320, t, .03, 'square', .05),
  play: t => { tone(523, t, .07, 'square', .2); tone(784, t + .06, .1, 'square', .2); },
  undo: t => { tone(784, t, .06, 'square', .15); tone(523, t + .05, .08, 'square', .15); },
  reveal: t => { tone(300, t, .18, 'triangle', .3, null, 900); tone(1200, t + .1, .12, 'square', .1); },
  hit: t => { noise(t, .12, .25); tone(180, t, .12, 'square', .2, null, 90); },
  buff: t => { tone(660, t, .08, 'triangle', .25); tone(990, t + .06, .12, 'triangle', .25); },
  snap: t => { [0, 4, 7, 12, 16].forEach((k, i) => tone(N(72 + k), t + i * .05, .12, 'square', .2)); noise(t, .08, .3); },
  win: t => { [60, 64, 67, 72, 67, 72, 76].forEach((k, i) => tone(N(k + 12), t + i * .11, .2, 'square', .22)); },
  lose: t => { [67, 63, 60, 55].forEach((k, i) => tone(N(k), t + i * .18, .3, 'triangle', .3)); },
  chest: t => { noise(t, .15, .2); [72, 76, 79, 84, 88, 91].forEach((k, i) => tone(N(k), t + .15 + i * .07, .18, 'square', .18)); },
  upgrade: t => { for (let i = 0; i < 8; i++) tone(N(64 + i * 2), t + i * .05, .1, 'square', .16); tone(N(88), t + .45, .4, 'triangle', .25); },
  // mejora de carta: un sonido distinto por nivel alcanzado, cada vez más largo y brillante
  up1: t => { [64, 67, 71].forEach((k, i) => tone(N(k + 12), t + i * .07, .14, 'triangle', .26)); },
  up2: t => { [62, 66, 69, 74, 78].forEach((k, i) => tone(N(k + 12), t + i * .06, .13, 'square', .17)); tone(N(98), t + .34, .25, 'triangle', .2); },
  up3: t => { noise(t, .1, .18); tone(N(48), t, .5, 'sawtooth', .12, null, N(60)); [60, 64, 67, 72, 76, 79, 84].forEach((k, i) => tone(N(k + 12), t + .08 + i * .055, .14, 'square', .16)); [72, 76, 79].forEach(k => tone(N(k + 12), t + .5, .45, 'triangle', .14)); },
  up4: t => { noise(t, .2, .22); tone(N(36), t, .7, 'sawtooth', .14, null, N(60)); for (let i = 0; i < 12; i++) tone(N(60 + [0, 4, 7][i % 3] + 12 * Math.floor(i / 3)), t + .1 + i * .045, .12, 'square', .15); [72, 76, 79, 84].forEach(k => tone(N(k + 12), t + .68, .8, 'triangle', .13)); [96, 100, 103, 108].forEach((k, i) => tone(N(k), t + .8 + i * .09, .2, 'square', .08)); },
  upSplit: t => { tone(N(84), t, .35, 'triangle', .22, null, N(48)); noise(t + .3, .18, .25); [55, 62, 67, 74, 79, 86].forEach((k, i) => tone(N(k + 12), t + .42 + i * .06, .16, 'square', .16)); tone(N(91), t + .8, .5, 'triangle', .2); },
  coin: t => { tone(N(83), t, .06, 'square', .18); tone(N(88), t + .06, .18, 'square', .18); },
  error: t => { tone(140, t, .18, 'square', .22); tone(120, t + .1, .2, 'square', .22); },
  omen: t => { tone(70, t, .9, 'sawtooth', .22, null, 38); tone(196, t, .5, 'triangle', .22, null, 784); noise(t + .28, .3, .3); [62, 69, 74, 81].forEach((k, i) => tone(N(k), t + .3 + i * .012, .9, 'triangle', .16)); tone(N(86), t + .34, 1.1, 'sine', .14); }, // golpe grave, subida y acorde de gong
  turn: t => { tone(N(76), t, .08, 'triangle', .25); tone(N(81), t + .08, .14, 'triangle', .25); },
  // efectos de las habilidades de las cartas: un sonido por tipo de efecto ('fx_' + tipo de js/app.js)
  fx_aura: t => { [84, 88, 91].forEach((k, i) => tone(N(k), t + i * .05, .16, 'triangle', .16)); tone(N(96), t + .16, .4, 'sine', .12); },
  fx_buff: t => { tone(N(72), t, .09, 'triangle', .22); tone(N(79), t + .08, .1, 'triangle', .22); tone(N(84), t + .16, .22, 'triangle', .2); tone(N(96), t + .2, .25, 'sine', .08); },
  fx_hand: t => { tone(N(76), t, .08, 'sine', .2); tone(N(83), t + .09, .16, 'sine', .2); noise(t, .06, .06); },
  fx_curse: t => { tone(440, t, .45, 'sawtooth', .13, null, 150); tone(311, t + .05, .4, 'triangle', .16, null, 110); noise(t + .1, .2, .08); },
  fx_bolt: t => { noise(t, .09, .3); tone(1700, t, .16, 'square', .16, null, 180); tone(90, t + .08, .2, 'sawtooth', .16, null, 50); },
  fx_quake: t => { tone(85, t, .55, 'sawtooth', .24, null, 38); noise(t, .45, .22); tone(55, t + .12, .4, 'square', .14, null, 34); },
  fx_steal: t => { tone(320, t, .28, 'triangle', .2, null, 980); tone(N(88), t + .3, .07, 'square', .14); tone(N(93), t + .37, .16, 'square', .14); },
  fx_draw: t => { noise(t, .1, .12); tone(700, t, .12, 'sine', .14, null, 1300); tone(N(88), t + .12, .1, 'triangle', .14); },
  fx_energy: t => { [72, 76, 79, 84].forEach((k, i) => tone(N(k), t + i * .06, .14, 'sine', .2)); },
  fx_self: t => { tone(N(60), t, .3, 'sawtooth', .1, null, N(72)); [72, 79, 84].forEach((k, i) => tone(N(k), t + .12 + i * .05, .2, 'triangle', .18)); },
  fx_summon: t => { tone(220, t, .3, 'triangle', .2, null, 880); noise(t + .25, .08, .12); tone(N(91), t + .28, .22, 'sine', .16); },
  fx_slash: t => { noise(t, .07, .32); tone(2000, t, .11, 'square', .13, null, 320); noise(t + .12, .12, .2); },
  fx_devour: t => { tone(170, t, .5, 'sawtooth', .2, null, 55); noise(t + .1, .25, .14); tone(N(48), t + .42, .25, 'triangle', .2); },
  fx_wind: t => { noise(t, .38, .1); tone(480, t, .36, 'sine', .14, null, 980); },
  fx_lock: t => { tone(150, t, .09, 'square', .22); noise(t, .05, .2); tone(110, t + .13, .16, 'square', .22); noise(t + .13, .06, .2); },
  zone: t => { tone(N(57), t, .7, 'sine', .22); tone(N(69), t + .02, .5, 'triangle', .14); tone(N(76), t + .06, .45, 'sine', .1); noise(t, .05, .1); },
  emote: t => { tone(N(79), t, .06, 'sine', .2); tone(N(86), t + .06, .12, 'sine', .2); },
};
function sfx(name) { if (!A.ctx || !A.sfxOn || A.muted) return; const f = SFX[name]; if (f) f(A.ctx.currentTime + 0.01); }

/* Música. 'menu' es un tema animado de aventura (150 pulsos por minuto, do mayor, batería, bajo saltarín, arpegio y melodía brillante): 16 compases de 16 pasos.
   'game' es orquestal en re menor, con ostinato de cuerdas y percusión de batalla: 8 compases. */
const mel = pairs => { const out = []; pairs.forEach(([n, len]) => { out.push([n, len]); for (let i = 1; i < len; i++) out.push(null); }); return out; };
const TRACKS = {
  menu: { spb: 0.1, pop: true, chords: [[53, 'M'], [55, 'M'], [52, 'm'], [57, 'm'], [53, 'M'], [55, 'M'], [48, 'M'], [48, 'M'], [57, 'm'], [53, 'M'], [48, 'M'], [55, 'M'], [57, 'm'], [53, 'M'], [55, 'M'], [55, 'M']],
    lead: mel([[76, 3], [77, 3], [79, 2], [81, 4], [79, 2], [77, 2], [79, 3], [74, 3], [79, 2], [83, 6], [0, 2], [79, 3], [76, 3], [79, 2], [83, 3], [81, 3], [79, 2], [76, 6], [72, 2], [76, 4], [81, 4],
      [81, 3], [84, 3], [81, 2], [77, 4], [81, 2], [84, 2], [86, 3], [83, 3], [79, 2], [83, 4], [86, 4], [88, 6], [86, 2], [84, 4], [79, 4], [84, 8], [0, 2], [79, 2], [84, 2], [86, 2],
      [88, 4], [84, 2], [81, 2], [84, 4], [88, 4], [89, 3], [88, 3], [84, 2], [81, 6], [0, 2], [79, 2], [84, 2], [88, 4], [86, 2], [84, 2], [86, 4], [83, 6], [79, 2], [83, 2], [86, 2], [91, 4],
      [88, 3], [88, 3], [84, 2], [88, 2], [91, 2], [93, 4], [89, 3], [88, 3], [84, 2], [89, 4], [93, 4], [91, 6], [86, 2], [91, 2], [93, 2], [95, 4], [91, 4], [86, 2], [83, 2], [79, 4], [0, 4]]) },
  game: { spb: 0.134, battle: true, chords: [[50, 'm'], [50, 'm'], [46, 'M'], [48, 'M'], [50, 'm'], [53, 'M'], [43, 'm'], [45, 'M']],
    lead: mel([[74, 4], [0, 4], [77, 2], [76, 2], [74, 4], [69, 6], [0, 2], [74, 4], [76, 4], [77, 6], [74, 2], [70, 4], [74, 4], [76, 6], [79, 2], [76, 4], [72, 4], [81, 4], [0, 2], [79, 2], [77, 4], [76, 4], [77, 4], [81, 4], [84, 6], [81, 2], [82, 4], [81, 2], [79, 2], [74, 8], [76, 4], [73, 4], [76, 4], [81, 4]]) },
};
// voz con ataque y caída suaves y filtro paso bajo: sirve para cuerdas, arpa y metales
function voice(freq, t0, dur, type, vol, atk, cut) { const c = A.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = type; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = cut || 2000; f.Q.value = .6;
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + atk); g.gain.setValueAtTime(vol, t0 + Math.max(atk, dur * .6)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(f); f.connect(g); g.connect(A.musicGain); o.start(t0); o.stop(t0 + dur + .05); }
function drum(t0, dur, vol, hp) { const c = A.ctx, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; g.gain.value = vol; if (hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; src.connect(f); f.connect(g); } else src.connect(g); g.connect(A.musicGain); src.start(t0); }
const timp = (t0, midi, vol) => tone(N(midi), t0, .5, 'sine', vol, A.musicGain, N(midi - 5)); // timbal: golpe grave que cae de tono
function startMusic() {
  if (A.timer) return;
  let next = A.ctx.currentTime + 0.1;
  A.timer = setInterval(() => {
    if (!A.ctx) return;
    if (!A.musicOn || A.muted || A.ctx.state !== 'running') { next = A.ctx.currentTime + 0.1; return; }
    if (FILES[A.track]) { next = A.ctx.currentTime + 0.1; return; } // esta pista suena desde un archivo: el sintetizador calla
    const T = TRACKS[A.track] || TRACKS.menu, spb = T.spb, LEN = T.chords.length * 16;
    while (next < A.ctx.currentTime + 0.3) {
      const st = A.step % LEN, bar = Math.floor(st / 16), s = st % 16, [root, kind] = T.chords[bar], third = kind === 'm' ? 3 : 4, tones = [0, third, 7, 12], barLen = spb * 16;
      if (T.pop) { // tema animado: batería, bajo en corcheas, arpegio en semicorcheas y melodía de sintetizador
        const B2 = bar >= 8, fill = (bar === 7 || bar === 15) && s >= 12;
        if (s === 0) [0, third, 7].forEach(k => { voice(N(root + 12 + k), next, barLen, 'sawtooth', .04, .04, 1400); voice(N(root + 12 + k) * 1.005, next, barLen, 'sawtooth', .028, .04, 1100); });
        if (s % 2 === 0) voice(N(root - 12 + [0, 0, 12, 0, 0, 12, 0, 12][s / 2]), next, spb * 1.7, 'sawtooth', .26, .008, 420); // bajo saltarín
        voice(N(root + 24 + tones[[0, 1, 2, 3, 2, 1, 2, 3][s % 8]]), next, spb * 1.4, 'triangle', B2 ? .075 : .055, .004, 3200); // arpegio
        if (s === 0 || s === 8 || s === 10 || (s === 6 && bar % 2)) tone(150, next, .14, 'sine', .75, A.musicGain, 45); // bombo
        if (s === 4 || s === 12 || fill) { drum(next, .13, fill ? .2 : .26, 1300); tone(200, next, .07, 'triangle', .18, A.musicGain, 140); } // caja (y redoble al cerrar cada parte)
        if (s % 2 === 0 || B2) drum(next, s === 14 ? .12 : .03, s % 2 ? .035 : .07, 7000); // charles
        if (s === 0 && bar % 8 === 0) drum(next, .9, .1, 5000); // platillo al empezar cada parte
        const l = T.lead[st]; if (l && l[0]) { const d = l[1] * spb; voice(N(l[0]), next, d * .92, 'square', .07, .012, 2600); voice(N(l[0]) * 1.006, next, d * .92, 'sawtooth', .045, .012, 2200); voice(N(l[0] + 12), next, Math.min(d, .25), 'sine', .035, .004, 6000); if (B2) voice(N(l[0] - ([0, 2, 4, 5, 7, 9, 11].includes((l[0] - 3) % 12) ? 3 : 4)), next, d * .9, 'square', .03, .02, 1800); }
        next += spb; A.step++; continue;
      }
      if (s === 0) { // cuerdas: el acorde del compás, sostenido
        voice(N(root - 12), next, barLen * 1.02, 'triangle', T.battle ? .3 : .34, .08, 500);
        [0, third, 7].forEach((k, i) => { voice(N(root + 12 + k), next, barLen * 1.05, 'sawtooth', T.battle ? .045 : .06, T.battle ? .15 : .5, 1100); voice(N(root + 12 + k) * 1.004, next, barLen * 1.05, 'sawtooth', T.battle ? .03 : .04, T.battle ? .15 : .5, 900); }); }
      if (T.battle) {
        if (s % 2 === 0) voice(N(root + [0, 7, 12, 7, 0, 7, 12, 15 + (kind === 'm' ? 0 : 1)][s / 2]), next, spb * 1.5, 'sawtooth', .1, .01, 1500); // ostinato de cuerdas en corcheas
        if (s === 0 || s === 6 || s === 10) voice(N(root - 24), next, spb * 3, 'sawtooth', .3, .01, 260);
        if (s === 0 || s === 8) timp(next, 38, .7); if (s === 4 || s === 12) drum(next, .16, .3, 700); if (s % 4 === 2) drum(next, .03, .08, 7000);
        if (bar === 7 && s >= 12) timp(next, 40 + (s - 12) * 2, .5); // redoble al final de la vuelta
      } else {
        if (s % 2 === 0) voice(N(root + 12 + tones[[0, 2, 1, 2, 3, 2, 1, 2][s / 2]] + (s === 8 ? 12 : 0)), next, spb * 5, 'triangle', .13, .005, 2600); // arpa
        if (s === 0) timp(next, 38, .35); if (s === 10 && bar % 2) timp(next, 33, .2);
      }
      const l = T.lead[st]; if (l && l[0]) { const d = l[1] * spb; if (T.battle) { voice(N(l[0]), next, d * .95, 'square', .07, .03, 1700); voice(N(l[0] - 12), next, d * .95, 'sawtooth', .05, .03, 1300); } else { voice(N(l[0]), next, d * 1.1, 'sine', .2, .08, 3000); voice(N(l[0]), next, d * 1.1, 'triangle', .07, .1, 2400); } }
      next += spb; A.step++;
    }
  }, 60);
}
// música propia: un archivo de audio por pista (menú / partida), en bucle. Si una pista no tiene archivo, suena la del juego
const FILES = {}; let player = null;
function syncFile() { const url = FILES[A.track], on = url && A.musicOn && !A.muted && A.ctx; if (!on) { A.file = null; if (player) player.pause(); return; }
  if (!player) { player = new Audio(); player.loop = true; } if (player.dataset.src !== url) { player.dataset.src = url; player.src = url; } player.volume = Math.max(0, Math.min(1, .6 * A.musicVol)); A.file = url.slice(0, 40); player.play().catch(() => {}); }
function setFiles(o) { ['menu', 'game'].forEach(k => { if (o && typeof o[k] === 'string' && o[k]) FILES[k] = o[k]; else delete FILES[k]; }); syncFile(); }
function setTrack(k) { if (A.track !== k) { A.track = k; A.step = 0; } syncFile(); }
function setMusic(on) { A.musicOn = on; if (A.musicGain) A.musicGain.gain.value = on ? 0.26 * A.musicVol : 0; syncFile(); }
function setSfx(on) { A.sfxOn = on; if (A.sfxGain) A.sfxGain.gain.value = on ? 0.5 * A.sfxVol : 0; }
// volumen de 0 a 1 para la música y para los efectos
function setVol(music, sfxV) { const cl = v => Math.max(0, Math.min(1, +v)); if (music != null && isFinite(music)) A.musicVol = cl(music); if (sfxV != null && isFinite(sfxV)) A.sfxVol = cl(sfxV); setMusic(A.musicOn); setSfx(A.sfxOn); }
function setMuted(m) { A.muted = m; if (A.master) A.master.gain.value = m ? 0 : 0.8; syncFile(); }
A.track = 'menu';
G.AUDIO = { setFiles, setVol, init, sfx, setMusic, setSfx, setMuted, setTrack, state: A };
})(window);

