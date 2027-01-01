// A skill drill on the screen: the board at the top, the rings and the line on the grass, the sounds and the best results.
import { Drill, DRILLS, starsOf } from './drills.js';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), el = () => document.querySelector('#coach');
/** results are kept for each level of difficulty */
export const keyOf = (id, level) => id + level;
export const show = (d, v) => v == null ? '–' : d.low ? `${v.toFixed(1).replace('.', ',')} ${d.unit}` : d.n ? `${v} / ${d.n}` : `${v} đường`;
export const total = (misc, level) => DRILLS.reduce((s, d) => s + starsOf(d, (misc.dr || {})[keyOf(d.id, level)]), 0);
export class Trainer {
  constructor(app, id) { this.a = app; app.match.reach = app.touchOn && app.s.tctl === 'flow' ? 14 : 99; this.D = new Drill(app.match, id); this.key = ''; this.cut(); this.draw(); }
  get p() { return this.a.match.teams[0].active; }
  /** the keys beside the man, until he has shown that he knows them */
  get tips() { const D = this.D; return D.over || D.wait > 0 || D.n > 1 || D.score > 1 ? null : D.d.tips; }
  cut() { this.D.fresh = false; this.a.view.cut(); }
  draw() {
    const D = this.D, d = D.d, clock = d.time ? Math.ceil(d.time - D.t) : d.low ? Math.floor(D.t) : null, say = this.sayT > 0 ? this.say : D.n + D.score < 1 ? this.a.touchOn && (this.a.s.tctl === 'flow' ? d.flow : d.touch) || d.tip : '', key = [D.n, D.score, clock, say].join(); if (key === this.key) return; this.key = key; const e = el(); e.hidden = false;
    const dots = d.n ? `<i class="dots">${Array.from({ length: d.n }, (_, k) => `<u class="${D.res[k] === undefined ? k === D.n ? 'now' : '' : D.res[k] ? 'on' : 'no'}"></u>`).join('')}</i>` : '', num = d.time ? `${D.score} đường, còn ${clock} giây` : d.low ? `${clock} giây` : `${D.score} / ${d.n}`;
    e.innerHTML = `${dots}<div><strong>${esc(d.name)}</strong><em>${num}</em>${say ? `<small class="${this.sayT > 0 ? this.bad ? 'bad' : 'good' : ''}">${esc(say)}</small>` : ''}</div><button data-act="drillend">Dừng</button>`;
  }
  /** the lesson's skip button has no meaning here */
  next() {}
  update(dt) {
    const D = this.D, v = this.a.view; if (D.over) return; D.update(dt); if (D.fresh) this.cut(); v.beacon(D.at || (D.to && D.id === 'pass' && !D.to.off ? [D.to.x, D.to.z] : null), D.next, D.line && D.line * D.T.dir); this.sayT = Math.max(0, (this.sayT || 0) - dt);
    const n = D.news; if (n) { D.news = null; if (n === 'over') return this.end(); if (D.said) { this.say = D.said; this.sayT = 1.6; this.bad = n === 'miss'; D.said = ''; } if (n !== 'miss') this.a.good(); } this.draw(); if (!n) return;
    const e = el(); e.classList.remove('ok'); if (n !== 'miss') { void e.offsetWidth; e.classList.add('ok'); }
  }
  end() {
    const a = this.a, D = this.D, d = D.d, M = a.modes.misc, k = keyOf(d.id, a.s.level), old = (M.dr || {})[k], v = D.value, best = v !== null && (old == null || (d.low ? v < old : v > old)); if (best) { M.dr = { ...M.dr, [k]: v }; a.modes.store('misc'); }
    a.view.beacon(null); this.r = { d, v, stars: D.stars, best: best && old != null, old: best ? v : old }; a.drilled();
  }
}
