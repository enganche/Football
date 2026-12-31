// The cut of the body and the kit, worked once into the raw mesh: a flat stomach, shoulders that are not
// padded, shorts that hang straight instead of ballooning, socks that follow the calf. Rest pose, metres.
const step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (d, w) => Math.exp(-(d * d) / (w * w)), mix = (a, b, t) => a + (b - a) * t;
const HIP = [.114, .967, -.008], KNEE = [.159, .531, .028], ANK = [.208, .075, .016], ARM = [.196, 1.451, .019], ELB = [.370, 1.251, .016];

const HEM = .8916;
/** the shirt was cut with a bite out of either side: every point on its lower edge goes down to the hem */
function mend(q) {
  const { n, p, uv, f } = q, id = new Int32Array(n).fill(-1), at = new Map(), E = new Map(); for (let i = 0; i < n; i++) if (uv[i * 2 + 1] < 384 * 64) { const k = (p[i * 3] >> 2) + ',' + (p[i * 3 + 1] >> 2) + ',' + (p[i * 3 + 2] >> 2); let j = at.get(k); if (j === undefined) at.set(k, j = at.size); id[i] = j; }
  for (let t = 0; t < f.length; t += 3) { const a = id[f[t]], b = id[f[t + 1]], c = id[f[t + 2]]; if (a < 0 || b < 0 || c < 0 || a === b || b === c || a === c) continue; for (const [u, v] of [[a, b], [b, c], [c, a]]) { const k = u < v ? u * 65536 + v : v * 65536 + u; E.set(k, (E.get(k) || 0) + 1); } }
  const rim = new Set(); for (const [k, c] of E) if (c === 1) { rim.add(Math.floor(k / 65536)); rim.add(k % 65536); }
  for (let i = 0; i < n; i++) if (id[i] >= 0 && rim.has(id[i]) && p[i * 3 + 1] < 1.0 * 16000) p[i * 3 + 1] = Math.round(HEM * 16000);
}
/** q: decoded body {n, p (1/16000 m), nr (1/127), uv (1/65536), f, i, w (4 bones each)}; changed in place. hips, thighs: bone numbers */
export function sculpt(q, hips, thighs) {
  const { n, p, nr, uv, f, i: bone, w: pull } = q, cloth = new Uint8Array(n); mend(q);
  const hang = (i, loose) => { let to = -1; for (let k = 0; k < 4; k++) if (pull[i * 4 + k] && bone[i * 4 + k] === hips) to = i * 4 + k; if (to >= 0 && loose > 0) for (let k = 0; k < 4; k++) { const o = i * 4 + k; if (thighs.includes(bone[o])) { const m = Math.round(pull[o] * loose); pull[o] -= m; pull[to] = Math.min(255, pull[to] + m); } } };
  for (let i = 0; i < n; i++) {
    const u = uv[i * 2] / 64, v = uv[i * 2 + 1] / 64, a = i * 3; let x = p[a] / 16000, y = p[a + 1] / 16000, z = p[a + 2] / 16000; const nx = nr[a] / 127, nz = nr[a + 2] / 127, s = x < 0 ? -1 : 1, X = Math.abs(x);
    if (v < 384) { // shirt
      const ax = ELB[0] - ARM[0], ay = ELB[1] - ARM[1], t = ((X - ARM[0]) * ax + (y - ARM[1]) * ay) / (ax * ax + ay * ay), sl = step(.16, .24, X) * step(1.14, 1.2, y); // how much of this is sleeve
      if (sl > 0) { const k = 1 - sl * mix(.13, 0, step(-.1, .62, t)), T = Math.max(-.15, t), cx = ARM[0] + ax * T, cy = ARM[1] + ay * T; x = s * (cx + (X - cx) * k); y = cy + (y - cy) * k; z = ARM[2] + (z - ARM[2]) * k; }
      const b = 1 - sl, front = step(.0, .09, z), back = step(-.02, -.08, z);
      z += b * (front * (.005 * bell(y - 1.35, .07) - .020 * bell(y - 1.07, .13)) + back * (.010 * bell(y - .95, .09) - .004 * bell(y - 1.33, .1))); x -= b * s * step(.08, .16, X) * (.008 * bell(y - 1.12, .10));
      const h = .007 * (1 - step(.892, .955, y)); x += nx * h; z += nz * h; // the hem stands off the shorts
      hang(i, .8 * (1 - step(.93, 1.08, y))); // and hangs from the hips: legs running in opposite ways used to tear it into points
    } else if (v < 600 && u < 512) { // shorts
      cloth[i] = 1; const top = -.036 * step(.85, .90, y); x += nx * top; z += nz * top; hang(i, .75 * step(.82, .92, y)); // tucked in, out of sight under the shirt
      if (y < .84) { const t = (HIP[1] - y) / (HIP[1] - KNEE[1]), cx = mix(HIP[0], KNEE[0], t) - .012, cz = mix(HIP[2], KNEE[2], t) + .012, w = 1 - step(.76, .84, y), dx = Math.abs(x) - cx, dz = z - cz, th = Math.atan2(dz, dx), low = 1 - step(.636, .80, y), k = 1 + w * (mix(-.085, .055, low) + .022 * low * Math.cos(th * 5 + s)); x = s * Math.max(.003, cx + dx * k); z = cz + dz * k; }
    } else if (v >= 600 && u >= 386 && u < 516 || u >= 256 && u < 386 && v >= 600 && y < .5) { // socks
      const t = (KNEE[1] - y) / (KNEE[1] - ANK[1]), cx = mix(KNEE[0], ANK[0], t), cz = mix(KNEE[2], ANK[2], t) - .004, k = 1 - .10 * bell(y - .47, .05) - .035 * bell(y - .20, .08), back = step(.0, -.04, z - cz); x = s * (cx + (X - cx) * k); z = cz + (z - cz) * k - .007 * back * bell(y - .345, .07);
    }
    p[a] = Math.round(x * 16000); p[a + 1] = Math.round(y * 16000); p[a + 2] = Math.round(z * 16000);
  }
  // the shorts have changed shape enough to need their light worked out again; seams are welded by place
  const at = new Map(), id = new Int32Array(n); for (let i = 0; i < n; i++) if (cloth[i]) { const k = (p[i * 3] >> 2) + ',' + (p[i * 3 + 1] >> 2) + ',' + (p[i * 3 + 2] >> 2); let j = at.get(k); if (j === undefined) at.set(k, j = at.size); id[i] = j; }
  const N = new Float32Array(at.size * 3); for (let t = 0; t < f.length; t += 3) { const A = f[t], B = f[t + 1], C = f[t + 2]; if (!cloth[A] || !cloth[B] || !cloth[C]) continue; const a = A * 3, b = B * 3, c = C * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * nr[a] + y * nr[a + 1] + z * nr[a + 2] < 0) { x = -x; y = -y; z = -z; } for (const k of [A, B, C]) { const o = id[k] * 3; N[o] += x; N[o + 1] += y; N[o + 2] += z; } }
  for (let i = 0; i < n; i++) if (cloth[i]) { const o = id[i] * 3, l = Math.hypot(N[o], N[o + 1], N[o + 2]); if (l > 1 && (N[o] * nr[i * 3] + N[o + 1] * nr[i * 3 + 1] + N[o + 2] * nr[i * 3 + 2]) > 0) for (let k = 0; k < 3; k++) nr[i * 3 + k] = Math.round(N[o + k] / l * 127); }
  return q;
}
