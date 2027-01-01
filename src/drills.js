// Six skill drills on the training pitch. Each one sets a small scene again and again, watches what really happens in the match and counts.
// No drawing here: drillboard.js puts it on the screen, tools/check.mjs plays it without one.
import { lay, wall } from './props.js';
const hyp = Math.hypot, rand = Math.random;
/** n: attempts, or time: seconds on the clock. low: fewer is better. stars: what one, two and three stars take. touch: the same advice for thumbs on buttons, flow: for fingers on the pitch */
export const DRILLS = [
  { id: 'dribble', name: 'Dẫn bóng luồn cọc', text: 'Dẫn bóng qua 10 cổng cọc thật nhanh', tip: 'Dẫn bóng qua cổng có vòng sáng, vòng mờ là cổng kế tiếp', n: 10, low: true, unit: 'giây', stars: [40, 28, 21], tips: [['sprint', 'giữ để chạy nhanh']] },
  { id: 'beat', name: 'Qua người', text: 'Đưa bóng qua hậu vệ tới vạch sáng', tip: 'Đưa bóng qua hậu vệ, tới vạch sáng', n: 6, stars: [2, 4, 6], tips: [['skill', 'kỹ thuật'], ['sprint', 'tăng tốc']], touch: 'Chạm nhanh nút Tốc độ để làm động tác', flow: 'Chạm vào người đang có bóng để làm động tác' },
  { id: 'pass', name: 'Chuyền trúng đích', text: 'Chuyền cho người đứng trong vòng sáng', tip: 'Hướng cần về người trong vòng sáng rồi chuyền', time: 40, stars: [6, 11, 16], tips: [['pass', 'chuyền']], flow: 'Chạm vào người trong vòng sáng để chuyền' },
  { id: 'finish', name: 'Dứt điểm', text: 'Tám quả bóng, một thủ môn', tip: 'Hướng cần về góc trống, giữ nút sút rồi thả', n: 8, stars: [2, 4, 6], tips: [['shoot', 'giữ rồi thả']], flow: 'Vuốt về góc trống để sút' },
  { id: 'tackle', name: 'Tranh bóng', text: 'Cướp bóng trước khi bị sút, không phạm lỗi', tip: 'Giữ nút ép để áp sát, tranh bóng khi ở gần', n: 6, stars: [2, 4, 6], tips: [['press', 'giữ để áp sát'], ['steal', 'tranh bóng']], touch: 'Giữ Tranh bóng để áp sát, chạm để cướp ngay', flow: 'Chạm vào người có bóng để áp sát và cướp bóng' },
  { id: 'free', name: 'Đá phạt', text: 'Năm quả đá phạt trước hàng người giả', tip: 'Chọn hướng, giữ nút sút lâu hơn để bóng bay qua hàng người giả', n: 5, stars: [1, 2, 3], tips: null, touch: 'Kéo cần chọn hướng, giữ nút Sút lâu hơn để bóng qua hàng người giả', flow: 'Vuốt từ bóng tới góc khung thành, vuốt cong để bóng cuộn qua hàng người giả' },
];
export const drill = (id) => DRILLS.find((d) => d.id === id);
export const starsOf = (d, v) => v == null ? 0 : d.stars.filter((s) => d.low ? v <= s : v >= s).length;
const GATES = [[-26, -6], [-17, 6], [-8, -6], [1, 6], [10, -6], [19, 3], [12, 13], [1, 15], [-10, 13], [-20, 9]], SHOTS = [[34, 0], [36, -9], [33, 8], [40, -6], [38, 11], [30, 2], [41, 7], [30, -6]], FREE = [[29, -5], [31, 8], [28, 1], [33, -11], [27, 5]];

/** what stands round each drill: poles to run between, markers for the corners and the lines, figures where defenders would be */
const ring = (x, z, r, n, c) => Array.from({ length: n }, (_, i) => ['disc', x + Math.cos(i * 6.2832 / n + .785) * r, z + Math.sin(i * 6.2832 / n + .785) * r, 0, c]), SIDE = [['bag', -2, -32], ['balls', .2, -31.6], ['balls', 22, 31.6]], KIT = {
  dribble: () => GATES.flatMap(([x, z], i) => { const [a, b] = GATES[i - 1] || [-35, 0], [c, d] = GATES[i + 1] || [x * 2 - a, z * 2 - b], l = hyp(c - a, d - b) || 1, ux = (c - a) / l, uz = (d - b) / l; return [1, -1].map((s) => ['pole', x - uz * 1.75 * s, z + ux * 1.75 * s, 0, i % 2 ? 'orange' : 'lime']); }),
  beat: () => [...[-12, -6, 0, 6, 12].map((z) => ['disc', 34, z, 0, 'orange']), ...[-12, 12].flatMap((z) => [4, 14, 24].map((x) => ['disc', x, z * 1.4, 0, 'blue']))],
  pass: () => [['dummy', 4, -7.2, .6, 'orange'], ['dummy', 4, 7.2, .6, 'orange'], ...[[-4, 0], [-14, -12], [-14, 12], [6, -15], [6, 15], [14, 0]].flatMap(([x, z]) => ring(x, z, 1.7, 4, 'lime'))],
  finish: () => [['dummy', 44, -11.5, .6, 'lime'], ['dummy', 44, 13.5, .4, 'lime'], ...SHOTS.map(([x, z]) => ['disc', x, z, 0, 'orange']), ['balls', 31, 24], ['bag', 29, 24.6]],
  tackle: () => [-11, 15].flatMap((x) => [-17, 0, 17].map((z) => ['disc', x, z, 0, 'blue'])),
  free: () => FREE.map(([x, z]) => ['disc', x - .5, z, 0, 'orange']),
};

export class Drill {
  constructor(m, id) { m.house = null; this.m = m; this.d = drill(id); this.T = m.teams[0]; this.O = m.teams[1]; this.res = []; this.score = 0; this.t = 0; this.over = false; this.wait = 0; this.at = this.next = this.line = null; this.said = ''; this.fresh = true; this.setup(); }
  get id() { return this.d.id; } get n() { return this.res.length; }
  /** the man the human has now */
  get me() { return this.T.seats[0] && this.T.seats[0].a || this.man; }
  /** the number that counts at the end */
  get value() { return this.d.low ? this.left ? null : Math.round(this.t * 10) / 10 : this.score; } get left() { return this.d.n ? this.d.n - this.n : 0; } get stars() { return starsOf(this.d, this.value); }

  // ------------------------------------------------ the scene
  /** only these men are on the pitch. L: [side, number, x, z], x towards the opponents' goal; the first one has the ball */
  scene(L, keepers = [1]) {
    const m = this.m, d = this.T.dir; if (m.phase === 'goal') m.afterGoal(); else m.setKickoff(0); m.held = null; m.adv = null; m.rs = null; m.noOffside = false;
    for (const T of m.teams) { T.ord = null; T.score = 0; T.chasers = []; T.press = null; for (const p of T.players) { p.off = !(p.k === 0 && keepers.includes(T.i)); p.act = null; p.over = null; p.face = null; p.stun = p.cool = p.lock = 0; p.vx = p.vz = p.wx = p.wz = p.y = 0; p.stam = p.wind = 1; p.want = 0; p.sure = false; p.eng = 0; p.yellow = 0; p.sent = false; p.run = null; p.job = null; if (!p.off) { p.x = -T.dir * 51.5; p.z = 0; p.yaw = T.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } } }
    const men = L.map(([s, k, x, z]) => { const p = m.teams[s].players[k]; p.off = false; p.x = x * d; p.z = z; p.yaw = m.teams[s].dir > 0 ? Math.PI / 2 : -Math.PI / 2; return p; });
    const o = men[0]; m.ball.place(o.x + o.T.dir * .5, .11, o.z); m.owner = o; m.lastTouch = o; o.gainT = m.t; o.dec = .3; m.target = null; m.shot = null; m.offside = null; m.kickId++; m.pathT = 0; m.phase = 'play'; m.pt = 0; const mine = men.find((p) => p.T === this.T); for (const S of this.T.seats) { S.c.buffer = null; S.hp = S.dp = null; S.attT = -9; } if (this.T.seats[0]) this.T.seats[0].a = null; m.setActive(this.T, mine); this.man = mine; this.fresh = true; this.age = 0; this.hit = null; this.own = 0; this.f0 = this.T.st.fouls; this.k0 = m.kickId; return men;
  }
  /** the equipment; more: what belongs to this attempt only */
  kit(more = []) { this.m.props = lay([...KIT[this.id](), ...more, ...SIDE], this.T.dir); }
  setup() {
    const i = this.n, z = (a) => (rand() - .5) * 2 * a, s = rand() < .5 ? -1 : 1; this.line = null; if (this.id !== 'free') this.kit();
    if (this.id === 'dribble') { const g = i ? GATES[i - 1] : [-35, 0]; this.scene([[0, 9, g[0], g[1]]], []); this.gates(); }
    if (this.id === 'beat') { const a = z(12); this.line = 34; this.scene([[0, 9, 4, a], [1, 3, 15, a + z(2)], ...(i > 2 ? [[1, 6, 24, a - s * 6]] : [])]); }
    if (this.id === 'pass') { this.scene([[0, 7, -4, 0], [0, 5, -14, -12], [0, 6, -14, 12], [0, 8, 6, -15], [0, 10, 6, 15], [0, 9, 14, 0], ...(this.score > 3 ? [[1, 6, 4, 6]] : [])], []); this.aim(); }
    if (this.id === 'finish') { const [x, y] = SHOTS[i % SHOTS.length]; this.scene([[0, 9, x - 5, y * 1.08]]); }
    if (this.id === 'tackle') { const a = z(12); this.scene([[1, 9, 12, a], [0, 5, -6, a + z(4)], ...(i > 2 ? [[1, 10, 10, a + s * 11]] : [])], [0]); }
    if (this.id === 'free') { const [x, y] = FREE[i % FREE.length]; this.kit(wall(x, y, hyp(52.5 - x, y) < 27 ? 4 : 3)); this.scene([[0, 10, x - 3, y], [0, 8, x - 9, y + 5], [0, 9, 38, -y * .4]]); this.m.stop('free', 0, x * this.T.dir, y, { hold: .05 }); }
  }
  gates() { const d = this.T.dir, g = (i) => GATES[i] ? [GATES[i][0] * d, GATES[i][1]] : null; this.at = g(this.n); this.next = g(this.n + 1); }
  /** somebody else for the next pass: not the one who has it, not the one who gave it, and within reach */
  aim() { const o = this.m.owner || this.me, L = this.T.players.filter((p) => !p.off && p.k && p !== o && p !== this.from).map((p) => [p, hyp(p.x - o.x, p.z - o.z)]).filter(([, l]) => l > 5 && l < 34), I = L.filter(([p]) => Math.abs(p.x - o.x) < (this.m.reach || 99)) /* who passes with a finger must have the man in the picture */, K = I.length ? I : L; const q = K.length ? K[Math.floor(rand() * K.length)][0] : this.T.players.find((p) => !p.off && p.k && p !== o); this.from = o; this.to = q; }

  // ------------------------------------------------ what happened
  /** one attempt is over. The next one starts after a breath */
  mark(ok, why = '', rest = .9) { if (this.wait > 0 || this.over) return; this.res.push(ok ? 1 : 0); if (ok) this.score++; this.said = why; this.wait = rest; this.ok = ok; this.news = ok ? 'ok' : 'miss'; }
  update(dt) {
    if (this.over) return; const m = this.m, o = m.owner, b = m.ball, d = this.T.dir; this.age += dt;
    if (this.d.time) { this.t += dt; if (this.t >= this.d.time) { this.t = this.d.time; this.finish(); return; } } else if (this.id === 'dribble' && (this.n || hyp(this.me.vx, this.me.vz) > .6)) this.t += dt;
    if (this.wait > 0) { if (m.phase === 'goal' && this.ok === false && /finish|free/.test(this.id)) { this.res[this.n - 1] = 1; this.score++; this.ok = true; this.said = 'Vào'; this.news = 'ok'; this.wait = 1.2; } /* it trickled in after all */ this.wait -= dt; if (this.wait <= 0) { this.wait = 0; if (this.d.n && !this.left) this.finish(); else this.setup(); } return; }
    const dead = m.phase !== 'play' && m.phase !== 'restart', foul = this.T.st.fouls > this.f0, theirs = o && o.T === this.O; this.own = theirs ? this.own + dt : 0;
    if (this.id === 'dribble') {
      const p = this.me, g = this.at; if (o === p && hyp(b.x - g[0], b.z - g[1]) < 2) { this.res.push(1); this.news = 'gate'; if (!this.left) this.finish(); else this.gates(); return; }
      if (dead || theirs || this.t > 90) { if (this.t > 90) { this.finish(); return; } this.t += 3; this.said = 'Mất bóng, thêm 3 giây'; this.news = 'miss'; this.setup(); }
    } else if (this.id === 'pass') {
      if (o && o.T === this.T && o !== this.from && o.k) { if (o === this.to) { this.score++; this.news = 'gate'; if (this.score === 4) { const q = this.O.players[6]; q.off = false; q.x = -b.x * .3; q.z = b.z > 0 ? -9 : 9; q.vx = q.vz = 0; q.act = null; this.said = 'Có người vào cướp bóng'; } } else { this.said = 'Nhầm người'; this.news = 'miss'; } this.aim(); return; }
      if (dead || this.own > .25) { this.said = 'Mất bóng'; this.news = 'miss'; this.wait = 1; }
    } else if (this.id === 'beat') {
      if (o === this.me && (b.x * d) >= this.line) return this.mark(true, 'Qua rồi'); if (dead) return this.mark(false, m.phase === 'goal' ? '' : 'Bóng ra ngoài'); if (this.own > .15) return this.mark(false, 'Mất bóng'); if (this.age > 12) this.mark(false, 'Hết giờ');
    } else if (this.id === 'finish') {
      if (m.phase === 'goal') return this.mark(true, 'Vào', 1.5); if (this.hit === null && m.kickId > this.k0 && !(o && o.T === this.T)) this.hit = this.age; if (dead) return this.mark(false, 'Ra ngoài', .7); if (m.held) return this.mark(false, 'Thủ môn bắt được'); if (this.own > .1) return this.mark(false, 'Bị cản'); if (this.age > 8 || this.hit !== null && this.age - this.hit > 3.2 && !(o && o.T === this.T)) this.mark(false, this.hit === null ? 'Hết giờ' : 'Không vào');
    } else if (this.id === 'tackle') {
      if (foul) return this.mark(false, 'Phạm lỗi', 1.3); if (m.phase === 'goal') return this.mark(false, 'Thủng lưới', 1.3); if (o && o.T === this.T && o.k) { this.mineT = (this.mineT || 0) + dt; if (this.mineT > .15) { this.mineT = 0; return this.mark(true, 'Cướp được bóng'); } } else this.mineT = 0;
      if (dead) { const clean = m.lastTouch && m.lastTouch.T === this.T && m.lastTouch.k; return this.mark(!!clean, clean ? 'Cản được bóng' : 'Bị sút'); } if (m.held) return this.mark(false, 'Bị sút'); if (this.age > 14) this.mark(false, 'Hết giờ');
    } else if (this.id === 'free') {
      if (m.phase === 'goal') return this.mark(true, 'Vào', 1.5); if (m.phase === 'play' && !(m.t - this.sT < 30)) this.sT = m.t; if (m.phase === 'dead' && m.next && m.next.type === 'free') { this.sT = null; return; } if (m.phase === 'restart') { this.sT = null; return; }
      if (dead) return this.mark(false, 'Ra ngoài', .8); if (m.held) return this.mark(false, 'Thủ môn bắt được'); if (this.own > .2) return this.mark(false, 'Bị cản'); if (this.sT != null && m.t - this.sT > 6) this.mark(false, 'Hết giờ');
    }
  }
  finish() { this.over = true; this.at = this.next = this.line = null; this.news = 'over'; }
}
