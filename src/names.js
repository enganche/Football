// The names over the heads, as on television: your own man under a triangle in your colour, and whoever has the ball,
// on your side or theirs, under a white one. Two names never lie on top of each other.
import { SEAT } from './marks.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, TRI = '<svg viewBox="0 0 16 11" aria-hidden="true"><path d="M1.500 1.500h13L8 9.500z"/></svg>';
export class Names {
  constructor(box) { this.box = box; this.L = [0, 1, 2, 3, 4].map((i) => { const e = document.createElement('div'); e.className = 'nm' + (i < 4 ? ' me' : ''); e.style.setProperty('--c', i < 4 ? SEAT[i] : '#fff'); e.innerHTML = `<b></b>${TRI}`; box.append(e); return { e, b: e.firstChild, g: e.lastChild, on: false, up: 0, man: null, w: 0, h: 0 }; }); this.t = 9; }
  clear() { for (const q of this.L) if (q.on) { q.on = false; q.e.classList.remove('on'); } this.man = null; }
  /** the man on the ball; a pass or a loose ball leaves him his name for a moment */
  carrier(m, dt) { const p = m.phase === 'restart' && m.rs ? m.rs.taker : m.held || m.owner; if (p) { this.man = p; this.t = 0; } else if ((this.t += dt) > .4 || m.owner) this.man = null; return this.man && !this.man.off ? this.man : null; }
  /** every frame. F: [left, top, width, height of the stage, inner width, zoom, inner height] */
  update(m, v, F, show, dt) {
    if (!show) { if (this.was) { this.was = 0; this.clear(); } return; } this.was = 1; const [ox, oy, W, H, w, z, h] = F, c = this.carrier(m, dt), men = [null, null, null, null, c], thr = m.phase === 'restart' && m.rs.type === 'throw' && !m.rs.go ? m.rs.taker : null; /* the ball is over his head */ for (const T of m.teams) for (const S of T.seats) if (S.a && !S.a.off) { men[S.c.index || 0] = S.a; if (S.a === c) men[4] = null; }
    const on = []; this.L.forEach((q, i) => {
      const p = men[i], a = p && v.over(p, p === thr ? .55 : 0); let x = 0, y = 0, turn = 0, ok = !!a; if (ok) { x = (a[0] * W - ox) / z; y = (a[1] * H - oy) / z; const out = !a[2] || x < -6 || x > w + 6 || y < 4 || y > h + 30; if (out) { if (i > 3 || !a[2]) ok = false; else { const X = cl(x, 46, w - 46), Y = cl(y, 74, h - 20); turn = Math.atan2(y - Y, x - X) - Math.PI / 2; x = X; y = Y; } } }
      if (q.on !== ok) { q.on = ok; q.e.classList.toggle('on', ok); } if (!ok) return; if (q.man !== p || q.nm !== p.info.name || q.k !== F.key) { q.man = p; q.nm = p.info.name; q.k = F.key; q.b.textContent = q.nm; q.w = q.b.offsetWidth; q.h = q.b.offsetHeight; q.up = 0; } q.x = x; q.y = y; q.want = 0; if (q.turn !== turn) { q.turn = turn; q.g.style.transform = turn ? `rotate(${turn.toFixed(2)}rad)` : ''; } on.push(q);
    });
    on.sort((a, b) => b.y - a.y); for (let i = 1; i < on.length; i++) for (let j = 0; j < i; j++) { const a = on[j], b = on[i], ya = a.y - a.want, yb = b.y - b.want; if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 5 && ya - yb < a.h + 7 && yb - ya < b.h) b.want += a.h + 7 - (ya - yb); } // the one further away moves up
    for (const q of on) { q.up += (q.want - q.up) * Math.min(1, dt * 24); q.e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)`; const u = Math.round(q.up); if (u !== q.u) { q.u = u; q.b.style.transform = u ? `translateY(${-u}px)` : ''; } }
  }
}
