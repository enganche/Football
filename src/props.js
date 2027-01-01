// What a coach puts out on the training pitch: where it stands, what it does to the ball, and what a man running into it does to it. No drawing here: gear.js.
// A thing is [kind, x, z, yaw, colour]; x counts towards the goal that is attacked. Yaw 0 faces the attackers.
import { R } from './physics.js';
const hyp = Math.hypot, cl = (v, a, b) => v < a ? a : v > b ? b : v;
/** w: half its width, r: half its depth, h: height; e: bounce. body: nobody walks through it. soft: how far it gives way. Without h it lies on the grass and stops nothing */
export const KIND = {
  dummy: { w: .25, r: .035, h: 1.86, e: .32, body: .24, soft: 1, k: 70, d: 3.4 }, pole: { w: 0, r: .025, h: 1.6, e: .3, soft: 1.6, k: 46, d: 2.6 }, cone: { w: 0, r: .09, h: .3, e: .15, soft: 1.3, k: 30, d: 4 },
  goal: { w: .75, h: 1, d: .7, body: .1 }, disc: {}, ladder: {}, hurdle: {}, balls: {}, bag: {},
};
export const COL = { lime: '#e6f21c', orange: '#ff6a13', blue: '#1b6fe0', red: '#e5262b', white: '#f2f4f6', pink: '#ff3f8e', black: '#1d2026' };
/** the things as the match keeps them: tx and tz are how far each one leans over */
export function lay(L, dir = 1) {
  return L.map(([k, x, z, a = 0, c = 'lime']) => { const K = KIND[k], yaw = dir > 0 ? a : a + Math.PI, p = { k, x: x * dir, z: z * dir, a: yaw, c, tx: 0, tz: 0, ux: 0, uz: 0, on: false }; if (!K.h) return p; const s = Math.sin(yaw), n = Math.cos(yaw), at = (f, g) => [p.x + n * f + s * g, p.z - s * f + n * g]; // f forwards, g to the side
    p.S = k === 'goal' ? [[at(K.d, -K.w), at(K.d, K.w), .03, K.h, .06], [at(0, -K.w), at(K.d, -K.w), .03, K.h * .8, .1], [at(0, K.w), at(K.d, K.w), .03, K.h * .8, .1]] : [[at(0, -K.w), at(0, K.w), K.r, K.h, K.e]]; p.far = (K.d && k === 'goal' ? 1.2 : K.w) + .7; return p; });
}
const _n = [0, 0, 0]; /** the nearest point of a wall to a spot: direction and distance from it */
const near = (s, x, z) => { const [a, b] = s, dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = l ? cl(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1) : 0; _n[0] = x - a[0] - dx * t; _n[1] = z - a[1] - dz * t; _n[2] = hyp(_n[0], _n[1]); return _n; };
const push = (p, vx, vz) => { const K = KIND[p.k]; if (!K.soft) return; p.ux = cl(p.ux + vx * K.soft, -9, 9); p.uz = cl(p.uz + vz * K.soft, -9, 9); p.on = true; };
/** the ball has just moved from (px, pz): does it meet anything on its way? Fast balls are looked at in several places */
export function ballMeets(P, b, px, pz) {
  const dx = b.x - px, dz = b.z - pz, n = Math.max(1, Math.ceil(hyp(dx, dz) / .07)); for (const p of P) { if (!p.S || Math.abs(b.x - p.x) > p.far + .4 || Math.abs(b.z - p.z) > p.far + .4) continue;
    for (const s of p.S) { if (b.y > s[3] + R * .6) continue; const rr = s[2] + R; for (let i = 1; i <= n; i++) { const q = near(s, px + dx * i / n, pz + dz * i / n); if (q[2] >= rr || q[2] < 1e-6) continue; const nx = q[0] / q[2], nz = q[1] / q[2]; if (b.vx * nx + b.vz * nz >= 0) continue; b.x = px + dx * i / n; b.z = pz + dz * i / n; push(p, b.vx * .09, b.vz * .09); b.bounce(nx, 0, nz, s[4], rr - q[2], 'prop'); return p; } } }
  return null;
}
/** men go round a figure, brush a pole aside and knock a cone over */
export function manMeets(P, m) {
  for (const p of P) { const K = KIND[p.k]; if (!p.S || Math.abs(m.x - p.x) > p.far || Math.abs(m.z - p.z) > p.far) continue;
    for (const s of p.S) { const q = near(s, m.x, m.z), rr = s[2] + .24; if (q[2] >= rr || q[2] < 1e-5) continue; const nx = q[0] / q[2], nz = q[1] / q[2], vn = m.vx * nx + m.vz * nz; if (!K.body) { if (!p.on) push(p, m.vx * .28, m.vz * .28); continue; }
      const o = rr - q[2]; m.x += nx * o; m.z += nz * o; if (vn < 0) { if (!p.on) push(p, m.vx * .12, m.vz * .12); m.vx -= nx * vn; m.vz -= nz * vn; /* and on along it, to the side he was leaning to */ const t = m.vx * -nz + m.vz * nx, g = (Math.abs(t) > .3 ? Math.sign(t) : 1) * Math.min(1.6, -vn * .45); m.vx += -nz * g; m.vz += nx * g; } } }
}
/** they swing back upright */
export function settle(P, dt) { for (const p of P) { if (!p.on) continue; const K = KIND[p.k]; p.ux -= (p.tx * K.k + p.ux * K.d) * dt; p.uz -= (p.tz * K.k + p.uz * K.d) * dt; p.tx += p.ux * dt; p.tz += p.uz * dt; const l = hyp(p.tx, p.tz); if (l > .9) { p.tx *= .9 / l; p.tz *= .9 / l; } if (l < .004 && hyp(p.ux, p.uz) < .03) { p.tx = p.tz = p.ux = p.uz = 0; p.on = false; } } }

// ------------------------------------------------ sets
const row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** figures shoulder to shoulder 9.15 m from the ball, on the line to the middle of the goal */
export const wall = (x, z, n = 4, c = 'lime') => { const gx = 52.5 - x, l = hyp(gx, z) || 1, ux = gx / l, uz = -z / l; return row(n, (i) => { const o = (i - (n - 1) / 2) * .6; return ['dummy', x + ux * 9.15 - uz * o, z + uz * 9.15 + ux * o, Math.atan2(-uz, ux), c]; }); };
/** the stations along the far side, out of the way of the play in front of the goal */
export const STATIONS = [
  ...row(7, (i) => ['pole', 4 + i * 2, -27, 0, 'lime']), ...row(2, (i) => ['disc', 1.5 + i * 15.5, -27, 0, 'orange']), ['ladder', -3.5, -27, 0, 'lime'], ...row(5, (i) => ['hurdle', -14 + i * 1.3, -27, 0, 'orange']),
  ...[[-13, -19], [-5, -19], [-13, -11], [-5, -11]].map(([x, z]) => ['disc', x, z, 0, 'blue']), ['goal', -18, -15, 0, 'white'], ['goal', -.4, -15, Math.PI, 'white'], ['dummy', -9, -15, 0, 'orange'],
  ['bag', 24, -31.5], ['balls', 26, -31.2], ['balls', -1, -31.4], ['bag', 21, 31.5], ['balls', 22.8, 31.2], ...row(4, (i) => ['cone', 33 - i * .35, 31.4, 0, 'orange']),
];
/** a back four on the edge of the area */
export const BACK4 = [[37.5, -12], [36.4, -4.2], [36.4, 4.2], [37.5, 12]].map(([x, z]) => ['dummy', x, z, .5, 'lime']); // a little towards the camera, or they are only a line in the picture
