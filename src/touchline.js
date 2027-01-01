// The two assistant referees. Each one keeps level with the second last defender of his half: sideways and facing the pitch while it is slow, at a run when the line moves away.
// The flag tells what he has seen: straight up for offside, along the line for a throw-in, down for a corner, across the pitch for a goal kick, waved for a foul near him.
import * as THREE from 'three';
import { PITCH } from './physics.js';
import { frame } from './moves.js';
const { hx: HX, hz: HZ } = PITCH, cl = (v, a, b) => v < a ? a : v > b ? b : v, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), Z = V(0, 0, 1);
const _u = V(), _f = V(), _n = V(), _s = V(), _c = V(), _p = V(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _m = new THREE.Matrix4(), _o = { stance: 'idle', over: null };
/** stretch one arm towards d, a direction seen from the body (x: his left, z: in front of him); w: how far the gesture has come, 0 to 1 */
export function reach(rig, s, d, w) {
  if (w <= 0) return; const A = rig.arms || (rig.arms = Object.fromEntries(['L', 'R'].map((k) => { const at = (n) => rig.bones.find((b) => b.name === n + k), arm = at('arm'), fore = at('fore'), hand = at('hand'), u = fore.position.clone().normalize(), f = hand.position.clone().normalize(); return [k, { clav: at('clav'), arm, fore, hand, u, f, n: u.clone().cross(f).normalize(), g: k === 'L' ? 1 : -1 }]; }))), a = A[s];
  if (d.y > 0) a.clav.quaternion.premultiply(_q.setFromAxisAngle(Z, a.g * .32 * d.y * w)); const C = _r.identity(); for (let b = a.arm.parent; b.isBone; b = b.parent) C.premultiply(b.quaternion);
  const fw = V(-a.g * .25, Math.max(0, d.z), 1 - Math.max(0, d.z) * .9); fw.addScaledVector(d, -fw.dot(d)).normalize(); const f0 = d.clone().multiplyScalar(.995).addScaledVector(fw, .10), N = d.clone().cross(fw).normalize(), w1 = frame(a.u, a.n, d, N), w2 = frame(a.f, a.n, f0, N);
  a.arm.quaternion.slerp(C.invert().multiply(w1), w); a.fore.quaternion.slerp(w1.invert().multiply(w2), w);
}
/** a row of gestures: L = [[world direction, seconds, sway]]. The arm swings from one to the next */
export class Signal {
  constructor() { this.w = 0; this.t = 0; this.L = null; this.d = V(0, 1, 0); this.b = V(); }
  give(L, hand, wait = .12) { this.L = L; this.hand = hand; this.t = -wait; this.fresh = this.w <= .01; }
  stop() { this.L = null; }
  get on() { return !!this.L; }
  step(dt, rig, yaw) {
    let to = null, sway = 0; if (this.L) { this.t += dt; let t = this.t; if (t >= 0) { for (const [d, s, k] of this.L) { if (t < s) { to = d; sway = k || 0; break; } t -= s; } if (!to) this.L = null; } else this.w = Math.max(0, this.w - dt * 5); }
    if (to) { _u.copy(to); if (sway) _u.x += Math.sin(this.t * 11) * sway; _u.normalize(); if (this.fresh) { this.d.copy(_u); this.fresh = false; } else this.d.lerp(_u, 1 - Math.exp(-dt * 11)).normalize(); this.w = Math.min(1, this.w + dt / .24); } else if (!this.L) this.w = Math.max(0, this.w - dt / .34);
    if (this.w > 0) reach(rig, this.hand, this.b.copy(this.d).applyAxisAngle(Y, -yaw), this.w * this.w * (3 - 2 * this.w));
  }
}
const W = .44, H = .36, NX = 6, NY = 3, STAFF = .60;
/** i: 1 for the assistant in front of the main stand, 2 for the one on the camera's side */
export class Assistant {
  constructor(scene, o, i) {
    this.o = o; this.end = i === 1 ? 1 : -1; this.side = i === 1 ? -1 : 1; this.sig = new Signal(); this.hand = 'R'; this.t = i * 2.3; this.go = this.run = false;
    const c = document.createElement('canvas'); c.width = 64; c.height = 48; const x = c.getContext('2d'); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { x.fillStyle = (a + b) % 2 ? '#ff3b1f' : '#f4f01c'; x.fillRect(a * 16, b * 16, 16, 16); } this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
    const g = this.geo = new THREE.PlaneGeometry(W, H, NX, NY); this.rest = g.attributes.position.array.slice(); this.mat = new THREE.MeshStandardMaterial({ map: this.tex, roughness: .8, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: this.tex, emissiveIntensity: .22 }); const cloth = new THREE.Mesh(g, this.mat);
    const s = this.pole = new THREE.CylinderGeometry(.011, .014, STAFF, 6); s.translate(0, STAFF / 2 - .08, 0); this.wood = new THREE.MeshStandardMaterial({ color: '#1c1e22', roughness: .6 }); const staff = new THREE.Mesh(s, this.wood); cloth.castShadow = staff.castShadow = true; cloth.frustumCulled = staff.frustumCulled = false; this.flag = new THREE.Group(); this.flag.add(cloth, staff); this.flag.matrixAutoUpdate = false; this.scene = scene; scene.add(this.flag);
  }
  /** which hand points that way along the line, when he faces the pitch */
  toward(dx) { return dx * -this.side > 0 ? 'L' : 'R'; }
  /** the whistle has gone. e: the match event; b: where the ball is. Returns true when this was his flag */
  saw(e, b, m) {
    const S = this.side, E = this.end, o = this.o, T = m.teams[e.team], along = V(T.dir * .74, .66, 0), s = this.sig; if (!T) return false;
    if (e.why === 'offside') { if (T.dir === E) return false; const far = Math.abs(b.z - S * HZ), up = far > 45 ? .6 : far < 23 ? -.6 : 0; s.give([[V(0, 1, 0), 1.25], [V(0, up, -S), 1.1]], 'R', .1); return true; } // he watches the line of the side that now gets the free kick
    if (e.kind === 'throw') { if (Math.sign(b.z) !== S) return false; s.give([[along, 2]], this.toward(T.dir), .18); return true; }
    if (Math.sign(b.x || 1) !== E) return false;
    if (e.kind === 'corner') { s.give([[V(E * .62, -.72, -S * .30), 1.7]], this.toward(E), .2); return true; }
    if (e.kind === 'goalkick') { s.give([[V(0, -.06, -S), 1.7]], 'R', .2); return true; }
    if (e.kind === 'free' && e.why && Math.hypot(b.x - o.x, b.z - o.z) < 17) { s.give([[V(0, 1, 0), .9, .55], [along, 1.2]], this.toward(T.dir), .05); return true; }
    return false;
  }
  /** where he belongs now */
  spot(m, b) {
    const S = this.side, E = this.end, T = m.teams.find((t) => t.dir === E) || m.teams[0], r = m.phase === 'restart' && m.rs, here = Math.sign(b.x || 1) === E; let x = E * cl(m.offLine(T), 0, HX), z = S * (HZ + 1.2);
    if (m.phase === 'goal') { if (here) x = E * 20; } // a good goal: back up the line towards halfway
    else if (here && ((r && r.type === 'penalty') || (m.pens && m.rs))) { x = E * (HX + .9); z = S * 20.3; } // on the goal line, to see whether the ball is in
    else if (here && r && r.type === 'corner') { x = E * (HX + 1); z = S * (HZ + (Math.sign(r.z) === S ? 2.3 : 1.2)); }
    else if (r && r.type === 'throw' && Math.sign(r.z) === S && Math.abs(x - r.x) < 2.8) x = r.x + (x < r.x ? -2.8 : 2.8);
    return [x, z];
  }
  step(dt, v) {
    const o = this.o, m = v.m, b = m.ball, S = this.side, [tx, tz] = this.spot(m, b); if (v.snap && Math.hypot(tx - o.x, tz - o.z) > 3) { o.x = tx; o.z = tz; o.vx = o.vz = 0; this.go = this.run = false; o.yaw = S > 0 ? Math.PI : 0; o.rig.at = null; }
    const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz), talk = this.sig.on && this.sig.t > -.1; this.go = !talk && d > (this.go ? .22 : .85); const w = this.go ? Math.min(7, .5 + d * 1.25) : 0, k = Math.min(1, dt * 5); o.vx += (w ? dx / d * w : 0) * k - o.vx * k; o.vz += (w ? dz / d * w : 0) * k - o.vz * k; if (!w && Math.hypot(o.vx, o.vz) < .12) o.vx = o.vz = 0; o.x += o.vx * dt; o.z += o.vz * dt;
    const s = Math.hypot(o.vx, o.vz), in0 = S > 0 ? Math.PI : 0, ball = Math.atan2(b.x - o.x, b.z - o.z); this.run = s > (this.run ? 2.7 : 3.5); const y = this.run ? Math.atan2(o.vx, o.vz) : in0 + (talk ? 0 : cl(turn(ball - in0), -.5, .5)); o.yaw += turn(y - o.yaw) * Math.min(1, dt * 8);
    if (!this.sig.on && this.sig.w <= 0) this.hand = this.run ? o.vx * -S > 0 ? 'R' : 'L' : 'R'; else this.hand = this.sig.hand; // on the run the flag is in the hand on the side of the pitch, for the referee to see
    o.lag = (o.lag || 0) + dt; if (o.rig.seen !== false || (v.fn + this.end) % 3 === 0) { const q = _o; q.speed = s; q.rel = s > .15 ? turn(Math.atan2(o.vx, o.vz) - o.yaw) : 0; q.look = turn(ball - o.yaw); q.x = o.x; q.z = o.z; q.yaw = o.yaw; q.y = 0; o.rig.update(o.lag, q); this.sig.step(o.lag, o.rig, o.yaw); o.lag = 0; }
    o.rig.root.position.set(o.x, 0, o.z); o.rig.root.rotation.set(0, o.yaw, 0);
  }
  /** the flag goes where his hand is: in line with the arm when he signals, hanging by his leg otherwise. The cloth falls, drags behind him and flutters */
  carry(dt) {
    const o = this.o, r = o.rig.root; this.t += dt; this.flag.visible = r.visible && r.position.y > -5; if (!this.flag.visible) return; if (!o.rig.arms) reach(o.rig, 'R', Y, 1e-6); const a = o.rig.arms[this.hand], w = this.sig.w; a.hand.updateWorldMatrix(true, false); _p.setFromMatrixPosition(a.hand.matrixWorld);
    _s.copy(a.f).applyQuaternion(a.fore.getWorldQuaternion(_q)); const k = .72 * (1 - w); _s.multiplyScalar(1 - k); _s.y -= k; _s.normalize(); _p.addScaledVector(_s, .07);
    const vx = o.vx || 0, vz = o.vz || 0, sp = Math.hypot(vx, vz), t = this.t; const g = a.g * (1 - w), sy = Math.sin(o.yaw), cy = Math.cos(o.yaw); /* hanging: away from his leg and a little behind him; up in the air: with the wind */ _c.set(w * .34 + Math.sin(t * 1.3) * .12 - vx * .22 + g * cy * .8 - sy * .35 * (1 - w), -.55 * w, w * .12 + Math.sin(t * .9) * .1 - vz * .22 - g * sy * .8 - cy * .35 * (1 - w)); _c.addScaledVector(_s, -_c.dot(_s)); if (_c.lengthSq() < .004) _c.set(1, 0, 0).addScaledVector(_s, -_s.x); _c.normalize(); _n.crossVectors(_c, _s); this.flag.matrix.copy(_m.makeBasis(_c, _s, _n).setPosition(_p)); this.flag.matrixWorldNeedsUpdate = true;
    const P = this.geo.attributes.position, R = this.rest, droop = .03 + Math.max(0, _s.y) * .11 / (1 + sp * .4), amp = .018 + .012 * Math.min(4, sp) + (w > .5 ? .012 : 0); for (let i = 0; i < P.count; i++) { const u = (R[i * 3] + W / 2) / W, q = R[i * 3 + 1]; P.array[i * 3] = u * W * .97 + .01; P.array[i * 3 + 1] = q + STAFF - .08 - H / 2 - droop * u * u; P.array[i * 3 + 2] = Math.sin(u * 5.2 - t * (7 + sp) + q * 3) * amp * u * 1.6; } P.needsUpdate = true;
  }
  /** nothing in the air any more, he stands where he is put */
  calm() { this.sig.L = null; this.sig.w = 0; this.hand = 'R'; }
  dispose(retire) { this.scene.remove(this.flag); this.geo.dispose(); this.pole.dispose(); this.tex.dispose(); retire(this.mat); retire(this.wood); }
}
/** what the referee shows with an open hand: the side that gets the ball, the spot, the centre after a goal */
export function refSigns(s, e, b, m, o) {
  const T = m.teams[e.team]; if (!T) return; const to = (x, z, y = 0) => { const d = V(x - o.x, 0, z - o.z).normalize(); d.y = y; return d.normalize(); }, L = e.type === 'goal' ? [[to(0, 0, .05), 1.5]] : e.kind === 'penalty' ? [[to(T.dir * (HX - 11), 0, -.18), 1.9]] : e.why === 'offside' ? [[V(0, 1, 0), 1.7]] : e.kind === 'corner' ? [[to(T.dir * HX, Math.sign(b.z || 1) * HZ, .1), 1.2]] : e.kind === 'free' || e.kind === 'throw' ? [[V(T.dir, .22, 0).normalize(), 1.4]] : null; if (!L) return;
  const d = L[0][0].clone().applyAxisAngle(Y, -o.yaw); s.give(L, d.x > 0 ? 'L' : 'R', .15);
}
