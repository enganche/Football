// Keyboard, gamepad and touch input -> one controller state per human player.
import { Lean, wait } from './nav.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
export const ACTS = ['pass', 'through', 'lob', 'shoot'];
// button diamond: down / up / left / right. FC shoots with the right button, PES with the left one.
export const PRESET = { fc: { d: 'pass', u: 'through', l: 'lob', r: 'shoot' }, pes: { d: 'pass', u: 'through', l: 'shoot', r: 'lob' } };
// off: what the same key does while the other side has the ball (the FC Online layout changes its meaning with possession)
export const KEYS = {
  fco: { name: 'FC Online', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', d: 'KeyS', u: 'KeyW', l: 'KeyA', r: 'KeyD', sprint: 'KeyE', l1: 'KeyQ', r1: 'KeyZ', l2: 'KeyC', skill: 'ShiftLeft', tackle: 'Space', off: { d: 'swap', u: 'through', l: 'lob', r: 'pass', l1: 'r1', r1: '', l2: 'l2', skill: '', tackle: 'shoot' } },
  arrows: { name: 'FIFA PC', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', d: 'KeyS', u: 'KeyW', l: 'KeyA', r: 'KeyD', sprint: 'KeyE', l1: 'KeyQ', r1: 'KeyC', l2: 'KeyZ', skill: 'Space' },
  wasd: { name: 'WASD + IJKL', up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', d: 'KeyK', u: 'KeyI', l: 'KeyJ', r: 'KeyL', sprint: 'ShiftLeft', l1: 'KeyU', r1: 'KeyO', l2: 'Space', skill: 'KeyH' },
  p2: { name: 'Mũi tên + Numpad', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', d: 'Numpad2', u: 'Numpad8', l: 'Numpad4', r: 'Numpad6', sprint: 'Numpad0', l1: 'Numpad7', r1: 'Numpad9', l2: 'NumpadDecimal', skill: 'Numpad5' },
};
const SLOTS = ['d', 'u', 'l', 'r', 'l1', 'r1', 'l2', 'skill', 'tackle'];
export const keyLabel = (k) => ({ ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', ShiftLeft: 'Shift', NumpadDecimal: 'Num .' }[k] || k.replace('Key', '').replace('Numpad', 'Num '));

// `tap` keeps very short presses alive until the simulation has seen them once, even at low frame rates
const down = new Set(), tap = new Set();
addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (/^(Arrow|Space|Key[WASDQECZ]|Numpad)/.test(e.code) && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); if (!e.repeat) tap.add(e.code); down.add(e.code); lastKind = 'keys'; });
addEventListener('keyup', (e) => down.delete(e.code));
const clear = () => { down.clear(); tap.clear(); touch.reset(); }; addEventListener('blur', clear); document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
let lastKind = matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys', finger = -1e9; export const lastInput = () => lastKind;
/** a pad lying on the table, its stick a hair off centre, must not take the screen away from a thumb */
const byPad = () => { if (performance.now() - finger > 400) lastKind = 'pad'; };
for (const k of ['pointerdown', 'pointermove']) addEventListener(k, (e) => { if (e.pointerType === 'touch') { finger = performance.now(); lastKind = 'touch'; } }, true);

export const pads = () => { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((p) => p && p.connected && p.buttons.length > 9); } catch { return []; } };
export function rumble(i, s, w, ms) { const p = pads()[i], v = p && p.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: w }).catch(() => {}); }

// on-screen stick and buttons write here; coordinates are in stage space (see main.js for rotated phones)
export const touch = { x: 0, y: 0, btn: {}, tap: {}, flick: {}, pk: null, /* played by hand (flow.js): the way to run on the pitch, a kick drawn on it, a man to take over */ dir: null, rel: null, pick: undefined, reset() { this.pk = this.dir = this.rel = null; this.pick = undefined; this.x = this.y = 0; this.btn = {}; this.tap = {}; this.flick = {}; this.onReset && this.onReset(); } };

export class Controller {
  /** src: {keys?: layout, pad?: index, touch?: bool} */
  constructor(src, opts) { this.src = src; this.o = opts; this.held = {}; this.att = true; this.zT = this.qT = -9; this.prev = {}; this.t0 = {}; this.ctx = {}; this.buffer = null; this.power = 0; this.state = this.blank(); this.lastSprint = -9; this.rs = 0; this.time = 0; this.index = opts.index || 0; }
  blank() { return { x: 0, z: 0, press: {}, hold: {}, release: null }; }
  get autoSwitch() { return this.o.autoSwitch !== false; }
  raw() {
    const s = this.src, P = PRESET[this.o.preset || 'fc'], b = {}; let x = 0, y = 0, rx = 0, ry = 0; this.l1x = !!(s.touch && (touch.btn.l1 || touch.tap.l1)); const on = (k, v) => { if (v) b[k] = true; };
    if (s.keys) { const K = KEYS[s.keys], d = (k) => down.has(k) || tap.has(k); x = (d(K.right) ? 1 : 0) - (d(K.left) ? 1 : 0); y = (d(K.down) ? 1 : 0) - (d(K.up) ? 1 : 0); if (x && y) { x *= .7071; y *= .7071; } on('sprint', d(K.sprint) || (s.keys === 'wasd' && d('ShiftRight')));
      if (!K.off) { for (const k of 'durl') on(P[k], d(K[k])); on('l1', d(K.l1)); on('r1', d(K.r1)); on('l2', d(K.l2)); on('skill', d(K.skill)); }
      else for (const q of SLOTS) { // a key keeps the meaning it had when it went down; only a shot being charged turns into closing down once the ball is lost
        const L = this.held; if (!(d(K[q]) || q === 'skill' && d('ShiftRight'))) { delete L[q]; continue; } if (L[q] === undefined) L[q] = this.att; else if (L[q] && q === 'r' && this.lost) { L[q] = false; this.ctx.shoot = false; } on(L[q] ? q === 'tackle' ? 'skill' : PRESET.fc[q] || q : K.off[q], true); if (q === 'skill' && L[q]) b.flair = true; } }
    if (s.pad !== undefined) { const p = pads()[s.pad]; if (p) { const B = (i) => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .35), ax = p.axes[0] || 0, ay = p.axes[1] || 0, m = Math.hypot(ax, ay); if (m > .18) { const k = Math.min(1, (m - .18) / .72) / m; x = ax * k; y = ay * k; if (m > .42) byPad(); } if (p.buttons.some((q) => q && (q.pressed || q.value > .5))) byPad(); on(P.d, B(0)); on(P.r, B(1)); on(P.l, B(2)); on(P.u, B(3)); if (B(4)) this.l1x = true; on('l1', B(4)); on('r1', B(5)); on('l2', B(6)); on('sprint', B(7)); on('skill', B(11)); rx = p.axes[2] || 0; ry = p.axes[3] || 0; if (Object.keys(b).length) lastKind = 'pad'; } }
    if (s.touch) { const t = touch; if (Math.hypot(t.x, t.y) > .08) { x = t.x; y = t.y; lastKind = 'touch'; } for (const k in t.btn) on(k, t.btn[k] || t.tap[k]); }
    return { x, y, rx, ry, b };
  }
  /** called once per simulation tick */
  sample(m, T, dt) {
    this.time += dt; const own = m.owner && m.owner.T === T, rs = m.phase === 'restart' && m.rs, mine = rs && m.teams[rs.team] === T;
    const ours = !!(m.target && m.target.T === T), loose = !m.owner && !mine && !ours, high = m.ball.y > 1.2, front = Math.hypot(T.dir * 52.5 - m.ball.x, m.ball.z) < 27; // a ball nobody has: in front of their goal it is for shooting at, anywhere else it has to be won first
    const att = own || mine || ours || loose && !m.held && (high || front); this.att = !!att; this.lost = !!m.owner && !own; if (loose && this.buffer && this.buffer.btn !== 'shoot' && this.buffer.kid !== m.kickId && !high || this.lost) this.buffer = null;
    const r = this.raw(), b = r.b, p = this.prev, S = this.blank();
    // screen direction -> pitch direction
    const behind = this.o.camera() === 'pro' || (rs && (rs.type === 'penalty' || (rs.type === 'free' && Math.hypot(m.teams[rs.team].dir * 52.5 - rs.x, rs.z) < 32 && rs.x * m.teams[rs.team].dir > 18)));
    const d = rs && behind ? m.teams[rs.team].dir : (m.teams.find((t) => t.controller) || T).dir; const map = (x, y) => behind ? [-y * d, x * d] : [x, y]; [S.x, S.z] = map(r.x, r.y);
    if (this.src.touch && touch.dir) [S.x, S.z] = touch.dir; S.sprint = !!b.sprint; S.jockey = !!b.l2; if (b.r1) this.zT = this.time; if (b.l1) this.qT = this.time; S.finesse = !!b.r1; S.mod = !!b.l1; /* both keys often come up together: the modifier still counts */ S.second = !!b.r1; S.skill = b.skill && !p.skill;
    if (b.flair) { const way = r.x || r.y ? r.x.toFixed(1) + r.y.toFixed(1) : ''; if (!p.flair && !way) { S.skill = false; this.flairT = this.time; } else if (way && way !== this.way) { S.skill = true; this.flairT = 0; } else if (this.flairT && this.time - this.flairT > .16) { S.skill = true; this.flairT = 0; } } else if (this.flairT) { S.skill = true; this.flairT = 0; } this.way = r.x || r.y ? r.x.toFixed(1) + r.y.toFixed(1) : ''; // Shift, then an arrow: the move goes that way
    S.runCall = b.l1 && !p.l1 && own;
    for (const k of ACTS) { if (b[k] && !p[k]) { S.press[k] = true; this.t0[k] = this.time; this.ctx[k] = att; } if (b[k]) S.hold[k] = true; if (this.ctx[k] && (this.lost || loose && !high && (k === 'pass' || k === 'through' || !front))) this.ctx[k] = false; /* pressed to win the ball, or the ball got away meanwhile: the kick needs a press of its own */ if (!b[k] && p[k] && this.ctx[k]) { let btn = k, fl = touch.flick[k] || null; if (k === 'pass') { if (fl === 'up') btn = 'lob'; else if (fl === 'down') S.oneTwo = true; fl = null; } if (k === 'shoot' && fl === 'down') fl = 'right'; S.release = { btn, power: this.pw(k), flick: fl }; if (this.time - this.zT < .13) S.finesse = S.second = true; if (this.time - this.qT < .13) S.mod = true; } if (!b[k] && p[k]) touch.flick[k] = null; }
    if (this.src.touch && touch.rel) { const q = touch.rel; touch.rel = null; if (att) S.release = q; }
    if (S.press.pass && own && ['shoot', 'lob'].some((k) => b[k] && p[k] && this.ctx[k])) { S.fake = true; delete S.press.pass; this.ctx.shoot = this.ctx.lob = this.ctx.pass = false; } // charging a shot, then a tap on pass: the leg comes back without the ball
    let pw = 0; this.charge = null; for (const k of ACTS) if (b[k] && this.ctx[k]) { const v = this.pw(k); if (v >= pw) { pw = v; this.charge = k; } } this.power = pw;
    if (b.sprint && !p.sprint) { if (this.time - this.lastSprint < .32) S.knock = lastKind !== 'touch'; this.lastSprint = this.time; } if (this.src.touch && touch.knock) { S.knock = true; touch.knock = false; }
    if ((b.swap && !p.swap || b.l1 && !p.l1 && !(this.src.keys && KEYS[this.src.keys].off && !this.l1x)) && !own && m.phase === 'play') m.switchPlayer(T, 0, 0, this);
    if (this.src.touch && touch.pick !== undefined) { if (!own && m.phase === 'play') m.switchPlayer(T, 0, 0, this, touch.pick); touch.pick = undefined; }
    const rm = Math.hypot(r.rx, r.ry); if (rm > .65 && this.rs < .4) { if (own) S.skill = true; else if (m.phase === 'play') { const q = map(r.rx / rm, r.ry / rm); m.switchPlayer(T, q[0], q[1], this); } } this.rs = rm;
    if (touch.pk && this.src.pad !== undefined && !this.src.touch && !this.src.keys) {} else if (touch.pk && this.mineAt(m, m.rs)) { S.pk = touch.pk; touch.pk = null; }
    this.prev = b; this.state = S; if (this.src.keys) { const K = KEYS[this.src.keys]; for (const k in K) tap.delete(K[k]); tap.delete('ShiftRight'); } if (this.src.touch) touch.tap = {};
  }
  /** is this controller the taker or the keeper of the penalty being taken? */
  mineAt(m, r) { if (!r || r.type !== 'penalty') return false; const T = m.teams[r.team], K = m.teams[1 - r.team], p = touch.pk; return m.boss(p.k === 'shot' ? T : K, p.k === 'shot' ? r.taker : K.players[0]) === this; }
  pw(k) { const h = this.time - this.t0[k]; return cl(h / (k === 'shoot' ? .85 : .8), .04, 1); }
}

/** Menu navigation from keyboard and pads. act(k, source): up down left right ok back x y start tl tr (bumpers) zl zr (triggers), ml mr (D-pad during play); scroll(v) follows the right stick */
export class MenuNav {
  constructor(act, scroll = () => {}) {
    this.act = act; this.scroll = scroll; this.prev = {}; this.left = 0; this.n = 0; this.way = ''; this.lean = new Lean();
    addEventListener('keydown', (e) => { if (/INPUT/.test(e.target.tagName) && !/Escape|Arrow(Up|Down)/.test(e.code)) return; if (/INPUT/.test(e.target.tagName)) e.target.blur(); if (e.repeat && !/^Arrow/.test(e.code)) return; const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'back', KeyP: 'start', KeyQ: 'tl', KeyE: 'tr' }[e.code]; if (k) act(k, 'keys'); });
  }
  poll(dt) {
    const b = {}; let x = 0, y = 0, ry = 0, way = ''; for (const p of pads()) {
      const B = (i) => { const q = p.buttons[i]; return !!q && (q.pressed || q.value > .5); }, A = p.axes; [[0, 'ok'], [1, 'back'], [2, 'x'], [3, 'y'], [9, 'start'], [4, 'tl'], [5, 'tr'], [6, 'zl'], [7, 'zr'], [12, 'mu'], [13, 'md'], [14, 'ml'], [15, 'mr']].forEach(([i, k]) => { if (B(i)) b[k] = 1; });
      if (B(12)) way = 'up'; else if (B(13)) way = 'down'; else if (B(14)) way = 'left'; else if (B(15)) way = 'right'; if (Math.hypot(A[0] || 0, A[1] || 0) > Math.hypot(x, y)) { x = A[0] || 0; y = A[1] || 0; } if (Math.abs(A[3] || 0) > Math.abs(ry)) ry = A[3];
    }
    const lean = this.lean.read(x, y); way = way || lean; const go = (k) => { byPad(); this.act(k, 'pad'); };
    if (way !== this.way) { this.way = way; this.n = 0; this.left = wait(0); if (way) go(way); } else if (way && (this.left -= dt) <= 0) { this.n++; this.left = wait(this.n); go(way); }
    for (const k in b) if (!this.prev[k]) go(k); this.prev = b; if (Math.abs(ry) > .25) this.scroll(ry * dt);
  }
}
