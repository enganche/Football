// Play by hand, the way FIFA 14 on phones did it: hold and drag to run, tap to pass, swipe to shoot.
// The first half reads a gesture that has already been turned into places on the pitch; the second half, mixed into Match.prototype, plays the ball
// to exactly the man, the spot or the part of the goal that was meant. No DOM and no camera here: flow.js does the drawing and the fingers.
import { R, PITCH, groundPass } from './physics.js';
const { hx: HX, hz: HZ, goalHalf: GH } = PITCH;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = (x, y) => Math.sqrt(x * x + y * y), rand = Math.random, gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.22;

/** speed of a swipe in points a second -> power. A calm flick of the thumb is a firm shot, only a real lash fills the bar */
export const swipePower = (v) => cl(.34 + .24 * Math.log2(Math.max(1, v) / 700), .22, 1);
/** who the gestures work for right now: 'set' his dead ball, 'att' his side has it, 'def' it has to be won, '' nothing to do */
export function stance(m, T, a) {
  const r = m.phase === 'restart' && m.rs; if (r) return r.team === T.i && !r.go && r.taker === a && r.type !== 'penalty' ? 'set' : ''; if (m.phase !== 'play' || m.pens || !a) return '';
  if (m.owner) return m.owner.T === T ? 'att' : 'def'; if (m.target) return m.target.T === T ? 'att' : 'def'; return Math.hypot(T.dir * HX - m.ball.x, m.ball.z) < 27 || m.ball.y > 1.2 ? 'att' : 'loose';
}
const near = (T, a, x, z, r) => { let q = null, m = r; for (const p of T.players) { if (p.off || p === a) continue; const d = hyp(p.x - x, p.z - z); if (d < m) { m = d; q = p; } } return q; };

/** a tap. hit: the man under the finger, or null; at: the grass under it. Answers with one order: {rel} a kick, {press}, {pick}, {skill}, {call}; `say` names it */
export function tapped(m, T, a, hit, at) {
  const s = stance(m, T, a), r = m.rs, b = m.ball, mine = hit && hit.T === T; if (!s) return null;
  if (s === 'set' && r.type === 'kickoff') { const to = mine && hit !== a ? hit : r.mate; return { rel: { btn: 'pass', power: .2, to }, mark: to, say: 'Chuyền' }; }
  if (s === 'set' || s === 'att') {
    if (T.lock && m.owner && m.owner !== a) return m.owner.T === T ? { call: 1, say: 'Gọi bóng' } : null; if (hit === a && m.owner === a && s === 'att') return { skill: 1, say: 'Kỹ thuật' };
    const to = mine && hit !== a ? hit : near(T, a, at.x, at.z, 3); if (to) return { rel: { btn: 'pass', power: .3, to }, mark: to, say: 'Chuyền' }; if (hyp(at.x - b.x, at.z - b.z) < 3) return null;
    return { rel: { btn: 'through', power: .3, at }, at, say: m.held ? 'Ném bóng' : 'Chọc khe' };
  }
  const o = m.owner; if (mine && hit !== a && hit.k && !T.lock) return { pick: hit, mark: hit, say: 'Đổi người' }; if (hit && hit === o || o && hyp(at.x - o.x, at.z - o.z) < 3.2 || !o && hyp(at.x - b.x, at.z - b.z) < 3.2) return { press: 1, say: 'Áp sát' };
  return T.lock ? null : { pick: null, say: 'Đổi người' };
}

/** a swipe from A to B on the grass. o: {v: points a second, bend: -1 .. 1, goal: [z, y] where its end lies on the goal seen from behind the ball} */
export function swiped(m, T, a, A, B, o) {
  const s = stance(m, T, a), b = m.ball, d = T.dir, r = m.rs; if (!s) return null; let ux = B.x - A.x, uz = B.z - A.z; const L = hyp(ux, uz) || 1; ux /= L; uz /= L;
  if (s === 'def' || s === 'loose') { const dx = b.x - a.x, dz = b.z - a.z, D = hyp(dx, dz) || 1; return D < 4.6 && !m.held && (dx * ux + dz * uz) / D > .25 ? { slide: 1, dir: [ux, uz], say: 'Xoạc' } : { dash: [ux, uz], say: 'Chạy nhanh' }; }
  if (T.lock && m.owner && m.owner !== a) return { call: 1, say: 'Gọi bóng' }; const power = swipePower(o.v), kick = s === 'set' ? r.type : ''; if (kick === 'kickoff') return tapped(m, T, a, null, B);
  if (!m.held && kick !== 'throw' && kick !== 'goalkick' && kick !== 'corner') {
    if (o.goal) { if (Math.abs(o.goal[0]) < GH + 3.4 && o.goal[1] < 4.6) return { rel: { btn: 'shoot', power, aim: o.goal[0] / GH, lift: cl(o.goal[1], .25, 2.5), bend: o.bend }, shot: 1, say: 'Sút' }; }
    else { // the line he drew, run on to the goal line; or the same way from the ball, when he began somewhere else
      const f = ux * d, D = hyp(d * HX - b.x, b.z), on = (x, z) => z + uz / f * (HX - x * d), c = f > .12 ? [on(A.x, A.z), on(b.x, b.z)].sort((p, q) => Math.abs(p) - Math.abs(q))[0] : 99; if (D < 40 && Math.abs(c) < GH + 2 + D * .11) return { rel: { btn: 'shoot', power, aim: c / GH, bend: o.bend }, shot: 1, say: 'Sút' };
    }
  }
  const at = { x: cl(B.x, -HX + 2, HX - 2), z: cl(B.z, -HZ + 1.5, HZ - 1.5) }, to = near(T, a, at.x, at.z, 4.5), box = Math.abs(b.z) > 13 && Math.abs(d * HX - b.x) < 30 && Math.abs(d * HX - at.x) < 19 && Math.abs(at.z) < 19;
  return { rel: { btn: 'lob', power: cl(hyp(at.x - b.x, at.z - b.z) / 55, .1, 1), ...(box || !to ? { at } : { to }) }, at, mark: box ? null : to, say: box ? 'Tạt' : kick === 'throw' ? 'Ném xa' : 'Bóng bổng' };
}

export const Finger = {
  /** was this kick drawn on the pitch rather than made with a button? */
  drawn(r) { return !!(r && (r.to || r.at || r.aim !== undefined)); },
  /** where on the goal the line ends, in halves of the goal. The help brings a near miss inside and finds the open side when he aimed at the middle */
  drawnAim(p, at) { const h = p.T.controller ? this.help : 0; if (!h) return cl(at, -1.5, 1.5); const w = cl(at, -1, 1); let c = this.openCorner(p, w * 1.2); if (Math.abs(w) > .3 && c * w < 0) c = -c; return lerp(w, c, .3 + .5 * h); },
  /** what the stick would have said, for a header or a volley from a drawn kick that was waiting for the ball */
  meant(p, i, r) { if (!this.drawn(r)) return i; const d = this.dirTo(p, r.to || r.at || { x: p.T.dir * HX, z: r.aim * GH }); return { ...i, x: d[0], z: d[1], aim: r.aim, to: r.to || null }; },
  /** power for a ball out wide so that it drops where the line ended */
  crossPower(z) { return cl(.42 - Math.sign(this.ball.z || 1) * z / 15, .05, 1); },
  boxed(T, at) { const gx = T.dir * HX, b = this.ball; return !!at && Math.abs(b.z) > 13 && Math.abs(gx - b.x) < 30 && Math.abs(gx - at.x) < 19 && Math.abs(at.z) < 19; },
  userDrawn(p, r) {
    const T = p.T, b = this.ball; if (r.btn === 'shoot') {
      const aim = this.drawnAim(p, r.aim), pow = this.shotPower(p, r.power), curl = Math.abs(r.bend || 0) > .25, d = this.dirTo(b, { x: T.dir * HX, z: aim * GH }); this.startKick(p, 'shoot', .2, d, () => this.shoot(p, aim, pow, this.t - (p.low ?? -9) < .5 ? 'low' : curl ? 'finesse' : 'normal', { bend: r.bend }), curl ? 'curl' : 'shoot'); return;
    }
    const lob = r.btn === 'lob', at = r.to ? { x: r.to.x + r.to.vx * .5, z: r.to.z + r.to.vz * .5 } : r.at, d = this.dirTo(b, at), type = lob ? 'lob' : r.to ? 'ground' : 'through', box = lob && this.boxed(T, r.at);
    this.startKick(p, lob ? 'lob' : 'pass', lob ? .17 : .11, d, () => { this.assist = p; if (box) this.pass(p, 'lob', d, this.crossPower(r.at.z)); else this.pass(p, type, d, r.power, r.to ? { to: r.to } : { at: r.at }); });
  },
  /** the same at a dead ball. fire: how updateRestart sends the taker to the ball */
  setDrawn(r, rel, fire) {
    const b = this.ball, T = this.teams[r.team], thr = r.type === 'throw'; let at = rel.at || rel.to; if (r.type === 'kickoff') at = rel.to = rel.to || r.mate || this.nearest(T, 0, 0, r.taker); if (rel.btn === 'shoot') at = { x: T.dir * HX, z: cl(rel.aim, -1.6, 1.6) * GH }; const d = this.dirTo(b, at); r.aim = Math.atan2(d[0], d[1]); r.taker.yaw = r.aim;
    if (rel.btn === 'shoot' && !thr) { const curl = Math.abs(rel.bend || 0) > .2; fire('shot', d, rel.power, { aim: cl(rel.aim, -1.6, 1.6), free: 1, kind: 'finesse', bend: curl ? rel.bend : 0, lift: rel.lift }); return; }
    if (rel.btn === 'lob' && this.boxed(T, rel.at)) { fire('lob', d, this.crossPower(rel.at.z), {}); return; }
    fire(rel.btn === 'lob' ? 'lob' : rel.to ? 'ground' : 'through', d, rel.power, { ...(rel.to ? { to: rel.to } : { at: rel.at }), throwin: thr });
  },
  /** the mate who can be at this spot first, and not hopelessly late for a ball that needs t seconds */
  meets(p, x, z, t) { const T = p.T, line = this.noOffside || this.training ? 99 : this.offLine(T); let q = null, m = t + 2.6; for (const o of T.players) { if (o.off || o === p || !o.k || o.act && o.act.root) continue; const e = this.ttr(o, x, z) + (o.x * T.dir > line + .3 ? 1.5 : 0); if (e < m) { m = e; q = o; } } return q; },
  /** the ball to a spot, along the grass or over their heads, as fast as the man running there needs it */
  passTo(p, type, at, o = {}) {
    const b = this.ball, x = cl(at.x, -HX + 1.5, HX - 1.5), z = cl(at.z, -HZ + 1.2, HZ - 1.2), D = hyp(x - b.x, z - b.z), e = gauss() * this.err(p, p.info.pas, .05);
    if (o.throwin) { const to = this.meets(p, x, z, D / 11); if (to) to.run = { x, z, t: 2 }; return this.throwBall(p, x, z, to, .4); }
    if (type === 'lob') { const to = this.meets(p, x, z, .9 + D * .045); this.loft(p, x, z, .55, to, e); if (to) this.release(p, to); return; }
    const to = this.meets(p, x, z, D / 13), run = to ? this.ttr(to, x, z) : 0; let g = null; for (const v of [8.5, 7, 5.5, 4, 3]) { g = groundPass(b.s, Math.max(4, D), v); if (g.t >= run - .1) break; }
    const a = Math.atan2(x - b.x, z - b.z) + e, v = g.v0; this.launch(p, Math.sin(a) * v, 0, Math.cos(a) * v, [Math.cos(a) * v * .4 / R, 0, -Math.sin(a) * v * .4 / R], 'pass'); if (to) { to.run = { x, z, t: Math.max(2.5, g.t + .6) }; this.release(p, to); } this.afterPass(p, to);
  },
};
