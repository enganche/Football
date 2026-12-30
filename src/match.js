// Match simulation: rules, movement, ball control, tackles, goalkeepers and team AI.
// Has no rendering or DOM code, so it also runs headless in Node for balancing.
import { Ball, R, PITCH, predict, groundPass, loftSpeed, aimKick } from './physics.js';
import { FORMS, traits } from './teams.js';
import { mindOf } from './roles.js';
import { Brain } from './brain.js';
import { Tactics, styleIndex, styleOf } from './tactics.js';
import { Assist } from './assist.js';
import { Craft } from './craft.js';

const { hx: HX, hz: HZ, goalHalf: GH, goalH: GT } = PITCH, PI = Math.PI;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
const wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), rand = Math.random, gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.22;
const yawOf = (x, z) => Math.atan2(x, z);
export const LEVELS = [
  { name: 'Tập sự', react: .8, err: 2.3, tackle: .2, gk: .42, speed: .86, think: .72, press: 4.2, steal: .25, read: .12 },
  { name: 'Bán chuyên', react: .66, err: 1.9, tackle: .33, gk: .66, speed: .89, think: .6, press: 3.1, steal: .38, read: .26 },
  { name: 'Chuyên nghiệp', react: .44, err: 1.45, tackle: .6, gk: .86, speed: .945, think: .4, press: 2.3, steal: .6, read: .52 },
  { name: 'Huyền thoại', react: .2, err: .95, tackle: 1.12, gk: 1.04, speed: 1.0, think: .2, press: 1.5, steal: 1.05, read: .95 },
];
/** a human's team-mates: always professionals, however easy the opposition */
const MATES = { ...LEVELS[3], react: .24, err: 1, tackle: 1, gk: 1, speed: 1, think: .22, steal: 1, read: .88 };
/** team instructions; every row is [low, normal, high] */
export const TAC = { line: ['Hàng thủ', ['Thấp', 'Vừa', 'Cao']], press: ['Áp sát', ['Lùi sâu', 'Vừa', 'Liên tục']], width: ['Bề ngang', ['Hẹp', 'Vừa', 'Rộng']], build: ['Triển khai', ['Ngắn', 'Đa dạng', 'Bóng dài']] };
const HANDS = { react: .10, tackle: 1 }; // a human holding the press button: squares up at once and tackles as soon as the ball can be reached
export const ROLE = ['Giữ vị trí', 'Cân bằng', 'Dâng cao'];
export const MENTAL = [{ name: 'Phòng ngự', push: -7, risk: .8 }, { name: 'Cân bằng', push: 0, risk: 1 }, { name: 'Tấn công', push: 7, risk: 1.2 }];
const shotP = (d, ang) => 1 / (1 + Math.exp(-(-.35 - .115 * d + 2.1 * ang)));

export class Match {
  constructor(o) {
    this.o = o; this.ball = new Ball(o.surface || 'normal'); this.level = LEVELS[o.level ?? 1]; this.mates = o.level === 3 ? LEVELS[3] : MATES; this.half = 1; this.clock = 0; this.halfLen = (o.minutes || 3) * 60; this.added = 0;
    this.events = []; this.phase = 'intro'; this.pt = 0; this.owner = null; this.lastTouch = null; this.lastKicker = null; this.kickId = 0; this.path = []; this.pathT = 0; this.target = null; this.aiT = 0; this.t = 0; this.offside = null; this.shot = null; this.cards = []; this.goals = []; this.training = !!o.training; this.pens = null;
    this.teams = [0, 1].map((i) => {
      const src = o.teams[i], T = { i, src, dir: i ? -1 : 1, form: src.form, mental: 1, score: 0, players: [], bench: src.bench.slice(), subs: 0, press2: 0, runner: null, runT: 0, chasers: [], line: 0, lock: null, tac: { line: 1, press: 1, width: 1, build: 1, ...(src.tac || {}) }, roles: (src.roles || []).slice(), ueta: 99, out: [], gegen: 0, counter: 0, swarm: 0, step: 0, shade: 0, crowd: 0, get sty() { return styleOf(this.tac); },
        seats: [].concat(o.controllers[i] || []).map((c) => ({ c, a: null, last: null })), get controller() { return this.seats.length ? this.seats[0].c : null; }, get active() { return this.seats.length ? this.seats[0].a : null; },
        st: { shots: 0, on: 0, xg: 0, poss: 0, pass: 0, passOk: 0, tackles: 0, fouls: 0, corners: 0, off: 0, yellow: 0, red: 0, saves: 0 } };
      T.tac.style = styleIndex(T.tac); T.players = src.squad.map((s, k) => this.mkPlayer(T, s, k)); return T;
    }); this.setAssist(o);
    this.ball.onHit = (k, v, s) => { this.emit(k === 'ground' ? 'bounce' : k, { v, side: s }); if (k === 'post') { this.shotHitPost = 1; this.pathT = 0; } };
    if (this.training) { this.teams[1].players.forEach((p) => { if (p.role !== 'GK') p.off = true; }); this.teams[0].players.forEach((p, k) => { if (k < 5) p.off = true; }); }
    if (o.lock !== undefined && o.lock !== null) this.teams[0].lock = this.teams[0].players[o.lock]; this.kickoffTeam = 0; this.setKickoff(0);
    if (o.start) this.scenario(o.start); if (o.pensOnly) { this.half = 4; this.startShootout(); }
  }
  /** drop into the middle of a match: {half, min, score, off: [n, n], team} */
  scenario(s) { if (s.half > 1) { this.half = s.half; if (s.half % 2 === 0) for (const T of this.teams) T.dir *= -1; } const [b0, n0] = this.half > 2 ? [75 + this.half * 15 - 30, 15] : [(this.half - 1) * 45, 45]; this.clock = this.hl * ((s.min || 0) - b0) / n0; (s.score || [0, 0]).forEach((v, i) => { this.teams[i].score = v; }); (s.off || [0, 0]).forEach((n, i) => { const T = this.teams[i]; for (const k of [9, 7, 5].slice(0, n)) T.players[k].off = true; }); for (const T of this.teams) for (const p of T.players) p.stam = s.stam || .62; this.setKickoff(s.team || 0); if (s.free) { this.phase = 'dead'; this.pt = 0; this.next = { type: 'free', team: 0, x: this.teams[0].dir * (HX - s.free[0]), z: s.free[1], hold: .1 }; } }
  mkPlayer(T, info, k) {
    const f = FORMS[T.form][k];
    return { T, k, info, get mi() { const w = this._w; return w && w.i === this.info && w.r === this.role ? w.m : (this._w = { i: this.info, r: this.role, m: mindOf(this.info, this.role) }).m; }, tr: new Set(traits(info)), hurt: 0, role: k === 0 ? 'GK' : f[0], x: 0, z: 0, y: 0, vx: 0, vz: 0, yaw: 0, wx: 0, wz: 0, face: null, sprint: false, stam: info.fit ? .4 + info.fit * .006 : 1, wind: 1, act: null, anims: [], stance: 'idle', touchT: 0, since: 9, cool: 0, stun: 0, rolled: -1, tx: 0, tz: 0, dec: rand() * .3, sup: null, supT: 0, off: false, yellow: 0, dist: 0, goals: 0, fx: f[1], fz: f[2], rating: 6, assists: 0, passN: 0, passOk: 0, tackles: 0, shots: 0, onT: 0 };
  }
  emit(type, d = {}) { this.events.push({ type, ...d }); }
  anim(p, name, o) { p.anims.push([name, o || {}]); }
  get live() { return this.phase === 'play'; }
  on(T) { return T.players.filter((p) => !p.off); }
  opp(T) { return this.teams[1 - T.i]; }
  seatOf(p) { for (const s of p.T.seats) if (s.a === p) return s; return null; }
  isUser(p) { return this.seatOf(p) !== null; }
  vmax(p) { if (p.vt === this.t && p.vt) return p.vm; p.vt = this.t; return p.vm = this.topSpeed(p); } // asked for hundreds of times a tick
  topSpeed(p) { const s = 5.05 + (p.info.pace - 40) * .062; return s * (p.hurt ? .74 : 1) * (p.tr.has('speed') ? 1.03 : 1) * (.9 + .1 * Math.min(1, p.stam * 1.7)) * (.92 + .08 * Math.min(1, p.wind * 2.5)) * (p.T.controller ? 1 : this.level.speed * (1 - .025 * this.ease(p.T))); }

  // ------------------------------------------------------------ restarts
  switchPlayer(T, dx = 0, dz = 0, c = null) {
    const S = T.seats.find((s) => s.c === c) || T.seats[0]; if (T.lock || !S) return; const a = S.a, b = this.ball; if (this.held && this.held.T === T) return; const free = (p) => !p.off && p !== a && !this.isUser(p); let L = T.chasers.filter(free); if (!L.length) return;
    if (dx || dz) { const c = this.on(T).filter((p) => p.k && free(p)), f = a || b; const s = (p) => { const x = p.x - f.x, z = p.z - f.z, d = hyp(x, z) || 1; return d * .04 + (1 - (x * dx + z * dz) / d) * 1.6; }; L = c.sort((p, q) => s(p) - s(q)); }
    else if (S.last && this.t - S.last.t < 1.2) { L = L.filter((p) => !S.last.seen.includes(p)); S.last.seen.push(L[0]); S.last.t = this.t; if (!L[0]) { S.last = null; L = T.chasers.filter(free); } }
    if (!(dx || dz) && !S.last) S.last = { t: this.t, seen: [a, L[0]] }; if (S.last && this.t - S.last.t > 1.2) S.last = null; if (L[0]) this.setActive(T, L[0], S);
  }
  spots(T, attacking) { // kick-off positions in own half
    T.players.forEach((p) => { p.act = null; p.stun = 0; p.y = 0; p.face = null; const x = Math.min(-1.2, lerp(-51, 0, (p.fx + 1) / 1.6) * .92 - .5); p.x = T.dir * (p.k ? x : -50); p.z = T.dir * p.fz * 27; p.vx = p.vz = 0; p.yaw = yawOf(T.dir, 0); if (!attacking && p.k && hyp(p.x, p.z) < 9.6) { p.x = -T.dir * Math.sqrt(Math.max(1, 96 - Math.min(81, p.z * p.z))); } });
  }
  setKickoff(team) {
    this.kickoffTeam = team; this.owner = null; this.target = null; this.shot = null; this.offside = null; this.ball.place(0, R, 0); this.held = null;
    const A = this.teams[team], D = this.teams[1 - team]; this.spots(A, true); this.spots(D, false);
    const f = this.on(A).filter((p) => p.k).sort((a, b) => b.fx - a.fx), a = f[0], b = f.find((p) => /C|M/.test(p.role) && p !== a) || f[1];
    a.x = -A.dir * .75; a.z = 0; a.yaw = yawOf(A.dir, 0); if (b) { b.x = -A.dir * 7; b.z = 4; }
    let ox = 0; if (this.training) { ox = A.dir * 27; for (const p of A.players) p.x += ox; this.ball.x = ox; }
    this.phase = 'restart'; this.rs = { type: 'kickoff', team, x: ox, z: 0, taker: a, mate: b, t: 0, aim: null }; this.setActive(A, a); this.setActive(D, this.nearest(D, 0, 0)); this.fillSeats(); this.emit('restart', { kind: 'kickoff', team });
  }
  stop(type, team, x, z, o = {}) { // whistle, short dead-ball beat, then positions
    if (this.phase !== 'play') return; if (this.adv && type !== 'penalty' && !(team === this.adv.T.i && type === 'corner')) { if (!(this.shot && this.shot.T === this.adv.T)) return this.recall(); this.booked = this.adv.card ? this.adv : this.booked; } this.adv = null; this.phase = 'dead'; this.pt = 0; this.owner = null; this.held = null; this.target = null; this.shot = null; if (this.booked) { this.emit('card', { card: this.booked.card, who: this.booked.who }); this.booked = null; }
    this.next = { type, team, x, z, ...o }; this.emit('dead', { kind: type, team, ...o });
  }
  layout() { // place everybody for the pending restart
    if (!this.pens) this.autoSubs();
    if (this.pens) { const t = this.pens.turn; this.teams[t].dir = 1; this.teams[1 - t].dir = -1; }
    const n = this.next, T = this.teams[n.team], D = this.opp(T), d = T.dir, b = this.ball; let { x, z } = n; this.shot = null; this.offside = null;
    if (n.type === 'goalkick') { x = -d * (HX - 5.5); z = (n.z > 0 ? 1 : -1) * 6; } if (n.type === 'corner') { x = d * (HX - .3); z = Math.sign(n.z || 1) * (HZ - .3); }
    if (n.type === 'penalty') { x = d * (HX - 11); z = 0; } if (n.type === 'throw') { x = cl(x, -HX + 1, HX - 1); z = Math.sign(n.z) * (HZ + .15); }
    b.place(x, n.type === 'throw' ? 1.9 : R, z);
    const put = (p, px, pz) => { p.x = cl(px, -HX - 1, HX + 1); p.z = cl(pz, -HZ - 1, HZ + 1); p.vx = p.vz = 0; p.act = null; p.stun = 0; p.y = 0; p.face = null; p.yaw = yawOf(x - p.x, z - p.z); };
    const bx = x * d; // ball in attacking coordinates
    for (const q of [T, D]) { this.calcShape(q, q === T, x, z); for (const p of this.on(q)) put(p, p.hx, p.hz); }
    const out = this.on(T).filter((p) => p.k); let taker;
    const pick = (f) => out.slice().sort((a, c) => f(c) - f(a))[0];
    if (n.type === 'goalkick') taker = T.players[0]; else if (n.type === 'penalty' && this.pens) { const Q = this.pens.order[T.i]; taker = Q[this.pens.log[T.i].length % Q.length]; } else if (n.type === 'penalty') taker = pick((p) => p.info.sho + (p === T.lock ? 6 : 0)); else if (n.type === 'corner') taker = pick((p) => p.info.pas - (p.role === 'CB' ? 30 : 0)); else if (n.type === 'free') taker = bx > 18 ? pick((p) => p.info.sho * .5 + p.info.pas * .5) : pick((p) => -hyp(p.x - x, p.z - z)); else taker = pick((p) => -hyp(p.x - x, p.z - z) + (/B|M/.test(p.role) ? 3 : 0));
    if (!taker) taker = T.players.find((p) => !p.off);
    const gx = d * HX, rest = out.filter((p) => p !== taker), dd = this.on(D).filter((p) => p.k);
    if (n.type === 'corner') {
      const at = rest.sort((a, c) => (c.role === 'CB') - (a.role === 'CB') || c.info.phy + c.mi.aer * 8 - a.info.phy - a.mi.aer * 8), S = [[7, -2.5], [6, 2.2], [10, 0], [11, -5], [12, 5], [18, 0], [20, -9]]; const s = Math.sign(z);
      at.forEach((p, i) => { if (S[i]) put(p, gx - d * S[i][0], -s * S[i][1]); else put(p, gx - d * (i === 7 ? 26 : 44), i === 7 ? s * 14 : (i - 8) * 14 - 7); });
      const M = [[1.2, 3.2 * s], [5.8, -2.0], [5, 2.6], [8.7, 0], [9.6, -4.4], [10.6, 4.4], [16, 0], [18, -8], [22, 6 * s], [34, 0]]; dd.sort((a, c) => c.info.def - a.info.def).forEach((p, i) => put(p, gx - d * M[i][0], (i ? -s : 1) * M[i][1])); put(D.players[0], gx - d * 1.4, 0);
      if (rest[7]) put(rest[7], x - d * 9, z - s * 5);
    } else if (this.pens) { [[rest, -1], [dd, 1]].forEach(([L, sd]) => L.forEach((p, i) => put(p, -d * (1 + (i % 2) * .4), sd * (2.6 + i * .95)))); put(D.players[0], gx - d * .15, 0); if (taker !== T.players[0] && !T.players[0].off) { put(T.players[0], gx - d * 5.5, 22); } }
    else if (n.type === 'penalty') { rest.forEach((p, i) => put(p, gx - d * (17.8 + (i % 2) * 1.6), (i - (rest.length - 1) / 2) * 3)); dd.forEach((p, i) => put(p, gx - d * (18.5 + (i % 3) * 1.4), (i - (dd.length - 1) / 2) * 3.3 + 1)); put(D.players[0], gx - d * .15, 0); }
    else if (n.type === 'free') {
      const gd = hyp(gx - x, z); if (gd < 34) { const near = dd.sort((a, c) => hyp(a.x - x, a.z - z) - hyp(c.x - x, c.z - z)).slice(0, gd < 27 ? 4 : 3), ux = (gx - x) / gd, uz = -z / gd, px = -uz, pz = ux; near.forEach((p, i) => { const o = (i - (near.length - 1) / 2) * .62; put(p, x + ux * 9.15 + px * o, z + uz * 9.15 + pz * o); p.wall = 1; }); }
      if (bx > 15) { const at = rest.sort((a, c) => (c.role === 'CB') - (a.role === 'CB')).slice(0, 5); at.forEach((p, i) => put(p, gx - d * Math.max(11, Math.min(HX - bx - 2, 15) + (i % 2) * 2), (i - 2) * 4.2)); let j = 0; for (const p of dd) if (!p.wall && j < 5) { put(p, gx - d * Math.max(9.6, Math.min(HX - bx - 4, 13.4)), (j - 2) * 4 + .8); j++; } }
    } else if (n.type === 'goalkick') { rest.filter((p) => p.role === 'CB').forEach((p, i) => put(p, x + d * 1, (i ? 1 : -1) * 14)); }
    for (const p of dd) { p.wall = 0; const q = hyp(p.x - x, p.z - z), m = n.type === 'throw' ? 3 : 9.15; if (q < m && n.type !== 'penalty' && !this.pens) { const a = q < .1 ? 0 : Math.atan2(p.z - z, p.x - x); put(p, x + Math.cos(a) * m, z + Math.sin(a) * m); } if (n.type === 'goalkick' && -p.x * d > HX - 17.5 && Math.abs(p.z) < 20.5) put(p, -d * (HX - 18.5), p.z); }
    // taker stands behind the ball
    let ax = gx - x, az = -z; if (n.type === 'throw') { ax = d * 2; az = -z; } if (n.type === 'goalkick') { ax = d; az = 0; } if (n.type === 'corner') { ax = -d * 6; az = -z; } if (n.type === 'free' && bx < 18) { ax = d; az = 0; }
    const L = hyp(ax, az) || 1; ax /= L; az /= L; const back = n.type === 'throw' ? .1 : n.type === 'penalty' ? 3.3 : 1.9, sd = n.type === 'throw' ? 0 : n.type === 'penalty' ? (taker.info.foot === 'L' ? -1.5 : 1.5) : .5; put(taker, x - ax * back + az * sd, z - az * back - ax * sd); taker.yaw = yawOf(ax, az);
    if (n.type === 'throw') { const m = rest.sort((a, c) => hyp(a.x - x, a.z - z) - hyp(c.x - x, c.z - z)); [[6, 7], [-3, 8], [13, 5]].forEach(([fx, fz], i) => m[i] && put(m[i], x + d * fx, z - Math.sign(z) * fz)); this.anim(taker, 'throwHold', { hold: true, in: .15 }); }
    this.phase = 'restart'; this.rs = { type: n.type, team: n.team, x, z, taker, t: 0, aim: Math.atan2(ax, az), aim0: Math.atan2(ax, az) }; this.setActive(T, taker); const near = this.nearest(D, x, z); this.setActive(D, n.type === 'penalty' ? D.players[0] : near); this.fillSeats(); this.emit('restart', { kind: n.type, team: n.team, x, z });
  }
  nearest(T, x, z, not) { let b = null, m = 1e9; for (const p of T.players) { if (p.off || p.k === 0 || p === not) continue; const d = hyp(p.x - x, p.z - z); if (d < m) { m = d; b = p; } } return b || T.players.find((p) => !p.off); }
  /** the human in charge of this team's keeper, set pieces and switching; none when he plays as a single man */
  boss(T, p) { if (T.lock && p !== T.lock) return null; const s = this.seatOf(p); return s ? s.c : T.controller; }
  /** every human always has a man of his own */
  fillSeats() { const b = this.ball; for (const T of this.teams) for (const S of T.seats) if (!S.a || S.a.off) { let q = null, m = 1e9; for (const p of T.players) { if (p.off || !p.k || this.isUser(p)) continue; const d = hyp(p.x - b.x, p.z - b.z); if (d < m) { m = d; q = p; } } S.a = T.lock ? (T.lock.off ? null : T.lock) : q; } }
  setActive(T, p, S) {
    if (T.lock) p = T.lock.off ? null : T.lock; if (!T.seats.length || !p || this.isUser(p)) return; if (!S) { let m = 1e9; for (const s of T.seats) { const d = s.a ? hyp(s.a.x - p.x, s.a.z - p.z) : -1; if (d < m) { m = d; S = s; } } } S.a = p; S.sw = this.t; this.emit('switch', { team: T.i, seat: T.seats.indexOf(S) });
  }

  // ------------------------------------------------------------ main tick (dt = 1/60)
  update(dt) {
    this.t += dt; this.pt += dt; for (const T of this.teams) for (const S of T.seats) S.c.sample(this, T, dt);
    if (this.phase === 'dead') { this.simple(dt); for (let i = 0; i < 2; i++) this.ball.step(dt / 2); if (this.pt > (this.next.hold || 1.25)) { this.emit('cut'); if (this.training && this.next.type === 'kickoff2') this.setKickoff(0); else this.layout(); } return; }
    if (this.phase === 'goal') { this.celebrate(dt); for (let i = 0; i < 2; i++) this.ball.step(dt / 2); return; }
    if (this.phase === 'half' || this.phase === 'full' || this.phase === 'intro') { this.simple(dt); this.ball.step(dt); return; }
    const playing = this.phase === 'play'; if (playing && !this.training) { this.clock += dt; if (this.owner) this.owner.T.st.poss += dt; }
    if (this.phase === 'restart') this.updateRestart(dt);
    this.pathT -= dt; if (this.pathT <= 0) { predict(this.ball, 3.5, .05, this.path); this.pathT = this.owner ? .3 : .1; }
    this.aiT -= dt; if (this.aiT <= 0) { this.aiT = .1; this.think(); }
    for (const T of this.teams) for (const p of T.players) if (!p.off) this.control(p, dt); this.avoid();
    for (const T of this.teams) for (const p of T.players) if (!p.off) this.move(p, dt);
    this.collide(dt); this.ballTick(dt); if (this.phase === 'play') this.rules(); if (this.phase === 'play') this.arbiter(); if (this.pens) { if (this.phase === 'play') this.penWatch(); return; }
    const len = this.hl; if (this.phase === 'play' && !this.training) { if (!this.added && this.clock > len * .97) { const span = this.half > 2 ? 15 : 45; this.added = len / span * (1 + Math.floor(rand() * (this.half > 2 ? 2 : 3))); this.emit('added', { min: Math.round(this.added / len * span) }); } if (this.clock > len + this.added && this.safeToEnd()) this.endHalf(); }
  }
  safeToEnd() { const b = this.ball; return !this.shot && !this.adv && (Math.abs(b.x) < 30 || this.clock > this.hl + this.added + 12); }
  /** length of the current half in seconds: extra time is played in thirds */
  get hl() { return this.half > 2 ? this.halfLen / 3 : this.halfLen; }
  endHalf() {
    this.owner = null; const tie = this.o.knockout && this.teams[0].score === this.teams[1].score; if (tie && (this.half === 4 || (this.half === 2 && this.o.extra === false))) return this.startShootout(); this.phase = this.half === 1 || this.half === 3 || (tie && this.half === 2) ? 'half' : 'full'; this.pt = 0; this.emit(this.phase === 'half' ? 'halftime' : 'fulltime'); }
  startSecond() { this.half++; this.clock = 0; this.added = 0; for (const T of this.teams) { T.dir *= -1; T.players.forEach((p) => { p.stam = Math.min(1, p.stam + (this.half === 2 ? .1 : .05)); p.wind = 1; }); } this.autoSubs(); this.setKickoff(this.half % 2 ? 0 : 1); }
  // ------------------------------------------------------------ penalty shootout (knockout ties): best of five, then sudden death
  startShootout() {
    for (const T of this.teams) for (const p of T.players) { p.act = null; p.run = null; p.stam = Math.max(p.stam, .5); } this.applySent();
    this.pens = { log: [[], []], first: rand() < .5 ? 0 : 1, order: this.teams.map((T) => this.on(T).sort((a, b) => (b.k ? b.info.sho : 0) - (a.k ? a.info.sho : 0))), done: null }; this.pens.turn = this.pens.first; this.shotAt = 0; this.emit('shootout'); this.nextPen(2.2);
  }
  nextPen(hold) { this.phase = 'dead'; this.pt = 0; this.owner = null; this.held = null; this.target = null; this.shot = null; const t = this.pens.turn; this.next = { type: 'penalty', team: t, x: 0, z: 0, hold }; }
  penResult(ok) {
    const P = this.pens, L = P.log, t = P.turn; if (this.phase !== 'play') return; L[t].push(ok); const s = L.map((q) => q.filter(Boolean).length), left = L.map((q) => Math.max(0, 5 - q.length)); this.emit('pen', { team: t, ok, by: this.rs.taker }); if (ok) this.anim(this.rs.taker, 'fist', { in: .2 }); else this.anim(this.rs.taker, 'despair', { in: .25 });
    let w = null; if (s[0] > s[1] + left[1]) w = 0; else if (s[1] > s[0] + left[0]) w = 1; if (L[0].length >= 5 && L[0].length === L[1].length && s[0] !== s[1]) w = s[0] > s[1] ? 0 : 1;
    if (w !== null) { P.done = w; this.owner = null; this.held = null; this.phase = 'full'; this.pt = 0; this.emit('fulltime'); return; } P.turn = 1 - t; this.nextPen(1.9);
  }
  penWatch() { // has this kick been decided?
    const b = this.ball, v = hyp(b.vx, b.vz), T = this.teams[this.pens.turn]; if (this.held || (this.pt > .3 && (b.vx * T.dir < .5 || v < 1)) || this.pt > 3) this.penResult(false);
  }
  /** 0 or 1 for the winner, null for a draw */
  winner() { const [a, b] = this.teams; return a.score > b.score ? 0 : b.score > a.score ? 1 : this.pens ? this.pens.done : null; }
  minute() { const n = this.half > 2 ? 15 : 45, m = this.clock / this.hl * n, b = [0, 0, 45, 90, 105][this.half]; return { m: b + Math.min(n, m), extra: Math.max(0, m - n) }; }
  simple(dt) { for (const T of this.teams) for (const p of T.players) if (!p.off) { if (p.act) this.stepAct(p, dt); else { p.face = null; if (this.phase === 'dead') { const v = hyp(p.vx, p.vz), k = v > 1.4 ? .93 : 1; p.wx = p.vx * k; p.wz = p.vz * k; } else { p.wx = p.vx * .7; p.wz = p.vz * .7; } } this.move(p, dt); } this.collide(dt); }

  // ------------------------------------------------------------ restart phase
  updateRestart(dt) {
    const r = this.rs, T = this.teams[r.team], p = r.taker, c = this.boss(T, p), b = this.ball; r.t += dt;
    if (r.type === 'penalty') this.penKeeper(r, T);
    if (r.go) { r.go.t -= dt; const g0 = r.go; if (g0.wind && !g0.hit && g0.t <= g0.wind) { g0.hit = 1; this.anim(p, g0.clip, { start: Math.max(0, this.contact('shoot') - g0.wind), in: .10 }); } if (r.go.t <= 0) { const g = r.go; r.go = null; this.phase = 'play'; this.pt = 0; b.y = r.type === 'throw' ? 2.15 : R; g.fn(); this.noOffside = r.type === 'throw' || r.type === 'corner' || r.type === 'goalkick'; if (this.noOffside) this.offside = null; } else if (g0.wind) { const k = dt / (g0.t + dt), dx = (g0.x - p.x) * k, dz = (g0.z - p.z) * k, q = g0.t > g0.wind ? 1 : .35; p.x += dx; p.z += dz; p.vx = dx / dt * q; p.vz = dz / dt * q; p.yaw += cl(wrap(g0.yaw - p.yaw), -dt * 7, dt * 7); } else if (r.type !== 'throw') { const k = dt / (r.go.t + dt); p.x += (r.go.x - p.x) * k; p.z += (r.go.z - p.z) * k; } return; }
    if (r.type === 'throw') { b.x = p.x; b.z = p.z; b.y = 2.25; b.x -= Math.sin(p.yaw) * .22; b.z -= Math.cos(p.yaw) * .22; b.vx = b.vy = b.vz = 0; }
    const fire = (type, dir, pw, extra = {}) => {
      const kick = r.type === 'penalty' || type === 'shot' ? 'shoot' : type === 'lob' ? 'lob' : 'pass', wind = r.type === 'throw' ? .13 : r.type === 'kickoff' ? .16 : .36;
      const L = p.info.foot === 'L'; if (r.type === 'penalty') { // a run-up, then the strike; the body gives a hint of the side
        const tz = extra.at ? extra.at.z : (extra.aim || 0) * (GH - .5), lie = !c && rand() < .28 ? -1 : 1, yaw = Math.atan2(T.dir * (HX - Math.abs(r.x)), cl(tz * lie, -4, 4)); r.go = { t: 1.02, wind: .36, clip: 'shoot' + (L ? 'M' : ''), yaw, x: r.x - T.dir * .32, z: r.z - T.dir * (L ? -.42 : .42), fn: () => { this.held = null; p.vx = p.vz = 0; this.shoot(p, extra.aim || 0, pw, extra.kind || 'normal', extra); } }; r.said = 1; this.emit('runup'); return; }
      p.yaw = Math.atan2(dir[0], dir[1]);
      if (r.type === 'throw') this.anim(p, 'throwin', { in: .03 }); else this.anim(p, kick + (L ? 'M' : ''), { start: Math.max(0, this.contact(kick) - wind), in: .06 });
      r.go = { t: wind, x: r.x - dir[0] * .32 + dir[1] * (L ? -.42 : .42), z: r.z - dir[1] * .32 - dir[0] * (L ? -.42 : .42), fn: () => { this.held = null; if (type === 'shot') this.shoot(p, extra.aim || 0, pw, extra.kind || 'normal', extra); else this.pass(p, type, dir, pw, extra); } };
      this.setPieceRuns(T, r.type);
    };
    if (c) {
      const i = c.state, mag = hyp(i.x, i.z); if (r.type !== 'penalty') { if (mag > .3) { const w = Math.atan2(i.x, i.z); r.aim += cl(wrap(w - r.aim), -1, 1) * dt * (r.type === 'free' || r.type === 'corner' ? 1.7 : 6); } if (r.type === 'corner' || r.type === 'throw') r.aim = r.aim0 + cl(wrap(r.aim - r.aim0), -1.25, 1.25); p.yaw = r.aim; }
      else { r.pz = cl((r.pz || 0) + (i.z) * dt * 1.6, -1, 1); }
      const dir = [Math.sin(r.aim), Math.cos(r.aim)], rel = i.release, pk = i.pk;
      if (pk && pk.k === 'shot' && r.type === 'penalty' && r.t > .2) { fire('shot', [T.dir, 0], pk.p, { aim: pk.z / GH, at: { z: pk.z, y: pk.y }, pen: 1, curl2: pk.c }); return; }
      if (rel && r.t > .35) {
        if (r.type === 'kickoff') fire('ground', r.mate ? this.dirTo(b, r.mate) : dir, .2, { to: r.mate });
        else if (r.type === 'penalty') { if (rel.btn === 'shoot' || rel.btn === 'pass') fire('shot', [T.dir, r.pz * .25], rel.power, { aim: r.pz, pen: 1, kind: i.finesse ? 'finesse' : 'normal' }); }
        else if (rel.btn === 'shoot') { if (r.type === 'throw') fire('ground', dir, .3); else { const gx = T.dir * HX, zz = b.z + dir[1] / Math.max(.2, Math.abs(dir[0])) * Math.abs(gx - b.x); fire('shot', dir, rel.power, { aim: cl(zz / GH, -1.6, 1.6), free: 1, kind: 'finesse', curl: i.mod ? -1 : 1 }); } }
        else fire(rel.btn === 'through' ? 'through' : rel.btn === 'lob' ? 'lob' : 'ground', dir, rel.power, { throwin: r.type === 'throw' });
      }
    }
    if (!c && r.t > (r.type === 'kickoff' ? .9 : r.type === 'penalty' ? 2.2 : r.type === 'throw' ? .9 : 1.5) + (this.opp(T).controller ? .5 : 0)) {
      const mates = this.on(T).filter((q) => q !== p), gd = hyp(T.dir * HX - b.x, b.z);
      if (r.type === 'kickoff') fire('ground', this.dirTo(b, r.mate || mates[0]), .2, { to: r.mate || mates[0] });
      else if (r.type === 'penalty') fire('shot', [T.dir, 0], .55 + rand() * .25, { aim: (rand() < .5 ? -1 : 1) * (rand() < .14 ? .1 : .70 + rand() * .30), pen: 1 });
      else if (r.type === 'free' && gd < 29 && Math.abs(b.z) < 18) { const a = (rand() < .5 ? -1 : 1) * .8; fire('shot', this.dirTo(b, { x: T.dir * HX, z: a * 3 }), .58 + rand() * .16, { aim: a, free: 1, kind: 'finesse', curl: 1 }); }
      else if (r.type === 'corner' || (r.type === 'free' && b.x * T.dir > 22)) { const box = mates.filter((q) => q.k && hyp(T.dir * HX - q.x, q.z) < 15), q = box[Math.floor(rand() * box.length)] || mates[0]; fire('lob', this.dirTo(b, q), .5, { to: q, cross: 1 }); }
      else { const o = this.bestPass(p, true), q = o ? o.to : mates.sort((a, e) => hyp(a.x - b.x, a.z - b.z) - hyp(e.x - b.x, e.z - b.z))[0]; if (r.type === 'goalkick' && rand() < .45) { const f = mates.filter((m) => m.fx > .1), m = f[Math.floor(rand() * f.length)] || q; fire('lob', this.dirTo(b, m), .8, { to: m }); } else fire(r.type === 'throw' || !o ? 'ground' : o.type, this.dirTo(b, q), .4, { to: q, throwin: r.type === 'throw' }); }
    }
  }
  /** a human keeper: the stick picks a side, a swipe picks the spot */
  penKeeper(r, T) { const K = this.opp(T), c = this.boss(K, K.players[0]); if (!c || r.saved) return; const i = c.state; if (i.pk && i.pk.k === 'save') { r.saved = { z: i.pk.z, y: i.pk.y }; return; } r.guess = Math.abs(i.z) > .4 ? Math.sign(i.z) : r.guess || 0; }
  setPieceRuns(T, type) { if (type !== 'corner') return; const s = Math.sign(this.ball.z) || 1; let n = 0; for (const p of this.on(T)) if (p.k && hyp(T.dir * HX - p.x, p.z) < 16 && p !== this.rs.taker) { const S = [[6, 3.4], [9.6, -.6], [8.4, -5.6], [11.4, 2.4], [10.4, -3.4]][n++ % 5]; p.run = { x: T.dir * (HX - S[0] + gauss() * .5), z: s * S[1] + gauss() * .7, t: 1.6 }; } }
  dirTo(a, b) { const x = b.x - a.x, z = b.z - a.z, l = hyp(x, z) || 1; return [x / l, z / l]; }
  contact(n) { return { shoot: .4, pass: .3, lob: .4 }[n]; }

  // ------------------------------------------------------------ movement
  move(p, dt) {
    const s0 = hyp(p.vx, p.vz); if (!p.act || !p.act.root) { this.keepIn(p); this.body(p, dt); } else if (p.act.yaw !== undefined) p.yaw = wrap(p.yaw + cl(wrap(p.act.yaw - p.yaw), -14 * dt, 14 * dt));
    p.x += p.vx * dt; p.z += p.vz * dt; const s = hyp(p.vx, p.vz); p.dist += s * dt; p.speed = s; p.accel = (s - s0) / dt;
    p.x = cl(p.x, -HX - 4, HX + 4); p.z = cl(p.z, -HZ - 4, HZ + 4);
    const run = s / this.vmax(p); this.breathe(p, run, dt); this.tire(p, run, dt); if (run > .9 && p.stam < .3 && !p.hurt && p.k && this.o.injuries !== false && rand() < dt * .0012 * 180 / this.halfLen) this.injure(p);
    p.cool = Math.max(0, p.cool - dt); p.stun = Math.max(0, p.stun - dt); p.since += dt; if (p.lock) p.lock = Math.max(0, p.lock - dt);
  }
  collide(dt) {
    const A = this.teams[0].players, B = this.teams[1].players, all = A.concat(B);
    for (let i = 0; i < all.length; i++) { const a = all[i]; if (a.off) continue; for (let j = i + 1; j < all.length; j++) { const b = all[j]; if (b.off) continue; const dx = b.x - a.x, dz = b.z - a.z, m = .58; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = hyp(dx, dz); if (d >= m || d < 1e-4 || a.y > .5 || b.y > .5) continue; const down = (q) => q.act && (q.act.type === 'slide' || q.act.type === 'fall' || q.act.type === 'dive'); if (down(a) || down(b)) continue; const nx = dx / d, nz = dz / d, wa = a.info.phy + (a.act ? 10 : 0), wb = b.info.phy + (b.act ? 10 : 0), pen = (m - d) * .5, ka = wb / (wa + wb) * 2, kb = 2 - ka; a.x -= nx * pen * ka; a.z -= nz * pen * ka; b.x += nx * pen * kb; b.z += nz * pen * kb; const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv < 0) { const duel = a.T !== b.T && (this.owner === a || this.owner === b), im = -rv * (duel ? .42 : .12); if (!duel) { const sd = (b.vx - a.vx) * -nz + (b.vz - a.vz) * nx < 0 ? 1 : -1; a.x -= -nz * sd * pen * .8; a.z -= nx * sd * pen * .8; b.x += -nz * sd * pen * .8; b.z += nx * sd * pen * .8; } a.vx -= nx * im * ka; a.vz -= nz * im * ka; b.vx += nx * im * kb; b.vz += nz * im * kb; if (a.T !== b.T && -rv > 3.2) this.emit('bump', { v: -rv, p: a, q: b }); } } }
  }

  // ------------------------------------------------------------ actions
  stepAct(p, dt) {
    const a = p.act; a.t += dt; if (a.tick) a.tick(a, dt); if (a.at !== undefined && !a.done && a.t >= a.at) { a.done = true; a.fn && a.fn(); } if (a.t >= a.dur) { if (p.act === a) p.act = null; if (a.type === 'header' || a.type === 'catch') p.y = 0; }
  }
  startKick(p, clip, wind, dir, fn) {
    const b = this.ball, yaw = yawOf(dir[0], dir[1]); let L = p.info.foot === 'L'; const side = Math.sin(yaw) * (b.z - p.z) - Math.cos(yaw) * (b.x - p.x); // >0: ball on the right
    if (Math.abs(side) > .18) { L = side < 0; } const weak = (L ? 'L' : 'R') !== p.info.foot; p.weak = weak;
    this.anim(p, clip + (L ? 'M' : ''), { start: this.contact(clip) - wind, in: .07 });
    const sp = hyp(p.vx, p.vz), keep = clip === 'shoot' ? .72 : .86; p.act = { type: 'kick', t: 0, dur: wind + (clip === 'shoot' ? .3 : .16), at: wind, yaw, fn: () => { if (this.phase !== 'play') return; if (hyp(b.x - p.x, b.z - p.z) < 1.5 && b.y < 2.4 && (this.owner === p || !this.owner)) fn(); else { this.owner === p && (this.owner = null); } } };
    p.wx = p.vx * keep; p.wz = p.vz * keep; p.kicking = clip;
    if (b.y < .5 && this.owner === p) { // roll the ball to where the foot will meet it
      const px = p.x + (p.vx + p.wx) / 2 * wind, pz = p.z + (p.vz + p.wz) / 2 * wind, f = .36, sd = L ? .16 : -.16, tx = px + dir[0] * f + dir[1] * sd, tz = pz + dir[1] * f - dir[0] * sd; let vx = (tx - b.x) / wind, vz = (tz - b.z) / wind; const v = hyp(vx, vz), m = sp + 5; if (v > m) { vx *= m / v; vz *= m / v; } b.roll(vx, vz);
    }
  }
  launch(p, vx, vy, vz, spin, kind) {
    const b = this.ball; b.vx = vx; b.vy = vy; b.vz = vz; b.wx = spin[0]; b.wy = spin[1]; b.wz = spin[2]; if (b.y < R) b.y = R; this.owner = null; this.held = null; this.kickId++; this.lastTouch = p; this.lastKicker = p; p.lock = .45; this.pathT = 0; this.kickT = this.t; this.shot = null; this.emit('kick', { v: hyp(vx, vy, vz), kind, p }); this.markOffside(p);
  }
  markOffside(p) {
    this.offside = null; if (this.noOffside) { this.noOffside = false; return; } const T = p.T, d = T.dir, O = this.on(this.opp(T)).map((q) => q.x * d).sort((a, b) => b - a), line = Math.max(O.length > 1 ? O[1] : 99, this.ball.x * d, 0); const s = this.on(T).filter((q) => q !== p && q.x * d > line + .35); if (s.length) this.offside = { set: s, team: T.i };
  }
  err(p, stat, k) { let near = 9; for (const q of this.opp(p.T).players) if (!q.off) near = Math.min(near, hyp(q.x - p.x, q.z - p.z)); const pr = cl((2.2 - near) / 1.6, 0, 1); return k * (1.32 - stat / 100) * (1 + pr * .55 + hyp(p.vx, p.vz) * .035 + (p.weak ? .3 : 0) + (1 - p.stam) * .3) * (p.T.controller ? .66 * (1 - .15 * Math.max(0, this.flow * this.even)) : this.level.err * (1 + .2 * this.ease(p.T))); }

  pass(p, type, dir, power, o = {}) {
    const b = this.ball, T = p.T, thr = o.throwin; this.passSeat = this.seatOf(p); let to = o.to || this.findReceiver(p, dir, power, type); if (to && to.off) to = null;
    let tx, tz, v; const e = gauss() * this.err(p, p.info.pas, thr ? .03 : .075) * (type === 'lob' && p.tr.has('long') || type === 'through' && p.tr.has('vision') ? .55 : 1);
    const spd = (q) => hyp(q.vx, q.vz); let D;
    if (type === 'ground' || type === 'driven') {
      if (to) { const m = this.meet(p, to, type, power); tx = m.x; tz = m.z; v = m.v; } else { D = 8 + power * 26; tx = b.x + dir[0] * D; tz = b.z + dir[1] * D; v = groundPass(b.s, D, 3.5).v0; }
      if (thr) return this.throwBall(p, tx, tz, to, power);
      const a = Math.atan2(tx - b.x, tz - b.z) + e, vv = Math.min(30, v * (1 + gauss() * .03)); this.launch(p, Math.sin(a) * vv, 0, Math.cos(a) * vv, [Math.cos(a) * vv * .4 / R, 0, -Math.sin(a) * vv * .4 / R], 'pass');
    } else if (type === 'through') {
      const d = T.dir; if (to) { // solve for a meeting point in front of the runner
        let rx = dir[0], rz = dir[1]; const s = spd(to); if (s > 2) { rx = to.vx / s * .5 + dir[0] * .3 + d * .5; rz = to.vz / s * .5 + dir[1] * .3; } else { rx = d + dir[0] * .3; rz = dir[1] * .5; } const l = hyp(rx, rz) || 1; rx /= l; rz /= l; let best = null; const vm = this.vmax(to) * .94;
        for (let L = 4; L < 26; L += 1.5) { const x = to.x + rx * L, z = to.z + rz * L; if (Math.abs(x) > HX - 2 || Math.abs(z) > HZ - 2.6) break; const q = groundPass(b.s, Math.max(4, hyp(x - b.x, z - b.z)), 3.8), tr = .15 + Math.max(0, L - s * .3) / vm; const c = Math.abs(q.t - tr) + (power > .05 ? Math.abs(L - (5 + power * 17)) * .05 : 0); if (!best || c < best.c) best = { c, x, z, v: q.v0 }; } if (!best) best = { x: cl(to.x + d * 3, -HX + 3, HX - 3), z: cl(to.z, -HZ + 2.6, HZ - 2.6), v: 14 }; tx = best.x; tz = best.z; v = best.v;
      } else { D = 10 + power * 24; tx = b.x + dir[0] * D; tz = b.z + dir[1] * D; v = groundPass(b.s, D, 3).v0; }
      if (thr) return this.throwBall(p, tx, tz, to, power);
      if (o.loft) return this.loft(p, tx, tz, .62, to, e); const a = Math.atan2(tx - b.x, tz - b.z) + e; this.launch(p, Math.sin(a) * v, 0, Math.cos(a) * v, [Math.cos(a) * v * .4 / R, 0, -Math.sin(a) * v * .4 / R], 'pass'); if (to) to.run = { x: tx, z: tz, t: 2.5 };
    } else { // lob or cross
      const gx = T.dir * HX, wide = Math.abs(b.z) > 13 && Math.abs(gx - b.x) < 30; const cross = o.cross || (wide && !o.to && dir[1] * -Math.sign(b.z) > -.2);
      if (cross && !o.to) to = this.boxMate(p, power) || to;
      if (to) { const d0 = hyp(to.x - b.x, to.z - b.z), t = .9 + d0 * .045; tx = cl(to.x + to.vx * t * .7, -HX + 3, HX - 3); tz = cl(to.z + to.vz * t * .7, -HZ + 3, HZ - 3); if (cross) { const near = tz * Math.sign(b.z) > 2; tx = gx - T.dir * lerp(cl(Math.abs(gx - tx), near ? 5.6 : 8, 12.5), near ? 6.4 : 9.4, .4); tz = cl(tz * .86, -8.5, 8.5); } } else { D = 14 + power * 40; tx = b.x + dir[0] * D; tz = b.z + dir[1] * D; }
      if (thr) return this.throwBall(p, tx, tz, to, power + .3); this.loft(p, tx, tz, (cross ? .44 : .55) - (o.whip ? .11 : 0), to, e, cross ? 1.7 : R); if (to && cross) to.run = { x: tx, z: tz, t: 2.4 };
    }
    this.afterPass(p, to);
  }
  /** where and how hard to play it to a moving mate: into his stride, to the side away from his marker, never off the pitch */
  meet(p, to, type = 'ground', power = 0) {
    const b = this.ball; let tx = to.x, tz = to.z, v = 14; const arr = (D) => type === 'driven' ? 12.5 : 7.4 + D * .085 + power * 2.5, s = hyp(to.vx, to.vz), k = s > 6 ? .92 : .8; for (let n = 0; n < 3; n++) { const D = Math.max(3, hyp(tx - b.x, tz - b.z)), g = groundPass(b.s, D, arr(D)); v = g.v0; const t = Math.min(1.7, g.t); tx = to.x + to.vx * t * k; tz = to.z + to.vz * t * k; }
    let q = null, m = 3.2; for (const o of this.opp(p.T).players) if (!o.off) { const e = hyp(o.x - tx, o.z - tz); if (e < m) { m = e; q = o; } } if (q) { const l = m || 1, f = .7 * (1 - m / 3.2) + .15; tx += (tx - q.x) / l * f; tz += (tz - q.z) / l * f; }
    tx = cl(tx, -HX + 2.5, HX - 2.5); tz = cl(tz, -HZ + 2, HZ - 2); const D = Math.max(3, hyp(tx - b.x, tz - b.z)); return { x: tx, z: tz, v: groundPass(b.s, D, arr(D)).v0 };
  }
  /** the man in the box a cross with this power is meant for, or null when the ball is not wide */
  boxMate(p, pw) { const b = this.ball, gx = p.T.dir * HX; if (Math.abs(b.z) < 13 || Math.abs(gx - b.x) > 30) return null; return this.on(p.T).filter((q) => q !== p && q.k && Math.abs(gx - q.x) < 19 && Math.abs(q.z) < 15).sort((a, q) => this.crossScore(q, b, pw) - this.crossScore(a, b, pw))[0] || null; }
  crossScore(q, b, pw) { const far = -q.z * Math.sign(b.z); return -Math.abs(far - (pw - .4) * 16) - this.oppNear(q) * -.8; }
  oppNear(q) { let m = 99; for (const o of this.opp(q.T).players) if (!o.off) m = Math.min(m, hyp(o.x - q.x, o.z - q.z)); return m; }
  loft(p, tx, tz, ang, to, e, h = R) { const b = this.ball, D = cl(hyp(tx - b.x, tz - b.z), 7, 68), a = Math.atan2(tx - b.x, tz - b.z) + e; ang += D < 16 ? .2 : 0; const s = loftSpeed(b.s, D * (1 + gauss() * this.err(p, p.info.pas, .06)), ang, 9, h), c = Math.cos(ang) * s.v; this.launch(p, Math.sin(a) * c, Math.sin(ang) * s.v, Math.cos(a) * c, [-Math.cos(a) * 9, gauss() * 3, Math.sin(a) * 9], 'lob'); if (to) to.run = { x: tx, z: tz, t: s.t }; this.afterPass(p, to); }
  throwBall(p, tx, tz, to, power) { const b = this.ball; b.y = 2.15; b.z = cl(b.z, -HZ, HZ); const D = cl(hyp(tx - b.x, tz - b.z), 3, 26), a = Math.atan2(tx - b.x, tz - b.z), ang = .12 + D * .012, h = 2.15 - .6; let v = Math.sqrt(9.81 * D * D / (2 * Math.cos(ang) ** 2 * (D * Math.tan(ang) + h))); this.launch(p, Math.sin(a) * Math.cos(ang) * v, Math.sin(ang) * v, Math.cos(a) * Math.cos(ang) * v, [0, 0, 0], 'throw'); this.afterPass(p, to); }
  afterPass(p, to) { const T = p.T; if (this.passDone === this.kickId) return; this.passDone = this.kickId; this.target = to || null; T.st.pass++; p.passN++; this.passFrom = p; if (T.controller && to && to.k) this.setActive(T, to, this.passSeat); if (p.oneTwo) { p.oneTwo = false; p.run = { x: cl(p.x + T.dir * 16, -HX + 3, HX - 4), z: p.z + gauss() * 2, t: 2.6 }; } }

  shoot(p, aim, power, kind = 'normal', o = {}) {
    const b = this.ball, T = p.T, gx = T.dir * HX, D = Math.max(3, hyp(gx - b.x, b.z)), K = this.opp(T).players[0], sho = p.info.sho; let tz, ty, v, spin = [0, 0, 0]; if (o.at) return this.placed(p, o, power, gx, D);
    const dx = Math.abs(gx - b.x), ang = Math.abs(Math.atan2(GH - b.z, dx) - Math.atan2(-GH - b.z, dx)), xg = o.pen ? .76 : shotP(D, ang) * (o.header ? .42 : 1);
    if (aim === null) { aim = K && K.z > 0 ? -.72 : .72; } tz = aim * (GH - .5); ty = .3 + Math.pow(power, 1.35) * 2.15; if (power > .82) ty += (power - .82) * 7 * (.4 + rand());
    let er = this.err(p, sho, o.pen ? .040 : .165) * (o.header ? this.oppNear(p) < 1.3 ? 2.7 : 1.9 : 1); if (D > 20 && p.tr.has('far') || o.free && p.tr.has('fk') || o.header && p.tr.has('head')) er *= .66; if (kind === 'finesse' && p.tr.has('curl')) er *= .7; const dev = Math.abs(wrap(yawOf(gx - b.x, tz - b.z) - p.yaw)); if (!o.pen && !o.free) er *= 1 + Math.min(1, dev / 1.6) * .7;
    if (kind === 'finesse') { v = 18.5 + power * 7 + (sho - 70) * .05; ty = .5 + power * 2.0; spin = [0, Math.sign(o.free ? tz - b.z || 1 : -tz || 1) * T.dir * (28 + sho * .22) * (o.curl || 1), 0]; er *= .82; }
    else if (kind === 'chip') { v = 0; } else if (kind === 'power') { v = 25 + power * 8 + (sho - 70) * .07; er *= 1.5; ty = .3 + power * 1.8; const s = 10; spin = [(tz - b.z) / D * s, 0, -(gx - b.x) / D * s]; }
    else if (kind === 'low') { v = 21.5 + power * 9 + (sho - 70) * .08; ty = .12 + rand() * .25; er *= 1.08; } else v = 20 + power * 9.5 + (sho - 70) * .08; if (o.header) { v = 9.5 + power * 5 + p.info.phy * .04; ty = Math.min(ty, .4 + rand() * 1.6); }
    if (o.free && kind === 'finesse') { ty = .9 + power * 1.9; v = 21 + power * 6; spin[0] = (tz - b.z) / D * 12; spin[2] = -(gx - b.x) / D * 12; }
    T.st.shots++; p.shots++; T.st.xg += xg; this.surge = cl(this.surge + (T.controller ? 1 : -1) * xg * 1.6, -1.5, 1.5); const kid = this.kickId;
    if (kind === 'chip') { const s = loftSpeed(b.s, Math.max(6, D + .6), .82, 14), a = Math.atan2(gx - b.x, tz * .5 - b.z) + gauss() * er * .6; this.launch(p, Math.sin(a) * Math.cos(.82) * s.v, Math.sin(.82) * s.v, Math.cos(a) * Math.cos(.82) * s.v, [-Math.cos(a) * 14, 0, Math.sin(a) * 14], 'shot'); }
    else { const oz = gauss() * er * D * .9, oy = gauss() * er * D * .55; const k = aimKick(b, gx, Math.max(.15, ty + oy), tz + oz, v, spin); this.launch(p, k.vx, k.vy, k.vz, spin, 'shot'); }
    this.shot = { by: p, T, t: this.t, xg, pen: o.pen, on: false, dec: null }; this.target = null; this.emit('shot', { team: T.i, xg, by: p, v: hyp(b.vx, b.vy, b.vz) });
  }

  /** a penalty drawn with the finger: hits the chosen spot, less surely the harder it is struck */
  placed(p, o, power, gx, D) {
    const b = this.ball, T = p.T, sho = p.info.sho, c = o.curl2 || 0, over = Math.max(0, power - .80), er = (.20 + over * 3.4) * (1.35 - sho / 100) * (c ? .82 : 1) * (p.stam < .4 ? 1.2 : 1); let v = 15.5 + power * 14.5 + (sho - 70) * .06; if (c) v *= .92; const spin = c ? [0, c * T.dir * 34 * -1, 0] : [0, 0, 0];
    const z = o.at.z + gauss() * er * 2.1, y = Math.max(.13, o.at.y + gauss() * er * 1.25 + over * over * 22 * rand()); T.st.shots++; p.shots++; T.st.xg += .76; const k = aimKick(b, gx, y, z, v, spin); this.launch(p, k.vx, k.vy, k.vz, spin, 'shot'); this.shot = { by: p, T, t: this.t, xg: .76, pen: 1, on: false, dec: null }; this.target = null; this.emit('shot', { team: T.i, xg: .76, by: p, v });
  }

  // ------------------------------------------------------------ ball possession
  gain(p, first) {
    const prev = this.lastTouch, b = this.ball; if (this.offside && this.offside.set.includes(p) && prev && prev.T === p.T) { p.T.st.off++; this.offside = null; this.stop('free', 1 - p.T.i, p.x, p.z, { why: 'offside', hold: 1.6 }); return; }
    if (this.passFrom && this.passDone === this.kickId && this.passFrom.T === p.T && p !== this.passFrom) { this.passFrom.T.st.passOk++; this.passFrom.passOk++; this.passFrom.rating += .022; } this.passFrom = null; if (prev && prev.T !== p.T) this.emit('turnover', { team: p.T.i });
    this.offside = null; this.owner = p; this.lastTouch = p; this.target = null; this.shot = null; p.run = null; p.dec = .12 + rand() * .15; p.gainT = this.t; if (p.k) this.setActive(p.T, p); if (first) this.firstTouch(p); this.kickId++;
  }
  firstTouch(p) { const b = this.ball, rv = hyp(b.vx - p.vx, b.vy, b.vz - p.vz); if (b.y > .9) this.anim(p, 'chest', { in: .05 }); else if (rv > 5) this.anim(p, 'trap' + (p.info.foot === 'L' ? 'M' : ''), { in: .05, w: .8 }); const heavy = Math.max(0, rv - 11) * .055 * (1.25 - p.info.dri / 100) * (.6 + rand()) * (this.isUser(p) ? 1 - .4 * this.help : 1); b.vy = Math.min(0, b.vy); if (b.y > .5) b.vy = -1; this.touch(p, heavy); }
  touch(p, extra = 0) {
    this.keepIn(p); const b = this.ball, ws = hyp(p.wx, p.wz), s = hyp(p.vx, p.vz); p.since = 0;
    if (ws < .4) { const f = .42, tx = p.x + p.vx * .25 + Math.sin(p.yaw) * f, tz = p.z + p.vz * .25 + Math.cos(p.yaw) * f; let vx = (tx - b.x) / .28, vz = (tz - b.z) / .28; const v = hyp(vx, vz); if (v < .5 && s < .5) { vx = vz = 0; } b.roll(vx, vz); p.touchT = .28; return; }
    const T = lerp(.27, .46, cl(s / 8.5, 0, 1)); let x = p.x, z = p.z, vx = p.vx, vz = p.vz; for (let i = 0; i < 7; i++) { const v = this.stepVel(p, vx, vz, p.wx, p.wz, T / 7); vx = v[0]; vz = v[1]; x += vx * T / 7; z += vz * T / 7; }
    const dx = p.wx / ws, dz = p.wz / ws, lead = .40 + .052 * s + extra + (p.sprint ? (.55 + rand() * .5) * (1.25 - p.info.dri / 100) : 0), sd = p.info.foot === 'L' ? .1 : -.1; const tx = x + dx * lead + dz * sd; let tz = z + dz * lead - dx * sd; if (Math.abs(p.wz) < ws * .8) tz = cl(tz, -HZ + .45, HZ - .45);
    const ex = tx - b.x, ez = tz - b.z, D = hyp(ex, ez), v = Math.min(D / T + .55 * T, s + 5.5); if (D > .01) { let rz = ez / D * v; if (Math.abs(p.wz) < ws * .8) { const m = Math.max(-.6, (HZ - .6 - Math.abs(b.z)) / 1.3), sg = Math.sign(b.z); if (rz * sg > m) rz = sg * m; } b.roll(ex / D * v, rz); } p.touchT = T; if (s > 1.5) this.emit('touch', { v });
  }
  dribble(p, dt) {
    const b = this.ball, d = hyp(b.x - p.x, b.z - p.z); p.touchT -= dt; if (p.act && p.act.type === 'kick') return; if (p.act && p.act.type !== 'skill') { if (d > 1.4) this.owner = null; return; }
    const ws = hyp(p.wx, p.wz), bs = hyp(b.vx, b.vz); let turn = 0; if (ws > .5 && bs > .5) turn = Math.abs(wrap(Math.atan2(p.wx, p.wz) - Math.atan2(b.vx, b.vz)));
    const lim = p.knock ? 7 : 2.3; if (d > lim || b.y > 1.2) { this.owner = null; p.knock = false; return; } if (p.knock) { if (p.since > .35 && d < .8) p.knock = false; else return; }
    if ((p.touchT <= 0 || (turn > .45 && p.since > .14) || (ws > .5 && bs < .5 && p.since > .1) || (ws < .4 && bs > 1.2 && p.since > .16)) && d < 1.15 && b.y < .7) this.touch(p); else if (ws < .4 && d < .7 && bs > .3) { const k = 1 - 9 * dt; b.roll(b.vx * k, b.vz * k); }
  }
  knockOn(p) { this.keepIn(p); const b = this.ball, ws = hyp(p.wx, p.wz) || 1, s = hyp(p.vx, p.vz); const v = s + 5.2; let rz = p.wz / ws * v; if (Math.abs(p.wz) < ws * .8) { const m = Math.max(-.4, (HZ - .7 - Math.abs(b.z)) / 1.5), sg = Math.sign(b.z); if (rz * sg > m) rz = sg * m; } b.roll(p.wx / ws * v, rz); p.knock = true; p.since = 0; p.touchT = .8; this.emit('kick', { v: 8, kind: 'touch' }); }

  // ------------------------------------------------------------ tackles
  tackle(p, slide) {
    if (p.act || p.cool > 0 || p.stun > 0) return; const b = this.ball, dx = b.x + b.vx * .12 - p.x, dz = b.z + b.vz * .12 - p.z, d = hyp(dx, dz) || 1; let ux = dx / d, uz = dz / d; if (d > 5 || hyp(p.wx, p.wz) > 1 && d > 3.2) { const s = hyp(p.wx, p.wz) || 1; ux = p.wx / s; uz = p.wz / s; if (s < .5) { ux = Math.sin(p.yaw); uz = Math.cos(p.yaw); } }
    const s0 = hyp(p.vx, p.vz), y = yawOf(ux, uz), L = p.info.foot === 'L';
    if (slide) { const v = cl(s0 + 1.4, 5.2, 8.6); this.anim(p, 'slide' + (L ? 'M' : ''), { in: .05 }); this.emit('slide', { p }); p.cool = 1.5; p.act = { type: 'slide', t: 0, dur: 1.15, root: true, yaw: y, hit: false, tick: (a, dt) => { const k = a.t < .5 ? v * (1 - a.t * .9) : Math.max(0, v * .55 * (1 - (a.t - .5) * 3)); p.vx = ux * k; p.vz = uz * k; if (a.t > .07 && a.t < .62 && !a.hit) this.tryWin(p, a, 1.05, true); } }; }
    else { const v = Math.max(s0, Math.min(5.6, d * 4.5 + 1)); this.anim(p, 'tackle' + (L ? 'M' : ''), { in: .05 }); p.cool = .55; p.act = { type: 'tackle', t: 0, dur: .42, root: true, yaw: y, hit: false, tick: (a, dt) => { const k = a.t < .2 ? v : v * Math.max(0, 1 - (a.t - .2) * 4.5); p.vx = ux * k; p.vz = uz * k; if (a.t > .04 && a.t < .27 && !a.hit) this.tryWin(p, a, .78, false); } }; }
  }
  tryWin(p, a, reach, slide) {
    const b = this.ball, o = this.owner, fx = p.x + Math.sin(p.yaw) * reach * .7, fz = p.z + Math.cos(p.yaw) * reach * .7; const bd = hyp(b.x - fx, b.z - fz), rad = slide ? .62 : .60;
    let v = null; for (const q of this.opp(p.T).players) if (!q.off && q.y < .3 && !(q.act && q.act.type === 'fall')) { const d = hyp(q.x - fx, q.z - fz); if (d < (slide ? .50 : .34) && (!v || d < v.d)) v = { q, d }; }
    if (bd < rad && b.y < .6 && (!o || o.T !== p.T) && !this.held) {
      let pr = 1; if (o) { const behind = Math.cos(wrap(o.yaw - p.yaw)) > .55 && ((o.x - p.x) * Math.sin(o.yaw) + (o.z - p.z) * Math.cos(o.yaw)) > .25; pr = .55 + (p.info.def - o.info.dri) / 120 + (slide ? .1 : 0) + (p.T.controller ? .19 : (this.level.tackle - 1) * .12 - .08 * this.ease(p.T)) - (o.info.dri > 78 && hyp(o.vx, o.vz) > 5 ? .06 : 0) - (o.act && o.act.type === 'skill' ? o.act.safe : 0) - (o.tr.has('drib') ? .10 : 0) + (p.tr.has('wall') ? .10 : 0) - (o.shield && behind ? .34 : behind ? .12 : 0) + (hyp(o.vx, o.vz) < 1.5 && this.t - (o.gainT || 0) > 1 ? .26 : 0); pr = cl(pr, .22, .95); }
      a.hit = true;
      if (rand() < pr) { p.T.st.tackles++; p.rating += .12; p.tackles++; this.emit('tackle', { team: p.T.i, p, q: o || null }); const was = o; if (o) { o.stun = .35; o.lock = .5; this.owner = null; } this.lastTouch = p; this.kickId++; this.pathT = 0; if (slide || rand() < .38) { const an = p.yaw + gauss() * .7, s = slide ? 6 + rand() * 3 : 4 + rand() * 2; b.roll(Math.sin(an) * s, Math.cos(an) * s); if (slide) b.vy = rand() * 2; this.kickId++; this.shot = null; } else { this.gain(p, false); b.roll(p.vx * .6 + Math.sin(p.yaw) * 1.2, p.vz * .6 + Math.cos(p.yaw) * 1.2); p.touchT = .2; p.act && (p.act.dur = Math.min(p.act.dur, a.t + .1)); } if (v && slide && was === v.q && rand() < .5) this.fallDown(v.q, .9); return; }
      if (v && rand() < .5) this.foulCheck(p, v.q, slide, .20); if (p.stun < .5) p.stun = .5; return;
    }
    if (v && a.t > .1) { a.hit = true; this.foulCheck(p, v.q, slide, slide ? .85 : .30); }
  }
  fallDown(p, k = 1) { if (p.act && p.act.type === 'fall') return; if (this.owner === p) this.owner = null; this.anim(p, 'fall', { rate: 1.15 / k, in: .06 }); p.act = { type: 'fall', t: 0, dur: 1.75 * k, root: true, tick: () => { p.vx *= .94; p.vz *= .94; } }; }
  injure(p) { p.hurt = 1; p.T.out.push(p.info.id); this.emit('injury', { p }); }
  /** the bench reacts by itself for computer teams (and for a locked single player's team) */
  autoSubs() {
    const min = this.minute().m; for (const T of this.teams) { if (T.controller && !T.lock) continue; if (this.training || this.pens) continue; const max = min > 54 ? (min > 74 ? 5 : 3) : 5, L = T.players.filter((p) => p.k && !p.off && !p.sent && p !== T.lock && (p.hurt || (min > 54 && p.stam < .56))).sort((a, b) => b.hurt - a.hurt || a.stam - b.stam).slice(0, 2);
      for (const p of L) { if (T.subs >= max) break; const kind = (r) => /B/.test(r) ? 0 : /M/.test(r) && r !== 'LM' && r !== 'RM' ? 1 : 2; let b = -1, s = -1e9; T.bench.forEach((q, i) => { if (q.used || q.pos === 'GK') return; const v = -Math.abs(kind(q.pos) - kind(p.role)) * 20 + q.dri * .3 + q.pas * .3 + q.def * .2 + q.sho * .2; if (v > s) { s = v; b = i; } }); if (b >= 0 && (p.hurt || kind(T.bench[b].pos) === kind(p.role))) this.substitute(T, p.k, b); } }
  }
  foulCheck(p, v, slide, prob) {
    const behind = Math.cos(wrap(v.yaw - p.yaw)) > .4; if (rand() > prob * (behind ? 1.35 : 1)) { p.stun = .25; return; } this.fallDown(v); p.T.st.fouls++; if (this.o.injuries !== false && !v.hurt && v.k && rand() < (slide ? .06 : .012)) this.injure(v); let card = null; const r = rand(), last = Math.abs(-p.T.dir * HX - v.x) < 22 && this.on(p.T).filter((q) => q.k && q !== p && (q.x + 1) * p.T.dir < v.x * p.T.dir).length === 0; if (slide && behind && r < .10 || last && slide && r < .35) card = 'red'; else if (slide && r < (behind ? .6 : .3) || !slide && r < .10) card = 'yellow';
    if (card === 'yellow') { p.T.st.yellow++; if (++p.yellow >= 2) card = 'red'; } if (card === 'red') { p.T.st.red++; p.sent = true; } if (card) this.cards.push({ p, id: p.info.id, card, min: Math.ceil(this.minute().m) });
    const T = v.T, inBox = v.x * T.dir > HX - 16.5 && Math.abs(v.z) < 20.16; if (!inBox && card !== 'red' && this.playOn(v, p, card)) return; this.stop(inBox ? 'penalty' : 'free', T.i, v.x, v.z, { why: 'foul', card, who: p, hold: card ? 2.3 : 1.6 });
  }

  // ------------------------------------------------------------ per-tick ball work
  ballTick(dt) {
    const b = this.ball; if (this.phase === 'restart') { if (this.rs.type !== 'throw' && !this.rs.go) { b.vx = b.vy = b.vz = 0; } return; }
    if (this.held) { const g = this.held, D = g.act && g.act.type === 'dive' ? g.act : null; let hx = g.x + Math.sin(g.yaw) * .34, hz = g.z + Math.cos(g.yaw) * .34, hy = 1.12 + g.y; if (D) { const u = cl((D.t - .1) / .45, 0, 1), up = cl((D.t - 1.5) / .3, 0, 1), len = lerp(lerp(.5, 1.25, u), .1, up); hx = lerp(g.x + Math.sin(g.yaw) * .2, hx, up); hz = lerp(g.z + D.side * len, hz, up); hy = lerp(lerp(1.3, .24, cl(D.t / .72, 0, 1)), hy, up * up); } const f = D || !(g.holding < .45) ? Math.min(1, (this.t - (this.catchT ?? -1)) * 9) : Math.min(1, dt * 11); b.x = lerp(b.x, hx, f); b.z = lerp(b.z, hz, f); b.y = lerp(b.y, hy, f); b.vx = g.vx; b.vz = g.vz; b.vy = 0; this.owner = g; return; }
    if (this.owner) this.dribble(this.owner, dt);
    for (let i = 0; i < 2; i++) { b.step(dt / 2); this.contacts(dt / 2); if (this.held || this.phase !== 'play') break; }
  }
  contacts(dt) {
    const b = this.ball, o = this.owner, bs = b.speed;
    for (const T of this.teams) for (const p of T.players) {
      if (p.off || p === o) continue; const dx = b.x - p.x, dz = b.z - p.z; if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue; const d = hyp(dx, dz);
      if (p.k === 0) { if (this.keeperContact(p, d)) return; if (this.phase !== 'play') return; }
      if (p.lock > 0 || p.stun > 0) continue; const a = p.act; if (a && a.type === 'header') continue; if (a && a.type !== 'kick') continue; if (p.off) continue;
      if (o) { // loose touch: a defender nearer to the ball simply takes it
        if (o.T !== p.T && !a && d < .55 && b.y < .6) { const od = hyp(b.x - o.x, b.z - o.z); if (od > d + .28 && !(o.act && o.act.type === 'skill') && p.rolled !== this.kickId * 1e4 + Math.floor(this.t * 3)) { p.rolled = this.kickId * 1e4 + Math.floor(this.t * 3); if (rand() < (.46 + (p.info.def - o.info.dri) / 150) * (p.T.controller ? 1 : this.level.steal) * (o.T.controller ? 1 - .3 * this.help : 1)) { o.lock = .4; T.st.tackles++; p.tackles++; p.rating += .06; o.rating -= .03; this.owner = null; this.gain(p, true); return; } } } continue; }
      const back = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) < -.15, mine = this.target === p, fresh = this.t - (this.kickT || 0) < .16 && !mine, reach = back ? .45 : mine ? 1.0 : fresh ? .5 : .74; if (d > reach || b.y > 2.0) continue;
      const rv = hyp(b.vx - p.vx, b.vy * .5, b.vz - p.vz); if (this.lastKicker && this.lastKicker.T === p.T && !mine && this.shot && rv > 12) continue;
      if (b.y > 1.45) { if (d < .4 && bs > 6 && !mine) { this.deflect(p, dx, dz, d); return; } continue; }
      if (p.rolled === this.kickId) { if (d < .3 && rv > 9) { p.rolled = -1; this.deflect(p, dx, dz, d); p.rolled = this.kickId; return; } continue; } p.rolled = this.kickId;
      const same = this.lastTouch && this.lastTouch.T === p.T; let pr = same || mine ? 1.35 - rv / 60 : (this.shot ? .62 : 1.02) - rv / 32 + (p.info.def - 72) / 160 + (this.isUser(p) ? .12 : 0) - (p.T.controller ? 0 : (1 - this.level.steal) * .4) - d * .15;
      if (rand() < pr) { if (rv > 17 && !same) { this.deflect(p, dx, dz, d); return; } this.gain(p, true); return; } else if (d < .34) { this.deflect(p, dx, dz, d); return; }
    }
  }
  deflect(p, dx, dz, d) { const b = this.ball, nx = dx / (d || 1), nz = dz / (d || 1), vn = b.vx * nx + b.vz * nz; const own = -p.T.dir * b.x, S = p.k && own > HX - 24 && b.vx * p.T.dir < 0 && (this.shot && this.shot.T !== p.T ? rand() < .5 : own > HX - 19 && Math.abs(b.z) > GH + 2 && rand() < .6); if (S) { // off a shin and on its way, most often behind for a corner
      const a = (b.z > 0 ? 1 : -1) * Math.sign(b.vx) * (.3 + rand() * .55), c = Math.cos(a), s = Math.sin(a), vx = b.vx, vz = b.vz; b.vx = (vx * c - vz * s) * 1.15; b.vz = (vx * s + vz * c) * 1.15; } else if (vn < 0) { b.vx -= 1.45 * vn * nx; b.vz -= 1.45 * vn * nz; } b.vx *= .62; b.vz *= .62; b.vy = b.vy * .5 + rand() * 2.4; b.wx *= .3; b.wy *= .3; b.wz *= .3; this.lastTouch = p; this.kickId++; p.lock = .3; p.rolled = this.kickId; this.pathT = 0; this.emit('kick', { v: 9, kind: 'block' }); if (this.shot && this.shot.T !== p.T) this.shot = null; }

  // ------------------------------------------------------------ goalkeeper
  keeperContact(p, d) {
    const b = this.ball; if (this.owner && this.owner.T === p.T) return false; if (p.lock > 0) return false; const inBox = -p.x * p.T.dir > HX - 16.6 && Math.abs(p.z) < 20.2, a = p.act, bs = b.speed;
    if (this.lastTouch && this.lastTouch.T === p.T && !this.shot && b.y < .5 && this.passFrom) { if (d < .8 && !a) { this.gain(p, true); return true; } return false; }
    if (a && a.type === 'dive') { // body capsule from hips to hands
      const t = a.t, u = cl(t / .42, 0, 1), s = a.side, big = p.info.big || 1, hy = lerp(lerp(1.0, 1.15, u), lerp(1.0, .3, u), a.low), len = big * lerp(.4, 1.42, u) * (t > .75 ? .8 : 1), ex = p.x, ez = p.z + s * len, ey = t > .7 ? .3 : lerp(lerp(1.3, 1.95, u), lerp(1.2, .28, u), a.low), sx = p.x, sz = p.z - s * .3, sy = t > .7 ? .25 : hy;
      const vx = ex - sx, vy = ey - sy, vz = ez - sz, L = vx * vx + vy * vy + vz * vz, q = cl(((b.x - sx) * vx + (b.y - sy) * vy + (b.z - sz) * vz) / L, 0, 1), dd = hyp(b.x - sx - vx * q, b.y - sy - vy * q, b.z - sz - vz * q);
      if (dd < .20 + R + .06 * this.gkSkill(p) && !a.saved) { a.saved = true; if (this.shot && !this.shot.pen && rand() < cl((bs - 15) * .022 + (q - .62) * 1.15 + (q > .8 && b.y > 1.5 ? .12 : 0) - this.gkSkill(p) * .20, 0, .82)) return false; this.save(p, q, s, bs); return true; } return false;
    }
    const front = (b.x - p.x) * Math.sin(p.yaw) + (b.z - p.z) * Math.cos(p.yaw); const rch = a && a.type === 'catch' ? .85 : .62; if (d < rch && b.y < (a && a.type === 'catch' ? 2.75 : 2.1) && (front > -.2 || d < .4)) {
      if (this.owner && this.owner.T !== p.T) { if (hyp(b.x - this.owner.x, b.z - this.owner.z) < d - .1) return false; if (!inBox) return false; }
      if (!inBox) { if (b.y < 1.2) { this.gain(p, true); return true; } return false; } this.save(p, .5, Math.sign(b.z - p.z) || 1, bs); return true;
    } return false;
  }
  gkSkill(p) { return ((p.info.gk - 60) / 30 + (p.tr.has('reflex') ? .12 : 0)) * (p.T.controller ? 1 : this.level.gk); }
  save(p, q, s, bs) {
    const b = this.ball, sk = this.gkSkill(p), wasShot = this.shot; if (wasShot) { wasShot.T.st.on++; wasShot.on = true; if (wasShot.by) wasShot.by.onT++; p.T.st.saves++; p.rating += .3; }
    const hold = rand() < cl(1.12 - bs / 30 + sk * .12 - (q > .8 ? .3 : 0) - (p.act && p.act.type === 'dive' ? .18 : 0), .05, .97); this.lastTouch = p; this.owner = null; this.offside = null;
    if (hold) { this.held = p; this.catchT = this.t; p.holdT = 1.7 - p.mi.long * .6; if (p.act && p.act.type === 'dive') { p.act.dur = Math.max(p.act.t + .5, 1.7); p.act.tick = null; } p.holding = 0; this.owner = p; this.shot = null; this.target = null; this.kickId++; if (!p.act) this.anim(p, b.y > 1.5 ? 'catchHigh' : b.y > .7 ? 'catchMid' : 'catchLow', { start: .12, in: .05 }); this.emit(wasShot ? 'save' : 'catch', { team: p.T.i, held: true }); if (wasShot && rand() < .5) this.rue(wasShot.by); this.setActive(this.opp(p.T), this.opp(p.T).active); }
    else { const out = p.T.dir, v = bs * (.28 + rand() * .22); const wide = q > .66 && Math.abs(b.z) > GH - 2.2 && rand() < .75; b.vx = out * (Math.abs(b.vx) * .22 + rand() * 2.5) * (wide ? -.9 : 1); b.vz = s * (v * .6 + 2.5 + rand() * 3); b.vy = 1.5 + rand() * 3.5; if (wasShot && wasShot.pen) b.vx = out * (1.5 + rand() * 3); b.wx = b.wy = b.wz = 0; this.shot = null; this.kickId++; p.lock = .35; this.pathT = 0; this.emit('save', { team: p.T.i, held: false }); }
  }
  dive(p, dz, y, t, over = 1) { const s = Math.sign(dz) || 1, low = cl(1 - (y - .35) / 1.15, 0, 1), need = Math.max(0, Math.abs(dz) - 1.18), v = Math.min(3.9 * over + this.gkSkill(p) * .45, need / Math.max(.2, t)) * s;
    const left = (Math.sin(p.yaw) > 0 ? -1 : 1) * s > 0; // facing +x, the keeper's left is -z
    this.anim(p, left ? 'diveHigh' : 'diveHighM', { low, start: Math.max(0, .42 - Math.max(.26, t)), in: .05 }); const y0 = Math.sin(p.yaw) > 0 ? PI / 2 : -PI / 2, st = Math.max(0, .42 - Math.max(.26, t)); this.emit('dive'); p.act = { type: 'dive', t: st, dur: 1.75, root: true, side: s, low, yaw: y0, tick: (a) => { p.vz = a.t < .6 ? v : v * Math.max(0, 1 - (a.t - .6) * 3); p.vx *= .9; } }; }
  keeper(p, dt) {
    if (this.pens && p.T.i === this.pens.turn) { if (p.act) this.stepAct(p, dt); p.wx = p.wz = 0; return; }
    const T = p.T, d = T.dir, b = this.ball, gx = -d * HX, o = this.owner; p.sprint = false; p.stance = 'idle'; p.face = null;
    if (this.held === p) { p.wx = p.wz = 0; p.over = null; if (p.act) { this.stepAct(p, dt); if (p.act) { p.vx *= Math.max(0, 1 - dt * 9); p.vz *= Math.max(0, 1 - dt * 9); return; } } // finish the save and get up first
      p.stance = 'hold'; p.over = 'hold'; p.holding += dt; const c = this.boss(T, p), lx = d * -p.x, lim = HX - 1.2; p.face = yawOf(d, 0); if (lx > lim || Math.abs(p.z) > 18) { p.wx = lx > lim ? d * 1.8 : 0; p.wz = Math.abs(p.z) > 18 ? -Math.sign(p.z) * 1.8 : 0; } else if (p.holding < 1.4 && lx > HX - 9) p.wx = d * 1.9; // two or three steps out, never off the pitch
      if (c) { if (!this.isUser(p)) this.setActive(T, p); const i = c.state; if (hyp(i.x, i.z) > .3) { const nx = -(p.x + i.x * .6) * d, nz = Math.abs(p.z + i.z * .6); p.wx = nx > HX - 15.8 && nx < HX - .8 ? i.x * 2.4 : 0; p.wz = nz < 19 ? i.z * 2.4 : 0; p.face = yawOf(i.x, i.z); } if (i.release && p.holding > .4) { const r = i.release, dir = hyp(i.x, i.z) > .3 ? [i.x, i.z] : [d, 0]; this.distribute(p, r.btn === 'lob' || r.btn === 'shoot' ? 'lob' : 'ground', dir, r.power); return; } if (p.holding < 7) return; }
      if (p.holding > p.holdT) { const s = this.bestPass(p, true), m = this.on(T).filter((q) => q.k); if (s && s.score > .25 + p.mi.long * .12 - p.mi.safe * .1 && s.type !== 'lob') this.distribute(p, 'ground', this.dirTo(p, s.to), .4, s.to); else { const f = m.filter((q) => q.fx > -.1), q = f[Math.floor(rand() * f.length)] || m[0]; if (q) this.distribute(p, 'lob', this.dirTo(p, q), .8, q); else this.distribute(p, 'ground', [d, 0], .5); /* alone on the training pitch: roll it back out */ } } return; }
    p.over = null; if (p.act) { this.stepAct(p, dt); return; }
    if (this.phase === 'play' && this.shot && this.shot.pen && this.rs && this.rs.team !== T.i) this.penKeeper(this.rs, this.opp(T));
    const near = hyp(b.x - gx, b.z), sk = this.gkSkill(p), r = this.rs;
    if (this.phase === 'restart' && r.type === 'penalty' && r.team !== T.i) { p.stance = 'gkset'; p.wx = p.wz = 0; p.face = yawOf(d, 0); return; }
    const S = this.shot, vx = -b.vx * d; // positive when the ball flies to this goal
    if (!o && vx > 5 && near < 45) {
      const plane = Math.abs(p.x - gx) < 6 ? p.x : gx + d * .6, t = (b.x - plane) * d / vx; let hit = null; for (const q of this.path) if ((q.x - plane) * d <= 0) { hit = q; break; }
      if (hit && S && this.t - S.t < (S.pen ? .03 : .23 - sk * .06)) { p.stance = 'gkset'; p.wx = p.wz = 0; p.face = yawOf(d, 0); return; }
      if (hit && Math.abs(hit.z) < GH + 1.3 && hit.y < GT + .7) {
        const now = this.t - this.kickT, tt = Math.max(0, hit.t), dz = hit.z - p.z + (S ? (S.dec ?? (S.dec = gauss() * (.42 - sk * .12) * (this.level.gk < 1 && !T.controller ? 1.5 : 1))) : 0); p.face = yawOf(d, 0); p.stance = 'gkset';
        if (S && S.pen) { const user = this.boss(T, p); if (user && r.saved) { const D = r.saved, off = Math.abs(D.z - hit.z), kz = off < .55 ? hit.z : D.z; this.dive(p, Math.abs(kz - p.z) < .5 ? (kz - p.z || .4) : cl(kz - p.z, -3.2, 3.2), off < .8 ? lerp(D.y, hit.y, .6) : D.y, Math.max(.18, tt), 1.18); return; } const side = Math.sign(hit.z) || 1, mid = Math.abs(hit.z) < .95; if (!user && mid && rand() < .26) { p.wz = cl(dz * 5, -4, 4); this.anim(p, hit.y > 1.55 ? 'catchHigh' : hit.y > .7 ? 'catchMid' : 'catchLow', { in: .05 }); p.act = { type: 'catch', t: 0, dur: .6, yaw: yawOf(d, 0) }; return; } const g = user ? (r && r.guess) || 0 : mid ? (rand() < .5 ? -1 : 1) : rand() < (p.tr.has('spot') ? .74 : .62) ? side : -side; if (g) this.dive(p, g * (user ? Math.max(1.3, g === side ? Math.min(3.1, Math.abs(dz)) : 1.8) : mid ? 2.6 : Math.max(1.3, g === side ? Math.min(3.1, Math.abs(dz)) : 1.9)), mid && !user ? .8 : hit.y, tt, user ? 1.0 : .48 + rand() * .42 + this.gkSkill(p) * .10); return; }
        if (Math.abs(dz) < .75) { p.wx = 0; p.wz = cl(dz * 5, -4, 4); if (tt < .34 && !p.act) { this.anim(p, hit.y > 1.55 ? 'catchHigh' : hit.y > .7 ? 'catchMid' : 'catchLow', { in: .05 }); p.act = { type: 'catch', t: 0, dur: .55, yaw: yawOf(d, 0), tick: (a) => { p.y = hit.y > 1.9 ? Math.sin(cl(a.t / .5, 0, 1) * PI) * .42 : 0; } }; } return; }
        if (tt < .47) { if (Math.abs(dz) < 3.3) this.dive(p, dz, hit.y, tt); return; } p.wx = 0; p.wz = Math.sign(dz) * Math.min(4.6, Math.abs(dz) * 4); return;
      }
    }
    // loose balls and crosses near goal
    if (!o || o.T !== T) { const it = this.intercept(p, 2.5); const box = it && -it.x * d > HX - 15.5 - (it.y < .8 ? Math.max(0, p.mi.sweep) * 9 : 0) && Math.abs(it.z) < 17; if (!o && it && box) { let ot = 9; for (const q of this.opp(T).players) if (!q.off) { const e = this.intercept(q, 2.2); if (e) ot = Math.min(ot, e.t); } let mt = 9; if (it.y < 1) for (const q of T.players) if (!q.off && q.k) { const e = this.intercept(q, 1.2); if (e) mt = Math.min(mt, e.t); } if (it.t < ot + (it.y > 1.5 ? .12 : .02) && it.t < mt + .5 && (it.y < 1.2 || Math.abs(it.x - gx) < 6 + 1.4 * this.gkSkill(p) && Math.abs(it.z) < 7)) { this.go(p, it.x, it.z, 1); p.sprint = true; if (it.y > 1.5 && it.t < .36 && !p.act) { this.anim(p, 'catchHigh', { in: .05 }); p.act = { type: 'catch', t: 0, dur: .7, tick: (a) => { p.y = Math.sin(cl(a.t / .6, 0, 1) * PI) * .5; } }; } return; } } }
    const rush = T.rushT > 0; if (o && o.T !== T && near < 26) { let cover = 0; for (const q of T.players) if (!q.off && q.k && (q.x - b.x) * d < 0 && hyp(q.x - b.x, q.z - b.z) < 9) cover++; if (rush || (near < 19 + p.mi.sweep * 5 && cover === 0)) { const k = cl(near * .38, 2.5, 9), ux = (b.x - gx) / near, uz = b.z / near; const dist = hyp(b.x - p.x, b.z - p.z); if (dist < 3.1 && hyp(b.x - o.x, b.z - o.z) > .55) { this.go(p, b.x, b.z, 1); if (dist < 1.6) this.dive(p, b.z - p.z, .2, .2); } else if (rush) this.go(p, b.x, b.z, .9); else this.go(p, gx + ux * k, uz * k, .75); p.face = yawOf(b.x - p.x, b.z - p.z); p.stance = 'gkset'; return; } }
    const bx = (b.x - gx) * d, out = near < 30 ? cl(near * .13, .7, 3.2) : cl((bx - 30) * .22 + 3, 3, 15) * (1 + p.mi.sweep * .35), ang = Math.atan2(b.z, Math.max(3, bx)), tz = cl(Math.sin(ang) * out + b.z * .02, -3.2, 3.2), tx = gx + d * Math.max(.5, Math.cos(ang) * out); this.go(p, tx, tz, near < 30 ? .8 : .5); p.face = yawOf(b.x - p.x, b.z - p.z); if (near < 32) p.stance = 'gkset'; if (o === p) { p.face = null; if (this.t - (p.gainT || 0) > .25 && !p.act) { const P = this.bestPass(p, true), up = this.on(T).filter((q) => q.k && q.fx > -.1).sort((a, e) => this.oppNear(e) - this.oppNear(a))[0], safe = P && P.pr > .72 && P.type !== 'lob', q = safe ? P.to : up || P && P.to; if (q) { const dr = this.dirTo(b, q); this.startKick(p, safe ? 'pass' : 'lob', .15, dr, () => this.pass(p, safe ? 'ground' : 'lob', dr, .6, { to: q })); return; } } this.carrier(p, dt); }
  }
  distribute(p, type, dir, pw, to) { const b = this.ball; this.held = null; p.over = null; p.lock = .6; this.owner = null; this.noOffside = false; if (type === 'lob') { b.place(p.x + dir[0] * .6, .5, p.z + dir[1] * .6); this.anim(p, 'shoot', { start: .22, in: .05 }); p.act = { type: 'kick', t: 0, dur: .5, yaw: yawOf(dir[0], dir[1]) }; this.pass(p, 'lob', dir, Math.max(.6, pw), { to }); } else { b.place(p.x + dir[0] * .6, .35, p.z + dir[1] * .6); this.anim(p, 'throwin', { in: .05 }); p.act = { type: 'kick', t: 0, dur: .4, yaw: yawOf(dir[0], dir[1]) }; this.pass(p, 'ground', dir, pw, { to }); } }

  // ------------------------------------------------------------ rules
  rules() {
    if (this.pens) { const b = this.ball; if (Math.abs(b.x) > HX + R) { if (Math.abs(b.z) < GH && b.y < GT) return this.goal(this.teams.find((t) => t.dir === Math.sign(b.x)), null); if (Math.abs(b.x) > HX + .4) this.penResult(false); } return; }
    const b = this.ball, T0 = this.lastTouch && this.lastTouch.T.i; if (Math.abs(b.x) > HX + R) {
      const side = Math.sign(b.x), atk = this.teams.find((t) => t.dir === side), def = this.opp(atk);
      if (Math.abs(b.z) < GH && b.y < GT) return this.goal(atk, def); if (this.training) return this.stop('kickoff2', 0, 0, 0, { hold: .9 });
      if (Math.abs(b.x) < HX + .4 && Math.abs(b.z) < GH + .3 && b.y < GT + .2) return; const s = this.shot; if (s && s.T === atk) { const near = Math.abs(b.z) < GH + 1.8 && b.y < GT + 1.5; this.emit('miss', { near }); if (near) this.rue(s.by); }
      if (T0 === def.i) { atk.st.corners++; this.stop('corner', atk.i, 0, Math.sign(b.z) || 1); } else this.stop('goalkick', def.i, 0, Math.sign(b.z) || 1); return;
    }
    if (Math.abs(b.z) > HZ + R) { if (this.training) return this.stop('kickoff2', 0, 0, 0, { hold: .9 }); this.stop('throw', T0 === null || T0 === undefined ? 0 : 1 - T0, b.x, Math.sign(b.z), { hold: .95 }); }
  }
  /** so close: the shooter's hands go to the head, somebody claps the idea */
  rue(p) { if (!p || p.act || p.off || !p.k) return; this.anim(p, 'despair', { in: .3, upper: true }); const q = this.on(p.T).filter((o) => o !== p && o.k && !o.act && !this.isUser(o)).sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z))[0]; if (q && rand() < .6) this.anim(q, 'h_clap', { in: .3, upper: true }); }
  goal(T, D) {
    if (this.pens) return this.penResult(T.i === this.pens.turn);
    let by = this.shot && this.shot.T === T ? this.shot.by : this.lastTouch; const own = by && by.T !== T; if (this.shot && !this.shot.on) { T.st.on++; if (by && !own) by.onT++; } T.score++; if (by && !own) { by.goals++; by.rating += 1; }
    const as = by && !own && this.assist && this.assist.T === T && this.assist !== by ? this.assist : null; if (as) { as.rating += .7; as.assists = (as.assists || 0) + 1; } this.goals.push({ T: T.i, by, own, min: Math.ceil(this.minute().m) || 1, as, name: by ? by.info.name : '', id: by && !own ? by.info.id : null, aid: as ? as.info.id : null }); this.adv = null; this.phase = 'goal'; this.pt = 0; this.owner = null; this.scorer = own ? this.nearest(T, this.ball.x, this.ball.z) : by; this.celebrating = T; this.shot = null; this.style = Math.floor(rand() * 3); const cx = T.dir * (HX - 7), cz = (this.ball.z >= 0 ? 1 : -1) * (HZ - 8); this.party = { x: cx, z: cz }; this.emit('goal', { team: T.i, by, own, as });
    for (const p of D.players) if (!p.off && !p.act && rand() < .4) this.anim(p, 'despair', { in: .25 });
  }
  celebrate(dt) {
    const s = this.scorer; for (const T of this.teams) for (const p of T.players) { if (p.off) continue; p.over = null; p.face = null; p.stance = 'idle'; if (p.act) { this.stepAct(p, dt); this.move(p, dt); continue; } if (T === this.celebrating && p.k) { if (p === s) { const dx = this.party.x - p.x, dz = this.party.z - p.z, d = hyp(dx, dz); if (d > 1.5 && !p.partied && this.pt < 4.6) { this.go(p, this.party.x, this.party.z, .86); p.over = 'armswide'; } else if (!p.partied) { p.partied = 1; const k = ['kneeslide', 'fist', 'point'][this.style]; if (k === 'kneeslide') { const ux = Math.sin(p.yaw), uz = Math.cos(p.yaw); this.anim(p, k); p.act = { type: 'party', t: 0, dur: 2.4, root: true, tick: (a) => { const v = Math.max(0, 5.5 - a.t * 5); p.vx = ux * v; p.vz = uz * v; } }; } else { this.anim(p, k, { hold: k === 'fist' }); p.wx = p.wz = 0; } } else { p.wx = p.wz = 0; } } else if (s) { const a = p.k * 1.1; this.go(p, s.x + Math.cos(a) * 1.8, s.z + Math.sin(a) * 1.8, .75); if (hyp(s.x - p.x, s.z - p.z) < 3) { p.face = yawOf(s.x - p.x, s.z - p.z); if (this.pt > 2 && !p.partied) { p.partied = 1; this.anim(p, 'fist', { hold: true, start: rand() * .7, in: .2 }); } } } } else { p.wx *= .96; p.wz *= .96; if (this.pt > 1.5) this.go(p, p.hx || p.x, p.hz || p.z, .22); } this.move(p, dt); } this.collide(dt);
  }
  afterGoal() { for (const T of this.teams) T.players.forEach((p) => { p.partied = 0; p.over = null; p.act = null; this.anim(p, 'idle', { start: 1, in: .01 }); }); this.applySent(); this.setKickoff(this.training ? 0 : 1 - this.celebrating.i); }
  applySent() { for (const T of this.teams) for (const p of T.players) if (p.sent && !p.off) { const S = this.seatOf(p); p.off = true; if (S) S.a = null; } }
  substitute(T, outK, benchI) { const p = T.players[outK], n = T.bench[benchI]; if (!n || p.sent || T.subs >= 5) return false; T.bench[benchI] = { ...p.info, used: true }; p.info = n; p.stam = n.fit ? .4 + n.fit * .006 : 1; p.yellow = 0; p.hurt = 0; T.log = T.log || []; T.log.push({ info: T.bench[benchI], goals: p.goals, assists: p.assists || 0, rating: p.rating }); p.goals = 0; p.assists = 0; p.rating = 6; p.tr = new Set(traits(n)); T.subs++; this.emit('sub', { p }); return true; }
  setForm(T, f) { T.form = f; FORMS[f].forEach((q, k) => { const p = T.players[k]; p.role = q[0]; p.fx = q[1]; p.fz = q[2]; }); T.roles = []; }

  // ------------------------------------------------------------ shared AI helpers
  go(p, x, z, k = 1) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), v = this.vmax(p) * k; if (d < .15) { p.wx = p.wz = 0; return d; } const s = Math.min(v, d * 3.2); p.wx = dx / d * s; p.wz = dz / d * s; return d; }
  ttr(p, x, z) { const dx = x - p.x - p.vx * .22, dz = z - p.z - p.vz * .22, v = this.vmax(p) * .92; return Math.max(0, hyp(dx, dz) - .55) / v + .16; }
  intercept(p, h = 1.3) { const P = this.path; for (let i = 0; i < P.length; i++) { const q = P[i]; if (q.y > h) continue; if (Math.abs(q.x) > HX + 1 || Math.abs(q.z) > HZ + 1) return null; if (this.ttr(p, q.x, q.z) <= q.t + .05) return q; } const q = P[P.length - 1]; return q ? { ...q, t: q.t + Math.max(0, this.ttr(p, q.x, q.z) - q.t) } : null; }
  value(T, x, z) { const d = T.dir, dx = Math.max(.5, HX - x * d), D = hyp(dx, z), a = Math.abs(Math.atan2(GH - z, dx) - Math.atan2(-GH - z, dx)); return .02 + .055 * (x * d + HX) / 105 + shotP(D, a) * .62; }
  lane(T, ax, az, bx, bz, v, skip) { // probability that a ground pass is not cut out
    const L = hyp(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L; let pr = 1; for (const o of this.opp(T).players) { if (o.off || o === skip) continue; const rx = o.x - ax, rz = o.z - az, s = rx * ux + rz * uz; if (s < .5 || s > L + 2) continue; const e = Math.abs(rx * uz - rz * ux), t = s / v, reach = .75 + Math.max(0, t - .22) * 4.6; if (e < reach) pr *= cl((e / reach) * 1.15 - .12, .04, 1); } return pr; }
  offLine(T) { if (T.olt === this.t && T.olt) return T.ol; T.olt = this.t; const d = T.dir, O = this.on(this.opp(T)).map((q) => q.x * d).sort((a, b) => b - a); return T.ol = Math.max(O[1] ?? 50, this.ball.x * d, 0); }
  /** the mate the stick points at. Close calls go to the man who can really get the ball */
  findReceiver(p, dir, power, type) {
    const T = p.T, d = T.dir, line = this.offLine(T), want = type === 'lob' ? 14 + power * 40 : 6 + power * 34, b = this.ball, live = this.phase === 'play'; let best = null, bs = 1e9; for (const q of T.players) {
      if (q.off || q === p) continue; const D0 = hyp(q.x - b.x, q.z - b.z), lead = type === 'through' ? .7 : cl(D0 / 17, .2, 1.3) * .8, qx = cl(q.x + q.vx * lead, -HX, HX), qz = cl(q.z + q.vz * lead, -HZ, HZ), dx = qx - b.x, dz = qz - b.z, D = hyp(dx, dz); if (D < 2.5 || D > 58) continue; const a = Math.min(Math.acos(cl((dx * dir[0] + dz * dir[1]) / D, -1, 1)), Math.acos(cl(((q.x - b.x) * dir[0] + (q.z - b.z) * dir[1]) / (D0 || 1), -1, 1)) + .06); if (a > .95) continue;
      let s = a * .8 + a * a * 2 + Math.abs(D - want) * (power < .16 ? .010 : .028) + D * .004; if (live && q.x * d > line + .3) s += type === 'lob' ? .25 : .6; if (q.k === 0) s += .35;
      if (type === 'lob') s += cl(3 - this.oppNear(q), 0, 3) * .07; else s += (1 - this.lane(T, b.x, b.z, qx, qz, 15)) * (.34 + (this.isUser(p) ? .22 * this.help : 0)) + cl(2.2 - this.oppNear(q), 0, 2) * .05;
      if (type === 'through') { if ((q.x - p.x) * d < -4) s += .5; const tx = cl(qx + d * 8, -HX + 4, HX - 4); let ot = 9; for (const o of this.opp(T).players) if (!o.off) ot = Math.min(ot, this.ttr(o, tx, qz)); s += cl(this.ttr(q, tx, qz) - ot + .3, -.4, .9) * .35 - (q.run && q.run.hold ? .18 : 0); }
      if (s < bs) { bs = s; best = q; } } return bs < 1.9 ? best : null;
  }
  bestPass(p, safe) {
    const T = p.T, mi = p.mi, b = this.ball, d = T.dir, line = this.offLine(T), here = this.value(T, p.x, p.z), S = T.sty, see = this.lv(T).read, go = this.t < T.counter ? 1 + S.counter : 1.15 - S.keep * .3, sure = .22 + S.keep * .12; let best = null; for (const q of T.players) { if (q.off || q === p) continue; const D = hyp(q.x - b.x, q.z - b.z); if (D < 4 || D > 46) continue; if (q.x * d > line + .2 && this.phase === 'play') continue; const nd = this.oppNear(q), sp = cl(nd / 5, .25, 1), v = groundPass(b.s, D, 6).v0 * .86, L = this.lane(T, b.x, b.z, q.x + q.vx * .5, q.z + q.vz * .5, v), val = this.value(T, q.x, q.z), loss = this.value(this.opp(T), q.x, q.z) * .5; const next = (q.out || 0) * see, far = Math.abs(q.z - b.z) > 24 && q.z * b.z < 60 && nd > 5 ? T.crowd * .10 * see * (1 + Math.max(0, mi.long) * .8) : 0, wing = q.x * d > 2 && Math.abs(q.z) > 15 && Math.abs(q.z) > Math.abs(b.z) - 6 && Math.abs(q.z - b.z) < 32 && q.k ? .2 * S.cross * see * cl((nd - 1) / 4, 0, 1) : 0; const add = (type, pr, vv, k = 0) => { const s = pr * (vv - here * .55) * 3.2 + pr * sure + pr * (next + far + wing) - (1 - pr) * (loss * 2 + .22) + k + (q === T.lock ? .07 : 0) - (q.k === 0 ? .22 : 0) + cl((q.x - p.x) * d, -16, 22) * .0055 * go; if (!best || s > best.score) best = { to: q, type, score: s, pr }; };
      add('ground', L * (.72 + .28 * sp), val * sp, (T.tac.build === 0 ? .05 : 0) + mi.safe * .035); if (D > 17) add('lob', cl(.80 - D * .007, .3, .8) * (.35 + .6 * sp), val * sp, (T.tac.build === 2 ? .06 : -.05) + mi.long * .06 + (q.fx > .3 ? Math.max(0, q.mi.aer) * .04 : 0));
      if ((q.x * d > p.x * d - 6) && q.k && q.x * d > -10) { const tx = q.x + d * 9, tz = q.z * .92; if (tx * d < HX - 5) { const lt = this.lane(T, b.x, b.z, tx, tz, 15); let ot = 9; for (const o of this.opp(T).players) if (!o.off) ot = Math.min(ot, this.ttr(o, tx, tz) + (o.k ? 0 : .3)); const mt = this.ttr(q, tx, tz); const pr = lt * cl(.55 + (ot - mt) * .9, 0, .95); add('through', pr, this.value(T, tx, tz) * 1.5, (q.run ? .10 : 0) + mi.kill * .06 + Math.max(0, q.mi.run) * .02 - (safe ? .2 : 0) - see * (Math.max(0, .84 - pr) * (go > 1.2 ? .22 : .5) * cl((26 - p.x * d) / 18, .15, 1) + (p.x * d < -8 ? .07 : 0))); } } } return best;
  }
  triggerRun(T) { const o = this.owner; if (!o) return; const c = this.on(T).filter((p) => p.k && p !== o && !(p.run && p.run.hold)).sort((a, b) => (hyp(a.x - o.x, a.z - o.z) - (a.x - o.x) * T.dir * .8) - (hyp(b.x - o.x, b.z - o.z) - (b.x - o.x) * T.dir * .8))[0]; if (c) { this.sendRun(c); this.emit('runcall', { p: c }); } }

  // ------------------------------------------------------------ individual control
  control(p, dt) { // the same button again during the swing keeps the ball low
    if (p.k === 0) return this.keeper(p, dt); if (p.act && p.act.type === 'kick' && !p.act.done && this.isUser(p)) { const i = this.seatOf(p).c.state; if (i.press.shoot && p.kicking === 'shoot' || i.press.lob && p.kicking === 'lob') p.low = this.t; } if (p.act && p.act.type === 'kick' && p.kicking === 'shoot' && !p.act.done && this.isUser(p)) { const i = this.seatOf(p).c.state; if (i.press.pass || i.fake) { const c = this.seatOf(p).c; c.buffer = null; if (c.ctx) c.ctx.pass = false; this.fake(p, i.x, i.z); return; } }
    if (p.act && p.act.type !== 'kick' && this.isUser(p)) { const c = this.seatOf(p).c, r = c.state.release; if (r && !(p.act.kind === 'fake' && r.btn === 'pass' && r.power < .25)) c.buffer = { ...r, t: this.t }; } // pressed in the middle of a trick or a tackle: remembered
    if (p.act) { this.stepAct(p, dt); if (p.act && p.act.root) return; if (p.act) return; } p.stance = 'idle'; p.face = null; p.sprint = false; p.shield = false; p.over = null;
    if (p.stun > 0) { p.wx = p.vx * .9; p.wz = p.vz * .9; return; }
    if (this.pens) { p.wx = p.wz = 0; if (p !== this.rs.taker) p.face = yawOf(this.ball.x - p.x, this.ball.z - p.z); return; }
    if (this.phase === 'restart') { const r = this.rs; if (p === r.taker) { p.wx = p.wz = 0; return; } if (r.type === 'kickoff' || r.type === 'penalty' || r.type === 'corner' && !p.run || r.type === 'free' || r.t < .2) { p.wx = p.wz = 0; p.face = yawOf(this.ball.x - p.x, this.ball.z - p.z); return; } if (p.run) this.go(p, p.run.x, p.run.z, 1); else this.waiting(p, r, dt); return; }
    if (this.isUser(p)) return this.user(p, dt); if (this.owner === p) return this.carrier(p, dt); this.offball(p, dt);
  }
  aerial(p, wantShot, i) { // header or volley when the ball drops onto the player
    const b = this.ball; if (this.owner || p.act || p.lock > 0) return false; let q = null; for (const s of this.path) { if (s.t > .42) break; if (s.t > .2 && s.y > 1.35 && s.y < 2.75 && hyp(s.x - p.x - p.vx * s.t * .7, s.z - p.z - p.vz * s.t * .7) < .8) { q = s; break; } } if (!q || !wantShot && this.target === p && !(i && i.release) && this.oppNear(p) > 1.9) return false; // free: let it drop and bring it down instead of heading it away
    const T = p.T, t = q.t, jump = Math.max(0, q.y - 1.82), sx = (q.x - p.x) / t, sz = (q.z - p.z) / t; this.anim(p, 'header', { start: Math.max(0, .31 - t), in: .05 }); const dir = i && hyp(i.x, i.z) > .3 ? [i.x / hyp(i.x, i.z), i.z / hyp(i.x, i.z)] : null; const gd = hyp(T.dir * HX - q.x, q.z);
    p.act = { type: 'header', t: 0, dur: t + .42, at: t, root: true, yaw: wantShot ? yawOf(T.dir * HX - p.x, -p.z) : dir ? yawOf(dir[0], dir[1]) : yawOf(T.dir, 0), tick: (a) => { if (a.t < t) { p.vx = lerp(p.vx, sx, .3); p.vz = lerp(p.vz, sz, .3); } else { p.vx *= .93; p.vz *= .93; } p.y = Math.min(.75, jump + .05) * Math.max(0, 1 - Math.pow((a.t - t) / .34, 2)); }, fn: () => {
      if (this.phase !== 'play' || this.owner || this.held || hyp(b.x - p.x, b.z - p.z) > .85 || b.y > 2.9 || b.y < 1) return; if (this.offside && this.offside.set.includes(p) && this.lastTouch.T === p.T) { this.gain(p); return; }
      let rival = null; for (const o of this.opp(T).players) if (!o.off && o.act && o.act.type === 'header' && hyp(o.x - b.x, o.z - b.z) < 1) rival = o; if (rival && rand() > (wantShot ? .42 : .58) + (p.info.phy - rival.info.phy) / 100 + (p.mi.aer - rival.mi.aer) * .07) { p.lock = .3; return; }
      if (wantShot) this.shoot(p, i ? (Math.abs(i.z) > .3 ? cl(i.z, -1, 1) * .85 : null) : null, .3 + rand() * .3, 'normal', { header: 1 }); else { const to = i ? this.findReceiver(p, dir || [T.dir, 0], .2, 'ground') : T.att || rand() < .5 ? this.nearest(T, p.x + T.dir * 7, p.z, p) : null; const d = to ? this.dirTo(p, to) : dir || [T.dir, gauss() * .5], D = to ? cl(hyp(to.x - p.x, to.z - p.z), 4, 16) : 15; const v = 5 + D * .55; this.launch(p, d[0] * v, 2.6 + D * .13, d[1] * v, [0, 0, 0], 'header'); this.afterPass(p, to); }
    } }; return true;
  }
  user(p, dt) {
    const T = p.T, c = this.seatOf(p).c, i = c.state, b = this.ball, mag = Math.min(1, hyp(i.x, i.z)), own = this.owner === p, o = this.owner, ux = mag > .15 ? i.x / hyp(i.x, i.z) : 0, uz = mag > .15 ? i.z / hyp(i.x, i.z) : 0, dir = mag > .15 ? [ux, uz] : [Math.sin(p.yaw), Math.cos(p.yaw)], vm = this.vmax(p); p.sprint = i.sprint && mag > .3; const seat = this.seatOf(p), still = mag <= .15 && !Object.keys(i.hold).length && !Object.keys(i.press).length && !i.jockey; if (!still) seat.used = this.t;
    if (still && !own && !(this.held && this.held.T === T) && this.t - (seat.used ?? -9) > .22) { if (i.release) c.buffer = { ...i.release, t: this.t }; if (!c.buffer || this.t - c.buffer.t > .7) return this.offball(p, dt); } // hands off: he plays on by himself
    let sp = (p.sprint ? vm : Math.min(5.7, vm * .74)) * (own ? (p.tr.has('drib') ? .965 : .93) : 1) * Math.max(mag, mag > .15 ? .42 : 0); if (i.jockey) sp = Math.min(sp, own ? 2.9 : 4.4); p.wx = ux * sp; p.wz = uz * sp;
    if (own) {
      if (!(this.t - (seat.aimT ?? -9) < .1)) { seat.aimT = this.t; const w = c.charge; seat.aim = this.findReceiver(p, dir, w === 'shoot' ? .12 : Math.max(.12, c.power || 0), w === 'through' || w === 'lob' ? w : 'ground'); if (w === 'through' && this.help && seat.aim && seat.aim.k && !seat.aim.run && !this.isUser(seat.aim) && (seat.aim.x - p.x) * T.dir > -5) this.sendRun(seat.aim); }
      this.assist = null; if (i.jockey) { let q = null, m = 4; for (const e of this.opp(T).players) if (!e.off) { const d = hyp(e.x - p.x, e.z - p.z); if (d < m) { m = d; q = e; } } if (q) { p.shield = true; p.face = wrap(yawOf(q.x - p.x, q.z - p.z) + PI * .62); p.over = 'armswide'; } }
      if (i.fake) { c.buffer = null; this.fake(p, ux, uz); return; } if (i.knock && mag > .3) { this.knockOn(p); } if (i.skill) this.skill(p); if (i.runCall) this.triggerRun(T); if ((i.mod || i.oneTwo) && i.release && i.release.btn === 'pass') p.oneTwo = true;
      const r = i.release || (c.buffer && this.t - c.buffer.t < .55 ? c.buffer : null); if (r && !p.act && hyp(b.x - p.x, b.z - p.z) < 1.35) { c.buffer = null; this.userKick(p, r, dir, mag, i); } return;
    }
    if (T.lock && o && o.T === T) { if (i.press.pass || i.press.through) { this.call = { p, t: this.t, through: !!i.press.through }; this.emit('call', { p }); } } else if (i.release) c.buffer = { ...i.release, t: this.t };
    const att = o ? o.T === T : this.target === p || (this.lastTouch && this.lastTouch.T === T);
    if (!o) { // a pass on its way: he goes to meet it; the stick only bends the run and sets up the first touch. Loose ball: help him onto its line
      const it = p.it || this.intercept(p), me = this.target === p; if (it && (me || p.eta < 2.4)) { const dx = it.x - p.x, dz = it.z - p.z, D = hyp(dx, dz) || 1, al = mag > .15 ? (dx * ux + dz * uz) / D : 1, same = seat.pd && seat.pk === this.kickId && ux * seat.pd[0] + uz * seat.pd[1] > .5, away = me && mag > .7 && al < -.5 && !same; if (me && seat.pk !== this.kickId) { seat.pk = this.kickId; seat.pd = mag > .15 ? [ux, uz] : null; } p.leave = away ? (p.leave || 0) + dt : 0;
        if (me ? p.leave < .5 : al > .1) { const k = me ? (mag > .15 ? .9 : 1) : mag > .15 ? .55 + .35 * Math.max(0, al) : 0, need = Math.min(vm, D / Math.max(.12, it.t) * 1.15 + .8), v = p.sprint || !me ? vm : need; p.wx = lerp(p.wx, dx / D * Math.min(v, D * 5), k); p.wz = lerp(p.wz, dz / D * Math.min(v, D * 5), k); if (me && D < 1.4) this.look(p, 3.4); } }
      const bf = c.buffer && this.t - c.buffer.t < .7 ? c.buffer : null, near = hyp(T.dir * HX - p.x, p.z) < 20; if (bf && b.y > .9 && this.aerial(p, bf.btn === 'shoot', i)) { c.buffer = null; return; } if (!bf && b.y > 1.7 && !att && this.aerial(p, false, i)) return;
      if (!att && (i.press.lob || i.press.shoot) && hyp(b.x - p.x, b.z - p.z) < 3 && b.y < .7) this.tackle(p, !!i.press.lob); return; }
    if (!att || (o && o.T !== T)) {
      if (i.hold.pass && o && !this.held) { this.engage(p, o, o, false, HANDS, dt); if (mag > .15) { p.wx = lerp(p.wx, ux * vm, .22); p.wz = lerp(p.wz, uz * vm, .22); } } else if (i.jockey) { p.face = yawOf(b.x - p.x, b.z - p.z); p.stance = 'jockey'; }
      if (i.press.lob && !this.held) this.tackle(p, true); else this.lunge(p, i, mag, ux, uz, vm); T.rushT = i.hold.through ? .3 : T.rushT; T.press2 = i.second ? .3 : 0;
    }
  }
  userKick(p, r, dir, mag, i) {
    const T = p.T, b = this.ball; if (r.btn === 'shoot') { const gd = hyp(T.dir * HX - b.x, b.z); const aim = Math.abs(i.z) > .25 ? cl(i.z * 1.02, -1, 1) * .95 : this.help ? this.openCorner(p) : null, pow = kindPower(this, p, r, i); const kind = i.finesse ? 'finesse' : i.mod || r.flick === 'up' ? 'chip' : r.flick === 'left' || i.power ? 'power' : r.flick === 'right' ? 'finesse' : 'normal'; const d = this.dirTo(b, { x: T.dir * HX, z: (aim || 0) * GH }); if (gd > 45 && (dir[0] * T.dir < .2)) { this.startKick(p, 'lob', .2, dir, () => this.pass(p, 'lob', dir, r.power)); return; } this.startKick(p, 'shoot', kind === 'power' ? .30 : .2, d, () => this.shoot(p, aim, pow, this.t - (p.low ?? -9) < .5 ? 'low' : kind)); return; }
    const type = r.btn === 'through' ? 'through' : r.btn === 'lob' ? 'lob' : i.finesse || r.flick ? 'driven' : 'ground'; const loft = r.btn === 'through' && (i.mod || r.flick === 'up'); const to = this.findReceiver(p, dir, r.power, type), d = to ? this.dirTo(b, { x: to.x + to.vx * .5, z: to.z + to.vz * .5 }) : dir; this.startKick(p, type === 'lob' || loft ? 'lob' : 'pass', type === 'lob' ? .17 : .11, type === 'lob' && !to ? dir : d, () => { this.assist = p; if (type === 'lob' && this.t - (p.low ?? -9) < .5) { this.pass(p, 'driven', dir, r.power, { to: this.boxMate(p, r.power) || this.findReceiver(p, dir, r.power, 'driven') }); return; } this.pass(p, type, dir, r.power, { to: type === 'lob' ? undefined : to, loft, whip: i.mod || i.finesse }); });
  }
  carrier(p, dt) { // AI on the ball
    const T = p.T, mi = p.mi, d = T.dir, b = this.ball, L = this.lv(T), S = T.sty, fast = this.t < T.counter, gx = d * HX; p.dec -= dt; const D = hyp(gx - p.x, p.z), dx = Math.abs(gx - p.x), ang = Math.abs(Math.atan2(GH - p.z, dx) - Math.atan2(-GH - p.z, dx)), near = this.oppNear(p), hot = this.closing(p) < .5 + L.read * .4; if (hot && L.read > .3 && p.dec > .1) p.dec = .1;
    const cq = this.call && this.t - this.call.t < 1.3 && this.call.p.T === T && this.call.p !== p ? this.call : null;
    if (cq && this.t - cq.t > .12 && hyp(b.x - p.x, b.z - p.z) < 1.2 && !p.act) { // a locked player asked for the ball: play it when it can get there and he is onside
      const q = cq.p, off = q.x * d > this.offLine(T) + .2, l = this.lane(T, b.x, b.z, q.x + q.vx * .5, q.z + q.vz * .5, 15), D2 = hyp(q.x - b.x, q.z - b.z); if (!off && D2 > 3 && (l > .3 || D2 > 20)) { this.call = null; this.assist = p; const ty = cq.through ? 'through' : l > .3 ? 'ground' : 'lob', dr = this.dirTo(b, q); this.startKick(p, ty === 'lob' ? 'lob' : 'pass', .13, dr, () => this.pass(p, ty, this.dirTo(b, q), .4, { to: q })); return; } }
    if (p.dec <= 0 && hyp(b.x - p.x, b.z - p.z) < 1.2 && !p.act) {
      p.dec = L.think * (.7 + rand() * .7) * (fast ? .7 : 1) * (1 + .25 * this.ease(T)); let blk = 1; for (const o of this.opp(T).players) if (!o.off && o.k) { const rx = (o.x - p.x) * d, u = rx / Math.max(1, dx); if (u > 0 && u < 1 && Math.abs(o.z - lerp(p.z, 0, u)) < .7 + u) blk *= .62; } const sp = shotP(D, ang) * blk * (p.k ? 1 : 0);
      const held = this.t - (p.gainT || 0), here = this.value(T, p.x, p.z), cut = D < 34 && rand() < L.read ? this.cutback(p, dx) : null, press = near < 2.2 || hot, risk = MENTAL[T.mental].risk; const P = this.bestPass(p); let ps = P ? P.score + (press ? .10 : 0) + Math.min(.12, held * .03) : -1;
      const wait = D > 15 ? (Math.min(D, 30) - 15) * .0036 * (1.55 - S.far) * L.read : 0, mate = P && P.pr > .66 && P.type !== 'lob' && D > 12 ? cl(this.value(T, P.to.x, P.to.z) - here, 0, .12) * L.read : 0; if (D < 31 && ang > .14 && sp > .018 + rand() * .07 + wait + mate * .8 - (D < 13 ? .05 : 0) - (held > 2.5 ? .02 : 0) - mi.shoot * (D > 17 ? .03 : .008) && !(cut && cut.s > sp * (1.25 + mi.box * .2 - mi.kill * .15))) { const aim = this.pickCorner(p), fin = D > 13 && D < 23 && rand() < .5 + mi.cut * .3; const o = { x: gx, z: aim * GH }; this.startKick(p, 'shoot', .22, this.dirTo(b, o), () => this.shoot(p, aim, .28 + rand() * .42, fin ? 'finesse' : 'normal')); return; }
      if (cut && cut.s > Math.max(sp, .05)) { const q = cut.q, at = cut; this.assist = p; this.startKick(p, 'pass', .14, this.dirTo(b, at), () => this.pass(p, 'driven', this.dirTo(b, q), .4, { to: q })); return; }
      if (Math.abs(p.z) > 13 && dx < 27 && rand() < (dx < 9 ? .7 : dx < 18 ? .4 : .14) * S.cross * (1 + mi.cross * .6) + (held > 1.6 && dx < 20 ? .25 : 0)) { const c = this.on(T).filter((q) => q !== p && q.k && Math.abs(gx - q.x) < 17 && Math.abs(q.z) < 11); if (c.length > (dx < 18 ? 0 : 1)) { const q = c.sort((x, y) => this.oppNear(y) - this.oppNear(x))[0], low = this.lane(T, b.x, b.z, q.x, q.z, 17) > .62; this.assist = p; this.startKick(p, low ? 'pass' : 'lob', .16, this.dirTo(b, q), () => low ? this.pass(p, 'driven', this.dirTo(b, q), .5, { to: q }) : this.pass(p, 'lob', this.dirTo(b, q), .5, { to: q, cross: 1 })); return; } }
      const flank = Math.abs(p.z) > 13 && dx < 46 && dx > 6 ? .2 * S.cross * (1 + mi.wide * .7) : 0, foe = near < 4.5 ? this.rival(p) : null, inn = Math.abs(p.z) > 8 && dx < 52 ? -Math.sign(p.z) * mi.cut * .14 : 0; let bd = null; for (let k = -5; k <= 5; k++) { const a = k * .36, x = d * Math.cos(a), z = Math.sin(a), px = p.x + x * 5.5, pz = p.z + z * 5.5; if (Math.abs(px) > HX - 1.2 || Math.abs(pz) > HZ - 1.2) continue; let fr = 1; for (const o of this.opp(T).players) if (!o.off) { const rx = o.x + o.vx * .3 - p.x, rz = o.z + o.vz * .3 - p.z, s = cl(rx * x + rz * z, 0, 7), e = hyp(rx - x * s, rz - z * s); if (e < 2.6) fr *= cl(e / 2.6, .1, 1) * (s > 4.5 ? 1.25 : 1); } fr = Math.min(1, fr); const s = fr * .34 + (this.value(T, px, pz) - here) * 3.4 * fr + Math.cos(a) * (.10 + flank) + z * inn + (p.dd && p.dd.x * x + p.dd.z * z > .9 ? .05 : 0) + (Math.abs(wrap(yawOf(x, z) - p.yaw)) > 1.6 ? -.08 : 0); if (!bd || s > bd.s) bd = { s, x, z, fr }; }
      if (-p.x * d > HX - 13 && Math.abs(p.z) > 5 && near < 2.3 && p.k && (!P || P.pr < .7) && rand() < .6) { const dir = [-d * .75, Math.sign(p.z) * .65]; this.startKick(p, 'pass', .1, dir, () => this.pass(p, 'ground', dir, .5)); return; }
      const clear = -p.x * d > 34 && press && (!P || P.pr < .5) && p.k; if (clear && rand() < .7 - mi.calm * .45) { const dir = [d * .8, Math.sign(p.z || 1) * .6]; this.startKick(p, 'lob', .14, dir, () => this.pass(p, 'lob', dir, .75)); return; }
      // open grass ahead and quicker than the man chasing: push it past and run
      if (bd && bd.fr > .9 && L.read > .5 && p.stam > .3 && p.wind > .4 && D > 24 && D < 62 && p.info.pace > 68 && (!foe || this.vmax(p) > this.vmax(foe) - .1) && near > 1.6 && near < 6 && bd.x * d > .75 && !p.knock && rand() < (fast ? .3 : .12) * (1 + mi.run * .7 + mi.drib * .4)) { let clear = 1; for (const o of this.opp(T).players) if (!o.off) { const rx = o.x - p.x, rz = o.z - p.z, s = rx * bd.x + rz * bd.z; if (s > .5 && s < 13 && Math.abs(rx * bd.z - rz * bd.x) < 3.6) clear = 0; } if (clear) { p.dd = bd; const v = this.vmax(p); p.wx = bd.x * v; p.wz = bd.z * v; p.sprint = true; this.knockOn(p); return; } }
      const need = bd ? bd.s + mi.drib * .06 - mi.safe * .03 + (foe ? cl((p.info.dri - foe.info.def) / 100, -.2, .2) * .2 : 0) + (mi.shield > .4 && near < 3 && held < 1.2 ? .08 : 0) : -1; if (P && ps * risk > need - .02 + (press ? 0 : held < 1.1 ? .17 : held < 2.2 ? .07 : 0) + rand() * .10) { this.assist = p; const q = P.to; this.startKick(p, P.type === 'lob' ? 'lob' : 'pass', P.type === 'lob' ? .17 : .12, this.dirTo(b, q), () => { if (rand() < .25 + mi.kill * .15 && T.att) p.oneTwo = true; this.pass(p, P.type, this.dirTo(b, q), .4, { to: q }); }); return; }
      p.dd = bd || { x: d, z: 0, fr: .3 }; if (press && near < 1.7 && rand() < .10 * L.tackle * (1 + mi.drib * 1.3) && p.info.dri > 74 - mi.drib * 5) { p.wx = p.dd.x * 3; p.wz = p.dd.z * 3; this.skill(p); return; }
    }
    const q = p.dd || { x: d, z: 0, fr: 1 }; const run = q.fr > .92 && p.wind > .2 ? .93 : q.fr > .5 ? .70 : .52; p.sprint = run > .9; const v = this.vmax(p) * run; p.wx = q.x * v; p.wz = q.z * v; if (near < 1.3 + Math.max(0, mi.shield) * .7 && q.fr < .4 + Math.max(0, mi.shield) * .3) { p.shield = true; if (mi.shield > .4) { p.wx *= .7; p.wz *= .7; } }
  }
  /** near their goal: a mate with a better sight of it who can be found along the ground, a step in front of him */
  cutback(p, dx) {
    const T = p.T, d = T.dir, b = this.ball, gx = d * HX, line = this.offLine(T); let B = null; for (const q of T.players) { if (q.off || q === p || !q.k || q.x * d > line + .2) continue; const D = hyp(q.x - b.x, q.z - b.z); if (D < 4 || D > 27) continue; const t = D / 15, x = cl(q.x + q.vx * t * .7, -HX + 3, HX - 3), z = q.z + q.vz * t * .7, D2 = hyp(gx - x, z); if (D2 > 19) continue; const a = Math.abs(Math.atan2(GH - z, Math.abs(gx - x)) - Math.atan2(-GH - z, Math.abs(gx - x))), l = this.lane(T, b.x, b.z, x, z, 17); let n = 6; for (const o of this.opp(T).players) if (!o.off && o.k) n = Math.min(n, hyp(o.x + o.vx * t * .6 - x, o.z + o.vz * t * .6 - z)); const s = shotP(D2, a) * l * cl(.35 + n * .28, .35, 1.15); if (l > .42 && (!B || s > B.s)) B = { q, x, z, s }; } return B;
  }
  pickCorner(p) { const K = this.opp(p.T).players[0], s = K && !K.off && Math.abs(K.z) > .25 ? -Math.sign(K.z) : rand() < .5 ? -1 : 1; return s * (.62 + rand() * .32); }
  shotNear(p) { return hyp(this.ball.x - p.x, this.ball.z - p.z) < 4; }
}
/** chips and driven shots keep the exact power the player chose */
function kindPower(m, p, r, i) { return i.mod || r.flick ? r.power : m.shotPower(p, r.power); }
Object.assign(Match.prototype, Brain, Tactics, Assist, Craft);
