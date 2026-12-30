// A stand-in for a human player: sees the match a moment late, steers in eight directions, presses the same buttons.
// Deliberately average, so that what the game does for the player shows up in the numbers.
const cl = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, HX = 52.5, HZ = 34;
const PROFILE = { new: { lag: .32, miss: .30, power: .30, idle: .22, sw: .15 }, mid: { lag: .22, miss: .16, power: .18, idle: .10, sw: .45 }, good: { lag: .14, miss: .06, power: .09, idle: .03, sw: .8 } };
export class Bot {
  constructor(kind = 'mid') { this.P = PROFILE[kind]; this.index = 0; this.src = {}; this.autoSwitch = true; this.buffer = null; this.power = 0; this.charge = null; this.ctx = {}; this.prev = {}; this.state = this.blank(); this.t = 0; this.next = 0; this.plan = { x: 0, z: 0, sprint: false }; this.hold = null; this.view = []; }
  blank() { return { x: 0, z: 0, press: {}, hold: {}, release: null }; }
  sample(m, T, dt) {
    this.t += dt; const S = this.state = this.blank(), a = (T.seats.find((s) => s.c === this) || {}).a, d = T.dir, b = m.ball, P = this.P; if (!a) return;
    if (m.phase === 'restart') { this.hold = null; const r = m.rs; if (r.team === T.i && r.t > 1.1 && !r.go) { if (r.type === 'penalty') S.pk = { k: 'shot', z: (Math.random() < .5 ? -1 : 1) * 2.6, y: .6, p: .6, c: 0 }; else { const g = hyp(d * HX - b.x, b.z); if (r.type === 'corner') S.release = { btn: 'lob', power: .5, flick: null }; else if (r.type === 'free' && g < 27) S.release = { btn: 'shoot', power: .55, flick: null }; else { const q = this.mate(m, T, a, false); if (q) { const l = hyp(q.x - b.x, q.z - b.z) || 1; S.x = (q.x - b.x) / l; S.z = (q.z - b.z) / l; } if (r.t > 1.7) S.release = { btn: r.type === 'goalkick' ? 'lob' : 'pass', power: .3, flick: null }; } } } return; }
    if (m.phase !== 'play') { this.hold = null; return; }
    if (m.held && m.held.T === T) { if (m.held.holding > .8) { const q = this.mate(m, T, m.held, true); if (q) { const l = hyp(q.x - b.x, q.z - b.z) || 1; S.x = (q.x - b.x) / l; S.z = (q.z - b.z) / l; } S.release = { btn: 'pass', power: .25, flick: null }; } return; }
    const own = m.owner === a;
    if (this.t >= this.next) { this.next = this.t + P.lag * (.7 + Math.random() * .6); this.decide(m, T, a, own); }
    if (Math.random() < 0) return; const q = this.plan; if (!q.rest) { const s = Math.round(Math.atan2(q.z, q.x) / (Math.PI / 4)) * Math.PI / 4; S.x = Math.cos(s); S.z = Math.sin(s); } if (q.rest) { S.x = S.z = 0; } S.sprint = !!q.sprint; S.jockey = !!q.jockey; if (q.press) S.hold.pass = true; if (q.tackle) { S.press.shoot = true; q.tackle = false; }
    if (this.hold) { const h = this.hold; S.hold[h.btn] = true; this.charge = h.btn; h.t += dt; this.power = cl(h.t / .82, 0, 1); if (h.dir) { S.x = h.dir[0]; S.z = h.dir[1]; } if (h.t >= h.len) { S.hold = {}; S.release = { btn: h.btn, power: cl(h.t / .82, .04, 1), flick: null }; this.hold = null; this.log && this.log(h.btn); } } else { this.charge = null; this.power = 0; }
  }
  mate(m, T, a, safe) { let B = null, bs = -9; for (const q of T.players) { if (q.off || q === a || !q.k) continue; const D = hyp(q.x - a.x, q.z - a.z); if (D < 5 || D > 32) continue; if (q.x * T.dir > m.offLine(T)) continue; let o = 9; for (const e of m.opp(T).players) if (!e.off) o = Math.min(o, hyp(e.x - q.x, e.z - q.z)); const s = Math.min(o, 6) * .12 + (q.x - a.x) * T.dir * (safe ? .01 : .035) - D * .01 + Math.random() * .4; if (s > bs) { bs = s; B = q; } } return B; }
  decide(m, T, a, own) {
    const d = T.dir, b = m.ball, P = this.P, R = Math.random, o = m.owner, near = m.oppNear(a), q = this.plan = { x: d, z: 0, sprint: false }; if (this.hold) return;
    if (own) {
      const D = hyp(d * HX - a.x, a.z), held = this.t - (this.since ?? this.t); if (this.last !== a) { this.last = a; this.since = this.t; }
      if (D < 20 + R() * 5 && Math.abs(a.z) < 17) { const w = cl(.42 + (R() - .5) * 2 * P.power, .1, 1); this.hold = { btn: 'shoot', t: 0, len: w * .85, dir: [d * .8, (R() < .5 ? -1 : 1) * .6] }; return; }
      if ((near < 3.2 && R() < .55) || held > 1.4 && R() < .4) { const M = this.mate(m, T, a, near < 2.5); if (M) { const l = hyp(M.x - a.x, M.z - a.z), e = (R() - .5) * 2 * P.miss, an = Math.atan2(M.z - a.z, M.x - a.x) + e, thr = (M.x - a.x) * d > 6 && M.x * d > 0 && R() < .35, far = l > 26; this.hold = { btn: thr ? 'through' : far ? 'lob' : 'pass', t: 0, len: cl((l - 6) / 34 + (R() - .5) * 2 * P.power, .06, .9) * .8, dir: [Math.cos(an), Math.sin(an)] }; return; } }
      q.x = d * (1 + R() * .3); q.z = cl(-a.z * .02 + (R() - .5) * 1.2, -1, 1); if (Math.abs(a.z) > HZ - 5) q.z = -Math.sign(a.z) * .5; q.sprint = near > 5 && R() < .7; if (near < 4) { let e = null, n = 9; for (const p of m.opp(T).players) { const l = hyp(p.x - a.x, p.z - a.z); if (l < n) { n = l; e = p; } } if (e && (e.x - a.x) * d > 0) q.z = Math.sign(a.z - e.z || 1) * .9; } return;
    }
    if (o && o.T === T || m.target && m.target.T === T) { q.rest = m.target !== a; if (m.target === a && R() > P.idle) { q.rest = true; } return; }
    if (R() < P.idle) { q.rest = true; return; }
    const tx = (o ? b.x + o.vx * .3 : b.x + b.vx * .5) - d * (o ? 1 : 0), tz = o ? b.z + o.vz * .3 : b.z + b.vz * .5, D = hyp(tx - a.x, tz - a.z); q.x = tx - a.x; q.z = tz - a.z; q.sprint = D > 4; if (o && D < 7) { q.press = R() < .8; if (D < 1.7 && R() < .35) q.tackle = true; }
    if (!q.press && R() < P.sw * .35) { const S = T.seats.find((s) => s.c === this), f = T.chasers.find((p) => p !== a); if (f && S && f.eta < a.eta - .4) m.switchPlayer(T, 0, 0, this); }
  }
}
