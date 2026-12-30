// Vector artwork drawn beforehand: club crests, kit sheets for the 3D players and flat shirts for menus.
// Crests load at start; a club's three kits load the first time the club steps on screen.
import { ALL } from './teams.js';
import { bgUrl, markUrl } from './comps.js';
const V = ['home', 'away', 'gk'], CLUBS = ['own', ...ALL.map((t) => t.id)], crest = {}, kit = {}, busy = {};
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
export const crestUrl = (id) => `assets/crests/${id}.svg`, shirtUrl = (img) => `assets/shirts/${img}.svg`;
export const crestImg = (id) => crest[id], kitImg = (id) => kit[id];
export const putKit = (k, i) => { kit[k] = i; };
export const hasKits = (ids) => ids.every((c) => V.every((v) => kit[c + '-' + v]));
/** Resolves when all kits of these clubs are ready to paint; a missing file leaves a plain shirt instead of stopping the match. */
export const kits = (ids) => Promise.all(ids.map((c) => busy[c] || (busy[c] = Promise.all(V.map((v) => load(`assets/kits/${c}-${v}.svg`).then((i) => { kit[c + '-' + v] = i; }, () => { delete busy[c]; }))))));
export function loadArt(tick, first = []) { const one = (c) => load(crestUrl(c)).then((i) => { crest[c] = i; tick && tick(); }); return Promise.all([...CLUBS.map(one), kits(first).then(() => tick && tick())]); }
export const ART_COUNT = CLUBS.length + 1;
const brand = {};
/** poster and mark of a competition; `then` runs once both can be painted */
export function compArt(id, then) { const q = brand[id] || (brand[id] = {}); if (!q.job) q.job = Promise.all([load(bgUrl(id)), load(markUrl(id))]).then(([bg, mark]) => { q.bg = bg; q.mark = mark; }, () => {}); if (then) q.job.then(then); return q; }
/** Draw a crest centred on x, y inside a square of size s. */
export function drawCrest(c, id, x, y, s) { const i = crest[id]; if (i) c.drawImage(i, x - s / 2, y - s / 2, s, s); }
