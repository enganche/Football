// Plan shapes and small builder helpers that the stadium (stadium.js) and the grounds with a running track (arenas.js) share.
import * as THREE from 'three';
import { PITCH } from './physics.js';
const { hx: HX, hz: HZ } = PITCH;
export const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
export const tex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = o.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = o.aniso || 4; return t; };
/** Rounded-rectangle ring around the pitch. pos(d) = p + n*d for every offset d. */
function perimeter(ax, az, r, oval, round) {
  if (round) { // one smooth curve (superellipse) instead of four sides and four corners, a point every 4.7 m
    const N = [], at = (a) => { const c = Math.cos(a), s = Math.sin(a), k = 2 / round, x = ax * Math.sign(c) * Math.abs(c) ** k, z = az * Math.sign(s) * Math.abs(s) ** k; return [x, z]; }, L = []; let len = 0; const M = 1440; for (let i = 0; i <= M; i++) { const p = at(i / M * Math.PI * 2); if (i) len += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); L.push([...p, len]); } const n = Math.round(len / 4.68); let j = 0;
    for (let i = 0; i < n; i++) { const w = i / n * len; while (L[j + 1][2] < w) j++; const a = L[j], b = L[j + 1], u = (w - a[2]) / (b[2] - a[2] || 1), x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; let nx = Math.sign(x) * Math.abs(x / ax) ** (round - 1) / ax, nz = Math.sign(z) * Math.abs(z / az) ** (round - 1) / az; const h = Math.hypot(nx, nz); nx /= h; nz /= h; N.push({ x, z, nx, nz, corner: false, side: Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 'E' : 'W') : nz > 0 ? 'S' : 'N' }); } N.push(N[0]); return N;
  }
  const N = [], add = (x, z, nx, nz, corner, side) => N.push({ x, z, nx, nz, corner, side }), S = 2.34 * 2;
  const run = (x0, z0, x1, z1, nx, nz, side) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / S)); for (let i = 0; i <= n; i++) { const u = i / n; let k = 0; if (oval) k = Math.sin(u * Math.PI) ** 2 * (side === 'N' || side === 'S' ? 3.2 : 4.5); add(x0 + (x1 - x0) * u + nx * k, z0 + (z1 - z0) * u + nz * k, nx, nz, false, side); } };
  const arc = (cx, cz, a0, s) => { const n = Math.max(3, Math.round(r / 2.6)); for (let i = 1; i < n; i++) { const a = a0 + i / n * Math.PI / 2; add(cx + Math.cos(a) * r, cz + Math.sin(a) * r, Math.cos(a), Math.sin(a), true, i < n / 2 ? s[0] : s[1]); } };
  const x = ax - r, z = az - r; run(ax, -z, ax, z, 1, 0, 'E'); arc(x, z, 0, 'ES'); run(x, az, -x, az, 0, 1, 'S'); arc(-x, z, Math.PI / 2, 'SW'); run(-ax, z, -ax, -z, -1, 0, 'W'); arc(-x, -z, Math.PI, 'WN'); run(-x, -az, x, -az, 0, -1, 'N'); arc(x, -z, Math.PI * 1.5, 'NE'); N.push(N[0]); return N;
}
/** the way real bowls are set out: three circles that run into each other. ax, az: half length and half width; then the radius of the long sides, of the ends and of the corners */
function oval(ax, az, Rs, Re, rc) {
  const ex = ax - Re, sz = az - Rs, d1 = Re - rc, d2 = Rs - rc, L = Math.hypot(ex, sz), a = (d1 * d1 - d2 * d2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, d1 * d1 - a * a)), ux = -ex / L, uz = sz / L, px = ex + ux * a, pz = uz * a, C = [[px - uz * h, pz + ux * h], [px + uz * h, pz - ux * h]].sort((p, q) => q[0] + q[1] - p[0] - p[1])[0];
  const t1 = Math.atan2(C[1], C[0] - ex), t2 = Math.atan2(C[1] - sz, C[0]), Q = [Re * t1, rc * (t2 - t1), Rs * (Math.PI / 2 - t2)], q = Q[0] + Q[1] + Q[2], n = Math.round(4 * q / 4.68 / 4) * 4, N = [];
  for (let i = 0; i < n; i++) { const w = i / n * 4, k = Math.floor(w + 1e-9), f = (w - k) * q, l = k % 2 ? q - f : f, [cx, cz, r, t] = l <= Q[0] ? [ex, 0, Re, l / Re] : l <= Q[0] + Q[1] ? [C[0], C[1], rc, t1 + (l - Q[0]) / rc] : [0, sz, Rs, t2 + (l - Q[0] - Q[1]) / Rs], x = k === 1 || k === 2 ? -1 : 1, z = k > 1 ? -1 : 1, nx = Math.cos(t), nz = Math.sin(t); N.push({ x: x * (cx + nx * r), z: z * (cz + nz * r), nx: x * nx, nz: z * nz, corner: t > t1 && t < t2, side: t < (t1 + t2) / 2 ? (x > 0 ? 'E' : 'W') : z > 0 ? 'S' : 'N' }); } N.push(N[0]); return N;
}
/** straight stands that meet at blunt corners. V: the corners in the quarter where x and z are positive, from the end line to the touchline; split: how far out a slanting piece still belongs to the long side */
function poly(V, split) {
  const F = [...V, ...V.map(([x, z]) => [-x, z]).reverse(), ...V.map(([x, z]) => [-x, -z]), ...V.map(([x, z]) => [x, -z]).reverse()].filter((p, i, A) => { const q = A[(i + 1) % A.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .01; }), M = F.length, E = F.map((p, i) => { const q = F[(i + 1) % M], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l, l]; }), N = [];
  F.forEach((p, i) => { const e = E[i], b = E[(i + M - 1) % M], q = F[(i + 1) % M], k = 1 + e[0] * b[0] + e[1] * b[1], n = Math.max(1, Math.round(e[2] / 4.68)), blunt = Math.min(Math.abs(e[0]), Math.abs(e[1])) > .05; for (let j = 0; j < n; j++) { const u = j / n, x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u, [nx, nz] = j ? e : [(e[0] + b[0]) / k, (e[1] + b[1]) / k]; N.push({ x, z, nx, nz, corner: blunt && j > 0, side: blunt ? (Math.abs(x) < split ? (z > 0 ? 'S' : 'N') : x > 0 ? 'E' : 'W') : Math.abs(e[0]) > .5 ? (x > 0 ? 'E' : 'W') : z > 0 ? 'S' : 'N' }); } }); N.push(N[0]); return N;
}
/** the line along which the front wall of the stands runs, for a ground of grounds.js */
export const plan = (D) => D.plan ? D.plan.oval ? oval(...D.plan.oval) : poly(D.plan.poly, D.plan.split) : perimeter(HX + D.gap[0], HZ + D.gap[1], D.r, D.oval, D.round);
/** a stand that runs dead straight whatever the line of the others does: o.line = [half length, distance from the middle of the pitch] */
export const straight = ({ line: [X, Z], sides }) => { const s = sides === 'S' ? 1 : -1, n = Math.round(2 * X / 4.68); return Array.from({ length: n + 1 }, (_, i) => ({ x: s * (X - 2 * X * i / n), z: s * Z, nx: 0, nz: s, corner: false, side: sides })); };
/** 0 to 1 with soft ends */
export const soft = (v) => v * v * (3 - 2 * v);
/** the floor inside a line of stands and a little way under them */
export const floor = (P, d) => new THREE.ShapeGeometry(new THREE.Shape(P.slice(0, -1).map((n) => new THREE.Vector2(n.x + n.nx * d, -n.z - n.nz * d))));
export class Geo { // growing triangle soup with uv and flat normals
  constructor() { this.p = []; this.u = []; }
  quad(a, b, c, d, ua, ub, uc, ud) { this.p.push(...a, ...b, ...c, ...a, ...c, ...d); this.u.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud); }
  mesh(mat, o = {}) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = !!o.cast; m.receiveShadow = !!o.recv; return m; }
}
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const paintwork = () => { const m = new THREE.MeshStandardMaterial({ roughness: .55, metalness: .1 }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance += vColor.rgb * .16;\n#endif\n'); }; return m; }; // a little of its own colour, so that steel under a roof is not black
export class Bars { // instanced struts
  constructor() { this.b = []; } add(a, b, r, c) { this.b.push([a, b, r, c]); }
  mesh(cast) { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), paintwork(), this.b.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V3(0, 1, 0); this.b.forEach(([a, b, r, c], i) => { const d = V3().subVectors(b, a), L = d.length(); q.setFromUnitVectors(up, d.divideScalar(L || 1)); M.compose(V3().addVectors(a, b).multiplyScalar(.5), q, V3(r, L, r)); m.setMatrixAt(i, M); m.setColorAt(i, new THREE.Color(c)); }); m.castShadow = !!cast; m.frustumCulled = false; return m; }
}
