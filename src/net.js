// Online play over the game server's live room. One player hosts: his machine runs the match and sends the state thirty times a second.
// The others send their stick and buttons and draw what they receive, carried forward by velocity so the delay shows less.
import { Match } from './match.js';
import { room } from './platform.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, r2 = (v) => Math.round(v * 100) / 100, PH = ['intro', 'restart', 'play', 'dead', 'goal', 'half', 'full'], ST = ['idle', 'jockey', 'gkset', 'hold', 'hipsidle'], OV = [null, 'hold', 'armswide', 'fend', 'fendM'];
const HOLD = ['pass', 'through', 'lob', 'shoot'], FL = ['sprint', 'jockey', 'finesse', 'mod', 'second'], N = 7;
const enc = (a) => { const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }, dec = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
const ref = (p) => p && p.T ? p.T.i * 11 + p.k : -1, tidy = (v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
export const blank = () => ({ x: 0, z: 0, press: {}, hold: {}, release: null });

/** Buttons of a player on another machine. Holds come as the latest value, presses and releases as numbered moments, so a lost packet loses nothing. */
export class RemotePad {
  constructor(index) { this.src = {}; this.index = index; this.state = blank(); this.autoSwitch = true; this.buffer = null; this.power = 0; this.n = 0; this.q = []; this.i = null; this.age = 9; this.prev = {}; this.ctx = {}; }
  feed(i) { if (!i || typeof i !== 'object' || !Array.isArray(i.e)) return; this.i = i; this.age = 0; if (i.r !== this.run) { this.run = i.r; this.n = 0; } for (const e of i.e.slice(-12)) if (Array.isArray(e) && e[0] > this.n) { this.n = e[0]; this.q.push(e); } }
  sample(m, T, dt) {
    this.age += dt; const S = this.state = blank(), i = this.i; if (!i || this.age > 1.5) { this.power = 0; return; } S.x = cl(+i.x || 0, -1, 1); S.z = cl(+i.z || 0, -1, 1); HOLD.forEach((k, b) => { if (i.h >> b & 1) S.hold[k] = true; }); FL.forEach((k, b) => { S[k] = !!(i.h >> (b + 4) & 1); }); this.power = cl(+i.w || 0, 0, 1);
    const e = this.q.shift(); if (!e) return; const k = e[1]; if (k === 'p' && HOLD[e[2]]) S.press[HOLD[e[2]]] = true; else if (k === 'r' && HOLD[e[2]]) { S.release = { btn: HOLD[e[2]], power: cl(+e[3] || 0, .04, 1), flick: ['up', 'down', 'left', 'right'][e[4]] || null }; const b = e[5] | 0; if (b & 1) S.oneTwo = true; if (b & 2) S.finesse = S.second = true; if (b & 4) S.mod = true; } else if (k === 'k') S.skill = true; else if (k === 'z') S.pk = e[2] ? { k: 'save', z: cl(+e[3] || 0, -4, 4), y: cl(+e[4] || 0, 0, 3) } : { k: 'shot', z: cl(+e[3] || 0, -7, 7), y: cl(+e[4] || 0, .1, 5), p: cl(+e[5] || 0, .2, 1), c: cl(+e[6] || 0, -1, 1) }; else if (k === 'n') S.knock = true; else if (k === 'f') S.fake = true; else if (k === 'c') S.runCall = true; else if (k === 's' && m.phase === 'play') m.switchPlayer(T, cl(+e[2] || 0, -1, 1), cl(+e[3] || 0, -1, 1), this);
  }
}
/** Listens to a hosted match and turns it into small packets. */
export class Caster {
  constructor(m) { this.m = m; this.an = []; this.ev = []; this.id = 0; this.tick = 0; this.subs = []; const a = m.anim.bind(m), e = m.emit.bind(m), s = m.substitute.bind(m); m.anim = (p, n, o) => { a(p, n, o); this.an.push([++this.id, ref(p), n, Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, tidy(v)]))]); if (this.an.length > 14) this.an.shift(); }; m.emit = (t, d = {}) => { e(t, d); if (t === 'touch' || t === 'switch') return; const o = {}; for (const k in d) o[k] = d[k] && d[k].T ? { $: ref(d[k]) } : tidy(d[k]); this.ev.push([++this.id, t, o]); if (this.ev.length > 9) this.ev.shift(); }; m.substitute = (T, k, b) => { const ok = s(T, k, b); if (ok) this.subs.push([T.i, k, b]); return ok; }; }
  packet() {
    const m = this.m, a = new Int16Array(22 * N + 9), b = m.ball; let o = 0; for (const T of m.teams) for (const p of T.players) { a[o] = p.x * 200; a[o + 1] = p.z * 200; a[o + 2] = p.yaw * 10000; a[o + 3] = cl(p.vx, -20, 20) * 1000; a[o + 4] = cl(p.vz, -20, 20) * 1000; a[o + 5] = p.y * 1000; a[o + 6] = Math.round(p.stam * 100) << 8 | (p.off ? 128 : 0) | (p.hurt ? 64 : 0) | Math.max(0, OV.indexOf(p.over || null)) << 3 | Math.max(0, ST.indexOf(p.stance)); o += N; }
    [b.x * 200, b.y * 200, b.z * 200, b.vx * 100, b.vy * 100, b.vz * 100, b.wx * 20, b.wy * 20, b.wz * 20].forEach((v, i) => { a[o + i] = cl(v, -32000, 32000); }); const r = m.phase === 'restart' || m.pens ? m.rs : null, s = { q: ++this.tick, b: enc(a), p: PH.indexOf(m.phase), c: r2(m.clock), a: r2(m.added), hf: m.half, sc: m.teams.map((t) => t.score), d: m.teams[0].dir, o: ref(m.owner), t: ref(m.target), l: ref(m.lastTouch), hd: ref(m.held), ac: m.teams.map((T) => T.seats.map((x) => ref(x.a))), an: this.an, ev: this.ev, sb: this.subs };
    if (r) s.rs = [r.type, r.team, r2(r.x), r2(r.z), ref(r.taker), tidy(r.aim || 0), r2(r.pz || 0), r.go ? 1 : 0, r2(r.t)]; if (m.pens) s.pn = [m.pens.log.map((L) => L.map(Number)), m.pens.turn, m.pens.done]; if (this.tick % 10 === 1 || m.phase === 'half' || m.phase === 'full') this.st = m.teams.map((T) => Object.values(T.st).map(r2)); s.s = this.st; return s;
  }
}
/** The guest's copy of the match: same squads and rules object, but every tick follows the host. */
export class NetMatch extends Match {
  constructor(o) { super(o); this.remote = true; this.seen = 0; this.last = 0; this.out = []; this.run = Math.floor(Math.random() * 1e9); this.n = 0; this.silent = 0; this.events.length = 0; for (const T of this.teams) for (const p of T.players) { p.ex = p.ez = p.ey = 0; p.anims.length = 0; } this.be = [0, 0, 0]; this.nsub = 0; }
  startSecond() {} afterGoal() {} layout() {} autoSubs() {}
  switchPlayer(T, dx = 0, dz = 0) { this.push('s', r2(dx), r2(dz)); }
  push(...e) { this.out.push([++this.n, ...e]); if (this.out.length > 10) this.out.shift(); }
  input() { const S = this.local.state; let h = 0; HOLD.forEach((k, b) => { if (S.hold[k]) h |= 1 << b; }); FL.forEach((k, b) => { if (S[k]) h |= 1 << (b + 4); }); return { r: this.run, x: r2(S.x), z: r2(S.z), h, w: r2(this.local.power), e: this.out }; }
  at(i) { return i >= 0 && i < 22 ? this.teams[i < 11 ? 0 : 1].players[i % 11] : null; }
  apply(s) {
    if (!s || typeof s.b !== 'string' || !(s.q > this.last)) return; let a; try { a = dec(s.b); } catch { return; } if (a.length < 22 * N + 9) return; const first = !this.last; this.last = s.q; this.silent = 0; const ph = PH[s.p] || this.phase, lead = .05; if (ph !== this.phase) { this.phase = ph; this.pt = 0; } this.clock = +s.c || 0; this.added = +s.a || 0; this.half = cl(s.hf | 0, 1, 4); const dir = s.d === -1 ? -1 : 1; this.teams[0].dir = dir; this.teams[1].dir = -dir; (s.sc || []).forEach((v, i) => { if (this.teams[i]) this.teams[i].score = v | 0; });
    for (const x of (s.sb || []).slice(this.nsub)) { this.nsub++; const T = this.teams[x[0]]; if (T && T.players[x[1]] && T.bench[x[2]]) super.substitute(T, x[1], x[2]); }
    let o = 0; for (const T of this.teams) for (const p of T.players) { const x = a[o] / 200, z = a[o + 1] / 200, vx = a[o + 3] / 1000, vz = a[o + 4] / 1000, f = a[o + 6]; p.vx = vx; p.vz = vz; p.ex = x + vx * lead - p.x; p.ez = z + vz * lead - p.z; if (first || Math.hypot(p.ex, p.ez) > 3.5) { p.x += p.ex; p.z += p.ez; p.ex = p.ez = 0; p.yaw = a[o + 2] / 10000; } p.ty = a[o + 2] / 10000; p.y = a[o + 5] / 1000; p.stam = (f >> 8) / 100; p.off = !!(f & 128); p.hurt = f & 64 ? 1 : 0; p.over = OV[f >> 3 & 7] || null; p.stance = ST[f & 7] || 'idle'; o += N; }
    const b = this.ball, B = [a[o] / 200, a[o + 1] / 200, a[o + 2] / 200]; b.vx = a[o + 3] / 100; b.vy = a[o + 4] / 100; b.vz = a[o + 5] / 100; b.wx = a[o + 6] / 20; b.wy = a[o + 7] / 20; b.wz = a[o + 8] / 20; this.be = [B[0] + b.vx * lead - b.x, B[1] - b.y, B[2] + b.vz * lead - b.z]; if (first || Math.hypot(...this.be) > 4) { [b.x, b.y, b.z] = B; this.be = [0, 0, 0]; }
    this.owner = this.at(s.o); this.target = this.at(s.t); this.lastTouch = this.at(s.l); this.held = this.at(s.hd); this.teams.forEach((T, i) => T.seats.forEach((S, j) => { S.a = this.at(s.ac && s.ac[i] ? s.ac[i][j] : -1); })); for (const T of this.teams) T.att = this.owner ? this.owner.T === T : this.target ? this.target.T === T : !!this.lastTouch && this.lastTouch.T === T;
    if (Array.isArray(s.rs)) { const [type, team, x, z, k, aim, pz, go, t] = s.rs; this.rs = { type: String(type), team: team ? 1 : 0, x: +x || 0, z: +z || 0, taker: this.at(k), aim: +aim || 0, pz: +pz || 0, go: go ? { t: 9 } : null, t: +t || 0 }; }
    if (Array.isArray(s.pn)) this.pens = { log: s.pn[0].map((L) => L.map(Boolean)), turn: s.pn[1] ? 1 : 0, done: s.pn[2] }; if (Array.isArray(s.s)) s.s.forEach((v, i) => Object.keys(this.teams[i].st).forEach((k, j) => { this.teams[i].st[k] = +v[j] || 0; }));
    for (const x of s.an || []) if (x[0] > this.seen && !first) { const p = this.at(x[1]); if (p && typeof x[2] === 'string') p.anims.push([x[2], x[3] || {}]); }
    for (const x of s.ev || []) if (x[0] > this.seen && !first) { const d = {}; for (const k in x[2] || {}) d[k] = x[2][k] && typeof x[2][k] === 'object' && '$' in x[2][k] ? this.at(x[2][k].$) : x[2][k]; if (x[1] === 'goal') { this.goals.push({ T: d.team ? 1 : 0, by: d.by, own: d.own, as: d.as, min: Math.ceil(this.minute().m) || 1, name: d.by ? d.by.info.name : '' }); this.scorer = d.by; this.celebrating = this.teams[d.team ? 1 : 0]; } this.events.push({ ...d, type: String(x[1]) }); }
    const ids = [...(s.an || []), ...(s.ev || [])].map((x) => x[0]); if (ids.length) this.seen = Math.max(this.seen, ...ids);
  }
  update(dt) {
    this.t += dt; this.pt += dt; this.silent += dt; const L = this.local; if (L) { L.sample(this, L.team, dt); const S = L.state; for (const k in S.press) this.push('p', HOLD.indexOf(k)); if (S.release) this.push('r', HOLD.indexOf(S.release.btn), r2(S.release.power), ['up', 'down', 'left', 'right'].indexOf(S.release.flick), (S.oneTwo ? 1 : 0) + (S.finesse ? 2 : 0) + (S.mod ? 4 : 0)); if (S.pk) this.push('z', S.pk.k === 'save' ? 1 : 0, r2(S.pk.z), r2(S.pk.y), r2(S.pk.p || 0), r2(S.pk.c || 0)); if (S.skill) this.push('k'); if (S.knock) this.push('n'); if (S.fake) this.push('f'); if (S.runCall) this.push('c'); }
    const k = Math.min(1, dt * 11), go = this.silent < .4 ? 1 : 0; for (const T of this.teams) for (const p of T.players) { p.x += p.vx * dt * go + p.ex * k; p.z += p.vz * dt * go + p.ez * k; p.ex *= 1 - k; p.ez *= 1 - k; const d = Math.atan2(Math.sin((p.ty ?? p.yaw) - p.yaw), Math.cos((p.ty ?? p.yaw) - p.yaw)); p.yaw += d * Math.min(1, dt * 14); p.speed = Math.hypot(p.vx, p.vz); this.breathe(p, p.speed / this.vmax(p), dt); }
    const b = this.ball, e = this.be, kb = Math.min(1, dt * 15); if (go && !this.held && this.phase !== 'restart') for (let i = 0; i < 2; i++) b.step(dt / 2); b.x += e[0] * kb; b.y = Math.max(.11, b.y + e[1] * kb); b.z += e[2] * kb; for (let i = 0; i < 3; i++) e[i] *= 1 - kb; if (this.phase === 'play') this.clock += dt * go; if (this.rs) this.rs.t += dt;
  }
}

// ------------------------------------------------------------------ meeting point
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ', nice = (s, n = 14) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '').slice(0, n);
export class Lobby {
  constructor(change) { this.change = change; this.state = 'off'; this.room = null; this.R = null; this.code = ''; this.host = false; this.side = 0; this.err = ''; }
  async connect() {
    if (this.state === 'on' || this.state === 'wait') return; this.state = 'wait'; this.change(); let r = null; try { r = await room(); } catch {}
    if (!r) { this.state = 'none'; this.change(); return; } this.room = r; const dead = () => { this.state = 'none'; this.leave(); }; r.onConnection((on) => { this.state = on ? 'on' : this.state === 'on' ? 'lost' : 'wait'; this.change(); }, dead); r.onPeers(() => { if (!this.R) this.change(); }, dead);
  }
  /** games waiting for players */
  games() { if (!this.room) return []; const me = this.room.peers().find((p) => p.sameTab), L = []; for (const p of this.room.peers()) { const g = p.presence && p.presence.g; if (p !== me && g && typeof g === 'object' && /^[A-Z]{4}$/.test(g.c)) L.push({ code: g.c, name: nice(g.n), n: g.k | 0, live: !!g.s }); } return L; }
  async enter(code, name, host) { this.err = ''; try { this.R = await this.room.join('cm-' + code.toLowerCase()); } catch { this.err = 'Không vào được phòng này. Hãy thử lại.'; this.change(); return false; } this.code = code; this.host = host; this.name = nice(name) || 'Người chơi'; this.side = host ? 0 : 1; this.R.presence({ n: this.name, h: host ? 1 : 0, t: this.side, at: Date.now() }); this.R.onPeers(() => this.sync(), () => { this.R = null; this.onLost && this.onLost(); this.change(); }); this.sync(); return true; }
  open(name) { return this.enter(Array.from({ length: 4 }, () => AB[Math.floor(Math.random() * AB.length)]).join(''), name, true); }
  sync() { if (!this.R) return; const P = this.players(); if (this.host) this.room.presence({ g: { c: this.code, n: this.name, k: P.length, s: this.live ? 1 : 0 } }).catch(() => {}); else { const h = this.R.peers().find((p) => p.presence.h); if (h) { this.met = true; this.cfg = h.presence.cfg || null; this.go = h.presence.go || null; } } this.onPeers && this.onPeers(P); if (!this.live) this.change(); }
  /** everyone in the room, host first, at most four take part */
  players() { return !this.R ? [] : this.R.peers().filter((p) => p.presence && p.presence.n !== undefined).map((p) => ({ peer: p.peer, me: p.sameTab, name: nice(p.presence.n) || 'Người chơi', host: !!p.presence.h, side: p.presence.t ? 1 : 0, at: +p.presence.at || 0, ready: p.presence.go === undefined ? 0 : p.presence.go, raw: p.presence })).sort((a, b) => b.host - a.host || a.at - b.at || (a.peer < b.peer ? -1 : 1)).slice(0, 4); }
  set(o) { if (this.R) this.R.presence(o).catch(() => {}); }
  leave() { const R = this.R; this.R = null; this.live = false; this.go = this.cfg = null; this.met = false; if (R) R.leave().catch(() => {}); if (this.room) this.room.presence({ g: null }).catch(() => {}); this.change(); }
}
