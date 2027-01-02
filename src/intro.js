// The minutes before kick-off as television shows them: the ground and a title card, the walk out, the line-up (or the anthems of two
// national sides), both teams, then the first whistle. Any button goes straight to the match.
// The players are the match's own: they are only moved about here, and the first frame of the match puts them back.
import * as THREE from 'three';
import { COMPS, look, say, markUrl, bgUrl, compOf } from './comps.js';
import { packOf } from './packs.js';
import { crestUrl, compArt, flagUrl, flagImg } from './art.js';
import { ground } from './grounds.js';
import { TIMES } from './stadium.js';
import { makeTrophy, calmDown } from './trophy.js';
import { danger } from './roles.js';
import { NATIONS } from './cards.js';
import { retire } from './shaders.js';
import { Music } from './music.js';
import { skipper } from './teams.js';

const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nat = (t) => t.lg === 'nat' && t.nat !== undefined, cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const LINE = 13, GAP = .82; /* where the teams line up, and how far apart they stand */
const HOLD = ['h_stand', 'h_hips', 'h_stand', 'h_stand', 'h_hips'];
/** which show a match gets. 0: none, 1: title and kick-off, 2: everything */
export const showFor = (fx, T, level) => !level || !fx || fx.start || fx.pensOnly ? 0 : level;

export class Intro {
  /** o: {fx, level, kits, ground, time, touch, box} — fx.home: 0 when my side plays at home */
  constructor(view, match, o) {
    this.v = view; this.m = match; this.o = o; const fx = o.fx, h = fx.home ? 1 : 0; this.comp = fx.comp || ''; this.pack = packOf(this.comp); this.side = [match.teams[h], match.teams[1 - h]]; this.kit = [o.kits[h], o.kits[1 - h]]; this.anthem = this.side.every((T) => nat(T.src)); this.t = this.st = 0; this.at = -1; this.over = false; this.box = o.box;
    // captain next to the referee, then the keeper, then the others
    this.tall = view.cam.aspect < 1; this.tunes();
    this.row = this.side.map((T) => { const L = T.players.filter((p) => !p.off), c = L.find(skipper) || L[0], g = L.find((p) => !p.k); return [c, g, ...L.filter((p) => p !== c && p !== g)].filter(Boolean).map((p) => ({ p, get r() { return view.rigs.get(p); } })); });
    this.star = this.side.map((T) => { const p = danger(T)[0] || T.players[9]; return { p, get r() { return view.rigs.get(p); } }; }); this.shots = o.level > 1 ? this.full() : this.brief(); this.build();
  }
  /** the tunes are written while the loading screen is still up */
  tunes() { const full = this.o.level > 1; Music.ready(this.pack.tune, this.comp || 'own', full ? 8.4 : 5); if (full && this.anthem) for (const T of this.side) Music.ready('anthem', T.src.id, 7.4); }
  brief() { return [this.title(3.2), this.kick(2.2)]; }
  full() { const fin = this.o.fx.final, L = [this.title(3.7), this.walk(this.anthem ? 4 : 4.8)]; if (fin) L.push(this.cup(2.8)); if (this.anthem) L.push(...this.sing(1), ...this.sing(0)); else L.push(this.lines(8.4)); L.push(this.sheet(0, 4.1), this.sheet(1, 4.1), this.kick(2.4)); return L; }

  // ---- what stands on the grass: a gate, a mat or two flags, the trophy on the day of the final
  build() {
    const G = this.set = new THREE.Group(), q = this.comp && COMPS[this.comp], [c, a, l, d] = q ? q.c : ['#0b0f16', '#c9f73f', '#ffffff', '#223047'], full = this.o.level > 1; G.visible = false; this.junk = []; this.v.scene.add(G); if (!full) return;
    const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.junk.push(t); return t; }, mat = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: .8, ...o }); this.junk.push(m); return m; }, add = (g, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; this.junk.push(g); G.add(k); return k; };
    const mark = this.comp && compArt(this.comp).mark, face = q ? `${q.face[1]} 78px "${q.face[0]}","Barlow Condensed",sans-serif` : '800 78px "Archivo",sans-serif', word = q ? say(this.comp, q.word) : 'CHÍN MƯƠI';
    // the gate they come through
    const W = 6.4, H = 3.3, beam = tex(cvs(1024, 128, (g, w, h) => { const k = g.createLinearGradient(0, 0, w, 0); k.addColorStop(0, d); k.addColorStop(.5, c); k.addColorStop(1, d); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = a; g.fillRect(0, h - 12, w, 12); g.fillStyle = l; g.font = face; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, w / 2 + (mark ? 46 : 0), h / 2 - 2, w - 260); if (mark) { const n = Math.min(w - 260, g.measureText(word).width); g.drawImage(mark, w / 2 - n / 2 - 60, 12, 92, 92); } })), post = tex(cvs(128, 512, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, c); k.addColorStop(1, d); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = a; g.fillRect(0, 0, 10, h); g.fillRect(w - 10, 0, 10, h); if (mark) for (const y of [110, 330]) g.drawImage(mark, 24, y, 80, 80); }));
    const gate = this.gate = new THREE.Group(); gate.position.set(0, 0, 32.4); G.add(gate); const glow = (t) => mat({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .32, side: THREE.DoubleSide }), bm = glow(beam), pm = glow(post), put = (g, m, x, y, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = true; this.junk.push(g); gate.add(k); return k; }, kind = this.pack.gate;
    if (kind === 'ring' || kind === 'arch') { const r = W / 2 + .2, n = 40, a0 = kind === 'ring' ? -.62 : 0, a1 = Math.PI - a0, g = new THREE.CylinderGeometry(r, r, .9, n, 1, true, a0, a1 - a0); g.rotateX(Math.PI / 2); g.rotateZ(-Math.PI / 2); g.scale(1, kind === 'arch' ? 1.18 : 1, 1); put(g, bm, 0, kind === 'ring' ? 1.75 : .02); for (const e of [-.46, .46]) { const t = new THREE.TorusGeometry(r, .085, 8, n, a1 - a0); t.rotateZ(a0); t.scale(1, kind === 'arch' ? 1.18 : 1, 1); put(t, mat({ color: a, emissive: a, emissiveIntensity: .35 }), 0, kind === 'ring' ? 1.75 : .02, e); } }
    else { for (const x of [-1, 1]) put(new THREE.BoxGeometry(.8, H, .8), pm, x * W / 2, H / 2); if (kind === 'peak') { const s = new THREE.Shape(); s.moveTo(-W / 2 - .4, 0); s.lineTo(-W / 2 - .4, .7); s.lineTo(0, 1.75); s.lineTo(W / 2 + .4, .7); s.lineTo(W / 2 + .4, 0); s.lineTo(0, .5); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: false }), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 - p.getX(i) / (W + .8), cl(.5 + (p.getY(i) - .75) * .55, .02, .98)); g.translate(0, H, -.4); put(g, bm, 0, 0); } else put(new THREE.BoxGeometry(W + .8, .95, .8), bm, 0, H + .4); }
    // on the grass
    if (this.anthem) this.flags = this.side.map((T, i) => { const im = flagImg(T.src.nat), t = tex(cvs(480, 320, (g, w, h) => { if (im) g.drawImage(im, 0, 0, w, h); else { g.fillStyle = this.kit[i].a; g.fillRect(0, 0, w, h); } })), g = new THREE.PlaneGeometry(10.5, 7, 21, 14); g.rotateX(-Math.PI / 2); const k = add(g, mat({ map: t, roughness: .95 }), i ? 8.4 : -8.4, .1, 3.2); k.castShadow = false; return k; });
    const round = tex(cvs(512, 512, (g, w) => { const r = w / 2; g.beginPath(); g.arc(r, r, r - 2, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 22; g.strokeStyle = a; g.beginPath(); g.arc(r, r, r - 24, 0, 7); g.stroke(); g.lineWidth = 5; g.strokeStyle = l; g.beginPath(); g.arc(r, r, r - 46, 0, 7); g.stroke(); if (mark) g.drawImage(mark, r - 150, r - 150, 300, 300); else { g.fillStyle = a; g.font = '800 210px "Archivo",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('90', r, r + 14); } })), dk = new THREE.CircleGeometry(this.anthem ? 3 : 8.6, 48); dk.rotateX(-Math.PI / 2); this.mat = add(dk, mat({ map: round, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), 0, .03, this.anthem ? 3.2 : 0); this.mat.castShadow = false;
    if (this.o.fx.final && this.comp) { const s = new THREE.Group(), base = add(new THREE.CylinderGeometry(.27, .33, 1.02, 24), mat({ color: c, roughness: .4 }), 0, .51, 0), rim = add(new THREE.CylinderGeometry(.29, .29, .05, 24), mat({ color: a, roughness: .3, metalness: .6 }), 0, 1.02, 0), cup = makeTrophy(this.comp, this.v.r, q.ribbons); if (q.ribbons) calmDown(cup); cup.scale.setScalar(1.25); cup.position.y = 1.04; cup.traverse((k) => { if (k.isMesh) { k.castShadow = true; this.junk.push(k.geometry, k.material); } }); s.add(base, rim, cup); s.position.set(0, 0, 19.6); G.add(s); this.trophy = s; this.cupMesh = cup; }
  }

  // ---- shots: d seconds, on() once, pose(dt, u, t) for the people, cam(u, t) -> [from, to, angle]
  title(d) { return { d, tag: 'title', on: () => { this.hide(); this.card(this.titleCard()); if (this.o.level > 1 || this.anthem) Music.theme(this.pack.tune, this.comp || 'own', this.o.level > 1 ? 8.4 : 5); }, pose: () => this.lineUp(1), cam: (u) => { const k = ease(u); return [[lerp(-34, -20, k), lerp(25, 19.5, k), 45], [lerp(-3, 0, k), 0, lerp(-9, -3, k)], 40]; }, near: false }; }
  walk(d) {
    return { d, tag: 'walk', on: () => { this.hide(); this.card(this.strap('Đội trưởng', this.row.map((L) => L[0].p.info.name))); if (this.o.fx.final) this.v.confetti(1, this.kit.map((k) => k.a)); },
      pose: (dt, u, t) => { const go = t * 1.32, z0 = 20.2 - go; const V = 1.32; this.put(this.ref(0), 0, z0 - 1.6, Math.PI, V, dt); this.put(this.ref(1), -.95, z0 - .7, Math.PI, V, dt); this.put(this.ref(2), .95, z0 - .7, Math.PI, V, dt); this.row.forEach((L, i) => L.forEach((q, n) => this.put(q.r, (i ? 1 : -1) * (1.15 + Math.sin(n * 2.1) * .07), z0 + n * 1.16 + Math.sin(n * 5) * .1, Math.PI + Math.sin(n * 3 + t * .8) * .03, V, dt, 'idle', Math.sin(t * .7 + n * 1.7 + i) * .35))); },
      cam: (u) => this.o.fx.final ? [[lerp(-3.4, -2.6, u), 1.5, lerp(13.4, 10.6, u)], [lerp(.2, .5, u), 1.35, 21], 44] : u < .52 ? [[lerp(4.6, 4.1, u), 1.15, lerp(16.8, 14.4, u)], [-.3, 1.45, lerp(23, 21, u)], 42] : [[lerp(-5.2, -4.4, u), lerp(2.3, 1.9, u), lerp(12.2, 10.6, u)], [.4, 1.2, lerp(21.5, 19, u)], 37], near: true, cut: this.o.fx.final ? 0 : .52 };
  }
  cup(d) { return { d, tag: 'cup', on: () => { this.hide(); this.card(this.strap(COMPS[this.comp].prize, [this.o.fx.stage || COMPS[this.comp].kind])); }, pose: (dt, u, t) => { this.lineUp(1, dt); if (this.cupMesh) this.cupMesh.rotation.y = .5 + t * .28; }, cam: (u) => [[lerp(.85, .35, u), lerp(1.28, 1.42, u), 19.6 + lerp(1.9, 1.62, u)], [0, 1.34, 19.6], 34], near: false, low: 1 }; }
  /** along the row, home side first */
  lines(d) { return { d, tag: 'lines', on: () => { this.hide(); this.card(this.comp ? this.strap(COMPS[this.comp].slogans[1] || '', []) : this.strap(ground(this.o.ground).city, [ground(this.o.ground).name])); }, pose: (dt) => this.lineUp(1, dt), cam: (u) => { const k = ease(u) * .3 + u * .7; return [[lerp(-7.6, 6.9, k), 1.68, LINE + 4.4], [lerp(-6, 5.6, k), 1.3, LINE], 36]; }, near: false }; } /* a walking pace, time to look at each of them */
  /** one anthem: first the whole side behind its flag, then face after face */
  sing(i) {
    const T = this.side[i].src, s = i ? 1 : -1, all = this.row[i].length; return [
      { d: 2.4, tag: 'flag', on: () => { this.hide(); this.card(this.hymn(T)); Music.anthem(T.id, 7.4); this.crowd = 1.05; }, pose: (dt) => this.lineUp(1, dt, i), cam: (u) => [[s * lerp(13.5, 11.5, u), lerp(3.1, 2.5, u), LINE + 9.5], [s * 5.2, .95, LINE - 3.5], 40], near: false },
      { d: 5, tag: 'sing', on: () => {}, pose: (dt) => this.lineUp(1, dt, i), cam: (u) => { const k = ease(u) * .5 + u * .5, x = s * (1.75 + lerp(0, (all - 1) * GAP * .62, k)); return [[x + s * .55, 1.66, LINE + (this.tall ? 3.3 : 2.45)], [x, this.tall ? 1.4 : 1.57, LINE], 27]; }, near: false }];
  }
  sheet(i, d) {
    const q = this.star[i], s = i ? 1 : -1; return { d, tag: 'sheet', on: () => { this.hide(); this.card(this.sheetCard(i)); if (i === 0) this.crowd = .7; q.r.reset(); this.posed = 0; }, pose: (dt, u, t) => { this.others(q.r); if (!this.posed && t > .9) { this.posed = 1; q.r.play(['h_clap', 'h_badge', 'h_call'][q.p.info.number % 3], q.p.info.number % 3 ? { right: 1, in: .3, out: .4 } : { upper: 1, in: .3, out: .4 }); } this.put(q.r, 0, -6, s * -.32 + Math.sin(t * .6) * .05, 0, dt, q.p.info.number % 2 ? 'h_cross' : 'h_hips', s * .2); },
      cam: (u) => { const k = lerp(0, .22, u); if (this.tall) return [[s * k, 1.1, -1.9], [0, .42, -6], 40]; const w = Math.max(1, 1.5 / this.v.cam.aspect), x = s * -.74 * w; return [[x + s * k, 1.28, -6 + 3.05 * w], [x, 1.08, -6], 40]; }, near: false };
  }
  kick(d) { return { d, tag: 'kick', on: () => { this.hide(); this.card(''); this.box.classList.add('kick'); this.o.big(true); this.release(); this.crowd = 1; }, live: true }; }

  // ---- people
  ref(i) { return this.v.officials[i].rig; }
  put(r, x, z, yaw, speed, dt, stance = 'idle', look = 0, over = null) { if (!r) return; r.out = false; r.root.visible = true; r.root.position.set(x, 0, z); r.root.rotation.set(0, yaw, 0); if (dt || !r.set0) { r.set0 = 1; r.update(dt || .001, { speed, rel: 0, stance, over, look }); } }
  /** nobody but this one */
  others(only) { for (const r of this.v.rigs.values()) r.out = r !== only; for (const o of this.v.officials) o.rig.root.position.set(0, -20, 200); }
  /** both sides and the officials in one row, facing the main stand. who: the side whose anthem is played */
  lineUp(f, dt = 0, who = -1) {
    const t = this.t; [1, 0, 2].forEach((k, n) => this.put(this.ref(k), (n - 1) * .8, LINE, 0, 0, dt, 'h_stand', Math.sin(t * .5 + n) * .1)); this.row.forEach((L, i) => { const s = i ? 1 : -1; L.forEach((q, n) => { const on = who === i, x = s * (1.75 + n * GAP), a = t * .55 + n * 1.9 + i; this.put(q.r, x + (on ? Math.sin(t * 1.15 + i) * .022 : 0), LINE + Math.sin(n * 7) * .05, Math.sin(n * 4) * .05, 0, dt, on ? 'h_stand' : who < 0 ? HOLD[(n + i) % 5] : 'h_stand', on ? Math.sin(a) * .06 : Math.sin(a) * .28, null); if (on) this.heart(q.r, dt, n); }); });
  }
  /** right hand on the chest for as long as the anthem lasts */
  heart(r, dt, n) { if (n % 4 !== 3 && (!r.act || r.act.name !== 'h_badge')) r.play('h_badge', { right: 1, in: .5, out: .5, hold: true, start: .55, rate: .0001 }); }
  /** hand the players back to the match */
  release() { for (const r of this.v.rigs.values()) { r.reset(); r.sx = undefined; r.out = false; r.set0 = 0; } for (const o of this.v.officials) { o.rig.reset(); o.rig.set0 = 0; o.rig.at = null; o.vx = o.vz = 0; } for (const a of this.v.lines) a.calm(); this.set.visible = false; this.v.nearOn = undefined; this.v.close = false; this.v.focusX = this.v.focusZ = undefined; this.v.r.toneMappingExposure = this.v.st.T.exp; this.v.cut(); }

  // ---- captions
  hide() { this.box.classList.remove('kick'); }
  card(html) { const e = this.box.firstChild; if (!e) return; if (this.old) this.old.remove(); const n = document.createElement('div'); n.className = 'tv'; n.innerHTML = html; this.old = null; for (const o of [...e.children]) { o.classList.add('bye'); this.old = o; setTimeout(() => o.remove(), 260); } if (html) e.append(n); }
  place() { const D = ground(this.o.ground); return `<div class="plc"><b>${esc(D.name)}</b><span>${esc(D.city)} · ${(TIMES[this.o.time] || TIMES.day).name}</span></div>`; }
  head(stage) { const q = COMPS[this.comp]; return q ? `<div class="tmk"><img src="${markUrl(this.comp)}" alt=""><b>${esc(say(this.comp, q.word))}</b><span>${esc(stage || q.kind)}</span></div>` : `<div class="tmk"><img src="/icons/mark.svg" alt=""><b>GIAO HỮU</b><span>${this.side.every((T) => nat(T.src)) ? 'Đội tuyển quốc gia' : this.o.fx.duo ? 'Hai người chơi' : 'Câu lạc bộ'}</span></div>`; }
  titleCard() { const cut = this.pack.title === 'board', letters = (s) => cut ? [...s].map((c, i) => `<i style="--i:${i}">${c === ' ' ? '&nbsp;' : esc(c)}</i>`).join('') : esc(s); return `<div class="tt t-${this.pack.title}"><div class="bg"></div>${this.head(this.o.fx.stage)}${this.side.map((T, i) => `<div class="sd sd${i}"><img src="${nat(T.src) ? flagUrl(T.src.nat) : crestUrl(T.src.id)}" class="${nat(T.src) ? 'fl' : ''}" alt=""><em>${esc(T.src.short)}</em><b>${letters(T.src.name)}</b></div>`).join('')}<div class="x"></div>${this.place()}</div>`; }
  strap(top, L) { return `<div class="sp">${this.comp ? `<img src="${markUrl(this.comp)}" alt="">` : ''}<div><span>${esc(top)}</span>${L.map((n) => `<b>${esc(n)}</b>`).join('')}</div></div>`; }
  hymn(T) { return `<div class="hy"><img src="${flagUrl(T.nat)}" alt=""><div><span>Hát quốc ca</span><b>${esc(T.name)}</b></div><i></i><i></i><i></i><i></i><i></i></div>`; }
  sheetCard(i) {
    const T = this.side[i], g = (r) => r === 'GK' ? 0 : /B$/.test(r) ? 1 : /M$/.test(r) && !/^[LR]M|AM$/.test(r) ? 2 : /^[LR]M|AM$/.test(r) ? 3 : 4, L = T.players.filter((p) => !p.off), rows = [0, 1, 2, 3, 4].map((k) => L.filter((p) => g(p.role) === k).sort((a, b) => a.fz - b.fz)).filter((q) => q.length), s = this.star[i].p;
    const one = (p) => `<li style="--x:${(50 + p.fz * 44).toFixed(1)}%;--y:${cl(88 - (p.k ? (p.fx + 1) / 1.6 * 82 : -4), 4, 92).toFixed(1)}%"${skipper(p) ? ' class="c"' : ''}><i>${p.info.number}</i><b>${esc(p.info.name)}</b></li>`;
    return `<div class="sh l-${this.pack.sheet} sd${i}" style="--k:var(--h${i});--kf:var(--g${i})"><div class="thd"><img src="${crestUrl(T.src.id)}" alt=""><b>${esc(T.src.name)}</b><span>${esc(T.form)}</span></div><div class="xi">${rows.map((q) => `<ul>${q.map(one).join('')}</ul>`).join('')}</div><div class="tbn"><span>Dự bị</span>${T.bench.slice(0, 7).map((p) => `${p.number} ${esc(p.name)}`).join(', ')}</div></div><div class="sr sd${i}" style="--k:var(--h${i});--kf:var(--g${i})"><i>${s.info.number}</i><b>${esc(s.info.name)}</b><span>${esc(s.mi.role.name)}</span></div>`;
  }

  // ---- time
  get left() { return this.shots.slice(Math.max(0, this.at) + 1).reduce((s, q) => s + q.d, 0) + (this.at < 0 ? 0 : this.shots[this.at].d - this.st); }
  begin(ink) {
    const f = this.o.fx, e = this.box, q = COMPS[this.comp]; e.style.cssText = `${q ? look(this.comp) + `;--bg:url(${new URL(bgUrl(this.comp), document.baseURI).href})` : '--ca:#c9f73f;--cb:#0b0f16;--cl:#fff;--cd:#223047;--ink2:#0b0f16;--w:Archivo,sans-serif;--ww:800;--ws:.9;--bg:none'};--h0:${this.kit[0].a};--h1:${this.kit[1].a};--g0:${ink(this.kit[0].a)};--g1:${ink(this.kit[1].a)}`;
    e.dataset.comp = this.comp || 'own'; e.className = 'pre'; e.innerHTML = `<div class="tvs"></div><p class="skip">${this.o.touch ? 'Chạm để bỏ qua' : 'Bấm phím bất kỳ để bỏ qua'}</p>`; e.hidden = false; const v = this.v; v.marks.hide(); v.aimDot.visible = false; this.set.visible = this.shots.length > 2; this.next();
  }
  next() { this.at++; this.st = 0; const q = this.shots[this.at]; if (!q) return this.end(); q.on(); }
  /** a cut inside the walk-out is a plain cut; between two parts of the show the competition's own wipe goes over the picture */
  frame(dt) {
    let q = this.shots[this.at]; this.t += dt; this.st += dt; if (q.sync !== undefined) { const a = Music.at(); if (a !== null) this.st = Math.max(this.st, a - q.sync); } const to = this.shots[this.at + 1], plain = !to || (q.tag === 'flag' && to.tag === 'sing'); if (!plain && !this.wi && this.st > q.d - .24) { this.wi = 1; this.o.wipe(1); }
    if (this.st >= q.d) { this.next(); if (this.over) return; q = this.shots[this.at]; this.wi = 0; if (!plain) this.o.wipe(0); } const v = this.v, u = cl(this.st / q.d, 0, 1); if (q.live) { v.frame(dt, 1); return; }
    v.t += dt; v.fn++; v.dt = dt; const dim = this.pack.dim && q.tag === 'title' && v.st.night ? lerp(.22, 1, ease(cl((this.st - .3) / 1.5, 0, 1))) : 1; v.r.toneMappingExposure = v.st.T.exp * dim; this.stage(q); if (this.flags) this.flags.forEach((f, i) => { f.visible = q.tag !== 'sheet' && q.tag !== 'walk'; if (f.visible && q.tag === 'flag') this.ripple(f, i); });
    q.pose(dt, u, this.st); v.ball.position.set(0, .11, 0); const [P, L, fov] = q.cam(u, this.st), c = v.cam, f = fov * (c.aspect < 1.2 ? 1.25 : 1); c.position.set(...P); if (Math.abs(c.fov - f) > .01) { c.fov = f; c.updateProjectionMatrix(); } c.lookAt(...L); v.nearOn = q.near; v.close = q.tag !== 'title'; v.focusX = L[0]; v.focusZ = L[2]; v.finish(dt);
  }
  /** what stands on the grass in this shot */
  stage(q) { if (this.gate) this.gate.visible = q.tag === 'walk'; if (this.mat) this.mat.visible = !/cup|sheet/.test(q.tag); if (this.trophy) { this.trophy.visible = /walk|cup/.test(q.tag); q.tag === 'walk' ? this.trophy.position.set(-2.7, 0, 16.2) : this.trophy.position.set(0, 0, 19.6); } }
  ripple(f, i) { const p = f.geometry.attributes.position, A = p.array, t = this.t * 3 + i * 2; for (let k = 0; k < A.length; k += 3) A[k + 1] = Math.sin(A[k] * .9 + t) * .07 + Math.sin(A[k + 2] * 1.4 - t * .8) * .05 + .05; p.needsUpdate = true; f.geometry.computeVertexNormals(); }
  /** every button does this; the first half second does not count, so that the press which started the match is not taken for it */
  skip() { if (this.t < .5 || this.over) return; if (this.shots[this.at].live) { this.end(); return; } this.o.wipe(); this.release(); this.end(); }
  end() { if (this.over) return; this.over = true; if (this.set.visible) this.release(); Music.stop(); this.box.hidden = true; this.box.innerHTML = ''; this.box.className = ''; this.box.dataset.comp = ''; this.o.big(false); this.clear(); this.o.done(); }
  clear() { this.v.scene.remove(this.set); this.v.nearOn = undefined; for (const x of this.junk) if (x.isMaterial) retire(x); else x.dispose(); this.junk = []; }
  /** the match was left in the middle of it */
  drop() { if (this.over) return; this.over = true; Music.stop(); this.box.hidden = true; this.box.innerHTML = ''; this.box.className = ''; this.box.dataset.comp = ''; this.o.big(false); this.v.r.toneMappingExposure = this.v.st.T.exp; this.clear(); }
}
