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
