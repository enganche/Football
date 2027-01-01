// Ball, boots and whistle are made here. The crowd is recorded in real grounds (public domain, cut by tools/crowd.mjs) and fetched once a match
// is on the screen; until it has arrived, or without a network, a made-up crowd stands in. Two groups with their own volume, then the master and a limiter. The commentator (talk.js) joins after the limiter.
let A = null, M, V, out, back, B = {}, limit, crowd, noise, throats, palms, chantT = 6, bedAt = 0, bedL = -1, lastTouch = 0, asked = false, made = false;
/** recordings in the order they are needed; those that repeat have their length in seconds */
const FILES = ['bed', 'goal1', 'ooh1', 'hot', 'clap', 'ooh2', 'goal2', 'boo', 'ooh3', 'chant1', 'chant2'], LOOP = { bed: 21, hot: 8.6 }, real = {}, beds = {}, now = {}, last = {};
const vary = (k) => 1 + (Math.random() * 2 - 1) * k, sq = (v) => v * v, /** the commentator's loudness: with the master up to where his peaks would be cut off, since no limiter holds him */ loud = (v) => Math.min(1.1, sq(v) * 1.5);
/** mouth shapes: [centre, sharpness, share] of the three bands a voice is squeezed through */
const VOWEL = { a: [[760, 5, 1], [1250, 6, .6], [2600, 7, .22]], o: [[460, 5, 1], [860, 6, .5], [2400, 7, .12]], u: [[330, 5, 1], [720, 6, .32], [2250, 7, .06]] };
export const Sound = {
  vol: .8, on: true, mix: { crowd: 1, play: 1, music: 1, talk: 1 }, live: false, ctx: () => A, bus: (k) => B[k],
  init() {
    if (A) { if (A.state !== 'running' && !document.hidden) A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { A = new C(); } catch { return; }
    M = A.createGain(); M.gain.value = this.on ? sq(this.vol) * 1.25 : 0; limit = A.createDynamicsCompressor(); limit.threshold.value = -12; limit.knee.value = 8; limit.ratio.value = 8; limit.attack.value = .003; limit.release.value = .2; M.connect(limit); out = A.createGain(); limit.connect(out); out.connect(A.destination);
    for (const k of ['crowd', 'play', 'music']) { B[k] = A.createGain(); B[k].gain.value = sq(this.mix[k]); if (k === 'play') B[k].connect(M); }
    V = A.createGain(); V.gain.value = this.on ? loud(this.vol) : 0; V.connect(out); B.talk = A.createGain(); B.talk.gain.value = sq(this.mix.talk); B.talk.connect(V);
    back = [900, 2400].map((f) => { const b = A.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = .6; b.gain.value = 0; return b; }); back.push(A.createGain()); [B.crowd, ...back, M].reduce((a, b) => (a.connect(b), b)); back.push(A.createGain()); B.music.connect(back[3]); back[3].connect(M);
    const n = A.sampleRate * 4; noise = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = noise.getChannelData(c); let b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = .97 * b + .03 * w; d[i] = b * 5.5 + w * .10; } for (let i = 0; i < 4000; i++) { const t = i / 4000; d[i] = d[i] * t + d[n - 4000 + i] * (1 - t); } }
    crowd = {}; const mk = (f, q, g) => { const s = A.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = .8 + Math.random() * .4; const b = A.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const G = A.createGain(); G.gain.value = 0; s.connect(b); b.connect(G); G.connect(B.crowd); s.start(); return { g: G, s, base: g }; }; crowd.low = mk(420, .6, .34); crowd.mid = mk(900, .9, .20); crowd.hi = mk(1900, .8, .05);
  },
  /** one file after the other, so that the match never waits for sound; not at all for people who asked to save data */
  async load() {
    asked = true; const c = navigator.connection; if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return this.people(); let D = A; try { D = new OfflineAudioContext(1, 1, 32000); } catch {} // 32 kHz is what the files hold: a third less memory
    for (const k of FILES) try { const r = await fetch(`assets/sound/${k}.mp3`, { priority: 'low' }); if (!r.ok) throw new Error(r.status); const b = await r.arrayBuffer(); real[k] = await new Promise((ok, no) => { const p = D.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }); if (LOOP[k]) this.lay(k); } catch { this.people(); }
  },
  /** a bed of noise that never ends: the same recording twice, left and right, at different places and speeds, so that nobody hears it come round */
  lay(k) {
    const G = A.createGain(); G.gain.value = 0; G.connect(B.crowd); beds[k] = G; for (const e of [-1, 1]) { const s = A.createBufferSource(); s.buffer = real[k]; s.loop = true; s.loopStart = .12; s.loopEnd = .12 + LOOP[k]; s.playbackRate.value = 1 + e * .017; let to = G; if (A.createStereoPanner) { to = A.createStereoPanner(); to.pan.value = e * .75; to.connect(G); } s.connect(to); s.start(0, .12 + (e > 0 ? LOOP[k] * .47 : 0)); }
    bedL = -1; if (k === 'bed') { const t = A.currentTime; for (const q of Object.values(crowd)) { q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, .8); q.s.stop(t + 5); } crowd = {}; }
  },
  /** one of the recordings called `kind`, never the same twice in a row; a new one takes over from the one before it. False when none has arrived */
  play(kind, g, { pan = 0, rate = 1, hi = 0, wait = 0, solo = kind } = {}) {
    if (this.empty) return true; const L = FILES.filter((k) => real[k] && k.replace(/\d$/, '') === kind); if (!A || !L.length) return false; const P = L.length > 1 ? L.filter((k) => k !== last[kind]) : L, k = last[kind] = P[Math.floor(Math.random() * P.length)], t = A.currentTime + wait, s = A.createBufferSource(), G = A.createGain(); s.buffer = real[k]; s.playbackRate.value = rate * vary(.025); G.gain.value = g * vary(.08);
    const o = now[solo]; if (o) { o.gain.cancelScheduledValues(t); o.gain.setTargetAtTime(0, t, .25); } now[solo] = G; s.onended = () => { if (now[solo] === G) now[solo] = null; G.disconnect(); }; let from = s; if (hi) { from = A.createBiquadFilter(); from.type = 'lowpass'; from.frequency.value = hi; s.connect(from); } from.connect(G); G.connect(this.out(pan, 'crowd')); s.start(t); return true;
  },
  /** forty odd voices and a few hundred claps, mixed once in small portions so that no frame is held up */
  people() {
    if (made) return; made = true; const sr = 22050, n = Math.floor(sr * 3), b = A.createBuffer(2, n, sr), D = [b.getChannelData(0), b.getChannelData(1)]; let i = 0;
    const add = () => {
      if (i >= 44) { for (const d of D) { let m = 0; for (let k = 0; k < n; k++) m = Math.max(m, Math.abs(d[k])); for (let k = 0; k < n; k++) d[k] /= m || 1; } throats = b; return; }
      for (let c = 0; c < 4; c++, i++) { // each starts late, slides up to a note of its own, wavers and sinks
        const d = D[i & 1], e = D[1 - (i & 1)], f0 = (i % 3 ? 118 : 215) * (1 + Math.random() * .7), at = Math.floor(Math.random() * .4 * sr), len = Math.min(n - at, Math.floor((1.5 + Math.random() * 1.4) * sr)), up = .1 + Math.random() * .35, w = (4 + Math.random() * 2.5) * 6.283 / sr, share = .3 + Math.random() * .5; let p = Math.random(), f = f0, a = 0;
        for (let s = 0; s < len; s++) { if ((s & 31) === 0) { const u = s / len; f = f0 * (1 + up * Math.min(1, u * 5)) * (1 - .25 * u * u) * (1 + .014 * Math.sin(s * w)) / sr; a = Math.min(1, u * 12) * Math.sqrt(1 - u); } p += f; if (p > 1) p -= 1; const v = (p * 2 - 1) * a; d[at + s] += v; e[at + s] += v * share; }
      } setTimeout(add, 30);
    }; add();
    const q = A.createBuffer(2, n, sr); for (let k = 0; k < 520; k++) { const d = q.getChannelData(k & 1), t = Math.random() ** 1.25, at = Math.floor(t * (n - 400)), g = (.35 + Math.random() * .65) * (1 - t * .75), r = 60 + Math.random() * 90; for (let s = 0; s < 380; s++) d[at + s] += (Math.random() * 2 - 1) * g * Math.exp(-s / r); } palms = q;
  },
  /** the mix as a track for goal clips */
  stream() { if (!A || !A.createMediaStreamDestination) return null; if (!this.sd) { this.sd = A.createMediaStreamDestination(); out.connect(this.sd); } return this.sd.stream; },
  setVol(v, on) { this.vol = v; this.on = on; if (M) { M.gain.setTargetAtTime(on ? sq(v) * 1.25 : 0, A.currentTime, .05); V.gain.setTargetAtTime(on ? loud(v) : 0, A.currentTime, .05); } },
  setMix(c, p, m = 1, t = 1) { this.mix = { crowd: c, play: p, music: m, talk: t }; if (A) for (const k in B) B[k].gain.setTargetAtTime(sq(this.mix[k]), A.currentTime, .05); },
  /** the stand (and the music of the opening) steps back by so many dB from one moment to another, most of all where a voice lives, and stays there: a stand that swells up after every word sounds like an echo */
  duck(from, to, db) { if (!A) return; const t = A.currentTime, go = (p, v, at, k) => { p.cancelScheduledValues(t); if (db) p.setTargetAtTime(v, Math.max(t, at), .07); p.setTargetAtTime(k, Math.max(t, to), .5); }; go(back[0].gain, -5, from - .05, 0); go(back[1].gain, -5, from - .05, 0); go(back[2].gain, 10 ** (db / 20), from - .05, 1); go(back[3].gain, .3, from - .05, 1); },
  /** a page nobody looks at makes no noise and costs no battery */
  sleep(h) { if (!A) return; h ? A.suspend() : A.resume(); },
  /** the murmur of the stands; it breathes a little by itself. Called every frame, passed on a few times a second */
  /** empty: nobody in the stands, as on a training day */
  bed(level, dt) {
    if (!A) return; if (this.empty) level = 0; const t = A.currentTime; if (t - bedAt > .3 || Math.abs(level - bedL) > .12) { bedAt = t; bedL = level; if (!level) for (const k in now) if (now[k]) now[k].gain.setTargetAtTime(0, t, .3); /* back in the menu: no roar left over */ for (const k in crowd) crowd[k].g.gain.setTargetAtTime(crowd[k].base * level * vary(.16), t, .4); if (beds.bed) beds.bed.gain.setTargetAtTime(level * .55 * vary(.1), t, .5); if (beds.hot) beds.hot.gain.setTargetAtTime(Math.max(0, level - .5) * .75 * vary(.1), t, level > .8 ? .25 : 1.2); }
    if (!asked && level > .1 && dt) this.load(); if (this.live && level > .1 && dt) { chantT -= dt; if (chantT < 0) { chantT = (real.chant1 ? 20 : 10) + Math.random() * 16; this.chant(level); } }
  },
  /** where a sound comes out: its group, and left or right in the picture */
  out(pan, group = 'play') { if (!pan || !A.createStereoPanner) return B[group]; const P = A.createStereoPanner(); P.pan.value = pan * .6; P.connect(B[group]); return P; },
  burst(f, q, g, a, h, r, type = 'bandpass', to = B.crowd, buf = noise) { if (!A || !buf) return; const t = A.currentTime, s = A.createBufferSource(); s.buffer = buf; s.loop = true; const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const G = A.createGain(); G.gain.setValueAtTime(0.0001, t); G.gain.linearRampToValueAtTime(g, t + a); G.gain.setValueAtTime(g, t + a + h); G.gain.exponentialRampToValueAtTime(.0001, t + a + h + r); s.connect(b); b.connect(G); G.connect(to); s.start(t, Math.random() * 3); s.stop(t + a + h + r + .05); return b; },
  tone(f0, f1, g, d, type = 'sine', w = 0, to = B.play) { if (!A) return; const t = A.currentTime + w, o = A.createOscillator(), G = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(G); G.connect(to); o.start(t); o.stop(t + d + .02); },
  /** the stand calls out together: vowel, loudness, speed at the start and at the end, wait */
  shout(vowel, g, r0, r1, len, wait = 0) {
    if (!A || !throats) return; const t = A.currentTime + wait, s = A.createBufferSource(), G = A.createGain(); s.buffer = throats; s.playbackRate.setValueAtTime(r0 * vary(.03), t); s.playbackRate.linearRampToValueAtTime(r1, t + len); G.gain.setValueAtTime(.0001, t); G.gain.linearRampToValueAtTime(g, t + .09); G.gain.setValueAtTime(g, t + len * .5); G.gain.exponentialRampToValueAtTime(.0001, t + len);
    for (const [f, q, k] of VOWEL[vowel]) { const b = A.createBiquadFilter(), v = A.createGain(); b.type = 'bandpass'; b.frequency.value = f * vary(.04); b.Q.value = q; v.gain.value = k * 1.9; s.connect(b); b.connect(v); v.connect(G); } G.connect(B.crowd); s.start(t); s.stop(t + len + .05);
  },
  /** boot, head or hand on the ball. Every strike differs a little, as real ones do */
  kick(v, kind, pan = 0) {
    if (!A) return; if (kind === 'touch' || kind === true) { if (A.currentTime - lastTouch < .08) return; lastTouch = A.currentTime; } const k = Math.min(1, v / 30), j = vary(.07), L = vary(.14), to = this.out(pan);
    if (kind === 'touch' || kind === true) { this.tone(175 * j, 72, .075 * L, .05, 'sine', 0, to); this.burst(1150 * j, .7, .035 * L, .001, .003, .03, 'bandpass', to); }
    else if (kind === 'header') { this.tone(250 * j, 120, .20 * L, .06, 'sine', 0, to); this.burst(720 * j, .9, .14 * L, .001, .004, .05, 'bandpass', to); }
    else if (kind === 'throw') this.burst(900 * j, .8, .04 * L, .002, .004, .05, 'bandpass', to);
    else if (kind === 'shot') { this.tone((125 + k * 55) * j, 42, (.32 + k * .5) * L, .10 + k * .06, 'sine', 0, to); this.tone(320 * j, 110, .07 + k * .12, .045, 'triangle', 0, to); this.burst((1800 + k * 1100) * j, .7, (.10 + k * .24) * L, .001, .006, .06, 'bandpass', to); }
    else { this.tone((150 + k * 45) * j, 52, (.12 + k * .34) * L, .06 + k * .05, 'sine', 0, to); this.burst((1500 + k * 700) * j, .8, (.05 + k * .15) * L, .001, .004, .042, 'bandpass', to); }
  },
  bounce(v, pan = 0) { this.tone(125 * vary(.06), 58, Math.min(.2, v * .02), .07, 'sine', 0, A && this.out(pan)); },
  whistle(n = 1, long, wait = 0) { if (!A) return; const j = vary(.012); for (let i = 0; i < n; i++) { const t = A.currentTime + wait + i * .32, d = (long && i === n - 1) ? .75 : .2; const G = A.createGain(); G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(.11, t + .015); G.gain.setValueAtTime(.11, t + d); G.gain.linearRampToValueAtTime(0, t + d + .05); const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = 38; lg.gain.value = 130; l.connect(lg); for (const f of [2750, 3080]) { const o = A.createOscillator(); o.type = 'triangle'; o.frequency.value = f * j; lg.connect(o.frequency); o.connect(G); o.start(t); o.stop(t + d + .06); } l.start(t); l.stop(t + d + .06); G.connect(B.play); } },
  /** k: 1 the home side scored, about .4 the visitors did: their corner cheers, the rest groans */
  goal(k = 1) { if (k >= .55 ? this.play('goal', 1.1 * k) : this.play('goal', .24, { pan: Math.random() < .5 ? -1 : 1, hi: 1500 })) { k >= .55 ? this.play('clap', .5 * k, { wait: 4.5 }) : this.play('ooh', .36, { rate: .94 }); return; } const n = .35 + k * .65; this.burst(760, .5, .85 * n, .10, 2.4 * k, 2 + 1.4 * k); this.burst(1500, .7, .36 * n, .15, 1.8 * k, 1.6 + 1.2 * k); this.burst(380, .7, .65 * n, .08, 2.6 * k, 2 + k); if (k >= .55) { this.shout('a', .95 * k, 1.02, .96, 2.9); this.shout('a', .7 * k, .92, 1.0, 2.8, .45); this.clap(.8 * k, .9); } else { this.shout('o', .8, .92, .74, 2.2); this.shout('a', .3, 1.05, 1, 2.4, .15); } },
  ooh(k = 1) { if (this.play('ooh', .7 * k)) return; const b = this.burst(620, 1.1, .42 * k, .12, .25, 1.0); if (b) b.frequency.exponentialRampToValueAtTime(360, A.currentTime + 1.2); this.shout('o', .55 * k, 1.04, .78, 1.7); },
  clap(k = 1, wait = 0) { if (this.play('clap', .55 * k, { wait })) return; if (!A || !palms) return; const t = A.currentTime + wait, s = A.createBufferSource(), b = A.createBiquadFilter(), G = A.createGain(); s.buffer = palms; s.playbackRate.value = vary(.05); b.type = 'bandpass'; b.frequency.value = 1350; b.Q.value = .5; G.gain.setValueAtTime(.0001, t); G.gain.linearRampToValueAtTime(.5 * k, t + .25); s.connect(b); b.connect(G); G.connect(B.crowd); s.start(t); },
  boo() { if (this.play('boo', .5)) return; this.burst(260, 1.4, .34, .3, .7, 1.1); this.shout('u', .45, .72, .66, 2.4); },
  post(pan = 0, k = 1) { if (!A) return; const to = this.out(pan), j = vary(.02); for (const [f, g, d] of [[610, .3, .55], [1240, .18, .42], [2130, .1, .3], [3370, .05, .16]]) this.tone(f * j, f * j * .985, g * (.4 + k * .6), d, 'sine', 0, to); this.burst(2600, .8, .16 * k, .001, .004, .04, 'bandpass', to); },
  net(pan = 0) { if (!A) return; const to = this.out(pan); this.burst(3200, .6, .22, .01, .05, .28, 'highpass', to); this.burst(1100, .8, .10, .01, .08, .3, 'bandpass', to); },
  slide(pan = 0) { if (A) this.burst(2100 * vary(.1), .5, .18, .02, .18, .22, 'bandpass', this.out(pan)); },
  thud(pan = 0, k = 1) { if (!A) return; const to = this.out(pan), j = vary(.1); this.tone(112 * j, 50, Math.min(.34, .22 * k), .12, 'sine', 0, to); this.burst(480 * j, .8, Math.min(.12, .07 * k), .002, .01, .07, 'bandpass', to); },
  ui() { this.tone(620, 760, .06, .06, 'triangle'); }, /** the focus moves on */ move() { this.tone(900, 860, .028, .028, 'triangle'); }, ok() { this.tone(520, 520, .07, .07, 'triangle'); this.tone(780, 780, .07, .10, 'triangle', .07); },
  /** a stand far away sings to its drum. The made-up one: a drum in one corner, hands on every beat, and now and then a sung "ô" that goes up and comes home */
  chant(level = .5) { if (!A || this.play('chant', .28 + level * .25, { pan: Math.random() < .5 ? -.9 : .9 })) return; const p = [[0, .4, .8, 1.0, 1.2], [0, .3, .6, 1.2, 1.5, 1.8], [0, .5, .75, 1, 1.5]][Math.floor(Math.random() * 3)], k = Math.min(1, .5 + level * .6), sing = Math.random() < .5, tune = [1, 1.122, 1.26, 1.122, 1], to = this.out(Math.random() < .5 ? -.8 : .8, 'crowd'); for (let r = 0; r < 4; r++) p.forEach((q, i) => { const w = r * 2.2 + q; this.tone(92, 60, .13 * k, .16, 'sine', w, to); if (r > 0) this.beat(w, .10 * k, to); if (sing && r > 0) this.shout('o', .16 * k, tune[i % 5], tune[i % 5], .34, w); }); },
  beat(w, g, to) { const t = A.currentTime + w, s = A.createBufferSource(), b = A.createBiquadFilter(), G = A.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = 1500; b.Q.value = .8; G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.0001, t + .07); s.connect(b); b.connect(G); G.connect(to); s.start(t, Math.random() * 3, .09); },
};
