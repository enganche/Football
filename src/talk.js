// Two commentators in each language. One calls what the screen has just shown, now and then the other answers him, and before kick-off they greet the viewers. Their
// voices are made by VoxCPM2 and cut by voice-samples/goc/duo.py. They speak past the limiter of the crowd, and the stand steps back while they do: as loud as them, it sounded like an echo.
import { Sound } from './audio.js';
/** who is who; the letter starts the name of his recordings. The first one leads */
export const CREW = { vi: { a: 'Anh Tuấn', d: 'Minh Đức' }, en: { h: 'Harry Bennett', t: 'Tom Ashford' } }, VOICES = { off: 'Tắt', vi: 'Tiếng Việt', en: 'Tiếng Anh' };
/** kind: { line: what the other may answer to it } */
const book = (a, d) => ({
  hi: { [a + '_hi1']: [d + '_hi1'], [a + '_hi2']: [d + '_hi2'] }, final: { [a + '_final1']: [d + '_final1'] }, short: { [a + '_short1']: [] },
  goal: { ...Object.fromEntries([1, 2, 3].map((i) => [a + '_goal' + i, [1, 2, 3].map((k) => d + '_re' + k)])), [d + '_goal1']: [a + '_re1'], [d + '_goal2']: [a + '_re1'] },
  post: { [a + '_post1']: [d + '_re4'], [d + '_post1']: [] }, near: { [a + '_near1']: [], [d + '_near1']: [] }, wide: { [a + '_wide1']: [], [d + '_wide1']: [a + '_re2'] }, pen: { [a + '_pen1']: [], [d + '_pen1']: [] }, no: { [a + '_no1']: [], [d + '_no1']: [] },
});
export const BOOK = { vi: book('a', 'd'), en: book('h', 't') }, files = (l) => [...new Set(Object.values(BOOK[l] || {}).flatMap((K) => Object.entries(K).flat(2)))];
/** rank: who may interrupt whom; rest: seconds before the same kind again; wait: a man needs a moment to see it; back: how far the stand steps back, in dB; chat: how often the other one answers */
const KIND = { hi: { rank: 0, wait: .9, back: -7, chat: 1 }, goal: { rank: 3, wait: .12, back: -13, chat: .4 }, pen: { rank: 3, wait: .1, back: -13, chat: 0 }, no: { rank: 3, wait: .3, back: -10, chat: 0 }, post: { rank: 2, rest: 25, wait: .35, back: -10, chat: .5 }, near: { rank: 1, rest: 40, wait: .3, back: -9, chat: 0 }, wide: { rank: 1, rest: 90, wait: .55, back: -7, chat: .6 } }; KIND.final = KIND.short = KIND.hi;
/** what an own goal allows (no praise for the strike), and what laughs at the beaten side */
const PLAIN = /^[ah]_goal3$/, MOCK = /^(d_goal1|[dt]_re3)$/, PAUSE = 9, GAP = .22;
const real = {}, bag = {}, last = {}, said = {}; let cur = null, ended = -99, busy = null, chats = 0;
/** which recording comes next: all of a kind have their turn before one returns, and never the same twice in a row */
export function pick(lang, kind, { own, mock = true } = {}, have = () => true, R = Math.random, among = null) {
  const K = BOOK[lang] && BOOK[lang][kind], all = (among || Object.keys(K || {})).filter((k) => have(k) && (!own || kind !== 'goal' || among || PLAIN.test(k)) && (mock || !MOCK.test(k))); if (!all.length) return null;
  const id = lang + (among ? 're' : kind); let L = all.filter((k) => !(bag[id] || []).includes(k)); if (!L.length) { bag[id] = (bag[id] || []).filter((k) => !all.includes(k)); L = all.length > 1 ? all.filter((k) => k !== last[id]) : all; } const k = L[Math.floor(R() * L.length)]; (bag[id] = bag[id] || []).push(k); return last[id] = k;
}
/** what the other one says to it, or nothing. Never after two lines running, and nothing about an own goal */
export function reply(lang, kind, line, o = {}, have = () => true, R = Math.random) { const L = BOOK[lang][kind][line]; if (!L.length || o.own || (KIND[kind].chat < 1 && (chats || R() >= KIND[kind].chat))) { chats = 0; return null; } const k = pick(lang, kind, o, have, R, L); if (k && KIND[kind].chat < 1) chats = 1; return k; }
export const Talk = {
  lang: 'vi',
  /** fetched one by one behind the match: first what is asked for, then the short ones a chance needs; only the language in use */
  load(lang = this.lang, first = []) {
    const A = Sound.ctx(), c = navigator.connection; if (!A || !BOOK[lang] || (c && (c.saveData || /2g/.test(c.effectiveType || '')))) return Promise.resolve(); if (busy && busy.lang === lang) return busy.p; let D = A; try { D = new OfflineAudioContext(1, 1, 32000); } catch {}
    const rank = (k) => first.includes(k) ? 0 : /near|post/.test(k) ? 1 : /goal/.test(k) ? 2 : 3, L = files(lang).filter((k) => !real[k]).sort((a, b) => rank(a) - rank(b)); if (!L.length) return Promise.resolve();
    const p = (async () => { let bad = 0; for (const k of L) { if (this.lang !== lang) break; try { const r = await fetch(`assets/sound/talk/${k}.mp3`, { priority: rank(k) ? 'low' : 'high' }); if (!r.ok) throw new Error(r.status); const b = await r.arrayBuffer(); real[k] = await new Promise((ok, no) => { const q = D.decodeAudioData(b, ok, no); if (q && q.catch) q.catch(no); }); } catch { if (++bad > 2) break; } } if (busy && busy.p === p) busy = null; })(); busy = { lang, p }; return p;
  },
  /** true when he speaks. Of a ball that goes wide he speaks now and then only, or he would never be quiet; o.must: this one counts, as in a shoot-out */
  say(kind, o = {}) {
    const A = Sound.ctx(), K = KIND[kind]; if (!A || !BOOK[this.lang] || A.state !== 'running') return false; const t = A.currentTime;
    if (cur && t < cur.end && (K.rank < cur.rank || (K.rank === cur.rank && K.rank < 3)) && !o.demo) return false; if (K.rest && !o.demo && !o.must && (t - (said[kind] ?? -999) < K.rest || (K.rank < 2 && t - ended < PAUSE))) return false;
    const have = (q) => !!real[q], k = o.line || pick(this.lang, kind, o, have); if (!k || !real[k]) return false; const r = o.demo ? null : o.line ? o.reply && real[o.reply] ? o.reply : null : reply(this.lang, kind, k, o, have); this.hush(.05);
    const G = A.createGain(), at = t + (o.demo ? .05 : K.wait), me = { G, s: [], end: at, rank: K.rank, demo: !!o.demo, lines: r ? [k, r] : [k] }; G.connect(Sound.bus('talk')); for (const q of me.lines) { const s = A.createBufferSource(); s.buffer = real[q]; s.connect(G); s.start(me.end); me.end += real[q].duration + GAP; me.s.push(s); } me.end -= GAP;
    me.s[me.s.length - 1].onended = () => { G.disconnect(); if (cur === me) cur = null; }; cur = me; if (!o.demo) said[kind] = t; ended = me.end; Sound.duck(at, me.end, K.back); return me.lines.join('+');
  },
  /** before the match is on the screen: choose the greeting, and have it here in time. kind: hi, final or short; room: seconds there are for it */
  ready(kind) { const l = this.lang; this.hello = null; if (!BOOK[l]) return; const k = pick(l, kind), r = BOOK[l][kind][k][0] || null; this.hello = { kind, k, r, lang: l }; this.load(l, [k, r]); },
  /** the greeting; the other one only joins in when there is time for both. It may arrive a little late, but not after three seconds */
  async greet(room = 99, still = () => true) {
    const h = this.hello; this.hello = null; if (!h || !Sound.ctx()) return; for (let i = 0; i < 20 && !(real[h.k] && (!h.r || real[h.r])); i++) await new Promise((r) => setTimeout(r, 150)); if (!real[h.k] || !still() || this.lang !== h.lang) return;
    const both = h.r && real[h.r] && KIND.hi.wait + real[h.k].duration + GAP + real[h.r].duration <= room; return this.say(h.kind, { line: h.k, reply: both ? h.r : null });
  },
  /** they break off: the match is paused or left, or something bigger has happened. A sample asked for in the settings may go on */
  hush(d = .12, all = true) { if (!cur || (cur.demo && !all)) return; const t = Sound.ctx().currentTime; cur.G.gain.setTargetAtTime(0, t, d); for (const s of cur.s) s.stop(t + d * 6); cur = null; ended = t; Sound.duck(t, t, 0); },
  /** a short sample for the settings: the two take turns */
  async demo() { const l = this.lang; if (!BOOK[l]) return this.hush(); await this.load(l); if (this.lang === l) this.say('near', { demo: true }); },
};
