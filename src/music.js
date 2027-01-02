// Music for the minutes before kick-off. Nothing here is a recording and nothing is borrowed: every competition and every country gets a short tune
// of its own, made from its name, and an orchestra of simple voices plays it. The anthems are invented ones, not the real hymns.
import { Sound } from './audio.js';
const SR = 32000, hz = (n) => 440 * 2 ** ((n - 69) / 12), MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], cache = new Map();
const dice = (word) => { let a = 2166136261; for (const c of word) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
/** beats: speed. bars: chords as steps of the scale, four beats each (three in a waltz). feel: lengths of the notes in one bar */
const TUNES = {
  hymn: { bpm: 80, min: 0, bars: [0, 4, 5, 3, 0], feel: [[2, 2], [1.5, .5, 2], [2, 1, 1]], lead: 'strings', choir: .5, horn: 1, timp: 1 },
  march: { bpm: 116, min: 0, bars: [0, 3, 1, 4, 0], feel: [[1.5, .5, 1, 1], [1, 1, 1.5, .5], [.5, .5, 1, 2]], lead: 'brass', drum: 'march', timp: 1 },
  drive: { bpm: 126, min: 1, bars: [0, 5, 2, 6, 0], feel: [[1.5, 1.5, 1], [.5, .5, 1, 1.5, .5], [3, 1]], lead: 'synth', drum: 'four', pulse: 1 },
  bright: { bpm: 118, min: 0, bars: [0, 4, 5, 3, 0], feel: [[.5, .5, 1, .5, 1.5], [1.5, .5, 1, 1], [1, .5, .5, 2]], lead: 'mallet', drum: 'clap', pulse: .6 },
};
const HYMNS = {
  slow: { bpm: 76, min: 0, bars: [0, 3, 4, 0], feel: [[2, 1, 1], [1.5, .5, 1, 1], [2, 2]], lead: 'brass', sing: 1, timp: 1 },
  march: { bpm: 104, min: 0, bars: [0, 3, 4, 0], feel: [[1.5, .5, 1, 1], [1, 1, 1.5, .5], [1.5, .5, 2]], lead: 'brass', sing: 1, drum: 'march', timp: 1 },
  waltz: { bpm: 88, three: 1, min: 0, bars: [0, 4, 3, 4, 0], feel: [[1, 1, 1], [1.5, .5, 1], [2, 1]], lead: 'brass', sing: 1, timp: 1 },
  minor: { bpm: 84, min: 1, bars: [0, 5, 4, 0], feel: [[2, 1, 1], [1.5, .5, 2]], lead: 'strings', sing: 1, horn: 1, timp: 1 },
};
const MOOD = { lac: 'march', ves: 'waltz', hos: 'slow', mer: 'march', pam: 'march', cos: 'march', kar: 'march' };

/** the tune: a chord note on the strong beat, small steps in between, home at the end */
function melody(q, rnd) {
  const beats = q.three ? 3 : 4, L = []; let at = 0, d = 7 + [0, 2, 4][Math.floor(rnd() * 3)], first = q.feel[Math.floor(rnd() * q.feel.length)], other = q.feel[Math.floor(rnd() * q.feel.length)];
  q.bars.forEach((c, i) => { const end = i === q.bars.length - 1; if (end) { L.push([at, beats, 7 + (d > 10 ? 7 : 0)]); return; } const F = i % 2 ? other : first; let b = 0; for (const n of F) { if (Number.isInteger(b)) { const T = [c, c + 2, c + 4, c + 7, c + 9, c + 11, c + 14].filter((x) => x > 3 && x < 14).sort((x, y) => Math.abs(x - d) - Math.abs(y - d)); d = b || i ? T[Math.floor(rnd() * Math.min(3, T.length))] : T[0]; } else d += rnd() < .5 ? 1 : -1; L.push([at + b, n, d]); b += n; } at += beats; }); return L;
}
/** play the whole thing into a buffer, off the main thread */
async function render(q, seed, len) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new C(2, Math.ceil(SR * (len + 1.6)), SR), rnd = dice(seed), beats = q.three ? 3 : 4, all = q.bars.length * beats, b = Math.min(60 / q.bpm * 1.12, len / (all - .6)), key = 48 + Math.floor(rnd() * 7), S = q.min ? MIN : MAJ, note = (d, o = 0) => key + o * 12 + Math.floor(d / 7) * 12 + S[(d % 7 + 7) % 7], T0 = .05;
  const noise = c.createBuffer(1, SR * 2, SR), N = noise.getChannelData(0); for (let i = 0; i < N.length; i++) N[i] = Math.random() * 2 - 1;
  // hall: the sound of a stadium's loudspeakers, a second and a half long
  const out = c.createGain(), wet = c.createGain(), hall = c.createConvolver(), ir = c.createBuffer(2, SR * 1.7, SR); for (let k = 0; k < 2; k++) { const D = ir.getChannelData(k); let lp = 0; for (let i = 0; i < D.length; i++) { lp += (Math.random() * 2 - 1 - lp) * .42; D[i] = lp * Math.exp(-i / SR * 3.4) * Math.min(1, i / 300); } } hall.buffer = ir; wet.gain.value = .34; out.connect(c.destination); out.connect(wet); wet.connect(hall); hall.connect(c.destination);
  const env = (t, d, a, r, g) => { const G = c.createGain(), e = t + Math.max(a, d); G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(g, t + a); G.gain.setValueAtTime(g * .86, e); G.gain.linearRampToValueAtTime(0, e + r); return G; }, pan = (x, to = out) => { const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = x; p.connect(to); return p; };
  const osc = (type, f, det, t, e, to) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(t); o.stop(e); return o; }, filt = (type, f, Q, to) => { const k = c.createBiquadFilter(); k.type = type; k.frequency.value = f; k.Q.value = Q; k.connect(to); return k; };
  const brass = (t, n, d, g, x = 0) => { const G = env(t, d - .05, .035, .12, g), F = filt('lowpass', 500, .8, G); G.connect(pan(x)); F.frequency.setValueAtTime(420, t); F.frequency.linearRampToValueAtTime(2600, t + .07); F.frequency.linearRampToValueAtTime(1500, t + .3); for (const k of [-6, 5]) osc('sawtooth', hz(n), k, t, t + d + .2, F); };
  const strings = (t, n, d, g, x = 0) => { const G = env(t, d - .05, .14, .3, g), F = filt('lowpass', 2100, .5, G); G.connect(pan(x)); for (const k of [-9, 0, 8]) osc('sawtooth', hz(n), k, t, t + d + .4, F); };
  const synth = (t, n, d, g, x = 0) => { const G = env(t, d - .06, .012, .16, g), F = filt('lowpass', 900, 2.2, G); G.connect(pan(x)); F.frequency.setValueAtTime(3800, t); F.frequency.exponentialRampToValueAtTime(900, t + Math.min(.5, d)); osc('sawtooth', hz(n), -7, t, t + d + .2, F); osc('square', hz(n), 7, t, t + d + .2, F); };
  const mallet = (t, n, d, g, x = 0) => { for (const [m, k, r] of [[1, 1, .5], [4, .22, .16], [10, .07, .05]]) { const G = c.createGain(); G.gain.setValueAtTime(g * k * 1.5, t); G.gain.exponentialRampToValueAtTime(.0001, t + r + .1); G.connect(pan(x)); osc('sine', hz(n) * m, 0, t, t + r + .15, G); } if (d > .7) brass(t, n - 12, d * .8, g * .5, x); };
  /** people: every voice a little early or late and never quite on the note */
  const voices = (t, n, d, g, k = 5) => { for (let i = 0; i < k; i++) { const low = i % 3 ? -12 : 0, late = rnd() * .09, G = env(t + late, d - .1, .09, .2, g / Math.sqrt(k)), P = pan(rnd() * 1.6 - .8), f = hz(n + low); G.connect(P); const src = c.createGain(); for (const [fr, Q, a] of [[620, 5, 1], [1080, 6, .55], [2500, 7, .16]]) { const e = c.createGain(); e.gain.value = a; e.connect(G); src.connect(filt('bandpass', fr * (1 + rnd() * .12), Q, e)); } const o = osc('sawtooth', f, (rnd() - .5) * 46, t + late, t + late + d + .3, src), v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 4.6 + rnd() * 1.4; vg.gain.value = f * .007; v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + d + .5); } };
  const hit = (t, f, Q, g, r, type = 'bandpass') => { const s = c.createBufferSource(), G = c.createGain(); s.buffer = noise; G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.0001, t + r); s.connect(filt(type, f, Q, G)); G.connect(out); s.start(t, rnd()); s.stop(t + r + .02); }, thump = (t, f0, f1, g, r) => { const G = c.createGain(), o = c.createOscillator(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + r * .5); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.0001, t + r); o.connect(G); G.connect(out); o.start(t); o.stop(t + r); };
  const swell = (t, d, g) => { const s = c.createBufferSource(), G = c.createGain(); s.buffer = noise; s.loop = true; G.gain.setValueAtTime(.0001, t); G.gain.exponentialRampToValueAtTime(g, t + d); G.gain.exponentialRampToValueAtTime(.0001, t + d + 1.5); s.connect(filt('highpass', 5200, .5, G)); G.connect(out); s.start(t); s.stop(t + d + 1.5); }, roll = (t, d, f, g) => { const n = Math.floor(d / .055); for (let i = 0; i < n; i++) thump(t + i * .055, f * 1.15, f, g * (.25 + .75 * i / n), .28); };
  const play = { brass, strings, synth, mallet }[q.lead];
  for (const [at, n, d] of melody(q, rnd)) { const t = T0 + at * b, l = n * b; play(t, note(d, q.lead === 'strings' ? 1 : 1), l, .15, -.1); if (q.lead === 'brass') brass(t, note(d - 2, 1), l, .075, .35); if (q.sing) voices(t, note(d, 1), l, .34, 6); else if (q.choir) voices(t, note(d, 1), l, .2, 3); }
  q.bars.forEach((r, i) => {
    const t = T0 + i * beats * b, l = beats * b, last = i === q.bars.length - 1; [0, 2, 4].forEach((k, j) => { (q.pulse ? synth : strings)(t, note(r + k, 1) - (j === 2 ? 12 : 0), q.pulse ? l * .5 : l, q.pulse ? .028 : .045, j * .5 - .5); if (q.horn || last) brass(t, note(r + k), l, .045, .5 - j * .5); });
    if (q.pulse) for (let k = 0; k < (last ? 1 : beats * 2); k++) synth(t + k * b / 2, note(r, -1), b * .42, .1); else { osc('triangle', hz(note(r, -1)), 0, t, t + l, (() => { const G = env(t, l - .1, .04, .1, .2); G.connect(out); return G; })()); }
    if (q.timp) { thump(t, 104, 78, .5, .8); if (i === q.bars.length - 2) { roll(t + l * .5, l * .5, 82, .32); swell(t + l * .3, l * .7, .11); } }
    if (q.drum) for (let k = 0; k < (last ? 1 : beats); k++) { const x = t + k * b; if (q.drum === 'four' || (q.drum === 'clap' && k % 2 === 0)) thump(x, 150, 46, .55, .26); if (q.drum === 'march') { hit(x, 1900, .7, k % 2 ? .2 : .11, .13); if (k % 2) { hit(x + b * .5, 1900, .7, .08, .08); hit(x + b * .75, 1900, .7, .1, .08); } } if (q.drum === 'four') { hit(x + b / 2, 8200, .8, .1, .06, 'highpass'); if (k % 2) hit(x, 1700, .6, .22, .16); } if (q.drum === 'clap') { hit(x + b / 2, 7000, .8, .06, .05, 'highpass'); if (k % 2) for (const o of [0, .012, .026]) hit(x + o, 1300, 1.1, .2, .11); } if (last) swell(x - .02, .02, .13); }
  });
  const B = await new Promise((ok, no) => { c.oncomplete = (e) => ok(e.renderedBuffer); const p = c.startRendering(); if (p && p.then) p.then(ok, no); }); let top = 0, sum = 0; const n = Math.floor(SR * len); for (let k = 0; k < 2; k++) { const D = B.getChannelData(k); for (let i = 0; i < D.length; i++) { const v = Math.abs(D[i]); if (v > top) top = v; if (i < n) sum += v * v; } } B.even = Math.min(.12 / Math.sqrt(sum / n / 2 || 1), .8 / (top || 1)); return B;
}
let now = null, ask = 0, began = null;
/** recordings (final.js): made as loud as the tunes */
const files = new Map(), fetched = (url) => { let j = files.get(url); if (!j) { const A = Sound.ctx(); if (!A) return Promise.resolve(null); j = fetch(url).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, no) => { const p = A.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); })).then((B) => { const D = B.getChannelData(0); let sum = 0, top = 0; for (let i = 0; i < D.length; i += 7) { sum += D[i] * D[i]; top = Math.max(top, Math.abs(D[i])); } B.even = Math.min(.13 / Math.sqrt(sum / (D.length / 7) || 1), .95 / (top || 1)); return B; }).catch(() => { files.delete(url); return null; }); files.set(url, j); } return j; };
const want = (kind, id, len) => { const k = kind + id + len; let j = cache.get(k); if (!j) { const q = kind === 'anthem' ? HYMNS[MOOD[id] || Object.keys(HYMNS)[Math.floor(dice('mood' + id)() * 4)]] : TUNES[kind]; j = render(q, kind + id, len).catch(() => null); if (cache.size > 7) cache.delete(cache.keys().next().value); cache.set(k, j); } return j; };
export const Music = {
  /** have a tune ready before it is needed */
  ready(kind, id, len) { if (Sound.ctx()) want(kind, id, len); },
  theme(kind, id, len) { this.run(want, kind, id, len, .8); },
  anthem(id, len) { this.run(want, 'anthem', id, len, 1); },
  async run(f, kind, id, len, g) {
    const A = Sound.ctx(); if (!A || !Sound.on) return; const n = ++ask, B = await f(kind, id, len); if (!B || n !== ask) return; this.fade(.25); const s = A.createBufferSource(), G = A.createGain(), t = A.currentTime, e = t + len; s.buffer = B; G.gain.setValueAtTime(g * B.even, t); G.gain.setValueAtTime(g * B.even, Math.max(t, e - .2)); G.gain.linearRampToValueAtTime(0, e + 1.3); s.connect(G); G.connect(Sound.bus('music')); s.start(); now = G; s.onended = () => { if (now === G) now = null; G.disconnect(); };
  },
  load(url) { fetched(url); },
  /** part of a recording: from, and how many seconds before it fades away */
  async file(url, from, len, g = 1) {
    const A = Sound.ctx(); if (!A || !Sound.on) return; const n = ++ask, B = await fetched(url); if (!B || n !== ask) return; this.fade(.35); const s = A.createBufferSource(), G = A.createGain(), t = A.currentTime, e = t + len; s.buffer = B; G.gain.setValueAtTime(g * B.even, t); G.gain.setValueAtTime(g * B.even, e); G.gain.linearRampToValueAtTime(0, e + 1.1); s.connect(G); G.connect(Sound.bus('music')); s.start(t, from); s.stop(e + 1.2); now = G; began = { G, t, from }; s.onended = () => { if (now === G) now = null; G.disconnect(); };
  },
  /** seconds into the recording that is playing, or null */
  at() { const A = Sound.ctx(); return A && began && now === began.G ? A.currentTime - began.t + began.from : null; },
  fade(d) { const A = Sound.ctx(); if (now && A) { const t = A.currentTime; now.gain.cancelScheduledValues(t); now.gain.setTargetAtTime(0, t, d); now = null; } },
  stop() { ask++; this.fade(.12); },
};
