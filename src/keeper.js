// The goalkeeper. In order of urgency: stop what is flying at the goal, take any ball he can reach before the others, close down a man who is through,
// keep his own side from doing anything silly near the line, and otherwise stand where the angle is smallest, always on the move.
// Mixed into Match.prototype; no rendering or DOM code.
import { R, PITCH } from './physics.js';
const { hx: HX, hz: HZ, goalHalf: GH, goalH: GT } = PITCH, PI = Math.PI;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z), rand = Math.random, gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.22;
const wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), yawOf = (x, z) => Math.atan2(x, z);

export const Keeper = {
  gkSkill(p) { return ((p.info.gk - 60) / 30 + (p.tr.has('reflex') ? .12 : 0)) * (p.T.controller ? 1 : this.level.gk); },

  /** 0 struck from close in .. 1 a ball on its way for a second or more: he reads it well and gets a firm hand to it. Headers are slow but come from close by, among bodies: no such luck */
  seen(S) { return S && !S.pen && !S.head && S.fly ? cl((S.fly - .55) / .45, 0, 1) : 0; },

  // ------------------------------------------------------------ hands, body and feet on the ball
  keeperContact(p, d) {
    const b = this.ball, T = p.T, o = this.owner, a = p.act; if (p.lock > 0) return false; const lx = b.x * T.dir + HX, inBox = p.x * T.dir < -HX + 16.6 && Math.abs(p.z) < 20.2, bs = b.speed;
    if (o && o.T === T) { // a team-mate is walking the ball towards his own net: thank you, I'll have that
      if (o !== p && !a && d < 1.15 && b.y < .7 && hyp(lx, b.z) < 8 && !(o.act && o.act.type === 'kick') && this.homeward(o)) { o.lock = .6; this.owner = null; this.gain(p, true); return true; } return false; }
    if (a && a.type === 'dive') { // body capsule from hips to hands
      const t = a.t, u = cl(t / .42, 0, 1), big = p.info.big || 1, hy = lerp(lerp(1.0, 1.15, u), lerp(1.0, .3, u), a.low), len = big * lerp(.4, 1.42, u) * (t > .75 ? .8 : 1), ex = p.x + a.ux * len, ez = p.z + a.uz * len, ey = t > .7 ? .3 : lerp(lerp(1.3, 1.95, u), lerp(1.2, .28, u), a.low) + (a.up || 0) * u, sx = p.x - a.ux * .3, sz = p.z - a.uz * .3, sy = t > .7 ? .25 : hy;
      const vx = ex - sx, vy = ey - sy, vz = ez - sz, L = vx * vx + vy * vy + vz * vz, q = cl(((b.x - sx) * vx + (b.y - sy) * vy + (b.z - sz) * vz) / L, 0, 1), dd = hyp(b.x - sx - vx * q, b.y - sy - vy * q, b.z - sz - vz * q);
      if (dd < .20 + R + .06 * this.gkSkill(p) + (a.smother ? .12 : 0) && !a.saved) { a.saved = true; if (this.shot && !this.shot.pen && !a.smother && rand() < cl((bs - 15) * .022 + (q - .62) * 1.15 + (q > .8 && b.y > 1.5 ? .12 : 0) - this.gkSkill(p) * .20 - (a.spread ? .22 : 0), 0, .82) * (1 - .8 * this.seen(this.shot))) return false; this.save(p, q, a.side, bs); return true; } return false;
    }
    if (this.lastTouch && this.lastTouch.T === T && !this.shot && b.y < .6 && this.passFrom) { if (d < .95) { this.gain(p, true); return true; } return false; } // a back pass is played with the feet
    const front = (b.x - p.x) * Math.sin(p.yaw) + (b.z - p.z) * Math.cos(p.yaw), rch = a && a.type === 'catch' ? .85 : .66; if (d < rch && b.y < (a && a.type === 'catch' ? 2.75 : 2.1) && (front > -.2 || d < .45)) {
      if (o && o.T !== T) { if (hyp(b.x - o.x, b.z - o.z) < d - .1) return false; if (!inBox) return false; }
      if (!inBox) { if (b.y < 1.2) { this.gain(p, true); return true; } return false; } this.save(p, .5, Math.sign(b.z - p.z) || 1, bs); return true;
    } return false;
  },
  save(p, q, s, bs) {
    const b = this.ball, sk = this.gkSkill(p), wasShot = this.shot, D = p.act && p.act.type === 'dive' ? p.act : null; if (wasShot) { wasShot.T.st.on++; wasShot.on = true; if (wasShot.by) wasShot.by.onT++; p.T.st.saves++; p.rating += .3; } else if (D) p.rating += .1;
    const hold = rand() < cl(1.12 - bs / 30 + sk * .12 - (q > .8 && !(D && D.smother) ? .3 : 0) - (D && !D.smother ? .18 : 0), .05, .97), was = this.owner; this.lastTouch = p; this.owner = null; this.offside = null; if (was && was !== p) was.lock = .5;
    if (hold) { this.held = p; this.catchT = this.t; p.holdT = 1.7 - p.mi.long * .6; if (D) { D.dur = Math.max(D.t + .5, 1.7); D.tick = null; } p.holding = 0; this.owner = p; this.shot = null; this.target = null; this.kickId++; if (!p.act) this.anim(p, b.y > 1.5 ? 'catchHigh' : b.y > .7 ? 'catchMid' : 'catchLow', { start: .12, in: .05 }); this.emit(wasShot ? 'save' : 'catch', { team: p.T.i, held: true }); if (wasShot && rand() < .5) this.rue(wasShot.by); this.setActive(this.opp(p.T), this.opp(p.T).active); }
    else { const out = p.T.dir, v = bs * (.28 + rand() * .22); const wide = q > .66 && Math.abs(b.z) > GH - 2.2 && rand() < .75; b.vx = out * (Math.abs(b.vx) * .22 + rand() * 2.5) * (wide ? -.9 : 1); b.vz = s * (v * .6 + 2.5 + rand() * 3); b.vy = 1.5 + rand() * 3.5; if (D && D.smother) { b.vy = rand() * 1.2; b.vx = out * (1.5 + rand() * 3); } if (wasShot && wasShot.pen) b.vx = out * (1.5 + rand() * 3); b.wx = b.wy = b.wz = 0; this.shot = null; this.target = null; this.kickId++; p.lock = .35; this.pathT = 0; if (D) D.dur = Math.min(D.dur, Math.max(D.t + .7, 1.4)); this.emit('save', { team: p.T.i, held: false }); }
  },
  /** full length along the goal line */
  dive(p, dz, y, t, over = 1, big = false) {
    const s = Math.sign(dz) || 1, need = Math.max(0, Math.abs(dz) - 1.18), v = Math.min(3.9 * over + this.gkSkill(p) * .45, need / Math.max(.2, t)); this.fling(p, 0, s, Math.sin(p.yaw) > 0 ? PI / 2 : -PI / 2, v, cl(1 - (y - .35) / 1.15, 0, 1), t, big ? .13 : .26); p.act.spread = big;
  },
  /** down at somebody's feet, whichever way the ball lies */
  smother(p, x, z, t) {
    const dx = x - p.x, dz = z - p.z, D = hyp(dx, dz) || 1, ux = dx / D, uz = dz / D, d = p.T.dir, y = -uz * d > 0 ? yawOf(-uz, ux) : yawOf(uz, -ux); this.fling(p, ux, uz, y, Math.min(6.4, Math.max(0, D - .95) / Math.max(.16, t)), 1, t); p.act.smother = true; p.act.dur = 1.25;
  },
  fling(p, ux, uz, yaw, v, low, t, quick = .26) { // facing +x, the keeper's left is -z
    const left = ux * Math.cos(yaw) - uz * Math.sin(yaw) > 0, st = Math.max(0, .42 - Math.max(quick, t)); this.anim(p, left ? 'diveHigh' : 'diveHighM', { low, start: st, in: .05 }); this.emit('dive');
    const down = Math.max(lerp(.62, .44, low), Math.min(.72, st + t + .05)); /* once his body is on the grass it stops him within a couple of feet */
    p.act = { type: 'dive', t: st, dur: 1.75, root: true, side: uz ? Math.sign(uz) : 1, ux, uz, low, yaw, tick: (a, dt) => { const k = a.t < down ? v : Math.max(0, v - 17 * (a.t - down)), along = p.vx * ux + p.vz * uz, ox = (p.vx - ux * along) * .9, oz = (p.vz - uz * along) * .9; p.vx = ux * k + ox; p.vz = uz * k + oz; } };
  },
  catchAt(p, y, dur = .55) { const d = p.T.dir; this.anim(p, y > 1.55 ? 'catchHigh' : y > .7 ? 'catchMid' : 'catchLow', { in: .05 }); p.act = { type: 'catch', t: 0, dur, yaw: yawOf(d, 0), tick: (a) => { p.y = y > 1.9 ? Math.sin(cl(a.t / (dur - .05), 0, 1) * PI) * .45 : 0; } }; },

  // ------------------------------------------------------------ what to do now
  keeper(p, dt) {
    if (this.pens && p.T.i === this.pens.turn) { if (p.act) this.stepAct(p, dt); p.wx = p.wz = 0; return; }
    const T = p.T, d = T.dir, b = this.ball, gx = -d * HX, o = this.owner, r = this.rs; p.sprint = false; p.stance = 'idle'; p.face = null;
    if (this.held === p) return this.inHands(p, dt); p.over = null; if (p.act) { if (p.act.type === 'kick') p.wx = p.wz = 0; this.stepAct(p, dt); return; }
    if (this.phase === 'play' && this.shot && this.shot.pen && r && r.team !== T.i) this.penKeeper(r, this.opp(T));
    if (this.phase === 'restart' && r.taker === p) { p.wx = p.wz = 0; return; } // his own goal kick: he waits behind the ball
    if (this.phase === 'restart' && r.type === 'penalty' && r.team !== T.i) { p.stance = 'gkset'; p.wx = p.wz = 0; p.face = yawOf(d, 0); return; }
    if (o === p) return this.atFeet(p, dt); if (!o && this.target === p && this.phase === 'play' && b.y < .7 && Math.abs(b.vy) < 2.5 && this.receive(p, d * 1.5, 0, dt) && p.rv.s < 8) return; const near = hyp(b.x - gx, b.z);
    if (this.phase === 'play' && !(this.pens && !this.shot)) { if (!o ? this.stopShot(p, gx) || this.claim(p, gx) : o.T === T ? this.mind(p, o, near) : this.closeDown(p, o, gx, near)) return; }
    this.station(p, gx, near);
  },
  /** something is flying at the goal, whoever played it */
  stopShot(p, gx) {
    const T = p.T, d = T.dir, b = this.ball, S = this.shot, sk = this.gkSkill(p), vx = -b.vx * d; if (vx < 4 || hyp(b.x - gx, b.z) > 48) return false; const past = (b.x - p.x) * d < .1, age = this.t - this.pathAt; let G = null, hit = null; for (const q of this.path) { if (!hit && !past && (q.x - p.x) * d <= 0) hit = q; if ((q.x - gx) * d <= R) { G = q; break; } } if (past || !hit) return false;
    const wide = G ? Math.abs(G.z) : 99, high = G ? G.y : 9, on = wide < GH + 1 && high < GT + .6; if (!on && !(S && S.pen)) return false;
    if (S && S.set === undefined) S.set = !S.pen && (S.head || S.t - (p.setT ?? -9) < .2); /* he has watched the cross all the way */ const big = !!(S && S.set);
    if (S && this.t - S.t < (S.pen ? .03 : big ? .165 - sk * .075 : .23 - sk * .06)) { p.stance = 'gkset'; p.wx = p.wz = 0; p.face = yawOf(d, 0); return true; }
    const now = this.t - this.kickT, tt = Math.max(0, hit.t - age); if (S && !S.fly) S.fly = this.t - S.t + tt; const dz = hit.z - p.z + (S ? cl(tt * 2.4, .3, 1) * (1 - .7 * this.seen(S)) * (S.dec ?? (S.dec = gauss() * (.42 - sk * .12) * (this.level.gk < 1 && !T.controller ? 1.5 : 1))) : 0); p.face = yawOf(d, 0); p.stance = 'gkset';
    if (S && S.pen) { this.penDive(p, hit, dz, tt); return true; }
    if (Math.abs(dz) < .75 + .55 * this.seen(S)) { /* time to step across and take it standing or jumping, not diving under it */ p.wx = 0; p.wz = cl(dz * 5, -4, 4); if (tt < .2 || tt < .34 && Math.abs(dz) < .4) this.catchAt(p, hit.y); return true; }
    if (tt < .47) { this.dive(p, cl(dz, -3.3, 3.3), hit.y, tt, 1, big); p.act.up = this.seen(S) * cl(hit.y - 1.9, 0, .32); return true; } // beaten or not, he goes for it
    p.wx = 0; p.wz = Math.sign(dz) * Math.min(4.6, Math.abs(dz) * 4); return true;
  },
  penDive(p, hit, dz, tt) {
    const T = p.T, d = T.dir, r = this.rs, user = this.boss(T, p) && r && (r.saved || r.guess); /* no direction given: he makes up his own mind */ if (user && r.saved) { const D = r.saved, off = Math.abs(D.z - hit.z), kz = off < .55 ? hit.z : D.z; this.dive(p, Math.abs(kz - p.z) < .5 ? (kz - p.z || .4) : cl(kz - p.z, -3.2, 3.2), off < .8 ? lerp(D.y, hit.y, .6) : D.y, Math.max(.18, tt), 1.18); return; }
    const side = Math.sign(hit.z) || 1, mid = Math.abs(hit.z) < .95; if (!user && mid && rand() < .26) { p.wz = cl(dz * 5, -4, 4); this.anim(p, hit.y > 1.55 ? 'catchHigh' : hit.y > .7 ? 'catchMid' : 'catchLow', { in: .05 }); p.act = { type: 'catch', t: 0, dur: .6, yaw: yawOf(d, 0) }; return; }
    const g = user ? (r && r.guess) || 0 : mid ? (rand() < .5 ? -1 : 1) : rand() < (p.tr.has('spot') ? .74 : .62) ? side : -side; if (g) this.dive(p, g * (user ? Math.max(1.3, g === side ? Math.min(3.1, Math.abs(dz)) : 1.8) : mid ? 2.6 : Math.max(1.3, g === side ? Math.min(3.1, Math.abs(dz)) : 1.9)), mid && !user ? .8 : hit.y, tt, user ? 1.0 : .48 + rand() * .42 + this.gkSkill(p) * .10);
  },
  /** nobody has the ball: is it mine? Inside the area he takes charge, outside it he comes only when he is clearly first */
  claim(p, gx) {
    const T = p.T, d = T.dir, b = this.ball, sk = this.gkSkill(p), age = this.t - this.pathAt; let G = null; for (const q of this.path) if ((q.x - gx) * d <= R) { G = q; break; } const doomed = this.target === p || G && Math.abs(G.z) < GH + .5 && G.y < GT; // left alone it goes in, or it is meant for him
    const it = this.intercept(p, 2.5); if (!it) return false; const lx = (it.x - gx) * d, az = Math.abs(it.z), box = lx < 16 && az < 19.5, me = Math.max(0, it.t - age), db = hyp(b.x - p.x, b.z - p.z); if (lx < -.5) return false; if (!doomed && !box && lx > 17 + 9 * Math.max(0, p.mi.sweep + .5)) return false;
    let ot = 9, od = 99, mt = 9; for (const q of this.opp(T).players) if (!q.off && !(q.act && q.act.root)) { const e = this.intercept(q, 1.5); if (e) ot = Math.min(ot, e.t - age); od = Math.min(od, hyp(q.x - b.x, q.z - b.z)); } if (it.y < 1.2) for (const q of T.players) if (!q.off && q.k && !(q.act && q.act.root)) { const e = this.intercept(q, 1.2); if (e) mt = Math.min(mt, e.t - age); }
    const edge = -.2 + sk * .62 + (lx < 6 ? .1 : 0); // how close a race he is willing to run
    if (!doomed) { if (box ? me > ot + edge || mt < me - .4 && mt < ot - .35 && od > 2 : me > ot - .35 || me > mt - .1 || it.y > 1) return false; if (it.y > 1.2 && !(lx < 6.4 + 1.6 * sk && az < 7.5)) return false; }
    if (db < 2.7 && b.y < .9 && od < 2.6 && box && (doomed || me < ot + edge)) { this.smother(p, b.x + b.vx * .16, b.z + b.vz * .16, .2); return true; } // in among the boots: throw himself on it
    this.go(p, it.x, it.z, 1); p.sprint = true; if (db < 3) p.face = yawOf(b.x - p.x, b.z - p.z); if (it.y > 1.5 && me < .36) this.catchAt(p, 2, .7); return true;
  },
  /** is this man taking the ball towards the goal he should defend? */
  homeward(o) { const d = o.T.dir, a = hyp(o.ax || 0, o.az || 0), lx = this.ball.x * d + HX; return a > .4 && -(o.ax * d) / a > .25 || -(o.vx * d) > 1.5 || lx < 2.2; },
  /** a team-mate with the ball at his feet in front of our own goal */
  mind(p, o, near) { if (near > 11 || !this.homeward(o)) return false; const b = this.ball; this.go(p, b.x + o.vx * .2, b.z + o.vz * .2, near < 8 ? 1 : .55); p.face = yawOf(b.x - p.x, b.z - p.z); return true; },
  /** an opponent has it. Through on goal: come out and make the goal small. Ball a yard too far from his foot: it is mine */
  closeDown(p, o, gx, near) {
    const T = p.T, d = T.dir, b = this.ball, sk = this.gkSkill(p), rush = T.rushT > 0, db = hyp(b.x - p.x, b.z - p.z), gap = hyp(b.x - o.x, b.z - o.z), lx = (b.x - gx) * d; if (near > 27 + p.mi.sweep * 5) return false; const ux = (b.x - gx) / near, uz = b.z / near;
    const inBox = lx < 16.3 && Math.abs(b.z) < 20, swing = o.act && o.act.type === 'kick'; if (inBox && db < 3.1 && b.y < .8 && !(o.act && o.act.type === 'skill' && rand() < .9)) { // can he get there before the next touch?
      const reach = Math.max(0, db - 1.35) / 6.4 + .13, next = swing ? Math.max(0, o.act.at - o.act.t) : gap < .55 ? .06 : (gap - .4) / Math.max(1.6, hyp(o.vx - b.vx, o.vz - b.vz) + .8) + .08; if (reach < next + sk * .1 - .05 || db < 1.5 && gap > .4 && rand() < .12 + sk * .1) { this.smother(p, b.x + b.vx * .14, b.z + b.vz * .14, Math.max(.16, reach - .06)); return true; } }
    let cover = 0; for (const q of T.players) if (!q.off && q.k && !(q.act && q.act.root)) { const rx = q.x - b.x, rz = q.z - b.z, s = -(rx * ux + rz * uz), e = Math.abs(rx * uz - rz * ux); if (s > .2 && s < near && e < 2 + s * .12 || hyp(rx, rz) < 1.3) cover++; }
    if (rush) { this.go(p, b.x + o.vx * .25, b.z + o.vz * .25, 1); p.sprint = true; p.face = yawOf(b.x - p.x, b.z - p.z); return true; }
    if (cover && near > 9 || Math.abs(b.z) > lx * 1.7 + 4) return false; // covered, or from a hopeless angle: hold the line
    const k = cl(near * (.36 + sk * .16), 1.6, Math.max(1.6, near - 2.8)), tx = gx + ux * k, tz = uz * k, D = hyp(tx - p.x, tz - p.z); p.face = yawOf(b.x - p.x, b.z - p.z); p.stance = 'gkset'; if (D < 2.4) p.setT = this.t; if (swing && o.kicking === 'shoot') { p.wx = p.vx * .6; p.wz = p.vz * .6; return true; } // set before the strike
    this.go(p, tx, tz, D > 2.2 ? 1 : .8); if (D > 3) { p.sprint = true; p.stance = 'idle'; } return true;
  },
  /** nothing to do yet: on the line between ball and goal, further out the further away the ball is, on his toes when it is close */
  station(p, gx, near) {
    const since = this.t - (p.sentT ?? -9), T = p.T, d = T.dir, o = this.owner, away = since < 6 && !this.shot && !(o && o.T !== T && near < 40) && (o ? o !== p : hyp(this.ball.vx, this.ball.vz) > 2 || near > 30) && this.phase === 'play'; // he has just played it away: no hurry. He watches it go, then walks back to where he will be needed, and if that is far he turns round for it
    if (away && since < 1.5) { p.wx = p.wz = 0; p.face = yawOf(this.ball.x - p.x, this.ball.z - p.z); return; } const end = away && !o && this.path.length ? this.path[this.path.length - 1] : this.ball, b = { x: cl(end.x, -HX, HX), z: cl(end.z, -HZ, HZ) }; if (away) near = Math.max(near, hyp(b.x - gx, b.z)); const bx = Math.max(.4, (b.x - gx) * d), sk = this.gkSkill(p), ang = Math.atan2(b.z, bx), flat = cl((Math.abs(ang) - .85) / .5, 0, 1); // 1: the ball is out by the corner flag
    const out = near < 36 ? lerp(cl(.9 + (near - 5) * .155, .9, 4.6) * (.72 + .4 * sk), 1.1, flat) : cl((near - 36) * .3 + 4.2, 4.2, 17) * (1 + p.mi.sweep * .3); let tx = Math.cos(ang) * out, tz = Math.sin(ang) * out + b.z * .015; tx = Math.max(.55, tx); tz = cl(tz, -GH + .3, GH - .3); if (flat > 0) tz = lerp(tz, Math.sign(b.z) * (GH - 1.1), flat * .6);
    if (near < 40 && !away) { const w = this.t * 2.3 + p.T.i * 2; tz += Math.sin(w) * .16; tx += Math.sin(w * .63) * .1; } const far = hyp(gx + d * tx - p.x, tz - p.z); this.go(p, gx + d * tx, tz, away ? .5 : near < 34 ? .85 : .55); if (away) { const s = hyp(p.wx, p.wz), v = Math.min(s, far > 5 ? p.wx * Math.sin(p.yaw) + p.wz * Math.cos(p.yaw) > s * .5 ? 2.6 : 1 : 1.5); /* turned round first, then the jog */ p.wx *= v / (s || 1); p.wz *= v / (s || 1); } if (!(away && far > 5)) p.face = yawOf(this.ball.x - p.x, this.ball.z - p.z); if (near < 34 && !away) p.stance = 'gkset';
  },

  // ------------------------------------------------------------ with the ball
  inHands(p, dt) {
    const T = p.T, d = T.dir; p.wx = p.wz = 0; p.over = null; if (p.act) { this.stepAct(p, dt); if (p.act || this.held !== p) { p.vx *= Math.max(0, 1 - dt * 9); p.vz *= Math.max(0, 1 - dt * 9); return; } } // finish the save and get up first
    p.stance = 'hold'; p.over = 'hold'; p.holding += dt; const c = this.boss(T, p), lx = d * -p.x, lim = HX - 1.2; p.face = yawOf(d, 0); if (lx > lim || Math.abs(p.z) > 18) { p.wx = lx > lim ? d * 1.8 : 0; p.wz = Math.abs(p.z) > 18 ? -Math.sign(p.z) * 1.8 : 0; } else if (p.holding < 1.4 && lx > HX - 9) p.wx = d * 1.9; // two or three steps out, never off the pitch
    if (c) { if (!this.isUser(p)) this.setActive(T, p); const i = c.state; if (hyp(i.x, i.z) > .3) { const nx = -(p.x + i.x * .6) * d, nz = Math.abs(p.z + i.z * .6); p.wx = nx > HX - 15.8 && nx < HX - .8 ? i.x * 2.4 : 0; p.wz = nz < 19 ? i.z * 2.4 : 0; p.face = yawOf(i.x, i.z); } if (i.release && p.holding > .4) { const r = i.release, q = r.to || r.at, dir = q ? this.dirTo(p, q) : hyp(i.x, i.z) > .3 ? [i.x, i.z] : [d, 0]; this.distribute(p, r.btn === 'lob' || r.btn === 'shoot' ? 'lob' : 'ground', dir, r.power, q ? r.to || this.meets(p, q.x, q.z, 2) : undefined); return; } if (p.holding < 7) return; }
    if (p.holding > p.holdT) { const s = this.bestPass(p, true), m = this.on(T).filter((q) => q.k); if (s && s.score > .25 + p.mi.long * .12 - p.mi.safe * .1 && s.type !== 'lob') this.distribute(p, 'ground', this.dirTo(p, s.to), .4, s.to); else { const f = m.filter((q) => q.fx > -.1), q = f[Math.floor(rand() * f.length)] || m[0]; if (q) this.distribute(p, 'lob', this.dirTo(p, q), .8, q); else this.distribute(p, 'ground', [d, 0], .5); /* alone on the training pitch: roll it back out */ } }
  },
  /** the ball at his feet: a human plays it like any other man; with nobody at the controls, or an opponent on top of him, he gets rid of it himself */
  atFeet(p, dt) {
    const T = p.T, S = this.seatOf(p), since = this.t - (p.gainT || 0), hot = this.closing(p); if (S && this.busy(S) && !(hot < .42 && !Object.keys(S.c.state.hold).length)) { this.user(p, dt); if (this.owner === p) { if (!p.act && p.x * T.dir < -HX + 6 && p.wx * T.dir < 0) { p.wx = 0; p.wz *= .35; } this.escort(p); } return; } // the thumb is still down from the back pass: he does not walk it over his own line
    if (since > (S ? hot < 1 ? .1 : 1.3 : .25)) { const P = this.bestPass(p, true), up = this.on(T).filter((q) => q.k && q.fx > -.1).sort((a, e) => this.oppNear(e) - this.oppNear(a))[0], safe = P && P.pr > .72 && P.type !== 'lob', q = safe ? P.to : up || P && P.to; if (q && hyp(this.ball.x - p.x, this.ball.z - p.z) < 1.3) { const dr = this.dirTo(this.ball, q); this.startKick(p, safe ? 'pass' : 'lob', .15, dr, () => this.pass(p, safe ? 'ground' : 'lob', dr, .6, { to: q })); return; } }
    this.carrier(p, dt); this.escort(p);
  },
  distribute(p, type, dir, pw, to) { // the ball leaves when foot or hands are there, then he finishes the movement before he goes anywhere
    const b = this.ball, lob = type === 'lob', at = lob ? .15 : .12; p.over = null; p.wx = p.wz = 0; this.noOffside = false; this.anim(p, lob ? 'shoot' : 'throwin', { start: lob ? this.contact('shoot') - at : .01, in: .05 });
    p.act = { type: 'kick', t: 0, at, dur: lob ? .7 : .6, yaw: yawOf(dir[0], dir[1]), fn: () => { if (this.held !== p) return; this.held = null; p.lock = .6; this.owner = null; b.place(p.x + dir[0] * .6, lob ? .5 : .35, p.z + dir[1] * .6); this.pass(p, lob ? 'lob' : 'ground', dir, lob ? Math.max(.6, pw) : pw, { to }); } };
  },
};
