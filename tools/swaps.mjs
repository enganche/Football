// node tools/swaps.mjs [sec=40] [src=folder of another copy of src] : does the change-player button hand over the man who can deal with the ball?
// A hand that only presses that button while the other side has the ball, and leaves the rest to the game. Then it waits to see how the pass ends, or a second and a half:
// was he given the man who is now closest to the ball, on the right side of it? Shares the work between threads.
import { Worker, isMainThread, parentPort, workerData as W } from 'node:worker_threads'; import { cpus } from 'node:os'; import { resolve } from 'node:path';
import { engine } from './duels.mjs';
const DT = 1 / 60, hyp = Math.hypot, blank = () => ({ x: 0, z: 0, press: {}, hold: {}, release: null });
if (!isMainThread && W && W.swaps) {
  const { Match, TEAMS } = await engine(W.src), o = {}, add = (k, v = 1) => { o[k] = (o[k] || 0) + v; };
  for (let n = W.at; Date.now() < W.until; n += W.of) {
    const pad = { index: 0, src: {}, autoSwitch: n % 2 === 0, buffer: null, power: 0, charge: null, ctx: {}, prev: {}, state: blank(), sample(m, T) { this.state = blank(); const r = m.phase === 'restart' && m.rs; if (r && r.team === T.i && r.t > .8 && !r.go) { if (r.type === 'penalty') this.state.pk = { k: 'shot', z: 2.6, y: .6, p: .6, c: 0 }; else this.state.release = { btn: 'pass', power: .4, flick: null }; } } }, m = new Match({ teams: [TEAMS[n % 8], TEAMS[(n + 1 + (n >> 3) % 7) % 8]], controllers: [pad, null], level: n % 2, minutes: 3, surface: 'normal', injuries: false }), T = m.teams[0], S = T.seats[0]; if (m.phase === 'intro') m.phase = 'restart'; let wait = 2, Q = null;
    for (let t = 0; m.phase !== 'full' && t < 900 && Date.now() < W.until; t += DT) {
      m.update(DT); add('phút', DT / 60); m.events = []; if (m.phase === 'half' && m.pt > .2) m.startSecond(); if (m.phase === 'goal' && m.pt > .3) m.afterGoal(); wait -= DT; if (m.phase !== 'play') { Q = null; continue; } const w = m.owner, b = m.ball;
      if (Q) { // the moment of truth: the pass is there, or cut out, or the man with the ball has had a second and a half
        Q.t += DT; if (!Q.back && Q.t > .1 && Q.t < 1 && S.a !== Q.p && Q.kid === m.kickId) { Q.back = 1; add('lấy lại'); } const mine = w && w.T === T && w.k ? w : null; if (!(mine || Q.pass && w && w.T !== T || !Q.pass && Q.t > 1.5 || Q.kid !== m.kickId || Q.t > 4)) continue;
        const L = T.players.filter((p) => !p.off && p.k && p !== Q.was), far = (p) => p === mine ? -1 : hyp(p.x - b.x, p.z - b.z) + ((p.x - b.x) * T.dir > 1 ? 2 : 0), O = L.sort((p, q) => far(p) - far(q)); add(Q.kind + ' n'); add(Q.kind + ' trúng', O[0] === Q.p ? 1 : 0); add(Q.kind + ' hai', O.indexOf(Q.p) < 2 ? 1 : 0); add(Q.kind + ' mét', Math.max(0, far(Q.p) - Math.max(0, far(O[0])))); Q = null; continue; }
      const his = w ? w.T !== T && w.k : m.target && m.target.T !== T; if (!his || m.held || wait > 0 || m.t - (m.kickT || 0) < .25 || w && m.t - (w.gainT || 0) < .25) continue; const was = S.a; wait = .5 + Math.random() * .7; const ring = S.next; m.switchPlayer(T, 0, 0, pad); add('lần bấm'); if (ring) { add('vòng'); if (ring === S.a) add('đúng vòng'); } Q = { p: S.a, was, t: 0, kid: m.kickId, pass: !w, kind: w ? 'người cầm bóng' : 'đường chuyền' }; if (Q.p === was) Q.was = null;
    }
  } parentPort.postMessage(o);
} else if (isMainThread) {
  const A = Object.fromEntries(process.argv.slice(2).map((q) => q.split('='))), sec = +(A.sec || 40), src = A.src ? resolve(A.src) : '', nw = Math.max(1, Math.min(+(A.nw || 6), cpus().length - 2)), S = {};
  await Promise.all(Array.from({ length: nw }, (_, at) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { swaps: 1, src, at, of: nw, until: Date.now() + sec * 1000 } }); w.on('error', no); w.on('message', (o) => { for (const k in o) S[k] = (S[k] || 0) + o[k]; ok(); }); })));
  console.log(`${S['lần bấm']} lần bấm trong ${S['phút'].toFixed(0)} phút trận, đúng người có vòng dưới chân ${Math.round(100 * S['đúng vòng'] / S['vòng'])}%, máy tự đổi đi chỗ khác trong vòng một giây ${Math.round(100 * (S['lấy lại'] || 0) / S['lần bấm'])}%`);
  for (const k of Object.keys(S).filter((k) => k.endsWith(' n')).sort()) { const q = k.slice(0, -2), n = S[k]; console.log(`  ${q.padEnd(18)} giao đúng người gần bóng nhất ${Math.round(100 * S[q + ' trúng'] / n)}%, một trong hai người gần nhất ${Math.round(100 * S[q + ' hai'] / n)}%, xa hơn người tốt nhất ${(S[q + ' mét'] / n).toFixed(1)} m  (${n} lần)`); }
}
