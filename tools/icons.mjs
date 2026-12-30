// The game's own mark: a leaning "90" whose zero is a ball panel. Writes the SVG sources in public/icons.
// The PNG and ICO files next to them were rendered from these; render them again after changing the drawing (see README).
import { mkdirSync, writeFileSync } from 'node:fs';
const INK = '#0b0f16', LIME = '#c9f73f', out = new URL('../public/icons/', import.meta.url), f1 = (v) => +v.toFixed(1);
const pent = (cx, cy, r) => Array.from({ length: 5 }, (_, i) => { const a = (i * 72 - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }), poly = (L) => 'M' + L.map((p) => p.map(f1).join(' ')).join('L') + 'Z';
const NINE = 'M46 0H166L184 18V176L120 240H14V184H98L124 158V150H18L0 132V46ZM78 54L60 72V98H124V54Z', ZERO = 'M46 0H166L184 18V194L138 240H18L0 222V46Z', SEAMS = pent(92, 120, 50).map(([x, y]) => `M${f1(x)} ${f1(y)}L${f1(92 + (x - 92) * 4)} ${f1(120 + (y - 120) * 4)}`).join('');
/** 433 wide and 240 high once it leans; its left foot stands at x = 0 */
export function mark({ ink = INK, plain = false } = {}) {
  const zero = plain ? `<path fill="#fff" fill-rule="evenodd" d="${ZERO}${poly(pent(92, 122, 56))}"/>` : `<clipPath id="z"><path d="${ZERO}"/></clipPath><path fill="#fff" d="${ZERO}"/><path clip-path="url(#z)" d="${SEAMS}" stroke="${ink}" stroke-width="9"/><path fill="${ink}" d="${poly(pent(92, 120, 59))}"/><path fill="${LIME}" d="${poly(pent(92, 120, 49))}"/>`;
  return `<g transform="translate(51 0) skewX(-12)"><path fill="#fff" fill-rule="evenodd" d="${NINE}"/><g transform="translate(198 0)">${zero}</g></g>`;
}
const svg = (w, h, x) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${x}</svg>\n`, put = (s, y, m) => `<g transform="translate(${f1((512 - 433 * s) / 2)} ${y}) scale(${s})">${m}</g>`;
const field = `<path d="M0 0H512V512H0Z" fill="${INK}"/><path d="M109 0H211L102 512H0ZM313 0H415L306 512H204ZM517 0H512V24L408 512H510L512 503V0Z" fill="#fff" opacity=".035"/><path d="M0 512V449L512 340V512Z" fill="${LIME}"/>`;
export const FILES = {
  'icon.svg': svg(512, 512, field + put(.98, 92, mark())),                                   // home screen: the system rounds the corners
  'maskable.svg': svg(512, 512, field + put(.74, 136, mark())),                                // Android may cut a circle out of it
  'favicon.svg': svg(512, 512, `<rect width="512" height="512" rx="96" fill="${INK}"/>` + put(1.1, 92, mark({ plain: true })) + `<path d="M62 396H456L436 452H50Z" fill="${LIME}"/>`), // tabs: few, thick shapes
  'mark.svg': svg(433, 240, mark()),
};
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) { mkdirSync(out, { recursive: true }); for (const k in FILES) writeFileSync(new URL(k, out), FILES[k]); console.log('public/icons:', Object.keys(FILES).join(' ')); }
