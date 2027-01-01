// How players move and think without the ball: body, pace, pressing, marking, support and runs.
// Mixed into Match.prototype; no rendering or DOM code.
import { PITCH } from './physics.js';
const { hx: HX, hz: HZ } = PITCH, PI = Math.PI;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z), rand = Math.random;
const wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), yawOf = (x, z) => Math.atan2(x, z);

export const Brain = {
  // ------------------------------------------------------------ body
  /** velocity after dt: quick feet at low speed, momentum at a sprint. `al` = how well the body is lined up with the wanted direction */
  stepVel(p, vx, vz, wx, wz, dt, al = 1) {
    const s = hyp(vx, vz), ws = hyp(wx, wz), vm = this.vmax(p) * 1.04, ag = .86 + p.info.dri / 420; const g = lerp(.22, 1, cl((al + .2) / .9, 0, 1)); let dx = wx * g - vx, dz = wz * g - vz;
    if (s < .4) { const a = 10.5 * dt * ag, d = hyp(dx, dz); if (d > a) { dx *= a / d; dz *= a / d; } return [vx + dx, vz + dz]; }
    const ux = vx / s, uz = vz / s; let l = dx * ux + dz * uz, tx = dx - l * ux, tz = dz - l * uz; const up = (9.2 * Math.max(.05, 1 - s / vm) + 1.2) * dt * ag * (p.burst > this.t ? 1.4 : 1), dn = -(ws < .2 ? 9.5 : 13) * dt * ag; l = cl(l, dn, up); const t = hyp(tx, tz), lat = lerp(17, 11.5, cl((s - 4) / 4, 0, 1)) * dt * ag; if (t > lat) { tx *= lat / t; tz *= lat / t; }
    return [vx + l * ux + tx, vz + l * uz + tz];
  },
  /** legs and hips: a player runs where he faces; he only side-steps or back-pedals slowly while watching the ball */
  body(p, dt) {
    const ws = hyp(p.wx, p.wz), s = hyp(p.vx, p.vz), act = p.act && p.act.yaw !== undefined; let want = null, rate = 13, wy = ws > .3 ? yawOf(p.wx, p.wz) : s > .5 ? yawOf(p.vx, p.vz) : p.yaw, strafe = false;
    if (act) { want = p.act.yaw; rate = 15; strafe = true; }
    else if (p.face !== null && !p.act) {
      const off = Math.abs(wrap(wy - p.face)), jk = p.stance === 'jockey' || p.stance === 'gkset', back = p.k ? (jk ? 2.7 : 1.7) : 2.6, side = p.k ? (jk ? 3.9 : 2.5) : 4.6; let lim = off < .7 ? 99 : off < 1.9 ? lerp(side + 1, side, (off - .7) / 1.2) : lerp(side, back, cl((off - 1.9) / .8, 0, 1)); if (p.str) lim += .5; p.str = ws <= lim && s <= lim + .9; if (p.str) { want = p.face; rate = 10; strafe = true; }
    } else p.str = false;
    if (want === null && (ws > .3 || s > .5)) { // running: the chest follows the line of the run and leans into the turn
      const vy = s > .6 ? yawOf(p.vx, p.vz) : wy, dv = wrap(wy - vy), most = lerp(PI, .42, cl((s - 1.4) / 3.2, 0, 1)); want = Math.abs(dv) > 1.9 && s > 2.8 ? vy : wrap(vy + cl(dv, -most, most)); rate = lerp(15, 8, cl(s / 7, 0, 1));
    }
    if (want !== null) p.yaw = wrap(p.yaw + cl(wrap(want - p.yaw), -rate * dt, rate * dt));
    const al = strafe || ws < .3 ? 1 : Math.cos(wrap(wy - p.yaw)), v = this.stepVel(p, p.vx, p.vz, p.wx, p.wz, dt, s > 2.8 ? 1 : al);
    if (!strafe) { const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), f = v[0] * fx + v[1] * fz; if (f < 0) { const k = Math.min(1, 12 * dt); v[0] -= fx * f * k; v[1] -= fz * f * k; } } // never glide backwards
    p.vx = v[0]; p.vz = v[1];
  },
  /** unhurried running to a moving spot: no snapping between sprint and standstill. u: 0 stroll, 1 flat out */
  cruise(p, x, z, u, dt) {
    if (!(this.t - p.ct < .25)) { p.cx = x; p.cz = z; p.cs = hyp(p.vx, p.vz); p.ca = p.cs > .6 ? yawOf(p.vx, p.vz) : null; p.rest = false; } p.ct = this.t; const f = Math.min(1, dt * lerp(2.4, 10, u)); p.cx += (x - p.cx) * f; p.cz += (z - p.cz) * f;
    const dx = p.cx - p.x, dz = p.cz - p.z, d = hyp(dx, dz), top = this.vmax(p) * lerp(.46, 1, u); let v = Math.min(top, .8 + Math.max(0, d - .4) * lerp(.62, 2.1, u)); if (p.rest) { if (d > lerp(2.1, .9, u)) p.rest = false; else v = 0; } else if (d < .5) { p.rest = true; v = 0; }
    const want = d > .05 ? yawOf(dx, dz) : p.ca; if (p.ca === null || p.cs < .7) p.ca = want; let off = wrap(want - p.ca); const near = d < p.cs * .4 && p.cs > .5; // curve round to the new line rather than stop dead and turn
    if (!near) { const r = lerp(2.6, 11, u) * dt * (p.cs < 2 ? 2 : 1); p.ca = wrap(p.ca + cl(off, -r, r)); off = Math.abs(off); if (off > 1.1) v = Math.min(v, lerp(2.3, 3.4, u)); } p.cs += cl(v - p.cs, -lerp(3.2, 11, u) * dt, lerp(3.4, 10, u) * dt); if (p.cs < .25 && v === 0) p.cs = 0; p.wx = Math.sin(p.ca) * p.cs; p.wz = Math.cos(p.ca) * p.cs; return d;
  },
  /** see each other coming and step round, instead of running into one another */
  avoid() {
    const A = this._all || (this._all = this.teams[0].players.concat(this.teams[1].players)), o = this.owner; for (let i = 0; i < A.length; i++) { const a = A[i]; if (a.off) continue; for (let j = i + 1; j < A.length; j++) {
      const b = A[j]; if (b.off) continue; const rx = b.x - a.x, rz = b.z - a.z; if (Math.abs(rx) > 4 || Math.abs(rz) > 4 || a.T !== b.T && (a === o || b === o)) continue; const vx = b.vx - a.vx, vz = b.vz - a.vz, vv = vx * vx + vz * vz; if (vv < 1) continue; const t = -(rx * vx + rz * vz) / vv; if (t < 0 || t > .8) continue; const mx = rx + vx * t, mz = rz + vz * t, m = hyp(mx, mz); if (m > .85) continue;
      let nx, nz; if (m > .08) { nx = mx / m; nz = mz / m; } else { const l = Math.sqrt(vv); nx = -vz / l; nz = vx / l; } const f = 3.2 * (1 - m / .85) * (1 - t * .7); for (const [p, k] of [[a, -1], [b, 1]]) if (p !== o && !p.act && p.k && p !== this.target && !(this.isUser(p) && this.busy(this.seatOf(p)))) { p.wx += nx * f * k; p.wz += nz * f * k; }
    } }
  },
  look(p, max = 9) { const b = this.ball; if (hyp(p.wx, p.wz) < max) p.face = yawOf(b.x - p.x, b.z - p.z); },

  // ------------------------------------------------------------ team brain, 10 Hz
  think() {
    const b = this.ball, o = this.owner; this.direct(.1); if ((this.benchT = (this.benchT || 0) - .1) <= 0) { this.benchT = 2; this.manage(); } if (!this.live) this.ownT = null; else if (o && o.T !== this.ownT) { if (this.ownT) this.turnover(o.T, o); this.ownT = o.T; }
    for (const T of this.teams) {
      let att = !!(o ? o.T === T : this.target ? this.target.T === T : this.lastTouch && this.lastTouch.T === T); if (att !== T.att && T.att !== undefined && o && this.t - (o.gainT || 0) < .3) att = T.att; if (att !== T.att) { T.att = att; T.since = this.t; T.press = T.cover = null; } if (!att) this.readPlay(T, o); this.calcShape(T, att); T.rushT = Math.max(0, (T.rushT || 0) - .1);
      const all = this.ordered(T, 'press') > 0; if (all !== !!T.all) { T.all = all; T.press2 = all ? .3 : 0; }
      const L = this.on(T).filter((p) => p.k); for (const p of L) { p.it = o ? null : this.intercept(p); p.eta = o ? this.ttr(p, b.x + b.vx * .2, b.z + b.vz * .2) : p.it ? p.it.t : 9; if (p.run) { p.run.t -= .1; if (p.run.t <= 0) p.run = null; } } T.chasers = L.slice().sort((x, y) => x.eta - y.eta); T.ueta = 99; for (const S of T.seats) if (S.a && !S.a.off && S.a.k && this.busy(S)) T.ueta = Math.min(T.ueta, S.a.eta);
      if (att) { if (o && o.T === T) this.outlook(T, o); this.planAttack(T, L, o); } else this.planDefence(T, L, o);
      if (T.controller && this.live) this.autoSwitch(T, L, o, att);
    }
  },
  /** is the human steering right now? an untouched stick leaves the man to the AI, as mobile football games do */
  busy(S) { return this.t - (S.used ?? -9) < .45; },
  planDefence(T, L, o) {
    const b = this.ball, d = T.dir, c = o || (this.target && this.target.T !== T ? this.target : null), gx = -d * HX; const read = this.lv(T).read, hunt = this.t < T.gegen, swarm = hunt || this.t < T.swarm; for (const p of L) { p.mark = null; p.job = null; p.deny = 0; p.guard = null; } T.runT = .35; for (const p of L) if (p.run && p.run.hold) p.run = null;
    const fly = o ? cl((-o.vx * d - 3.6) / 2.6, 0, 1) : 0, ld = .35 + .55 * fly, cx = o ? b.x + o.vx * ld : c ? c.x : b.x, cz = o ? b.z + o.vz * ld : c ? c.z : b.z; T.fly = fly * cl((26 - (b.x * d - T.line)) / 14, 0, 1); T.flyz = o ? b.z + o.vz * .9 : 0;
    // one man goes to the ball, one covers behind him; both keep the job until somebody is clearly better placed
    const X = cx * d, stay = (p) => (p === T.lone || p === T.far || p.fx > .1 && p.mi.track < -.35) && p.x * d > X + 9, score = (p, cur) => this.ttr(p, cx, cz) + ((p.x - cx) * d > 1.5 ? .55 : 0) + (p.stun > 0 || p.act ? .5 : 0) + cl(hyp(p.hx - cx, p.hz - cz) - 7, 0, 20) * .04 + (/B$/.test(p.role) ? cl((X - T.line - (p.role === 'CB' ? 5 : 8) - p.mi.step * 2) * .16, 0, p.role === 'CB' ? 2.4 : 1.4) : 0) - p.mi.press * .3 - (p === cur ? .5 : 0), free = L.filter((p) => !(this.isUser(p) && this.busy(this.seatOf(p))) && !stay(p));
    let P = null, m = 1e9; for (const p of free) { const s = score(p, T.press); if (s < m) { m = s; P = p; } } T.mine = T.controller && !(T.press2 > 0) && T.seats.some((S) => S.a && !S.a.off && S.a.k && this.busy(S) && this.ttr(S.a, cx, cz) < m + (T.mine ? 1.1 : .8)); if (T.mine) P = null; T.press = P;
    const Q = hyp(gx - cx, cz) || 1, cv = T.mine ? 7.5 : 6.5, kx = cx + (gx - cx) / Q * cv, kz = cz + (-cz) / Q * (cv - 1); let C = null; m = 1e9; for (const p of free) { if (p === P) continue; const s = this.ttr(p, kx, kz) - (p === T.cover ? .5 : 0) + cl(hyp(p.hx - kx, p.hz - kz) - 5, 0, 20) * .06 + (p.role === 'CB' && Q > 34 ? 1 : 0); if (s < m) { m = s; C = p; } } T.cover = C;
    // everybody dangerous gets one goal-side defender; the pairs are sticky
    const M = this.on(this.opp(T)).filter((q) => q.k && q !== o).sort((x, y) => (hyp(gx - x.x, x.z)) - (hyp(gx - y.x, y.z))), used = new Set([P]); T.low = this.waits(T, o); if (Q > 26 && !T.low) used.add(C);
    for (const q of M.slice(0, 3 + Math.round(read * 5))) { let bp = null, bd = hyp(gx - q.x, q.z) < 26 ? 16 : 10; for (const p of L) { if (used.has(p) || stay(p)) continue; const e = hyp(p.hx - q.x, p.hz - q.z) * .8 + hyp(p.x - q.x, p.z - q.z) * .3 + (p.fx > .3 ? 5 : 0) - (p.last === q ? 2 : 0); if (e < bd) { bd = e; bp = p; } } if (bp) { used.add(bp); bp.mark = q; bp.last = q; // near the ball he stands in the passing lane, near his own goal behind his man
      const far = hyp(q.x - cx, q.z - cz), M2 = hyp(gx - q.x, q.z); bp.deny = M2 > 21 ? read * read * cl(1.05 - (far - 7) / 20, 0, 1) * [.25, .5, .75][this.pressing(T)] : 0; if (swarm && far < 17 && M2 > 15) bp.deny = Math.max(bp.deny, .85 * read); } }
  },
  /** how good is a spot to receive in: is the lane open, is there room, is it ahead */
  spot(T, c, x, z, self) {
    const d = T.dir; if (Math.abs(z) > HZ - 2.4 || Math.abs(x) > HX - 3) return -9; let nd = 7; for (const q of this.opp(T).players) if (!q.off) nd = Math.min(nd, hyp(q.x + q.vx * .3 - x, q.z + q.vz * .3 - z)); let md = 9; for (const q of T.players) if (!q.off && q !== self && q !== c) md = Math.min(md, hyp((q.job ? q.job.x : q.x) - x, (q.job ? q.job.z : q.z) - z));
    return this.lane(T, c.x, c.z, x, z, 15) * .95 + nd * .085 + cl((x - c.x) * d, -12, 14) * .014 - (md < 10 ? (10 - md) * .07 : 0) + this.value(T, x, z) * .5;
  },
  /** team shape in possession: each man off the ball gets a job, and keeps it until another man is clearly better placed */
  planAttack(T, L, o) {
    const lt = !o && this.lastTouch && this.lastTouch.T === T ? this.lastTouch : null, c = o && o.T === T ? o : this.target && this.target.T === T ? this.target : lt && !lt.off && lt.k && hyp(lt.x - this.ball.x, lt.z - this.ball.z) < 6 ? lt : T.chasers[0] && !o ? T.chasers[0] : null; if (!c || !this.live) { for (const p of L) p.job = null; return; } const d = T.dir, line = this.offLine(T), qx = d * cl(Math.min((c.x + c.vx * .7) * d, Math.max(c.x * d, line - 5)), -HX + 4, HX - 4), qz = cl(c.z + c.vz * .5, -HZ + 2, HZ - 2), X = qx * d, room = cl((line - X) / 24, 0, 1), s = Math.sign(c.z) || 1, W = HZ - 3.6, slots = [], S = T.sty, fast = this.t < T.counter; this.guard(T, L);
    const wide = Math.abs(c.z) > 15, flood = this.ordered(T, 'box') > 0, last = X > (flood ? 12 : 20) && (wide || X > (flood ? 24 : 30)), free = L.filter((p) => p !== c && !p.run && !(this.isUser(p) && this.busy(this.seatOf(p)))), add = (id, x, z, u, w, ok) => slots.push({ id, x: cl(x, -HX + 4, HX - 4), z: cl(z, -W, W), u, w, ok });
    const ahead = (x) => Math.min(x, line - .7), wing = (p) => Math.abs(p.fz) > .55, up = (p) => p.fx > -.12, mem = T.spots || (T.spots = {}), hold = this.anchor(T, L, c);
    if (last) { // ball near their box: attack the posts, the spot and the edge
      const deep = Math.max(X - .5, line - .6), px = (v) => Math.min(v, Math.max(deep, 0)); add('near', d * px(HX - 5.5), s * 3.2, 1, 5, up); add('far', d * px(HX - 7), -s * 6, 1, 4.6, up); add('spot', d * px(HX - 12), -s * .5, .95, 4, up); add('edge', d * Math.min(HX - 19, X + 4), wide ? s * 3 : -s * 11, .7, 3.4, (p) => p.fx < .4 && p.fx > -.6); if (T.controller && T.mental > 0 && wide || flood) add('late', d * px(HX - 15), -s * 9, 1, flood ? 3.6 : 3.35, (p) => p !== hold && p.fx > -.6 && p.role !== 'CB'); if (flood) add('late2', d * px(HX - 10), s * 7.5, 1, 3.5, (p) => p !== hold && p.fx > -.6 && p.role !== 'CB'); }
    else { // the forwards sit on the last line, in the gap between two defenders
      const O = this.on(this.opp(T)).filter((q) => q.k && q.x * d > line - 9), n = X > -22 ? 2 : 1; let used = null; for (let k = 0; k < n; k++) { let bz = 0, bs = -9; for (let z = -16; z <= 16; z += 4) { if (used !== null && Math.abs(z - used) < 11) continue; let g = 8; for (const q of O) g = Math.min(g, Math.abs(q.z - z)); const px = d * ahead(k ? Math.min(line - 1.5, X + 17) : Math.max(X + 11, line - 1.5)), v = g * .14 + this.lane(T, c.x, c.z, px, z, 16) * .55 - Math.abs(z - c.z * .45) * .035 + (mem['pin' + k] === z ? .35 : 0); if (v > bs) { bs = v; bz = z; } } used = mem['pin' + k] = bz; add('pin' + k, d * ahead(k ? Math.min(line - 1.5, X + 17) : Math.max(X + 11, line - 1.5)), bz, fast ? 1 : k ? .8 : .6, 2.9 - k * .5, (p) => p.fx > .12 && !(k === 0 && wing(p))); } }
    for (const sd of [-1, 1]) { // one man holds each touchline, always a few metres inside it
      const his = Math.abs(c.z) > 13 && Math.sign(c.z) === sd, ok = (p) => wing(p) && Math.sign(p.fz * d) === sd;
      if (!his) add('wide' + sd, d * ahead(X + (fast ? 17 : sd === s || Math.abs(c.z) < 6 ? 13 : 11)), sd * (sd === s || Math.abs(c.z) < 6 || T.crowd > .4 ? W - .6 : W - 6), fast ? 1 : .7, 2.4, (p) => ok(p) && p.fx > -.5);
      else if (X > -18 && c.fx > -.4) add('lap' + sd, d * ahead(X + 9), sd * (Math.abs(c.z) > W - 5 ? Math.max(6, Math.abs(c.z) - 11) : W), .97, 2.4 + S.cross * .5, (p) => ok(p) || Math.abs(p.fz) < .6 && p.fx > -.3); // round the outside, or inside if the winger hugs the line
      else add('wide' + sd, d * ahead(X + 13), sd * W, .8, 2.3, ok);
    }
    const taken = [], hot = o === c ? this.oppNear(c) < 3.4 : false, quick = hyp(c.vx, c.vz) > 4.6, R2 = quick ? [15, 19] : hot ? [8, 12] : [11, 15], R1 = hot ? [8, 12, 16, 21] : [11, 15, 19, 24]; for (let k = 0; k < 3; k++) { // 0 and 1: ahead of the ball, one on each side of him, so there is always a way forward; 2: the safe ball back
      let best = null; const old = mem['show' + k], test = (a, r) => { if (k < 2 && Math.cos(a) < Math.min(.36, room - .12) || k === 2 && Math.cos(a) > .2) return null; for (const t of taken) if (Math.abs(wrap(t - a)) < (k === 1 ? .95 : .8)) return null; const x = qx + d * Math.cos(a) * r, z = qz + Math.sin(a) * r; if (x * d > line - .5) return null; const v = this.spot(T, c, x, z, null) + (k === 1 ? Math.cos(a) * .16 : 0); return { a, r, x, z, v }; };
      for (let j = 0; j < 18; j++) for (const r of k === 2 ? R2 : S.keep > .8 && hot ? [8, 11, 14, 18] : R1) { const q = test(j * PI / 9, r); if (q && q.v > -5 && (!best || q.v > best.v)) best = q; } const keep = old && test(old.a, old.r); if (keep && best && keep.v > best.v - .24) best = keep; if (!best) continue; mem['show' + k] = { a: best.a, r: best.r }; taken.push(best.a); add('show' + k, best.x, best.z, [.9, .85, .5][k], [3.3, 3.1, 2.7][k], (p) => hyp(p.x - best.x, p.z - best.z) < 21 && (k < 2 ? p !== hold && p.fx > -.6 : p === hold || (p.role === 'CB' ? Math.cos(best.a) < -.5 : /B$/.test(p.role)) || !hold && p.fx > -.62)); }
    if (!last) { const sd = Math.abs(c.z) > 9 ? -s : mem.go || s; mem.go = sd; add('go', d * ahead(X + 8), cl(qz + sd * 13, -W, W), .95, 2.95, (p) => p !== hold && p.role !== 'CB' && p.fx > -.6 && p.fx < .4); } // a midfielder travels with the man on the ball, level with him and one pass to the side
    slots.sort((a, b) => b.w - a.w); const left = new Set(free), up2 = this.ordered(T, 'lap') && X > -26 ? this.lapper(T, free, c, s) : null; if (up2) { left.delete(up2); up2.job = { id: 'lap', x: d * Math.min(HX - 5, ahead(X + (last ? 9 : 13))), z: s * W, u: 1, w: 5 }; } for (const q of slots) { let bp = null, m = q.w > 3.3 ? 26 : 21; for (const p of left) { if (!q.ok(p)) continue; const e = hyp(p.x - q.x, p.z - q.z) + hyp(p.hx - q.x, p.hz - q.z) * .5 - (p.job && p.job.id === q.id ? 6 : 0) - this.fits(p, q.id); if (e < m) { m = e; bp = p; } } if (bp) { left.delete(bp); bp.job = this.suit(bp, q, c, d); } }
    if (!last && X > -16) for (const p of left) if (/^[LR]B$/.test(p.role) && p.fz * d * s > 0 && p.mi.up > -.35 && T.since < this.t - 1.6) { const w = L.find((q) => q.job && q.job.id[0] === 'w' && q.job.z * p.fz * d > 0); if (w && Math.abs(w.job.z) < W - 6) { p.job = { id: 'lap', x: d * ahead(X + 6 + p.mi.up * 4), z: s * W, u: .9, w: 2 }; left.delete(p); } } // the winger has come inside: the full-back has the whole flank
    for (const p of left) p.job = null; this.runs(T, L, c, o, line);
  },
  /** told to go round the outside: the full-back on the side of the ball, or whoever else is wide there when the full-back has the ball himself */
  lapper(T, L, c, s) { let q = null, m = 9; for (const p of L) { if (p.role === 'CB' || p.fz * T.dir * s < .4) continue; const v = (/B$/.test(p.role) ? 0 : 3) + Math.max(0, hyp(p.x - c.x, p.z - c.z) - 16) * .1; if (v < m) { m = v; q = p; } } return q; },
  /** how much a man likes a job, in metres of extra running he would do for it */
  fits(p, id) {
    const m = p.mi, k = id.slice(0, 3); return k === 'pin' ? m.run * 3 + m.box * 1.5 - Math.max(0, m.drop) * 5 : k === 'nea' || k === 'far' ? m.box * 5 + m.aer * 2 : k === 'spo' ? m.box * 3 + m.late * 4 : k === 'edg' ? m.shoot * 3 + m.late * 2 : id === 'show2' ? m.hold * 4 + m.drop * 2 : k === 'sho' ? m.drop * 4 + m.kill * 2 + m.roam * 2 - m.run * 2 : k === 'wid' ? m.wide * 3 : k === 'lap' ? m.up * 4 + m.cross * 2 : k === 'go' ? m.up * 2 + m.late * 3 + m.track - m.hold * 4 : 0;
  },
  /** the same job done his own way: an inside forward holds the width in the half space, a false nine comes off the last line */
  suit(p, q, c, d) {
    const m = p.mi, k = q.id[0]; if (k === 'w' && m.wide < 0) return { ...q, z: q.z * (1 + m.wide * .45) }; if (k === 'p' && m.drop > .3) return { ...q, x: q.x - d * m.drop * 7 }; if (k === 'w' && m.drop > .4) return { ...q, x: q.x - d * m.drop * 5 }; return q;
  },
  /** the opponent nearest to him */
  rival(p) { let q = null, m = 99; for (const e of this.opp(p.T).players) if (!e.off && e.k) { const l = hyp(e.x - p.x, e.z - p.z); if (l < m) { m = l; q = e; } } return q; },
  /** the midfielder who stays behind the ball while the rest go: the deepest one, and of two equals the one further from it */
  anchor(T, L, c) { let a = null, m = 9; for (const p of L) { if (p === c || /B$/.test(p.role) || p.fx > -.15) continue; const v = p.fx - p.mi.hold * .2 + p.mi.late * .1 - hyp(p.x - c.x, p.z - c.z) * .004 - (p === T.anc ? .06 : 0); if (v < m) { m = v; a = p; } } return T.anc = a; },
  /** while we attack, the centre backs keep an eye on whoever the other side has left up front */
  guard(T, L) { const d = T.dir, B = L.filter((p) => p.role === 'CB'), Q = this.on(this.opp(T)).filter((q) => q.k).sort((a, b) => a.x * d - b.x * d).slice(0, 2); for (const p of L) p.guard = null; for (const q of Q) { let bp = null, m = 24; for (const p of B) if (!p.guard) { const e = hyp(p.x - q.x, p.z - q.z); if (e < m) { m = e; bp = p; } } if (bp) bp.guard = q; } },
  /** who breaks in behind, and when: the man on the ball must be able to see and play the pass */
  runs(T, L, c, o, line) {
    if (!o || o.T !== T) return; const d = T.dir, X = o.x * d; T.runT -= .1; if (T.runT > 0 || X > line - 4 || HX - line < 9) return; const near = this.oppNear(o), sees = Math.cos(wrap(o.yaw - (d > 0 ? PI / 2 : -PI / 2))) > -.1; if (X < -34 || !sees || near < (T.controller ? .6 : 1.3)) { T.runT = .15; return; }
    const fast = this.t < T.counter, S = T.sty, going = L.filter((p) => p.run && p.run.hold); if (going.length >= (fast ? 3 : X > (T.controller ? -20 : -8) ? 2 : 1)) return; let best = null; for (const p of L) {
      if (p === o || p.run || p === T.anc || p.job && p.job.id[0] === 's' && p.job.id !== 'spot' && !fast && !(p.mi.late > .6 && X > 6) || this.isUser(p) && this.busy(this.seatOf(p)) || (T.roles[p.k] ?? 1) === 0 && p.fx < .3 || p.fx < -.35 && !(p.mi.up > .5 && X > -5) || (p.x - o.x) * d < -7 - Math.max(0, p.mi.late) * 8) continue; const D = hyp(p.x - o.x, p.z - o.z); if (D > 38 || D < 6) continue;
      for (const k of [-10, -5, 0, 5, 10]) { const z = p.z + k; if (Math.abs(z) > HZ - 5) continue; const x = d * Math.min(HX - 9, line + 9); let ot = 9; for (const q of this.opp(T).players) if (!q.off) ot = Math.min(ot, this.ttr(q, x, z) + (q.k ? 0 : .5)); const s = (ot - this.ttr(p, x, z)) * .5 + this.lane(T, o.x, o.z, x, z, 17) * .5 + p.fx * .35 + ((T.roles[p.k] ?? 1) - 1) * .3 + p.info.pace / 220 + p.mi.run * .3 + (X > 6 ? p.mi.late * .5 : 0) + (p.fx < -.35 ? p.mi.up * .3 : 0) + k * Math.sign(p.z) * p.mi.wide * .014 - Math.abs(k) * .012 - Math.abs(z) * .008 + rand() * .25 - (going.some((g) => Math.abs(g.run.z - z) < 11) ? .6 : 0); if (!best || s > best.s) best = { p, s, z }; }
    }
    if (best && best.s > (T.controller ? fast ? -.6 : 0 : .15)) { this.sendRun(best.p, best.z); T.runT = (.9 + rand() * .9) * (fast ? .35 : X > 6 ? .6 : 1) / S.runs / (T.controller ? 1 + this.help * .5 : lerp(.45, 1, this.level.read)); } else T.runT = .3;
  },
  sendRun(p, z) {
    const T = p.T, d = T.dir, line = this.offLine(T), x = d * Math.min(HX - 7, Math.max(line + 12, p.x * d + 12)); if (z === undefined) { let bs = -1; z = p.z * .8; for (const k of [-9, -4, 0, 4, 9]) { const q = cl(p.z * .8 + k, -HZ + 5, HZ - 5); let n = 9; for (const e of this.opp(T).players) if (!e.off && e.k) n = Math.min(n, hyp(e.x - d * Math.min(HX - 8, line + 8), e.z - q)); const s = n - Math.abs(k) * .25; if (s > bs) { bs = s; z = q; } } }
    p.run = { x, z: cl(z, -HZ + 5, HZ - 5), t: 2.6, hold: true }; p.job = null; if (!p.act && !this.isUser(p) && rand() < .4) this.anim(p, 'h_call', { right: true, in: .2, out: .35, w: .9 }); // an arm up: play it now
  },

  // ------------------------------------------------------------ individuals without the ball
  offball(p, dt) {
    const T = p.T, d = T.dir, b = this.ball, o = this.owner, L = this.lv(T), chase = T.chasers.indexOf(p); if (T.blink > this.t && !o && p.bx !== undefined) { p.wx = p.bx; p.wz = p.bz; return; } // it has just gone past them
    if (this.held) { const mine = this.held.T === T; this.cruise(p, p.hx, p.hz, mine ? .45 : .55, dt); if (hyp(p.wx, p.wz) < 2) this.look(p); return; }
    if (!o) {
      const it = p.it, mate = this.target && this.target.T === T, me = this.target === p; if (it && (me || (chase === 0 && !(mate && this.target.eta < p.eta + .5)) || (chase === 1 && !mate && !T.att && -b.x * d > 24 && p.eta < T.chasers[0].eta + .3))) {
        if (!me && T.ueta < p.eta + .35) { /* the human is on it */ } else {
          if (b.y > 1.2 && this.aerial(p, hyp(d * HX - p.x, p.z) < 14 && Math.abs(p.z) < 10)) return; if (me) { const s = hyp(p.vx, p.vz), k = s > 3 ? 1 : 0; if (this.receive(p, k ? p.vx : d * 2, k ? p.vz : 0, dt)) return; } const D = hyp(it.x - p.x, it.z - p.z), v = Math.min(1, (D / Math.max(.1, it.t) * 1.15 + .8) / this.vmax(p)); if (!me && it.t < .5 && b.y < .8 && hyp(b.x - p.x, b.z - p.z) < 3) { this.pounce(p); return; } this.go(p, it.x, it.z, me && T.att ? Math.max(v, .55) : 1); p.sprint = v > .85; if (D < 1.6) this.look(p, 3.4); return; }
      } if (b.y > 1.3 && this.shotNear(p) && this.aerial(p, T.att)) return;
    }
    if (!T.att) return this.defend(p, o, L, dt); this.support(p, o, dt);
  },
  defend(p, o, L, dt) {
    const T = p.T, d = T.dir, b = this.ball, gx = -d * HX, c = o || (this.target && this.target.T !== T ? this.target : null), at = o ? b : c || b, E = hyp(gx - at.x, at.z) || 1;
    if (o && o.T !== T && this.hounds(p)) return this.engage(p, o, o, false, L, dt);
    if (p === T.press && c && T.low && !(T.press2 > 0)) { // too far from home: stay between him and the way forward, let him have the ball
      if (o && !this.held && this.phase === 'play') { T.idle = hyp(o.vx, o.vz) < 1.4 ? (T.idle || 0) + dt : Math.max(0, (T.idle || 0) - dt * 2); if (T.idle > .7) T.step = this.t + 1.6; if (this.t < (T.step || 0)) return this.engage(p, o, c, false, L, dt); } // unless he just stands there: then one man steps out to him, the rest keep their shape
      const k = cl(6.4 - (o ? this.t - (o.gainT || 0) : 0) * .4, 4.4, 6.4), s = Math.sign(p.z - at.z) || 1; this.cruise(p, at.x + (gx - at.x) / E * k + c.vx * .3, at.z - at.z / E * k * .7 + s * .8 + c.vz * .3, .62, dt); this.look(p, 4); return; }
    if (p === T.press && c) {
      const human = T.controller && T.ueta < p.eta + .5, call = T.press2 > 0; if (!human || call || E < 22 || this.t < T.gegen) return this.engage(p, o, c, human && !call && E > 16, L, dt);
      return this.cruise(p, at.x + (gx - at.x) / E * 4.5, at.z - at.z / E * 4, .8, dt), this.look(p, 3);
    }
    if (p === T.cover && c && o && this.t < Math.max(T.swarm, T.gegen)) { // second man in: shut the nearest way out while the first one tackles
      let q = null, qd = 15; for (const e of o.T.players) if (!e.off && e.k && e !== o) { const l = hyp(e.x - o.x, e.z - o.z); if (l < qd) { qd = l; q = e; } } const ax = q ? (q.x - o.x) / qd : (gx - at.x) / E, az = q ? (q.z - o.z) / qd : -at.z / E, k = 2.1, hx = at.x + o.vx * .3 + ax * k + (gx - at.x) / E * 1.1, hz = at.z + o.vz * .3 + az * k - at.z / E * 1.1; this.go(p, hx, hz, 1); p.sprint = hyp(hx - p.x, hz - p.z) > 4; this.look(p, 5); if (hyp(b.x - p.x, b.z - p.z) < 1.2 && hyp(b.x - o.x, b.z - o.z) > .7 && p.cool <= 0 && rand() < dt * 5 * L.tackle && !p.yellow) this.tackle(p, false); return; }
    if (p === T.cover && c && !T.low) { const k = E < 26 ? 4 : 6.5, side = Math.sign(p.z - at.z) || 1; this.cruise(p, at.x + (gx - at.x) / E * k, at.z - at.z / E * k * .85 + side * (this.pressing(T) === 2 ? 1 : 1.8), E < 32 ? .95 : .75, dt); this.look(p, 3); return; }
    let x = p.hx, z = p.hz, u = .34; const m = p.mark; if (m) { // stand between him and the goal, closer the nearer he is to it
      const mi = p.mi, lx = m.x + m.vx * .4, lz = m.z + m.vz * .4, mx = gx - lx, mz = -lz, M = hyp(mx, mz) || 1, goes = m.vx * -d > 4.2 && (m.x - p.x) * -d > -5; let w = cl(1.05 - (M - 16) / 26, .12, .94) * (M > 20 ? lerp(.45, 1, L.read) : 1); if (goes) w = Math.max(w, M > 24 ? lerp(.25, .8, L.read) : .8); const ease = cl(1.15 - this.level.tackle, 0, .7), gap = Math.max(.7, (T.controller ? (M < 24 ? 1.3 : 2.2) : M < 24 ? 1.1 + ease * 1.3 : 2 + ease * 3.5) + cl((this.vmax(m) - this.vmax(p)) * .45, -.3, .9) - mi.bite * .2); if (p.role === 'CB' && M > 20) w = cl(w + mi.step * .12, .08, .97); x = lerp(x, lx + mx / M * gap, w); z = lerp(z, lz + mz / M * gap, w); if (goes || M < 24) u = .95; else u = .45 + w * .3; if (p.deny > .05) { const l = hyp(at.x - m.x, at.z - m.z) || 1, nx = lx + (at.x - m.x) / l * 1.9 + mx / M * .7, nz = lz + (at.z - m.z) / l * 1.9 + mz / M * .7; x = lerp(x, nx, p.deny); z = lerp(z, nz, p.deny); u = Math.max(u, .4 + p.deny * .5); }
      if (/B$/.test(p.role) && M > 21) { const slack = (1 - L.read) * 1.3, up = (p.role === 'CB' ? 1.4 + mi.step * 1.2 : 2.6) + slack; if (x * d > T.line + up) x = (T.line + up) * d; if (!goes && x * d < T.line - .6 - slack) x = (T.line - .6 - slack) * d; } }
    if (T.fly > .1 && /B$/.test(p.role)) { const q = T.flyz - z, l = Math.abs(q); if (l > 2.6 && l < 19) z += Math.sign(q) * Math.min(l - 2.6, 5) * .75 * T.fly * (E < 30 && m && hyp(m.x - p.x, m.z - p.z) < 5 ? .4 : 1); } // the back line closes up in front of him and leaves him the outside
    if (m && E > 20) { // away from his own box he never leaves his zone for more than a few steps
      const ex = x - p.hx, ez = z - p.hz, e = hyp(ex, ez), far = m.vx * -d > 4.2 && (m.x - p.x) * -d > -5 && /B$/.test(p.role) ? 14 : p.role === 'CB' ? 4.5 + p.mi.step * 2.2 : 6; if (e > far) { x = p.hx + ex / e * far; z = p.hz + ez / e * far; } }
    if (/B$/.test(p.role) && E > 24 && Math.abs(x - p.x) > 1.3) u = Math.max(u, lerp(.4, .66, L.read)); // the back line stays level unless somebody is running in behind
    const dd = hyp(x - p.x, z - p.z); const his = !!T.controller, late = (p.x - x) * d; if (dd > 4) u = Math.max(u, his ? .8 : .62); if (dd > (his ? 6 : 10) || E < 30 && dd > 2) u = Math.max(u, .95); if (late > (his ? 3 : 2.5 + 2 * (1 - L.read))) u = 1; else if (late > 1.2 && /B$/.test(p.role)) u = Math.max(u, .8); if (p.mi.track < -.3 && p.fx > -.25 && u > .78 && E > 24) u = .78; if (!his && p.fx > -.12 && !/B$/.test(p.role) && E > 15) u = Math.min(u, lerp(.42, 1, cl(L.read * 1.35, 0, 1))); /* the easier the opposition, the later their midfield is back */ p.sprint = u > .9 && dd > (his ? 4 : 6); this.cruise(p, x, z, u, dt); this.look(p, 3);
  },
  /** close the ball carrier down, square up to him, then put a foot in */
  engage(p, o, c, soft, L, dt) {
    const T = p.T, d = T.dir, b = this.ball, gx = -d * HX, bx = o ? b.x : c.x, bz = o ? b.z : c.z, E = hyp(gx - bx, bz) || 1, ex = (gx - bx) / E, ez = -bz / E, D = hyp(b.x - p.x, b.z - p.z), dc = hyp(bx - p.x, bz - p.z), box = E < 22, cs = hyp(c.vx, c.vz);
    if (dc > 4.2 || !o) { const lead = Math.min(.9, dc / 9), k = o ? Math.min(2.2, dc * .22) : 1.1, tx = bx + c.vx * lead + ex * k, tz = bz + c.vz * lead + ez * k, D2 = hyp(tx - p.x, tz - p.z); if (o) this.go(p, tx, tz, 1); else this.cruise(p, tx, tz, .95, dt); p.sprint = D2 > 5; p.eng = 0; if (D2 < 2) this.look(p, 3.4); return; }
    if (dc < 1.8 && !soft) p.grip = this.t; const mine = this.isUser(p); p.eng = (p.eng || 0) + dt; p.dec -= dt; const loose = hyp(b.x - o.x, b.z - o.z), aid = mine ? this.help : 0, wait = mine ? lerp(.08, .32, cl((cs - 2) / 5, 0, 1)) * (1 - .65 * aid) : (soft ? 1.5 : T.controller ? .35 + L.react * 2.1 : .55 + L.react * 2.2) * [1.25, 1, .8][this.pressing(T)] * (box ? .55 : 1) * (T.mental === 2 ? .85 : 1) * (this.t < T.gegen ? .5 : this.t < T.swarm ? .7 : 1) * (1 + .3 * this.ease(T)) * (1 - p.mi.bite * .3), go = p.eng > wait || loose > .85 || box && this.t - (o.gainT || 0) > .5; const meet = !soft && cs > 5 && (p.x - bx) * ex + (p.z - bz) * ez > .4 && D < 2.6; /* he is running straight into him with the ball a yard ahead of his feet */ if ((go || meet) && !p.sure) { p.sure = true; } if (!go && !meet) p.sure = false; if (meet) p.dec = Math.min(p.dec, .05 + L.react * .22);
    const sx = b.x - p.x, sz = b.z - p.z, sl = D || 1, al = cl(((o.x - p.x) * sx + (o.z - p.z) * sz) / sl, 0, sl), hx = p.x + sx / sl * al - o.x, hz = p.z + sz / sl * al - o.z, clear = al > sl - .12 || hyp(hx, hz) > .36; // is his body between me and the ball?
    const front = (p.x - bx) * ex + (p.z - bz) * ez, past = front < -.2, still = mine || p.sure || past ? 0 : cl((2.6 - cs) / 1.2, 0, 1); let gap = p.sure ? .15 : mine ? Math.min(lerp(.5, 1.5, cl(cs / 7, 0, 1)), Math.max(.3, front)) /* he never steps back from a man he is closing down */ : (soft ? 2.1 : lerp(1.25, 2.0, cl(cs / 7, 0, 1))) + cl((this.vmax(c) - this.vmax(p)) * .4, -.2, .7) - p.mi.bite * .15, gx1 = ex, gz1 = ez;
    if (still) { const w = Math.sin(this.t * 2.5 + p.k * 1.7) * .75 * still, cw = Math.cos(w), sw = Math.sin(w); gap = lerp(gap, soft ? 1.4 : .34, still * cl((p.eng - .1) / .9, 0, 1)); gx1 = ex * cw - ez * sw; gz1 = ex * sw + ez * cw; } // the man on the ball is standing there: do not stare at him. Come close, shuffle from side to side, get an arm on him
    const lead = p.sure ? .14 : .28, tx = b.x + o.vx * lead + gx1 * (past ? 1.8 : gap), tz = b.z + o.vz * lead + gz1 * (past ? 1.8 : gap), D2 = hyp(tx - p.x, tz - p.z), v = Math.min(1, (cs * .92 + (p.sure ? 2.6 : .7) + D2 * 2) / this.vmax(p)); this.go(p, tx, tz, v); if ((p.sure || still > .5) && !clear && D < 2.2) { const side = p.orb && this.t - p.orbT < .8 ? p.orb : Math.sign((p.x - o.x) * sz - (p.z - o.z) * sx) || 1; p.orb = side; p.orbT = this.t; const rx = p.x - o.x, rz = p.z - o.z, r = hyp(rx, rz) || 1, out = (.95 - r) * 3; const sp = p.sure ? 3.4 : 1.9; p.wx = o.vx + (-rz / r * -side) * sp + rx / r * out; p.wz = o.vz + (rx / r * -side) * sp + rz / r * out; } else if (D2 < .35 && !p.sure) { p.wx = c.vx * .8; p.wz = c.vz * .8; } p.stance = 'jockey'; p.sprint = v > .92 && cs > 5; this.look(p, 9);
    if (p.dec <= 0 && !p.act && p.cool <= 0) {
      if (D < 1.3 + .3 * aid && p.sure && clear) { p.dec = mine ? .1 : .35 + L.react * .7 + rand() * .2; if (!mine) { p.eng = wait * .4; p.sure = false; } /* a human who keeps the button down stays on his man and goes again */ if (!(p.yellow && rand() < .4)) this.tackle(p, false); }
      else if (!T.controller /* a human's men never go to ground unless he presses the slide button */ && !box && !soft && D > 1.7 && D < 2.8 && cs > 5.5 && (past || loose > 1.1) && rand() < .02 * L.tackle * (1 + p.mi.bite) && !p.yellow) { p.dec = 1; this.tackle(p, true); }
    }
  },
  /** offer the man on the ball an angle, hold width, stay onside, or go in behind */
  support(p, o, dt) {
    const T = p.T, d = T.dir, b = this.ball, line = this.offLine(T); if (p.run) { let x = p.run.x, z = p.run.z; if (p.run.hold) { const left = line - .5 - p.x * d; if (left < 6) { // bend the run along the last defender until the pass comes
      const sd = p.run.sd || (p.run.sd = Math.abs(p.run.z - p.z) > 1.5 ? Math.sign(p.run.z - p.z) : p.z > 0 ? -1 : 1); if (Math.abs(p.z) > HZ - 6 && p.z * sd > 0) p.run.sd = -sd; const vm = this.vmax(p), f = d * cl(left * 1.3, -4.5, vm * .9), l = Math.min(vm * .62, 4.6) * cl(1.5 - left / 6, .3, 1); p.wx += (f - p.wx) * .15; p.wz += (sd * l - p.wz) * .15; p.sprint = true; return; } } this.go(p, x, z, 1); p.sprint = true; return; }
    const J = p.job; if (o && o !== p && !(J && J.id[0] === 'l')) { const rx = p.x - o.x - o.vx * .3, rz = p.z - o.z - o.vz * .3, r = hyp(rx, rz); if (r < 7.5 && p.hx !== undefined) { const k = 1 / (r || 1), hx = p.hx - p.x, hz = p.hz - p.z, h = hyp(hx, hz) || 1; let nx = rx * k + hx / h * .6, nz = rz * k + hz / h * .6; const n = hyp(nx, nz) || 1; this.cruise(p, p.x + nx / n * 5, p.z + nz / n * 5, .85, dt); this.look(p, 2); return; } }
    if (J) { let x = J.x, z = J.z; const dd = hyp(x - p.x, z - p.z); let u = J.u; if (dd > 2.5 && J.id[0] === 's' && J.id !== 'spot') { let m = 9; for (const q of this.opp(T).players) if (!q.off) m = Math.min(m, hyp(q.x - p.x, q.z - p.z)); if (m < 2.4) u = 1; } const go = o && o.T === T && x * d > o.x * d && (o.vx * d > 4.5 || (J.id === 'show0' || J.id === 'show1' || J.id === 'go') && dd > 4); const join = T.controller && o && o.T === T && o.x * d > -6 && x * d > o.x * d - 4 && dd > 4.5; if (dd > 9 || go || join) u = Math.max(u, go || join ? 1 : .85); else if (dd < 3 && u < .9) u = Math.min(u, .5); if (p.x * d > line && x * d < p.x * d) u = Math.max(u, .75); p.sprint = u > .9 && dd > 5; this.cruise(p, x, z, u, dt); this.trail(p, o); this.look(p, dd < 5 ? 2.6 : 1.7); return; }
    let x = p.hx, z = p.hz; if (x * d > line - .4 && p.fx > 0) x = d * (line - .5); if (p.guard) { const q = p.guard; x = d * Math.min(x * d, q.x * d - 2); z = lerp(z, q.z, .6); } const dd = hyp(x - p.x, z - p.z); this.cruise(p, x, z, dd > 13 ? .9 : dd > 6 ? .62 : .36, dt); this.trail(p, o); this.look(p, 1.8);
  },
  /** nobody runs after his own man on the ball: from behind or from the side a mate keeps his distance and lets him go, unless he is on his way past him */
  trail(p, o) {
    if (!o || o === p || o.T !== p.T || p.job && /^(lap|go)/.test(p.job.id)) return; const rx = o.x - p.x, rz = o.z - p.z, r = hyp(rx, rz) || 1; if (r > 16 || (p.x - o.x) * p.T.dir > 5) return; const to = (p.wx * rx + p.wz * rz) / r, most = Math.max(0, r - 9) * .5; if (to > most) { const k = to - most; p.wx -= rx / r * k; p.wz -= rz / r * k; p.sprint = false; }
  },
  /** nobody runs off the pitch: outward speed is limited to what he can still stop from. Only a ball rolling out may pull a man to the very line */
  keepIn(p) {
    if (this.phase === 'restart' && this.rs && this.rs.taker === p) return; const own = this.owner === p, me = own || this.target === p, usr = this.isUser(p) && this.busy(this.seatOf(p)), mz = HZ - (me ? .55 : usr ? .2 : 1.3), mx = HX - (p.k ? me ? .5 : usr ? .2 : 1.2 : -1.4);
    if (own && usr) { // running down the line: keep man and ball on the pitch, unless he steers straight out
      const s = hyp(p.wx, p.wz), room = HZ - 1.3 - Math.abs(p.z), sg = Math.sign(p.z), m = room > 0 ? room * 1.1 : -1.4; if (p.wz * sg > m && Math.abs(p.wz) < s * .8 && room < 5) { p.wz = sg * m; p.wx = Math.sign(p.wx || 1) * Math.sqrt(Math.max(0, s * s - m * m)); } return; }
    const oz = p.wz * Math.sign(p.z), room = mz - Math.abs(p.z), ox = p.wx * Math.sign(p.x), rx = mx - Math.abs(p.x); if (room < 5) { const m = room > 0 ? Math.sqrt(13 * room) : -1.8; if (oz > m) p.wz = Math.sign(p.z) * m; } if (rx < 5) { const m = rx > 0 ? Math.sqrt(13 * rx) : -1.8; if (ox > m) p.wx = Math.sign(p.x) * m; }
  },
  /** throw-ins and goal kicks: nobody stands like a statue while the taker gets ready */
  waiting(p, r, dt) { const b = this.ball, mine = p.T.i === r.team; let x = p.hx, z = p.hz; if (!p.w0 || p.w0.r !== r) p.w0 = { r, x: p.x, z: p.z, a: rand() * 6 }; x = p.w0.x + Math.cos(p.w0.a + r.t * (mine ? .9 : .6)) * (mine ? 1.6 : 1); z = p.w0.z + Math.sin(p.w0.a + r.t * (mine ? .9 : .6)) * (mine ? 1.6 : 1); const D = hyp(x - b.x, z - b.z), m = mine ? 3 : r.type === 'throw' ? 2.4 : 9.2; if (D < m) { x = b.x + (x - b.x) / (D || 1) * m; z = b.z + (z - b.z) / (D || 1) * m; } this.cruise(p, x, z, .4, dt); this.look(p, 2.4); },
};
