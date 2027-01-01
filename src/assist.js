// Quiet help for a human player. None of it moves the ball by itself: it chooses the sensible man, forgives a rough press of a button,
// and keeps a one-sided match against the computer from running away. Strength follows the difficulty; both parts can be switched off.
import { PITCH } from './physics.js';
const { hx: HX, goalHalf: GH } = PITCH;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, hyp = (x, y) => Math.sqrt(x * x + y * y);
const HELP = [1, .88, .78, .6, .35], EVEN = [1, .95, .86, .66, .35]; // by level

export const Assist = {
  /** 0 none .. 1 most. Two humans against each other get the same, whatever the level */
  setAssist(o) {
    const A = this.teams.map((T) => T.seats.length > 0), l = cl(o.level ?? 1, 0, HELP.length - 1); this.duel = A[0] && A[1]; this.help = o.assist === false ? 0 : this.duel ? .5 : HELP[l]; this.even = o.balance === false || this.duel || !(A[0] || A[1]) || o.training ? 0 : EVEN[l]; this.flow = 0; this.surge = 0;
  },
  /** -1 the human is cruising .. 1 the human is under the cosh. Follows the score and the recent chances, slowly */
  direct(dt) {
    if (!this.even) return; const H = this.teams.find((T) => T.controller), A = this.opp(H); this.surge *= Math.exp(-dt / 55); let w = -(H.score - A.score) * .36 - this.surge * .45; if (Math.abs(w) < .2) w = 0; this.flow += (cl(w, -1, 1) - this.flow) * Math.min(1, dt / 14);
  },
  /** the same number as the computer's men feel it: above 0 they are a touch slower and less exact, below 0 sharper */
  ease(T) { return T.controller ? 0 : this.flow * this.even; },

  // ------------------------------------------------------------ choosing the man
  /** how soon this man could deal with the ball; being on the wrong side of it, on the floor or mid-tackle costs time */
  worth(p) {
    const b = this.ball, q = this.owner ? null : this.target; if (q && q.T !== p.T && q.k && q.it) { const late = this.ttr(p, q.it.x, q.it.z); return (p.eta < q.it.t - .1 ? Math.min(late, p.eta) - .3 : late) + ((p.x - q.it.x) * p.T.dir > 1.2 ? .5 : 0) + (p.stun > 0 || p.act ? .6 : 0); } // a pass is on its way to one of theirs: who can cut it out, or be there when it arrives
    const o = this.owner, s = o && o.T !== p.T ? hyp(o.vx, o.vz) : 0; let e = p.eta; if (s > 1.5 && !this.held) for (let t = .25; ; t += .25) { const x = cl(b.x + o.vx * t * .92, -HX + 1, HX - 1), z = cl(b.z + o.vz * t * .92, -33, 33), r = this.ttr(p, x, z); if (r <= t || t >= 2) { e = Math.max(t, r); break; } } // a man on the run with it: who can stand in his way, not who is closest to where he was
    return e + ((p.x - b.x) * p.T.dir > 1.2 ? .5 : 0) + (p.stun > 0 || p.act ? .6 : 0);
  },
  /** whom the button gives: the man who can deal with the ball soonest. Pressed again at once it goes on to the next one, among those who could still do something about it.
   *  The game may have handed him over a moment before the thumb came down: then that was the man he wanted. look: only say who it would be */
  upNext(T, S, L, look = false) {
    const a = S.a, W = new Map(L.map((p) => [p, this.worth(p)])), by = L.slice().sort((p, q) => W.get(p) - W.get(q)), best = by[0]; if (!best) return null; if (!look && S.auto && S.auto === a && this.t - S.sw < .45 && this.worth(a) <= W.get(best) + .1) return a;
    let R = S.round; if (!R || this.t - R.t > 1.1 || R.kid !== this.kickId) { R = { seen: [a], kid: this.kickId, t: this.t }; if (!look) S.round = R; }
    const near = by.filter((p, i) => i < 4 && W.get(p) < W.get(best) + 1.4), shown = !look && this.t - (S.nextT ?? -9) < .15 && L.includes(S.next) && !R.seen.includes(S.next) ? S.next : null; let p = shown || near.find((q) => !R.seen.includes(q)); if (!p) { p = best; if (!look) R.seen = [a]; } if (!look) { R.seen.push(p); R.t = this.t; } return p;
  },
  /** the ball has been played or has changed feet: who comes next is worked out at once, not at the next round of thinking a tenth of a second later. That is just when the thumb comes down */
  ring() {
    const b = this.ball, o = this.owner, key = this.kickId * 32 + (o ? o.T.i * 11 + o.k + 1 : 0); if (key === this.ringK) return; this.ringK = key;
    for (const T of this.teams) if (T.seats.length) { const his = o ? o.T !== T : !(this.target && this.target.T === T); if (!his || this.held || T.lock) { for (const s of T.seats) s.next = null; continue; } const L = this.on(T).filter((p) => p.k); for (const p of L) { p.it = o ? null : this.intercept(p); p.eta = o ? this.ttr(p, b.x + b.vx * .2, b.z + b.vz * .2) : p.it ? p.it.t : 9; } this.nextMen(T, L); }
  },
  nextMen(T, L) { const rest = L.filter((p) => !p.off && !this.isUser(p)); for (const s of T.seats) { s.next = rest.length ? this.upNext(T, s, rest, true) : null; s.nextT = this.t; } }, // drawn on the pitch
  /** may the game hand him another man now? gain: how many seconds sooner that man would be on the ball.
   *  A ball that is played is the moment for it, once for every pass. As long as the same opponent keeps the ball the man under the thumb stays his, unless he is out of it: run past and left behind, or nowhere near */
  mayLeave(S, T, o, gain, f) {
    const a = S.a, b = this.ball, d = T.dir, t = this.t, l = hyp(a.x - b.x, a.z - b.z), foe = o && o.T !== T ? o : null, k = this.lastKicker, shy = this.help ? 1 : 1.7; if (this.inFight(S) || this.hunting(S, .1)) { S.out = 0; return false; }
    const played = k && k.T !== T && (!foe || (foe.gainT || 0) - (this.kickT || 0) < 6) ? this.kickT || 0 : foe ? foe.gainT || 0 : 0, since = t - (S.sw || 0), his = (S.man ?? -9) > played - .1; // his: he has chosen this man himself since
    const fly = k && k.T !== T && !!this.target && this.target.T !== T; if ((foe ? t - (foe.gainT || 0) < .4 : fly) && !his && !((S.autoT ?? -9) > played)) { S.out = 0; return since > .25 && gain > .42 * shy && !(l < 3 && foe); }
    if (!foe) { S.out = 0; return !fly && !his && since > .6 && l > 5 && gain > .7 * shy; } // a loose ball, a rebound: whoever is near it keeps going for it
    const behind = (a.x - b.x) * d > 1, apart = ((foe.vx - a.vx) * (b.x - a.x) + (foe.vz - a.vz) * (b.z - a.z)) / (l || 1), past = behind && (l > 4 && apart > .4 || l > 6.5), far = l > 12; if (!past && !far) { S.out = 0; return false; }
    if (hyp(f.x - b.x, f.z - b.z) > l - 1.5 || t - (S.autoT ?? -9) < 2.5 && !his) { S.out = 0; return false; } // never for a man who is further away still, and not twice in a row
    S.out = (S.out || 0) + .1; return S.out > (past ? .35 : .9) && since > (his ? 1.2 : .8) && gain > (past ? .45 : 1) * shy;
  },
  autoSwitch(T, L, o, att) {
    for (const s of T.seats) if (s.a && s.a.k === 0 && !T.lock && o !== s.a && this.held !== s.a && this.target !== s.a) { const q = T.chasers.find((p) => !this.isUser(p)); if (q) this.setActive(T, q, s); } // the keeper has played it away
    if ((!att || !o && !this.target) && !this.held && !T.lock) {
      let f = null, m = 1e9; for (const p of L) { if (this.isUser(p)) continue; const s = this.worth(p); if (s < m) { m = s; f = p; } } let S = null;
      for (const s of T.seats) { if (!s.a || s.a.off || s.a.k === 0) { if (f) { s.a = null; this.setActive(T, f, s); } S = null; break; } if (!S || this.worth(s.a) > this.worth(S.a)) S = s; }
      this.nextMen(T, L);
      if (S && f && S.c.autoSwitch && this.mayLeave(S, T, o, this.worth(S.a) - m, f)) { this.setActive(T, f, S); S.auto = f; S.autoT = this.t; S.out = 0; const i = S.c.state; if (S.a === f && i) S.carry = { t: this.t, p: f, x: i.x, z: i.z, vx: f.vx, vz: f.vz }; }
    } else if (!(o && o.T !== T) || this.held || T.lock) for (const s of T.seats) s.next = null; else this.nextMen(T, L);
    if (!o && this.target && this.target.T === T && this.target.k && !this.isUser(this.target)) this.setActive(T, this.target, T.seats.includes(this.passSeat) ? this.passSeat : null);
  },

  /** a loose ball he can get to: he goes for it, whatever the stick already says about afterwards. A stick held away from it for a good while calls him off, and so does a mate who is clearly nearer */
  chase(p, S, i, it, ux, uz, mag, vm, dt) {
    const b = this.ball, T = p.T, dx = it.x - p.x, dz = it.z - p.z, D = hyp(dx, dz) || 1, bd = hyp(b.x - p.x, b.z - p.z), al = mag > .15 ? (dx * ux + dz * uz) / D : 1, press = !!i.hold.pass; if (S.lk !== this.kickId) { S.lk = this.kickId; S.away = 0; }
    let mate = 9, foe = 9; for (const q of T.players) if (q !== p && !q.off && q.k && q.eta < mate) mate = q.eta; for (const q of this.opp(T).players) if (!q.off && q.k && q.eta < foe) foe = q.eta; S.away = al < -.2 && !press ? S.away + dt : Math.max(0, S.away - dt * 2);
    const his = press || p.eta < mate + .35 && foe > p.eta - .7 && S.away < (bd < 4 ? 1.3 : .9);
    if (his && (bd < 10 || al > .1)) { if (b.y < .8 && bd < 2.6) return this.pounce(p); const v = Math.min(vm, D * 5); p.wx = dx / D * v; p.wz = dz / D * v; p.sprint = v > vm * .8; return; }
    if (al > .1) { const k = mag > .15 ? .55 + .35 * al : 0, v = Math.min(vm, D * 5); p.wx = lerp(p.wx, dx / D * v, k); p.wz = lerp(p.wz, dz / D * v, k); }
  },

  // ------------------------------------------------------------ finishing and passing
  /** the side of the goal with more of it showing, past the keeper and the bodies in the way */
  openCorner(p, want = 0) {
    const d = p.T.dir, gx = d * HX, b = this.ball, O = this.opp(p.T).players; const calm = p.T.controller && this.help > .4 && hyp(gx - b.x, b.z) < 19; let best = 0, bs = -9; for (const a of calm ? [-.86, -.74, -.56, .56, .74, .86] : [-.88, -.72, -.5, .5, .72, .88]) { const z = a * GH, D = hyp(gx - b.x, z - b.z) || 1, ux = (gx - b.x) / D, uz = (z - b.z) / D; let s = Math.abs(a) * .3 - (!calm && Math.abs(a) > .8 ? .1 : 0) + want * a * .6; for (const o of O) { if (o.off) continue; const rx = o.x - b.x, rz = o.z - b.z, l = rx * ux + rz * uz; if (l < .4 || l > D + 1) continue; const e = Math.abs(rx * uz - rz * ux), r = o.k ? .75 : 2.6; if (e < r) s -= (1 - e / r) * (o.k ? .7 : 1); } if (s > bs) { bs = s; best = a; } } return best;
  },
  /** a press held a little too long or too short still gives a sensible shot from that distance */
  shotPower(p, w) { const h = this.help, D = hyp(p.T.dir * HX - this.ball.x, this.ball.z), hi = D < 13 ? .62 : D < 20 ? .74 : .82, lo = D < 13 ? .16 : D < 20 ? .3 : .42; return w > hi ? lerp(w, hi, h * .85) : w < lo ? lerp(w, lo, h * .8) : w; },
  /** he lines up the tackle and goes when the ball comes within reach, for a third of a second after the button */
  lunge(p, i, mag, ux, uz, vm) {
    const b = this.ball; if (i.press.shoot && this.help && !this.held) { const D = hyp(b.x + b.vx * .12 - p.x, b.z + b.vz * .12 - p.z); if (D > 1.45 && D < 6 && this.owner) { p.want = this.t + .22 + .18 * this.help + Math.max(0, D - 2.6) * .16; /* pressed early: he runs up first instead of kicking thin air */ } else { p.want = 0; this.tackle(p, false); } return; } if (!(p.want > this.t)) return; if (mag > .5 && (b.x - p.x) * ux + (b.z - p.z) * uz < -.5) { p.want = 0; return; } /* the stick says leave him */ const dx = b.x + b.vx * .12 - p.x, dz = b.z + b.vz * .12 - p.z, D = hyp(dx, dz) || 1; if (D < 1.4) { p.want = 0; this.tackle(p, false); return; } p.wx = dx / D * vm; p.wz = dz / D * vm; if (mag > .15) { p.wx = lerp(p.wx, ux * vm, .2); p.wz = lerp(p.wz, uz * vm, .2); } p.sprint = true;
  },
};
