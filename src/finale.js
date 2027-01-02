// The opening of the test final, timed by its two recordings: the entrance music from the call for the players until they stand in line, seen from
// five places, then the anthem while one camera goes along everybody: the away side, the referees, the home side.
import { Intro } from './intro.js';
import { Music } from './music.js';
import { DIR } from './final.js';
import { COMPS } from './comps.js';

const lerp = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => v < a ? a : v > b ? b : v, ease = (t) => t * t * (3 - 2 * t), esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const LINE = 13, GAP = .82, PACE = 1.35, GATE = 31.2, BEND = 20.5, FILE = 1.05;
const IN = DIR + 'entrance.mp3', HYMN = DIR + 'anthem.mp3';
const CALL = 7, WALK = 28.5, SING = 40.2, FROM = .5; /* the anthem can be heard from .6 s to 40.5 s of its file */
/** where the walk is cut: seconds from its start */
const CUTS = [5.5, 11, 16, 21.5];

export class Finale extends Intro {
  tunes() { Music.load(IN); Music.load(HYMN); }
  /** seconds the commentators have before the anthem */
  get room() { return CALL + WALK - 3; }
  full() { return [this.call(), this.walk(WALK), this.lines(SING), this.sheet(1, 4.1), this.sheet(0, 4.1), this.cup(3), this.kick(2.4)]; }
  call() { const q = this.title(CALL); return { ...q, sync: 0, on: () => { this.hide(); this.card(this.titleCard()); this.crowd = .9; Music.file(IN, 0, this.o.level > 1 ? CALL + WALK - .6 : CALL, .95); } }; }
  title(d) { const q = super.title(d); return this.o.level > 1 ? q : { ...q, on: () => { this.hide(); this.card(this.titleCard()); Music.file(IN, 0, d + 1, .95); } }; }

  // ---- out of the tunnel in two files, past the cup, each to his own place, then round to face the stand
  /** the way of one man: x and z after d metres, and how long it is */
  way(x0, x1, z0) { const a = z0 - BEND, b = Math.hypot(x1 - x0, BEND - LINE), at = (d) => d <= 0 ? [x0, z0 - d] : d < a ? [x0, z0 - d] : d < a + b ? [lerp(x0, x1, (d - a) / b), lerp(BEND, LINE, (d - a) / b)] : [x1, LINE]; return { at, len: a + b }; }
  step(r, W, t, dt, n) {
    const d = t * PACE, left = W.len - d, [x, z] = W.at(d), look = Math.sin(t * .7 + n * 1.7) * .3; if (left > 0) { const [ax, az] = W.at(Math.max(0, d - .45)), [bx, bz] = W.at(Math.min(W.len, d + .45)); this.put(r, x, z, Math.atan2(bx - ax, bz - az), PACE * cl(left / .5, .35, 1), dt, 'idle', look); r.turn = r.root.rotation.y; }
    else { const k = ease(cl(-left / PACE / .9, 0, 1)), y = r.turn === undefined ? Math.PI : r.turn; this.put(r, x, z, y * (1 - k), k < 1 ? .5 : 0, dt, 'h_stand', look * k); }
    r.out = z > 41;
  }
  walk(d) {
    const me = this, ref = [[0, 0, GATE], [-.75, -.8, GATE + .9], [.75, .8, GATE + .9]].map((q) => this.way(...q)), men = this.row.map((L, i) => { const s = i ? 1 : -1; return L.map((q, n) => this.way(s * FILE, s * (1.75 + n * GAP), GATE + 2.2 + n * 1.2)); });
    return { d, tag: 'walk', sync: CALL, get near() { return me.st < CUTS[1] || (me.st > CUTS[2] && me.st < CUTS[3]); },
      on: () => { this.hide(); this.crowd = 1.05; this.card(this.strap('Đội trưởng', this.row.map((L) => L[0].p.info.name))); this.v.confetti(1, this.kit.map((k) => k.a)); },
      pose: (dt, u, t) => { ref.forEach((W, i) => this.step(this.ref(i), W, t, dt, i)); this.row.forEach((L, i) => L.forEach((q, n) => this.step(q.r, men[i][n], t, dt, n + i * 3))); if (t > CUTS[1] && !this.bare) { this.bare = 1; this.card(''); } },
      cam: (u, t) => {
        const head = GATE - t * PACE, k = (a, b) => cl((t - a) / (b - a), 0, 1);
        if (t < CUTS[0]) { const q = k(0, CUTS[0]); return [[lerp(3.7, 3.2, q), lerp(.8, 1.15, q), lerp(24.2, 22.6, q)], [lerp(.1, .5, q), 1.5, lerp(33, 29, q)], 41]; }
        if (t < CUTS[1]) return [[-6.2, 1.55, head + 1.6], [0, 1.3, head + 3.1], 39];
        if (t < CUTS[2]) { const q = k(CUTS[1], CUTS[2]); return [[lerp(10.5, 7.5, q), lerp(7.2, 6, q), lerp(30.5, 29, q)], [0, .6, lerp(17.5, 16, q)], 42]; }
        if (t < CUTS[3]) { const q = k(CUTS[2], CUTS[3]); return [[lerp(3.4, -2.6, q), 1.5, 4.2], [lerp(.5, -.4, q), 1.3, 16], 33]; }
        const q = ease(k(CUTS[3], d)); return [[lerp(-6.5, 3.5, q), lerp(3.6, 2.5, q), lerp(25.5, 24, q)], [lerp(-.6, .3, q), .95, LINE], 47];
      } };
  }

  // ---- the anthem: away side from its far end, referees, home side to its far end
  lines(d) {
    const n = [this.row[0].length, this.row[1].length], edge = (k) => 1.75 + (k - 1) * GAP + .25, a = edge(n[1]), b = -edge(n[0]); let seen = '';
    const who = (x) => { if (Math.abs(x) < 1.28) return ['', 'Tổ trọng tài', 'ref']; const i = x > 0 ? 1 : 0, L = this.row[i], q = L[cl(Math.round((Math.abs(x) - 1.75) / GAP), 0, L.length - 1)].p; return [q.info.number, q.info.name, i]; };
    return { d, tag: 'lines', sync: FROM, near: true, on: () => { this.hide(); this.crowd = .35; for (const L of this.row) for (const q of L) q.r.turn = undefined; this.card('<div class="roll"><i></i><div><b></b><span></span></div></div>'); Music.file(HYMN, FROM, d, 1); },
      pose: (dt, u, t) => { this.lineUp(1, dt, 2); const [no, name, i] = who(this.eye), key = name + i, e = this.box.querySelector('.roll'); if (key !== seen && e) { seen = key; e.dataset.i = i; e.children[0].textContent = no; e.querySelector('b').textContent = name; e.querySelector('span').textContent = i === 'ref' ? 'Chung kết' : this.side[i].src.name; } },
      cam: (u) => { const k = cl(u / .97, 0, 1), x = this.eye = lerp(a, b, k * .86 + ease(k) * .14), z = this.tall ? 3.5 : 2.75; return [[x + .35, 1.6, LINE + z], [x, this.tall ? 1.38 : 1.5, LINE], 29]; } };
  }
  eye = 99;
  /** the cup waits beside the way of the players, and alone on the grass for its own picture */
  stage(q) { super.stage(q); if (this.trophy && q.tag === 'walk') this.trophy.position.set(-3.1, 0, 23.6); if (this.gate) this.gate.visible = q.tag === 'walk'; }

  // ---- captions
  head(stage) { return `<div class="tmk"><img src="${DIR}logo.png" alt="${esc(COMPS.ucl.name)}"><span>${esc(stage || 'Chung kết')} 2026/27</span></div>`; }
}
