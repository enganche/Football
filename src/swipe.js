// Penalties by touch or mouse, the way football games on phones do it: draw from the ball to the goal.
// The end of the line is the target, its speed is the power, its bend is the curl. The keeper dives the same way.
import * as THREE from 'three';
import { touch } from './input.js';
import { PITCH } from './physics.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, GH = PITCH.goalHalf, GT = PITCH.goalH;
const NS = 'http://www.w3.org/2000/svg', el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
/** swipe speed in screen heights a second -> power. An easy flick lands in the good zone. */
export const powerOf = (v) => cl(.30 + .50 * ((v - .45) / 2.1), .28, 1);
export const GOOD = [.46, .80];
export class Swipe {
  /** pt: pointer event -> stage pixels, size: () => [w, h] */
  constructor(root, app, pt, size) {
    this.app = app; this.size = size; this.el = root; this.svg = root.querySelector('svg'); this.txt = root.querySelector('p'); this.meter = root.querySelector('.pm'); this.id = null; this.kind = ''; this.ray = new THREE.Raycaster(); this.shown = 0;
    this.halo = el('circle', { class: 'halo', r: 34 }); this.guide = el('path', { class: 'guide' }); this.dot = el('circle', { class: 'gd', r: 9 }); this.line0 = el('path', { class: 'ln0' }); this.line = el('path', { class: 'ln' }); this.svg.append(this.halo, this.guide, this.dot, this.line0, this.line);
    root.addEventListener('pointerdown', (e) => { if (this.id !== null || !this.kind) return; e.preventDefault(); this.id = e.pointerId; try { root.setPointerCapture(e.pointerId); } catch {} const p = pt(e); this.P = [[p[0], p[1], performance.now()]]; this.fired = false; this.used = true; this.draw(); });
    root.addEventListener('pointermove', (e) => { if (e.pointerId !== this.id || this.fired) return; for (const q of e.getCoalescedEvents ? [...e.getCoalescedEvents(), e] : [e]) { const p = pt(q), l = this.P[this.P.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2) this.P.push([p[0], p[1], performance.now()]); } this.draw(); if (this.kind === 'save' && this.len() > this.size()[1] * .20) this.fire(); });
    const up = (e) => { if (e.pointerId !== this.id) return; this.id = null; if (!this.fired && e.type === 'pointerup') this.fire(); else if (!this.fired) this.clear(); }; root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  }
  len() { let s = 0; for (let i = 1; i < this.P.length; i++) s += Math.hypot(this.P[i][0] - this.P[i - 1][0], this.P[i][1] - this.P[i - 1][1]); return s; }
  /** screen point -> [z, y] on the goal plane, as seen by the match camera */
  goalAt(x, y) { const [w, h] = this.size(), c = this.app.view.cam, gx = this.dir * PITCH.hx, r = this.ray.ray; c.updateMatrixWorld(); this.ray.setFromCamera(new THREE.Vector2(x / w * 2 - 1, 1 - y / h * 2), c); const t = (gx - r.origin.x) / r.direction.x; if (!(t > 0)) return [0, 9]; return [r.origin.z + r.direction.z * t, r.origin.y + r.direction.y * t]; }
  toScreen(x, y, z) { const [w, h] = this.size(), v = new THREE.Vector3(x, y, z).project(this.app.view.cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }
  /** a near miss of the finger still counts as the corner, a clear miss does not */
  target(p) { let [z, y] = this.goalAt(p[0], p[1]); const s = Math.sign(z) || 1; if (Math.abs(z) > GH - .22 && Math.abs(z) < GH + .55) z = s * (GH - .24); if (y > GT - .26 && y < GT + .45) y = GT - .30; return [cl(z, -GH - 3, GH + 3), cl(y, .12, GT + 2.4)]; }
  read() {
    const P = this.P, a = P[0], b = P[P.length - 1], [w, h] = this.size(), L = this.len(), tap = L < h * .06; let i = P.length - 1; while (i > 0 && b[2] - P[i][2] < 260) i--; let l = 0; for (let k = i + 1; k < P.length; k++) l += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); const dt = Math.max(.03, (b[2] - P[i][2]) / 1000);
    const cx = b[0] - a[0], cy = b[1] - a[1], C = Math.hypot(cx, cy) || 1; let bend = 0; for (const p of P) { const d = ((p[0] - a[0]) * cy - (p[1] - a[1]) * cx) / C; if (Math.abs(d) > Math.abs(bend)) bend = d; }
    const [z, y] = this.target(b); return { tap, z, y, power: tap ? .50 : powerOf(l / h / dt), curl: Math.abs(bend) / C > .07 ? cl(bend / C * 4, -1, 1) : 0 };
  }
  fire() {
    const r = this.read(); this.fired = true; if (this.kind === 'shot') { if (r.tap && (Math.abs(r.z) > GH + .6 || r.y > GT + .6 || this.goalAt(...this.P[0])[1] < -.4)) { this.clear(); return; } touch.pk = { k: 'shot', z: r.z, y: r.y, p: r.power, c: r.curl }; this.last = r; this.meter.style.setProperty('--v', r.power); this.meter.classList.add('on'); }
    else { const a = this.P[0], b = this.P[this.P.length - 1]; let t = this.target(b); if (!r.tap) { const h = this.size()[1], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.sign(dx) * this.dir; if (Math.abs(dx) > h * .07) t[0] = q * Math.max(2.3, t[0] * q); t[1] = dy > h * .05 ? .3 : -dy > Math.abs(dx) * .6 ? 1.75 : .9; } touch.pk = { k: 'save', z: cl(t[0], -GH, GH), y: cl(t[1], .2, GT - .15) }; }
    if (navigator.vibrate) navigator.vibrate(12); this.fade = 1;
  }
  clear() { this.P = null; this.line.setAttribute('d', ''); this.line0.setAttribute('d', ''); this.fade = 0; }
  draw() { const P = this.P; if (!P) return; let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`; for (let i = 1; i < P.length - 1; i++) d += `Q${P[i][0].toFixed(1)},${P[i][1].toFixed(1)} ${((P[i][0] + P[i + 1][0]) / 2).toFixed(1)},${((P[i][1] + P[i + 1][1]) / 2).toFixed(1)}`; const e = P[P.length - 1]; d += `L${e[0].toFixed(1)},${e[1].toFixed(1)}`; this.line.setAttribute('d', d); this.line0.setAttribute('d', d); }
  /** every frame: decide whether it is my turn and move the hint */
  update(m, dt) {
    const a = this.app, r = m && (m.phase === 'restart' || (m.phase === 'play' && m.pt < .5)) && m.rs && m.rs.type === 'penalty' ? m.rs : null, me = (c) => c && (c === a.ctl || (!a.online && (c.src.touch || c.src.keys))); let k = '';
    if (r && !a.paused && !a.view.replay) { const T = m.teams[r.team], K = m.teams[1 - r.team], keep = K.players[0]; if (m.phase === 'restart' && !r.go && me(m.boss(T, r.taker))) k = 'shot'; else if (me(m.boss(K, keep)) && !r.saved) k = 'save'; this.dir = T.dir; }
    if (k !== this.kind) { this.kind = k; this.el.hidden = !k; if (k) touch.reset(); this.id = null; this.t = 0; if (k) { this.clear(); this.meter.classList.remove('on'); this.meter.hidden = k !== 'shot'; this.used = false; this.txt.textContent = k === 'shot' ? 'Vuốt từ bóng tới chỗ muốn sút' : 'Vuốt về phía muốn bay người'; this.el.className = k; } }
    const away = !!k || !!(m && (m.pens || (r && m.phase === 'restart'))); if (away !== this.away) { this.away = away; document.getElementById('touch').classList.toggle('away', away); }
    if (!k) return; this.t += dt; const [w, h] = this.size(); this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    if (this.fade > 0 && this.fired) { this.fade = Math.max(0, this.fade - dt * 1.8); this.line.style.opacity = this.line0.style.opacity = this.fade; } else this.line.style.opacity = this.line0.style.opacity = 1;
    if (this.P && this.id !== null && !this.fired && k === 'shot') { const q = this.read(); this.meter.classList.add('on'); this.meter.style.setProperty('--v', q.power); this.aim = [q.z, q.y]; } else if (!this.fired) this.aim = null; else if (this.last && k === 'shot') this.aim = [this.last.z, this.last.y];
    // hint: a dot that runs along the gesture until the first touch
    const show = !this.used && this.t > .35, gx = this.dir * PITCH.hx, A = k === 'shot' ? this.toScreen(m.ball.x, .1, m.ball.z) : this.toScreen(gx, 1.1, 0), sd = Math.floor(this.t / 1.9) % 2 ? 1 : -1, B = this.toScreen(gx, k === 'shot' ? 1.5 : .9, sd * 2.7), u = cl((this.t % 1.9 - .2) / 1.0, 0, 1), e = u * u * (3 - 2 * u), C = [(A[0] + B[0]) / 2 + (B[1] - A[1]) * .10 * sd, (A[1] + B[1]) / 2]; const at = (t) => [0, 1].map((i) => A[i] * (1 - t) ** 2 + 2 * C[i] * t * (1 - t) + B[i] * t * t), D = at(e), M = [(A[0] * (1 - e) + C[0] * e), (A[1] * (1 - e) + C[1] * e)];
    for (const q of [this.guide, this.dot]) q.style.display = show ? '' : 'none'; if (show) { this.guide.setAttribute('d', `M${A[0]},${A[1]}Q${M[0]},${M[1]} ${D[0]},${D[1]}`); this.dot.setAttribute('cx', D[0]); this.dot.setAttribute('cy', D[1]); const o = this.t % 1.9 > 1.45 ? 0 : 1; this.guide.style.opacity = this.dot.style.opacity = o; }
    this.halo.style.display = k === 'shot' && this.id === null && !this.fired ? '' : 'none'; this.halo.setAttribute('cx', A[0]); this.halo.setAttribute('cy', A[1]); this.halo.setAttribute('r', 26 + Math.sin(this.t * 5) * 4); this.txt.style.opacity = this.used ? 0 : 1;
  }
}
