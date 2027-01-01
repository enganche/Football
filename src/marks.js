// Everything drawn on the grass for the people who play: the ring under your man, a faint one under the next man,
// a dashed one under the mate who gets the pass, and the trail that shows where a dead ball will go.
import * as THREE from 'three';
import { PITCH, Ball, aimKick } from './physics.js';
/** one colour for each human on the pitch */
/** the colour of a kick being charged, 0 to 1: green, yellow, orange, and red from where a shot starts to fly over the bar */
const HEAT = [[0, 52, 214, 104], [.28, 126, 226, 62], [.46, 255, 222, 58], [.66, 255, 150, 40], [.84, 255, 58, 44], [1, 255, 34, 48]];
export const heat = (p) => { let i = 1; while (i < HEAT.length - 1 && p > HEAT[i][0]) i++; const a = HEAT[i - 1], b = HEAT[i], t = Math.max(0, Math.min(1, (p - a[0]) / (b[0] - a[0]))); return `rgb(${[1, 2, 3].map((k) => Math.round(a[k] + (b[k] - a[k]) * t)).join(',')})`; }, HOT = .84;
export const SEAT = ['#ffe14a', '#35e0ff', '#ff7ad9', '#8dff6a'];
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, N = 40, WHITE = '#ffffff';
export const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>';
export const mat = (uniforms, vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, ...o });
// z of the plane points where the man looks. kind 0: your man, 1: the next one, 2: who gets the pass
export const DISC_V = 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const DISC_F = `varying vec2 vP; uniform vec3 uC; uniform float uA, uK, uF, uT;
  float band(float r, float at, float h, float w) { return 1. - smoothstep(h, h + w, abs(r - at)); }
  void main() {
    float r = length(vP), w = fwidth(r) * 1.1 + .004, f = vP.y / max(r, .001), t = atan(vP.x, vP.y), a = 0., dark = 0.; vec3 c = uC;
    if (uK < .5) {
      float k = smoothstep(-.9, .75, f), q = (r - .62) * 5.2; a = band(r, .62, mix(.014, .05, k), w) * mix(.34, 1., k); a = max(a, exp(-q * q) * .20 * k); a = max(a, step(r, .62) * .10 * r);
      vec2 p = vec2(abs(vP.x), 1.06 - vP.y); float d = min(p.y * .66 - p.x, .25 - p.y), v = p.y - .17 - p.x * .55; a = max(a, smoothstep(-w * .5, w * .5, d) * (1. - smoothstep(0., w, v)));
      if (uF > .001) { float g = band(r, .62 + uF * .85, .03 + .03 * uF, w * 1.5) * (1. - uF) ; a = max(a, g); }
      dark = max(band(r, .62, .07, .08), smoothstep(-.06, .02, d)) * .30;
    } else if (uK < 1.5) { float s = abs(fract(t / 6.28318 * 3. + uT * .08) - .5); a = band(r, .56, .026, w) * smoothstep(.10, .16, s); dark = band(r, .56, .04, .05) * .2; }
    else { float s = abs(fract(t / 6.28318 * 8. - uT * .35) - .5); a = band(r, .60, .030, w) * smoothstep(.10, .16, s); a = max(a, step(r, .6) * .10 * r); dark = band(r, .60, .05, .06) * .25; }
    float o = max(a, dark); if (o < .004) discard; gl_FragColor = vec4(mix(vec3(0.), c, a / o), o * uA); ${END} }`;
// a ribbon that begins at the ball in the player's colour, turns white and fades out; faint arrows run along it
const LINE_V = 'attribute vec3 aS; varying vec3 vS; void main() { vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const LINE_F = `varying vec3 vS; uniform vec3 uC; uniform float uA, uT, uW, uE, uH;
  void main() {
    float e = 1. - smoothstep(.62, 1., abs(vS.y)), d = vS.z / uW, f = smoothstep(0., .05, vS.x) * (1. - smoothstep(uE * .35, uE, vS.x)); float q = fract(d * .20 - abs(vS.y) * .20 - uT * 1.1), g = smoothstep(0., .07, q) * (1. - smoothstep(.34, .46, q));
    float a = f * e * (.50 + .50 * g); if (a < .004) discard; gl_FragColor = vec4(mix(uC, vec3(1.), smoothstep(.04, .60, vS.x / uE) * uH), a * uA); ${END} }`;
// four small corners round the ball, facing the camera
const BOX_F = `varying vec2 vP; uniform vec3 uC; uniform float uA, uW;
  void main() { vec2 p = abs(vP); float m = max(p.x, p.y), n = min(p.x, p.y), w = fwidth(m); float a = (1. - smoothstep(uW * .5, uW * .5 + w, abs(m - .9))) * smoothstep(.46 - w, .46 + w, n), s = (1. - smoothstep(uW, uW * 2., abs(m - .9))) * smoothstep(.36, .46, n) * .4, o = max(a, s); if (o < .004) discard; gl_FragColor = vec4(uC * (a / o), o * uA); ${END} }`;

export class Marks {
  constructor(scene) {
    this.scene = scene; this.all = []; const g = this.disc = new THREE.PlaneGeometry(3.2, 3.2); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); /* facing up */ this.u = { value: 0 };
    const ring = (c, k, a) => this.add(new THREE.Mesh(g, mat({ uC: { value: new THREE.Color(c) }, uA: { value: a }, uK: { value: k }, uF: { value: 0 }, uT: this.u }, DISC_V, DISC_F, { side: THREE.DoubleSide })), 2);
    this.ring = SEAT.map((c) => ring(c, 0, .95)); this.next = SEAT.map((c) => ring(c, 1, .7)); this.to = ring(WHITE, 2, .9);
    const line = () => { const q = new THREE.BufferGeometry(), V = (N + 1) * 2, S = new Float32Array(V * 3), I = []; for (let i = 0; i <= N; i++) { S[i * 6] = S[i * 6 + 3] = i / N; S[i * 6 + 1] = -1; S[i * 6 + 4] = 1; if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); q.setAttribute('aS', new THREE.BufferAttribute(S, 3)); q.setIndex(I); const m = this.add(new THREE.Mesh(q, mat({ uC: { value: new THREE.Color(SEAT[0]) }, uA: { value: 1 }, uT: this.u, uW: { value: .3 }, uE: { value: 1 }, uH: { value: 1 } }, LINE_V, LINE_F, { side: THREE.DoubleSide })), 3); m.frustumCulled = false; return m; };
    this.shade = line(); this.line = line(); this.line.renderOrder = 4; const b = this.sq = new THREE.PlaneGeometry(2, 2); this.box = this.add(new THREE.Mesh(b, mat({ uC: { value: new THREE.Color(WHITE) }, uA: { value: .95 }, uW: { value: .1 } }, DISC_V.replace('position.xz', 'position.xy'), BOX_F, { depthTest: false })), 9);
    this.who = []; this.P = Array.from({ length: N + 1 }, () => [0, 0, 0]); this.k = null; this.look = 0;
  }
  add(m, order) { m.renderOrder = order; m.visible = false; this.scene.add(m); this.all.push(m); return m; }
  hide() { for (const m of this.all) m.visible = false; this.k = null; }
  at(m, r, y) { m.visible = true; m.position.set(r.root.position.x, y, r.root.position.z); m.rotation.y = r.root.rotation.y; }
  /** rings: every frame, after the men have been placed */
  men(v, m, show, dt) {
    for (let i = 0; i < SEAT.length; i++) this.ring[i].visible = this.next[i].visible = false; this.to.visible = false; if (!show || this.bare) return; // played by hand on the glass: trace.js draws what there is to see
    for (const T of m.teams) for (const S of T.seats) {
      const i = S.c.index || 0, p = S.a, r = p && !p.off && v.rigs.get(p), n = S.next && !S.next.off && !T.lock && m.phase === 'play' && S.next !== p && v.rigs.get(S.next); if (n) { this.at(this.next[i], n, .024); this.next[i].rotation.y = 0; }
      if (r) { const k = this.ring[i], u = k.material.uniforms.uF; if (this.who[i] !== p) { if (this.who[i]) u.value = 1; this.who[i] = p; } u.value = Math.max(0, u.value - dt * 3.4); this.at(k, r, .027); }
      if (r && m.phase === 'play' && m.owner === p && S.aim && !S.aim.off && !S.c.remote) this.aim(v, S.aim);
    }
  }
  aim(v, p) { const r = v.rigs.get(p); if (!r) return; this.at(this.to, r, .03); this.to.rotation.y = 0; this.to.scale.setScalar(1.3); }
  /** the dead ball a human is about to take, or the ball in the hands of their keeper: {p, c, x, z, dir, type} */
  ball(m) {
    const rs = m.phase === 'restart' && m.rs; if (rs) { const c = m.boss(m.teams[rs.team], rs.taker); return c && !c.remote && !rs.go && rs.type !== 'kickoff' && rs.type !== 'penalty' ? { p: rs.taker, c, x: rs.x, z: rs.z, a: rs.aim, type: rs.type } : null; }
    const p = m.phase === 'play' && m.held; if (!p || p.act) return null; const c = m.boss(p.T, p), i = c && c.state; return c && !c.remote ? { p, c, x: p.x + Math.sin(p.yaw) * .4, z: p.z + Math.cos(p.yaw) * .4, a: Math.hypot(i.x, i.z) > .15 ? Math.atan2(i.x, i.z) : p.yaw, type: 'hands' } : null;
  }
  /** how the ball would travel now: on the grass, through the air, or the curl of a shot. Worked out ten times a second */
  plan(m, k) {
    const { p, c } = k, T = p.T, w = c.charge, pw = c.power || 0, dir = [Math.sin(k.a), Math.cos(k.a)], near = k.type === 'free' && Math.hypot(T.dir * PITCH.hx - k.x, k.z) < 32 && k.x * T.dir > 18 && dir[0] * T.dir > .2, kind = w || (near ? 'shoot' : 'pass'), q = { kind, L: 0, a: k.a, h: 0, side: 0, to: null, end: 1 };
    if (kind === 'shoot' && k.type !== 'throw' && k.type !== 'hands') {
      const gx = T.dir * PITCH.hx, D = Math.abs(gx - k.x), z = cl(k.z + dir[1] / Math.max(.2, Math.abs(dir[0])) * D, -1.6 * PITCH.goalHalf, 1.6 * PITCH.goalHalf), tz = z / PITCH.goalHalf * (PITCH.goalHalf - .5), L = Math.hypot(D, tz - k.z); q.a = Math.atan2(gx - k.x, tz - k.z); q.L = L; q.end = .62;
      const s = [(tz - k.z) / L * 12, Math.sign(tz - k.z || 1) * T.dir * (28 + p.info.sho * .22) * (c.state.mod ? -1 : 1), -(gx - k.x) / L * 12]; if (!w) { q.side = -Math.sign(s[1]) * L * L / 550; return q; }
      const B = this.b || (this.b = new Ball()); B.s = m.ball.s; B.place(k.x, .11, k.z); { const o = aimKick(B, gx, .9 + pw * 1.9, tz, 21 + pw * 6, s); B.vx = o.vx; B.vy = o.vy; B.vz = o.vz; B.wx = s[0]; B.wy = s[1]; B.wz = s[2]; const P = [], ux = (gx - k.x) / L, uz = (tz - k.z) / L; let t = 0; while (t++ < 300) { const l = (B.x - k.x) * ux + (B.z - k.z) * uz; P.push([l, (B.x - k.x) * uz - (B.z - k.z) * ux, B.y]); if (l >= L) break; B.step(1 / 90, false); } q.P = P; } return q;
    }
    const cross = kind === 'lob' && k.type !== 'throw' && m.crossing(p, dir) && m.delivery(p, pw); if (cross) { q.a = Math.atan2(cross.x - k.x, cross.z - k.z); q.L = Math.hypot(cross.x - k.x, cross.z - k.z); q.h = q.L * .42 / 4; q.to = cross.to; return q; }
    q.to = m.findReceiver(p, dir, w ? pw : .3, kind === 'lob' || kind === 'through' ? kind : 'ground'); const far = q.to ? Math.hypot(q.to.x - k.x, q.to.z - k.z) : 0;
    if (kind === 'lob') { q.L = far || 14 + pw * 40; if (k.type === 'throw') { q.L = Math.min(q.L, 26); q.h = q.L * .11; } else q.h = q.L * .613 / 4; } else q.L = k.type === 'throw' ? Math.min(far || 12, 20) : w ? far || 8 + pw * 26 : Math.min(far || 12, 15); if (!w) q.to = null; return q;
  }
  /** the trail: every frame */
  trail(v, m, show, dt) {
    const k = show && !this.bare && this.ball(m), L = this.line, S = this.shade, B = this.box; this.u.value = v.t % 1000; if (!k) { if (this.k) { L.visible = S.visible = B.visible = false; this.k = null; } return; }
    const fresh = !this.k || this.k.p !== k.p || this.k.type !== k.type; if (fresh) { this.look = 0; this.on = 0; } this.k = k; this.on = Math.min(1, this.on + dt * 4); if ((this.look -= dt) <= 0) { this.look = .09; this.q = this.plan(m, k); }
    const q = this.q, s = fresh ? null : this.s, e = 1 - Math.exp(-dt * 14), to = (a, b) => s ? lerp(a, b, e) : b; if (q.kind === 'shoot' || Math.abs(Math.atan2(Math.sin(q.a - k.a), Math.cos(q.a - k.a))) > .01) ; else q.a = k.a; /* between two looks the trail still turns with the stick */
    this.v0 = v.behind ? 1 : 1.5; const was = s || {}, a = s ? was.a + Math.atan2(Math.sin(q.a - was.a), Math.cos(q.a - was.a)) * Math.min(1, e * 1.6) : q.a; this.s = { a, L: to(was.L, q.L), h: to(was.h, q.P ? 0 : q.h), side: to(was.side, q.P ? 0 : q.side), end: to(was.end, q.end), real: to(was.real ?? (q.P ? 1 : 0), q.P ? 1 : 0) }; if (q.P) this.path = q.P;
    const c = v.cam, px = 2 * Math.tan(c.fov * Math.PI / 360) * c.position.distanceTo(this.tmp || (this.tmp = new THREE.Vector3()), this.tmp.set(k.x, 0, k.z)) / 720, W = cl(px * 11, .1, .42), t = this.s, hands = k.type === 'hands' || k.type === 'throw', skip = hands ? .5 : .30, sx = Math.sin(a), sz = Math.cos(a), R = this.path, top = k.type === 'throw' ? 2 : 0; let j = 0;
    for (let i = 0; i <= N; i++) { const u = i / N, l = skip + u * (t.L * t.end - skip), f = l / t.L; let o = t.side * 4 * f * (1 - f), y = t.h * 4 * f * (1 - f) + top * (1 - f) * cl(t.h, 0, 1); if (t.real > .01 && R) { while (j < R.length - 2 && R[j + 1][0] < l) j++; const A = R[j], C = R[Math.min(j + 1, R.length - 1)], g = cl((l - A[0]) / ((C[0] - A[0]) || 1), 0, 1); o = lerp(o, lerp(A[1], C[1], g), t.real); y = lerp(y, Math.max(0, lerp(A[2], C[2], g) - .11), t.real); } const P = this.P[i]; P[0] = k.x + sx * l + sz * o; P[1] = y; P[2] = k.z + sz * l - sx * o; }
    const air = cl(Math.max(t.h, t.real), 0, 1), up = air > .05, power = k.c.power || 0, col = power > .01 ? heat(power) : SEAT[k.c.index || 0]; L.material.uniforms.uH.value = .35 + .65 * air; /* white on the grass would pass for a line of the pitch */ this.draw(L, W * lerp(this.v0 || 1.5, 1, air), 1, c.position, col, this.on); S.visible = up && !v.behind; if (S.visible) { const keep = this.P.map((p) => p[1]); for (const p of this.P) p[1] = 0; this.draw(S, W * .55, 1, c.position, WHITE, this.on * .38 * air); this.P.forEach((p, i) => { p[1] = keep[i]; }); }
    B.visible = !hands; if (!hands) { const pw = k.c.power || 0, h = Math.max(.25, px * 9) * (1.12 - .24 * pw + .5 * (1 - this.on)); B.position.set(k.x, .13, k.z); B.quaternion.copy(c.quaternion); B.scale.setScalar(h); B.material.uniforms.uW.value = cl(px * 2 / h, .05, .2); B.material.uniforms.uA.value = .95 * this.on; B.material.uniforms.uC.value.set(pw > .01 ? col : WHITE); }
    if (q.to && !q.to.off) this.aim(v, q.to);
  }
  /** a flat ribbon on the grass; in the air it turns towards the camera */
  draw(M, W, end, eye, col, al) {
    const g = M.geometry, A = g.attributes.position, S = g.attributes.aS, P = this.P, x = A.array, s = S.array, u = M.material.uniforms; let d = 0; M.visible = true; u.uC.value.set(col); u.uA.value = al; u.uW.value = W; u.uE.value = end;
    for (let i = 0; i <= N; i++) { const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= l; ty /= l; tz /= l; if (i) d += Math.sqrt((p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2 + (p[2] - a[2]) ** 2);
      let nx = tz, ny = 0, nz = -tx; l = Math.sqrt(nx * nx + nz * nz) || 1; nx /= l; nz /= l; const k = cl((p[1] - .15) / 1.2, 0, 1); if (k > 0) { const ex = eye.x - p[0], ey = eye.y - p[1], ez = eye.z - p[2]; let cx = ty * ez - tz * ey, cy = tz * ex - tx * ez, cz = tx * ey - ty * ex; l = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1; if (cx * nx + cz * nz < 0) l = -l; nx = lerp(nx, cx / l, k); ny = lerp(ny, cy / l, k); nz = lerp(nz, cz / l, k); }
      const h = W * .5, y = p[1] + .03; for (const [o, e] of [[0, -1], [3, 1]]) { const n = i * 6 + o; x[n] = p[0] + nx * h * e; x[n + 1] = y + ny * h * e; x[n + 2] = p[2] + nz * h * e; s[n + 2] = d; } }
    A.needsUpdate = S.needsUpdate = true;
  }
  dispose(retire) { for (const m of this.all) retire(m.material); this.disc.dispose(); this.sq.dispose(); this.line.geometry.dispose(); this.shade.geometry.dispose(); }
}
