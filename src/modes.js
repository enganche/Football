// Runs the long modes: tournaments, both careers and the card club. Turns a finished match into season, career or reward data.
import { TEAMS, CORE, ALL, league, teamById, LOOKS, OWN, ovr, rng } from './teams.js';
import { COMPS, FINAL, TABS } from './comps.js';
import { poolOf } from './kick.js';
import * as S from './season.js';
import * as C from './cards.js';
import { save } from './save.js';
import { Lobby } from './net.js';
import { setTac } from './tactics.js';
import { daily, judge, rung, SCEN, dayKey } from './extras.js';
import { GROUNDS, built } from './grounds.js';
import { card, coin, lines } from './screens.js';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), pick = (L) => L[Math.floor(Math.random() * L.length)];

/** the next side of the same league, by strength, that is not the other one */
export const beside = (n, d, not) => { const L = league(ALL[n].lg).map((t) => ALL.indexOf(t)); let i = L.indexOf(n); do i = (i + d + L.length) % L.length; while (L[i] === not); return L[i]; };

export class Modes {
  constructor(app) { this.a = app; this.comp = {}; this.misc = {}; this.mgr = this.pro = this.club = null; this.lobby = new Lobby(() => { const u = app.ui; if (u && u.screen === 'online' && !u.dlg) u.show('online'); }); this.mt = this.pt = 'next'; this.kt = 'play'; this.pickId = 'hda'; this.form = this.blank(); for (const n of ['comp', 'mgr', 'pro', 'club', 'misc']) this.load(n); }
  blank() { return { name: 'Phong', club90: 'Đội Hình 90', pos: 'ST', club: 'hda', num: 10, foot: 'R', skin: LOOKS.skin[1], hairStyle: 'quiff', hairColor: LOOKS.hair[1], boots: LOOKS.boots[1], face: 0, build: 1, nick: '', code: '' }; }
  load(n) { const d = save.get(n); if (n === 'comp') this.comp = d || {}; if (n === 'misc') this.misc = d || {}; if (n === 'mgr') this.mgr = d ? new S.Manager(S.unpack(d)) : null; if (n === 'pro') this.pro = d ? new S.Pro(S.unpack(d)) : null; if (n === 'club') this.club = d ? new C.Club90(d) : null; }
  store(n) { save.set(n, n === 'comp' || n === 'misc' ? this[n] : !this[n] ? null : n === 'club' ? this.club.c : S.pack(this[n].c)); }

  /** the club to start a career with: the favourite if it plays at home, else the first */
  get fav() { const t = ALL[this.a.s.t0]; return t.div < 2 ? t.id : 'hda'; }
  /** competition whose colours a screen wears */
  theme(sc) {
    if (this.a.fix && this.a.match) return this.a.fix.comp || null; if (/^(hub|ready|teams)$/.test(sc)) return this.a.kick.comp; if (sc === 'compNew') return this.ct; if (sc === 'compRun') return this.cur ? S.compAt(this.cur.S) || this.cur.S.id || this.cur.S.type : null;
    const c = sc === 'mgr' && this.mt === 'next' ? this.mgr && this.mgr.c : sc === 'pro' && this.pt === 'next' ? this.pro && this.pro.c : null; if (!c || c.fired) return null; return c.sum ? this.crown(c) : S.compAt(c.S, undefined, c.div[c.club]);
  }
  /** the best cup of a finished season */
  crown(c) { const q = c.sum; return q.eu && q.eu.won ? q.eu.id : q.pos === 1 ? (q.low ? 'second' : 'league') : q.cup === c.club ? 'cup' : null; }
  /** the trophy to lift on a screen */
  trophy(sc) { if (sc === 'compRun' && this.cur && S.done(this.cur.S) && !this.cv) return this.cur.S.id || this.cur.S.type; const c = sc === 'mgr' && this.mt === 'next' ? this.mgr && this.mgr.c : sc === 'pro' && this.pt === 'next' ? this.pro && this.pro.c : null; return c && c.sum && !c.fired ? this.crown(c) : null; }
  // ---- which clubs and players the 3D studio shows behind a screen
  stage(screen) {
    const T = teamById, duo = (a, b, sa) => ({ T: [a, b || T(a.id === 'skh' ? 'tda' : 'skh')], star: [sa || this.star(a), null] });
    if (screen === 'mgr' && this.mgr) { const m = this.mgr, t = S.mine(m.c.S), s = m.line().xi.slice().sort((a, b) => ovr(b) - ovr(a))[0]; return duo(T(m.c.club), t && T(t.h === m.c.club ? t.a : t.h), s); }
    if (screen === 'pro' && this.pro) { const c = this.pro.c, t = S.mine(c.S); return duo(T(c.club), t && T(t.h === c.club ? t.a : t.h), this.pro.me); }
    if (screen === 'proNew') { const f = this.form; return duo(T(f.club), null, { ...f, number: f.num, pos: f.pos, beard: 0, scale: 1, seed: 777, longSleeve: false }); }
    if (screen === 'compNew' || screen === 'mgrNew') return duo(T(this.pickId));
    if (screen === 'compRun' && this.cur && S.done(this.cur.S)) return duo(T(S.champion(this.cur.S))); if (screen === 'compRun' && this.cur) { const c = this.cur.S, t = S.mine(c); return duo(T(c.me), t && T(t.h === c.me ? t.a : t.h)); }
    if (screen === 'day') { const s = daily(); return duo(T(s.me), T(s.op)); } if (screen === 'ladder') { const g = rung((this.misc.rung || 0) + 1); return { T: [T(g.id), ALL[this.a.s.t0]], star: [g.src.squad[0], null], gk: true }; } if (screen === 'online' && this.lobby.R && this.lobby.cfg) return { T: this.lobby.cfg.t.map((i) => ALL[i | 0] || ALL[0]), star: [] }; if (screen === 'draft') return duo(T(this.club.c.kit), null, this.dr && this.dr.cards.filter((p) => p && p.pos !== 'GK').sort((a, b) => b.o - a.o)[0]);
    if (screen === 'c90New') return duo(OWN, null, { ...T('skh').squad[9], number: 90 });
    if (/^c90|opening/.test(screen) && this.club) { const s = this.club.xi.filter((p) => p && p.pos !== 'GK').sort((a, b) => b.o - a.o)[0]; return duo(T(this.club.c.kit), T(this.club.c.rank.kit), s); }
    return null;
  }
  star(t) { return (t.squad || teamById('skh').squad).slice().sort((a, b) => b.sho + b.pace - a.sho - a.pace)[0]; }

  // ---- match in, result out
  /** result from the home side plus my ratings, by player id */
  read(m, home) {
    const g = [[], []], h = home ? 0 : 1; for (const q of m.goals) g[q.T].push([q.id || null, q.aid || null, q.min]); const sc = m.teams.map((t) => t.score), pen = m.pens && m.pens.log.map((L) => L.filter(Boolean).length), od = (L) => h ? [L[1], L[0]] : L; const r = { s: od(sc), g: od(g) }; if (pen) r.p = od(pen);
    const w = m.winner(), T = m.teams[0], by = {}, tm = w === 0 ? .4 : w === 1 ? -.35 : 0, put = (id, raw, pos) => { by[id] = Math.round(Math.max(4, Math.min(10, raw + .25 + tm + (/B|GK/.test(pos) && !sc[1] ? .6 : 0))) * 10) / 10; }; for (const l of T.log || []) put(l.info.id, l.rating, l.info.pos); for (const p of T.players) put(p.info.id, p.rating, p.info.pos); const ex = { yel: [], red: [], inj: T.out.slice() }; for (const k of m.cards) if (k.p.T === T) (k.card === 'red' ? ex.red : ex.yel).push(k.id); return { r, by, w, ex, gf: sc[0], ga: sc[1] };
  }
  /** src: my team and theirs. home: am I at home. */
  play(o) { this.a.play(o); }
  tie(cls, t, ko, done, lock) { const c = cls.c, me = c.club, home = t.h === me, e = c.S.cal[c.S.at], id = S.compAt(c.S, e, c.div[me]); this.play({ src: [cls.src(me), cls.src(home ? t.a : t.h)], home: home ? 0 : 1, knockout: ko, lock, done, ...this.venue(id, c.S, e, t) }); }
  /** ground, light and caption for a date of a competition */
  venue(id, C, e, t) { const q = COMPS[id], E = e[0] === 'E' ? [C.eu, C.eu.cal[e[1]]] : [C, e], fin = E[1][0] === 'K' && S.ties(E[0], E[1]).length === 1; return { comp: id, stage: S.stage(E[0].type === 'season' ? { ...E[0], type: 'x' } : E[0], E[1]), final: fin, ground: fin ? FINAL[id] : q.ground || teamById(t.h).ground, time: q.time || (q.night || fin ? 'night' : undefined) }; }
  out(sc) { this.a.go(sc); }
  gifted(t, html, next) { this.gift = { t, html, next }; this.a.go('reward'); }

  act(k, d) {
    const a = this.a, ui = a.ui, go = (s) => a.go(s), M = this.mgr, P = this.pro, K = this.club;
    switch (k) {
      // challenge of the day, scenarios, shootouts
      case 'multi': go('multi'); break; case 'spot': go('spot'); break; case 'drill': go('drill'); break; case 'drills': if (a.match) { ui.dlg = null; a.end(); } go('drills'); break; case 'dgo': a.drill(d.v); break; case 'local': a.act('versus'); break;
      case 'day': go('day'); this.board(); break;
      case 'dayplay': { const s = daily(), D = this.misc.day && this.misc.day.k === s.key ? this.misc.day : (this.misc.day = { k: s.key, n: 0, best: 0, ok: 0 }); if (D.n >= 3) break; D.n++; this.store('misc'); this.scen(s, teamById(s.me), teamById(s.op), s.level, (r) => { D.best = Math.max(D.best, r.pts); if (r.ok) D.ok = 1; this.store('misc'); if (D.best === r.pts && this.misc.share) this.post(); }); break; }
      case 'scen': { const s = SCEN[+d.k]; this.scen(s, ALL[a.s.t0], ALL[a.s.t1], a.s.level, (r) => { if (r.ok) { this.misc.scen = { ...this.misc.scen, [s.id]: Math.max(a.s.level + 1, (this.misc.scen || {})[s.id] || 0) }; this.store('misc'); } }); break; }
      case 'dayshare': this.misc.share = this.misc.share ? 0 : 1; this.store('misc'); if (this.misc.share) this.post(); else save.withdraw('daily').then(() => this.board()); go('day'); break;
      case 'ladder': go('ladder'); break;
      case 'climb': { const n = (this.misc.rung || 0) + 1, g = rung(n); this.play({ src: [ALL[a.s.t0], g.src], ground: teamById(g.id).ground, level: g.level, pensOnly: true, knockout: true, title: `Bậc ${n}`, sub: g.boss ? `Thủ môn trùm: ${g.src.squad[0].name}` : teamById(g.id).name, done: (m) => { const ok = m.winner() === 0; if (ok) { this.misc.rung = n; this.misc.top = Math.max(this.misc.top || 0, n); } else this.misc.rung = 0; this.store('misc'); this.gifted(ok ? `Qua bậc ${n}` : `Dừng ở bậc ${n}`, `<div class="rt"><b class="w">${this.misc.top || 0}</b><span>Bậc cao nhất của bạn</span></div>` + lines([['Tỉ số luân lưu', m.pens ? m.pens.log.map((L) => L.filter(Boolean).length).join(' : ') : 'Bỏ cuộc'], ['Tiếp theo', ok ? `Bậc ${n + 1}` : 'Bắt đầu lại từ bậc 1']]), 'ladder'); } }); break; }
      case 'pens2': a.act('versus'); a.s.pens = true; a.tab = 'seats'; go('hub'); break; case 'pens1': a.act('quick'); a.s.pens = true; go('hub'); break;
      case 'learn': a.act('learn'); break;
      // online
      case 'online': go('online'); this.lobby.connect(); break;
      case 'nopen': if (this.nick()) this.lobby.open(this.nick()).then(() => this.hostCfg()); else { this.lobby.err = 'Hãy nhập tên của bạn.'; go('online'); } break;
      case 'njoin': { const c = (d.v || this.form.code || '').toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 4 && this.nick()) { this.lobby.enter(c, this.nick(), false).then((ok) => { if (ok) this.watch(); }); setTimeout(() => { if (this.lobby.R && !this.lobby.host && !this.lobby.met) { this.lobby.leave(); this.lobby.err = 'Không có phòng nào với mã này.'; go('online'); } }, 5000); } else { this.lobby.err = c.length === 4 ? 'Hãy nhập tên của bạn.' : 'Mã phòng gồm bốn chữ cái.'; go('online'); } break; }
      case 'nleave': this.lobby.leave(); go('online'); break;
      case 'nside': this.lobby.side = 1 - this.lobby.side; this.lobby.set({ t: this.lobby.side }); this.lobby.change(); break;
      case 'nteam': { const g = this.lobby.cfg, i = +d.i; g.t[i] = beside(g.t[i], +d.d, g.t[1 - i]); this.lobby.set({ cfg: g }); go('online'); break; }
      case 'nstart': this.hostStart(); break;
      // draft and friends
      case 'dform': this.dr = C.Draft.start(d.v); K.c.draft = this.dr.d; if (K.c.freeDraft) K.c.coins -= C.DRAFT_COST; K.c.freeDraft = 1; this.store('club'); go('draft'); break;
      case 'draft': this.dr = K.c.draft ? new C.Draft(K.c.draft) : null; go('draft'); break;
      case 'dslot': this.dr.options(d.v); this.store('club'); go('draft'); break; case 'dtake': this.dr.take(d.v); this.store('club'); go('draft'); break;
      case 'dplay': { const D = this.dr, f = D.d.foe; this.play({ src: [D.src(K.c.name, K.c.kit), C.Club90.foe(f)], ground: K.c.ground, level: [0, 1, 2, 3][D.d.w], knockout: true, title: `Draft, trận ${D.d.w + 1}`, sub: f.name, done: (m) => { if (m.winner() === 0) { D.d.w++; if (D.d.w < 4) D.next(); } else D.d.lost = true; this.store('club'); go('draft'); } }); break; }
      case 'dend': { const P = C.draftPrize(this.dr.d.w); for (const x of P) typeof x === 'number' ? K.c.coins += x : K.c.bag.push(x); K.c.draft = null; this.dr = null; this.store('club'); this.kt = 'shop'; go('c90'); break; }
      case 'kshare': { const on = this.misc.squad; if (on) { this.misc.squad = 0; this.store('misc'); save.withdraw('squads').then(() => this.friends()); go('c90'); } else save.publish('squads', C.squadCard(K)).then((ok) => { if (ok) { this.misc.squad = 1; this.store('misc'); this.friends(); } else ui.ask({ t: 'Chưa chia sẻ được', p: 'Không kết nối được với máy chủ của game.', acts: [['close', 'Đã hiểu']] }); }); break; }
      case 'kfriend': { const q = this.pals[+d.k], f = q && C.readSquad(q); if (f) this.match90('squad', null, this.kl ?? 1, f); break; }
      case 'kupd': save.publish('squads', C.squadCard(K)).then(() => this.friends()); break;
      case 'msel2': this.mt = 'squad'; this.sel = d.v; go('mgr'); break;
      case 'klv': this.kl = +d.v; go('c90'); break;
      // tournaments
      case 'comp': go('comp'); break;
      case 'cptab': this.cpt = d.v; ui.screen = ''; go('comp'); break;
      case 'conce': this.once = +d.v; go('compNew'); break;
      case 'ctype': { const r = this.comp[d.v]; this.ct = d.v; this.once = +TABS[2][2].includes(d.v); this.cv = null; if (r) { this.cur = r; go('compRun'); } else { const L = COMPS[d.v].pool(), f = ALL[a.s.t0].id; this.pickId = L.includes(f) ? f : L[0]; go('compNew'); } break; }
      case 'cpick': case 'mpick': this.pickId = d.v; go(ui.screen); break;
      case 'plg': this.pl = d.v; go(ui.screen); break;
      // the list of all sides, for a friendly or an online room
      case 'teams': { const net = ui.screen === 'online', q = ui.screen === 'hub' && a.kick.c, t = net ? this.lobby.cfg.t : q ? q.t.map((x) => ALL.findIndex((y) => y.id === x)) : [a.s.t0, a.s.t1], i = +d.i; this.tp = { i, net, pool: q ? poolOf(a.kick) : null, back: ui.screen, lg: ALL[t[i]].lg, cur: ALL[t[i]].id, off: ui.screen === 'home' ? '' : ALL[t[1 - i]].id }; go('teams'); break; }
      case 'tlg': this.tp.lg = d.v; go('teams'); break;
      case 'tback': go(this.tp.back); break;
      case 'tpick': { const q = this.tp, n = ALL.findIndex((t) => t.id === d.v); if (q.net) { const g = this.lobby.cfg; if (this.lobby.R && g) { g.t[q.i] = n; this.lobby.set({ cfg: g }); } } else if (q.pool) a.kick.set(q.i, d.v); else a.side(q.i, n); go(q.back); break; }
      case 'cstart': this.cur = this.comp[this.ct] = { S: S.start(this.ct, this.pickId, COMPS[this.ct].format === 'league' && !!this.once) }; this.store('comp'); go('compRun'); break;
      case 'cview': this.cv = d.v; go('compRun'); break;
      case 'cagain': this.ct = this.cur.S.id || this.cur.S.type; delete this.comp[this.ct]; this.store('comp'); this.pickId = this.cur.S.me; this.once = +TABS[2][2].includes(this.ct); this.cur = null; go('compNew'); break;
      case 'cend': while (!S.done(this.cur.S)) S.advance(this.cur.S, S.staticClub, null); this.store('comp'); go('compRun'); break;
      case 'cskip': for (let i = 0; i < 5 && !S.done(this.cur.S); i++) S.advance(this.cur.S, S.staticClub, null); this.store('comp'); go('compRun'); break;
      case 'csim': S.advance(this.cur.S, S.staticClub, null); this.store('comp'); go('compRun'); break;
      case 'cplay': { const c = this.cur.S, t = S.mine(c), home = t.h === c.me, src = (id) => { const s = S.staticClub(id); return S.srcOf(id, s); }, ko = S.isKo(c); a.kick.offer({ src: [src(c.me), src(home ? t.a : t.h)], home: home ? 0 : 1, knockout: ko, ...this.venue(c.id || c.type, c, c.cal[c.at], t), done: (m) => { S.advance(c, S.staticClub, this.read(m, home).r); this.store('comp'); this.out('compRun'); } }, 'compRun'); break; }
      // manager
      case 'career': go('career'); break;
      case 'mgr': this.mt = 'next'; this.sel = this.msel = this.say = null; if (M) go('mgr'); else { this.pickId = this.fav; go('mgrNew'); } break;
      case 'mstart': this.mgr = S.Manager.create(this.pickId); this.store('mgr'); this.mt = 'next'; go('mgr'); break;
      case 'mt': this.mt = d.v; this.sel = this.msel = this.say = null; ui.screen = ''; go('mgr'); break;
      case 'tview': this.tv = d.v; go(ui.screen); break;
      case 'mans': M.answer(+d.k); this.store('mgr'); go('mgr'); break;
      case 'mjob': M.take(d.v); this.store('mgr'); go('mgr'); break;
      case 'myear': M.nextYear(); this.store('mgr'); go('mgr'); break;
      case 'mtrain': M.c.train = d.v; this.store('mgr'); go('mgr'); break;
      case 'mpro': this.say = M.promote(d.v); this.store('mgr'); go('mgr'); break; case 'mscout': if (M.upScout()) this.store('mgr'); go('mgr'); break; case 'mrenew': this.say = M.renew(d.v); this.store('mgr'); go('mgr'); break;
      case 'mtac': M.c.clubs[M.c.club].tac = setTac(M.my.tac, d.id, +d.v); this.store('mgr'); go('mgr'); break; case 'mrole': { const i = M.my.xi.indexOf(this.sel); if (i >= 0) { M.my.roles = M.my.roles || Array(11).fill(1); M.my.roles[i] = +d.v; } this.store('mgr'); go('mgr'); break; } case 'mafford': this.rich = !this.rich; go('mgr'); break;
      case 'mform': M.my.roles = null; M.setForm(d.v); this.sel = null; this.store('mgr'); go('mgr'); break;
      case 'mauto': M.auto(); this.sel = null; this.store('mgr'); go('mgr'); break;
      case 'msel': if (this.sel && this.sel !== d.v) { M.swap(this.sel, d.v); this.sel = null; this.store('mgr'); } else this.sel = this.sel === d.v ? null : d.v; go('mgr'); break;
      case 'mlist': { const p = M.my.sq.find((q) => q.id === this.sel); p.list = p.list ? 0 : 1; this.store('mgr'); go('mgr'); break; }
      case 'mfil': this.mf = d.v; go('mgr'); break;
      case 'mpickp': this.msel = d.v; this.say = null; this.bid = S.value(S.findPlayer(M.c, d.v).p); go('mgr'); break;
      case 'mbid': { const r = M.bid(this.msel, this.bid); this.say = r.text; if (r.ok) this.msel = null; this.store('mgr'); go('mgr'); break; }
      case 'msell': { const o = M.c.offers[+d.k], p = M.my.sq.find((q) => q.id === o.pid); this.say = M.sell(+d.k, d.v === '1') || (d.v === '1' ? '' : `Bạn giữ ${p.name}.`); this.store('mgr'); go('mgr'); break; }
      case 'msim': { const t = S.mine(M.c.S), res = M.pass(null); this.store('mgr'); if (t) this.brief(t, res, 'mgr'); else go('mgr'); break; }
      case 'mplay': { const t = M.fixture(), S0 = M.c.S; if (!t) { go('mgr'); break; } this.tie(M, t, S.isKo(S0), (m) => { const q = this.read(m, t.h === M.c.club); M.pass(q.r, q.by, q.ex); this.store('mgr'); this.out('mgr'); }); break; }
      case 'mreset': ui.ask({ t: 'Bắt đầu lại?', p: 'Sự nghiệp huấn luyện viên hiện tại sẽ bị xóa.', acts: [['mwipe', 'Xóa và làm lại', 'alt'], ['close', 'Giữ lại']] }); break;
      case 'mwipe': ui.dlg = null; this.mgr = null; save.set('mgr', null); this.pickId = 'hda'; go('mgrNew'); break;
      // player
      case 'pro': this.pt = 'next'; if (P) go('pro'); else { this.form.club = this.fav; go('proNew'); } break;
      case 'pset': this.form[d.id] = d.v; go('proNew'); break; case 'pclub': this.form.club = d.v; go('proNew'); break;
      case 'pstart': { const f = this.form; this.pro = S.Pro.create({ name: f.name.trim() || 'Tân Binh', pos: f.pos, club: f.club, number: f.num, foot: f.foot, look: { skin: f.skin, hairStyle: f.hairStyle, hairColor: f.hairColor, boots: f.boots, beard: 0, face: +f.face, build: +f.build } }); this.store('pro'); this.pt = 'next'; go('pro'); break; }
      case 'pt': this.pt = d.v; ui.screen = ''; go('pro'); break;
      case 'pskill': P.spend(d.v); this.store('pro'); go('pro'); break;
      case 'pyear': P.nextYear(d.v); this.store('pro'); go('pro'); break;
      case 'psim': { const g = P.pass(null); this.store('pro'); g ? this.proGift(g) : go('pro'); break; }
      case 'pplay': { const t = P.fixture(), S0 = P.c.S; if (!t) { go('pro'); break; } this.tie(P, t, S.isKo(S0), (m) => { const q = this.read(m, t.h === P.c.club), p = m.teams[0].lock; const g = P.pass(q.r, q.by, { g: p.goals, a: p.assists, on: p.onT, tk: p.tackles, po: p.passOk, r: q.by.me || 6 }); this.store('pro'); this.proGift(g); }, P.slot()); break; }
      case 'preset': ui.ask({ t: 'Tạo cầu thủ khác?', p: `Sự nghiệp của ${P.me.name} sẽ bị xóa.`, acts: [['pwipe', 'Xóa và làm lại', 'alt'], ['close', 'Giữ lại']] }); break;
      case 'pwipe': ui.dlg = null; this.pro = null; save.set('pro', null); this.form = this.blank(); go('proNew'); break;
      // cards
      case 'c90': this.kt = 'play'; this.slot = null; go(K ? 'c90' : 'c90New'); break;
      case 'kstart': this.club = C.Club90.create(this.form.club90.trim()); this.store('club'); this.kt = 'team'; go('c90'); break;
      case 'kt': if (d.v === 'pals') this.friends(); this.kt = d.v; this.slot = null; ui.screen = ''; go('c90'); break;
      case 'kform': K.setForm(d.v); this.slot = null; this.store('club'); go('c90'); break; case 'kauto': K.auto(); this.slot = null; this.store('club'); go('c90'); break;
      case 'kslot': this.slot = this.slot === d.v ? null : d.v; go('c90'); break;
      case 'kput': { const e = K.place(this.slot, +d.v); if (e) ui.ask({ t: 'Không thể đổi', p: e, acts: [['close', 'Đã hiểu']] }); else { this.slot = null; this.store('club'); go('c90'); } break; }
      case 'kbuy': if (K.buy(d.v)) { this.store('club'); this.open(d.v); } break; case 'kopen': this.open(d.v); break;
      case 'kskip': this.reveal = false; go('opening'); break;
      case 'kdupnow': case 'kdups': { const n = K.dups(), w = n.reduce((s, u) => s + K.sell(u), 0); this.store('club'); if (k === 'kdups') { ui.ask({ t: `Đã bán ${n.length} thẻ`, html: `<p>Nhận ${coin(w)}</p>`, acts: [['close', 'Đóng']] }); break; } } // falls through
      case 'kdone': this.kt = K.c.bag.length ? 'shop' : 'team'; go('c90'); break;
      case 'kmkt': { const m = K.c.mkt[+d.k], c = C.POOL[m.id]; ui.ask({ t: 'Mua cầu thủ này?', html: `<div class="one1">${card(c, { c: 'lg' })}</div><p>Giá ${coin(m.p)}, bạn có ${coin(K.c.coins)}.</p>`, acts: [['close', 'Để sau', 'alt'], ...(K.c.coins >= m.p ? [['kmbuy', 'Mua', '', `data-k="${d.k}"`]] : [])] }); break; }
      case 'kmbuy': ui.dlg = null; K.buyCard(+d.k); this.store('club'); go('c90'); break;
      case 'kfil': this.kf = d.v; go('c90'); break;
      case 'kinfo': { const c = K.card(+d.v), used = K.used.has(c.u), ev = K.c.evo && K.c.evo.u === c.u, D = `data-v="${c.u}"`; ui.ask({ t: c.name, html: `<div class="one1">${card(c, { c: 'lg' })}<div><p>${C.TIER[c.t]}, ${C.NATIONS[c.nat][0]}</p><p>${c.club ? `${teamById(c.club).name}` : 'Huyền thoại, hợp với mọi đội hình'}</p>${ui.skills(c)}${used ? '<p>Đang trong đội</p>' : ev ? '<p>Đang tiến hóa</p>' : `<p>Bán được ${coin(C.worth(c))}</p>`}</div></div>`, acts: [['close', 'Đóng', 'alt'], ...(!K.c.evo && K.canEvo(c) ? [['kevo', 'Tiến hóa', 'alt', D]] : []), ...(!used && !ev ? [['ksell', 'Bán', '', D]] : [])] }); break; }
      case 'ksell': ui.dlg = null; K.sell(+d.v); this.store('club'); go('c90'); break; case 'kevo': ui.dlg = null; K.evolve(+d.v); this.store('club'); this.kt = 'tasks'; go('c90'); break;
      case 'kclaim': { const g = K.claim(+d.k); this.store('club'); go('c90'); if (typeof g === 'string') ui.ask({ t: 'Nhận gói', html: `<p>${C.PACKS[g].name} đã vào kho.</p>`, acts: [['close', 'Để sau', 'alt'], ['kopen', 'Mở ngay', '', `data-v="${g}"`]] }); break; }
      case 'kswap': { const s = C.SWAPS[+d.k], L = K.match(s); ui.ask({ t: s.name, html: `<p>Đổi ${L.length} thẻ này lấy ${C.PACKS[s.give].name}?</p><div class="cards s">${L.map((c) => card(c)).join('')}</div>`, acts: [['close', 'Để sau', 'alt'], ['kswapok', 'Đổi', '', `data-k="${d.k}"`]] }); break; }
      case 'kswapok': { const s = C.SWAPS[+d.k]; ui.dlg = null; if (K.swap(+d.k)) { this.store('club'); this.open(s.give); } break; }
      case 'krank': this.match90('rank', K.c.rank, C.divLevel(K.c.div)); break; case 'ksquad': { const i = +d.k; this.match90('squad', K.c.opp[i], i + (K.ovr > 80 ? 1 : 0)); break; }
      case 'gift': { const g = this.gift; this.gift = null; go(g ? g.next : 'home'); break; }
      case 'close': ui.dlg = null; ui.show(ui.screen); break;
      default: ui.dlg = null; a.act(k, d);
    }
  }
  step(id, d) { const cyc = (L, v) => L[(L.indexOf(v) + d + L.length) % L.length], f = this.form, K = this.club; if (id === 'bid') { const s = this.bid < 5 ? .2 : this.bid < 20 ? .5 : this.bid < 60 ? 1 : 2; this.bid = Math.max(.2, Math.round((this.bid + d * s) * 10) / 10); } else if (id === 'num') f.num = (f.num - 1 + d + 99) % 99 + 1; else if (id === 'face') f.face = (+f.face + d + 6) % 6; else if (id === 'build') f.build = (+f.build + d + 6) % 6; else if (id === 'foot') f.foot = f.foot === 'R' ? 'L' : 'R'; else if (id === 'kkit') { K.c.kit = cyc(['own', ...TEAMS.map((t) => t.id)], K.c.kit); this.store('club'); } else if (id === 'kground') { K.c.ground = cyc(GROUNDS.map((g) => g.id), K.c.ground); this.store('club'); } else return false; return true; }
  open(k) { const L = this.club.open(k); if (!L) return; this.a.ui.dlg = null; this.club.mark(); this.store('club'); this.got = L; this.reveal = !matchMedia('(prefers-reduced-motion:reduce)').matches; this.a.go('opening'); }
  match90(mode, foe, lv, pal) { const K = this.club; this.play({ src: [K.src(), pal ? pal.src : C.Club90.foe(foe)], home: 0, ground: K.c.ground, level: lv, done: (m) => { const q = this.read(m, true), T = m.teams[0], by = {}, add = (u, n) => { if (u) by[u] = (by[u] || 0) + n; }; for (const l of T.log || []) add(l.info.u, l.goals + l.assists); for (const p of T.players) add(p.info.u, p.goals + p.assists); const r = K.finish({ mode, gf: q.gf, ga: q.ga, win: q.w === 0 ? 1 : q.w === null ? 0 : -1, lv, by, in: [...T.players.map((p) => p.info.u), ...(T.log || []).map((l) => l.info.u)] }); this.store('club'); this.gifted(r.up ? `Lên ${C.divName(K.c.div)}` : 'Phần thưởng', lines([...r.out.map(([t, n]) => [t, n ? coin(n) : '']), ['Tổng cộng', coin(r.coins)], ...(r.up ? [['Quà thăng hạng', K.c.div < 4 ? 'Gói Ngôi Sao' : 'Gói Vàng']] : []), ...(mode === 'rank' && !r.up ? [['Điểm hạng', `${K.c.pts} / ${C.NEED}`]] : []), ...(r.evo ? [[`${esc(r.evo.name)} tiến hóa`, `Chỉ số ${r.evo.o}`]] : [])]), 'c90'); } }); }
  // ---- one-off situations
  scen(s, A, B, level, end) { this.play({ src: [A, B === A ? CORE[(CORE.indexOf(A) + 1) % CORE.length] : B], ground: A.ground, level, time: s.time, minutes: s.minutes, start: s.start, pensOnly: s.pensOnly, knockout: s.knockout, title: s.name, sub: s.text, done: (m) => { const r = judge(s, m); end(r); this.gifted(r.ok ? 'Hoàn thành' : 'Chưa đạt', `<div class="rt"><b class="w">${r.pts}</b><span>${esc(s.name)}</span></div>` + lines(r.rows.map(([n, v]) => [n, (v > 0 ? '+' : '') + v])), 'day'); } }); }
  post() { const D = this.misc.day; if (D) save.publish('daily', { k: D.k, s: D.best, n: this.nick() || 'Người chơi', t: Date.now() }).then(() => this.board()); }
  board() { save.board('daily', (c) => c.where('k', '==', dayKey()).orderBy('s', 'desc').limit(20)).then((L) => { this.top = L; if (this.a.ui.screen === 'day' && !this.a.ui.dlg) this.a.ui.show('day'); }); }
  friends() { save.board('squads', (c) => c.orderBy('t', 'desc').limit(30)).then((L) => { this.pals = L; const u = this.a.ui; if (u.screen === 'c90' && this.kt === 'pals' && !u.dlg) u.show('c90'); }); }
  // ---- online
  nick() { const n = (this.form.nick || this.misc.nick || '').trim().slice(0, 14); if (n && n !== this.misc.nick) { this.misc.nick = n; this.store('misc'); } return n; }
  hostCfg() { const s = this.a.s, L = this.lobby; if (!L.R) return; L.cfg = { t: [s.t0, s.t1] }; L.set({ cfg: L.cfg, go: null, s: null }); }
  hostStart() { const L = this.lobby, s = this.a.s, P = L.players(); if (P.length < 2 || !P.some((p) => p.side === 0) || !P.some((p) => p.side === 1)) { this.a.ui.ask({ t: 'Chưa đủ người', p: 'Mỗi đội cần ít nhất một người.', acts: [['close', 'Đã hiểu']] }); return; } L.set({ s: null }); const g = { id: Date.now() % 1e8, t: L.cfg.t, seats: P.map((p) => [p.peer, p.side, p.name]), g: this.a.gid(ALL[L.cfg.t[0]]), tm: s.time, mn: s.minutes, ko: s.pens ? 1 : 0 }; L.live = true; L.set({ go: g }); L.sync(); this.netStart(g); }
  /** a guest follows the host's start signal */
  watch() { const L = this.lobby; L.onPeers = () => { const g = L.go; if (!L.host && g && g.id !== this.gid && this.a.state === 'menu' && Array.isArray(g.seats)) { this.gid = g.id; L.live = true; this.netStart(g); } }; L.onPeers(); }
  netStart(g) { const L = this.lobby, me = L.R && L.R.peers().find((p) => p.sameTab), T = (g.t || []).map((i) => ALL[i | 0]); if (!me || !T[0] || !T[1] || T[0] === T[1]) return; const seats = g.seats.slice(0, 4).map((q) => ({ peer: String(q[0]), side: q[1] ? 1 : 0, name: String(q[2] || '').slice(0, 14) })), mine = seats.find((q) => q.peer === me.peer); if (!mine) { L.live = false; return; } this.a.online = { lobby: L, host: L.host, me: me.peer, side: mine.side, seats, n: 0 }; this.play({ src: T, ground: built(g.g) ? g.g : 'arch', time: g.tm, minutes: Math.max(2, Math.min(10, +g.mn || 3)), knockout: true, pensOnly: !!g.ko, level: 3, title: seats.filter((q) => !q.side).map((q) => q.name).join(' + ') + ' gặp ' + seats.filter((q) => q.side).map((q) => q.name).join(' + '), sub: ' ', done: () => { L.live = false; if (L.host && L.R) L.set({ go: null, s: null }); L.sync(); this.a.go('online'); } }); }
  proGift(g) { const c = this.pro.c, t = g.st, l = c.log[0]; this.gifted(`${l.s[0]} : ${l.s[1]} trước ${teamById(l.o).name}`, `<div class="rt"><b class="w">${String(t.r).replace('.', ',')}</b><span>Điểm đánh giá</span></div>` + lines([['Bàn thắng', t.g], ['Kiến tạo', t.a], ...g.task.map((k, i) => [k[2], g.hit[i] ? 'Đạt' : 'Chưa đạt']), ['Kinh nghiệm', '+' + g.xp], ...(g.up ? [[`Lên cấp ${c.lvl}`, `+${g.up * 3} điểm chỉ số`]] : [])]), 'pro'); }
  brief(t, r, next) { const n = (id) => teamById(id).name; this.gifted('Kết quả mô phỏng', `<div class="rt"><b class="w">${r.s.join(' : ')}</b><span>${n(t.h)} gặp ${n(t.a)}${r.p ? `, luân lưu ${r.p.join(' - ')}` : ''}</span></div>` + lines([0, 1].flatMap((i) => r.g[i].slice().sort((a, b) => a[2] - b[2]).map((g) => { const f = S.findPlayer(this.mgr.c, g[0]); return [f ? esc(f.p.name) : '', `${n(i ? t.a : t.h)} ${g[2]}'`]; }))), next); }
}
