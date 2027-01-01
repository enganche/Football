// "Chạm và vuốt": the whole pitch is the controller, as in FIFA 14 on phones. Hold and drag to run, tap to pass, swipe to shoot, tap their man to close him down.
// The reviews of that game named two faults: nobody could tell when the man was sprinting, and one thumb had to steer and kick in turn. So the ring at
// his feet turns yellow at the sprint, and a second finger may tap and swipe while the first one steers. What a gesture means is in finger.js, what is drawn on the grass in trace.js.
import * as THREE from 'three';
import { touch } from './input.js';
import { stance, tapped, swiped } from './finger.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, now = () => performance.now();

export class Flow {
  /** root: the layer over the pitch; pt: pointer event -> stage points; size: () => [w, h] */
  constructor(root, app, pt, size) {
    this.el = root; this.app = app; this.size = size; this.F = new Map(); this.run = null; this.coast = 0; this.press = false; this.on = false; this.fast = false; this.ray = new THREE.Raycaster(); this.v2 = new THREE.Vector2(); this.ring = 0; this.stroke = null; this.G = {};
    root.addEventListener('pointerdown', (e) => { if (!this.on) return; e.preventDefault(); this.app.wake && this.app.wake(); try { root.setPointerCapture(e.pointerId); } catch {} const p = pt(e), t = now(); this.F.set(e.pointerId, { x: p[0], y: p[1], t0: t, P: [[p[0], p[1], t]], L: 0, k: '' }); this.used = true; });
    root.addEventListener('pointermove', (e) => { const f = this.F.get(e.pointerId); if (!f) return; for (const q of e.getCoalescedEvents ? [...e.getCoalescedEvents(), e] : [e]) { const p = pt(q), l = f.P[f.P.length - 1], d = hyp(p[0] - l[0], p[1] - l[1]); if (d < 1.5) continue; f.L += d; f.P.push([p[0], p[1], now()]); if (f.P.length > 90) f.P.shift(); } const l = f.P[f.P.length - 1]; f.x = l[0]; f.y = l[1]; });
    const up = (e) => { const f = this.F.get(e.pointerId); if (!f) return; this.F.delete(e.pointerId); if (this.on && e.type === 'pointerup') this.lift(f, now()); if (this.run === f) this.letGo(); }; root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  }
  drop() { this.F.clear(); this.run = null; this.coast = 0; this.press = false; this.fast = false; this.ring = 0; this.stroke = null; touch.dir = null; touch.btn.sprint = touch.btn.pass = false; }
  /** the man steered from this screen, his team, the match */
  who() { const a = this.app, m = a.match; if (!m) return {}; const T = m.teams.find((t) => t.seats.some((S) => S.c === a.ctl)) || m.teams[m.me || 0], S = a.seat(T); return { m, T, p: S && S.a }; }
  /** the grass under a point of the screen; above the horizon, far away in that direction */
  ground(x, y) { const [w, h] = this.size(), c = this.app.view.cam, r = this.ray.ray; c.updateMatrixWorld(); this.ray.setFromCamera(this.v2.set(x / w * 2 - 1, 1 - y / h * 2), c); const o = r.origin, d = r.direction, k = d.y < -1e-3 ? Math.min(150, -o.y / d.y) : 150; return { x: o.x + d.x * k, z: o.z + d.z * k }; }
  /** pitch -> screen points */
  at(x, z, y = 0) { const [w, h] = this.size(), q = this.app.view.onScreen(x, y, z); return [q[0] * w, q[1] * h]; }
  /** the man under the finger: a thumb is wider than a footballer, so the nearest one within reach. Those it makes sense to touch come first */
  under(x, y, T, att) { const [w, h] = this.size(), v = this.app.view; let q = null, m = 34; for (const t of this.app.match.teams) for (const p of t.players) { const s = v.spot(p); if (!s) continue; const d = hyp(x - s[0] * w, Math.max(0, s[1] * h - y, y - s[2] * h)) + ((t === T) === att ? 0 : 10); if (d < m) { m = d; q = p; } } return q; }
  /** points a second over the last part of the movement, and where that part began */
  pace(f, t, ms = 110) { const P = f.P; let i = P.length - 1; while (i > 0 && t - P[i][2] < ms) i--; let l = 0; for (let k = i + 1; k < P.length; k++) l += hyp(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); return [l / Math.max(.03, (t - P[i][2]) / 1000), i, l]; }

  // ------------------------------------------------ a finger leaves the glass
  lift(f, t) {
    const age = t - f.t0, { m, T, p } = this.who(); if (!p) return; const d = hyp(f.x - f.P[0][0], f.y - f.P[0][1]);
    if (f.k === '' && d < 16 && age < 420) return this.give(tapped(m, T, p, this.under(f.x, f.y, T, /att|set/.test(stance(m, T, p))), this.ground(f.x, f.y)), f.P.slice(-1));
    const [v, i, l] = this.pace(f, t); if (f.k === '') { if (d >= 16) { const top = this.pace(f, t, 260)[0]; this.swipe(f.P, Math.max(v, top), false); } return; }
    if (v > 1100 && l > 64 && i < f.P.length - 1) this.swipe(f.P.slice(i), v, true); // steering with one thumb: a hard flick as it lets go is a shot, nothing else
  }
  swipe(P, v, only) {
    const { m, T, p } = this.who(), a = P[0], b = P[P.length - 1], cx = b[0] - a[0], cy = b[1] - a[1], C = hyp(cx, cy) || 1; let bend = 0; for (const q of P) { const d = ((q[0] - a[0]) * cy - (q[1] - a[1]) * cx) / C; if (Math.abs(d) > Math.abs(bend)) bend = d; }
    let goal = null; const view = this.app.view; if (view.behind) { this.app.swipe.dir = T.dir; goal = this.app.swipe.goalAt(b[0], b[1]); }
    const O = swiped(m, T, p, this.ground(a[0], a[1]), this.ground(b[0], b[1]), { v, goal, bend: Math.abs(bend) / C > .08 ? cl(bend / C * 4, -1, 1) : 0 }); if (only && !(O && O.shot)) return; this.give(O, P);
  }
  letGo() { const { m, p } = this.who(); this.run = null; this.fast = false; touch.btn.sprint = false; if (touch.dir && m && m.owner === p && !touch.rel) this.coast = .7; else touch.dir = null; } // with the ball he runs on for a moment while the thumb comes back to swipe
  give(O, P) {
    if (!O) return; const t = touch; this.last = O; if (O.rel) { t.rel = O.rel; this.press = false; if (!this.run) { t.dir = null; this.coast = 0; } } if (O.press) this.press = true; if ('pick' in O) { t.pick = O.pick; this.press = false; }
    if (O.skill) { t.btn.skill = false; t.tap.skill = true; } if (O.call) { t.btn.pass = false; t.tap.pass = true; } if (O.slide) { t.btn.lob = false; t.tap.lob = true; if (!this.run) { t.dir = O.dir; this.coast = .3; } } if (O.dash && !this.run) { t.dir = O.dash; t.btn.sprint = true; this.coast = .6; }
    if (P.length > 1) this.stroke = this.trail(P); this.mark = O.press ? null : O.mark ? { p: O.mark } : O.at ? { at: O.at } : null; this.ring = this.mark ? 1 : 0;
    this.app.buzz && this.app.buzz(O.shot ? 14 : 8); this.seen && this.seen(O);
  }

  // ------------------------------------------------ every frame
  update(m, dt) {
    const a = this.app, on = a.touchOn && a.s.tctl === 'flow' && !a.paused && !a.view.replay && !a.swipe.away && !m.pens && /^(play|restart|dead)$/.test(m.phase); if (on !== this.on) { this.on = on; this.el.hidden = !on; this.drop(); } a.view.marks.bare = on; a.view.trace.G = on ? this.G : null; if (!on) return;
    const { T, p } = this.who(), t = now(), h = this.size()[1], G = this.G; G.p = p; G.h = h; G.run = null;
    for (const f of this.F.values()) if (f.k === '' && !this.run && (t - f.t0 > 300 || t - f.t0 > 90 && (f.L > 9 || t - f.t0 > 190) && this.pace(f, t, 80)[0] < 420)) { f.k = 'run'; this.run = f; this.press = false; this.coast = 0; }
    const f = this.run; if (f && p) {
      const r = m.phase === 'restart' && m.rs, b = r && m.teams[r.team] === T && r.taker === p ? m.ball : p, g = this.ground(f.x, f.y), q = this.at(b.x, b.z), l = hyp(f.x - q[0], f.y - q[1]), ux = g.x - b.x, uz = g.z - b.z, n = hyp(ux, uz) || 1, far = cl(h * .25, 88, 150);
      const k = l < 15 ? 0 : cl((l - 15) / 42, .45, 1); touch.dir = [ux / n * k, uz / n * k]; this.fast = k > 0 && !r && l > far - (this.fast ? 16 : 0); touch.btn.sprint = this.fast; if (!a.view.behind) G.run = { x: g.x, z: g.z, fast: this.fast };
    } else if (this.coast > 0 && (this.coast -= dt) <= 0) { touch.dir = null; touch.btn.sprint = false; }
    const s = stance(m, T, p); if (this.press && !/def|loose/.test(s) && m.phase !== 'dead') this.press = false; touch.btn.pass = this.press; G.foe = this.press ? m.owner : null; this.ring = Math.max(0, this.ring - dt * 1.5); G.ring = this.ring; G.mark = this.mark;
    const cur = [...this.F.values()].find((q) => q.k === '' && q.L > 24), K = this.stroke; if (cur) G.line = this.trail(cur.P); else if (K) { K.a -= dt * 1.9; if (K.a <= 0) this.stroke = null; else if (K.air) K.P = this.glass(K.S); G.line = this.stroke; } else G.line = null;
  }
  /** a stroke of the finger as points in the world: on the grass, where it stays while the camera moves on, or behind a dead ball on a pane of glass */
  trail(P) { const k = Math.max(1, Math.ceil(P.length / 30)), S = P.filter((q, i) => i % k === 0 || i === P.length - 1), air = !!this.app.view.behind; return { S, air, a: 1, P: air ? this.glass(S) : S.map((q) => { const g = this.ground(q[0], q[1]); return [g.x, .036, g.z]; }) }; }
  glass(S) { const [w, h] = this.size(), c = this.app.view.cam, r = this.ray; c.updateMatrixWorld(); return S.map((q) => { r.setFromCamera(this.v2.set(q[0] / w * 2 - 1, 1 - q[1] / h * 2), c); const o = r.ray.origin, d = r.ray.direction; return [o.x + d.x * 3, o.y + d.y * 3, o.z + d.z * 3]; }); }
}
