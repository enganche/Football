// Two men and one ball: shoulders, leaning, prising the ball loose, and whose fight it is.
// Mixed into Match.prototype; no rendering or DOM code.
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z), rand = Math.random;
const NEAR = 1.0, TOUCH = .62; // metres between two hip bones: an arm on him .. shoulder to shoulder

export const Duel = {
  /** how firmly he stands: build, tricks of the trade, tired legs, and a body put between man and ball */
  sturdy(p) { return p.info.phy + (p.tr.has('wall') ? 5 : 0) + (p.shield ? 9 : 0) - (1 - p.stam) * 12; },
  /** is he after the ball, or just running past? The computer's men say so when they close down; a human by his button or his stick */
  wants(q, o, dx, dz, d) {
    const S = this.seatOf(q); if (!S || !this.busy(S)) return this.t - (q.grip ?? -9) < .12; const i = S.c.state, m = hyp(i.x, i.z); return !!i.hold.pass || q.want > this.t || m > .3 && (i.x * dx + i.z * dz) / (m * d) > .5;
  },
  /** bodies: the man on the ball and whoever leans on him. The stronger one moves the other, both slow down, and the ball can come loose */
  grapple(dt) {
    for (const T of this.teams) for (const p of T.players) p.lean = null; if (this.phase !== 'play' || this.held || this.pens) return; const o = this.owner; if (!o) return this.shoulder(dt); if (!o.k || o.y > .2 || o.act && o.act.root) return;
    for (const q of this.opp(o.T).players) {
      if (q.off || !q.k || q.y > .2 || q.act && q.act.root || q.stun > .3) continue; const dx = o.x - q.x, dz = o.z - q.z; if (Math.abs(dx) > NEAR || Math.abs(dz) > NEAR) continue; const d = hyp(dx, dz) || .01; if (d > NEAR || !this.wants(q, o, dx, dz, d)) continue;
      const nx = dx / d, nz = dz / d, c = cl((NEAR - d) / (NEAR - TOUCH), 0, 1), fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), back = fx * nx + fz * nz, edge = cl((this.sturdy(q) - this.sturdy(o)) / 26, -1, 1), push = c * (.95 + .7 * edge) * (back > .6 ? .55 : 1);
      if (!o.act) { const k = 1 - c * (.11 + .07 * edge) * (back > .6 ? .5 : 1); o.wx = o.wx * k + nx * push; o.wz = o.wz * k + nz * push; } q.wx += nx * c * .5; q.wz += nz * c * .5;
      if (c > .35) { if (!q.act) q.over = this.fend(q, nx, nz); if (!o.act) o.over = this.fend(o, -nx, -nz); q.lean = [nx * c, nz * c]; o.lean = [-nx * c, -nz * c]; }
      // a man seen from behind keeps the ball in front of him; from the side or face to face it can be nicked away
      const H = q.T.controller ? this.isUser(q) ? 1.7 + 1.5 * this.help : 1 : lerp(.03, 1, Math.pow(cl(this.level.steal, 0, 1), 1.3)) * (o.T.controller ? 1 - .35 * this.help : 1), h = c * cl(1.25 + edge * .8 + (back > .55 ? -.8 : back < -.4 ? .25 : 0) - (o.tr.has('drib') ? .3 : 0) + (hyp(o.vx, o.vz) < 1.5 ? .3 : 0), .08, 2.4) * H;
      if (this.t - (o.gainT || 0) > .45 && !(o.act && o.act.type === 'skill') && rand() < h * dt) { this.prise(q, o, nx, nz); return; }
    }
  },
  /** the forearm between himself and the man at (nx, nz) from him; the other arm goes on running. Straight ahead or behind: the arm that is out already */
  fend(p, nx, nz) { const s = nx * Math.cos(p.yaw) - nz * Math.sin(p.yaw); if (Math.abs(s) > .25 || !p.arm) p.arm = s > 0 ? 'fend' : 'fendM'; return p.arm; },
  /** a human's man who puts a foot in goes with the ball: he lands on it instead of running on past the man, and when it was not enough he is still at his side. a: the tackle; s0: how fast he came */
  stickTo(p, a, aid, s0) {
    const b = this.ball, o = this.owner; if (a.hit && (!o || o.T === p.T)) return; const dx = b.x - p.x, dz = b.z - p.z, D = hyp(dx, dz) || .01; if (D > 2.6 || b.y > .9) return; const ox = o ? o.vx : b.vx, oz = o ? o.vz : b.vz, near = cl((D - .5) * (a.t < .2 ? 9 : 4), -1.5, a.t < .2 ? 5.5 : 2.2), most = Math.max(s0, 5) + 1.2;
    let vx = ox + dx / D * near, vz = oz + dz / D * near; const v = hyp(vx, vz); if (v > most) { vx *= most / v; vz *= most / v; } const k = .35 + .6 * aid; p.vx = lerp(p.vx, vx, k); p.vz = lerp(p.vz, vz, k); if (!a.hit && D > .3) a.yaw = Math.atan2(dx, dz);
  },
  /** the stick alone, run held or not, straight at the man on the ball: that is going for it too. 0: he is not after him; 1: on his way, he slows down in time and lands at the man's feet instead of beyond them;
   *  2: there, and goes for the ball as if the button were down. Having just run past he still counts as after him until the thumb has had time to follow */
  onto(p, S, o, ux, uz, mag, vm) {
    const h = this.help, b = this.ball; if (!h || !o.k || o.T === p.T || mag <= .3) { S.on = null; return 0; } const dx = b.x - p.x, dz = b.z - p.z, D = hyp(dx, dz) || .01, al = (dx * ux + dz * uz) / D, L = S.on;
    if (D < 5 && al > (D < 2.2 ? .3 : .6)) S.on = { o, p, t: this.t, x: ux, z: uz }; else if (!(L && L.o === o && L.p === p && this.t - L.t < .45 && D < 3.2 && L.x * ux + L.z * uz > .6)) { S.on = null; return 0; }
    if (D < 1.9 + .4 * h) return 2; const k = cl((5 - D) / 2.2, 0, 1) * (.4 + .55 * h), near = Math.min(vm, (D - .9) * 3.2 + .8), t = Math.min(.5, D / 9), tx = dx + o.vx * t, tz = dz + o.vz * t, l = hyp(tx, tz) || 1; let wx = o.vx + tx / l * near, wz = o.vz + tz / l * near; const v = hyp(wx, wz); if (v > vm) { wx *= vm / v; wz *= vm / v; }
    p.wx = lerp(p.wx, wx, k); p.wz = lerp(p.wz, wz, k); return 1;
  },
  /** out it pops, a yard or two, more often on the side of the man who forced it: now it is for whoever is quicker */
  prise(q, o, nx, nz) {
    const aid = this.isUser(q) ? this.help : 0, b = this.ball, a = Math.atan2(-nx, -nz) + (rand() - .5) * (2.4 - 1.2 * aid), s = (1.5 + rand() * 1.5) * (1 - .3 * aid); b.roll(o.vx * .55 + Math.sin(a) * s, o.vz * .55 + Math.cos(a) * s); this.owner = null; o.lock = .38; o.stun = Math.max(o.stun, .16 + .16 * aid); o.bumpT = this.t; this.lastTouch = q; this.kickId++; this.pathT = 0; this.shot = null; this.target = null; q.T.st.tackles++; q.tackles++; q.rating += .08; q.duelT = this.t; this.emit('tackle', { team: q.T.i, p: q, q: o, soft: true });
  },
  /** nobody has it and two are after it: they go shoulder to shoulder, and the weaker one is moved off his line */
  shoulder() {
    const b = this.ball; if (b.y > 1 || hyp(b.vx, b.vz) > 13) return; const N = this.teams.map((T) => { let p = null, m = 3.2; for (const q of T.players) if (!q.off && q.k && !(q.act && q.act.root) && q.y < .2) { const l = hyp(q.x - b.x, q.z - b.z); if (l < m) { m = l; p = q; } } return p; }), [p, q] = N; if (!p || !q) return;
    const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || .01; if (d > NEAR) return; const nx = dx / d, nz = dz / d, c = cl((NEAR - d) / (NEAR - TOUCH), 0, 1), e = cl((this.sturdy(p) - this.sturdy(q)) / 26, -1, 1); q.wx += nx * c * e * 1.1; q.wz += nz * c * e * 1.1; p.wx += nx * c * e * 1.1; p.wz += nz * c * e * 1.1; if (c > .35) { p.lean = [nx * c, nz * c]; q.lean = [-nx * c, -nz * c]; if (!p.act) p.over = this.fend(p, nx, nz); if (!q.act) q.over = this.fend(q, -nx, -nz); }
  },
  /** a hard knock costs the lighter man a step */
  stagger(a, b, rv) {
    if (rv < 4.6 || a.T === b.T) return; const o = this.owner; if (a !== o && b !== o && hyp(this.ball.x - a.x, this.ball.z - a.z) > 3) return; const e = this.sturdy(a) - this.sturdy(b), w = e + (rand() - .5) * 16 > 0 ? b : a; if (w.act || w.stun > 0 || !w.k) return; const t = cl((rv - 4) * .05 + Math.abs(e) * .003, .08, .3) * (this.isUser(w) ? 1 - .5 * this.help : 1); w.stun = t; w.stag = this.t;
  },

  // ------------------------------------------------------------ whose fight it is
  /** called while a human goes for the ball: until it is settled the game does not hand him another man */
  fighting(S, p) { const b = this.ball, l = hyp(b.x - p.x, b.z - p.z); if (l < 6) { S.hunt = this.t; S.hp = p; } if (l < 3.4) { S.duel = this.t; S.dp = p; } },
  /** chasing from behind with the button down: he keeps his man for a moment, in case he catches him. step: seconds since the last call */
  hunting(S, step) {
    const a = S.a, b = this.ball, o = this.owner; if (!a || S.hp !== a || this.t - (S.hunt ?? -9) > .9 || !o || o.T === a.T || hyp(a.x - b.x, a.z - b.z) > 6) { S.beat = 0; return false; }
    const d = a.T.dir; S.beat = (a.x - b.x) * d > 1.5 && o.vx * d < -1.5 ? (S.beat || 0) + step : 0; return S.beat < 1.1;
  },
  inFight(S) {
    const a = S.a, b = this.ball, o = this.owner; if (!a || S.dp !== a || this.t - (S.duel ?? -9) > .9) return false; const l = hyp(a.x - b.x, a.z - b.z), d = a.T.dir; if (l > 4.6) return false; return !(o && o.T !== a.T && (a.x - b.x) * d > 2.4 && o.vx * d < -2.5); // he is gone: somebody else has to take over
  },
  /** he was on it a moment ago and the human has moved on to somebody else: he finishes the job instead of turning away */
  hounds(p) { const b = this.ball; return p.hound > this.t && hyp(b.x - p.x, b.z - p.z) < 7; },
};
