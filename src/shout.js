// Orders from the pitch without stopping the match: the round button beside the touch controls, the d-pad, and keys 4 to 9.
// What an order does is in orders.js; this file only asks for them and shows which are in force.
import { ORDERS } from './orders.js'; import { MENTAL } from './match.js'; import { lastInput } from './input.js';
/** the rows of the panel */
export const ROWS = [['Tấn công', ['run', 'lap', 'box']], ['Phòng thủ', ['press', 'high', 'deep']], ['Thế trận', [0, 1, 2]]], ALL = [...ROWS[0][1], ...ROWS[1][1]];
export const HORN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9.500h4L15 4v16l-9-5.500H2zM17.500 8.200a5 5 0 0 1 0 7.600l1.300 1.700a7.200 7.200 0 0 0 0-11z"/></svg>';
/** a d-pad with one arm lit */
export const arm = (k) => `<svg class="dpad" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" opacity=".34"/><path d="${{ left: 'M2 9h7v6H2z', down: 'M9 15h6v7H9z', up: 'M9 2h6v7H9z', right: 'M15 9h7v6h-7z' }[k]}"/></svg>`;
export class Shout {
  /** a: the app; tone: a short sound; btns: the touch cluster */
  constructor(a, el, chips, btns, pt, tone) {
    this.a = a; this.el = el; this.chips = chips; this.tone = tone; this.row = null; this.t = 0; this.key = this.ck = '';
    const e = this.btn = document.createElement('div'); e.className = 'tb ord'; e.setAttribute('role', 'button'); e.setAttribute('aria-label', 'Lệnh nhanh'); e.style.cssText = 'right:177px;bottom:103px;width:56px;height:56px'; e.innerHTML = `${HORN}<span>Lệnh</span><em class="u">↑ Dâng lên</em><em class="d">↓ Lùi về</em>`; btns.append(e);
    let id = null, y0 = 0, f = 0, late = 0; e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (!this.can) return; id = ev.pointerId; f = 0; y0 = pt(ev)[1]; try { e.setPointerCapture(id); } catch {} e.classList.add('dn'); clearTimeout(late); late = setTimeout(() => id !== null && e.classList.add('var'), 220); });
    e.addEventListener('pointermove', (ev) => { if (ev.pointerId !== id) return; const d = pt(ev)[1] - y0; f = d < -26 ? 1 : d > 26 ? -1 : 0; e.children[2].classList.toggle('pick', f > 0); e.children[3].classList.toggle('pick', f < 0); });
    const up = (ev) => { if (ev.pointerId !== id) return; this.drop(); id = null; clearTimeout(late); if (ev.type !== 'pointerup') return; if (f) this.mood(this.T.mental + f); else this.row === 'all' ? this.close() : this.open('all'); }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
    el.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('button'); ev.preventDefault(); ev.stopPropagation(); if (b) this.pick(b.dataset.o); });
  }
  drop() { this.btn.classList.remove('dn', 'var'); for (const m of this.btn.querySelectorAll('em')) m.classList.remove('pick'); }
  get T() { const m = this.a.match; return m && m.teams[m.me || 0]; }
  /** one person against the computer, in a real match */
  get can() { const a = this.a, m = a.match; return !!m && a.state === 'match' && !a.duo && !a.online && !m.training && !m.pens && !(this.T.lock) && /^(play|restart)$/.test(m.phase); }
  open(row) { if (!this.can) return; this.row = row; this.t = 3.2; this.key = ''; this.draw(); }
  close() { if (!this.row) return; this.row = null; this.el.hidden = true; }
  pick(o) { if (o === undefined) return; /^\d$/.test(o) ? this.mood(+o) : this.give(o); this.close(); }
  mood(q) { q = Math.max(0, Math.min(2, q)); const T = this.T; if (!this.can || q === T.mental) return; T.mental = q; this.a.ui.toast('Thế trận', MENTAL[q].name, null, 1); this.said(); }
  give(id) { if (!this.can) return; const r = this.a.match.order(this.T, id), O = ORDERS[id]; if (r === null) { this.a.ui.toast(O.name, 'Cần có bóng', null, 1); return; } this.a.ui.toast(O.name, r ? O.say : 'Thôi', null, r ? 1.4 : .9); if (r) this.said(); }
  said() { this.tone(); if (this.a.touchOn && navigator.vibrate) navigator.vibrate(12); }
  /** d-pad: up for attack, down for defence, then left, up or right for one of the three. true: the press was used here */
  pad(k) {
    if (!this.can) { this.close(); return /^m[ud]$/.test(k); } const R = this.row === 'att' ? ROWS[0][1] : this.row === 'def' ? ROWS[1][1] : null; if (!R) { if (k === 'mu') this.open('att'); else if (k === 'md') this.open('def'); else return false; return true; }
    if (k === 'md') this.close(); else this.pick(R[{ ml: 0, mu: 1, mr: 2 }[k]]); return true;
  }
  /** number keys: 1 to 3 how bold the side plays, 4 to 9 the orders */
  num(n) { if (n < 4) this.mood(n - 1); else if (ALL[n - 4]) this.give(ALL[n - 4]); }
  draw() {
    const m = this.a.match, T = this.T, all = this.row === 'all', mine = m.owner && m.owner.T === T, L = all ? ROWS : [ROWS[this.row === 'att' ? 0 : 1]], on = (o) => typeof o === 'number' ? T.mental === o : m.ordered(T, o) > 0, key = this.row + mine + L.map((r) => r[1].map(on)).join(); if (key === this.key) return; this.key = key;
    this.el.className = all ? '' : 'one'; this.el.hidden = false; this.el.innerHTML = L.map(([n, R]) => `<b>${n}</b>${R.map((o, i) => `<button data-o="${o}" class="${on(o) ? 'on' : ''}" ${o === 'run' && !mine ? 'disabled' : ''}>${all ? '' : arm(['left', 'up', 'right'][i])}${typeof o === 'number' ? MENTAL[o].name : ORDERS[o].name}</button>`).join('')}`).join('');
  }
  /** every frame */
  update(dt) {
    const can = this.can; if (this.was !== can) { this.was = can; this.btn.classList.toggle('off', !can); } if (this.row) { if (!can || (this.t -= dt) <= 0) this.close(); else this.draw(); }
    const S = this.a.s; if (can && !S.ordTip && this.a.match.phase === 'play' && (this.age = (this.age || 0) + dt) > 14) { S.ordTip = 1; this.a.keep(); const k = lastInput(); this.a.ui.toast('Lệnh nhanh', k === 'pad' ? 'Mũi tên lên hoặc xuống trên tay cầm để ra lệnh cho cả đội' : k === 'keys' ? 'Phím 4 đến 9 để ra lệnh cho cả đội' : 'Chạm nút Lệnh để chỉ huy cả đội', null, 3.4); }
    const m = this.a.match, T = this.T, L = !can ? [] : ALL.filter((o) => m.ordered(T, o) > 0).map((o) => [o, ORDERS[o].time ? Math.ceil(m.ordered(T, o)) : 0]), k = L.join(); if (k === this.ck) return; this.ck = k; this.chips.hidden = !L.length; this.chips.innerHTML = L.map(([o, s]) => `<span>${ORDERS[o].name}${s ? `<b>${s}</b>` : ''}</span>`).join('');
  }
}
