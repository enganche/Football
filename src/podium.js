// After a final: the winners on the stage, the captain takes the cup and lifts it, paper rain, one picture of the whole side.
// It works like the opening (intro.js): shots with people, a camera and a caption; any button goes on to the result.
import { skipper } from './teams.js';
import * as THREE from 'three';
import { Intro } from './intro.js';
import { COMPS, say, markUrl } from './comps.js';
import { crestUrl, compArt } from './art.js';
import { makeTrophy, calmDown } from './trophy.js';
import { clips } from './player-model.js';
import { Music } from './music.js';
import { Sound } from './audio.js';

const lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), _v = new THREE.Vector3();
const Z = 4, H1 = .42, H2 = .84, FRONT = [0, 1.05, -1.05, 2.1, -2.1], BACK = [.55, -.55, 1.6, -1.6, 2.65, -2.65];
/** a final of a competition that has been won and may be shown */
export const honours = (fx, m) => !!(fx && fx.final && fx.comp && COMPS[fx.comp] && !fx.pensOnly && m.winner() !== null);

export class Podium extends Intro {
  constructor(view, match, o) { super(view, match, o); }
  tunes() { Music.ready(this.pack.tune, this.comp, 8.4); }
  begin(ink) { super.begin(ink); this.set.visible = true; }
  get win() { return this.m.winner(); }
  full() { return [this.herald(3), this.take(2.5), this.lift(5.6), this.face(3.6), this.photo(5)]; }
  brief() { return [this.lift(5), this.photo(4)]; }
  build() {
    const q = COMPS[this.comp], [c, a, l, d] = q.c, G = this.set = new THREE.Group(); G.visible = false; this.junk = []; this.v.scene.add(G); const mark = compArt(this.comp).mark, T = this.m.teams[this.win], k = this.o.kits[this.win];
    const cvs = (w, h, f) => { const e = document.createElement('canvas'); e.width = w; e.height = h; f(e.getContext('2d'), w, h); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.junk.push(t); return t; }, mat = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: .75, ...o }); this.junk.push(m); return m; }, add = (g, m, x, y, z) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; this.junk.push(g); G.add(e); return e; };
    const face = `${q.face[1]} 92px "${q.face[0]}","Barlow Condensed",sans-serif`, word = say(this.comp, q.word), text = (g, t, x, y, w, col, f = face) => { g.font = f; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y, w); };
    const front = cvs(1024, 96, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, 10, w, h - 20); for (let i = 0; i < 3; i++) text(g, word, w * (i + .5) / 3, h / 2 + 2, w / 3 - 60, l, face.replace('92px', '46px')); });
    const wall = cvs(1024, 400, (g, w, h) => { const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, c); s.addColorStop(.5, d); s.addColorStop(1, c); g.fillStyle = s; g.fillRect(0, 0, w, h); if (mark) { g.globalAlpha = .22; for (let y = 0; y < 4; y++) for (let x = 0; x < 9; x++) g.drawImage(mark, x * 126 + (y % 2 ? -40 : 22), y * 104 + 12, 62, 62); g.globalAlpha = 1; } g.fillStyle = a; g.fillRect(0, h - 14, w, 14); g.fillRect(0, 0, w, 14); const f = '800 112px "Archivo","Be Vietnam Pro",sans-serif'; text(g, 'VÔ', w * .27, 92, w * .3, l, f); text(g, 'ĐỊCH', w * .74, 92, w * .34, l, f); });
    const dark = mat({ color: c, roughness: .6 }), fm = mat({ map: front, emissive: '#ffffff', emissiveMap: front, emissiveIntensity: .22 }), rim = mat({ color: a, emissive: a, emissiveIntensity: .3 });
    add(new THREE.BoxGeometry(7.4, H1, 3.4), [dark, dark, dark, dark, fm, dark], 0, H1 / 2, Z); add(new THREE.BoxGeometry(7.4, H2 - H1, 1.3), dark, 0, H1 + (H2 - H1) / 2, Z - 1.05); add(new THREE.BoxGeometry(7.5, .05, .08), rim, 0, H1, Z + 1.7);
    const w = add(new THREE.BoxGeometry(8.4, 3.3, .14), [dark, dark, dark, dark, mat({ map: wall, emissive: '#ffffff', emissiveMap: wall, emissiveIntensity: .3 }), dark], 0, 1.65 + .1, Z - 1.95); w.receiveShadow = false; for (const x of [-4.3, 4.3]) add(new THREE.BoxGeometry(.16, 3.7, .2), mat({ color: k.a }), x, 1.85, Z - 1.95);
    this.plinth = new THREE.Group(); const p0 = add(new THREE.CylinderGeometry(.24, .29, .98, 24), mat({ color: c, roughness: .4 }), 0, .49, 0), p1 = add(new THREE.CylinderGeometry(.26, .26, .05, 24), rim, 0, .98, 0); this.plinth.add(p0, p1); this.plinth.position.set(0, H1, Z + 1.05); G.add(this.plinth);
    const cup = this.prize = makeTrophy(this.comp, this.v.r, COMPS[this.comp].ribbons && [0, 1].map(() => COMPS[this.comp].ribbons[this.win])); if (COMPS[this.comp].ribbons) calmDown(cup); cup.scale.setScalar(1.15); cup.traverse((e) => { if (e.isMesh) { e.castShadow = true; this.junk.push(e.geometry, e.material); } }); G.add(cup);
    const L = T.players.filter((p) => !p.off), cap = L.find(skipper) || L[0]; this.squad = [cap, ...L.filter((p) => p !== cap).sort((x, y) => (x.k ? 1 : 0) - (y.k ? 1 : 0))].map((p) => ({ p, get r() { return this.v0.rigs.get(p); }, v0: this.v })); this.captain = this.squad[0];
  }
  // ---- people on the stage. joy: 0 calm, 1 jumping
  crew(dt, joy, held) {
    const on = new Set(this.squad.map((q) => q.r)); for (const r of this.v.rigs.values()) r.out = !on.has(r); for (const o of this.v.officials) o.rig.root.position.set(0, -20, 200); const t = this.t;
    this.squad.forEach((q, n) => { const front = n < 5, x = front ? FRONT[n] : BACK[n - 5] ?? 0, z = front ? Z + (n ? .32 : .55) : Z - .95, up = n && joy ? Math.max(0, Math.sin(t * (6.1 + n % 3 * .5) + n * 1.9)) * .20 * joy : 0; this.put(q.r, x, z, -x * .07 + (n && joy ? Math.sin(t * 2 + n) * .12 : 0), 0, dt, !n && held ? 'h_lift' : n % 3 === 1 ? 'h_stand' : 'h_hips', n ? (x > 0 ? -.35 : .35) * (joy ? .6 : 1) : 0, null); q.r.root.position.y = (front ? H1 : H2) + up;
      if (n && joy) { q.next = (q.next ?? n * .13) - dt; if (q.next < 0) { q.next = 1.5 + (n * 7 % 5) * .35; q.r.play(['fist', 'h_clap', 'fist', 'h_call'][n % 4], n % 4 === 3 ? { right: 1, in: .15, out: .3 } : { upper: 1, in: .15, out: .3 }); } } });
    if (held) { const r = this.captain.r, b = clips().h_lift.ball; r.root.updateMatrixWorld(true); this.prize.position.copy(_v.set(...b.p)).applyMatrix4(r.bones[b.bone].matrixWorld); this.prize.position.y -= .04; this.prize.rotation.y = .3 + t * .2; } else { this.prize.position.set(0, H1 + 1.005, Z + 1.05); this.prize.rotation.y = .4 + t * .3; } this.plinth.visible = !held;
  }
  paper() { const k = this.o.kits[this.win], C = COMPS[this.comp].c; this.v.confetti(1, [C[1], k.a, k.b, '#ffffff'], [0, Z]); }
  shot(d, tag, on, joy, held, cam, near = true) { return { d, tag, on, pose: (dt) => this.crew(dt, joy, held), cam, near }; }
  herald(d) { return this.shot(d, 'title', () => { this.hide(); this.card(this.crown()); Music.theme(this.pack.tune, this.comp, 8.4); this.crowd = 1; }, .5, false, (u) => { const k = ease(u); return [[lerp(-17, -9, k), lerp(9.5, 4.6, k), lerp(27, 17, k)], [0, lerp(1.6, 1.5, k), Z], 38]; }, false); }
  take(d) { return this.shot(d, 'cup', () => { this.hide(); this.card(this.strap(COMPS[this.comp].prize, [this.captain.p.info.name])); }, 0, false, (u) => [[lerp(1.5, .8, u), H1 + lerp(1.35, 1.5, u), Z + lerp(3.1, 2.75, u)], [0, H1 + 1.32, Z + .8], 34]); }
  lift(d) { return this.shot(d, 'lift', () => { this.hide(); this.card(''); this.paper(); Sound.goal(1); this.crowd = 1.3; }, 1, true, (u) => { const k = ease(Math.min(1, u * 1.3)); return [[lerp(-1.6, 1.4, u), lerp(1.7, 1.5, k), Z + lerp(6.4, 8.6, k)], [0, lerp(2, 1.75, k), Z], lerp(30, 38, k)]; }); }
  face(d) { return this.shot(d, 'face', () => { this.hide(); this.paper(); this.card(this.strap('Đội trưởng', [this.captain.p.info.name])); }, 1, true, (u) => [[lerp(1.7, .7, u), H1 + 1.15, Z + lerp(3.6, 3.2, u)], [0, H1 + 1.72, Z + .5], 38]); }
  photo(d) { return this.shot(d, 'photo', () => { this.hide(); this.card(this.result()); }, .7, true, (u) => [[0, 1.75, Z + lerp(9.6, 8.9, u)], [0, 1.72, Z], 36]); }
  // ---- captions
  crown() { const T = this.m.teams[this.win].src, q = COMPS[this.comp]; return `<div class="chm"><img src="${crestUrl(T.id)}" alt=""><div><span><img src="${markUrl(this.comp)}" alt="">${esc(say(this.comp, q.word))}</span><b>${esc(T.name)}</b><i>Nhà vô địch</i></div></div>`; }
  result() { const m = this.m, h = this.o.fx.home ? 1 : 0, [A, B] = [m.teams[h], m.teams[1 - h]], p = m.pens && m.pens.log.map((L) => L.filter(Boolean).length); return `<div class="chm r"><img src="${crestUrl(m.teams[this.win].src.id)}" alt=""><div><span><img src="${markUrl(this.comp)}" alt="">${esc(COMPS[this.comp].prize)}</span><b>${esc(m.teams[this.win].src.name)}</b><i>${esc(A.src.name)} ${A.score}\u00a0:\u00a0${B.score} ${esc(B.src.name)}${p ? `, luân\u00a0lưu\u00a0${p[h]}\u00a0:\u00a0${p[1 - h]}` : ''}</i></div></div>`; }
}
