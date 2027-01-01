// Which shirts two sides wear: told apart by themselves, or as the player chose. No DOM, no 3D.
import { shirt } from './teams.js';
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return (r * .3 + g * .59 + b * .11) / 255; };
export const cdist = (a, b) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
const stripe = (x, y) => shirt(x) !== x.a && cdist(x.b, y.a) < 70 ? 110 : 0; // white against green and white hoops
/** how easily two shirts are told apart; under 150 they are mixed up at a glance */
export const apart = (h, k) => cdist(shirt(h), shirt(k)) + 220 * Math.abs(lum(shirt(h)) - lum(shirt(k))) - stripe(h, k) - stripe(k, h);
/** the visitors change when the shirts look alike; the home side only when that is still not enough */
export function pickKits(h, a) { const two = (x) => { const s = apart(x, a.home); return s > 230 || s >= apart(x, a.away) ? a.home : a.away; }, k = two(h.home); if (apart(h.home, k) >= 150) return [h.home, k]; const q = two(h.away); return apart(h.away, q) > apart(h.home, k) + 40 ? [h.away, q] : [h.home, k]; }
/** T: both sides, home: which of them is at home, want: 'home', 'away' or null for each. The side that did not choose makes way */
export function wear(T, home, want = [null, null]) {
  const auto = home ? pickKits(T[1], T[0]).reverse() : pickKits(T[0], T[1]); if (!want[0] && !want[1]) return auto; const out = want.map((w, i) => w ? T[i][w] : null);
  out.forEach((k, i) => { if (k) return; const o = out[1 - i], t = T[i], h = apart(o, t.home); out[i] = h > 230 || h >= apart(o, t.away) ? t.home : t.away; }); return out;
}

// ---- the referees: eight shirts, and the one that looks like nobody else on the pitch
/** how different two colours look to the eye (distance in OKLab): .1 is a shade, .3 is another colour */
const eye = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
export const unlike = (a, b) => { const A = eye(a), B = eye(b); return Math.hypot((A[0] - B[0]) * .8, (A[1] - B[1]) * 1.5, (A[2] - B[2]) * 1.5); };
export const REFS = [['Đen', '#17191d', '#ffe14a'], ['Vàng', '#f6ea2a', '#17191d'], ['Xanh da trời', '#3aaeea', '#17191d'], ['Đỏ', '#dd2b38', '#17191d'], ['Hồng', '#f4559d', '#17191d'], ['Cam', '#ff7a1a', '#17191d'], ['Tím', '#7d4fd6', '#ffffff'], ['Ngọc', '#1fc9b0', '#17191d']];
/** how far a referee's shirt is from the nearest thing it could be taken for. Keepers count a little less, they stay at home */
export const clear = (c, kits, keepers = []) => Math.min(...kits.map((k) => Math.min(unlike(c, shirt(k)), unlike(c, k.a) * 1.1, k.b && k.pattern && k.pattern !== 'solid' ? unlike(c, k.b) * 1.35 : 9)), ...keepers.filter(Boolean).map((k) => unlike(c, k.a) * 1.25));
/** seed: any number that belongs to the fixture. Every shirt that is clearly different may be worn, so the officials do not turn up in the same one each time */
export function pickRef(kits, keepers, seed = 0) {
  const L = REFS.map((r) => [r, clear(r[1], kits, keepers)]).sort((x, y) => y[1] - x[1]), ok = L.filter((x) => x[1] >= Math.min(.34, L[0][1] * .86)), [name, a, trim] = ok[seed % ok.length][0];
  return { name, a, b: a === '#17191d' ? '#2b2f36' : '#17191d', trim, ref: true, band: a === '#17191d' ? trim : a, pattern: 'solid', shorts: '#17191d', socks: '#17191d' };
}
