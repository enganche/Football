// What the fingers do, shown on pictures of the game itself the way FIFA 14 on phones shows it: for the controls screen and the first question, and the white hand that
// shows a gesture on the pitch during the first lesson. The pictures in assets/touch were taken by the match camera; the ring, the arrow and the line on the grass are trace.js.
export const HAND = 'M8 12.500V4.200a1.700 1.700 0 0 1 3.400 0v6.300l5.700 1.300c1.300.3 2.100 1.500 1.900 2.800l-.8 5.200c-.2 1.300-1.200 2.200-2.500 2.200h-5c-.9 0-1.700-.4-2.300-1.100l-4.700-5.700c-.6-.8-.5-1.800.2-2.400.7-.6 1.700-.5 2.400.1z';
/** [picture, what the finger does, what comes of it, where the fingertip is in the picture in per cent] */
export const MOVES = [['run', 'GIỮ VÀ KÉO', 'để chạy', 62, 56], ['sprint', 'KÉO XA HƠN', 'để chạy nhanh', 67, 55], ['pass', 'CHẠM', 'đồng đội để chuyền', 76, 41], ['through', 'CHẠM', 'chỗ trống để chọc khe', 86, 55], ['shoot', 'VUỐT', 'để sút', 52, 40], ['press', 'CHẠM', 'người có bóng để áp sát', 70, 46]];
const PADS = '<svg class="pads2" viewBox="0 0 120 84" aria-hidden="true"><circle cx="26" cy="56" r="17" fill="rgba(11,15,22,.4)" stroke="#fff" stroke-opacity=".6" stroke-width="1.500"/><circle cx="31" cy="51" r="8.500" fill="#fff"/>' + [[101, 65, 11, '#35dcae'], [78, 69, 9, '#6fb7ff'], [102, 39, 10, '#ff5a4c'], [80, 47, 8, '#b48cff']].map(([x, y, r, k]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(11,15,22,.74)" stroke="${k}" stroke-width="2"/>`).join('') + '</svg>';
/** one picture with the hand on it; 'btn': the stick and the buttons instead */
export const gest = (k) => { const m = MOVES.find((q) => q[0] === k); return `<span class="pic"><img src="assets/touch/${m ? k : 'through'}.webp" alt="" width="560" height="560">${m ? `<span class="hd" style="left:${m[3]}%;top:${m[4]}%"><i></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HAND}"/></svg></span>` : PADS}</span>`; };

/** the hand on the pitch. kind: tap, hold, drag, swipe; a and b give screen points and are asked every frame, because men and camera move */
export class Hand {
  constructor(root) { this.el = root; this.el.innerHTML = `<i></i><svg viewBox="0 0 24 24"><path d="${HAND}"/></svg>`; this.k = null; }
  show(kind, a, b = a) { this.k = { kind, a, b }; this.t = 0; }
  off() { this.k = null; if (!this.el.hidden) this.el.hidden = true; }
  update(dt) {
    const k = this.k; if (!k) return; const A = k.a(), B = k.b(); if (!A || !B) { this.el.hidden = true; return; } this.el.hidden = false; this.t += dt; const len = { tap: 1.3, hold: 1.9, drag: 2.2, swipe: 1.5 }[k.kind], t = this.t % len, go = { drag: [.35, 1.5], swipe: [.45, .8] }[k.kind]; let u = 0, down = t > .3 && t < len - .35; if (go) { u = Math.max(0, Math.min(1, (t - go[0]) / (go[1] - go[0]))); u = k.kind === 'swipe' ? u : u * u * (3 - 2 * u); if (k.kind === 'swipe') down = t > .3 && t < .9; } else if (k.kind === 'tap') down = t > .45 && t < .72;
    this.el.style.transform = `translate(${(A[0] + (B[0] - A[0]) * u).toFixed(1)}px,${(A[1] + (B[1] - A[1]) * u).toFixed(1)}px)`; this.el.classList.toggle('dn', down); this.el.style.opacity = t > len - .2 ? (len - t) / .2 : Math.min(1, t / .2);
  }
}
