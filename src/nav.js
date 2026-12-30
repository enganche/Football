// Moving the focus around a menu with arrows, a D-pad or a stick. No DOM: boxes in, a choice out.
const V = { up: [1, -1], down: [1, 1], left: [0, -1], right: [0, 1] };
/** a: the box we are on, L: the others ({x, y, w, h}); returns the index of the next one that way, or -1.
    What lies straight ahead comes first; sideways things only when nothing is ahead, or when they are much nearer. */
export function ahead(a, L, dir) {
  const [v, s] = V[dir], p = v ? 'y' : 'x', q = v ? 'x' : 'y', P = v ? 'h' : 'w', Q = v ? 'w' : 'h'; let best = -1, bs = Infinity;
  L.forEach((b, i) => {
    const mid = (b[p] + b[P] / 2 - a[p] - a[P] / 2) * s; if (mid < 4) return; const gap = s > 0 ? b[p] - a[p] - a[P] : a[p] - b[p] - b[P]; if (gap < -.5 * Math.min(a[P], b[P])) return;
    const lap = Math.min(a[q] + a[Q], b[q] + b[Q]) - Math.max(a[q], b[q]), beam = lap > .2 * Math.min(a[Q], b[Q]), side = v && a[Q] > 1.8 * b[Q] ? Math.abs(b[q] - a[q]) : Math.abs(b[q] + b[Q] / 2 - a[q] - a[Q] / 2); /* under a wide thing the first of a row comes first */
    const d = Math.max(0, gap) + (beam ? Math.min(side, 600) * .14 : Math.max(0, -lap) * 2.2 + side * .3 + (v ? 60 : 5000)); if (d < bs) { bs = d; best = i; }
  }); return best;
}
/** one stick as four directions: it must be pushed well past the middle, one direction at a time, and has to come back before it counts as let go */
export class Lean {
  constructor() { this.d = ''; }
  read(x = 0, y = 0) {
    const ax = Math.abs(x), ay = Math.abs(y), on = this.d, far = Math.max(ax, ay), near = Math.min(ax, ay); if (on) { const v = /up|down/.test(on), mine = v ? (on === 'up' ? -y : y) : on === 'left' ? -x : x; if (mine > .36 && (v ? ax : ay) < mine * 1.35) return on; }
    if (far < .56 || near > far * .82) return this.d = ''; return this.d = ax > ay ? x < 0 ? 'left' : 'right' : y < 0 ? 'up' : 'down';
  }
}
/** how long a held direction waits before it repeats: a pause first, then a steady walk that gets quicker */
export const wait = (n) => n === 0 ? .36 : n < 5 ? .125 : n < 14 ? .085 : .055;
