// How a team thinks as a unit: playing styles, transitions, the back line, when to press, and the computer's touchline decisions.
// Mixed into Match.prototype; no rendering or DOM code. Runs inside think(), ten times a second.
import { PITCH } from './physics.js';
const { hx: HX, hz: HZ } = PITCH;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = (x, y) => Math.sqrt(x * x + y * y);

/**
 * A style sets the four team instructions and then changes how the side behaves:
 *  keep    patience on the ball: safer passes, short angles, fewer hopeful shots
 *  gegen   seconds spent hunting the ball right after losing it
 *  counter how hard they break right after winning it
 *  cross   taste for wide play and balls into the box
 *  far     taste for shooting from outside the box
 *  runs    how often somebody goes in behind
 *  up      a forward stays high while the rest defend
 */
export const STYLES = [
  { id: 'bal', name: 'Cân bằng', text: 'Giữ cự ly, chọn cách đánh theo tình huống.', tac: { line: 1, press: 1, width: 1, build: 1 }, keep: .5, gegen: 2.4, counter: 1, cross: 1, far: .8, runs: 1, up: 0 },
  { id: 'poss', name: 'Kiểm soát', text: 'Chuyền ngắn, luôn có người lại gần, đổi hướng khi một cánh bị khóa.', tac: { line: 2, press: 1, width: 2, build: 0 }, keep: 1, gegen: 3.2, counter: .55, cross: .6, far: .5, runs: .85, up: 0 },
  { id: 'press', name: 'Áp sát cao', text: 'Mất bóng là vây lại ngay, hàng thủ đứng cao.', tac: { line: 2, press: 2, width: 1, build: 1 }, keep: .35, gegen: 5, counter: 1.25, cross: .9, far: .8, runs: 1.2, up: 0 },
  { id: 'counter', name: 'Phản công', text: 'Lùi chờ, đoạt bóng rồi lao lên thật nhanh.', tac: { line: 0, press: 0, width: 1, build: 2 }, keep: .2, gegen: 0, counter: 1.7, cross: .9, far: .9, runs: 1.3, up: 1 },
  { id: 'wing', name: 'Đánh biên', text: 'Kéo giãn sân, chồng biên và tạt vào vòng cấm.', tac: { line: 1, press: 1, width: 2, build: 1 }, keep: .45, gegen: 2.4, counter: 1, cross: 1.6, far: .7, runs: 1, up: 0 },
  { id: 'wall', name: 'Phòng ngự chặt', text: 'Khối đội hình thấp và hẹp, chỉ lao lên khi chắc chắn.', tac: { line: 0, press: 0, width: 0, build: 1 }, keep: .55, gegen: 0, counter: 1.1, cross: .9, far: .7, runs: .7, up: 0 },
];
/** the style that fits a set of instructions; an explicit choice wins */
export function styleIndex(t = {}) {
  if (STYLES[t.style]) return t.style; const { line = 1, press = 1, width = 1, build = 1 } = t;
  return line === 2 && press === 2 ? 2 : build === 0 && press > 0 ? 1 : press === 0 && width === 0 ? 5 : line === 0 ? 3 : width === 2 ? 4 : 0;
}
export const styleOf = (t) => STYLES[styleIndex(t)];
/** one change on the tactics board: a style brings its own four instructions, a single instruction leaves the style alone */
export const setTac = (t, id, v) => id === 'style' ? { ...STYLES[v].tac, style: v } : { line: 1, press: 1, width: 1, build: 1, ...t, style: styleIndex(t), [id]: v };

export const Tactics = {
  /** the skill level behind a player the computer steers: a human's team-mates never play below professional level */
  lv(T) { return T.controller ? this.mates : this.level; },

  // ------------------------------------------------------------ transitions
  /** the ball has just changed sides */
  turnover(W, o) {
    const L = this.opp(W), d = W.dir, b = this.ball, S = W.sty, Q = L.sty; W.gegen = L.counter = 0; if (!this.live) return;
    let goalside = 0; for (const q of L.players) if (!q.off && q.k && (q.x - o.x) * d > -1) goalside++; // how many are still between the ball and their goal
    if (goalside <= (W.controller ? 8 : 6) && o.x * d < 30 && S.counter > .4) { W.counter = this.t + (goalside <= 4 ? 6 : 4.2) * Math.min(1.35, S.counter) * lerp(.4, 1, this.lv(W).read); W.runT = 0; } else W.counter = 0;
    let near = 0; for (const q of L.players) if (!q.off && q.k && hyp(q.x - b.x, q.z - b.z) < 14) near++;
    L.gegen = Q.gegen && near >= 2 && -b.x * d > -24 && (!L.controller || Q.gegen > 4) ? this.t + Q.gegen * lerp(.2, 1, this.lv(L).read) * (W.controller ? 1 - .5 * this.help : 1) : 0;
  },
  /** is this a good moment to jump on the man with the ball? Bad touch, back to goal, trapped on the line, outnumbered */
  trigger(T, o) {
    if (!o || !this.live) return 0; const b = this.ball, d = T.dir, X = b.x * d, back = Math.sin(o.yaw) * d > .3; let s = 0;
    if (hyp(b.x - o.x, b.z - o.z) > 1.15) s += .9; if (back) s += this.t - (o.gainT || 0) < .9 ? .85 : .35; if (Math.abs(o.z) > HZ - 7) s += .5; if (o.k === 0 || o.info.dri < 68) s += .3;
    let n = 0; for (const q of T.players) if (!q.off && q.k && hyp(q.x - o.x, q.z - o.z) < 12) n++; for (const q of o.T.players) if (!q.off && q !== o && hyp(q.x - o.x, q.z - o.z) < 12) n--; s += cl(n * .2, -.6, .6);
    if (this.t < T.gegen) s += 1.1; if (X > 15) s += (this.pressing(T) - 1) * .5; else if (X < -22) s += .4; return s * lerp(.6, 1, this.lv(T).read);
  },
  /** once per think for the side without the ball: how the whole block reacts to the man on it */
  readPlay(T, o) {
    const d = T.dir, b = this.ball; const room = o && this.isUser(o) ? this.help : 0; if ((!T.controller || T.press2 > 0 || this.pressing(T) === 2) && this.trigger(T, o) > [1.9, 1.35, .95][this.pressing(T)] + room * .9) T.swarm = this.t + .7 - room * .3; let s = 0; // two against one all the time is no fun: a human gets a moment longer
   
    if (o) { const near = this.oppNear(o), up = Math.sin(o.yaw) * d < -.25; if (near > 4.2 && up && b.x * d < 28) s = -4.8; else if (near < 2.4 || Math.sin(o.yaw) * d > .3) s = 2.4; } else if (b.vx * d > 5 && b.y < 1) s = 3; else if (b.vx * d < -9) s = -4; // open man looking up: drop. Man under pressure or ball going back: step up
    T.step = lerp(T.step, s * lerp(.35, 1, this.lv(T).read), .3);
    if (o && b.x * d < 5) T.shade = lerp(T.shade, Math.sign(b.z) * (Math.abs(b.z) > 10 ? 1 : 0), .004); // slowly learns which side the attacks come down
  },

  /** how far up the pitch this side goes looking for the ball, in its own attacking metres. Beyond it the block waits in shape and only shadows the man on the ball */
  huntFrom(T) { return [-2, 17, 60][this.pressing(T)] + (T.mental - 1) * 9 + (T.sty.gegen > 4 ? 10 : 0); },
  waits(T, o) {
    if (!this.live || this.t < T.gegen || this.t < T.swarm) return false; if (!o) return !!T.low && !!this.target && this.target.T !== T; const far = this.ball.x * T.dir - this.huntFrom(T); if (far < (T.low ? -3 : 0)) { T.lowT = Math.max(0, (T.lowT || 0) - .05); return false; }
    T.lowT = (T.lowT || 0) + .1; if (T.lowT > 9) { T.lowT = 0; T.swarm = this.t + 2.5; return false; } return true; // nobody may stand on the ball for ever
  },

  // ------------------------------------------------------------ formation block
  /** "rest attack": while the others defend, the centre forward waits on the last line and the winger away from the ball stays high and wide. They are the way out when the ball is won */
  outlets(T, bz) {
    const d = T.dir, F = T.players.filter((p) => !p.off && p.k && p.fx > -.15); if (Math.abs(bz) > 6 || !T.side) T.side = -Math.sign(bz) || 1; let a = null, m = 9; for (const p of F) { const v = Math.abs(p.fz) - p.fx * 1.5 - p.mi.run * .12 + p.mi.drop * .12 + p.mi.track * .06 + (p.fz * d * T.side < 0 ? .1 : 0) - (p === T.lone ? .25 : 0); if (v < m) { m = v; a = p; } } T.lone = a;
    a = null; m = -9; for (const p of F) if (p !== T.lone && Math.abs(p.fz) > .5 && p.fz * d * T.side > 0 && p.fx - p.mi.track * .15 > m) { m = p.fx - p.mi.track * .15; a = p; } T.far = T.sty.id === 'wall' ? null : a;
  },
  /** where each player belongs given the ball. In play the back line moves as one unit, at a speed men can run */
  calcShape(T, att, bx, bz) {
    const live = bx === undefined; if (live) { const b = this.ball, k = att ? 0 : Math.min(.45, 6 / (hyp(b.vx, b.vz) || 1)) * this.lv(T).read; bx = cl(b.x + b.vx * k, -HX, HX); bz = cl(b.z + b.vz * k, -HZ, HZ); } // without the ball the block starts moving while the pass is still on its way
    const d = T.dir, X = bx * d, S = T.sty, m = [-7, 0, 7][T.mental], line = att ? this.offLine(T) : 0, ln = this.depth(T) - 1, tl = ln * 3.2, fast = this.t < T.counter;
    let back = att ? cl(X - 20 + m * .7 + tl * .6, -37, 4 + tl) : cl(X - 15 + m * .5 + tl + (live ? T.step : 0), -43, 4 + tl);
    if (live && this.live) { back = T.line + cl(back - T.line, -.8, att ? .3 : .5); } const set = live && att ? cl((this.t - (T.since || 0) - (T.controller ? .5 : .8)) / (T.controller ? 2.2 : 3.5), 0, 1) : 1;
    // set: the front men break at once; the back line and the full-backs only follow when the ball is safely kept
    T.line = back; if (!att) this.outlets(T, bz); else if (live && Math.abs(bz) > 7) T.near = Math.sign(bz);
    const low = cl((X + 44) / 46, 0, 1), len = (att ? 46 : lerp(25, 32, low)) - ln * 2, w = (att ? 33 : lerp(20.5, 23, low)) * [.86, 1, 1.12][T.tac.width], sh = bz * (att ? .16 : .45) + (att ? 0 : T.shade * 1.8);
    for (const p of T.players) {
      if (!p.k) { p.hx = -d * (HX - 1.5); p.hz = 0; continue; } const B = /B$/.test(p.role); let u = cl((p.fx + .74) / 1.3, 0, 1); if (!att && B) u = Math.min(u, .025); let x = back + u * len; const ro = (T.roles[p.k] ?? 1) - 1, mi = p.mi; x += ro * (att ? 7 : 3);
      if (att) { if (B && p.role !== 'CB' && ro >= 0) x += (X < -10 ? 3 : p.fz * d * (T.near || 1) > 0 ? 18 * (1 + mi.up * .45) : S.keep > .9 || S.cross > 1.2 ? 9 : 4 + Math.max(0, mi.up) * 6) * set; if (!B && p !== T.anc) x = p.fx < .1 ? Math.max(x + 5, X + 4 * set) : Math.max(x, X + 9 * set); if (p.fx > .3) x = Math.max(x, Math.min(X + (fast ? 20 : 14), line - .6)); if (!B) x += (mi.up * 4 + (X > 10 ? mi.late * 4 : 0)) * set - (p.fx > 0 ? Math.max(0, mi.drop) * 5 : 0); x = Math.min(x, p.fx > .1 ? line - .5 : HX - 8); x = Math.min(x, HX - 6); }
      else { x = Math.min(x, Math.max(back + 1, X + (p.fx > .3 ? 6 : 1.5))); const up = S.up ? 4 : 0; if (p === T.lone) x = Math.max(Math.min(X + 20 + up, 7 + up), X + 5); else if (p === T.far) x = Math.max(x, Math.min(X + 10 + up, up)); else if (p.fx > -.15) x -= mi.track * 2.5; }
      p.hx = d * cl(x, -HX + 4, HX - 5); p.hz = cl(!att && p === T.lone ? d * p.fz * 14 + bz * .3 : !att && p === T.far ? d * p.fz * 31 + bz * .12 : d * p.fz * (att && B ? lerp(23, w, set) : w) * (att && B && p.role !== 'CB' && X > -10 && p.fz * d * (T.near || 1) < 0 ? .72 : 1) * (att ? 1 + (mi.wide < 0 ? mi.wide * .35 : mi.wide * .1) * (p.role === 'CB' ? 0 : 1) : 1) + sh, -HZ + 1.5, HZ - 1.5); if (att && mi.roam > .2) p.hz = lerp(p.hz, bz, mi.roam * .25);
    }
  },

  // ------------------------------------------------------------ on the ball
  /** what each mate could do next if he had the ball: room to turn and a pass that gains ground. Lets the carrier see two passes ahead */
  outlook(T, o) {
    const d = T.dir, L = T.players.filter((q) => !q.off && q !== o); for (const q of L) q.val = this.value(T, q.x, q.z); const top = L.filter((q) => q.k).sort((a, b) => b.val - a.val).slice(0, 4);
    for (const q of L) { let room = 9; for (const e of this.opp(T).players) if (!e.off && (e.x - q.x) * d > -1.5) room = Math.min(room, hyp(e.x - q.x, e.z - q.z)); let f = 0; for (const r of top) if (r !== q && r.val > q.val) f = Math.max(f, this.lane(T, q.x, q.z, r.x, r.z, 16) * (r.val - q.val)); q.out = cl((room - 1.5) / 7, 0, 1) * .05 + f * .8; }
    let n = 0; for (const e of this.opp(T).players) if (!e.off && e.k && Math.abs(e.z - this.ball.z) < 13) n++; T.crowd = cl((n - 4) / 4, 0, 1); // everybody on this side: the far side is open
  },

  // ------------------------------------------------------------ the computer's bench
  /** reads the score and the clock, as a coach would */
  manage() {
    if (this.training || this.pens || !this.live) return; const min = this.minute().m; for (const T of this.teams) {
      if (T.controller) continue; const g = T.score - this.opp(T).score, k = min > 78 ? 3 : min > 60 ? 2 : min > 45 ? 1 : 0, base = T.plan || (T.plan = { ...T.tac }), late = this.half > 1; let mental = 1, line = base.line, press = base.press;
      if (late && g < 0 && (k >= 2 || g < -1)) { mental = 2; press = Math.min(2, press + 1); if (k === 3) line = Math.min(2, line + 1); } else if (late && g === 1 && k === 3) { mental = 0; line = Math.max(0, line - 1); } else if (late && g > 1 && k >= 2) { mental = 0; press = Math.max(0, press - 1); }
      if (mental !== T.mental || line !== T.tac.line || press !== T.tac.press) { const was = T.mental; T.mental = mental; T.tac.line = line; T.tac.press = press; if (was !== mental) this.emit('plan', { team: T.i, mental }); }
    }
  },
};
