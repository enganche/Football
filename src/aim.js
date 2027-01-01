// Where to play it: the ball in behind, the cross and the shot, worked out the way a player judges them by eye.
// The stick says what he wants and the length of the press how far or how hard; the help finds the version of that which comes off.
// Mixed into Match.prototype; no rendering or DOM code.
import { R, PITCH, groundPass, loftSpeed } from './physics.js';
const { hx: HX, hz: HZ, goalHalf: GH } = PITCH;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = (x, y) => Math.sqrt(x * x + y * y);

// how long a ball is on its way: looked up, because one through ball is weighed a few hundred times before it is played
const TIMES = new Map(); let KEY = 0; const NAMES = new WeakMap(), nameOf = (s) => { let k = NAMES.get(s); if (!k) NAMES.set(s, k = ++KEY); return k; };
const kept = (id, make) => { let v = TIMES.get(id); if (v === undefined) TIMES.set(id, v = make()); return v; };
const roll = (s, D, a) => { const k = nameOf(s) * 1e4 + Math.round(a * 2) * 100, i = Math.floor(D / 2), f = D / 2 - i, g = (n) => kept(k + n, () => groundPass(s, Math.max(1.5, n * 2), a)), p = g(i), q = g(i + 1); return { t: lerp(p.t, q.t, f), v: lerp(p.v0, q.v0, f) }; };
const fly = (s, D, ang, h) => { const k = -(nameOf(s) * 1e6 + Math.round(ang * 100) * 1e3 + (h > 1 ? 500 : 0)), i = Math.floor(D / 4), f = D / 4 - i, g = (n) => kept(k - n, () => loftSpeed(s, Math.max(5, n * 4), ang, 9, h).t); return lerp(g(i), g(i + 1), f); };
const TURN = [-1.15, -.8, -.5, -.25, 0, .25, .5, .8, 1.15], SLOW = [3, 5.5, 8.5];
/** crosses are met here, seen from the goal: how far out, and how far towards the post away from the ball */
const DEPTH = [5.6, 7.4, 9.4, 11.8], ACROSS = [-5.4, -3, -.6, 1.8, 4.2, 6.6];

export const Aim = {
  /** the ball in behind for this man: a spot he and the ball reach together, before a defender or the keeper does. {x, z, v, t, pr: chance, s: worth} */
  slip(p, to, dir, power, loft) {
    const b = this.ball, T = p.T, d = T.dir, O = this.opp(T).players.filter((o) => !o.off && !(o.act && o.act.root)), line = this.offLine(T), s = hyp(to.vx, to.vz), vm = this.vmax(to), lag = this.slow(T), far = power > .05 ? 6 + power * 20 : 11, on = this.o.training ? 0 : 1; let B = null;
    for (const a of TURN) {
      const rx = Math.cos(a) * d, rz = Math.sin(a), back = s > 2 ? 1 - (to.vx * rx + to.vz * rz) / s : .6; // turning away from the way he is running costs him a stride
      for (let L = 4.5; L < 27; L += 2.5) {
        const x = to.x + rx * L, z = to.z + rz * L; if (Math.abs(x) > HX - 3 || Math.abs(z) > HZ - 2.6) break; const gx = x - b.x, gz = z - b.z, D = hyp(gx, gz); if (D < (loft ? 11 : 5) || D > (loft ? 56 : 44)) continue;
        const run = this.ttr(to, x, z) + back * .12, ux = gx / D, uz = gz / D; let t, v = 0, hang = 0;
        if (loft) { t = fly(b.s, D, .62, R); hang = Math.max(0, t - run); } else { let q = roll(b.s, D, SLOW[2]); if (q.t < run) for (let i = 1; i >= 0; i--) { const e = roll(b.s, D, SLOW[i]); if (e.t >= run || !i) { const f = cl((run - q.t) / Math.max(.02, e.t - q.t), 0, 1); q = { t: lerp(q.t, e.t, f), v: lerp(q.v, e.v, f) }; break; } q = e; } t = q.t; v = q.v; hang = Math.max(0, t - run); }
        const late = Math.max(0, run - t), meet = Math.max(run, t); let win = 9, clear = 1, past = 0;
        for (const o of O) {
          const e = this.ttr(o, x, z) + (o.k ? lag : -.05); if (e < win) win = e; if (o.k && o.x * d > x * d + .4) past++;
          const ox = o.x - b.x, oz = o.z - b.z, l = ox * ux + oz * uz; if (l < .3 || l > D - 1 || loft && l > 4) continue; const w = Math.abs(ox * uz - oz * ux), r = loft ? 1.1 - l * .15 : .72 + Math.max(0, t * (l / D) * .9 - lag - .12) * 4.8; if (w < r) clear *= cl(w / r * 1.15 - .15, .03, 1);
        }
        const ahead = win - meet, pr = cl(.5 + ahead * .85, .02, 1) * clear, deep = x * d - Math.max(line, b.x * d), off = Math.acos(cl(ux * dir[0] + uz * dir[1], -1, 1));
        const w = pr * (.55 + this.value(T, x, z) * 1.5 + (past ? past < 2 ? .1 : 0 : .22) * on + cl(deep / 14, -.3, .6) * .25) - late * .55 - hang * .28 - Math.abs(L - far) * .012 - Math.max(0, off - .14) * .75 - cl(3.4 - (HZ - Math.abs(z)), 0, 3) * .1 - Math.max(0, x * d - HX + 7) * .05;
        if (!B || w > B.s) B = { to, x, z, v, t, run, pr, clear, s: w, past };
      }
    }
    return B;
  },
  /** how long the other side needs to see where such a ball is going */
  slow(T) { return T.controller ? .1 + .3 * this.help * (1 - .6 * this.level.read) : .05; },
  /** out wide near their line with the stick not pointing away from the middle: a high ball from here is a cross */
  crossing(p, dir) { const b = this.ball; return Math.abs(b.z) > 13 && Math.abs(p.T.dir * HX - b.x) < 30 && dir[1] * -Math.sign(b.z) > -.2; },
  // a button pressed too early is not lost: it waits for the ball, longest when the ball was already on its way to him
  keep(c, r) { c.buffer = { ...r, t: this.t, kid: this.kickId }; },
  saved(c) { const q = c.buffer; if (!q) return null; const age = this.t - q.t; return age < (q.kid >= this.kickId - 1 ? { shoot: 1.4, through: .85 }[q.btn] || .6 : .55) ? q : null; },
  /** the man the stick means for the ball in behind: the one for whom it really is on */
  runner(p, dir, power, was) {
    const T = p.T, d = T.dir, b = this.ball, line = this.offLine(T); let B = null, bs = -9; for (const q of T.players) {
      if (q.off || q === p || !q.k || q.act && q.act.root) continue; const dx = q.x + q.vx * .4 - b.x, dz = q.z + q.vz * .4 - b.z, D = hyp(dx, dz); if (D < 3 || D > 48 || (q.x - p.x) * d < -9) continue; const a = Math.acos(cl((dx * dir[0] + dz * dir[1]) / D, -1, 1)); if (a > 1.05) continue;
      const P = this.slip(p, q, dir, power, false); if (!P) continue; const s = P.s - a * .34 - (q.x * d > line + .3 ? .5 : 0) + (q.run && q.run.hold ? .08 : 0) + (q === was ? .1 : 0) - Math.max(0, D - 32) * .015; if (s > bs) { bs = s; B = P; }
    } return B;
  },
  /** the ball is played: they need a moment to turn, he has already gone */
  release(p, to) {
    const T = p.T, D = this.opp(T); D.blink = this.t + this.slow(T); for (const o of D.players) { o.bx = o.wx; o.bz = o.wz; } if (T.controller && to && !to.off) to.burst = this.t + .75;
  },

  // ------------------------------------------------------------ crosses
  /** near post, middle or far post by the length of the press; there, the man who gets to it before his marker and the keeper. {to, x, z, t} */
  delivery(p, power, o = {}) {
    const b = this.ball, T = p.T, d = T.dir, gx = d * HX, side = Math.sign(b.z) || 1, line = Math.max(this.offLine(T), b.x * d), ang = o.ang || .4, K = this.opp(T).players[0], D0 = this.opp(T).players.filter((e) => !e.off && e.k && !(e.act && e.act.root)), want = cl((power - .42) * 15, -5.4, 6.6), h = T.controller ? this.help : .5; let B = null;
    const men = this.on(T).filter((q) => q !== p && q.k && !(q.act && q.act.root) && Math.abs(gx - q.x) < 24 && Math.abs(q.z) < 21 && (q.x * d < line + .3 || this.noOffside)); if (!men.length) return null;
    for (const dp of DEPTH) for (const f of ACROSS) {
      const x = gx - d * dp, z = -side * f, D = hyp(x - b.x, z - b.z); if (D < 7 || D > 46) continue; const t = fly(b.s, D, ang, 1.7); let foe = 9, kt = 9; for (const e of D0) foe = Math.min(foe, this.ttr(e, x, z)); if (K && !K.off) kt = this.ttr(K, x, z) + .1;
      const claim = dp < 7 && Math.abs(z) < 6 ? cl((t + .1 - kt) / .5, 0, 1) * .5 : dp < 9 ? cl((t - kt) / .6, 0, 1) * .16 : 0, close = hyp(dp, z), good = cl(1 - (close - 5) / 13, 0, 1) * .34, off = Math.abs(f - want) * (.075 - .02 * h);
      for (const q of men) { const e = this.ttr(q, x, z), s = cl(foe - e, -.5, .7) * .5 - Math.max(0, e - t) * 1.6 - Math.max(0, t - e - .9) * .1 + good - claim - off + ((q.info.phy - 70) * .003 + q.mi.aer * .06) - Math.max(0, .3 - (foe - 0)) * .1; if (!B || s > B.s) B = { to: q, x, z, t, s }; }
    } return B;
  },
  /** the others go too: one to each post and one to the edge of the box, so there is somebody wherever it drops */
  attackBox(p, to, x, z, t) {
    const T = p.T, d = T.dir, gx = d * HX, side = Math.sign(this.ball.z) || 1; const S = [[6.2, -3.4], [8.2, 4.6], [13, .4]].map(([a, f]) => ({ x: gx - d * a, z: -side * f })).filter((s) => hyp(s.x - x, s.z - z) > 3.2); for (const q of this.on(T).filter((q) => q !== p && q !== to && q.k && !q.act && !(this.isUser(q) && this.busy(this.seatOf(q))) && Math.abs(gx - q.x) < 26 && Math.abs(q.z) < 22).sort((a, c) => (c.x - a.x) * d)) { if (!S.length) break; let i = 0; S.forEach((s, k) => { if (hyp(s.x - q.x, s.z - q.z) < hyp(S[i].x - q.x, S[i].z - q.z)) i = k; }); const s = S.splice(i, 1)[0]; if (this.ttr(q, s.x, s.z) < t + .7) { q.run = { x: s.x, z: s.z, t: t + .4 }; q.job = null; } }
  },

  // ------------------------------------------------------------ shots
  /** where on the goal, -1 .. 1. A stick that points at the goal means "shoot": the better corner is found for him. Pointed past a post it means that post */
  shotAim(p, i) {
    if (i.aim !== undefined) return this.drawnAim(p, i.aim);
    const d = p.T.dir, b = this.ball, m = hyp(i.x, i.z), dx = Math.max(1, HX - b.x * d); if (!this.help) return m > .3 && Math.abs(i.z) > .25 ? cl(i.z * 1.02, -1, 1) * .95 : null; if (m < .3) return this.openCorner(p, 0);
    const f = i.x * d / m, u = i.z / m; if (f < -.35) return this.openCorner(p, Math.abs(u) > .5 ? Math.sign(u) * .5 : 0); const at = (b.z + u / Math.max(.2, f) * dx) / GH, want = Math.abs(u) < .2 ? cl(at, -1, 1) * .12 : cl(at, -1.6, 1.6) * .45 + Math.sign(u) * .28; return this.openCorner(p, want);
  },
  /** a shot hit first time, on the run or in the air, when the button was pressed before the ball arrived */
  strikeFirst(p, i, bf) {
    const b = this.ball, T = p.T, d = T.dir; if (this.owner || this.held || p.act || p.lock > 0 || p.stun > 0) return false; if (hyp(d * HX - p.x, p.z) > 30) return false; const age = this.t - this.pathAt; let q = null; for (const s of this.path) { const t = s.t - age; if (t < .1) continue; if (t > .3) break; if (s.y < 1.28 && hyp(s.x - p.x - p.vx * t * .85, s.z - p.z - p.vz * t * .85) < .82) { q = { x: s.x, y: s.y, z: s.z, t }; break; } } if (!q) return false;
    const aim = this.shotAim(p, this.meant(p, i, bf)), at = this.dirTo(q, { x: d * HX, z: (aim || 0) * GH }), turn = Math.abs(Math.atan2(Math.sin(p.yaw - Math.atan2(at[0], at[1])), Math.cos(p.yaw - Math.atan2(at[0], at[1])))); if (turn > 2.1) return false;
    this.startKick(p, 'shoot', q.t, at, () => { if (this.offside && this.offside.set.includes(p) && this.lastTouch.T === T) { this.gain(p); return; } this.shoot(p, aim, cl(this.shotPower(p, bf.power), .2, .7), this.t - (p.low ?? -9) < .5 || q.y > .6 ? 'low' : 'normal', { first: 1 }); }); p.first = this.t; return true;
  },
};
