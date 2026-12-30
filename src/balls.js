// The match balls: one for every competition, a few of our own, and how each is painted. No DOM needed for the colours.
import { COMPS } from './comps.js';
/** colour of a point on the ball. style: [panel shape, three colours, ground colour] -> (p, lo) => [r, g, b]; p on the unit sphere, lo its longitude */
export function painter([kind, A, B, C, D = '#fbfbf8']) {
  const ph = (1 + Math.sqrt(5)) / 2, V = []; for (const a of [-1, 1]) for (const b of [-ph, ph]) V.push([0, a, b], [a, b, 0], [b, 0, a]); const N = V.map((v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }), T = N.map((n) => { const u = Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0], d = n[0] * u[0] + n[1] * u[1] + n[2] * u[2], t = u.map((x, i) => x - n[i] * d), l = Math.hypot(...t), a = t.map((x) => x / l); return [a, [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]]; });
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), a = rgb(A), b = rgb(B), c = rgb(C), w = rgb(D);
  return (p, lo) => { let k = 0, m = -1, m2 = -1; for (let i = 0; i < 12; i++) { const d = p[0] * N[i][0] + p[1] * N[i][1] + p[2] * N[i][2]; if (d > m) { m2 = m; m = d; k = i; } else if (d > m2) m2 = d; }
    const r = Math.acos(Math.min(1, m)), t = T[k], an = Math.atan2(p[0] * t[0][0] + p[1] * t[0][1] + p[2] * t[0][2], p[0] * t[1][0] + p[1] * t[1][1] + p[2] * t[1][2]), seam = m - m2; let q = w;
    if (kind === 'star') { const s = .22 + .17 * (1 - Math.abs(((an / (Math.PI * 2) * 5 + 10) % 1) * 2 - 1)) ** 1.3 * 1.3; q = r < s ? (r < s * .55 ? b : a) : r < s + .035 ? c : w; }
    else if (kind === 'peak') { const s = .40 - .20 * Math.abs(((an / (Math.PI * 2) * 3 + 9) % 1) * 2 - 1); q = r < s ? (k % 2 ? a : b) : r < s + .05 ? c : r < s + .09 ? (k % 2 ? b : a) : w; }
    else if (kind === 'bolt') { const u = r * Math.cos(an), v = r * Math.sin(an), z = Math.abs(u - (v > 0 ? .10 : -.10)) < .13 - Math.abs(v) * .22; q = z ? a : r < .40 && r > .35 ? b : w; }
    else if (kind === 'petal') { const s = .26 + .11 * Math.cos(an * 6); q = r < .10 ? b : r < s ? a : r < s + .03 ? b : w; if (q === w && seam < .02) q = c; }
    else if (kind === 'swirl') { const s = Math.sin(an * 3 + r * 13); q = r < .43 && s > .15 ? (r < .22 ? b : a) : r < .43 && s < -.72 ? c : w; }
    else if (kind === 'half') { const u = Math.sin(an + r * 1.5); q = r < .36 ? (u > 0 ? a : b) : w; if (r < .15) q = u > 0 ? b : a; }
    else if (kind === 'ray') { const s = Math.cos(an * 8); q = r < .17 ? c : r < .40 && s > .1 + r ? a : w; if (q === w && seam < .045) q = b; }
    else if (kind === 'trio') { const s = 1 + .22 * Math.cos(an * 3); q = r < .13 * s ? w : r < .27 * s ? (k % 2 ? b : c) : r < .37 * s ? (k % 2 ? c : a) : w; }
    else if (kind === 'panel') { q = r < .30 ? a : r < .315 ? b : w; if (q === w && seam < .016) q = c; }
    else { const s = Math.sin(p[1] * 7 + Math.sin(lo * 3) * 1.5), e = Math.cos(lo * 2 + p[1] * 3); q = Math.abs(s) < .24 ? b : Math.abs(e) < .15 ? c : s > .82 ? a : w; }
    if (seam < .008) q = [q[0] * .72, q[1] * .72, q[2] * .72]; return q; };
}
/** balls that belong to no competition; no style: the everyday ball, painted in stadium.js */
const FREE = { classic: ['Chín Mươi', null], retro: ['Cổ điển', ['panel', '#17191d', '#17191d', '#c9ccd2']], snow: ['Mùa đông', ['peak', '#1b2a6b', '#17191d', '#ffffff', '#ff7a1a']], neon: ['Đêm hội', ['swirl', '#17191d', '#7d2cf0', '#ffffff', '#e4f23a']] };
export const BALLS = ['classic', 'retro', 'snow', 'neon', ...Object.keys(COMPS)];
export const ballName = (id) => FREE[id] ? FREE[id][0] : COMPS[id] ? COMPS[id].word : '';
/** what the match paints: null is the everyday ball */
export const ballStyle = (id) => FREE[id] ? FREE[id][1] : COMPS[id] ? COMPS[id].ball : null;
const pics = {};
/** a picture of the ball for menus, lit from the upper left */
export function ballUrl(id, n = 176) {
  const key = id + n; if (pics[key]) return pics[key]; const st = ballStyle(id) || ['trio', '#ff4a2b', '#2d63ff', '#1c2230'], at = painter(st), cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), im = g.createImageData(n, n), D = im.data, R = n / 2 - 1, ca = Math.cos(.5), sa = Math.sin(.5), cb = Math.cos(-.38), sb = Math.sin(-.38);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + .5 - n / 2) / R, v = (n / 2 - y - .5) / R, d = u * u + v * v; if (d > 1.03) continue; const w = Math.sqrt(Math.max(0, 1 - d)), y1 = v * cb - w * sb, z1 = v * sb + w * cb, p = [u * ca + z1 * sa, y1, z1 * ca - u * sa], c = at(p, Math.atan2(p[0], p[2])), L = Math.max(0, u * -.45 + v * .62 + w * .64), k = .34 + .74 * L, h = 255 * .5 * Math.max(0, L) ** 26, i = (y * n + x) * 4; for (let q = 0; q < 3; q++) D[i + q] = Math.min(255, c[q] * k + h); D[i + 3] = 255 * Math.min(1, Math.max(0, (1 - Math.sqrt(d)) * R + .5)); }
  g.putImageData(im, 0, 0); return pics[key] = cv.toDataURL('image/png');
}
