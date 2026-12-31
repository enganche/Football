// Feet that stay where they are put. Below walking pace, and while side-stepping in a low stance, a clip played on the spot makes a player glide over the grass.
// Here each foot is planted, the body moves over it, and it is lifted and set down again when it is left behind. Two-bone legs, solved in the space of the figure.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const hip = V(), knee = V(), ank = V(), goal = V(), a = V(), b = V(), c = V(), pole = V(), qh = Q(), qt = Q(), qs = Q(), qf = Q(), r = Q(), UP = new THREE.Vector3(0, 1, 0);
const cl = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v, wrap = (x) => x - 2 * Math.PI * Math.round(x / (2 * Math.PI)), sm = (x) => x * x * (3 - 2 * x);

/** how much of the legs' work is stepping rather than a running clip. rel: direction of travel seen from the chest */
export function stepping(v, rel, low) { const side = Math.abs(Math.sin(rel)), lo = low ? 1.6 + .7 * side : .75 + .55 * side; return 1 - sm(cl((v - lo) / (low ? .75 : .55), 0, 1)); }

/** dx, dz, da: how the figure moved and turned since the last call, in its own frame; vx, vz: its speed in the same frame; w: weight of the planted feet */
export function plant(R, L, dt, dx, dz, da, vx, vz, w) {
  const B = R.bones, F = R.feet || (R.feet = [0, 1].map(() => ({ x: 0, z: 0, a: 0, s: 1, on: false }))), v = Math.hypot(vx, vz), cs = Math.cos(da), sn = Math.sin(da), rest = []; let need = -1, most = 0;
  const time = cl(.27 - v * .055, .13, .27), lead = Math.min(.3, v * (time * .5 + .03));
  for (let k = 0; k < 2; k++) { // where the pose itself wants the ankle
    const [t, s, f] = L[k]; qh.copy(B[0].quaternion); hip.copy(B[t].position).applyQuaternion(qh).add(B[0].position); qt.copy(qh).multiply(B[t].quaternion); knee.copy(B[s].position).applyQuaternion(qt).add(hip); qs.copy(qt).multiply(B[s].quaternion); ank.copy(B[f].position).applyQuaternion(qs).add(knee); rest.push(ank.x, ank.y, ank.z);
    const g = F[k]; if (!g.on) { g.on = true; g.x = ank.x; g.z = ank.z; g.a = 0; g.s = 1; }
    const x = g.x - dx, z = g.z - dz; g.x = x * cs - z * sn; g.z = x * sn + z * cs; g.a = wrap(g.a - da); // the ground slides under him, not his foot over the ground
    if (g.s >= 1) { const ex = g.x - ank.x, ez = g.z - ank.z, e = Math.hypot(ex, ez), back = v > .2 ? -(ex * vx + ez * vz) / v : 0, n = Math.max(back / (.02 + lead * .8), v > .2 ? (e - lead) / .16 : e / .09, Math.abs(g.a) / .4); if (n > 1 && n > most) { most = n; need = k; } }
  }
  if (need >= 0 && F[1 - need].s >= .92) { const g = F[need]; g.s = 0; g.x0 = g.x; g.z0 = g.z; g.a0 = g.a; }
  for (let k = 0; k < 2; k++) {
    const g = F[k], [t, s, f] = L[k], rx = rest[k * 3], ry = rest[k * 3 + 1], rz = rest[k * 3 + 2]; let up = 0;
    if (g.s < 1) { const x = g.x0 - dx, z = g.z0 - dz; g.x0 = x * cs - z * sn; g.z0 = x * sn + z * cs; g.a0 = wrap(g.a0 - da); g.s = Math.min(1, g.s + dt / time); const u = sm(g.s), n = v > .05 ? lead / v : 0; g.x = g.x0 + (rx + vx * n - g.x0) * u; g.z = g.z0 + (rz + vz * n - g.z0) * u; g.a = g.a0 * (1 - u); up = Math.sin(g.s * Math.PI) * (.035 + Math.min(.06, v * .035)); }
    qh.copy(B[0].quaternion); hip.copy(B[t].position).applyQuaternion(qh).add(B[0].position); qt.copy(qh).multiply(B[t].quaternion); knee.copy(B[s].position).applyQuaternion(qt).add(hip); qs.copy(qt).multiply(B[s].quaternion); ank.copy(B[f].position).applyQuaternion(qs).add(knee); qf.copy(qs).multiply(B[f].quaternion);
    goal.set(ank.x + (g.x - ank.x) * w, ank.y + up * w, ank.z + (g.z - ank.z) * w);
    const l1 = a.copy(knee).sub(hip).length(), l2 = b.copy(ank).sub(knee).length(), D = c.copy(goal).sub(hip).length(), d = Math.min(D, (l1 + l2) * .998); c.multiplyScalar(1 / D); if (d < D) goal.copy(hip).addScaledVector(c, d);
    pole.copy(a).addScaledVector(c, -a.dot(c)); if (pole.lengthSq() < 1e-5) pole.set(0, 0, 1).addScaledVector(c, -c.z); pole.normalize(); const m = cl((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - m * m)); // the knee keeps pointing where it pointed
    const K = pole.multiplyScalar(h).addScaledVector(c, m).add(hip); r.setFromUnitVectors(a.normalize(), c.copy(K).sub(hip).normalize()); qt.premultiply(r); qs.premultiply(r); b.applyQuaternion(r).normalize(); r.setFromUnitVectors(b, c.copy(goal).sub(K).normalize()); qs.premultiply(r);
    r.setFromAxisAngle(UP, g.a * w); qf.premultiply(r); B[f].quaternion.copy(qs).invert().multiply(qf); B[s].quaternion.copy(qt).invert().multiply(qs); B[t].quaternion.copy(qh).invert().multiply(qt);
  }
}
