// Vector artwork drawn beforehand: club crests, kit sheets for the 3D players and flat shirts for menus.
// Crests load at start; a club's three kits load the first time the club steps on screen.
import { ALL, teamById } from './teams.js';
import { bgUrl, markUrl } from './comps.js';
import { crestSvg, kitSvg, shirtSvg } from './heraldry.js';
import { flag } from './cards.js';
const V = ['home', 'away', 'gk'], CLUBS = ['own', ...ALL.filter((t) => !t.em).map((t) => t.id)], crest = {}, kit = {}, busy = {};
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
// sides from the tables have no picture files: theirs are drawn in code the first time they are asked for
const made = {}, blob = (key, svg) => made[key] || (made[key] = URL.createObjectURL(new Blob([svg()], { type: 'image/svg+xml' }))), drawn = (id) => { const t = teamById(id); return t && t.em ? t : null; };
/** pictures that came as files (final.js) */
const pic = (id, k) => { const t = teamById(id); return t && t.pic && t.pic[k] ? 'assets/final/' + t.pic[k] : ''; };
export const crestUrl = (id) => { const p = pic(id, 'crest'); if (p) return p; const t = drawn(id); return t ? blob('c' + id, () => crestSvg(t)) : `assets/crests/${id}.svg`; };
export const shirtUrl = (img) => { const [id, v] = img.split('-'), p = pic(id, v); if (p) return p + '-shirt.webp'; const t = drawn(id); return t ? blob('s' + img, () => shirtSvg(t, v)) : `assets/shirts/${img}.svg`; };
const kitUrl = (c, v) => { const p = pic(c, v); if (p) return p + '.webp'; const t = drawn(c); return t ? blob('k' + c + v, () => kitSvg(t, v)) : `assets/kits/${c}-${v}.svg`; };
const badge = {}, wantCrest = (id) => badge[id] || (badge[id] = load(crestUrl(id)).then((i) => { crest[id] = i; }, () => { delete badge[id]; }));
export const crestImg = (id) => { if (!crest[id] && drawn(id)) wantCrest(id); return crest[id]; }, kitImg = (id) => kit[id];
export const putKit = (k, i) => { kit[k] = i; };
export const hasKits = (ids) => ids.every((c) => V.every((v) => kit[c + '-' + v]));
/** Resolves when all kits of these clubs are ready to paint; a missing file leaves a plain shirt instead of stopping the match. */
export const kits = (ids) => Promise.all(ids.map((c) => busy[c] || (busy[c] = Promise.all([wantCrest(c), ...V.map((v) => load(kitUrl(c, v)).then((i) => { kit[c + '-' + v] = i; }, () => { delete busy[c]; }))]))));
export function loadArt(tick, first = []) { const one = (c) => wantCrest(c).then(() => tick && tick()); return Promise.all([...CLUBS.map(one), kits(first).then(() => tick && tick())]); }
export const ART_COUNT = CLUBS.length + 1;
const cloth = {};
export const flagUrl = (n) => blob('f' + n, () => flag(n).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" ')), flagImg = (n) => cloth[n];
/** resolves when these flags can be painted */
export const flags = (L) => Promise.all(L.map((n) => cloth[n] || load(flagUrl(n)).then((i) => { cloth[n] = i; }, () => {})));
const brand = {};
/** poster and mark of a competition; `then` runs once both can be painted */
export function compArt(id, then) { const q = brand[id] || (brand[id] = {}); if (!q.job) q.job = Promise.all([load(bgUrl(id)), load(markUrl(id))]).then(([bg, mark]) => { q.bg = bg; q.mark = mark; }, () => {}); if (then) q.job.then(then); return q; }
/** Draw a crest centred on x, y inside a square of size s. */
export function drawCrest(c, id, x, y, s) { const i = crestImg(id); if (i) c.drawImage(i, x - s / 2, y - s / 2, s, s); }
