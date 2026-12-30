// Plays matches headless and measures how the football looks, not only the score. Runs inside a worker thread.
import { parentPort, workerData as W } from 'node:worker_threads';
import { Bot } from './bot.mjs';
const { Match } = await import(W.engine === 'old' ? './legacy/match.js' : '../src/match.js'), { TEAMS } = await import(W.engine === 'old' ? './legacy/teams.js' : '../src/teams.js');
const hyp = Math.hypot, sum = {}, add = (k, v) => { sum[k] = (sum[k] || 0) + v; };
function play(o) {
  const src = [0, 1].map((i) => ({ ...TEAMS[o.t[i]], ...(o.tac && o.tac[i] ? { tac: o.tac[i] } : {}), ...(o.style && o.style[i] !== undefined ? { style: o.style[i] } : {}) })), bots = [0, 1].map((i) => o.bot && o.bot[i] ? new Bot(o.bot[i]) : null);
  const m = new Match({ teams: src, controllers: bots, level: o.level, minutes: o.minutes || 3, surface: 'normal', injuries: false, assist: o.assist }); m.phase === 'intro' && (m.phase = 'restart');
  let lost = [null, null], chain = [0, 0], prevOwn = null, t = 0, seq = [[], []], lineN = 0, still = 0, lastB = null; const A = [{}, {}], a = (i, k, v) => { A[i][k] = (A[i][k] || 0) + v; };
  const pass = m.afterPass.bind(m); m.afterPass = (p, to) => { const again = m.passDone === m.kickId; pass(p, to); if (again || m.phase !== 'play') return; const i = p.T.i, d = p.T.dir; if (to) { const dx = (to.x - p.x) * d, dz = Math.abs(to.z - p.z); a(i, 'passes', 1); if (dx > 5) a(i, 'fwd', 1); else if (dx < -3) a(i, 'back', 1); if (dz > 28) a(i, 'switch', 1); } };
  const shoot = m.shoot.bind(m); m.shoot = (p, ...r) => { const D = hyp(p.T.dir * 52.5 - p.x, p.z); a(p.T.i, D < 17 ? 'inbox' : 'far', 1); if (lost[1 - p.T.i] !== null && m.t - lost[1 - p.T.i] < 9) a(p.T.i, 'counterShot', 1); shoot(p, ...r); };
  while (m.phase !== 'full' && t < 4000) {
    m.update(1 / 60); t += 1 / 60; const ev = m.events; m.events = [];
    if (m.phase === 'half' && m.pt > .2) m.startSecond(); if (m.phase === 'goal' && m.pt > .3) m.afterGoal();
    for (const e of ev) { if (e.type === 'goal' && e.own) a(e.team, 'own', 1); if (e.type === 'switch' && m.phase === 'play') a(e.team, 'sw', 1); }
    if (m.phase !== 'play') { prevOwn = null; lost = [null, null]; continue; }
    const w = m.owner; if (w && w.T.i !== prevOwn) { const i = w.T.i; if (prevOwn !== null) { lost[1 - i] = m.t; a(1 - i, 'losses', 1); if (lost[i] !== null) { const dt = m.t - lost[i]; a(i, 'regain', 1); a(i, 'regainT', dt); if (dt < 5) a(i, 'regain5', 1); if (w.x * w.T.dir > 17) a(i, 'highWin', 1); } } prevOwn = i; }
    if (++lineN % 30 === 0) { // twice a second: look at the block without the ball
      for (const T of m.teams) { const def = w ? w.T !== T : !T.att; if (!def) { if (w && w.T === T) { const f = T.players.filter((p) => !p.off && p.k); let open = 0; for (const p of f) if (p !== w && hyp(p.x - w.x, p.z - w.z) < 25 && m.lane(T, w.x, w.z, p.x, p.z, 15) > .6 && m.oppNear(p) > 2.5) open++; a(T.i, 'open', open); a(T.i, 'openN', 1); } continue; } const f = T.players.filter((p) => !p.off && p.k), xs = f.map((p) => p.x * T.dir), zs = f.map((p) => p.z), back = f.filter((p) => /B$/.test(p.role)).map((p) => p.x * T.dir), mb = back.reduce((x, y) => x + y, 0) / back.length; a(T.i, 'dn', 1); a(T.i, 'len', Math.max(...xs) - Math.min(...xs)); a(T.i, 'wid', Math.max(...zs) - Math.min(...zs)); a(T.i, 'line', Math.sqrt(back.reduce((x, y) => x + (y - mb) ** 2, 0) / back.length)); a(T.i, 'lineX', mb); const hold = f.filter((p) => /B$/.test(p.role) && p !== T.press && p !== T.cover && !(p.mark && p.mark.vx * -T.dir > 4.2)).map((p) => p.x * T.dir); if (hold.length > 1) { const mh = hold.reduce((x, y) => x + y, 0) / hold.length; a(T.i, 'hold', Math.sqrt(hold.reduce((x, y) => x + (y - mh) ** 2, 0) / hold.length)); a(T.i, 'holdN', 1); }
        if (w) { const goalside = f.filter((p) => (w.x - p.x) * T.dir > 0).length; a(T.i, 'gs', goalside); a(T.i, 'pressed', m.oppNear(w) < 3 ? 1 : 0); }
        const S = T.seats[0]; if (S && S.a && w) { const best = Math.min(...f.map((p) => m.ttr(p, m.ball.x, m.ball.z))); a(T.i, 'userGap', m.ttr(S.a, m.ball.x, m.ball.z) - best); a(T.i, 'userN', 1); } }
    }
  }
  m.teams.forEach((T, i) => { const s = T.st, O = m.teams[1 - i]; for (const k in s) A[i][k] = s[k]; A[i].goals = T.score; A[i].ga = O.score; A[i].win = T.score > O.score ? 1 : 0; A[i].draw = T.score === O.score ? 1 : 0; A[i].games = 1; A[i].stamEnd = T.players.slice(1).reduce((x, p) => x + p.stam, 0) / 10; });
  return A;
}
const out = [{}, {}], t0 = Date.now(); let n = 0; for (const o of W.games) { if (n && Date.now() - t0 > (W.budget || 45) * 1000) break; n++; const A = play(o); A.forEach((x, i) => { for (const k in x) out[i][k] = (out[i][k] || 0) + x[k]; }); } parentPort.postMessage({ out, n, eq: n * (W.games[0].minutes || 3) / 3 });
