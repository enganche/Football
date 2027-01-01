// App shell: loading, screens, fixed-step loop, events -> sound and HUD, touch layer.
import * as THREE from 'three';
import { heat, HOT } from './marks.js';
import { loadPlayerAssets } from './player-model.js';
import { ALL } from './teams.js';
import { COMPS, look, loadFace, say } from './comps.js';
import { Match, LEVELS, MENTAL } from './match.js';
import { setTac } from './tactics.js';
import { danger } from './roles.js';
import { View, CAMS } from './view.js';
import { wear } from './wear.js';
import { Controller, MenuNav, touch, pads, rumble, lastInput, KEYS } from './input.js';
import { Sound } from './audio.js';
import { Talk, VOICES } from './talk.js';
import { UI, $, fg } from './ui.js';
import { Studio } from './studio.js';
import { GROUNDS, CHOICE, ground, groundFor } from './grounds.js';
import { TONES, MOWS } from './stadium.js';
import { loadArt, ART_COUNT, kits, hasKits, compArt, flags } from './art.js';
import { Intro, showFor } from './intro.js';
import { Podium, honours } from './podium.js';
import { Kick, fits } from './kick.js';
import { BALLS, ballStyle } from './balls.js';
import { Music } from './music.js';
import { NetMatch, Caster, RemotePad } from './net.js';
import { Swipe } from './swipe.js';
import { Coach } from './coach.js';
import { Shout, HORN } from './shout.js';
import { face, tint, lean } from './thumbs.js';
import { Trainer } from './drillboard.js';
import { ClipRecorder, saveFile } from './clip.js';
import { Modes, beside } from './modes.js';
import { save } from './save.js';
import { full } from './full.js';
import { device, guide } from './install.js';
import { curtain, pacer } from './load.js';
import { keepFor } from './shaders.js';
import { PRE, ITEM, FREE, NEW, SHED, Post, guess, room, numbers, sameAs } from './gfx.js';

const { ios, home } = device; const coarse = matchMedia('(pointer:coarse)').matches, stage = $('#stage'), KEY = 'chinmuoi.v1';
const DEF = { t0: 0, t1: 3, level: 1, minutes: 3, time: 'day', surface: 'normal', stadium: 'home', tone: 'auto', mow: 'auto', camera: 'tv', zoom: .5, autoSwitch: true, assist: true, balance: true, radar: true, names: true, vol: .8, vcrowd: 1, vfx: 1, vmus: .8, voice: 'vi', vtalk: 1, intro: 2, replays: true, quality: 'auto', gfx: PRE.mid, shake: true, cap: 0, adapt: true, full: true, preset: 'fc', keys: 'fco', guide: 0, guideP: 0, hints: 'auto', padk: 'auto', mp: [['wasd', 0], ['p2', 1], ['', 0], ['', 1]], pens: false, ball: 'classic', lines: {}, fps: false, tsize: 1, thand: 'r', topac: 1, tx: 0, ty: 0, tac: { line: 1, press: 1, width: 1, build: 1 } };
let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
if (saved && saved.keys === 'arrows' && saved.guide === undefined) saved.keys = 'fco'; const s = { ...DEF, ...saved }; if (!KEYS[s.keys]) s.keys = DEF.keys; for (const k of ['t0', 't1']) if (!ALL[s[k]]) s[k] = DEF[k]; if (saved && saved.level === 3 && !saved.lv5) s.level = 4; s.lv5 = 1; /* there used to be four levels */ if (!LEVELS[s.level]) s.level = 1; if (!/^(auto|on|off)$/.test(s.hints)) s.hints = 'auto'; if (!/^(auto|xbox|ps|switch)$/.test(s.padk)) s.padk = 'auto'; if (!CHOICE.includes(s.stadium) || (s.stadium === 'arch' && !s.sv)) s.stadium = 'home'; if (!BALLS.includes(s.ball)) s.ball = 'classic'; s.lines = s.lines && typeof s.lines === 'object' ? Object.fromEntries(Object.entries(s.lines).filter(([id, L]) => { const t = ALL.find((q) => q.id === id); return t && fits(t, L); })) : {}; s.sv = 1; /* the first version knew only one default ground */ if (!Array.isArray(s.mp) || s.mp.length !== 4) s.mp = DEF.mp.map((x) => x.slice()); s.tac = { ...DEF.tac, ...s.tac }; if (s.tone !== 'auto' && !TONES[s.tone]) s.tone = 'auto'; if (s.mow !== 'auto' && !MOWS[s.mow]) s.mow = 'auto'; s.gfx = Object.fromEntries(Object.keys(PRE.mid).map((k) => [k, PRE.low[k] !== undefined && Number.isInteger((s.gfx || {})[k]) && s.gfx[k] >= 0 && s.gfx[k] < (ITEM[k][1] || [0, 1]).length ? s.gfx[k] : PRE.mid[k]])); if (!PRE[s.quality] && s.quality !== 'custom') s.quality = 'auto'; if (!VOICES[s.voice]) s.voice = 'vi'; const store = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };

const app = {
  /** full time: suggest another difficulty after two one-sided results */
  over(m) { this.hinted = false; this.clipMsg = ''; if (!this.casual || this.duo || s.pens) return; const d = m.teams[0].score - m.teams[1].score, q = s.streak || 0; s.streak = d >= 2 ? Math.max(1, q + 1) : d <= -2 ? Math.min(-1, q - 1) : 0; store(); },
  s, mode: 'quick', tab: 'teams', match: null, view: null, state: 'menu', stack: [], touchOn: false, fix: null, show: null,
  /** the two clubs on screen: those of the fixture, of the mode being browsed, or of the quick match */
  pair() { return this.fix ? this.fix.src : this.show ? this.show.T : this.kick.pair(); }, kits() { const T = this.pair(), f = this.fix || this.kick.fx; return wear(T, f && f.home, this.kick.wants(T)); },
  /** a match on its own, with nothing riding on it */
  get casual() { return this.mode === 'quick' || !!(this.fix && this.fix.kick); }, /** both sides are played from this machine */ get duo() { return this.mode === 'versus' || !!(this.fix && this.fix.duo); }, keep: store,
  devs() { return [['wasd', KEYS.wasd.name], ['fco', KEYS.fco.name], ['arrows', 'Mũi tên kiểu FIFA'], ['p2', KEYS.p2.name], ['pad0', 'Tay cầm 1'], ['pad1', 'Tay cầm 2'], ['pad2', 'Tay cầm 3'], ['pad3', 'Tay cầm 4'], ...(coarse ? [['touch', 'Cảm ứng']] : [])]; }, devName(i) { const d = this.devs().find((d) => d[0] === s.mp[i][0]); return d ? d[1] : 'Không chơi'; },
  /** the ground of the stadium setting, with t (the first club) at home */
  gid(t = ALL[s.t0]) { return groundFor(s.stadium, t); },
  side(i, n) { s['t' + i] = n; if (s.t0 === s.t1) s['t' + (1 - i)] = beside(n, 1, n); store(); },
  ctl: null, online: null, clips: [], misc: null, seat(T) { return T.seats.find((S) => S.c === this.ctl) || T.seats[0] || null; },
  act(a, d = {}) {
    Sound.init(); if (!['pause', 'inc', 'dec'].includes(a)) Sound.ui(); const ui = this.ui; if (a.startsWith('x-')) { this.modes.act(a.slice(2), d); return; } if (/^k[a-z]/.test(a)) { this.kick.act(a, d); return; }
    switch (a) {
      case 'quick': case 'versus': case 'train': this.drillId = null; this.mode = a; this.tab = a === 'versus' ? 'seats' : 'teams'; s.pens = false; this.kick.clear(); if (a !== 'train') this.kick.mode = a; if (a === 'versus') { const n = pads().length; if (n && !s.mp.some((x) => x[0].startsWith('pad'))) { if (n === 1) s.mp[1][0] = 'pad0'; else for (let i = 0; i < Math.min(4, n); i++) s.mp[i][0] = 'pad' + i; } } if (s.t0 === s.t1) s.t1 = (s.t0 + 1) % ALL.length; this.go(a === 'train' ? 'hub' : 'kick'); break;
      case 'grounds': this.mode = 'quick'; this.tab = 'ground'; this.go('hub'); break;
      case 'tab': this.tab = d.v; ui.screen = ''; this.go('hub'); break;
      case 'menu': this.stack.length = 0; if (d.v === 'play') this.goHome(); else this.go(d.v); break;
      case 'home': this.goHome(); break; case 'menu0': ui.dlg = null; this.stack.length = 0; this.end(); this.goHome(); break;
      case 'exit': ui.ask({ t: 'Rời trận đấu?', p: 'Trận này sẽ không được tính.', acts: [['menu0', 'Về menu'], ['quit', 'Đổi đội', 'alt'], ['close', 'Đá tiếp', 'alt']] }); break;
      case 'leave': ui.ask({ t: 'Rời trận đấu?', p: 'Trận này sẽ tính thua 0 : 3.', acts: [['forfeit', 'Rời trận', 'alt'], ['close', 'Đá tiếp']] }); break;
      case 'drop': ui.ask({ t: 'Rời trận đấu?', p: this.online && this.online.host ? 'Bạn là chủ phòng, trận sẽ dừng với mọi người.' : 'Trận vẫn tiếp tục cho những người còn lại.', acts: [['dropok', 'Rời trận', 'alt'], ['close', 'Đá tiếp']] }); break;
      case 'dropok': { const L = this.modes.lobby; ui.dlg = null; this.end(); L.leave(); this.modes.act('online'); break; }
      case 'forfeit': { const m = this.match; m.pens = null; m.teams[0].score = 0; m.teams[1].score = 3; m.goals = []; this.act('fixdone'); break; }
      case 'fixdone': { const f = this.fix, m = this.match; this.end(); f && f.done ? f.done(m) : this.goHome(); break; }
      case 'tgrp': this.modes.act('teams', d); break;
      case 'team': { if (this.kick.c && ui.screen === 'hub') { this.kick.next(+d.i, +d.d); this.go('hub'); break; } const k = 't' + d.i; s[k] = beside(s[k], +d.d, s['t' + (1 - d.i)]); store(); this.go(ui.screen); break; }
      case 'inc': case 'dec': this.step(d.id, a === 'inc' ? 1 : -1); Sound.ui(); break;
      case 'set': if (d.id === 'tab') ui.tab = d.v; else { s[d.id] = d.v; store(); } ui.show('controls'); break;
      case 'lv': s.quality = d.v; if (d.v === 'auto') { s.lv = null; this.level = guess(renderer, coarse); } store(); this.regfx(); ui.show('gfx'); break;
      case 'full': full.toggle(); break;
      case 'controls': case 'settings': case 'gfx': case 'tactics': this.stack.push(ui.screen); ui.sel = undefined; ui.show(a); break;
      case 'back': { const p = this.stack.pop() || (this.match ? 'pause' : 'home'); p === 'home' ? this.goHome() : this.go(p); break; }
      case 'start': Sound.ok(); this.match ? this.start() : this.kick.start(); break; case 'rematch': Sound.ok(); this.fix && this.fix.kick ? this.kick.again() : this.start(); break;
      case 'pause': if (this.state === 'match' && !ui.screen) { this.paused = !this.online; if (this.intro) Music.stop(); this.stack.length = 0; touch.reset(); ui.show('pause'); $('#hud').style.visibility = 'hidden'; } break;
      case 'resume': this.paused = false; ui.show(''); $('#hud').style.visibility = ''; break;
      case 'second': this.paused = false; ui.show(''); $('#hud').style.visibility = ''; this.match.startSecond(); this.wipe(); this.view.cut(); break;
      case 'quit': { if (this.coach && this.coach.D) { this.act('drillend'); break; } const k = this.fix && this.fix.kick; ui.dlg = null; this.end(); if (k) this.mode = this.kick.mode; this.tab = 'teams'; this.go('hub'); break; }
      case 'tac': { const T = this.match.teams[0]; T.tac = setTac(T.tac, d.id, +d.v); if (!this.fix || this.fix.kick) { s.tac = { ...T.tac }; store(); } ui.show('tactics'); break; }
      case 'role': { const T = this.match.teams[0]; T.roles[ui.sel] = +d.v; ui.show('tactics'); break; }
      case 'lvl': s.level = Math.max(0, Math.min(LEVELS.length - 1, s.level + +d.v)); s.streak = 0; store(); this.hinted = true; ui.show('result'); break;
      case 'clip': this.clip = { k: +d.k, save: !!d.save }; this.runClip(); break;
      case 'coachskip': this.coach.next(); break; case 'coachend': this.act('quit'); this.goHome(); break; case 'drillend': ui.dlg = null; this.end(); this.go('drills'); break; case 'learn': ui.dlg = null; this.lesson(); break; case 'nolearn': ui.dlg = null; this.taught(); ui.show('home'); break;
      case 'form': this.match.setForm(this.match.teams[0], d.v); ui.show('tactics'); break;
      case 'mental': this.match.teams[0].mental = +d.v; ui.show('tactics'); break;
      case 'pickout': ui.sel = +d.k; ui.show('tactics'); break;
      case 'pickin': if (this.match.substitute(this.match.teams[0], ui.sel, +d.k)) ui.sel = undefined; ui.show('tactics'); break;
    }
  },
  step(id, d) {
    if (NEW.includes(id) && !this.room) return;
    if (ITEM[id]) { const n = ITEM[id][1] ? ITEM[id][1].length : 0; if (id === 'cap') s.cap = (s.cap + d + n) % n; else if (FREE.includes(id)) s[id] = !s[id]; else { const g = { ...this.gfx() }; g[id] = n ? (g[id] + d + n) % n : 1 - g[id]; s.quality = sameAs(g); s.gfx = g; } store(); this.regfx(); this.ui.show(this.ui.screen); return; }
    if (id === 'full') { s.full = !s.full; full.armed = s.full; store(); this.ui.show(this.ui.screen); return; }
    const cyc = (L, v) => L[(L.indexOf(v) + d + L.length) % L.length], cl = (v, a, b) => Math.max(a, Math.min(b, v));
    if (this.modes.step(id, d) || this.kick.step(id, d)) { this.go(this.ui.screen); return; }
    if (id === 'level') s.level = cyc(LEVELS.map((_, i) => i), s.level); else if (id === 'minutes') s.minutes = cyc([2, 3, 4, 6, 10], s.minutes); else if (id === 'time') s.time = cyc(['day', 'dusk', 'night'], s.time); else if (id === 'surface') s.surface = cyc(['normal', 'wet', 'dry'], s.surface);
    else if (id === 'stadium') s.stadium = cyc(CHOICE, s.stadium); else if (id === 'tone') s.tone = cyc(['auto', ...Object.keys(TONES)], s.tone); else if (id === 'mow') s.mow = cyc(['auto', ...Object.keys(MOWS)], s.mow);
    else if (id === 'camera') s.camera = cyc(CAMS.map((c) => c.id), s.camera); else if (id === 'hints') s.hints = cyc(['auto', 'on', 'off'], s.hints); else if (id === 'zoom') s.zoom = cl(Math.round(s.zoom * 10 + d) / 10, 0, 1); else if (id === 'autoSwitch' || id === 'radar' || id === 'names' || id === 'assist' || id === 'balance' || id === 'replays') { s[id] = !s[id]; if (id === 'assist' && this.match && this.match.setAssist && !this.online) this.match.setAssist({ ...this.match.o, assist: s.assist }); } else if (id === 'sound') { s.vol = cl(Math.round(s.vol * 10 + d) / 10, 0, 1); Sound.setVol(s.vol, true); } else if (id === 'intro') s.intro = cyc([2, 1, 0], s.intro); else if (id === 'voice') { Talk.lang = s.voice = cyc(Object.keys(VOICES), s.voice); Talk.demo(); } else if (id === 'vcrowd' || id === 'vfx' || id === 'vmus' || id === 'vtalk') { s[id] = cl(Math.round(s[id] * 10 + d) / 10, 0, 1); Sound.setMix(s.vcrowd, s.vfx, s.vmus, s.vtalk); if (id === 'vfx') Sound.kick(24, 'shot', 0); if (id === 'vtalk') Talk.demo(); } else if (id === 'fps' || id === 'pens') s[id] = !s[id]; else if (id === 'thand') s.thand = s.thand === 'r' ? 'l' : 'r'; else if (id === 'tsize') s.tsize = cl(Math.round(s.tsize * 10 + d) / 10, .8, 1.3); else if (id === 'topac') s.topac = cl(Math.round(s.topac * 10 + d) / 10, .4, 1); else if (id === 'tx' || id === 'ty') s[id] = cl(s[id] + d * 10, 0, 80); else if (id.startsWith('mpd')) { const i = +id[3], used = s.mp.filter((_, k) => k !== i).map((x) => x[0]); do s.mp[i][0] = cyc(['', ...this.devs().map((q) => q[0])], s.mp[i][0]); while (s.mp[i][0] && used.includes(s.mp[i][0])); } else if (id.startsWith('mpt')) s.mp[+id[3]][1] ^= 1;
    this.dress(); store(); if (this.view) { this.view.mode = s.camera; this.view.zoom = s.zoom; } this.go(this.ui.screen);
  },
  focused(id) { this.lookAt = /tone|mow|surface/.test(id || '') ? 'pitch' : 'air'; },
  /** touch layout chosen in the settings */
  dress() { const b = stage.style; b.setProperty('--ts', s.tsize); b.setProperty('--to', s.topac); b.setProperty('--tx', s.tx + 'px'); b.setProperty('--ty', s.ty + 'px'); stage.classList.toggle('lefty', s.thand === 'l'); },
  /** picture settings in force: a level, or the player's own mix */
  gfx() { return s.quality === 'custom' ? s.gfx : PRE[s.quality === 'auto' ? this.level : s.quality]; }, quality() { return numbers(this.gfx(), s, this.room ? this.gone : NEW); },
  /** room: what this machine may use of the new effects; gone: those the match has put away because it stuttered, until the settings are touched again */
  room: 0, gone: [], shed() { const g = this.gfx(), L = SHED.find((q) => q.some((k) => g[k] && !this.gone.includes(k))); if (!this.room || !L) return false; this.gone = [...this.gone, ...L]; this.regfx(true); this.slow = -3; /* changing them costs a hitch of its own, which must not count against the next group */ ui.toast('Đã tạm tắt bớt hiệu ứng', 'Để trận đấu chạy mượt hơn', null, 2.2); return true; },
  /** use them now, also in a match that is under way; calm: keep the resolution reached so far */
  regfx(calm) { if (!calm) this.gone = []; const q = this.quality(), v = this.view; if (v) { v.apply(q); renderer.shadowMap.enabled = q.shadow > 0; this.pr = calm ? Math.min(this.pr, q.pr) : q.pr; this.slow = 0; } layout(); },
  goHome() { this.stack.length = 0; this.kick.clear(); this.go('home'); },
  go(screen) {
    if (!this.match) { this.show = this.modes.stage(screen); this.studio.brand(this.modes.theme(screen), this.modes.trophy(screen)); } this.ui.show(screen); if (this.show && !this.match) this.ui.colors();
    if (!this.match && this.ui.hero) { let k = this.kits(); if (this.show && this.show.gk) k = [this.show.T[0].gk, k[1]]; const T = this.pair(), st = this.show && this.show.star, P = T.map((t, i) => st && st[i] || this.modes.star(t)); const ids = T.map((t) => t.id), put = () => { if (this.pend === ids && !this.match && this.ui.hero) this.studio.teams(T, k, P); }; this.pend = ids; hasKits(ids) ? put() : kits(ids).then(put); this.measure(); if (!this.flying) this.studio.drop(); } },
  /** the screen that shows the ground itself behind the choices */
  get flying() { const q = this.ui.screen; return q === 'hub' && this.tab === 'ground' || q === 'ready' && this.kick.tab === 'ground'; },
  /** any prepared match: {src, home, level, ground, time, minutes, knockout, lock, start, pensOnly, done, ...} */
  play(o) { this.mode = 'fix'; this.fix = { level: s.level, home: 0, ...o }; if (o.comp) { loadFace(o.comp); compArt(o.comp); } this.start(); },
  lesson() { this.drillId = null; this.mode = 'train'; s.pens = false; this.start(() => { this.coach = new Coach(this); }); },
  /** a skill drill: the pitch is built once, the next drill starts on it at once */
  drill(id) { this.drillId = id; const go = () => { this.coach = new Trainer(this, id); }; if (this.match && this.match.training) { this.paused = false; ui.dlg = null; ui.show(''); $('#hud').style.visibility = ''; touch.reset(); go(); return; } this.mode = 'train'; s.pens = false; this.start(go); },
  drilled() { this.paused = true; touch.reset(); $('#toast').className = ''; ui.show('drilled'); $('#hud').style.visibility = 'hidden'; },
  taught() { const m = this.modes.misc; m.tut = 1; this.modes.store('misc'); }, good() { Sound.ok(); },
  /** the loading screen comes first and stays until the picture is complete */
  start(after) { return this.enter(after).catch((e) => { console.error(e); if (this.state !== 'load') return; this.end(); this.goHome(); ui.ask({ t: 'Chưa vào được trận', p: 'Có lỗi khi dựng sân và cầu thủ. Hãy thử lại, hoặc hạ mức đồ họa trong Cài đặt.', acts: [['close', 'Đã hiểu']] }); }); },
  async enter(after) {
    if (this.mode !== 'fix') { this.fix = null; this.show = null; } const fx = this.fix; this.end(true); this.studio.drop(); $('#spin').hidden = true; const job = this.job = {}, go = pacer(() => this.job === job), T0 = this.pair(), g0 = fx && fx.ground ? fx.ground : this.gid(); this.state = 'load'; this.sung = false; this.tc = this.duo ? s.mp.some(([d]) => d === 'touch') : lastInput() === 'touch'; this.ui.show(''); Sound.bed(0); this.pr = this.quality().pr; curtain.up(fx && fx.home ? [T0[1], T0[0]] : T0, fx && fx.home ? this.kits().reverse() : this.kits(), { comp: fx && fx.comp, stage: fx && fx.stage, title: this.mode === 'train' ? 'Sân tập' : fx && fx.title || (this.duo ? 'Chung máy' : 'Giao hữu'), ground: g0, time: fx && fx.time || s.time }); layout();
    if (!await go(1) || !await go(1)) return; await kits(T0.map((t) => t.id)); if (!await go()) return;
    const v = this.duo, net = this.online, cam = () => s.camera, o = (i) => ({ get preset() { return s.preset; }, get autoSwitch() { return s.autoSwitch; }, camera: cam, index: i }), src = (d) => d.startsWith('pad') ? { pad: +d[3] } : d === 'touch' ? { touch: true } : { keys: d }, solo = (i) => new Controller({ get keys() { return s.keys; }, pad: 0, touch: true }, o(i)); let ctl;
    if (net) { this.pads = {}; ctl = [[], []]; net.seats.forEach((q, i) => { const c = q.peer === net.me ? (this.ctl = solo(i)) : new RemotePad(i); if (q.peer !== net.me) this.pads[q.peer] = c; ctl[q.side].push(c); }); }
    else if (v) { ctl = [[], []]; s.mp.forEach(([d, t], i) => { if (d) ctl[t].push(new Controller(src(d), o(i))); }); this.ctl = [...ctl[0], ...ctl[1]].find((c) => c.src.touch) || ctl[0][0] || ctl[1][0] || null; } else { this.ctl = solo(0); ctl = [[this.ctl], null]; }
    const q = this.quality(), gr = g0, train = this.mode === 'train', T = this.pair(), tm = fx && fx.time || s.time, me = net ? net.side : 0; const cfg = { teams: fx && !fx.kick ? T : [{ ...T[0], tac: s.tac }, T[1]], controllers: ctl, level: fx ? fx.level : s.level, minutes: fx && fx.minutes || s.minutes, knockout: fx ? fx.knockout : s.pens, extra: !(fx && fx.extra === false), pensOnly: fx ? fx.pensOnly : s.pens && !train, start: fx && fx.start, lock: fx ? fx.lock : null, surface: s.surface, training: train, assist: s.assist, balance: s.balance, injuries: !v && !net && !train && !(fx && fx.start) };
    const m = this.match = net && !net.host ? new NetMatch(cfg) : new Match(cfg); m.me = me; if (net) { if (net.host) this.caster = new Caster(m); else { m.local = this.ctl; this.ctl.team = m.teams[me]; } net.t0 = performance.now(); } this.clips = []; this.coach = null; $('#coach').hidden = true;
    renderer.shadowMap.enabled = q.shadow > 0; curtain.set(.06); if (!await go(1)) return; const view = this.view = new View(renderer, m, { slow: true, post: this.post, quality: q, time: tm, camera: s.camera, zoom: s.zoom, kits: this.kits(), home: fx ? fx.home : 0, brand: fx && fx.comp ? { ...COMPS[fx.comp], mark: compArt(fx.comp).mark } : null, ball: fx ? fx.ball ? ballStyle(fx.ball) : undefined : ballStyle(s.ball), stadium: gr, tone: s.tone, mow: s.mow, wet: s.surface === 'wet' }); view.resize(W.w, W.h); this.where = [gr, tm]; const lv = train || net ? 0 : showFor(fx || { pensOnly: s.pens }, T, s.intro); if (!train && !m.pens && !(fx && fx.start)) Talk.ready(lv > 1 ? fx && fx.final ? 'final' : 'hi' : 'short'); if (lv) { await flags(T.filter((t) => t.lg === 'nat').map((t) => t.nat)); if (!await go()) return; this.intro = new Intro(view, m, this.scene(lv, gr, tm, () => { Sound.whistle(1); this.hello(); })); } if (!await view.raise(go, (x) => { if (this.job === job) curtain.set(x); })) return; this.job = null; this.state = 'match'; this.paused = false; this.acc = 0; this.hs = 0; renderer.shadowMap.enabled = q.shadow > 0; curtain.down(); if (net) net.t0 = performance.now(); this.near = null; this.again = false; this.view.onReplayEnd = () => { $('#rep').hidden = true; if (this.clip) return this.clipDone(); this.wipe(); if (this.near) { this.near = null; this.view.cut(); return; } m.afterGoal(); this.view.cut(); this.replayed = true; }; this.pr = q.pr; this.slow = 0; this.ft = 16; $('#hud').hidden = false; $('#hud').style.visibility = ''; this.ui.hudStart(m); const tc = lastInput() === 'touch'; this.useTouch(v ? !!(this.ctl && this.ctl.src.touch) : tc); layout(); this.ui.hud(m, 0); if (!m.pens) m.events.length = 0;
    if (!train) Talk.load(); this.hello = () => { if (train && this.drillId) return; this.ui.toast(train ? 'Sân tập' : fx && fx.title || ground(gr).name, train ? 'Sút, tạt và phối hợp thoải mái' : fx && fx.sub || ground(gr).city, null, fx && fx.sub ? 3.4 : 2.4); const op = m.teams[1]; if (!op.controller && !train && !m.pens && !m.remote) { const p = danger(op)[0]; this.ui.toast(`${op.src.name}: ${op.sty.name}`, p ? `Coi chừng số ${p.info.number} ${p.info.name}, ${p.mi.role.name[0].toLowerCase() + p.mi.role.name.slice(1)}` : op.sty.text, null, 3.2); } }; if (this.intro) { stage.classList.add('tv-on'); this.intro.begin(fg); const I = this.intro; Talk.greet(I.anthem && lv > 1 ? 7.6 : 99, () => this.intro === I); } else { Sound.whistle(1); this.hello(); Talk.greet(99, () => this.match === m); } if (after) after();
  },
  /** what the opening and the ceremony need to know; then: when it is over */
  scene(level, ground, time, then) { return { fx: this.fix || {}, level, kits: this.kits(), ground, time, box: $('#opener'), touch: lastInput() === 'touch', big: (on) => { stage.classList.toggle('tv-big', on); if (on || !this.intro) stage.classList.remove('tv-on'); }, wipe: (into) => this.cover(into), done: () => { this.intro = null; stage.classList.remove('tv-on', 'tv-big'); then(); } }; },
  /** a final has been won: the cup is handed over before the result comes up. True while there is something to see */
  honour() { const m = this.match; if (this.sung || this.online || !honours(this.fix, m)) return false; this.sung = true; ui.goalBanner(null); touch.reset(); $('#toast').className = ''; this.intro = new Podium(this.view, m, this.scene(s.intro > 1 ? 2 : 1, ...this.where, () => { this.hold = 0; })); stage.classList.add('tv-on'); this.wipe(); this.intro.begin(fg); return true; },
  /** the menus are driven by a pad: a bright focus, and what each button does along the bottom */
  onPad(on) { const k = on ? ui.kindOf() : ''; if (stage.classList.contains('on-pad') === on && this.padk === k) return; this.padk = k; stage.classList.toggle('on-pad', on); ui.prompts(); if (this.state === 'menu') this.measure(); },
  // ---- saved goals: watch again on the result screen, or write one to a file
  runClip() { const k = this.clips[this.clip.k], v = this.view; if (!k || !v) return; ui.show(''); $('#hud').style.visibility = 'hidden'; $('#rep').hidden = false; v.playClip(k); if (this.clip.save) { layoutClip(true); this.rec = new ClipRecorder(renderer.domElement, k); } },
  async clipDone() { const c = this.clip, r = this.rec, k = this.clips[c.k]; this.clip = null; this.rec = null; layoutClip(false); if (r) { const blob = await r.stop(), n = k.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/[^\w]+/g, '-') || 'ban-thang', q = await saveFile(`chin-muoi-${n}-${k.min}.${r.ext}`, blob); this.clipMsg = q === 'ok' ? 'Đã lưu clip.' : q === 'no' ? '' : 'Chưa lưu được clip trên thiết bị này.'; } if (this.match) this.go('result'); },
  end(keep) { if (this.job) { this.job = null; $('#ready').hidden = true; } this.clip = null; this.rec = null; if (!keep) { this.fix = null; if (this.online) { const l = this.modes.lobby; this.online = null; if (l) { l.live = false; if (l.host) l.set({ s: null, go: null }); else l.set({ i: null }); } } } this.caster = null; $('#coach').hidden = true; this.coach = null; if (this.view) { this.view.dispose(); this.view = null; } this.match = null; this.state = 'menu'; $('#hud').hidden = true; Sound.bed(0); $('#swipe').hidden = true; this.swipe.kind = ''; if (this.intro) { const I = this.intro; this.intro = null; I.drop(); } stage.classList.remove('tv-on', 'tv-big'); layout(); },
  /** the screen follows the hands: a pad or a keyboard takes the buttons off the glass, a finger brings them back */
  hands() { if (this.duo || !this.ctl) return; const on = lastInput() === 'touch'; if (on === this.touchOn) return; if (!on) touch.reset(); this.useTouch(on); layout(); ui.last.bk = ''; },
  useTouch(on) { this.touchOn = on; $('#touch').hidden = !on; if (this.view) this.view.o.touch = on; stage.classList.toggle('is-touch', on); tkey = ''; if (on) drawTouch(this.match); },
  /** the competition's own curtain. A cut: closed at once, then it opens. For a cut that is planned: cover(1) closes it, cover(0) opens it */
  wipe(ms = 90) { if (this.fix && this.fix.comp && ms === 90) ms = 170; this.cover(2); clearTimeout(this.wt); this.wt = setTimeout(() => this.cover(0), ms); },
  cover(k) { const w = $('#wipe'), d = w.dataset; clearTimeout(this.wt); w.className = `${d.b || ''} ${d.k || ''} ${['out', 'in', 'on'][k]}`; if (!k) this.wt = setTimeout(() => { w.className = d.b || ''; }, 420); },
  measure() { const R = stage.getBoundingClientRect(); this.rects = [...document.querySelectorAll('[data-hero]')].map((e) => { const b = e.getBoundingClientRect(); return { i: +e.dataset.hero, x: b.x - R.x, y: b.y - R.y, w: b.width, h: b.height }; }).filter((q) => q.w > 20 && q.h > 40); },
  /** the sheet behind tables is plain; heroes stand in the studio */
  drawMenu(dt) {
    const sc = this.ui.screen, spin = $('#spin'), hide = !(this.studio.building && (sc === 'gfx' || this.flying)); if (spin.hidden !== hide) spin.hidden = hide; if (Math.abs(renderer.getPixelRatio() - menuPr()) > .01) layout();
    if (sc === 'gfx') { const q = this.quality(), up = W.h > W.w, t = ALL[s.t0], u = ALL[s.t1]; this.studio.stadium({ quality: q, time: 'dusk', stadium: this.gid(), tone: s.tone, mow: s.mow, wet: s.surface === 'wet', colors: [t.home.a, t.home.b], away: [u.away.a, u.away.b] }, dt, W.w, W.h, 'air', up ? [0, 0] : [-W.w * .17, W.h * .02]); renderer.shadowMap.enabled = q.shadow > 0; return; }
    if (this.flying) { const q = this.quality(), k = this.kits(), up = W.h > W.w, h = this.pair()[0].home; this.studio.stadium({ quality: { ...q, shadow: q.shadow ? 2048 : 0, crowd: q.crowd * .7, flood: 0, ao: 0, sharp: 0 }, time: this.kick.time(), stadium: this.kick.ground(), tone: s.tone, mow: s.mow, wet: s.surface === 'wet', colors: [h.a, h.b], away: [k[1].a, k[1].b] }, dt, W.w, W.h, this.lookAt, up ? [0, W.h * .16] : [-W.w * .17, W.h * .02]); renderer.shadowMap.enabled = q.shadow > 0; return; }
    this.studio.rich(this.quality()); this.studio.draw(dt, W.w, W.h, this.ui.hero ? this.rects || [] : [], !(sc === 'hub' && this.tab === 'teams' || sc === 'ready' && /go|kit/.test(this.kick.tab)));
  },
  pads4(set) { return `<div class="tb ord" style="right:177px;bottom:103px;width:56px;height:56px">${HORN}<span>Lệnh</span></div>` + SLOTS.map((q) => { const d = SETS[set][q.id]; return `<div class="tb ${q.id === 'C' ? 'hot' : ''}" style="--c:${tint(d[0])};--w:${q.w}px;right:${q.r}px;bottom:${q.b}px;width:${q.w}px;height:${q.w}px">${face(d)}</div>`; }).join(''); },
};
window.app = app; app.kick = new Kick(app); app.modes = new Modes(app); const ui = app.ui = new UI(app);

/* a level this machine had to fall back to is remembered for a week, so a slow one does not stutter at every kick-off */ const fell = s.quality === 'auto' && Array.isArray(s.lv) && Date.now() - s.lv[1] < 6048e5 ? s.lv[0] : '', renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: s.quality === 'custom' ? !!s.gfx.aa : s.quality !== 'low' && fell !== 'low', powerPreference: 'high-performance' }); keepFor(renderer); renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setClearColor('#0b0f16', 1); app.studio = new Studio(renderer); app.post = app.studio.post = new Post(renderer); app.level = guess(renderer, coarse); app.room = room(app.level, app.post); if (fell === 'low' || (fell === 'mid' && app.level === 'high')) app.level = fell; else if (app.level === 'low') s.lv = ['low', Date.now()]; const menuPr = () => app.ui.screen === 'gfx' ? app.quality().pr : Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2);
// ---- stage layout: a phone held upright still gets a landscape match, turned a quarter
// big screens get the same menus and overlay, enlarged by W.z
const W = { w: 1, h: 1, rot: false, z: 1 };
function layout() {
  const iw = innerWidth, ih = home && ios ? Math.max(innerHeight, $('#safe').offsetHeight) : innerHeight, sf = getComputedStyle($('#safe')), I = ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(sf['padding' + k]) || 0), held = coarse && !app.duo && iw < 600, rot = (app.state === 'match' && (app.touchOn || held) || app.state === 'load' && (app.tc || held)) && ih > iw * 1.05; W.rot = rot; W.w = rot ? ih : iw; W.h = rot ? iw : ih; stage.classList.toggle('rot', rot); stage.style.width = W.w + 'px'; stage.style.height = W.h + 'px'; stage.style.transform = rot ? `translateX(${iw}px) rotate(90deg)` : '';
  const J = rot ? [I[1], I[2], I[3], I[0]] : I; const up = W.h > W.w; let z = Math.min(3, Math.max(1, Math.min(W.w / (up ? 600 : coarse ? 1024 : 1366), W.h / (up ? 860 : coarse ? 640 : 768)))); W.z = z = Math.round(z * 100) / 100; W.in = J.map((v) => v / z); stage.classList.toggle('zoomed', z > 1.02); if (z <= 1.02) { W.z = 1; W.in = J; } stage.style.setProperty('--z', W.z); { const h = W.h / W.z, low = (full, min) => up ? 1 : Math.round(Math.min(1, Math.max(min, h / full)) * 1000) / 1000; stage.style.setProperty('--u', low(576, .62)); stage.style.setProperty('--ub', low(418, .8)); } /* low screens: --u shrinks what is only read, --ub the buttons */ ['t', 'r', 'b', 'l'].forEach((k, i) => { stage.style.setProperty('--i' + k, J[i] + 'px'); stage.style.setProperty('--s' + k, W.in[i] + 'px'); }); app.still = 1; // notch and home bar, turned with the stage
  renderer.setPixelRatio(/match|load/.test(app.state) ? app.pr : menuPr()); renderer.setSize(W.w, W.h, false); if (app.view) app.view.resize(W.w, W.h); if (app.state === 'menu') app.measure(); idleStick();
}
const pt = (e) => W.rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY], ptz = (e) => pt(e).map((v) => v / W.z);
/** clips are drawn upright, so give the crop enough pixels */
function layoutClip(on) { if (!app.view) return; if (on) { app.held = app.pr; app.pr = Math.max(app.pr, 1280 / W.h); } else if (app.held) { app.pr = app.held; app.held = 0; } layout(); }
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 2) app.onPad(false); }); addEventListener('pointerdown', () => app.onPad(false));
$('#opener').addEventListener('pointerdown', () => { if (app.intro) app.intro.skip(); });
app.swipe = new Swipe($('#swipe'), app, (e) => pt(e), () => [W.w, W.h]);
addEventListener('resize', layout); addEventListener('orientationchange', () => { for (const t of [120, 450]) setTimeout(layout, t); }); if (window.ResizeObserver) new ResizeObserver(() => layout()).observe($('#safe')); /* the notch can move after the turn itself */ document.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault());

// ---- touch layer: four slots. What a slot does, and its name, follow the state of play.
const SLOTS = [{ id: 'A', r: 0, b: 0, w: 94 }, { id: 'B', r: 108, b: 0, w: 80 }, { id: 'C', r: 3, b: 109, w: 87 }, { id: 'D', r: 103, b: 93, w: 70 }];
// slot: [icon, name, action, swipe-up label, swipe-down label]
const SETS = {
  att: { A: ['sprint', 'Tốc độ', 'sprint', 'Đẩy dài'], B: ['pass', 'Chuyền', 'pass', 'Bổng', 'Một hai'], C: ['shoot', 'Sút', 'shoot', 'Lốp', 'Cuộn'], D: ['through', 'Chọc khe', 'through', 'Bổng'] },
  def: { A: ['tackle', 'Tranh bóng', 'defend'], B: ['swap', 'Đổi người', 'l1'], C: ['slide', 'Xoạc', 'lob'], D: ['two', 'Hỗ trợ', 'r1', '', 'Thủ môn'] },
};
const X = { long: ['lob', 'Chuyền dài', 'lob'], cross: ['cross', 'Tạt', 'lob'], head: ['head', 'Đánh đầu', 'shoot'], clear: ['clear', 'Phá bóng', 'lob'], punt: ['lob', 'Phát dài', 'lob'], near: ['pass', 'Ném gần', 'pass'], far: ['lob', 'Ném xa', 'lob'], kick: ['ball', 'Giao bóng', 'pass'], short: ['pass', 'Phối hợp', 'pass'], hang: ['cross', 'Treo bóng', 'lob'], call: ['pass', 'Gọi bóng', 'pass'], callT: ['through', 'Gọi chọc khe', 'through'] };
function buttonSet(m) { // -> [state, {slot: definition}]
  const T = m && m.teams[m.me || 0]; if (!T) return ['att', SETS.att]; const S = app.seat(T), A = SETS.att, r = m.phase === 'restart' && m.rs, b = m.ball, a = S && S.a;
  const lk = T.lock; if (m.pens && m.phase === 'play') return ['none', {}];
  if (r) { if (r.team !== T.i || r.go || r.taker !== a) return ['none', {}]; switch (r.type) { case 'kickoff': return ['set', { B: X.kick }]; case 'penalty': return ['none', {}]; case 'throw': return ['set', { B: X.near, C: X.far }]; case 'corner': return ['set', { B: X.short, C: X.cross }]; case 'goalkick': return ['set', { B: A.B, C: X.punt }]; default: return ['set', Math.hypot(T.dir * 52.5 - r.x, r.z) < 36 ? { B: A.B, C: A.C, D: X.hang } : { B: A.B, C: X.hang }]; } }
  if (m.phase !== 'play') return ['none', {}]; if (m.held) return m.held.T === T && !lk ? ['set', { B: A.B, C: X.punt }] : ['none', {}];
  const att = m.owner ? m.owner.T === T : T.att !== false, x = (a ? a.x : b.x) * T.dir, high = !m.owner && b.y > 1.25 && a && Math.hypot(b.x - a.x, b.z - a.z) < 16;
  if (lk && att && m.owner && m.owner !== lk) return ['att', { A: A.A, B: X.call, D: X.callT }];
  if (att) return ['att', { A: A.A, B: A.B, C: high && x > 34 ? X.head : x < 2 ? X.long : A.C, D: a && x > 28 && Math.abs(a.z) > 14 ? X.cross : A.D }];
  return ['def', { ...SETS.def, ...(lk ? { B: undefined, D: undefined } : {}), C: high && x < 8 ? X.clear : SETS.def.C }];
}
let tkey = '', tmode = '', since = 0, els = {}, cur = {};
for (const q of SLOTS) {
  const e = document.createElement('div'); e.className = 'tb'; e.style.cssText = `--w:${q.w}px;right:${q.r}px;bottom:${q.b}px;width:${q.w}px;height:${q.w}px`; $('.btns').append(e); els[q.id] = e; let id = null, x0 = 0, y0 = 0, act = null, t0 = 0, def = null, late = 0;
  e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); Sound.init(); def = cur[q.id]; if (!def || (q.id !== 'A' && performance.now() - since < 240 && tmode !== 'set')) return; id = ev.pointerId; act = def[2]; t0 = performance.now(); try { e.setPointerCapture(id); } catch {} [x0, y0] = pt(ev); const n = act === 'defend' ? 'sprint' : act; touch.btn[n] = touch.tap[n] = true; touch.flick[n] = null; e.classList.add('dn'); clearTimeout(late); if (def[3] || def[4]) late = setTimeout(() => { if (id !== null) e.classList.add('var'); }, 170); navigator.vibrate && navigator.vibrate(8); });
  e.addEventListener('pointermove', (ev) => { if (ev.pointerId !== id) return; const [, y] = pt(ev), dy = y - y0, f = dy < -26 && def[3] ? 'up' : dy > 26 && def[4] ? 'down' : null; if (act !== 'defend') touch.flick[act] = f; if (act === 'r1') touch.btn.through = f === 'down'; e.querySelectorAll('em').forEach((m) => m.classList.toggle('pick', m.className.startsWith(f === 'up' ? 'u' : f === 'down' ? 'd' : '-'))); });
  const up = (ev) => { if (ev.pointerId !== id) return; id = null; clearTimeout(late); const quick = performance.now() - t0 < 200; if (ev.type === 'pointerup') { if (act === 'sprint' && touch.flick.sprint === 'up') touch.knock = true; else if (act === 'sprint' && quick) touch.tap.skill = true; else if (act === 'defend' && quick) touch.tap.shoot = true; } if (act === 'defend') { touch.btn.sprint = touch.btn.pass = false; } else touch.btn[act] = false; if (act === 'r1') touch.btn.through = false; e.classList.remove('dn', 'var'); e.querySelectorAll('em').forEach((m) => m.classList.remove('pick')); act = null; }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
  e.live = () => { if (act === 'defend') { const m = app.match, S = m && app.seat(m.teams[m.me || 0]), a = S && S.a, o = m && m.owner; touch.btn.pass = !!(tmode === 'def' && o && a && o.T !== a.T && performance.now() - t0 > 90 && Math.hypot(o.x - a.x, o.z - a.z) < 24); } }; e.drop = () => { id = null; act = null; clearTimeout(late); e.classList.remove('dn', 'var'); };
}
function drawTouch(m) {
  const [mode, set] = buttonSet(m), key = mode + SLOTS.map((q) => set[q.id] ? set[q.id][1] : '-').join(); for (const k in els) els[k].live(); if (key === tkey) return; if (mode !== tmode) since = performance.now(); tkey = key; tmode = mode; cur = set;
  for (const q of SLOTS) { const e = els[q.id], d = set[q.id]; e.classList.toggle('off', !d); if (d) { e.classList.toggle('hot', q.id === 'C'); e.style.setProperty('--c', tint(d[0])); e.innerHTML = face(d); } }
}
app.shout = new Shout(app, $('#orders'), $('#shouts'), $('.btns'), pt, () => Sound.tone(520, 700, .09, .08));
const stick = $('.stick'), knob = $('.stick i'), padEl = $('#touch .pad'); let sid = null, sx = 0, sy = 0;
function idleStick() { if (sid !== null) return; const J = W.in || [0, 0, 0, 0]; stick.style.left = s.thand === 'l' ? W.w / W.z - 98 - J[1] + 'px' : 98 + J[3] + 'px'; stick.style.top = W.h / W.z - 92 - J[2] + 'px'; knob.style.transform = ''; lean(stick, 0, 0); stick.classList.remove('on'); }
padEl.addEventListener('pointerdown', (e) => { if (sid !== null) return; e.preventDefault(); Sound.init(); sid = e.pointerId; try { padEl.setPointerCapture(sid); } catch {} [sx, sy] = ptz(e); sx = Math.max(66, sx); sy = Math.min(W.h / W.z - 66, sy); stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; stick.classList.add('on'); });
padEl.addEventListener('pointermove', (e) => { if (e.pointerId !== sid) return; const [x, y] = ptz(e); let dx = (x - sx) / 50, dy = (y - sy) / 50; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; if (m > 1.6) { sx = x - dx * 80; sy = y - dy * 80; stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; } } touch.x = m < .1 ? 0 : dx; touch.y = m < .1 ? 0 : dy; knob.style.transform = `translate(${dx * 42}px,${dy * 42}px)`; lean(stick, dx, dy); });
const sup = (e) => { if (e.pointerId !== sid) return; sid = null; touch.x = touch.y = 0; idleStick(); }; padEl.addEventListener('pointerup', sup); padEl.addEventListener('pointercancel', sup); touch.onReset = () => { sid = null; idleStick(); for (const k in els) els[k].drop(); };
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && app.state === 'match' && !app.touchOn && !app.duo && !ui.screen) { app.useTouch(true); layout(); } }, true);

// ---- events from the simulation
const WHY = { offside: 'Việt vị', foul: 'Phạm lỗi' };
/** where a thing is heard, from -1 (left edge of the picture) to 1 */
const side = (o) => { const x = app.view.onScreen(o.x, 1, o.z)[0]; return Math.max(-1, Math.min(1, x * 2 - 1)); };
/** a short shake in the hands of whoever controls this player */
function buzz(p, strong, weak, ms, v) { const S = p && p.T && app.match.seatOf(p), c = S && S.c; if (!c || !c.src) return; if (c.src.pad !== undefined) rumble(c.src.pad, strong, weak, ms); else if (app.touchOn && navigator.vibrate) navigator.vibrate(v); }
/** the side whose ground it is */
const host = () => app.fix && app.fix.home ? 1 : 0;
/** a chance worth a second look when the ball is dead */
const chance = () => { const m = app.match; app.near = { t: app.view.t, x: m.ball.x }; };
/** the commentator, in a real match only: on the training pitch he would repeat himself all day */
const tell = (kind, o) => { if (!app.match.training) Talk.say(kind, o); };
function handle(e) {
  const m = app.match, v = app.view, b = m.ball; switch (e.type) {
    case 'kick': Sound.kick(e.v, e.kind, side(b)); if (e.v > 15 && b.y < .5 && e.kind !== 'header' && e.kind !== 'throw') v.turf(b.x, b.z, b.vx * .12, b.vz * .12, e.kind === 'shot' ? 9 : 4); if (e.kind === 'shot') buzz(e.p, .3 + e.v / 60, .6, 120, 18); else if (e.v > 17) buzz(e.p, .12, .25, 60, 8); break;
    case 'touch': Sound.kick(3, 'touch', side(b)); break; case 'bounce': if (e.v > 2) { Sound.bounce(e.v, side(b)); if (v.o.wet && e.v > 3) v.turf(b.x, b.z, b.vx * .3, b.vz * .3, 5, true); } break;
    case 'post': Sound.post(side(b), Math.min(1, e.v / 14)); if (e.v > 4) { Sound.ooh(1); tell(Math.abs(b.z) > 3.3 ? 'post' : 'near'); v.jolt(.55); excite = .9; chance(); } break; case 'net': v.st.hitNet(e.side); Sound.net(side(b)); break;
    case 'shot': app.xg = e.xg; excite = Math.max(excite, .3 + e.xg); if (e.by) app.shotT = v.t; if (e.by && m.isUser(e.by) && !app.online && e.v > 21) app.hs = .055; if (e.v > 23) v.punch = Math.min(1, (e.v - 18) / 14); break;
    case 'injury': if (e.p && e.p.T.controller) { ui.toast('Chấn thương', `${e.p.info.name}, vào Chiến thuật để thay người`, null, 2.6); Sound.ooh(); } break; case 'sub': if (e.p && m.phase !== 'half') ui.toast('Thay người', `${e.p.info.name} vào sân`, null, 1.3); break; case 'save': excite = .7; e.held ? Sound.clap(.8) : Sound.ooh(.8); Sound.thud(side(b)); if (!e.held && app.xg > .12) chance(); break; case 'miss': excite = .55; tell(e.near ? 'near' : 'wide'); if (e.near) { Sound.ooh(.9); chance(); } else Sound.ooh(.35); break; case 'slide': Sound.slide(e.p ? side(e.p) : 0); break;
    case 'tackle': Sound.thud(side(b), 1.2); if (e.p && e.q) { v.knock(e.q, e.q.x - e.p.x, e.q.z - e.p.z, e.soft ? .17 : .24); v.turf(b.x, b.z, b.vx * .1, b.vz * .1, 5); buzz(e.p, .35, .5, 90, 14); buzz(e.q, .55, .4, 130, [20, 20, 20]); if (e.team === host() && Math.abs(b.x) < 40) Sound.clap(.35); } break;
    case 'bump': Sound.thud(side(b), .5 + e.v * .08); if (e.p && e.q) { const k = Math.min(.2, .05 + e.v * .02); v.knock(e.p, e.p.x - e.q.x, e.p.z - e.q.z, k); v.knock(e.q, e.q.x - e.p.x, e.q.z - e.p.z, k); buzz(e.p, .15, .3, 60, 10); buzz(e.q, .15, .3, 60, 10); } break;
    case 'dead': v.signal(e); if (e.why || e.kind === 'penalty') Sound.whistle(1); if (e.kind === 'penalty') { ui.flash('Phạt đền', e.who ? e.who.info.name + ' phạm lỗi' : '', e.card); e.team === host() ? Sound.goal(.5) : Sound.boo(); excite = .9; } else if (e.why) { ui.flash(e.card === 'red' ? 'Thẻ đỏ' : e.card === 'yellow' ? 'Thẻ vàng' : WHY[e.why], e.who ? e.who.info.name : m.teams[1 - e.team].src.name, e.card); if (e.card) e.team === host() ? Sound.clap(.6) : Sound.boo(); } else if (e.kind === 'corner') ui.toast('Phạt góc', m.teams[e.team].src.name, null, 1.2); break;
    case 'advantage': ui.flash('Lợi thế', m.teams[e.team].src.name, null, 1.5); break; case 'card': ui.flash(e.card === 'red' ? 'Thẻ đỏ' : 'Thẻ vàng', e.who ? e.who.info.name : '', e.card); Sound.boo(); break;
    case 'plan': { const T = m.teams[e.team]; if (m.teams[1 - e.team].controller && e.mental !== 1) ui.toast(e.mental === 2 ? `${T.src.name} dồn lên tấn công` : `${T.src.name} lùi về giữ tỷ số`, '', null, 2); break; }
    case 'cut': app.wipe(); if (app.near && s.replays && !app.online && !m.training && !m.pens && /goalkick|corner/.test(m.next.type) && v.t - app.near.t < 3 && performance.now() - (app.nearAt || -1e9) > 50000) app.again = true; else { app.near = null; v.cut(); } break; case 'restart': m.applySent(); break;
    case 'goal': v.signal(e); v.goalT = v.t; v.goalX = m.ball.x; app.goalAt = 0; app.goalEv = e; app.replayed = false; app.near = null; excite = 1.25; Sound.goal(e.team === host() ? 1 : m.teams[e.team].controller ? .6 : .35); tell('goal', { own: !!e.own, mock: !m.teams[1 - e.team].controller }); v.jolt(.35); v.confetti(Math.sign(m.ball.x) || 1, [app.kits()[e.team].a, app.kits()[e.team].b, '#ffffff']); for (const T of m.teams) for (const S of T.seats) if (S.c.src.pad !== undefined) rumble(S.c.src.pad, 1, .8, 500); if (app.touchOn && navigator.vibrate) navigator.vibrate([60, 40, 120]); break;
    case 'shootout': Sound.whistle(2); ui.toast('Đá luân lưu', 'Năm lượt mỗi đội', null, 2); ui.pens(m); break; case 'call': Sound.tone(620, 780, .10, .09); break;
    case 'pen': ui.pens(m); if (e.ok) { Sound.goal(.8); excite = 1; } else Sound.ooh(1); tell(e.ok ? 'pen' : 'no'); ui.toast(e.ok ? 'Vào' : 'Hỏng', e.by ? e.by.info.name : '', null, 1.2); break;
    case 'added': ui.toast(`Bù giờ ${e.min} phút`); break; case 'halftime': Sound.whistle(2, true); break; case 'fulltime': { Sound.whistle(3, true); const h = host(), d = m.teams[h].score - m.teams[1 - h].score; d > 0 ? Sound.goal(.8) : d ? Sound.boo() : Sound.clap(1); break; }
  }
}
let excite = .1, lastT = 0, due = 0; const STEP = 1 / 60;
const anyPress = () => { const c = app.match.teams.flatMap((t) => t.seats.map((S) => S.c)).filter((q) => q.raw); return c.some((q) => { const p = q.apPrev || {}, b = q.raw().b; q.apPrev = b; return Object.keys(b).some((k) => b[k] && !p[k]); }); };
/** one frame, and how long our own code took for it */
function frame(now) { const a = performance.now(); tick(now); app.work = (app.work || 0) + (performance.now() - a - (app.work || 0)) * .05; }
function tick(now) {
  requestAnimationFrame(frame); if (s.cap) { const P = s.cap === 2 ? 32.6 : 16.3; if (now < due - 1.5) return; due = Math.max(due + P, now - P); } const raw = Math.min(.1, (now - lastT) / 1000 || 0); lastT = now; nav.poll(raw);
  if (app.state === 'menu') { app.drawMenu(raw); Sound.bed(0); Talk.hush(.12, false); return; } if (app.state !== 'match') return; // the loading screen does its own work
  const m = app.match, v = app.view, net = app.online; { const f = v.replay || (v.flagger && v.close) ? 'cine' : m.phase === 'goal' && app.goalAt > .7 ? 'cine' : v.behind ? 'behind' : ''; if (app.hf !== f) { app.hf = f; $('#hud').className = f; } }
  if (app.clip) { v.excite = .8; Sound.bed(.7, raw); v.frame(raw, 1); if (app.rec) app.rec.frame(raw); return; }
  app.hands(); if (app.paused) { if (app.still) { app.still = 0; app.intro ? app.intro.frame(0) : v.frame(0, 1); } Sound.bed(.25); Talk.hush(.12, false); return; } if (net && !linkUp(raw)) return;
  if (app.intro) { const I = app.intro; if (anyPress()) I.skip(); if (!app.intro) app.hold = .3; else { v.excite = I.crowd || .6; Sound.live = false; Sound.bed((I.crowd || .6) * 1.1, raw); I.frame(raw); return; } }
  if (app.hold > 0) { app.hold -= raw; anyPress(); Sound.bed(.6, raw); v.frame(raw, 1); return; } // the press that skipped the opening must not take the kick-off as well
  // adaptive resolution
  app.ft += (raw * 1000 - app.ft) * .03; if (s.fps) { const e = $('#fps'), t = Math.round(1000 / app.ft) + ' FPS'; if (e.textContent !== t) e.textContent = t; } if (document.visibilityState === 'visible' && !app.held) { app.slow += raw; if (app.slow > 2.5) { app.slow = 0; const max = app.quality().pr, low = Math.min(.7, max), tg = s.cap === 2 || app.held30 ? 33.3 : 16.7; let p = app.pr; if (p >= max - .01) app.ftFull = app.ft; if (app.held30 && app.ft < 28) app.held30 = false;
      // half the pixels and not a hair faster, with the processor idle: the browser itself is holding us at 30 (energy saver, embedded view). Keep the picture sharp
      if (s.adapt && !app.held30 && p <= low + .01 && max > low && Math.abs(app.ft - 33.3) < 1.2 && Math.abs(app.ft - app.ftFull) < 1.2 && app.work < 9) { app.held30 = true; p = max; } else if (!s.adapt) p = max; else if (app.ft > tg * 1.44 && p <= max * .75 && !(Math.abs(app.ft - 33.3) < 1.2 && Math.abs(app.ft - app.ftFull) < 1.2 && app.work < 9) && app.shed()) p = app.pr; else if (app.ft > tg * 1.44 && p > low) p = Math.max(low, p * .85); else if (app.ft < tg * 1.05 && p < max) p = Math.min(max, p * 1.08); else if (app.ft > tg * 1.44 && s.quality === 'auto' && app.level !== 'low') { app.level = app.level === 'high' ? 'mid' : 'low'; s.lv = [app.level, Date.now()]; store(); app.regfx(true); p = app.pr; ui.toast('Đã hạ mức đồ họa', 'Để trận đấu chạy mượt hơn', null, 2.2); } if (Math.abs(p - app.pr) > .02) { app.pr = p; renderer.setPixelRatio(p); renderer.setSize(W.w, W.h, false); } } }
  if (v.replay) { v.excite = .5; v.frame(raw, 1); Sound.bed(.5, raw); if (v.replay && v.replay.f - v.replay.a > 12 && anyPress()) { v.replay = null; v.rec = []; v.onReplayEnd(); } return; }
  let sc = 1; if (m.phase === 'goal') { app.goalAt += raw; if (app.goalAt < .5 && !net) sc = .45; } if (app.hs > 0) { app.hs -= raw; sc = .06; } // a breath when the boot meets the ball
  app.acc += raw * sc; let n = 0; while (app.acc >= STEP && n < 7) { app.acc -= STEP; n++; v.save(); m.update(STEP); if (net && ++net.n % 2 === 0) net.host ? net.lobby.set({ s: app.caster.packet() }) : net.lobby.set({ i: m.input() }); if (m.events.length) { const E = m.events; m.events = []; for (const e of E) handle(e); } } if (n === 7) app.acc = 0; if (app.again) { app.again = false; v.goalT = app.near.t; v.goalX = app.near.x; if (v.startReplay(.8, 2)) { app.nearAt = performance.now(); $('#rep').hidden = false; return; } app.near = null; v.cut(); }
  Sound.live = m.phase === 'play' || m.phase === 'restart'; excite += ((.07 + Math.max(0, Math.abs(m.ball.x) - 26) * .011) - excite) * Math.min(1, raw * .55); v.excite = m.phase === 'goal' ? 1.2 : excite; app.swipe.update(m, raw); v.aimAt = app.swipe.kind === 'shot' && app.touchOn && !app.swipe.used ? null : app.swipe.kind === 'shot' || (m.phase === 'restart' && m.rs.go) ? app.swipe.aim : null; v.frame(raw * sc, app.acc / STEP); ui.hud(m, raw); app.shout.update(raw); if (app.coach) app.coach.update(raw); Sound.bed(.42 + Math.min(1, excite) * .8, raw); if (app.touchOn) { drawTouch(m); const c = app.ctl; if (c && c.ctx) for (const q in els) { const d = cur[q], k = d && d[2], p = k && c.prev[k] && c.ctx[k] ? c.pw(k) : 0; if (els[q].p !== p) { els[q].p = p; els[q].style.setProperty('--p', p.toFixed(2)); els[q].style.setProperty('--pc', heat(p)); els[q].classList.toggle('hot', p > HOT); } } }
  if (m.phase === 'goal') { const t = app.goalAt, g = app.goalEv; if (g && t > 1.25 && !g.blown) { g.blown = 1; Sound.whistle(1, true); } if (g && t > .7 && !g.shown && !(app.coach && app.coach.D)) { g.shown = 1; ui.goalBanner(g, m); } if (g && t > 1.15 && !g.kept && !m.training) { g.kept = 1; const k = v.keep(), l = m.goals[m.goals.length - 1]; if (k && l && k.frames.length > 40) { app.clips.push({ ...k, name: l.name || 'Bàn thắng', min: l.min, score: m.teams.map((q) => q.score), ids: m.teams.map((q) => q.src.id) }); if (app.clips.length > 8) app.clips.shift(); } } if (m.remote) return; const skip = !net && t > 1.6 && anyPress(); if (t > 5.4 || skip) { ui.goalBanner(null); if (!net && !app.replayed && v.startReplay()) { app.replayed = true; app.wipe(); $('#rep').hidden = false; } else { app.wipe(); m.afterGoal(); v.cut(); } } } else if (m.remote && app.goalEv) { app.goalEv = null; ui.goalBanner(null); }
  if (m.phase === 'half' && net) { if (m.pt > .5 && !app.ht) { app.ht = 1; ui.toast(m.half === 1 ? 'Hết hiệp một' : 'Nghỉ giữa hiệp phụ', 'Trận đấu tiếp tục sau vài giây', null, 4); } if (net.host && m.pt > 6) { app.wipe(); m.startSecond(); v.cut(); } } else app.ht = 0;
  if (((m.phase === 'half' && !net) || m.phase === 'full') && m.pt > 1.8 && !ui.screen) { if (m.phase === 'full' && app.honour()) return; app.paused = true; ui.goalBanner(null); touch.reset(); if (m.phase === 'full') app.over(m); ui.show('result'); $('#hud').style.visibility = 'hidden'; }
}
/** keep an online match fed; false when it has ended here */
function linkUp(dt) {
  const net = app.online, m = app.match, L = net.lobby, R = L.R; if (!R) { gone('Mất kết nối với phòng.'); return false; } const P = R.peers();
  if (net.host) { for (const id in app.pads) { const p = P.find((q) => q.peer === id), c = app.pads[id]; if (p) { c.lost = 0; c.feed(p.presence.i); } else if ((c.lost = (c.lost || 0) + dt) > 4) { const q = net.seats.find((x) => x.peer === id); for (const T of m.teams) T.seats = T.seats.filter((S) => S.c !== c); delete app.pads[id]; ui.toast('Một người đã rời trận', q ? q.name : '', null, 2.4); } } if (!net.go) { net.go = (net.hold = (net.hold || 0) + dt) > 15 || Object.keys(app.pads).every((id) => P.some((q) => q.peer === id && q.presence.i)); m.events.length = 0; app.view.frame(dt, 1); if (!net.go && !net.said && net.hold > 1.5) { net.said = 1; ui.toast('Đang chờ người chơi khác tải trận', '', null, 3); } return net.go; } return true; }
  const h = P.find((q) => q.presence.h); if (h && h.presence.s) { net.go = true; m.apply(h.presence.s); } if (m.silent > 3 && m.phase !== 'full') { if (!net.warn) { net.warn = 1; ui.toast('Đang chờ chủ phòng', '', null, 3); } } else net.warn = 0; if ((m.silent > (net.go ? 8 : 25) || (!h && m.silent > 3)) && m.phase !== 'full') { gone('Chủ phòng đã rời trận.'); return false; } return true;
}
function gone(t) { app.end(); app.modes.lobby && app.modes.lobby.leave(); app.modes.act('online'); ui.ask({ t: 'Trận đấu dừng lại', p: t, acts: [['close', 'Đã hiểu']] }); }
const nav = new MenuNav((k, src) => {
  if (app.gate) { if (src === 'pad') app.open(); return; }
  const pad = src === 'pad'; app.onPad(pad); if (app.state === 'match' && !app.paused) { if (app.intro) { if (/^(ok|back|start|x|y)$/.test(k)) app.intro.skip(); return; } if (k === 'start' || (k === 'back' && !pad)) app.act('pause'); if (/^m[udlr]$/.test(k) && !app.shout.pad(k) && /^m[lr]$/.test(k)) app.shout.mood(app.match.teams[0].mental + (k === 'mr' ? 1 : -1)); return; }
  if (!ui.screen) return; const hit = (b) => { if (b) b.click(); return !!b; };
  if (k === 'back') { if (ui.dlg) app.act('x-close'); else if (ui.screen === 'pause') app.act('resume'); else hit($('#ui .top > .ibtn[data-act]:not(.fullb)')); }
  else if (k === 'start') { if (ui.screen === 'pause' && !ui.dlg) app.act('resume'); else hit(ui.goes()); }
  else if (k === 'x' || k === 'y') hit(ui.keyed(k));
  else if (/^[tz][lr]$/.test(k)) { if (ui.dlg || hit(ui.keyed(k))) return; const d = k[1] === 'r' ? 1 : -1, tabs = [...document.querySelectorAll('#ui .tabs button')], L = tabs.length ? tabs : [...document.querySelectorAll('#ui .tl button')], i = L.findIndex((b) => b.classList.contains('cur')); if (k[0] === 't') { if (L.length > 1) L[(i + d + L.length) % L.length].click(); } else for (let n = 0; n < 5; n++) ui.nav(d > 0 ? 'down' : 'up'); }
  else if (/^(up|down|left|right|ok)$/.test(k)) { const f = ui.foc; if (ui.nav(k) && k !== 'ok' && ui.foc !== f && ui.foc && !(ui.foc.dataset.step && f && f.dataset.step === ui.foc.dataset.step)) Sound.move(); }
}, (v) => { if (!ui.screen) return; const e = [ui.foc && ui.foc.closest('.col,.body,.opts,.tg,.tl,.posters'), ...document.querySelectorAll('#ui .dlg,#ui .col,#ui .tg,#ui .body,#ui .opts')].find((q) => q && q.scrollHeight > q.clientHeight + 4); if (e) e.scrollTop += v * 900;
});
addEventListener('keydown', (e) => { if (/INPUT/.test(e.target.tagName)) { if (e.code === 'Enter') e.target.blur(); return; } if ((e.code === 'Enter' || e.code === 'NumpadEnter') && ui.screen) { e.preventDefault(); ui.nav('ok'); } if (/^Digit[1-9]$/.test(e.code) && !e.repeat && app.state === 'match' && !app.paused && !app.intro) app.shout.num(+e.code[5]); });
document.addEventListener('visibilitychange', () => { Sound.sleep(document.hidden); if (document.hidden && app.state === 'match' && !app.paused && !app.online && !app.clip) app.act('pause'); });

// ---- whole screen: the title waits for one tap, since browsers only allow it then
app.shut = () => { app.gate = true; const L = $('#load'); L.classList.add('gate'); $('#load p').textContent = coarse ? 'Chạm để bắt đầu' : 'Nhấn phím bất kỳ hoặc bấm chuột để bắt đầu'; L.addEventListener('click', app.open); addEventListener('keydown', app.key = (e) => { if (/^(Tab|F\d+|Shift|Control|Alt|Meta)/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); app.open(); }, true); };
app.open = () => { app.gate = false; removeEventListener('keydown', app.key, true); const L = $('#load'); if (!L) return; L.classList.add('out'); setTimeout(() => L.remove(), 400); };
full.armed = s.full; full.start(() => s.full && !(app.state === 'match' && !app.paused));
full.onchange = (on) => { layout(); ui.fulls(on); if (!on && !document.hidden && app.state === 'match' && !app.paused && !app.online && !app.clip) app.act('pause'); };

// ---- boot
layout(); const told = ios && !home ? guide(stage) : null; // the game loads behind it
(async () => { const bar = $('#load u'); let got = 0; try { Sound.setVol(s.vol, true); Sound.setMix(s.vcrowd, s.vfx, s.vmus, s.vtalk); Talk.lang = s.voice; let art = 0; const grow = () => { bar.style.width = Math.min(92, got / 780000 * 60 + art / ART_COUNT * 32) + '%'; }; await Promise.all([loadPlayerAssets((n) => { got += n; grow(); }), loadArt(() => { art++; grow(); }, [...new Set([ALL[s.t0].id, ALL[s.t1].id])])]); await Promise.race([document.fonts ? Promise.all(['700 40px "Barlow Condensed"', '500 15px "Be Vietnam Pro"'].map((f) => document.fonts.load(f, 'ÀẠ90'))) : 0, new Promise((r) => setTimeout(r, 2500))]); bar.style.width = '100%'; app.dress(); layout(); app.goHome(); layout(); if (!app.modes.misc.tut) ui.ask({ t: 'Lần đầu ra sân?', p: 'Tập chuyền, sút và tranh bóng trong khoảng một phút.', acts: [['nolearn', 'Để sau', 'alt'], ['learn', 'Tập ngay']] }); requestAnimationFrame(frame); await told; s.full && full.can && !full.on() && !told ? app.shut() : app.open(); save.connect(); } catch (e) { console.error(e); $('#load p').textContent = 'Không tải được dữ liệu trận đấu. Hãy tải lại trang.'; } })();
