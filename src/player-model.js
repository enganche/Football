// Player mesh, kit painter and skeletal animation.
import * as THREE from 'three';
import { kitImg } from './art.js';
import { retire } from './shaders.js';
import { plant, grip, ankles, stepping } from './footing.js'; import { sculpt } from './physique.js'; import { unroll } from './cloth.js'; import { moves, HIT } from './moves.js';

let DATA = null, ANIM = null;
export const BONE = {};
let PARENT = [], REST = [], NB = 0;

const b64 = (s, T) => { if (Uint8Array.fromBase64) return new T(Uint8Array.fromBase64(s).buffer); const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };

export async function loadPlayerAssets(onProgress) {
  const [m, a] = await Promise.all(['data/player.json', 'data/anims.json'].map(async (u) => {
    const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status);
    const t = await r.text(); onProgress && onProgress(t.length); return JSON.parse(t);
  }));
  DATA = m; NB = m.bones.length; PARENT = m.parent; REST = m.pos;
  m.bones.forEach((b, i) => { BONE[b] = i; }); LEGS.length = 0; LEGS.push([BONE.thighL, BONE.shinL, BONE.footL, BONE.toeL], [BONE.thighR, BONE.shinR, BONE.footR, BONE.toeR]);
  ANIM = {};
  for (const k in a) {
    const c = a[k], q = b64(c.q, Int16Array), h = b64(c.h, Int16Array);
    const Q = new Float32Array(q.length), H = new Float32Array(h.length);
    for (let i = 0; i < q.length; i++) Q[i] = q[i] / 32000;
    for (let i = 0; i < h.length; i++) H[i] = h[i] / 10000;
    // a knee folds to some 130 degrees at most; the slide had 170, which turned the kneecap inside out
    for (let f = 0; f < Q.length; f += NB * 4) for (const l of LEGS) { const o = f + l[1] * 4, w = Q[o + 3], half = Math.acos(Math.min(1, Math.abs(w))); if (half > 1.0) { const to = 1.0 + .13 * (1 - Math.exp((1.0 - half) / .13)), k = Math.sin(to) / Math.sin(half); Q[o] *= k; Q[o + 1] *= k; Q[o + 2] *= k; Q[o + 3] = Math.sign(w || 1) * Math.cos(to);
      // the thigh turns out by what the knee lost, so the shin lies under the other leg and not down in the grass
      const j = f + l[0] * 4, a = (half - to) * -.85 * (l === LEGS[0] ? -1 : 1), s = Math.sin(a), c = Math.cos(a), x = Q[j], y = Q[j + 1], z = Q[j + 2], r = Q[j + 3]; Q[j] = x * c - z * s; Q[j + 1] = y * c + r * s; Q[j + 2] = z * c + x * s; Q[j + 3] = r * c - y * s; } }
    ANIM[k] = { ...c, Q, H, q: null, h: null };
  }
  ease(ANIM); const own = moves(m, ANIM.h_stand.Q); Object.assign(ANIM, own); // waiting players stand up; the tricks are drawn here
  // mirrored copies for left-footed actions and dives to the other side
  const sw = m.bones.map((b) => { const e = b.slice(-1); const n = b.slice(0, -1); const o = n + (e === 'L' ? 'R' : 'L'); return (e === 'L' || e === 'R') && o in BONE ? BONE[o] : BONE[b]; });
  for (const k of ['shoot', 'pass', 'lob', 'tackle', 'trap', 'slide', 'diveHigh', 'diveLow', ...Object.keys(own)]) {
    const c = ANIM[k], Q = new Float32Array(c.Q.length), H = c.H.slice();
    for (let f = 0; f < c.n; f++) for (let b = 0; b < NB; b++) {
      const s = (f * NB + sw[b]) * 4, d = (f * NB + b) * 4;
      Q[d] = c.Q[s]; Q[d + 1] = -c.Q[s + 1]; Q[d + 2] = -c.Q[s + 2]; Q[d + 3] = c.Q[s + 3];
    }
    for (let f = 0; f < c.n; f++) H[f * 3] *= -1;
    ANIM[k + 'M'] = { ...c, Q, H, foot: c.foot && [-c.foot[0], c.foot[1], c.foot[2]] };
  }
  return ANIM;
}
/** waiting is not a crouch: half the way to an upright stand, and arms that hang by the body instead of away from it */
function ease(A) {
  const I = A.idle, S = A.h_stand; for (let f = 0; f < I.n; f++) { const g = Math.min(S.n - 1, Math.round(f / I.n * (S.n - 1))); for (let b = 0; b < NB; b++) { const o = (f * NB + b) * 4, e = (g * NB + b) * 4; let d = 0, l = 0; for (let j = 0; j < 4; j++) d += I.Q[o + j] * S.Q[e + j]; d = d < 0 ? -1 : 1; for (let j = 0; j < 4; j++) { I.Q[o + j] += S.Q[e + j] * d; l += I.Q[o + j] ** 2; } l = 1 / Math.sqrt(l); for (let j = 0; j < 4; j++) I.Q[o + j] *= l; } for (let k = 0; k < 3; k++) I.H[f * 3 + k] += (S.H[g * 3 + k] - I.H[f * 3 + k]) * .5; }
  for (const [c, a] of [[I, .13], [S, .13], [A.walk, .10]]) for (const [b, s] of [[BONE.armL, -1], [BONE.armR, 1]]) { const z = Math.sin(s * a / 2), w = Math.cos(a / 2); for (let f = 0; f < c.n; f++) { const o = (f * NB + b) * 4, Q = c.Q, x0 = Q[o], y0 = Q[o + 1], z0 = Q[o + 2], w0 = Q[o + 3]; Q[o] = w * x0 - z * y0; Q[o + 1] = w * y0 + z * x0; Q[o + 2] = w * z0 + z * w0; Q[o + 3] = w * w0 - z * z0; } }
}
export const clips = () => ANIM;
export const HAIR = ['crop', 'quiff', 'curly', 'afro', 'long', 'buzz', 'bald'];

// ---------------------------------------------------------------- geometry
const geoCache = {};
function decode(q) {
  const p = b64(q.p, Int16Array), n = b64(q.nr, Int8Array), uv = b64(q.uv, Uint16Array);
  return { n: q.n, p, nr: n, uv, i: b64(q.i, Uint8Array), w: b64(q.w, Uint8Array), ao: b64(q.ao, Uint8Array), f: b64(q.f, Uint16Array) };
}
// six head shapes: jaw width, chin, nose length, nose width, cheekbones, brow, face length (metres)
const FACE = [[0, 0, 0, 0, 0, 0, 0], [.0050, .003, .001, .0012, .0015, .0022, .002], [-.0046, .0025, .0042, -.0010, -.0010, .0010, .006], [.0034, -.003, -.0024, .0030, .0040, -.0005, -.005], [-.0024, -.001, .0016, .0022, .0045, .0030, .001], [.0062, .005, .0036, .0006, -.0015, .0034, .003]];
// six bodies, metres added to the balanced one: chest, waist, hips, shoulders (sideways), arms, thighs, calves, neck; last: height.
// One centimetre at the waist is the spread found among real players; the trunk follows one smooth line, so no build has dents
const BUILD = [[-.006, -.007, -.006, -.006, -.004, -.005, -.003, -.002, 1], [0, 0, 0, 0, 0, 0, 0, 0, 1], [.007, .001, .003, .012, .007, .007, .004, .004, 1.01], [-.002, -.005, -.004, .003, -.003, -.004, -.003, -.001, 1.035], [.005, .005, .005, .003, .005, .010, .006, .003, .965], [.010, .006, .006, .015, .008, .010, .006, .005, 1.02]];
export const heightOf = (b) => BUILD[b][8];
const mixn = (a, b, t) => a + (b - a) * t, bell = (d, w) => Math.exp(-(d * d) / (w * w)), step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function shape(P, N, i, f, b) {
  const x = P[i], y = P[i + 1], z = P[i + 2], sx = Math.sign(x);
  if (y > 1.53 && Math.abs(x) < .16) { const k = step(1.53, 1.58, y), side = Math.min(1, Math.abs(x) / .045), front = step(-.01, .07, z); P[i] += sx * k * side * (f[0] * bell(y - 1.612, .030) + f[4] * bell(y - 1.672, .022) * front); if (Math.abs(x) < .05) { P[i + 2] += f[2] * bell(x, .013) * bell(y - 1.672, .017) * step(.085, .105, z) + f[5] * bell(y - 1.724, .012) * step(.06, .09, z); P[i] += sx * f[3] * bell(Math.abs(x) - .014, .009) * bell(y - 1.660, .013) * step(.085, .1, z); } P[i + 1] -= f[1] * bell(y - 1.585, .020) * front + f[6] * step(1.70, 1.60, y) * front * .6; const n = b[7] * bell(y - 1.545, .034); P[i] += N[i] * n; P[i + 2] += N[i + 2] * n; }
  else if (y < 1.5) {
    const X = Math.abs(x), arm = step(.17, .25, X) * step(.96, 1.02, y), trunk = (1 - arm) * step(.86, .96, y), leg = 1 - step(.86, .96, y), thin = 1 - step(1.42, 1.5, y);
    const a = trunk * thin * (y > 1.1 ? mixn(b[1], b[0], step(1.1, 1.38, y)) : mixn(b[2], b[1], step(.86, 1.1, y))) + arm * b[4] * (1 - .8 * step(.50, .56, X)) + leg * (b[5] * step(.48, .62, y) + b[6] * bell(y - .36, .13)); P[i] += N[i] * a; P[i + 2] += N[i + 2] * a; if (arm > 0) P[i + 1] += N[i + 1] * a * arm;
    P[i] += sx * b[3] * step(.05, .20, X) * step(1.0, 1.1, y) * (arm > 0 ? 1 : step(1.10, 1.40, y)); }
}
/** everything but the outline is the same for all faces and builds, so it is unpacked once and shared, on the graphics card too */
function base(lod, hair) {
  const key = lod + hair; if (geoCache[key]) return geoCache[key]; const L = DATA[lod], parts = [L.d || (L.d = sculpt(decode(L.body), BONE.hips, [BONE.thighL, BONE.thighR]))]; if (L.hair[hair]) parts.push(decode(L.hair[hair]));
  const N = parts.reduce((s, q) => s + q.n, 0), T = parts.reduce((s, q) => s + q.f.length, 0);
  const P = new Float32Array(N * 3), Nn = new Float32Array(N * 3), U = new Float32Array(N * 2), I = new Uint8Array(N * 4), W = new Float32Array(N * 4), C = new Float32Array(N * 3), F = new Uint16Array(T);
  let o = 0, fo = 0;
  for (const q of parts) {
    for (let i = 0; i < q.n; i++) {
      const a = o + i;
      for (let k = 0; k < 3; k++) { P[a * 3 + k] = q.p[i * 3 + k] / 16000; Nn[a * 3 + k] = q.nr[i * 3 + k] / 127; C[a * 3 + k] = 0.34 + 0.66 * q.ao[i] / 255; }
      U[a * 2] = q.uv[i * 2] / 65536; U[a * 2 + 1] = 1 - q.uv[i * 2 + 1] / 65536;
      let s = 0; for (let k = 0; k < 4; k++) s += q.w[i * 4 + k];
      for (let k = 0; k < 4; k++) { I[a * 4 + k] = q.i[i * 4 + k]; W[a * 4 + k] = q.w[i * 4 + k] / s; }
    }
    for (let i = 0; i < q.f.length; i++) F[fo + i] = q.f[i] + o;
    o += q.n; fo += q.f.length;
  }
  return geoCache[key] = { N, P, Nn, A: { normal: new THREE.BufferAttribute(Nn, 3), uv: new THREE.BufferAttribute(U, 2), color: new THREE.BufferAttribute(C, 3), skinIndex: new THREE.BufferAttribute(I, 4), skinWeight: new THREE.BufferAttribute(W, 4) }, F: new THREE.BufferAttribute(F, 1) };
}
export function playerGeometry(lod, hair, face = 0, build = 1) {
  const key = lod + hair + '/' + face + build; if (geoCache[key]) return geoCache[key];
  const q = base(lod, hair), P = q.P.slice(); if (face || build !== 1) for (let i = 0; i < q.N * 3; i += 3) shape(P, q.Nn, i, FACE[face], BUILD[build]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); for (const k in q.A) g.setAttribute(k, q.A[k]); g.setIndex(q.F);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
  return (geoCache[key] = g);
}

// ---------------------------------------------------------------- kit painter
const SH = 530; // shirt px per metre in a 1024 atlas
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const mixHex = mix;
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return (r * .3 + g * .59 + b * .11) / 255; };
const rnd = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** thousands of tiny strokes: on the graphics card they pile up and hold back every frame for a second, in plain memory they are done at once */
const CPU = { willReadFrequently: true };
/** brush work that is the same for many players: drawn once per size, then copied */
const stock = new Map();
function once(key, size, w, h, f) { let c = stock.get(key + size); if (!c) { const k = size / 1024; c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext('2d', CPU); g.scale(k, k); f(g); stock.set(key + size, c); } return c; }
/** Kit artwork (SVG) turned into pixels once per size; painting a player only copies it. */
const ras = new Map();
function sheet(id, size) {
  const im = kitImg(id); if (!im) return null; const key = id + size; let c = ras.get(key); if (c) { ras.delete(key); ras.set(key, c); return c; }
  c = document.createElement('canvas'); c.width = c.height = size; const big = ras.get(id + 2048), g = c.getContext('2d', CPU); g.imageSmoothingQuality = 'high'; g.drawImage(big || im, 0, 0, size, size); /* the menu may have drawn this shirt already */ ras.set(key, c); if (ras.size > 7) ras.delete(ras.keys().next().value); return c;
}

/** what makes a plain shirt a referee's: collar with a placket, piping and cuffs, two chest pockets, a round badge on his left side, bands on the socks. The same places as on a club shirt (512 by 384, back at 512) */
function officer(c, k) {
  const line = (p, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }, fill = (p, col) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); }, t = k.trim;
  for (const x of [0, 512]) { line([[x + 449, 128], [x + 390, 180]], t, 13); line([[x + 63, 128], [x + 122, 180]], t, 13); line([[x + 336, 26], [x + 348, 90], [x + 350, 206]], t, 5); line([[x + 176, 26], [x + 164, 90], [x + 162, 206]], t, 5); }
  line([[708, 34], [740, 22], [768, 20], [796, 22], [828, 34]], t, 24); fill([[250, 60], [262, 60], [262, 138], [250, 138]], t); fill([[203, 24], [256, 62], [309, 24], [328, 46], [278, 104], [256, 74], [234, 104], [184, 46]], t); c.fillStyle = k.a; for (const y of [94, 116]) { c.beginPath(); c.arc(256, y, 3, 0, 7); c.fill(); }
  for (const x of [184, 286]) { c.strokeStyle = 'rgba(0,0,0,.30)'; c.lineWidth = 2.5; c.strokeRect(x, 124, 46, 50); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, 124, 46, 11); }
  c.fillStyle = '#f4f6f8'; c.beginPath(); c.arc(309, 153, 15, 0, 7); c.fill(); c.fillStyle = '#123a7c'; c.beginPath(); c.arc(309, 153, 12, 0, 7); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.4 : 8, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(309 + Math.cos(a) * r, 153 + Math.sin(a) * r); } c.fill();
  c.fillStyle = k.band; c.fillRect(386, 738, 130, 9); c.fillRect(386, 754, 130, 9);
}

export function paintPlayer(o, size = 1024) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const c = cv.getContext('2d', CPU); c.scale(size / 1024, size / 1024);
  const k = o.kit, R = rnd(o.seed || 1), skin = o.skin, deep = mix(skin, '#3a0f08', .28), lite = mix(skin, '#fff0dc', .16);
  const inkOn = (h) => lum(h) > .55 ? '#15181c' : '#ffffff';
  // shirt, shorts and socks: SVG artwork, or flat colour for the officials
  const art = k.img && sheet(k.img, size); if (art && k.raw) c.drawImage(art, 0, 0, 1024, 1024); else if (art) { c.drawImage(art, 0, 0, 1024, 1024); for (const x of [0, 256]) { c.fillStyle = k.shorts; for (const [p, q] of [[x - 1, 39], [x + 218, 39]]) { c.fillRect(p, 384, q, 216); } c.fillStyle = 'rgba(0,0,0,.10)'; c.fillRect(x - 1, 384, 39, 32); c.fillRect(x + 218, 384, 39, 32); } c.fillStyle = k.shorts2 || k.trim || k.a; c.fillRect(0, 588, 512, 12); } else { c.fillStyle = k.a; c.fillRect(0, 0, 1024, 384); c.fillStyle = k.shorts; c.fillRect(0, 384, 512, 216); c.fillStyle = k.socks; c.fillRect(386, 600, 130, 320); c.strokeStyle = k.trim; c.lineWidth = 11; if (k.ref) officer(c, k); else for (const x of [256, 768]) { c.beginPath(); c.ellipse(x, 12, 44, 30, 0, 0, 7); c.stroke(); } }
  for (const back of [false, true]) { // soft fabric shading over the print
    const x0 = back ? 512 : 0, g = c.createLinearGradient(x0 + 120, 0, x0 + 392, 0); for (const [q, v] of [[0, 0], [.12, .07], [.26, 0], [.74, 0], [.88, .07], [1, 0]]) g.addColorStop(q, `rgba(0,0,0,${v})`);
    c.fillStyle = g; c.fillRect(x0 + 120, 200, 272, 184); // no hard edges: a dark patch under the arm reads as a dent
    const fold = (R() * 3 | 0) + (back ? 3 : 0); c.drawImage(once('fold' + fold, size, 512, 420, (c) => { const R = rnd(77 + fold), x0 = 0; for (let i = 0; i < 26; i++) { const yy = 180 + R() * 190, xx = x0 + 130 + R() * 230, w = 30 + R() * 70, dir = R() < .5 ? 1 : -1; const ye = yy + dir * (4 + R() * 18), th = 5 + R() * 9; for (const q of [1, .55]) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.014)' : 'rgba(255,255,255,.014)'; c.beginPath(); c.moveTo(xx, yy); c.quadraticCurveTo(xx + w / 2, yy + dir * 14 - th * q, xx + w, ye); c.quadraticCurveTo(xx + w / 2, yy + dir * 14 + th * q, xx, yy); c.fill(); } } }), x0, 0, 512, 420);
  }
  const nc = k.num || inkOn(k.a), out = lum(nc) > .5 ? 'rgba(0,0,0,.38)' : 'rgba(255,255,255,.55)';
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  const txt = (s, x, y, f, w, lw) => { c.font = f; if (lw) { c.strokeStyle = out; c.lineWidth = lw; c.strokeText(s, x, y, w); } c.fillStyle = nc; c.fillText(s, x, y, w); };
  if (o.number) { txt(o.name.toUpperCase(), 768, 104, '700 30px "Barlow Condensed",Arial Narrow,sans-serif', 170, 0); txt(o.number, 768, 252, '700 162px "Barlow Condensed",Arial Narrow,sans-serif', 190, 7); }
  for (const x0 of [0, 256]) { const g = c.createLinearGradient(0, 470, 0, 590); g.addColorStop(0, 'rgba(0,0,0,.16)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x0 + 108, 460, 40, 130); }
  if (o.number) { c.fillStyle = k.shortsNum || inkOn(k.shorts); c.font = '700 46px "Barlow Condensed",Arial Narrow,sans-serif'; c.fillText(o.number, 176, 540); }
  // arms: sleeve area then forearm and hand
  c.fillStyle = skin; c.fillRect(0, 600, 260, 262);
  { const g = c.createLinearGradient(0, 600, 0, 860); g.addColorStop(0, 'rgba(0,0,0,.06)'); g.addColorStop(.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(120,30,10,.14)'); c.fillStyle = g; c.fillRect(0, 600, 260, 262); }
  if (o.longSleeve) { c.fillStyle = k.sleeve || k.a; c.fillRect(0, 600, 260, 172); c.fillStyle = k.trim; c.fillRect(0, 766, 260, 10); }
  if (o.gloves) { c.fillStyle = o.gloves; c.fillRect(0, 774, 260, 90); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 782, 260, 4); }
  if (o.armband) { c.fillStyle = '#ffd23f'; c.fillRect(0, 692, 260, 20); }
  // legs, socks
  c.fillStyle = skin; c.fillRect(256, 600, 130, 170); for (const [x, y, rx, ry, a] of [[321, 706, 26, 20, .16], [321, 690, 16, 9, .10], [321, 640, 40, 60, .05]]) { c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(120,34,16,${a})`); g.addColorStop(1, 'rgba(120,34,16,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
  // boots
  c.fillStyle = o.boots || '#f4f4f2'; c.fillRect(0, 864, 262, 160);
  c.fillStyle = inkOn(o.boots || '#f4f4f2'); c.globalAlpha = .85; c.beginPath(); c.moveTo(66, 948); c.quadraticCurveTo(120, 930, 146, 912); c.quadraticCurveTo(120, 944, 62, 956); c.fill(); c.globalAlpha = 1;
  c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 966, 262, 60); c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 5; i++) c.fillRect(128 + i * 9, 908 + i * 5, 5, 12);
  paintHead(c, o, skin, deep, lite, R, size);
  // eyes
  for (const [cx] of [[300]]) { c.fillStyle = '#efe9e2'; c.fillRect(256, 776, 90, 90); c.fillStyle = o.eye || '#4a2f1c'; c.beginPath(); c.arc(cx, 820, 12, 0, 7); c.fill(); c.fillStyle = '#0a0706'; c.beginPath(); c.arc(cx, 820, 5.6, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(cx + 4, 815, 2.4, 0, 7); c.fill(); c.fillStyle = 'rgba(30,10,5,.35)'; c.fillRect(256, 776, 90, 30); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.userData.sleeves = !!(art && k.raw); return t;
}
const HX = (az) => 520 + (az + Math.PI) / (2 * Math.PI) * 490, HY = (y) => 390 + (1.832 - y) * 900;
function paintHead(c, o, skin, deep, lite, R, size) {
  c.fillStyle = skin; c.fillRect(512, 384, 512, 312);
  const blob = (az, y, rx, ry, col) => { const X = HX(az), Y = HY(y); c.save(); c.translate(X, Y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
  blob(0, 1.62, 90, 40, 'rgba(60,20,10,.10)');
  for (const s of [-1, 1]) { blob(s * .62, 1.668, 30, 22, 'rgba(190,60,40,.16)'); blob(s * .34, 1.7075, 22, 11, 'rgba(50,15,10,.34)'); blob(s * 1.62, 1.70, 26, 32, 'rgba(170,50,40,.14)'); blob(s * .5, 1.66, 20, 9, 'rgba(255,235,215,.08)'); }
  blob(0, 1.674, 13, 26, 'rgba(200,70,50,.12)'); blob(0, 1.76, 60, 26, 'rgba(255,240,220,.10)');
  const hc = o.hairColor || '#1a120d', hz = o.hairStyle;
  // shaved sides and scalp shadow following the hairline
  const pts = [[0, 1.783], [.35, 1.782], [.75, 1.768], [1, 1.752], [1.25, 1.728], [1.5, 1.7], [1.72, 1.735], [1.95, 1.712], [2.3, 1.665], [3.14, 1.638]];
  const cap = (dy) => { c.beginPath(); c.moveTo(508, 384); c.lineTo(508, HY(1.638 + dy)); for (let i = pts.length - 1; i >= 0; i--) c.lineTo(HX(-pts[i][0]), HY(pts[i][1] + dy)); for (const p of pts) c.lineTo(HX(p[0]), HY(p[1] + dy)); c.lineTo(1028, HY(1.638 + dy)); c.lineTo(1028, 384); c.closePath(); };
  if (hz !== 'bald') for (let i = 0; i < 6; i++) { c.globalAlpha = hz === 'buzz' ? .30 : .24; c.fillStyle = hc; cap(.001 + i * .0016 - .002); c.fill(); } c.globalAlpha = 1;
  if (hz === 'buzz') { c.save(); cap(.002); c.clip(); c.drawImage(once('buzz', size, 512, 240, (c) => { const R = rnd(5); for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.05)'; c.fillRect(R() * 512, R() * 240, 1.6, 1.6); } }), 512, 384, 512, 240); c.restore(); }
  // brows
  c.lineCap = 'round';
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const t = i / 25, az = s * (.15 + t * .46), y = 1.7255 + Math.sin(t * 2.3) * .0052 - t * .002; c.strokeStyle = mix(hc, '#1a0f0a', .4); c.globalAlpha = .75; c.lineWidth = 2.4 * (1 - t * .55); c.beginPath(); c.moveTo(HX(az), HY(y) + 2.6 * (1 - t * .5)); c.lineTo(HX(az + s * .035), HY(y) - 2.4 * (1 - t * .6)); c.stroke(); } c.globalAlpha = 1;
  // lids and lashes
  for (const s of [-1, 1]) { c.strokeStyle = 'rgba(20,8,5,.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(HX(s * .17), HY(1.7045)); c.quadraticCurveTo(HX(s * .34), HY(1.7145), HX(s * .52), HY(1.7055)); c.stroke(); }
  // mouth
  c.fillStyle = mix(skin, '#8e2f2a', .42); c.beginPath(); c.moveTo(HX(-.27), HY(1.6325)); c.quadraticCurveTo(HX(-.08), HY(1.6425), HX(0), HY(1.6392)); c.quadraticCurveTo(HX(.08), HY(1.6425), HX(.27), HY(1.6325)); c.quadraticCurveTo(HX(.12), HY(1.6215), HX(0), HY(1.6215)); c.quadraticCurveTo(HX(-.12), HY(1.6215), HX(-.27), HY(1.6325)); c.fill();
  c.strokeStyle = mix(deep, '#200805', .55); c.lineWidth = 1.6; c.beginPath(); c.moveTo(HX(-.28), HY(1.6325)); c.quadraticCurveTo(HX(0), HY(1.6305), HX(.28), HY(1.6325)); c.stroke();
  // beard
  if (o.beard) {
    const X = 640, Y = 480, W = 256, H = 180, inB = (az, y) => { const a = Math.abs(az), up = a < .32 ? 1.649 : 1.628 + Math.min(1, (a - .32) / .9) * .062; return y < up && !(a < .29 && y > 1.6195 && y < 1.6435); };
    // two layers, a soft shadow and the stubble, each tinted with this player's own hair colour
    const soft = once('beard', size, W, H, (c) => { c.translate(-X, -Y); for (const [k, al] of [[2, .16], [1, .16], [0, .14]]) { c.globalAlpha = al * 1.6; for (let az = -1.4; az < 1.4; az += .02) for (let y = 1.565 + k * .004; y < 1.70; y += .002) if (inB(az, y + k * .002)) c.fillRect(HX(az), HY(y), 2, 2.4); } }), fine = once('stubble', size, W, H, (c) => { const R = rnd(9); c.translate(-X, -Y); c.globalAlpha = .34; for (let i = 0; i < 9000; i++) { const az = (R() - .5) * 2.9, y = 1.56 + R() * .11; if (inB(az, y)) c.fillRect(HX(az), HY(y), .9, 2.1); } });
    c.globalAlpha = Math.min(1, o.beard); for (const [m, col] of [[soft, mix(hc, skin, .25)], [fine, mix(hc, '#0c0705', .25)]]) { const t = once('tint', size, W, H, () => {}), g = t.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, t.width, t.height); g.restore(); c.drawImage(t, X, Y, W, H); }
    c.globalAlpha = 1;
  }
  // hair
  c.fillStyle = hc; c.fillRect(512, 696, 512, 328);
  const lock = R() * 3 | 0; c.drawImage(once('hair' + lock, size, 512, 328, (c) => { const R = rnd(31 + lock); for (let i = 0; i < 900; i++) { const x = R() * 512, y = R() * 280, l = 14 + R() * 40; c.strokeStyle = i % 3 ? `rgba(0,0,0,${.10 + R() * .22})` : `rgba(255,225,190,${.03 + R() * .10})`; c.lineWidth = 1 + R() * 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (R() - .5) * 8, y + l / 2, x + (R() - .5) * 14, y + l); c.stroke(); } }), 512, 696, 512, 328);
}

// ---------------------------------------------------------------- rig
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3();
function nl(Q, d, S, a, b, t) { // blended sample of one bone
  let x = S[a], y = S[a + 1], z = S[a + 2], w = S[a + 3], X = S[b], Y = S[b + 1], Z = S[b + 2], W = S[b + 3];
  if (x * X + y * Y + z * Z + w * W < 0) { X = -X; Y = -Y; Z = -Z; W = -W; }
  x += (X - x) * t; y += (Y - y) * t; z += (Z - z) * t; w += (W - w) * t; const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w);
  Q[d] = x * l; Q[d + 1] = y * l; Q[d + 2] = z * l; Q[d + 3] = w * l;
}
const LEGS = [];
const GAIT = ['walk', 'jog', 'run', 'sprint'], PACE = [1.4, 3.2, 5.2, 7.6];
export class Rig {
  constructor(opts) {
    this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; this.bones = [];
    for (let i = 0; i < NB; i++) { const b = new THREE.Bone(); b.name = DATA.bones[i]; const p = PARENT[i]; b.position.set(...REST[i]); if (p >= 0) { b.position.x -= REST[p][0]; b.position.y -= REST[p][1]; b.position.z -= REST[p][2]; this.bones[p].add(b); } else this.root.add(b); this.bones.push(b); }
    this.root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(this.bones);
    this.mat = new THREE.MeshStandardMaterial({ map: opts.map, vertexColors: true, roughness: .78, metalness: 0, side: THREE.DoubleSide }); if (opts.map && opts.map.userData.sleeves) { this.mat.defines = { ...this.mat.defines, SLEEVE: '' }; this.mat.onBeforeCompile = unroll; }
    this.meshes = {};
    for (const l of ['hi', 'lo']) { const m = new THREE.SkinnedMesh(playerGeometry(l, opts.hairStyle, opts.face || 0, opts.build ?? 1), this.mat); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.bind(this.skeleton, new THREE.Matrix4()); this.root.add(m); this.meshes[l] = m; }
    this.setLod('lo'); this.scale = (opts.scale || 1) * heightOf(opts.build ?? 1); this.root.scale.setScalar(this.scale);
    this.P = new Float32Array(NB * 4); this.T = new Float32Array(NB * 4); this.H = new Float32Array(3); this.TH = new Float32Array(3);
    this.from = null; this.phase = Math.random(); this.idleT = Math.random() * 3; this.act = null; this.fade = 0; this.loco = { v: 0 }; this.headYaw = 0; this.reset();
  }
  setLod(l) { this.lod = l; this.meshes.hi.visible = l === 'hi'; this.meshes.lo.visible = l === 'lo'; }
  reset() { this.act = null; this.hold = null; this.sw = undefined; this.steps = false; this.cross = 0; this.blend = 0; this.legYaw = 0; this.over = null; this.overW = 0; }
  sample(c, t, Q, H) { // t seconds
    let f = t / c.dur * (c.loop ? c.n - (c.speed || c.loop === 1 && c.name ? 0 : 1) : c.n - 1); let a, b, u;
    if (c.loop) { const n = c.speed ? c.n : c.n - 1; f = ((t / c.dur) % 1 + 1) % 1 * n; a = Math.floor(f); u = f - a; b = (a + 1) % c.n; a %= c.n; } else { f = Math.max(0, Math.min(c.n - 1.0001, f)); a = Math.floor(f); u = f - a; b = a + 1; }
    const A = a * NB * 4, B = b * NB * 4; for (let i = 0; i < NB * 4; i += 4) nl(Q, i, c.Q, A + i, B + i, u);
    for (let k = 0; k < 3; k++) H[k] = c.H[a * 3 + k] * (1 - u) + c.H[b * 3 + k] * u;
  }
  mixIn(Q2, H2, w, mask) { const Q = this.P; for (let b = 0; b < NB; b++) { const k = w * (mask ? mask[b] : 1); if (k <= 0) continue; const i = b * 4; let s = Q[i] * Q2[i] + Q[i + 1] * Q2[i + 1] + Q[i + 2] * Q2[i + 2] + Q[i + 3] * Q2[i + 3] < 0 ? -1 : 1; let l = 0; for (let j = 0; j < 4; j++) { Q[i + j] += (Q2[i + j] * s - Q[i + j]) * k; l += Q[i + j] ** 2; } l = 1 / Math.sqrt(l); for (let j = 0; j < 4; j++) Q[i + j] *= l; } if (H2 && !mask) for (let k = 0; k < 3; k++) this.H[k] += (H2[k] - this.H[k]) * w; }
  play(name, o = {}) { this.act = { c: ANIM[name], name, fresh: true, t: o.start || 0, rate: o.rate || 1, in: o.in ?? .09, out: o.out ?? .22, hold: o.hold || false, w: o.w ?? 1, mask: o.right ? RIGHT() : o.upper ? UPPER() : null, low: o.low }; this.actW = 0; }
  stop() { if (this.act) this.act.hold = false, this.act.t = Math.max(this.act.t, this.act.c.dur - this.act.out); }
  /** m: {speed, moveYaw relative to facing, stance, lean} */
  /** he starts to run: the moment of the stride in which the feet are closest to where they stand now */
  inStep(back, v) {
    const c = ANIM[v > PACE[1] ? GAIT[1] : GAIT[0]], N = 24; if (!c.feet) { const keep = this.bones.map((b) => b.quaternion.clone()), at = this.bones[0].position.clone(); c.feet = Array.from({ length: N }, (_, i) => { this.sample(c, i / N * c.dur, this.T, this.TH); for (let b = 0; b < NB; b++) this.bones[b].quaternion.set(this.T[b * 4], this.T[b * 4 + 1], this.T[b * 4 + 2], this.T[b * 4 + 3]); this.bones[0].position.set(REST[0][0] + this.TH[0], REST[0][1] + this.TH[1], REST[0][2]); return ankles(this, LEGS); }); this.bones.forEach((b, i) => b.quaternion.copy(keep[i])); this.bones[0].position.copy(at); }
    const now = ankles(this, LEGS); let best = 0, m = 1e9; for (let i = 0; i < N; i++) { const f = c.feet[i], e = Math.abs(f[2] - now[2]) + Math.abs(f[5] - now[5]) + 2 * (Math.abs(f[1] - now[1]) + Math.abs(f[4] - now[4])); if (e < m) { m = e; best = i; } } return best / N;
  }
  update(dt, m) {
    const A = ANIM, v = m.speed, still = m.stance || 'idle', low = still === 'gkset' || still === 'jockey', way = m.rel || 0, st = still[1] === '_' ? 0 : stepping(v, way, low); if (this.sw === undefined || still[1] === '_') this.sw = st; const was = this.steps; this.steps = st > (this.steps ? .3 : .7); if (was && !this.steps && this.stepped && v > .3) this.phase = this.inStep(Math.abs(way) > 2 ? -1 : 1, v); this.sw = Math.max(0, Math.min(1, this.sw + (this.steps ? dt : -dt) / .11)); const sw = this.sw; let rel = way, back = 1;
    if (Math.abs(rel) > 2.0) { rel = rel > 0 ? rel - Math.PI : rel + Math.PI; back = -1; }
    rel = Math.max(-1.4, Math.min(1.4, rel)); this.legYaw += (rel * Math.min(1, v) * (1 - sw) - this.legYaw) * Math.min(1, dt * 12);
    // locomotion: two neighbouring gaits share one phase
    const G = PACE;
    let i = 0; while (i < 2 && v > G[i + 1]) i++; const u = Math.max(0, Math.min(1, (v - G[i]) / (G[i + 1] - G[i])));
    const c0 = A[GAIT[i]], c1 = A[GAIT[i + 1]], stride = c0.speed * c0.dur * (1 - u) + c1.speed * c1.dur * u;
    const base = v < 1.4 ? Math.max(.55, v / 1.4) * (1 / c0.dur) * .95 : v / stride * (1 + Math.max(0, v - 5) * .03); this.phase = (this.phase + back * dt * base + 1) % 1;
    const now = this.act; if (now && now.fresh) { now.fresh = false; const hit = STRIDE[now.name.replace(/M$/, '')]; if (hit > now.t && !now.mask && v > 1.6 && back > 0) { const to = ((now.name.endsWith('M') ? .87 : .37) - base * (hit - now.t) / now.rate + 3) % 1, off = to - this.phase; if (Math.abs(off - Math.round(off)) > .05) { this.was = this.phase; this.cross = 1; this.phase = to; } } } // he adjusts his step, so that the other foot is under him when he strikes
    this.sample(c0, this.phase * c0.dur, this.P, this.H); this.sample(c1, this.phase * c1.dur, this.T, this.TH); this.mixIn(this.T, this.TH, u);
    if (this.cross > 0) { this.was = (this.was + back * dt * base + 1) % 1; const k = this.cross * this.cross * (3 - 2 * this.cross); this.sample(u > .5 ? c1 : c0, this.was * (u > .5 ? c1 : c0).dur, this.T, this.TH); this.mixIn(this.T, this.TH, k); this.cross -= dt / .1; }
    this.idleT += dt; const iw = Math.max(sw, 1 - Math.min(1, Math.max(0, (v - .15) / (still === 'idle' ? .9 : 1.6))));
    if (iw > 0) { this.sample(A[still], this.idleT, this.T, this.TH); this.mixIn(this.T, this.TH, iw); }
    if (still !== 'idle' && v < 4.5 && iw < 1) { this.sample(A[still], this.idleT, this.T, this.TH); this.mixIn(this.T, null, .7 * (1 - iw), UPPER()); this.H[1] -= .05 * (1 - iw); }
    if (m.over && (m.over === this.over || this.overW <= 0)) { this.over = m.over; this.overW = Math.min(1, this.overW + dt * 6); } else this.overW = Math.max(0, this.overW - dt * 6);
    if (this.overW > 0 && this.over) { this.sample(A[this.over], this.idleT, this.T, this.TH); this.mixIn(this.T, null, this.overW, this.over === 'fend' ? ARM().L : this.over === 'fendM' ? ARM().R : UPPER()); }
    const a = this.act, lie = !!a && !a.mask && LIE.test(a.name); let aw = 0, al = 0; // al: how far the legs belong to what he is acting out
    if (a) {
      a.t += dt * a.rate; const D = a.c.dur; let w = Math.min(1, a.t / a.rate / a.in);
      if (!a.hold) { if (a.t > D - a.out) w = Math.min(w, Math.max(0, (D - a.t) / a.out)); if (a.t >= D) this.act = null; } else if (!a.c.loop) a.t = Math.min(a.t, D);
      aw = w * w * (3 - 2 * w) * a.w; this.sample(a.c, a.t, this.T, this.TH); const hit = STRIDE[a.name.replace(/M$/, '')];
      if (a.mask) { this.mixIn(this.T, null, aw, a.mask); aw *= .3; }
      else if (lie || a.c.made && hit === undefined) { this.mixIn(this.T, this.TH, aw); al = aw; if (a.c === A.kneeslide) { const k = Math.min(1, Math.max(0, (a.t - .12) / .25), Math.max(0, (D - .1 - a.t) / .35)); this.sample(A.fist, .38, this.T, this.TH); this.mixIn(this.T, null, aw * k, ARM().L); this.mixIn(this.T, null, aw * k, ARM().R); } } // on his knees with a fist in the air, not with both arms spread
      else { // standing up: on the move the legs go on running. Kicks and first touches: one leg strikes, the other carries him, then both are back in step
        const U = UPPER(), M = this.lm || (this.lm = new Float32Array(NB)), over = Math.max(0, Math.min(1, (v - 1) / 2.2)), after = hit ? Math.max(0, Math.min(1, (a.t - hit) / .13)) : 1, go = Math.max(0, Math.min(1, (v - .25) / .9)), k = hit === undefined ? 1 - go * go * (3 - 2 * go) : 1 - over * (hit ? after : .72), s = hit === undefined ? k : 1 - over * (.8 + .2 * after), other = a.name.endsWith('M') ? SIDE().R : SIDE().L;
        for (let b = 0; b < NB; b++) M[b] = U[b] ? hit === undefined ? 1 : 1 - over * (hit ? after * .5 : .2) : other[b] ? s : k; this.mixIn(this.T, null, aw, M); for (let q = 0; q < 3; q++) this.H[q] += (this.TH[q] - this.H[q]) * aw * k; al = aw * k; if (hit !== undefined) aw = al;
      }
      if (a.low !== undefined && a.c === A.diveHigh) { this.sample(A.diveLow, a.t, this.T, this.TH); this.mixIn(this.T, this.TH, a.low * aw); }
      if (a.low !== undefined && a.c === A.diveHighM) { this.sample(A.diveLowM, a.t, this.T, this.TH); this.mixIn(this.T, this.TH, a.low * aw); }
    }
    const lw = this.legYaw * (1 - al), B = this.bones, P = this.P;
    for (let b = 0; b < NB; b++) B[b].quaternion.set(P[b * 4], P[b * 4 + 1], P[b * 4 + 2], P[b * 4 + 3]);
    if (Math.abs(lw) > .01) { _q.setFromAxisAngle(_v.set(0, 1, 0), lw); B[0].quaternion.premultiply(_q); _q.setFromAxisAngle(_v, -lw * .5); B[1].quaternion.premultiply(_q); B[2].quaternion.premultiply(_q); }
    if (m.look !== undefined) { const L = Math.max(-1.0, Math.min(1.0, m.look)) * (1 - aw * .8); this.headYaw += (L - this.headYaw) * Math.min(1, dt * 7); _q.setFromAxisAngle(_v.set(0, 1, 0), this.headYaw * .5); B[3].quaternion.premultiply(_q); B[4].quaternion.premultiply(_q); }
    const r = REST[0]; B[0].position.set(r[0] + this.H[0], r[1] + this.H[1], r[2] + this.H[2] * (still[1] === '_' ? 1 : al));
    // slow feet are planted one at a time; anything acted out with the legs has them to itself
    const act = this.act, on = sw * (act && !act.mask && (lie || act.c.made || STRIDE[act.name.replace(/M$/, '')] !== undefined) ? 1 - Math.min(1, al * 1.5) : 1); let dx = 0, dz = 0, da = 0, jump = !this.at; const k = 1 / (this.scale || 1); if (m.x !== undefined) { const p = this.at || (this.at = { x: m.x, z: m.z, a: m.yaw }), gx = m.x - p.x, gz = m.z - p.z, c = Math.cos(p.a), s = Math.sin(p.a); jump = jump || Math.abs(gx) + Math.abs(gz) > 1.2; dx = (gx * c - gz * s) * k; dz = (gx * s + gz * c) * k; da = m.yaw - p.a; da -= 2 * Math.PI * Math.round(da / (2 * Math.PI)); p.x = m.x; p.z = m.z; p.a = m.yaw; if (jump) dx = dz = da = 0; /* set down somewhere else, as after a cut: his feet come with him, or a leg would reach back for the old spot */ } else { jump = false; dx = Math.sin(way) * v * dt * k; dz = Math.cos(way) * v * dt * k; }
    if (on > .02) { if (jump || !this.stepped) this.feet = null; this.stepped = true; if (v > .3) B[0].position.y -= Math.min(.035, v * .025) * on; plant(this, LEGS, dt, dx, dz, da, Math.sin(way) * v * k, Math.cos(way) * v * k, on); } else this.stepped = false;
    if (lie || jump || still[1] === '_') this.hold = null; else if (on < .98) grip(this, LEGS, dt, dx, dz, da, (m.y || 0) * k, 1 - on); // and at a run a boot on the grass stays there
  }
  /** copy bone pose for replays: root(6) + hips(3) + quats */
  write(buf, o) { const r = this.root; buf[o++] = r.position.x; buf[o++] = r.position.y; buf[o++] = r.position.z; buf[o++] = r.rotation.y; buf[o++] = r.rotation.z; buf[o++] = r.rotation.x; const h = this.bones[0].position; buf[o++] = h.x; buf[o++] = h.y; buf[o++] = h.z; for (const b of this.bones) { const q = b.quaternion; buf[o++] = q.x; buf[o++] = q.y; buf[o++] = q.z; buf[o++] = q.w; } }
  read(b0, a, b1, b, t) { const L = (i) => b0[a + i] + (b1[b + i] - b0[a + i]) * t, r = this.root; let dy = b1[b + 3] - b0[a + 3]; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.position.set(L(0), L(1), L(2)); r.rotation.set(L(5), b0[a + 3] + dy * t, L(4)); this.bones[0].position.set(L(6), L(7), L(8)); for (let i = 0; i < NB; i++) { const p = a + 9 + i * 4, q = b + 9 + i * 4; _q.set(b0[p], b0[p + 1], b0[p + 2], b0[p + 3]); _q2.set(b1[q], b1[q + 1], b1[q + 2], b1[q + 3]); this.bones[i].quaternion.copy(_q).slerp(_q2, t); } }
  static get stride() { return 9 + NB * 4; }
  dispose() { this.mat.map && this.mat.map.dispose(); retire(this.mat); this.skeleton.dispose(); }
}
/** clips that can be played on the run -> moment of contact in seconds (0: just a cushioned touch) */
const STRIDE = { shoot: .4, pass: .3, lob: .4, tackle: .13, trap: 0, chest: 0, thigh: 0, ...HIT };
/** the whole man is in it: on the floor, or off it */
const LIE = /^(slide|dive|fall|kneeslide|header)/;
let _sd; const SIDE = () => _sd || (_sd = Object.fromEntries(['L', 'R'].map((s) => [s, DATA.bones.map((b) => new RegExp('^(thigh|shin|foot|toe)' + s).test(b) ? 1 : 0)])));
let _am; const ARM = () => _am || (_am = Object.fromEntries(['L', 'R'].map((s) => [s, DATA.bones.map((b) => new RegExp('^(clav|arm|fore|hand)' + s).test(b) ? 1 : b === 'chest' ? .15 : 0)])));
let _rt; const RIGHT = () => _rt || (_rt = DATA.bones.map((b) => /^(clav|arm|fore|hand)R/.test(b) ? 1 : b === 'chest' ? .45 : b === 'spine' ? .3 : b === 'neck' || b === 'head' ? .5 : 0));
let _up; const UPPER = () => _up || (_up = DATA.bones.map((b) => /^(clav|arm|fore|hand)/.test(b) ? 1 : b === 'chest' ? .7 : b === 'spine' ? .5 : b === 'neck' ? .4 : 0));
