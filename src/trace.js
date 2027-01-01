// What the fingers leave on the grass in "Chạm và vuốt". The signs are those of FIFA 14 on phones, looked up in films of people playing it: nothing floats over the
// picture, everything lies on the pitch and the men stand on top of it. Hold: a white ring under the finger, two arcs with four small points round them, and a row of
// dots from the man to it. Sprint: the ring round his feet turns yellow and an arrow lies in front of him. Swipe: one thin white stroke that fades in half a second.
import * as THREE from 'three';
import { mat, DISC_V, END } from './marks.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, N = 32, R = 2;
const RING_F = `varying vec2 vP; uniform float uA;
  void main() {
    vec2 q = abs(vP); float r = length(vP), w = fwidth(r) * 1.1 + .003, t = atan(q.y, q.x), h = .043 * (1. - smoothstep(.55, 1.22, t) * .8), on = 1. - smoothstep(1.08, 1.20, t);
    float a = (1. - smoothstep(h, h + w, abs(r - 1.))) * on; vec2 e = q.x > q.y ? vec2(q.y, 1.40 - q.x) : vec2(q.x, 1.40 - q.y); float d = abs(e.y - e.x * .85) * .76;
    a = max(a, (1. - smoothstep(.024, .024 + w, d)) * (1. - smoothstep(.15, .15 + w, e.x))); float s = (1. - smoothstep(h, h + .08, abs(r - 1.))) * on * .22, o = max(a * .92, s);
    if (o < .004) discard; gl_FragColor = vec4(vec3(a * .92 / o), o * uA); ${END} }`;
const MAN_F = `varying vec2 vP; uniform float uA, uF;
  void main() {
    float r = length(vP), w = fwidth(r) * 1.1 + .004, a = 1. - smoothstep(.030, .030 + w, abs(r - .60)); vec2 p = vec2(abs(vP.x), 1.56 - vP.y);
    a = max(a, smoothstep(-w * .6, w * .6, min(p.y * .92 - p.x, .38 + p.x * .42 - p.y)) * uF); float s = (1. - smoothstep(.03, .10, abs(r - .60))) * .22, o = max(a * .95, s);
    if (o < .004) discard; gl_FragColor = vec4(mix(vec3(1.), vec3(1., .86, .06), uF) * (a * .95 / o), o * uA); ${END} }`;
// the row of dots: vP.y runs from the ring (0) to the man (1), uL metres
const DOTS_F = `varying vec2 vP; uniform float uA, uL;
  void main() {
    float l = vP.y * uL, k = (fract((l - .2) / 1.15) - .5) * 1.15; vec2 p = vec2(vP.x * .5, k * .78); float r = length(p), w = fwidth(l) * .6 + .004, a = 1. - smoothstep(.085, .085 + w, r);
    a *= mix(.95, .35, vP.y); if (a < .004) discard; gl_FragColor = vec4(vec3(.96, 1., .66), a * uA); ${END} }`;
const LINE_V = 'attribute vec2 aS; varying vec2 vS; void main() { vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const LINE_F = `varying vec2 vS; uniform float uA; void main() { float a = (1. - smoothstep(.5, 1., abs(vS.y))) * mix(.30, 1., smoothstep(0., .55, vS.x)); if (a < .004) discard; gl_FragColor = vec4(vec3(1.), a * uA); ${END} }`;

export class Trace {
  constructor(scene) {
    this.scene = scene; this.all = []; const g = this.disc = new THREE.PlaneGeometry(3.2, 3.2); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); const d = this.strip = new THREE.PlaneGeometry(1, 1); d.rotateX(Math.PI / 2); d.translate(0, 0, .5);
    const add = (geo, f, u, order, v = DISC_V) => { const m = new THREE.Mesh(geo, mat(u, v, f, { side: THREE.DoubleSide })); m.renderOrder = order; m.visible = false; m.frustumCulled = false; scene.add(m); this.all.push(m); return m; }, A = () => ({ value: 0 });
    this.ring = add(g, RING_F, { uA: A() }, 3); this.spot = add(g, RING_F, { uA: A() }, 3); this.dots = add(d, DOTS_F, { uA: A(), uL: { value: 1 } }, 2); this.man = add(g, MAN_F, { uA: A(), uF: A() }, 2); this.mate = add(g, MAN_F, { uA: A(), uF: A() }, 2);
    const q = this.rib = new THREE.BufferGeometry(), S = new Float32Array((N + 1) * 4), I = []; for (let i = 0; i <= N; i++) { S[i * 4] = S[i * 4 + 2] = i / N; S[i * 4 + 1] = -1; S[i * 4 + 3] = 1; if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } q.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3)); q.setAttribute('aS', new THREE.BufferAttribute(S, 2)); q.setIndex(I);
    this.line = add(q, LINE_F, { uA: A() }, 5, LINE_V); this.ray = new THREE.Raycaster(); this.v2 = new THREE.Vector2(); this.G = null; this.hide();
  }
  hide() { for (const m of this.all) m.visible = false; this.a = this.b = this.f = 0; this.was = null; }
  set(m, x, z, s, a) { m.visible = a > .01; m.position.set(x, .032, z); m.scale.setScalar(s); m.material.uniforms.uA.value = a; }
  /** G, from flow.js: {p: the man steered, run: {x, z, fast} while a finger holds, mark: {p} or {at}, ring: 1 to 0 after a tap, foe: who is being closed down, line: {P: points, a, air}} */
  update(v, show, dt) {
    const G = show && this.G; if (!G) { if (this.was) this.hide(); return; } this.was = G; const near = (k, w) => k + (w - k) * Math.min(1, dt * w * 6 + dt * 8), run = G.run, at = (p) => { const r = p && !p.off && v.rigs.get(p); return r ? r.root : null; }, me = at(G.p);
    if (run) { this.x = run.x; this.z = run.z; } this.a = near(this.a, run ? 1 : 0); this.f = near(this.f, run && run.fast ? 1 : 0); if (this.x === undefined) this.a = 0;
    const far = Math.abs(this.x) > 66 || Math.abs(this.z) > 46; this.set(this.ring, this.x || 0, this.z || 0, R * (1.3 - .3 * this.a), far ? 0 : this.a);
    if (me && this.a > .01) { const p = me.position, dx = p.x - this.x, dz = p.z - this.z, L = Math.hypot(dx, dz) - R * 1.5 - .9; this.set(this.man, p.x, p.z, 1.28, this.a); this.man.rotation.y = me.rotation.y; this.man.material.uniforms.uF.value = this.f; this.dots.visible = L > .8 && !far; if (this.dots.visible) { const l = L + .9 + R * 1.5, o = R * 1.5 / l; this.dots.position.set(this.x + dx * o, .03, this.z + dz * o); this.dots.rotation.y = Math.atan2(dx, dz); this.dots.scale.set(.5, 1, L); this.dots.material.uniforms.uL.value = L; this.dots.material.uniforms.uA.value = this.a; } } else this.man.visible = this.dots.visible = false;
    const k = G.ring > 0 && G.mark, e = at(k ? k.p : G.foe), u = k ? G.ring : 1; if (e) { this.set(this.mate, e.position.x, e.position.z, k ? 1.28 + u * u * .7 : 1.28 + Math.sin(v.t * 9) * .07, k ? Math.min(1, u * 2.2) : .9); this.mate.rotation.y = 0; } else this.mate.visible = false;
    if (k && k.at) this.set(this.spot, k.at.x, k.at.z, R * (.62 + u * .38), Math.min(1, u * 2.2)); else this.spot.visible = false;
    const l = G.line; this.line.visible = !!l && l.a > .01 && l.P.length > 1; if (this.line.visible) this.draw(v.cam, l, G.h);
  }
  /** a stroke of the same thickness on the screen wherever it lies, thin at both ends. On the grass; or, behind a free kick, on a pane of glass in front of the camera */
  draw(c, l, h) {
    const P = l.P, Q = [0]; for (let i = 1; i < P.length; i++) Q.push(Q[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); const L = Q[Q.length - 1] || 1, W = this.W || (this.W = Array.from({ length: N + 1 }, () => [0, 0, 0])); let j = 0;
    for (let i = 0; i <= N; i++) { const d = i / N * L; while (j < Q.length - 2 && Q[j + 1] < d) j++; const g = cl((d - Q[j]) / ((Q[j + 1] - Q[j]) || 1), 0, 1); for (let k = 0; k < 3; k++) W[i][k] = P[j][k] + (P[j + 1][k] - P[j][k]) * g; } for (let n = 0; n < 2; n++) for (let i = 1; i < N; i++) for (let k = 0; k < 3; k++) W[i][k] = (W[i - 1][k] + W[i][k] * 2 + W[i + 1][k]) / 4;
    const x = this.rib.attributes.position.array, e = c.position, t = 2 * Math.tan(c.fov * Math.PI / 360) / h, wide = cl(h * .0112, 4, 7.5); this.line.material.depthTest = !l.air; this.line.material.uniforms.uA.value = l.a;
    for (let i = 0; i <= N; i++) { const p = W[i], a = W[Math.max(0, i - 1)], b = W[Math.min(N, i + 1)], u = i / N, D = Math.hypot(e.x - p[0], e.y - p[1], e.z - p[2]), s = D * t * wide * .5 * (.25 + .75 * Math.min(1, u * 2.4)) * (u > .9 ? .3 + .7 * (1 - u) * 10 : 1); const tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; let nx = tz, ny = 0, nz = -tx; if (l.air) { const ex = e.x - p[0], ey = e.y - p[1], ez = e.z - p[2]; nx = ty * ez - tz * ey; ny = tz * ex - tx * ez; nz = tx * ey - ty * ex; } const q = s / (Math.hypot(nx, ny, nz) || 1); for (const [o, g] of [[0, -1], [3, 1]]) { x[i * 6 + o] = p[0] + nx * q * g; x[i * 6 + o + 1] = p[1] + ny * q * g; x[i * 6 + o + 2] = p[2] + nz * q * g; } } this.rib.attributes.position.needsUpdate = true;
  }
  dispose(retire) { for (const m of this.all) retire(m.material); this.disc.dispose(); this.strip.dispose(); this.rib.dispose(); }
}
