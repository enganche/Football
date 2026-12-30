// Sixty-second lesson on the training pitch: one instruction at a time, ticked off by what really happens in the match.
const hyp = Math.hypot;
export class Coach {
  constructor(app) { this.a = app; this.i = -1; this.done = false; this.t = 0; this.next(); }
  /** keys beside the man; on a touch screen the board names the button instead */
  get tips() { return this.done || this.wait > 0 || !this.S ? null : this.S[this.i][4]; }
  get m() { return this.a.match; } get p() { return this.a.ctl && this.m.teams[0].active; }
  steps() {
    const tc = this.a.touchOn, g = (a) => tc ? this.a.ui.glyph(a) : '', T = this.m.teams[0]; return [
      ['Chạy tới vòng sáng', g('move'), () => { const p = this.p; this.at = [p.x + 13, p.z < 0 ? p.z + 9 : p.z - 9]; }, () => hyp(this.p.x - this.at[0], this.p.z - this.at[1]) < 1.7, [['move', 'chạy']]],
      ['Giữ để chạy nhanh tới vòng kế', g('sprint'), () => { const p = this.p; this.at = [Math.min(44, p.x + 16), -p.z * .6]; this.sp = 0; }, (dt) => { if (this.p.sprint) this.sp += dt; return hyp(this.p.x - this.at[0], this.p.z - this.at[1]) < 2 && this.sp > .4; }, [['sprint', 'giữ để chạy nhanh']]],
      ['Hướng cần về đồng đội rồi chuyền', g('pass'), () => { this.n0 = T.st.passOk; }, () => { this.n = [T.st.passOk - this.n0, 2]; return this.n[0] >= 2; }, [['pass', 'chuyền']]],
      ['Chọc khe để đồng đội băng lên', g('through'), () => { this.n0 = T.st.passOk; this.th = false; }, () => { if (this.a.ctl.state.release && this.a.ctl.state.release.btn === 'through') this.th = true; return this.th && T.st.passOk > this.n0; }, [['through', 'chọc khe']]],
      ['Lại gần khung thành, giữ nút sút khoảng nửa giây rồi thả', g('shoot'), () => { this.n0 = T.st.on; }, () => T.st.on > this.n0, [['shoot', 'giữ rồi thả']]],
      ['Đối phương có bóng. Áp sát rồi tranh bóng', g('tackle'), () => this.defend(), () => { const o = this.m.owner; if (o && o.T.i === 1) this.had = true; if (this.m.phase === 'play' && !this.had && this.m.pt > 5) this.defend(); return this.had && o && o.T.i === 0 && o.k > 0; }, [['press', 'giữ để áp sát'], ['steal', 'tranh bóng']]],
    ];
  }
  defend() { // three opponents come on with the ball
    const m = this.m, D = m.teams[1], A = m.teams[0]; this.had = false; if (m.phase !== 'play') { m.phase = 'play'; m.pt = 0; } m.held = null; m.shot = null; m.target = null; [[7, 2, -6], [8, 6, 8], [9, 4, 1]].forEach(([k, x, z]) => { const p = D.players[k]; p.off = false; p.act = null; p.stun = 0; p.x = x; p.z = z; p.vx = p.vz = 0; p.yaw = -Math.PI / 2; }); A.players.forEach((p, i) => { if (i > 4) { p.x = -14 + (i % 3) * 4; p.z = (i - 7) * 7; p.vx = p.vz = 0; p.act = null; } });
    const o = D.players[9]; m.ball.place(o.x - .5, .11, o.z); m.owner = o; m.lastTouch = o; m.kickId++; m.offside = null; m.setActive(A, m.nearest(A, 0, 0)); this.a.view.cut();
  }
  next() { this.i++; this.S = this.steps(); if (this.i >= this.S.length) { this.done = true; this.a.view.beacon(null); this.show('Bạn đã sẵn sàng', '', true); this.a.taught(); return; } this.at = null; this.n = null; this.wait = 0; this.S[this.i][2](); this.show(this.S[this.i][0], this.S[this.i][1]); }
  show(t, g, end) { const e = document.querySelector('#coach'), n = this.S.length; e.hidden = false; e.innerHTML = `<i>${Array.from({ length: n }, (_, k) => `<u class="${k < this.i ? 'on' : k === this.i ? 'now' : ''}"></u>`).join('')}</i><div>${g ? `<span class="g">${g}</span>` : ''}<strong>${t}</strong><em></em></div><button data-act="${end ? 'coachend' : 'coachskip'}">${end ? 'Về trang chính' : 'Bỏ qua'}</button>`; }
  update(dt) { if (this.done || !this.p) return; this.a.view.beacon(this.at); if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.next(); return; } let ok = false; try { ok = this.S[this.i][3](dt); } catch {} if (this.n) { const e = document.querySelector('#coach em'), t = `${Math.min(...this.n)} / ${this.n[1]}`; if (e && e.textContent !== t) e.textContent = t; } if (ok) { this.wait = .7; const e = document.querySelector('#coach'); e.classList.remove('ok'); void e.offsetWidth; e.classList.add('ok'); this.a.good(); } }
}
