// What a player can do with his body and the ball beyond running and kicking: breath and stamina, tricks, the fake shot. Also the referee's advantage.
// Mixed into Match.prototype; no rendering or DOM code.
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = (x, y) => Math.sqrt(x * x + y * y), rand = Math.random, PI = Math.PI;
const wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), yawOf = (x, z) => Math.atan2(x, z);
const ADV = 2.6; // seconds the referee waits to see whether playing on pays off

export const Craft = {
  // ------------------------------------------------------------ tiredness
  /** `stam` is the tank for the whole match, `wind` the breath for the next run. An empty chest makes a man slower, it never takes the sprint button away */
  breathe(p, run, dt) {
    const e = p.tr.has('engine') ? .75 : 1; p.wind = cl(p.wind + (run > .84 ? -(.155 - p.info.phy * .0006) * e : run < .45 ? .17 : run < .7 ? .085 : .025) * dt, 0, .45 + .55 * Math.min(1, p.stam * 1.6));
  },
  tire(p, run, dt) {
    if (!this.training) p.stam = cl(p.stam - (p.tr.has('engine') ? .7 : 1) * [.86, 1, 1.25][this.pressing(p.T)] * (this.ordered(p.T, 'press') ? 1.35 : 1) * (run > .8 ? .0042 * (1.35 - p.info.phy / 180) : run > .55 ? .0012 : 0) * dt * (180 / this.halfLen), .15, 1);
  },

  // ------------------------------------------------------------ tricks
  /** every trick has a picture of its own (moves.js). A roll goes the way he goes, a step-over and a feint lean to the side he sells, a drag-back is done with his better foot */
  show(p, kind, sg) { this.anim(p, { spin: 'roulette', step: 'stepover', roll: 'ballroll', drag: 'dragback', feint: 'bodyfeint' }[kind] + ((kind === 'drag' ? p.info.foot === 'L' : kind === 'step' || kind === 'feint' ? sg > 0 : sg < 0) ? 'M' : ''), { in: .06, out: .12 }); },
  /** which trick: the stick against the way he faces decides, as in the console games */
  trick(p) { const ws = hyp(p.wx, p.wz), a = ws > .4 ? Math.abs(wrap(yawOf(p.wx, p.wz) - p.yaw)) : 0; return ws <= .4 ? 'feint' : a > 2 ? 'drag' : a > .7 ? 'roll' : p.sprint ? 'spin' : 'step'; },
  skill(p, kind = this.trick(p)) {
    if (p.act || this.t - (p.skT ?? -9) < .3 || p.stam < .12) return; const again = this.t - (p.skT ?? -9) < 1.8, y0 = p.yaw, ws = hyp(p.wx, p.wz), dx = ws > .4 ? p.wx / ws : Math.sin(y0), dz = ws > .4 ? p.wz / ws : Math.cos(y0), to = yawOf(dx, dz), v0 = hyp(p.vx, p.vz), b = this.ball; p.skT = this.t; p.stam -= .004; p.wind = Math.max(0, p.wind - .06);
    const sg = kind === 'roll' ? Math.sign(wrap(to - y0)) || 1 : rand() < .5 ? 1 : -1, D = { spin: .52, step: .44, roll: .36, drag: .46, feint: .42 }[kind], fx = Math.sin(y0), fz = Math.cos(y0); let sold = false; this.show(p, kind, sg);
    p.act = { type: 'skill', kind, safe: { spin: .42, step: .26, roll: .34, drag: .36, feint: .2 }[kind], t: 0, dur: D, root: true, tick: (a, dt) => {
      const u = Math.min(1, a.t / (D - .02)), k = Math.min(1, dt * 11); let vx, vz, ox, oz, f = .48; // wanted speed, and where the ball sits
      if (kind === 'spin') { p.yaw = wrap(y0 + wrap(to - y0) * u + sg * 2 * PI * (u * u * (3 - 2 * u))); vx = dx * 3.6; vz = dz * 3.6; ox = dx; oz = dz; }
      else if (kind === 'step') { p.yaw = wrap(to + sg * .55 * Math.sin(u * PI * 2) * (1 - u)); const s = lerp(cl(v0, 2.6, 5.2), 6, u * u); vx = dx * s; vz = dz * s; ox = dx; oz = dz; }
      else if (kind === 'roll') { const s = cl(v0 * .55, 1.2, 3.4), l = 4.7 * Math.sin(Math.min(1, u * 1.15) * PI * .85 + .25); vx = fx * s + dx * l; vz = fz * s + dz * l; p.yaw = wrap(y0 + wrap(to - y0) * .45 * u); const q = lerp(0, .55, u); ox = fx * (1 - q) + dx * q; oz = fz * (1 - q) + dz * q; }
      else if (kind === 'drag') { p.yaw = wrap(y0 + wrap(to - y0) * (u * u * (3 - 2 * u))); const s = lerp(0, 4.2, u); vx = dx * s; vz = dz * s; ox = dx; oz = dz; f = lerp(.1, .5, u); }
      else { p.yaw = wrap(y0 + sg * .5 * Math.sin(u * PI * 2)); vx = vz = 0; ox = fx; oz = fz; }
      p.vx = lerp(p.vx, vx, k); p.vz = lerp(p.vz, vz, k); if (this.owner === p) { const tx = p.x + ox * f, tz = p.z + oz * f; b.roll(p.vx + (tx - b.x) * 9, p.vz + (tz - b.z) * 9); p.since = 0; p.touchT = .1; }
      if (!sold && u > .4) { sold = true; this.bite(p, kind === 'feint' ? .1 : 0, again); }
    } };
  },
  /** draw the leg back as if to shoot, then take the ball the other way */
  fake(p, ux, uz) {
    if (this.owner !== p || p.act && p.act.type !== 'kick' || this.t - (p.skT ?? -9) < .5) return; const again = this.t - (p.skT ?? -9) < 2.2, y0 = p.yaw, on = hyp(ux, uz) > .2, dx = on ? ux : Math.sin(y0), dz = on ? uz : Math.cos(y0), to = yawOf(dx, dz), b = this.ball, foot = p.info.foot === 'L' ? 'M' : ''; p.skT = this.t; p.wind = Math.max(0, p.wind - .04); let sold = false; this.anim(p, 'shoot' + foot, { start: .1, in: .06 });
    p.act = { type: 'skill', kind: 'fake', safe: .3, t: 0, dur: .4, root: true, tick: (a, dt) => {
      const go = a.t > .17, k = Math.min(1, dt * (go ? 13 : 9)); if (go && !sold) { sold = true; this.anim(p, 'chop' + foot, { in: .07, out: .12 }); this.bite(p, .16, again); } p.yaw = go ? wrap(p.yaw + cl(wrap(to - p.yaw), -14 * dt, 14 * dt)) : y0;
      p.vx = lerp(p.vx, go ? dx * 5 : 0, k); p.vz = lerp(p.vz, go ? dz * 5 : 0, k); if (this.owner === p) { const ox = go ? dx : Math.sin(y0), oz = go ? dz : Math.cos(y0); b.roll(p.vx + (p.x + ox * .46 - b.x) * 9, p.vz + (p.z + oz * .46 - b.z) * 9); p.since = 0; p.touchT = .1; }
    } };
  },
  /** does the man in front fall for it? Better feet against slower defenders; the same trick twice in a row fools nobody */
  bite(p, k, again) {
    for (const o of this.opp(p.T).players) {
      if (o.off || !o.k || o.act || o.stun > 0) continue; const D = hyp(o.x - p.x, o.z - p.z), S = this.seatOf(o); if (D > 3.1 || S && this.busy(S) && !(S.c.state.hold.pass)) continue; // a human who keeps his distance is not fooled
      const w = cl(.36 + k + (p.info.dri - o.info.def) / 80 + (p.tr.has('drib') ? .1 : 0) - (D > 2 ? .14 : 0), .06, .78) * (again ? .35 : 1) * (S ? 1 : 1.15 - .3 * this.lv(o.T).read); if (rand() < w) { o.stun = .26 + rand() * .2; o.sure = false; o.eng = 0; o.dec = .3; }
    }
  },

  /** seconds until the nearest opponent is on top of him, if both keep going the way they go */
  closing(p) { let t = 9; for (const e of this.opp(p.T).players) { if (e.off || !e.k || e.stun > 0) continue; const rx = p.x - e.x, rz = p.z - e.z, l = hyp(rx, rz); if (l > 7.5) continue; const v = ((e.vx - p.vx) * rx + (e.vz - p.vz) * rz) / (l || 1); if (v > .8) t = Math.min(t, Math.max(0, l - 1.1) / v); } return t; },

  // ------------------------------------------------------------ advantage
  /** a foul, but the side that was fouled still has the ball and somewhere to go: let it run */
  playOn(v, who, card) {
    const T = v.T, d = T.dir, b = this.ball, o = this.owner; if (this.adv || !this.live || b.x * d < -4 || b.y > 1.5) return false; let mine = 9, his = 9; const x = b.x + b.vx * .4, z = b.z + b.vz * .4;
    for (const q of T.players) if (!q.off && q.k && q !== v && !(q.act && q.act.root)) mine = Math.min(mine, this.ttr(q, x, z)); for (const q of who.T.players) if (!q.off && q !== who) his = Math.min(his, this.ttr(q, x, z)); if (!(o && o.T === T && o !== v) && (mine > 1.05 || mine > his - .2)) return false;
    this.adv = { T, x: v.x, z: v.z, t: this.t, card, who }; this.emit('advantage', { team: T.i }); return true;
  },
  /** each tick of open play while the arm is out */
  arbiter() {
    const A = this.adv, o = this.owner; if (!A) return; if (this.shot && this.shot.T === A.T || this.t - A.t > ADV) { this.adv = null; this.booked = A.card ? A : this.booked; return; } if (o && o.T !== A.T) this.recall();
  },
  /** nothing came of it: back to where it happened */
  recall() { const A = this.adv; this.adv = null; this.stop('free', A.T.i, A.x, A.z, { why: 'foul', card: A.card, who: A.who, hold: A.card ? 2.3 : 1.6 }); },
};
