// node tools/duels.mjs [sec=45] [lv=0,1] [src=folder of another copy of src] : what happens when two men fight for the ball.
// Plays whole matches with a stand-in who does what a thumb does: stick always pushed, run held, the press button held whenever the ball is not his.
// Counts how often two men stand and look at each other, and what the man he steers does in a duel. Shares the work between threads.
import { Worker, isMainThread, parentPort, workerData as W } from 'node:worker_threads'; import { cpus } from 'node:os'; import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path';
const hyp = Math.hypot, R = Math.random, DT = 1 / 60, HX = 52.5;
/** the thumb. Every fifth of a second he looks up and points the stick: at the ball, or, now and then, still the way he wanted to go */
export class Thumb {
  constructor() { this.index = 0; this.src = {}; this.autoSwitch = true; this.buffer = null; this.power = 0; this.charge = null; this.ctx = {}; this.prev = {}; this.t = 0; this.next = 0; this.dir = [1, 0]; this.kick = null; this.state = this.blank(); }
  blank() { return { x: 0, z: 0, press: {}, hold: {}, release: null }; }
  sample(m, T, dt) {
    this.t += dt; const S = this.state = this.blank(), a = (T.seats.find((s) => s.c === this) || {}).a, d = T.dir, b = m.ball; if (!a) return;
    if (m.phase === 'restart') { this.kick = null; const r = m.rs; if (r.team === T.i && r.t > 1.1 && !r.go) { if (r.type === 'penalty') S.pk = { k: 'shot', z: 2.6 * (R() < .5 ? -1 : 1), y: .6, p: .6, c: 0 }; else S.release = { btn: r.type === 'corner' || r.type === 'goalkick' ? 'lob' : 'pass', power: .4, flick: null }; } return; }
    if (m.phase !== 'play') return; if (m.held && m.held.T === T) { if (m.held.holding > .8) S.release = { btn: 'pass', power: .25, flick: null }; return; }
    const own = m.owner === a, ours = m.owner && m.owner.T === T;
    if (this.t >= this.next) { this.next = this.t + .14 + R() * .14; let x, z; if (own || ours) { x = d * HX - a.x; z = -a.z * .7; const D = hyp(x, a.z); if (own && !this.kick) { if (D < 17) this.kick = { btn: 'shoot', t: 0, len: .3 + R() * .2 }; else if (m.oppNear(a) < 2.6 && R() < .12) this.kick = { btn: 'pass', t: 0, len: .1 + R() * .2 }; } } else { x = b.x + b.vx * .25 - a.x; z = b.z + b.vz * .25 - a.z; if (R() < .12) { x = -d; z = 0; } } const w = Math.round(Math.atan2(z, x) / (Math.PI / 4)) * Math.PI / 4; this.dir = [Math.cos(w), Math.sin(w)]; }
    S.x = this.dir[0]; S.z = this.dir[1]; S.sprint = true; if (!own && !ours) { this.kick = null; S.hold.pass = true; } if (this.kick) { const k = this.kick; k.t += dt; S.hold[k.btn] = true; this.charge = k.btn; this.power = Math.min(1, k.t / .82); if (k.t >= k.len) { S.hold = {}; S.release = { btn: k.btn, power: Math.max(.04, k.t / .82), flick: null }; this.kick = null; } } else { this.charge = null; this.power = 0; }
  }
}
export const blank = () => ({ min: 0, duels: 0, won: 0, first: 0, tries: 0, miss: 0, back: 0, backT: 0, left: 0, long: 0, T: 0, bumps: 0, fouls: 0, tack: 0 });
/** watches one match tick by tick */
export function watcher(o) {
  const st = new Map(), add = (k, v = 1) => { o[k] = (o[k] || 0) + v; }; let D = null, off = null;
  /** two men within reach of each other and of the ball, and nobody does anything */
  const stare = (key, on) => { let s = st.get(key) || 0; if (on) { s += DT; st.set(key, s); if (s >= .5 && s - DT < .5) add('n.' + key); if (s >= .5) add('s.' + key, s - DT < .5 ? .5 : DT); } else if (s) st.set(key, 0); };
  return (m) => {
    if (m.phase !== 'play') { D = off = null; st.clear(); for (const e of m.events) if (e.type === 'dead' && e.why === 'foul') add('fouls'); return; } o.min += DT / 60; const H = m.teams[0], C = m.teams[1], b = m.ball, w = m.owner, me = H.seats[0].a, sp = (p) => hyp(p.vx, p.vz), idle = (p, v = 1.1) => sp(p) < v && !(p.act && /tackle|slide|kick|fall|skill/.test(p.act.type));
    for (const e of m.events) if (e.type === 'bump') add('bumps'); let q = null, n = 9; if (w && w.k) for (const p of m.opp(w.T).players) if (!p.off && p.k) { const l = hyp(p.x - w.x, p.z - w.z); if (l < n) { n = l; q = p; } }
    const on = !!q && n < 2.4 && n > .95 && idle(w, .8) && idle(q, .8); stare('ta giữ bóng, máy đứng nhìn', on && w === me); stare('máy giữ bóng, người mình điều khiển đứng nhìn', on && w.T === C && q === me); stare('máy giữ bóng, đồng đội đứng nhìn', on && w.T === C && q !== me); stare('đồng đội giữ bóng, máy đứng nhìn', on && w.T === H && w !== me);
    let a = 0, c = 0; if (!w && !m.held && b.y < .5 && hyp(b.vx, b.vz) < 2) for (const T of m.teams) for (const p of T.players) if (!p.off && p.k && hyp(p.x - b.x, p.z - b.z) < 2.2) T === H ? a++ : c++; stare('bóng lỏng, không ai lấy', a > 0 && c > 0);
    if (off) { off.t += DT; const l = hyp(b.x - off.p.x, b.z - off.p.z); if (w !== off.w || me === off.p) off = null; else if (off.t >= .6) { const p = off.p, to = (p.vx * (b.x - p.x) + p.vz * (b.z - p.z)) / (l || 1); o.ln = (o.ln || 0) + 1; if (to < sp(p) * .5 || sp(p) < 1.5) o.quit = (o.quit || 0) + 1; off = null; } } // the man he had to leave: does he stay on it, or turn away?
    // the duel of the man he steers with a computer player on the ball
    const near = (p) => hyp(b.x - p.x, b.z - p.z);
    if (!D) { if (w && w.T === C && w.k && me && me.k && near(me) < 2.6) { D = { p: me, w, t: 0, try: null, tries: 0, last: near(me), end: -9, bk: 0 }; o.duels++; } }
    else {
      const p = D.p, l = near(p); D.t += DT; const act = p.act && /tackle|slide/.test(p.act.type) ? p.act : null; if (act && act !== D.act) { D.tries++; o.tries++; if (D.try === null) { D.try = D.t; o.first += D.t; o.fn = (o.fn || 0) + 1; } } if (!act && D.act) D.end = D.t; D.act = act;
      const done = (k) => { if (k) o[k]++; o.T += D.t; if (D.t > 2.5) o.long++; D = null; };
      if (w && w.T === H) return done('won'); if (me !== p) { if (l < 5 && w === D.w) { o.left++; off = { p, w, t: 0, l }; } return done(); } if (w && w !== D.w) return done(); if (l > 5) return done(); if (!w && m.target && m.target.T === C) return done();
      // he moves off although the man on the ball is still there, hardly moving
      const rx = (b.x - p.x) / (l || 1), rz = (b.z - p.z) / (l || 1), away = -(p.vx * rx + p.vz * rz), slow = w === D.w && sp(w) < 3; if (slow && away > .8 && !act) { D.bk += DT; o.backT += DT; if (D.bk >= .2 && D.bk - DT < .2) o.back++; } else if (!slow || away < .2) D.bk = 0;
      if (D.end > 0 && D.t - D.end < DT * 1.5 && w === D.w) { o.miss++; }
    }
  };
}
export async function engine(src) { const url = (f) => src ? pathToFileURL(join(src, f)).href : new URL('../src/' + f, import.meta.url).href; return { ...(await import(url('match.js'))), ...(await import(url('teams.js'))) }; }
export function game({ Match, TEAMS }, n, level, o, stop = () => false) {
  const i = n % 8, m = new Match({ teams: [TEAMS[i], TEAMS[(i + 1 + (n >> 3) % 7) % 8]], controllers: [new Thumb(), null], level, minutes: 3, surface: 'normal', injuries: false }), see = watcher(o); if (m.phase === 'intro') m.phase = 'restart'; for (let t = 0; m.phase !== 'full' && t < 900 && !stop(); t += DT) { m.update(DT); see(m); m.events = []; if (m.phase === 'half' && m.pt > .2) m.startSecond(); if (m.phase === 'goal' && m.pt > .3) m.afterGoal(); }
  o.tack += m.teams[0].st.tackles; o.gf = (o.gf || 0) + m.teams[0].score; o.ga = (o.ga || 0) + m.teams[1].score; o.g = (o.g || 0) + 1; o.fh = (o.fh || 0) + m.teams[0].st.fouls; o.fc = (o.fc || 0) + m.teams[1].st.fouls; o.tc = (o.tc || 0) + m.teams[1].st.tackles; return m;
}
if (!isMainThread && W && W.duels) { const E = await engine(W.src), out = {}; for (let n = W.at; Date.now() < W.until; n += W.of) { const lv = W.lvs[Math.floor(n / W.of) % W.lvs.length]; game(E, n, lv, out[lv] ||= blank(), () => Date.now() > W.until); } parentPort.postMessage(out); }
else if (isMainThread && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = Object.fromEntries(process.argv.slice(2).map((q) => q.split('='))), sec = +(A.sec || 45), src = A.src ? resolve(A.src) : '', lvs = (A.lv || '0,1').split(',').map(Number), nw = Math.max(1, Math.min(+(A.nw || 6), cpus().length - 2)), S = {};
  await Promise.all(Array.from({ length: nw }, (_, at) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { duels: 1, src, lvs, at, of: nw, until: Date.now() + sec * 1000 } }); w.on('error', no); w.on('message', (a) => { for (const k in a) { S[k] = S[k] || {}; for (const q in a[k]) S[k][q] = (S[k][q] || 0) + a[k][q]; } ok(); }); })));
  for (const lv of lvs) { const o = S[lv]; if (!o) continue; const per = (v) => (v / o.min).toFixed(2).padStart(6), pc = (a, b) => Math.round(100 * a / (b || 1)) + '%'; console.log(`\nmức ${lv + 1}: ${o.min.toFixed(0)} phút bóng lăn, ${o.g} trận`); for (const k of Object.keys(o).filter((k) => k.startsWith('n.')).sort()) console.log(`  ${k.slice(2).padEnd(48)}${per(o[k])} lần mỗi phút, dài ${(o['s.' + k.slice(2)] / o[k]).toFixed(2)}s`);
    console.log(`  tranh chấp ${o.duels}: đoạt được ${pc(o.won, o.duels)}, ra chân lần đầu sau ${(o.first / (o.fn || 1)).toFixed(2)}s, ${(o.tries / o.duels).toFixed(2)} lần ra chân, dài ${(o.T / o.duels).toFixed(2)}s, quá 2,5s ${pc(o.long, o.duels)}\n  bỏ đi khi người kia còn đứng đó ${pc(o.back, o.duels)}, bị đổi người giữa chừng ${pc(o.left, o.duels)} (người cũ bỏ đi ${pc(o.quit || 0, o.ln)} của ${o.ln || 0}), va chạm ${per(o.bumps)} mỗi phút\n  mỗi trận: bàn ${(o.gf / o.g).toFixed(1)}-${(o.ga / o.g).toFixed(1)}, cướp bóng ${(o.tack / o.g).toFixed(0)}-${(o.tc / o.g).toFixed(0)}, phạm lỗi ${(o.fh / o.g).toFixed(1)}-${(o.fc / o.g).toFixed(1)}`); }
}
