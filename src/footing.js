// Feet that stay where they are put. Below walking pace, and while side-stepping in a low stance, a clip played on the spot makes a player glide over the grass.
// Here each foot is planted, the body moves over it, and it is lifted and set down again when it is left behind. Two-bone legs, solved in the space of the figure.
// At a run the clip sets the feet down itself; there a boot that is on the grass is only held where it came down (grip).
import * as THREE from 'three';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const hip = V(), knee = V(), ank = V(), goal = V(), a = V(), b = V(), c = V(), pole = V(), fw = V(), qh = Q(), qt = Q(), qs = Q(), qf = Q(), r = Q(), UP = new THREE.Vector3(0, 1, 0);
const cl = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v, wrap = (x) => x - 2 * Math.PI * Math.round(x / (2 * Math.PI)), sm = (x) => x * x * (3 - 2 * x);

/** how much of the legs' work is stepping rather than a running clip. rel: direction of travel seen from the chest */
export function stepping(v, rel, low) { const side = Math.abs(Math.sin(rel)), lo = low ? 1.6 + .7 * side : .75 + .55 * side; return 1 - sm(cl((v - lo) / (low ? .75 : .55), 0, 1)); }

/** the leg as posed (qh, qt, qs, qf, hip, knee, ank) bent so that the ankle comes to `goal`; turn: foot round the upright */
function reach(B, [t, s, f], turn) {
  const l1 = a.copy(knee).sub(hip).length(), l2 = b.copy(ank).sub(knee).length(), D = c.copy(goal).sub(hip).length(), d = Math.min(D, (l1 + l2) * .998); c.multiplyScalar(1 / D); if (d < D) goal.copy(hip).addScaledVector(c, d);
  pole.copy(a).addScaledVector(c, -a.dot(c)); /* a knee never bends backwards, and a straight leg does not flip over */ fw.set(0, 0, 1).applyQuaternion(qh); fw.addScaledVector(c, -fw.dot(c)).normalize(); const fo = pole.dot(fw); if (fo < .05) pole.addScaledVector(fw, .05 - Math.max(-.05, fo)); pole.normalize(); const m = cl((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - m * m)); // the knee keeps pointing where it pointed
  const K = pole.multiplyScalar(h).addScaledVector(c, m).add(hip); r.setFromUnitVectors(a.normalize(), c.copy(K).sub(hip).normalize()); qt.premultiply(r); qs.premultiply(r); b.applyQuaternion(r).normalize(); r.setFromUnitVectors(b, c.copy(goal).sub(K).normalize()); qs.premultiply(r);
  if (turn) { r.setFromAxisAngle(UP, turn); qf.premultiply(r); } B[f].quaternion.copy(qs).invert().multiply(qf); B[s].quaternion.copy(qt).invert().multiply(qs); B[t].quaternion.copy(qh).invert().multiply(qt);
}
/** dx, dz, da: how the figure moved and turned since the last call, in its own frame; vx, vz: its speed in the same frame; w: weight of the planted feet */
export function plant(R, L, dt, dx, dz, da, vx, vz, w) {
  const B = R.bones, F = R.feet || (R.feet = [0, 1].map(() => ({ x: 0, z: 0, a: 0, s: 1, on: false }))), v = Math.hypot(vx, vz), cs = Math.cos(da), sn = Math.sin(da), rest = []; let need = -1, most = 0;
  const time = cl(.27 - v * .055, .13, .27), lead = Math.min(.3, v * (time * .5 + .03));
  for (let k = 0; k < 2; k++) { // where the pose itself wants the ankle
    pose(B, L[k]); rest.push(ank.x, ank.y, ank.z);
    const g = F[k]; if (!g.on) { g.on = true; g.x = ank.x; g.z = ank.z; g.a = 0; g.s = 1; }
    const x = g.x - dx, z = g.z - dz; g.x = x * cs - z * sn; g.z = x * sn + z * cs; g.a = wrap(g.a - da); // the ground slides under him, not his foot over the ground
    if (g.s >= 1) { const ex = g.x - ank.x, ez = g.z - ank.z, e = Math.hypot(ex, ez), back = v > .2 ? -(ex * vx + ez * vz) / v : 0, n = Math.max(back / (.02 + lead * .8), v > .2 ? (e - lead) / .16 : e / .09, Math.abs(g.a) / .4); if (n > 1 && n > most) { most = n; need = k; } }
  }
  if (need >= 0 && F[1 - need].s >= .92) { const g = F[need]; g.s = 0; g.x0 = g.x; g.z0 = g.z; g.a0 = g.a; }
  for (let k = 0; k < 2; k++) {
    const g = F[k], rx = rest[k * 3], ry = rest[k * 3 + 1], rz = rest[k * 3 + 2]; let up = 0;
    if (g.s < 1) { const x = g.x0 - dx, z = g.z0 - dz; g.x0 = x * cs - z * sn; g.z0 = x * sn + z * cs; g.a0 = wrap(g.a0 - da); g.s = Math.min(1, g.s + dt / time); const u = sm(g.s), n = v > .05 ? lead / v : 0; g.x = g.x0 + (rx + vx * n - g.x0) * u; g.z = g.z0 + (rz + vz * n - g.z0) * u; g.a = g.a0 * (1 - u); up = Math.sin(g.s * Math.PI) * (.035 + Math.min(.06, v * .035)); }
    pose(B, L[k]);
    goal.set(ank.x + (g.x - ank.x) * w, ank.y + up * w, ank.z + (g.z - ank.z) * w);
    reach(B, L[k], g.a * w);
  }
}

/** hip, knee and ankle as the pose has them now */
function pose(B, [t, s, f]) { qh.copy(B[0].quaternion); hip.copy(B[t].position).applyQuaternion(qh).add(B[0].position); qt.copy(qh).multiply(B[t].quaternion); knee.copy(B[s].position).applyQuaternion(qt).add(hip); qs.copy(qt).multiply(B[s].quaternion); ank.copy(B[f].position).applyQuaternion(qs).add(knee); qf.copy(qs).multiply(B[f].quaternion); }
/** both ankles as posed now: [x, y, z, x, y, z] */
export function ankles(R, L) { const o = []; for (const l of L) { pose(R.bones, l); o.push(ank.x, ank.y, ank.z); } return o; }
const MOST = .34;
/** a boot on the grass stays where it is although the body goes on, as far as the leg allows. dx, dz, da as above; y: how high he is off the ground; w: how much of it
 *  What the clip slides in one stride is measured and, from the next stride on, split: half of it reached for in front, half left behind */
export function grip(R, L, dt, dx, dz, da, y, w) {
  const B = R.bones, G = R.hold || (R.hold = [0, 1].map(() => ({ x: 0, z: 0, ax: 0, az: 0, tx: 0, tz: 0, sx: 0, sz: 0, lx: 0, lz: 0, down: false, on: false }))), v = Math.hypot(dx, dz), cs = Math.cos(da), sn = Math.sin(da);
  for (let k = 0; k < 2; k++) {
    const g = G[k], leg = L[k]; pose(B, leg); a.copy(B[leg[3]].position).applyQuaternion(qf).add(ank); const ax = ank.x, az = ank.z, tx = a.x, tz = a.z, heel = ank.y + y - .085, toe = a.y + y - .02, low = Math.min(heel, toe), turn = (x, z) => [x * cs - z * sn, x * sn + z * cs];
    if (!g.on) { g.on = true; g.ax = ax; g.az = az; g.tx = tx; g.tz = tz; g.x = g.z = g.sx = g.sz = g.lx = g.lz = 0; g.down = false; }
    [g.x, g.z] = turn(g.x, g.z); [g.lx, g.lz] = turn(g.lx, g.lz); [g.sx, g.sz] = turn(g.sx, g.sz); const down = low < (g.down ? .045 : .03) && (v < 1e-4 || ((ax - g.ax) * dx + (az - g.az) * dz) / v < dt * .6); // a low boot on its way forward is not standing
    if (down) { // how far the clip would have pushed this boot over the grass
      if (!g.down) g.sx = g.sz = 0; const p = heel < toe ? turn(g.ax - dx, g.az - dz) : turn(g.tx - dx, g.tz - dz), ex = (heel < toe ? ax : tx) - p[0], ez = (heel < toe ? az : tz) - p[1]; g.x -= ex; g.z -= ez; g.sx -= ex; g.sz -= ez; const l = Math.hypot(g.x, g.z); if (l > MOST) { g.x *= MOST / l; g.z *= MOST / l; }
    } else { if (g.down) { const l = Math.hypot(g.sx, g.sz), m = Math.min(1, MOST / (l || 1)) * .5; g.lx = -g.sx * m; g.lz = -g.sz * m; } const e = Math.exp(-dt * 13), q = Math.exp(-dt * 1.2); g.lx *= q; g.lz *= q; g.x = g.lx + (g.x - g.lx) * e; g.z = g.lz + (g.z - g.lz) * e; }
    g.down = down; g.ax = ax; g.az = az; g.tx = tx; g.tz = tz; if (w > .01 && Math.abs(g.x) + Math.abs(g.z) > .004) { goal.set(ank.x + g.x * w, ank.y, ank.z + g.z * w); reach(B, leg, 0); }
  }
}
