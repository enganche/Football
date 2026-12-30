// Ball flight, bounce, roll and goal-frame physics. SI units, y up, fixed 120 Hz step.
const hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z); // Math.hypot is several times slower
export const R = 0.11, MASS = 0.43, G = 9.81;
export const PITCH = { L: 105, W: 68, hx: 52.5, hz: 34, goalHalf: 3.66, goalH: 2.44, post: 0.06, netD: 2.1, netTop: 0.95 };
const K = 0.5 * 1.2 * Math.PI * R * R / MASS;            // 1/2 rho A / m
export const SURFACES = { dry: { roll: 1.25, mu: 0.52, e: 0.67 }, normal: { roll: 0.95, mu: 0.45, e: 0.66 }, wet: { roll: 0.70, mu: 0.27, e: 0.62 } };

export class Ball {
  constructor(surface = 'normal') { this.s = SURFACES[surface]; this.x = 0; this.y = R; this.z = 0; this.vx = this.vy = this.vz = 0; this.wx = this.wy = this.wz = 0; this.onHit = null; }
  copy(b) { this.s = b.s; this.x = b.x; this.y = b.y; this.z = b.z; this.vx = b.vx; this.vy = b.vy; this.vz = b.vz; this.wx = b.wx; this.wy = b.wy; this.wz = b.wz; return this; }
  place(x, y, z) { this.x = x; this.y = y; this.z = z; this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = 0; }
  get speed() { return hyp(this.vx, this.vy, this.vz); }
  roll(vx, vz) { this.vx = vx; this.vy = 0; this.vz = vz; this.wz = -vx / R; this.wx = vz / R; this.wy = 0; }
  step(dt, frame = true) {
    const grounded = this.y <= R + 0.002 && Math.abs(this.vy) < 0.35;
    const s = this.speed;
    let ax = 0, ay = -G, az = 0;
    if (s > 0.05) {
      // drag crisis: Cd falls from ~0.47 to ~0.2 between roughly 9 and 16 m/s
      const w = hyp(this.wx, this.wy, this.wz), S = w * R / s;
      const cd = 0.2 + 0.27 / (1 + Math.exp((s - 12) / 1.8)) + Math.min(0.08, S * 0.12);
      const d = K * cd * s; ax -= d * this.vx; ay -= d * this.vy; az -= d * this.vz;
      if (w > 0.5 && !grounded) { // Magnus force, Cl ~ 0.385 S^(1/4)
        const cx = this.wy * this.vz - this.wz * this.vy, cy = this.wz * this.vx - this.wx * this.vz, cz = this.wx * this.vy - this.wy * this.vx, cl = hyp(cx, cy, cz);
        if (cl > 1e-6) { const f = K * 0.385 * Math.pow(S, 0.25) * Math.min(1, S / 0.06) * s * s / cl; ax += f * cx; ay += f * cy; az += f * cz; }
      }
    }
    if (grounded) {
      this.y = R; this.vy = 0;
      this.vx += ax * dt; this.vz += az * dt;
      this.friction(this.s.mu * G * dt);
      const v = hyp(this.vx, this.vz), dec = this.s.roll * dt;
      if (v <= dec) { this.vx = this.vz = 0; this.wx = this.wz = 0; } else { const k = 1 - dec / v; this.vx *= k; this.vz *= k; this.wx *= k; this.wz *= k; }
      this.wy *= 1 - 1.8 * dt;
    } else {
      this.vx += ax * dt; this.vy += ay * dt; this.vz += az * dt; const k = 1 - dt / 5; this.wx *= k; this.wy *= k; this.wz *= k;
    }
    const px = this.x, py = this.y, pz = this.z;
    this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    if (this.y < R && this.vy < 0) {
      const vn = -this.vy, e = Math.max(0.4, this.s.e - 0.012 * vn); this.y = R;
      this.friction(this.s.mu * 1.15 * (1 + e) * vn);
      this.vy = vn > 0.55 ? e * vn : 0;
      if (vn > 1.2 && this.onHit) this.onHit('ground', vn);
    }
    if (frame && Math.abs(this.x) > PITCH.hx - 0.6) this.goalFrame(px, py, pz);
  }
  /** Coulomb friction at the contact patch of a hollow sphere: slip -> roll. cap = max delta-v */
  friction(cap) {
    const ux = this.vx + this.wz * R, uz = this.vz - this.wx * R, u = hyp(ux, uz); if (u < 1e-5) return;
    const d = Math.min(0.4 * u, cap), dx = -ux / u * d, dz = -uz / u * d;
    this.vx += dx; this.vz += dz; this.wz += 1.5 * dx / R; this.wx -= 1.5 * dz / R;
  }
  bounce(nx, ny, nz, e, pen, kind) {
    this.x += nx * pen; this.y += ny * pen; this.z += nz * pen;
    const vn = this.vx * nx + this.vy * ny + this.vz * nz; if (vn >= 0) return;
    const j = -(1 + e) * vn; this.vx += j * nx; this.vy += j * ny; this.vz += j * nz; this.wx *= .6; this.wy *= .6; this.wz *= .6;
    if (this.onHit) this.onHit(kind, -vn);
  }
  goalFrame(px, py, pz) {
    const P = PITCH, side = Math.sign(this.x), cx = side * (P.hx - P.post), rr = R + P.post, zc = P.goalHalf + P.post, yc = P.goalH + P.post;
    for (const s of [-1, 1]) if (this.y < yc) { const dx = this.x - cx, dz = this.z - s * zc, d = hyp(dx, dz); if (d < rr && d > 1e-6) this.bounce(dx / d, 0, dz / d, 0.62, rr - d, 'post'); }
    if (Math.abs(this.z) < zc) { const dx = this.x - cx, dy = this.y - yc, d = hyp(dx, dy); if (d < rr && d > 1e-6) this.bounce(dx / d, dy / d, 0, 0.62, rr - d, 'post'); }
    // net: back plane slopes from netTop (at the bar) to netD (at the ground)
    const o = side * this.x - P.hx, po = side * px - P.hx, back = (y) => P.netD + (P.netTop - P.netD) * Math.max(0, Math.min(1, y / P.goalH));
    if (o > 0 && o < P.netD + .5) {
      const inZ = Math.abs(this.z) < P.goalHalf, wasIn = Math.abs(pz) < P.goalHalf && py < P.goalH && po < back(py);
      const soft = (kind) => { if (this.onHit) this.onHit('net', this.speed, side); };
      if (wasIn || po <= 0) {
        if (inZ || wasIn) {
          const lim = back(this.y) - R;
          if (o > lim && this.y < P.goalH) { this.x = side * (P.hx + lim); if (side * this.vx > .4) soft(); this.vx *= -0.10; this.vy *= .45; this.vz *= .35; this.wx *= .3; this.wy *= .3; this.wz *= .3; }
          if (wasIn && Math.abs(this.z) > P.goalHalf - R) { this.z = Math.sign(this.z) * (P.goalHalf - R); if (Math.abs(this.vz) > .4) soft(); this.vz *= -0.12; this.vx *= .45; this.vy *= .5; }
          if (wasIn && this.y > P.goalH - R && this.vy > 0) { this.y = P.goalH - R; soft(); this.vy *= -0.1; this.vx *= .5; }
        }
      } else if (Math.abs(this.z) < P.goalHalf + R && this.y < P.goalH + R && o < back(this.y) + R) { // hits the outside of the net
        soft();
        if (Math.abs(pz) >= P.goalHalf + R) { this.z = Math.sign(pz) * (P.goalHalf + R + .01); this.vz *= -.1; this.vx *= .5; }
        else if (py >= P.goalH + R) { this.y = P.goalH + R + .01; this.vy *= -.15; this.vx = Math.abs(this.vx) * side * .5 + side * .6; }
        else { this.x = side * (P.hx + back(this.y) + R + .01); this.vx *= -.1; }
      }
    }
  }
}
const tmp = new Ball();
/** Trajectory samples every `every` seconds. */
export function predict(b, T = 3.5, every = 0.05, out = []) {
  tmp.copy(b); tmp.onHit = null; const n = Math.round(every * 60); let t = 0, i = 0;
  while (t < T) { const o = out[i] || (out[i] = {}); o.x = tmp.x; o.y = tmp.y; o.z = tmp.z; o.t = t; o.v = hyp(tmp.vx, tmp.vz); i++; for (let k = 0; k < n; k++) tmp.step(1 / 60); t += every; }
  out.length = i; return out;
}
// ground-pass table: for launch speed v0 how far and how long until the ball slows to v
const tables = new Map();
function table(s) {
  if (tables.has(s)) return tables.get(s);
  const T = []; for (let v0 = 3; v0 <= 34; v0 += 0.5) { tmp.s = s; tmp.place(0, R, 0); tmp.vx = v0; tmp.wz = -v0 * .35 / R; const row = []; let t = 0; while (t < 7 && tmp.vx > .4) { row.push([tmp.x, t, tmp.vx]); for (let k = 0; k < 3; k++) tmp.step(1 / 60, false); t += .05; } T.push({ v0, row }); }
  tables.set(s, T); return T;
}
const at = (row, d) => { for (let i = 1; i < row.length; i++) if (row[i][0] >= d) { const a = row[i - 1], b = row[i], u = (d - a[0]) / (b[0] - a[0] || 1); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; } return null; };
export function groundPass(s, dist, arrive) { // -> {v0, t}
  const T = table(s); for (const r of T) { const h = at(r.row, dist); if (h && h[1] >= arrive) return { v0: r.v0, t: h[0] }; } return { v0: 34, t: dist / 24 };
}
/** Speed for a lofted kick at launch angle `ang` that comes down at `dist` (height h). */
export function loftSpeed(s, dist, ang, back = 0, h = R) {
  let lo = 4, hi = 42, t = 0; for (let i = 0; i < 13; i++) { const v = (lo + hi) / 2; tmp.s = s; tmp.place(0, R, 0); tmp.vx = v * Math.cos(ang); tmp.vy = v * Math.sin(ang); tmp.wz = back; t = 0; while (t < 6) { tmp.step(1 / 60, false); t += 1 / 60; if (tmp.vy < 0 && tmp.y <= h + .02) break; } if (tmp.x < dist) lo = v; else hi = v; } return { v: (lo + hi) / 2, t };
}
/** Launch velocity that passes through (tx,ty,tz) given speed and spin; corrects for drag, gravity and swerve. */
export function aimKick(b, tx, ty, tz, speed, spin) {
  let ax = tx, ay = ty, az = tz, out; const D = hyp(tx - b.x, tz - b.z), ux = (tx - b.x) / D, uz = (tz - b.z) / D;
  for (let i = 0; i < 6; i++) {
    const dx = ax - b.x, dy = ay - b.y, dz = az - b.z, d = hyp(dx, dy, dz); out = { vx: dx / d * speed, vy: Math.max(0, dy / d * speed), vz: dz / d * speed };
    tmp.copy(b); tmp.onHit = null; tmp.vx = out.vx; tmp.vy = out.vy; tmp.vz = out.vz; tmp.wx = spin[0]; tmp.wy = spin[1]; tmp.wz = spin[2]; let t = 0;
    while (t < 4 && (tmp.x - b.x) * ux + (tmp.z - b.z) * uz < D) { tmp.step(1 / 120, false); t += 1 / 120; }
    ay += (ty - tmp.y) * .9; ax += (tx - tmp.x) * .9; az += (tz - tmp.z) * .9; out.t = t;
  } return out;
}
