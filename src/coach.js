// The first lesson, one thing at a time, ticked off by what really happens on the pitch. On a touch screen it goes the way the first match of FIFA 14 on phones does: the
// play stands still, one line says what to do, a white hand shows it in the right place, and the moment a finger comes down the play goes on. Then a word of thanks and
// the next one. What went wrong is simply set up again. With keys or a pad the keys stand beside the man instead and nothing is held up.
import { Hand } from './gestures.js';
const hyp = Math.hypot, $ = (s) => document.querySelector(s), YAW = Math.PI / 2;
export class Coach {
  constructor(app) {
    this.a = app; this.i = -1; this.done = false; this.t = 0; this.wait = 0; this.still = false; this.hand = new Hand($('#hand')); const H = app.match.house; if (H) { H.set({ figs: 0, keeper: true, men: 0 }); H.hold = () => this.again(); } this.S = this.steps(); this.next();
  }
  /** flow: fingers on the pitch; touch: stick and buttons on the glass; keys: keyboard or pad */
  get way() { return this.a.touchOn ? this.a.s.tctl === 'flow' ? 'flow' : 'touch' : 'keys'; }
  get tips() { return this.done || this.wait > 0 || this.way !== 'keys' ? null : this.S[this.i].keys[1]; }
  /** the play stands still until somebody touches the glass */
  get frozen() { return this.still && this.way !== 'keys' && !this.done && !(this.wait > 0); }
  get m() { return this.a.match; } get T() { return this.m.teams[0]; } get p() { return this.a.ctl && this.T.active; }
  steps() {
    const T = this.T, d = T.dir, far = (r) => hyp(this.p.x - this.at[0], this.p.z - this.at[1]) < r, mate = () => { const p = this.p, D = (q) => hyp(q.x - p.x, q.z - p.z) + ((q.x - p.x) * d < 0 ? 12 : 0); return this.men.filter((q) => q !== p && !q.off && q.k).sort((a, b) => D(a) - D(b))[0]; }, foot = (p) => p && this.spot(p.x, p.z, .8);
    return [
      { flow: '<b>GIỮ</b> ngón tay rồi <b>KÉO</b> tới vòng sáng để chạy', touch: '<b>ĐẨY CẦN</b> bên trái để chạy tới vòng sáng', keys: ['Chạy tới vòng sáng', [['move', 'chạy']]], good: 'Tốt. Cầu thủ chạy theo tay bạn.', btn: 'move',
        set: () => { this.put([[9, -14, 3]]); this.at = [-5 * d, -2]; }, ok: () => far(1.7), hand: () => ['drag', foot(this.p), this.spot(...this.at)] },
      { flow: '<b>KÉO</b> ngón tay ra xa cầu thủ để <b>CHẠY NHANH</b>', touch: 'Giữ nút <b>TỐC ĐỘ</b> để chạy nhanh tới vòng kế', keys: ['Giữ để chạy nhanh tới vòng kế', [['sprint', 'giữ để chạy nhanh']]], good: 'Đã tăng tốc. Tốt lắm.', btn: 'Tốc độ',
        set: () => { this.put([[9, -5, -2]]); this.at = [14 * d, 2]; this.sp = 0; }, ok: (dt) => { if (this.p.sprint) this.sp += dt; return this.sp > 1.1 || far(2.2) && this.sp > .4; }, hand: () => ['drag', foot(this.p), this.spot(...this.at)] },
      { flow: '<b>CHẠM</b> vào đồng đội để <b>CHUYỀN</b>', touch: 'Hướng cần về đồng đội rồi bấm <b>CHUYỀN</b>', keys: ['Hướng cần về đồng đội rồi chuyền', [['pass', 'chuyền']]], good: 'Đường chuyền đã tới đích.', btn: 'Chuyền', n: 2,
        set: () => { this.put([[9, 0, 0], [10, 9, -9], [8, 8, 9], [6, -10, 2]]); this.n0 ??= T.st.passOk; }, count: () => T.st.passOk - this.n0, ok: () => T.st.passOk - this.n0 >= 2, hand: () => ['tap', foot(mate())] },
      { flow: '<b>CHẠM</b> khoảng trống phía trước để <b>CHỌC KHE</b>', touch: 'Hướng cần lên phía trước rồi bấm <b>CHỌC KHE</b>', keys: ['Chọc khe để đồng đội băng lên', [['through', 'chọc khe']]], good: 'Đồng đội đã băng lên đón bóng.', btn: 'Chọc khe',
        set: () => { this.put([[8, 4, 2], [9, 15, -5], [10, 12, 11]]); this.m.played = ''; this.n0 = T.st.passOk; }, ok: () => this.m.played === 'through' && T.st.passOk > this.n0, hand: () => ['tap', this.spot(27 * d, -6)] },
      { flow: '<b>VUỐT</b> về khung thành để <b>SÚT</b>. Vuốt càng nhanh, bóng càng mạnh', touch: 'Hướng cần về khung thành, giữ nút <b>SÚT</b> nửa giây rồi thả', keys: ['Hướng cần về khung thành, giữ nút sút khoảng nửa giây rồi thả', [['shoot', 'giữ rồi thả']]], good: 'Cú sút đi trúng khung thành.', btn: 'Sút',
        set: () => { this.put([[9, 35, 4]]); this.n0 = T.st.on; }, ok: () => T.st.on > this.n0, hand: () => ['swipe', this.spot(this.m.ball.x, this.m.ball.z, .1), this.spot(52.5 * d, -2.4, 1.1)] },
      { flow: '<b>CHẠM</b> vào người có bóng để <b>ÁP SÁT</b> và cướp bóng', touch: 'Giữ nút <b>TRANH BÓNG</b> để áp sát và cướp bóng', keys: ['Đối phương có bóng. Áp sát rồi tranh bóng', [['press', 'giữ để áp sát'], ['steal', 'tranh bóng']]], good: 'Bóng đã về chân bạn.', btn: 'Tranh bóng', free: true,
        set: () => { this.put([[5, -12, 1], [6, -16, -9], [7, -15, 10]], [[9, 2, 0], [8, 7, 9], [7, 5, -8]]); this.had = false; }, ok: () => { const o = this.m.owner; if (o && o.T.i === 1) this.had = true; return this.had && o && o.T.i === 0 && o.k > 0; }, hand: () => ['tap', this.m.owner && foot(this.m.owner)] },
    ];
  }
  /** a place on the pitch in points of the screen, or null when it is outside the picture */
  spot(x, z, y = 0) { const q = this.a.flow.at(x, z, y), [w, h] = this.a.flow.size(); return q[0] > 24 && q[0] < w - 24 && q[1] > 40 && q[1] < h - 10 ? q : [Math.max(40, Math.min(w - 60, q[0])), Math.max(70, Math.min(h - 50, q[1]))]; }
  /** only these men are on the pitch: [number, x, z], x towards the goal; the first of them has the ball, or the first opponent when there are any */
  put(A, B = []) {
    const m = this.m, d = this.T.dir; m.held = m.adv = m.target = m.shot = m.offside = m.rs = null; for (const T of m.teams) { T.chasers = []; for (const p of T.players) { p.off = T.i === 0 || p.k > 0; p.act = null; p.over = p.face = null; p.stun = p.cool = p.lock = p.y = 0; p.vx = p.vz = p.wx = p.wz = 0; p.stam = p.wind = 1; p.holding = 0; m.anim(p, 'idle', { start: 1, in: .01 }); if (!p.k) { p.x = -T.dir * 51.5; p.z = 0; } } }
    const set = (T, L) => L.map(([k, x, z]) => { const p = T.players[k]; p.off = false; p.x = x * d; p.z = z; p.yaw = T.dir * YAW; return p; }); this.men = set(this.T, A); const foes = set(m.teams[1], B), o = foes[0] || this.men[0];
    m.ball.place(o.x + o.T.dir * .5, .11, o.z); m.owner = o; m.lastTouch = o; o.gainT = m.t; o.dec = .5; m.kickId++; m.pathT = 0; m.phase = 'play'; m.pt = 0; for (const S of this.T.seats) { S.c.buffer = null; S.a = null; } m.setActive(this.T, this.men[0]); this.a.view.cut();
  }
  next() {
    this.i++; this.n0 = undefined; this.at = null; this.wait = 0; if (this.i >= this.S.length) { this.done = true; this.t = 0; this.still = false; this.hand.off(); this.a.view.beacon(null); this.show(); this.a.taught(); return; }
    this.again(true); this.show();
  }
  /** set the scene and hold the play */
  again(first) { if (this.done || this.wait > 0) return; this.T.st; this.S[this.i].set(); this.t = 0; this.still = false; this.tries = first ? 0 : (this.tries || 0) + 1; this.hand.off(); this.a.touch.reset(); }
  /** a finger has come down */
  wake() { if (this.still) { this.still = false; this.t = 0; this.hand.off(); } }
  show(text) {
    $('#stage').classList.toggle('learning', !this.done); const e = $('#coach'), S = this.S[this.i], w = this.way, tip = w !== 'keys' && !this.done, B = (a, t, c = '') => `<button data-act="${a}" class="${c}">${t}</button>`, dots = `<i>${this.S.map((_, k) => `<u class="${k < this.i ? 'on' : k === this.i ? 'now' : ''}"></u>`).join('')}</i>`; e.hidden = false; this.shown = w; e.className = tip ? 'tip' : this.done ? 'end' : '';
    if (this.done) e.innerHTML = `<div><strong>Bạn đã sẵn sàng</strong><small>Sáu thao tác này đủ để đá trọn một trận.</small></div><nav>${B('coachend', 'Về trang chính')}${B('coachdrill', 'Bài tập kỹ năng')}${B('coachplay', 'Vào trận đầu tiên', 'hot')}</nav>`;
    else if (tip) e.innerHTML = `<strong class="${text ? 'yes' : ''}">${text || S[w]}<em></em></strong>${dots}<nav>${B('coachskip', 'Bỏ qua')}${B('coachoff', 'Tắt hướng dẫn')}</nav>`; else e.innerHTML = `${dots}<div><strong>${text || S.keys[0]}</strong><em></em></div>${B('coachskip', 'Bỏ qua')}`;
  }
  /** the button on the glass that does it, as a place on the screen */
  button(name) { const e = name === 'move' ? $('#touch .stick') : [...document.querySelectorAll('#touch .tb')].find((q) => { const s = q.querySelector('span'); return !q.classList.contains('off') && s && s.textContent === name; }); for (const q of document.querySelectorAll('.lit')) if (q !== e) q.classList.remove('lit'); if (!e) return null; e.classList.add('lit'); const r = e.getBoundingClientRect(); return this.a.point(r.left + r.width / 2, r.top + r.height / 2); }
  unlit() { for (const q of document.querySelectorAll('.lit')) q.classList.remove('lit'); }
  update(dt) {
    if (this.done) { this.t += dt; this.unlit(); return; } if (this.shown !== this.way) { this.show(); this.hand.off(); } this.a.view.beacon(this.wait > 0 ? null : this.at); const S = this.S[this.i], m = this.m;
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.next(); return; } this.t += dt; const H = m.house; if (H) H.rest = !!S.free; // the side that has to lose it may keep it until then
    if (this.way !== 'keys') {
      if (!this.seen && this.a.down.size && this.t > .15) this.seen = true; /* he knows already */ else if (!this.still && this.t > .5 && !this.seen && this.p) { this.seen = true; this.still = true; const f = this.way === 'flow'; if (f) { const [k] = S.hand(); this.hand.show(k, () => S.hand()[1], () => S.hand()[2] || S.hand()[1]); } else this.hand.show(S.btn === 'Chuyền' || S.btn === 'Chọc khe' ? 'tap' : S.btn === 'move' ? 'drag' : 'hold', () => this.button(S.btn), S.btn === 'move' ? () => { const q = this.button('move'); return q && [q[0] + 46, q[1] - 22]; } : undefined); }
      if (this.still) { this.hand.update(dt); if (this.way === 'touch') this.button(S.btn); } else if (this.t > 7 && !this.a.down.size) { this.seen = false; this.again(); } // nothing came of it: once more
    }
    let ok = false; if (!this.still && this.p) try { ok = S.ok(dt); } catch {} if (S.n) { const e = $('#coach em'), t = `${Math.min(S.n, S.count())} / ${S.n}`; if (e && e.textContent !== t) e.textContent = t; }
    if (ok) { this.wait = this.way === 'keys' ? .9 : 1.5; this.seen = false; this.still = false; this.hand.off(); this.unlit(); this.show(S.good); const e = $('#coach'); e.classList.remove('ok'); void e.offsetWidth; e.classList.add('ok'); this.a.good(); }
  }
  /** the lesson is over, or nobody wants it: the pitch is free again */
  stop() { $('#stage').classList.remove('learning'); this.hand.off(); this.unlit(); $('#coach').hidden = true; this.a.view.beacon(null); const m = this.m, H = m && m.house; if (H) { H.hold = null; H.rest = false; } }
}
