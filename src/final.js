// The private test final: two real clubs from files that stay out of the repository (public/assets/final). Without that folder nothing here
// happens and Kick Off is the ordinary one. The pictures and both recordings were supplied; everything drawn round them is the game's own.
import { LOOKS, enlist } from './teams.js';
import { COMPS, loadFace } from './comps.js';
import { compArt } from './art.js';
import { PACKS } from './packs.js';

export const DIR = 'assets/final/';
const BOOTS = LOOKS.boots;
/** joins the competitions only in a test copy, and no list offers it: Kick Off alone leads to it. */
const NIGHT = { name: 'UEFA Champions League', word: 'UEFA Champions League', kind: 'Chung kết', about: 'Bản thử nội bộ', prize: 'Cúp vô địch', format: 'cup', c: ['#0b1145', '#3fd0ff', '#ffffff', '#3423b4'], face: ['Manrope', 800], size: .9, ball: ['trio', '#1b2a8f', '#3fd0ff', '#7b3ff2'], slogans: ['UEFA CHAMPIONS LEAGUE', 'ĐÊM CHUNG KẾT', 'REAL MADRID – FC BARCELONA'], pool: () => [], field: () => [], night: 1, cup: ['bigears', '#e6ebf2', '#aab4c2'], ribbons: [['#f6f6f8', '#2b3c94', '#f6f6f8'], ['#1c49b8', '#b3162b', '#1c49b8']], mark: 'assets/final/mark.png' };
export const Final = {
  on: false, teams: null,
  /** a missing file comes back as a page of the site or as an error: both mean there is no final here */
  async load() {
    try {
      const r = await fetch(DIR + 'teams.json'); if (!r.ok) return; const { teams } = await r.json();
      for (const [n, t] of teams.entries()) {
        for (const [i, p] of [...t.squad, ...t.bench].entries()) Object.assign(p, { skin: LOOKS.skin[p.skin], hairColor: LOOKS.hair[p.hair], seed: 9000 + n * 100 + i, boots: BOOTS[(i * 5 + n) % BOOTS.length], longSleeve: p.pos === 'GK', armband: p.number === t.cap });
        Object.assign(t, { div: 2, lg: 'esp', nat: undefined, arena: '', ground: 'arch', ovr: Math.round((t.atk + t.mid + t.def) / 3), stars: 5 }); enlist(t);
      }
      this.teams = teams; this.on = true; COMPS.ucl = NIGHT; PACKS.ucl = { title: 'panel', sheet: 'pitch', wipe: 'split', tune: 'hymn', gate: 'arch', dim: 1 }; loadFace('ucl'); compArt('ucl');
    } catch { /* not a test copy */ }
  },
  fixture() { return { src: this.teams, home: 0, comp: 'ucl', stage: 'Chung kết', title: 'Chung kết', sub: 'Real Madrid gặp FC Barcelona', final: true, knockout: true, ground: 'arch', time: 'night', kick: 1 }; },
};
