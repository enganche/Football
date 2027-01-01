// The cut of the body and the kit, worked once into the raw mesh. Trunk, shorts and legs are laid onto smooth outlines taken from
// the girths of real men (Serie A players, mean: waist 76 cm, hips 93, thigh 55, calf 37.5) plus the room a match shirt leaves:
// wide shoulders, a flat chest, an even taper to the waist, then straight down over the hips. The raw mesh had hips of 110. Rest pose, metres.
const step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (d, w) => Math.exp(-(d * d) / (w * w)), mix = (a, b, t) => a + (b - a) * t;
/** a smooth line through [height, ...values] */
const curve = (K) => (y) => { let i = 0; while (i < K.length - 2 && y > K[i + 1][0]) i++; const p = K[Math.max(0, i - 1)], a = K[i], b = K[i + 1], q = K[Math.min(K.length - 1, i + 2)], h = b[0] - a[0], t = Math.max(0, Math.min(1, (y - a[0]) / h)), T = t * t, C = T * t; return a.slice(1).map((v, k) => { k++; const m = (b[k] - p[k]) / (b[0] - p[0]) * h, n = (q[k] - a[k]) / (q[0] - a[0]) * h; return v * (2 * C - 3 * T + 1) + m * (C - 2 * T + t) + b[k] * (3 * T - 2 * C) + n * (C - T); }); };
/** shirt: half width, how far forward, how far back */
const TRUNK = curve([[.80, .191, .141, .116], [.85, .189, .141, .115], [.94, .183, .139, .109], [1.02, .178, .137, .101], [1.10, .176, .136, .096], [1.18, .178, .139, .097], [1.26, .183, .143, .102], [1.34, .188, .146, .106], [1.40, .192, .140, .106], [1.46, .195, .126, .100]]);
/** one leg of the shorts: centre sideways and forward, half width, half depth */
const LEGS = curve([[.58, .133, .036, .090, .091], [.64, .125, .033, .091, .095], [.70, .1175, .028, .090, .098], [.80, .106, .013, .083, .103]]);
/** from (x, z) out to an oval round (0, c) with the half width w and the depths f (front) and k (back) */
const oval = (x, z, c, w, f, k, e) => { const q = Math.hypot(x, z - c) || 1e-6, X = x / q, Z = (z - c) / q, r = (Math.abs(X / w) ** e + Math.abs(Z / (Z > 0 ? f - c : k + c)) ** e) ** (-1 / e); return [X * r, c + Z * r]; };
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
  // Shirt tail and the top of the shorts move by one rule that looks only at the place on the body: both go over from hips to
  // thighs between 1.06 and .86 m, and from one leg to the other across the middle. So a raised knee lifts the shirt with the
  // shorts and never pushes through it, and legs running in opposite ways slant the hem instead of tearing it into points.
  const drape = (i, x, y, t) => {
    if (t <= 0) return; const W = new Map(), add = (b, v) => { if (v > 0) W.set(b, (W.get(b) || 0) + v); }, low = mix(1, .80, step(.70, .83, y)) * (1 - step(.86, 1.06, y)), wide = mix(.05, .10, step(.80, .90, y)), left = step(-wide, wide, x);
    for (let k = 0; k < 4; k++) { const b = bone[i * 4 + k], v = pull[i * 4 + k] / 255, leg = thighs.includes(b); add(b, v * (1 - t)); add(leg ? hips : b, v * t * (1 - low)); } add(thighs[0], t * low * left); add(thighs[1], t * low * (1 - left));
    const L = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = L.reduce((a, b) => a + b[1], 0); let rest = 255; for (let k = 3; k >= 0; k--) { const e = L[k], v = !e ? 0 : k ? Math.round(e[1] / sum * 255) : rest; bone[i * 4 + k] = e ? e[0] : 0; pull[i * 4 + k] = v; rest -= v; }
  };
  for (let i = 0; i < n; i++) {
    const u = uv[i * 2] / 64, v = uv[i * 2 + 1] / 64, a = i * 3; let x = p[a] / 16000, y = p[a + 1] / 16000, z = p[a + 2] / 16000; const nx = nr[a] / 127, nz = nr[a + 2] / 127, s = x < 0 ? -1 : 1, X = Math.abs(x);
    if (v < 384) { // shirt
      const ax = ELB[0] - ARM[0], ay = ELB[1] - ARM[1], al = Math.hypot(ax, ay), t = ((X - ARM[0]) * ax + (y - ARM[1]) * ay) / (al * al), off = Math.abs((X - ARM[0]) * ay - (y - ARM[1]) * ax) / al, sl = step(.16, .24, X) * step(1.14, 1.2, y); // how much of this is sleeve
      const body = (1 - (1 - step(.076, .100, off)) * step(-.04, .25, t)) * (1 - step(1.36, 1.47, y));
      if (sl > 0) { const k = 1 - sl * mix(.13, 0, step(-.1, .62, t)), T = Math.max(-.15, t), cx = ARM[0] + ax * T, cy = ARM[1] + ay * T; x = s * (cx + (X - cx) * k); y = cy + (y - cy) * k; z = ARM[2] + (z - ARM[2]) * k; }
      if (y < 1.10) y = 1.10 - (1.10 - y) * 1.20; // the hem comes down over the shorts
      if (body > 0) { const [w, f, k] = TRUNK(y), [ox, oz] = oval(x, z, .02, w, f, k, 2.35), m = body * .94; x = mix(x, ox, m); z = mix(z, oz, m); }
      drape(i, x, y, 1 - step(1.06, 1.12, y));
    } else if (v < 588 && u < 512) { // shorts (the ragged top of the bare leg sits just above its own part of the picture, at 593 to 600)
      cloth[i] = 1; const seat = 1 - step(.022, .085, X); y += .085 * seat * step(.625, .70, y) * (1 - step(.70, .86, y)); if (y < .80) y = .80 - (.80 - y) * 1.15;
      // (the seat was cut so low that a strip of cloth stretched between parted legs; and the legs of the shorts reach nearer to the knee)
      const up = step(.77, .845, y), [cx, cz, rx, rz] = LEGS(y), low = 1 - step(.64, .78, y), th = Math.atan2(z - cz, Math.abs(x) - cx), k = 1 + .018 * low * Math.cos(th * 5 + s), [lx, lz] = oval(Math.abs(x) - cx, z - cz, 0, rx * k, rz * k, rz * k, 2.1);
      const [w, f, b] = TRUNK(y), tuck = .014 + .022 * step(.85, .90, y), [ux, uz] = oval(x, z, .02, w - tuck, f - tuck, b - tuck, 2.35); x = mix(s * Math.max(.003, cx + lx), ux, up); z = mix(cz + lz, uz, up);
      drape(i, x, y, step(.68, .76, y));
    } else if (v >= 600 && u >= 386 && u < 516 || u >= 256 && u < 386 && v >= 600 && y < .5) { // socks
      const t = (KNEE[1] - y) / (KNEE[1] - ANK[1]), cx = mix(KNEE[0], ANK[0], t), cz = mix(KNEE[2], ANK[2], t) - .004, k = 1 - .05 * bell(y - .47, .05) - .025 * bell(y - .20, .08) + .035 * bell(y - .375, .075), back = step(.0, -.04, z - cz); x = s * (cx + (X - cx) * k); z = cz + (z - cz) * k - .007 * back * bell(y - .365, .07);
    } else if (u < 512 && v < 600 || u >= 256 && u < 386 && v >= 600 && v < 770) { // bare leg between sock and shorts
      const t = (HIP[1] - y) / (HIP[1] - KNEE[1]), cx = mix(HIP[0], KNEE[0], t) - .012, cz = mix(HIP[2], KNEE[2], t) + .016, k = 1 + .13 * bell(y - .67, .085) + .03 * bell(y - .53, .05) - .24 * step(.63, .70, y) - .42 * step(.69, .76, y); x = s * Math.max(.004, cx - .012 * step(.53, .64, y) + (X - cx) * k); z = cz + (z - cz) * k;
      if (y > .66) for (let j = 0; j < 4; j++) if (bone[i * 4 + j] === hips) bone[i * 4 + j] = thighs[x > 0 ? 0 : 1]; if (y > .68) y = .68 + (y - .68) * .12; // what the shorts hide is folded down and goes with the thigh alone, so a raised leg cannot push it through the cloth
    } else if (u >= 512 && v < 696 && y > 1.49 && y < 1.62) { const k = 1 + .08 * bell(y - 1.545, .034); x *= k; z = .045 + (z - .045) * k; } // neck
    p[a] = Math.round(x * 16000); p[a + 1] = Math.round(y * 16000); p[a + 2] = Math.round(z * 16000);
  }
  // shirt and shorts have changed shape enough to need their light worked out again; seams are welded by place
  for (let i = 0; i < n; i++) if (uv[i * 2 + 1] < 384 * 64) cloth[i] = 2;
  const at = new Map(), id = new Int32Array(n); for (let i = 0; i < n; i++) if (cloth[i]) { const k = (p[i * 3] >> 2) + ',' + (p[i * 3 + 1] >> 2) + ',' + (p[i * 3 + 2] >> 2) + ',' + cloth[i]; let j = at.get(k); if (j === undefined) at.set(k, j = at.size); id[i] = j; }
  const N = new Float32Array(at.size * 3); for (let t = 0; t < f.length; t += 3) { const A = f[t], B = f[t + 1], C = f[t + 2]; if (!cloth[A] || cloth[A] !== cloth[B] || cloth[B] !== cloth[C]) continue; const a = A * 3, b = B * 3, c = C * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * nr[a] + y * nr[a + 1] + z * nr[a + 2] < 0) { x = -x; y = -y; z = -z; } for (const k of [A, B, C]) { const o = id[k] * 3; N[o] += x; N[o + 1] += y; N[o + 2] += z; } }
  for (let i = 0; i < n; i++) if (cloth[i]) { const o = id[i] * 3, l = Math.hypot(N[o], N[o + 1], N[o + 2]); if (l > 1 && (N[o] * nr[i * 3] + N[o + 1] * nr[i * 3 + 1] + N[o + 2] * nr[i * 3 + 2]) > 0) for (let k = 0; k < 3; k++) nr[i * 3 + k] = Math.round(N[o + k] / l * 127); }
  return q;
}
