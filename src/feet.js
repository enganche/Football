// The ball at a man's feet: taking a pass, the first touch, running with it and turning.
// Two rules hold for everybody: a man waits for the pass that is meant for him, and he never runs off without the ball.
// p.wx/wz is where his legs go; p.ax/az is what was asked of him (the stick, or the computer's idea). They differ while he still has to reach the ball.
// Mixed into Match.prototype; no rendering or DOM code.
import { R, PITCH, predict } from './physics.js';
const { hx: HX, hz: HZ, goalHalf: GH } = PITCH;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z), rand = Math.random;
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const REACH = 1.2; // how far from his hips a man can still play the ball

export const Feet = {
  /** look ahead along the ball's flight. `path[i].t` counts from `pathAt` */
  foresee(every) { predict(this.ball, 3.5, .05, this.path); this.pathT = every; this.pathAt = this.t; this.pathN = (this.pathN || 0) + 1; },

  // ------------------------------------------------------------ taking a pass
  /** the best place to take the ball that is coming: soon, without breaking stride, and before an opponent gets a foot in */
  rendezvous(p, ax, az) {
    const P = this.path, O = []; let near = null; for (const s of P) if (s.t < 2.2) near = s; for (const o of this.opp(p.T).players) if (!o.off && !(o.act && o.act.root) && near && Math.min(hyp(o.x - p.x, o.z - p.z), hyp(o.x - near.x, o.z - near.z), hyp(o.x - this.ball.x, o.z - this.ball.z)) < 13) O.push(o);
    let best = null, cut = 9; const v0x = lerp(p.vx, ax, .3), v0z = lerp(p.vz, az, .3);
    for (const q of P) {
      if (Math.abs(q.x) > HX - .25 || Math.abs(q.z) > HZ - .25) break; let ot = 9; for (const o of O) ot = Math.min(ot, this.ttr(o, q.x, q.z)); if (q.y < 1.2 && ot < q.t - .08) cut = Math.min(cut, q.t); if (q.y > (p.high ? 2.2 : 1.3) || this.ttr(p, q.x, q.z) > q.t + .05) continue;
      const n = Math.max(.2, q.t), s = q.t * 1.25 + hyp((q.x - p.x) / n - v0x, (q.z - p.z) / n - v0z) * (ot > q.t + .8 ? .11 : .07) + Math.max(0, q.t + .28 - ot) * 1.7 + (q.t > cut + .1 ? 1.3 : 0) + (q.v < 2.2 ? .35 : 0); if (!best || s < best.s) best = { x: q.x, z: q.z, t: q.t, s, ot }; else if (q.t > best.t + 1.3) break;
    }
    if (best) return best; const q = this.intercept(p); return q && { x: q.x, z: q.z, t: q.t, s: 9, ot: 0 };
  },
  /** every tick while a pass is on its way to him. The stick never takes him off the line of the ball; it says where he wants to go once he has it */
  receive(p, ax, az, dt) {
    p.ax = ax; p.az = az; if (p.rvN !== this.pathN || p.rvH !== p.high) { p.rvN = this.pathN; p.rvH = p.high; p.rv = this.rendezvous(p, ax, az); } const q = p.rv; if (!q) return false;
    const vm = this.vmax(p), left = Math.max(.03, q.t - (this.t - this.pathAt)), dx = q.x - p.x, dz = q.z - p.z, D = hyp(dx, dz) || 1e-3, hurry = q.ot < q.t + .45; let v = D / Math.max(.09, left - .06) * 1.06 + (D > .5 ? .35 : 0); if (hurry) v = Math.max(v, D * 3.4); v = Math.min(vm, v, D * 7);
    p.wx = dx / D * v; p.wz = dz / D * v; p.sprint = v > vm * .84; if (v < 3.6 || D < 1 && left < .5) this.look(p, 4.4); return true;
  },
  /** a ball rolling free a few steps away: run it down instead of aiming for a point that keeps moving on */
  pounce(p) {
    const b = this.ball, dx = b.x + b.vx * .1 - p.x, dz = b.z + b.vz * .1 - p.z, D = hyp(dx, dz) || 1, vm = this.vmax(p), c = Math.min(4.5, 2 + D * 1.6); let x = b.vx * .95 + dx / D * c, z = b.vz * .95 + dz / D * c; const v = hyp(x, z), k = v > vm ? vm / v : 1; p.wx = x * k; p.wz = z * k; p.sprint = v > vm * .8;
  },
  /** nobody was named for this ball: the mate who will get there first goes for it, and the human goes with him */
  heir(p) { this.foresee(.1); let to = null, m = 3.2; for (const q of p.T.players) { if (q === p || q.off || !q.k || q.act && q.act.root) continue; const e = this.intercept(q); if (e && Math.abs(e.x) < HX && Math.abs(e.z) < HZ && e.t < m) { m = e.t; to = q; } } return to; },

  // ------------------------------------------------------------ the first touch
  /** what he wants to do with the ball the moment he gets it */
  wish(p) {
    const S = this.seatOf(p); if (S && this.busy(S)) { const i = S.c.state, m = Math.min(1, hyp(i.x, i.z)), vm = this.vmax(p); if (m <= .15) { p.ax = p.az = 0; return; } const v = (i.sprint && m > .3 ? vm : Math.min(5.7, vm * .74)) * Math.max(m, .42) / hyp(i.x, i.z); p.ax = i.x * v; p.az = i.z * v; return; }
    const d = p.T.dir, s = hyp(p.vx, p.vz); if (s > 4.4 && p.vx * d > s * .3) { p.ax = p.vx; p.az = p.vz; return; } let q = null, m = 3.4; for (const o of this.opp(p.T).players) if (!o.off) { const e = hyp(o.x - p.x, o.z - p.z); if (e < m) { m = e; q = o; } } // away from the man on his back
    let x = d * .7, z = 0; if (q) { x += (p.x - q.x) / m * 1.1; z = (p.z - q.z) / m * 1.1; } const l = hyp(x, z) || 1; p.ax = x / l * 3.4; p.az = z / l * 3.4;
  },
  firstTouch(p) {
    const b = this.ball, rv = hyp(b.vx - p.vx, b.vy, b.vz - p.vz), ft = p.info.foot === 'L' ? 'M' : ''; if (b.y > 1.08) this.anim(p, 'chest', { in: .05 }); else if (b.y > .48) this.anim(p, 'thigh' + ft, { in: .05 }); else if (rv > 5) hyp(p.ax, p.az) < .4 && hyp(p.vx, p.vz) < 1.6 ? this.anim(p, 'sole' + ft, { in: .05 }) : this.anim(p, 'trap' + ft, { in: .05, w: .8 });
    const heavy = Math.max(0, rv - 11) * .055 * (1.25 - p.info.dri / 100) * (.6 + rand()) * (this.isUser(p) ? .75 - .4 * this.help : 1); b.vy = Math.min(0, b.vy); if (b.y > .5) b.vy = -1; this.touch(p, heavy, 1);
  },

  // ------------------------------------------------------------ running with the ball
  /** one touch: play the ball to where he will be when his foot comes round again, going the way he was asked to go */
  touch(p, extra = 0, first = 0) {
    const b = this.ball, lx = p.wx, lz = p.wz; p.wx = p.ax; p.wz = p.az; this.keepIn(p); const wx = p.wx, wz = p.wz; p.wx = lx; p.wz = lz; const ws = hyp(wx, wz), s = hyp(p.vx, p.vz); p.since = 0;
    if (ws < .4) { p.td = null; const f = .42, tx = p.x + p.vx * .25 + Math.sin(p.yaw) * f, tz = p.z + p.vz * .25 + Math.cos(p.yaw) * f; let vx = (tx - b.x) / .28, vz = (tz - b.z) / .28; const v = hyp(vx, vz); if (v < .5 && s < .5) { vx = vz = 0; } b.roll(vx, vz); p.touchT = .28; return; }
    const T = lerp(.27, .46, cl(s / 8.5, 0, 1)); let x = p.x, z = p.z, vx = p.vx, vz = p.vz; for (let i = 0; i < 7; i++) { const v = this.stepVel(p, vx, vz, wx, wz, T / 7); vx = v[0]; vz = v[1]; x += vx * T / 7; z += vz * T / 7; }
    const dx = wx / ws, dz = wz / ws, on = cl((vx * dx + vz * dz) / ws, 0, 1); // still turning: keep it under the body; the long touch comes when he is up and running
    const lead = .40 + .052 * s * lerp(.5, 1, on) + extra + (p.sprint ? (.55 + rand() * .5) * (1.25 - p.info.dri / 100) * on : 0), sd = p.info.foot === 'L' ? .1 : -.1; let tx = x + dx * lead + dz * sd, tz = z + dz * lead - dx * sd; if (Math.abs(wz) < ws * .8) tz = cl(tz, -HZ + .45, HZ - .45);
    if (Math.abs(tz) < GH + 1.4) { const own = -p.T.dir * HX; if ((tx - own) * p.T.dir < 1.1) tx = own + p.T.dir * 1.1; } // nobody carries it into his own net
    const ex = tx - b.x, ez = tz - b.z, D = hyp(ex, ez), v = Math.min(D / T + .55 * T, s + (first ? 7 : 5.5)); if (D > .01) { let rz = ez / D * v; if (Math.abs(wz) < ws * .8) { const m = Math.max(-.6, (HZ - .6 - Math.abs(b.z)) / 1.3), sg = Math.sign(b.z); if (rz * sg > m) rz = sg * m; } b.roll(ex / D * v, rz); } p.td = [dx, dz]; p.touchT = T; if (s > 1.5) this.emit('touch', { v });
  },
  dribble(p, dt) {
    const b = this.ball, d = hyp(b.x - p.x, b.z - p.z), dir = p.T.dir; p.touchT -= dt; if ((b.x + b.vx * .08) * dir < -HX + .45 && Math.abs(b.z) < GH + .5) { b.x = Math.max(b.x * dir, -HX + .35) * dir; b.vx = dir * Math.max(1.5, Math.abs(b.vx) * .4); } // the last yard of his own goal
    if (p.act && p.act.type === 'kick') return; if (p.act && p.act.type !== 'skill') { if (d > 1.4) this.owner = null; return; }
    const ws = hyp(p.ax, p.az), bs = hyp(b.vx, b.vz); let turn = 0; if (ws > .5 && bs > .5) turn = Math.abs(wrap(Math.atan2(p.ax, p.az) - Math.atan2(b.vx, b.vz)));
    const lim = p.knock ? 7 : 2.6; if (d > lim || b.y > 1.6) { this.owner = null; p.knock = false; return; } if (p.knock) { if (p.since > .35 && d < .8) p.knock = false; else return; }
    const held = this.t - (p.bumpT ?? -9) < .2 && p.since > .12 && d > .55 && bs > hyp(p.vx, p.vz) + .8; // leaned on: bring it back under him
    if ((p.touchT <= 0 || held || (turn > .45 && p.since > .14) || (ws > .5 && bs < .5 && p.since > .1) || (ws < .4 && bs > 1.2 && p.since > .16)) && d < REACH && b.y < .7) this.touch(p); else if (ws < .4 && d < .7 && bs > .3) { const k = 1 - 9 * dt; b.roll(b.vx * k, b.vz * k); }
  },
  /** the legs go after the ball first whenever it is not already coming with him: a new direction starts with the next touch, not without it */
  escort(p) {
    p.ax = p.wx; p.az = p.wz; if (p.act) return; const b = this.ball, ws = hyp(p.ax, p.az), on = ws > .4, ux = on ? p.ax / ws : 0, uz = on ? p.az / ws : 0, d = hyp(b.x - p.x, b.z - p.z), t = p.td; if (d < .6) return;
    const same = on ? t && ux * t[0] + uz * t[1] > .86 : !t, dx0 = b.x - p.x, dz0 = b.z - p.z; if (same && on && !p.knock && (dx0 * ux + dz0 * uz) / d > .8) { const need = (b.vx * ux + b.vz * uz) + (d - 1.0) * 3; if (d > 1.05 && need > ws) { const v = Math.min(this.vmax(p), need), k = cl((d - 1.05) * 2, 0, 1); p.wx = lerp(ux, dx0 / d, k) * v; p.wz = lerp(uz, dz0 / d, k) * v; } return; } // it lies ahead of him: catch up with it, no more
    if (same && !p.knock && p.touchT > 0) return;
    const vm = this.vmax(p), back = on ? .3 : 0; let T = 1, x = b.x, z = b.z; for (let k = .05; k < 1.01; k += .05) { const f = k * (1 - .1 * k); x = b.x + b.vx * f - ux * back; z = b.z + b.vz * f - uz * back; if (hyp(x - p.x - p.vx * .08, z - p.z - p.vz * .08) < vm * k * .9 + .35) { T = k; break; } }
    const dx = x - p.x, dz = z - p.z, D = hyp(dx, dz) || 1, v = Math.min(vm * (p.sprint || p.knock ? .97 : .88), Math.max(D / T, hyp(b.vx, b.vz) + 1)), k = cl((d - .6) / .45, .35, 1); p.wx = lerp(p.ax, dx / D * v, k); p.wz = lerp(p.az, dz / D * v, k);
  },
  knockOn(p) { this.keepIn(p); const b = this.ball, ws = hyp(p.wx, p.wz) || 1, s = hyp(p.vx, p.vz); const v = s + 5.2; let rz = p.wz / ws * v; if (Math.abs(p.wz) < ws * .8) { const m = Math.max(-.4, (HZ - .7 - Math.abs(b.z)) / 1.5), sg = Math.sign(b.z); if (rz * sg > m) rz = sg * m; } b.roll(p.wx / ws * v, rz); p.td = [p.wx / ws, p.wz / ws]; p.knock = true; p.since = 0; p.touchT = .8; this.emit('kick', { v: 8, kind: 'touch' }); },
};
