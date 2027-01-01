// Free training: what the coach has put out, and a new ball as soon as the last one is gone. As in the Practice Arena of FC 27 you choose the men and the figures, take
// the set piece you want again and again, and nobody celebrates, nobody is offside and nobody blows a whistle. No drawing here; tools/check.mjs plays it.
import { lay, wall, STATIONS, BACK4 } from './props.js';
const hyp = Math.hypot, rand = Math.random;
export const MODES = { open: 'Tự do', free: 'Đá phạt', corner: 'Phạt góc', penalty: 'Phạt đền' }, FIGS = ['Không', 'Hàng bốn', 'Hàng rào'], MEN = [0, 2, 4];
/** a set piece that leads to nothing is over after so many seconds */
const OVER = { open: 1e9, free: 4, penalty: 3, corner: 9 }, SPOTS = [[29, -5], [31, 8], [28, 1], [33, -11], [27, 5], [34, 12], [26, -9]];
export class Practice {
  constructor(m, o = {}) { this.m = m; this.T = m.teams[0]; this.O = m.teams[1]; this.o = { figs: 1, keeper: true, men: 0, ...o }; this.mode = 'open'; this.n = 0; this.own = this.t = 0; this.set(this.o); }
  /** figures, keeper and defenders as chosen */
  set(o) {
    Object.assign(this.o, o); const m = this.m, d = this.T.dir; this.figures(); this.O.players[0].off = !this.o.keeper; const K = [3, 4, 2, 5], Z = [-4, 4, -13, 13];
    K.forEach((k, i) => { const p = this.O.players[k]; if (!p) return; const on = i < this.o.men; if (on && p.off) { p.x = 39 * d; p.z = Z[i]; p.vx = p.vz = 0; p.act = null; p.stun = 0; p.yaw = -d * Math.PI / 2; } p.off = !on; }); if (m.owner && m.owner.off) this.fresh();
  }
  /** the back four stays out of the way of a set piece, the wall is built for the ball */
  figures(at) { const f = this.o.figs, d = this.T.dir; this.m.props = lay([...STATIONS, ...(at ? wall(...at) : f && this.mode === 'open' ? f === 1 ? BACK4 : wall(27.5, 3, 4) : [])], d); this.m.propsN = (this.m.propsN || 0) + 1; }
  play(mode) { this.mode = mode; this.fresh(true); }
  /** the man who gets the next ball: the one the human has, unless he stands on the goal line */
  get next() { const S = this.T.seats[0], a = S && S.a && !S.a.off ? S.a : null, d = this.T.dir, ok = (p) => p.x * d < 36 && p.x * d > -20 && Math.abs(p.z) < 31, L = this.m.on(this.T).filter((p) => p.k && ok(p)); return a && ok(a) ? a : L.sort((p, q) => a ? hyp(p.x - a.x, p.z - a.z) - hyp(q.x - a.x, q.z - a.z) : 0)[0] || this.m.on(this.T).find((p) => p.k); }
  /** a new ball. hard: the men take up their places as well */
  fresh(hard) {
    if (this.hold) return this.hold(); /* the lesson sets its own scenes */ const m = this.m, d = this.T.dir; this.own = this.t = 0; m.held = m.adv = m.target = m.shot = m.offside = null; for (const T of m.teams) for (const p of T.players) { p.holding = 0; if (p.stun > 0 || p.act) { p.act = null; p.stun = 0; p.y = 0; m.anim(p, 'idle', { start: 1, in: .12 }); } }
    for (const S of this.T.seats) S.c.buffer = null; if (this.mode !== 'open') { const s = SPOTS[this.n++ % SPOTS.length], sd = this.n % 2 ? 1 : -1; m.phase = 'play'; m.owner = null; this.figures(this.mode === 'free' ? s : null); m.stop(this.mode, 0, (this.mode === 'free' ? s[0] : 0) * d, this.mode === 'free' ? s[1] * d : sd, { hold: .05 }); return; }
    if (hard) { this.figures(); m.setKickoff(0); return; } const p = this.next; m.phase = 'play'; m.pt = 0; m.rs = null; p.cool = p.lock = 0; const f = Math.sin(p.yaw), g = Math.cos(p.yaw); m.ball.place(p.x + f * .5, .11, p.z + g * .5); m.lastTouch = p; m.kickId++; m.pathT = 0; m.owner = null; m.setActive(this.T, p); m.gain(p, false); m.emit('fresh', {}); const k = this.O.players[0]; if (!k.off && hyp(k.x - 52 * d, k.z) > 8) { k.x = 51.5 * d; k.z = 0; k.vx = k.vz = 0; }
  }
  /** the ball is in the net: he turns round and jogs back for the next one */
  after(dt) { const m = this.m, d = this.T.dir; for (const T of m.teams) for (const p of T.players) { if (p.off) continue; p.over = null; p.face = null; p.stance = 'idle'; if (p.act) { m.stepAct(p, dt); m.move(p, dt); continue; } if (p === m.scorer && m.pt > .55) m.go(p, Math.min(p.x * d, 52) * d - d * 14, p.z * .6, .42); else if (!p.k && m.pt > .9) m.go(p, d * 51.5, 0, .3); else { p.wx *= .93; p.wz *= .93; } m.move(p, dt); } m.collide(dt); if (m.pt > 1.5) this.fresh(); }
  /** the other side has it, or the keeper holds it: here is another one */
  tick(dt) { const m = this.m, o = m.owner; if (m.phase !== 'play' || this.rest) { this.own = this.t = 0; return; } this.t += dt; this.own = m.held || o && o.T === this.O ? this.own + dt : 0; if (this.own > (m.held ? 1.1 : 1.6) || this.t > OVER[this.mode]) this.fresh(); }
}
