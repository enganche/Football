// Kick Off: one match on its own, a friendly or a match of any competition, and what is settled before the whistle: shirts, ball, line-up, ground.
// Kick holds the choices and turns them into a fixture; kickScreens draws them (mixed into UI.prototype).
import { ALL, FORMS, LEAGUES, league, teamById, ovr } from './teams.js';
import { COMPS, TABS, FINAL, loadFace, markUrl, bgUrl, cupUrl, look, say } from './comps.js';
import { bestXI, power, KO } from './season.js';
import { CHOICE, ground, groundFor } from './grounds.js';
import { BALLS, ballName, ballStyle, ballUrl } from './balls.js';
import { apart } from './wear.js';
import { crestUrl, shirtUrl } from './art.js';
import { LEVELS } from './match.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), TIMES = { day: 'Ban ngày', dusk: 'Hoàng hôn', night: 'Buổi tối' }, WHEN = Object.keys(TIMES);
/** the matches of a competition that can be played on their own: [name, 0 group or league, 1 knock-out, 2 the final] */
export function rounds(id) {
  const q = COMPS[id], P = q.pool(), ko = (m) => { const L = []; for (; m >= 2; m /= 2) L.push([KO(m), m === 2 ? 2 : 1]); return L; }, one = (n, f) => Array.from({ length: n }, (_, i) => [f(i + 1), 0]);
  if (q.format === 'league') return one((P.length - 1) * 2, (i) => `Vòng ${i}`); if (q.format === 'cup') return ko(q.paired ? 4 : 16);
  if (q.format === 'swiss') return [...one(5, (i) => `Lượt ${i} trên 5`), ...ko(8)]; return [...one(3, (i) => `Vòng bảng, lượt ${i}`), ...ko(q.field(P[0]).length / 2)];
}
export const hasFinal = (id) => COMPS[id].format !== 'league';
/** a stored line-up fits this side: a known shape and every player once, a keeper in goal */
export const fits = (t, L) => { const n = t.squad.length + t.bench.length; return !!L && !!FORMS[L.f] && Array.isArray(L.x) && L.x.length === n && new Set(L.x).size === n && L.x.every((i) => Number.isInteger(i) && i >= 0 && i < n) && [...t.squad, ...t.bench][L.x[0]].pos === 'GK'; };
/** the side with its players in the places of the line-up */
export function lineUp(t, L) { if (!fits(t, L)) return t; const P = [...t.squad, ...t.bench], n = t.squad.length; return { ...t, form: L.f, squad: L.x.slice(0, n).map((i) => P[i]), bench: L.x.slice(n).map((i) => P[i]) }; }

export class Kick {
  constructor(app) { this.a = app; this.mode = 'quick'; this.tab = 'go'; this.cpt = 'vn'; this.cup = false; this.c = this.fx = this.sel = null; this.who = 0; this.msg = ''; this.want = { key: '', v: [null, null] }; this.memo = new WeakMap(); }
  /** a fresh friendly */
  clear() { this.c = this.fx = this.sel = null; this.msg = ''; this.who = 0; this.tab = 'go'; }
  get duo() { return !this.fx && this.a.mode === 'versus'; }
  /** competition whose colours the screens wear */
  get comp() { return this.fx ? this.fx.comp || null : this.c ? this.c.id : null; }
  get round() { return this.c ? rounds(this.c.id)[this.c.at] : null; }
  get final() { return this.fx ? !!this.fx.final : !!this.c && this.round[1] === 2; }
  get stage() { return this.fx ? this.fx.stage || this.fx.title || '' : this.c ? this.round[0] : ''; }
  // ---- the two sides
  base() { const s = this.a.s; return this.fx ? this.fx.src : this.c ? this.c.t.map(teamById) : [ALL[s.t0], ALL[s.t1]]; }
  /** may this side be arranged here: my own, or both when they are played from one machine */
  mine(i) { return !(this.fx && this.fx.own) && (i === 0 || this.duo); }
  pair() { return this.base().map((t, i) => this.mine(i) ? this.dress(t) : t); }
  dress(t) { const L = this.a.s.lines[t.id]; if (!L) return t; const m = this.memo.get(L); if (m && m.t === t) return m.r; const r = lineUp(t, L); this.memo.set(L, { t, r }); return r; }
  next(i, d) { const c = this.c, P = new Set(COMPS[c.id].pool()), L = league(teamById(c.t[i]).lg).map((t) => t.id).filter((x) => P.has(x)); let k = L.indexOf(c.t[i]); do k = (k + d + L.length) % L.length; while (L[k] === c.t[1 - i] && L.length > 1); c.t[i] = L[k]; }
  set(i, id) { const c = this.c; if (c.t[1 - i] === id) c.t[1 - i] = c.t[i]; c.t[i] = id; }
  /** start from a competition: my club if it plays there, against the best of the others; cup: straight to the final */
  pick(id, cup) {
    const s = this.a.s, q = COMPS[id], L = q.pool().map(teamById).sort((a, b) => b.ovr - a.ovr), me = L.find((t) => t.id === ALL[s.t0].id) || L[0], op = q.paired && L.find((t) => t.region !== me.region) || L.find((t) => t.id === ALL[s.t1].id && t !== me) || L.find((t) => t !== me); this.fx = null;
    this.c = { id, at: cup ? rounds(id).length - 1 : 0, t: [me.id, op.id], ground: null, time: null, ball: null };
  }
  // ---- shirts, ball, ground
  wants(T) { return this.want.key === T.map((t) => t.id).join() ? this.want.v : [null, null]; }
  wearing(i) { const T = this.a.pair(), k = this.a.kits()[i]; return k === T[i].away ? 'away' : 'home'; }
  kit(i, v) { const T = this.a.pair(), key = T.map((t) => t.id).join(); if (this.want.key !== key) this.want = { key, v: [null, null] }; this.want.v[i] = v; }
  get clash() { const [a, b] = this.a.kits(); return apart(a, b) < 150; }
  get ball() { return this.fx ? this.fx.ball || this.fx.comp || this.a.s.ball : this.c ? this.c.ball || this.c.id : this.a.s.ball; }
  setBall(id) { if (this.fx) this.fx.ball = id; else if (this.c) this.c.ball = id; else this.a.s.ball = id; }
  /** the competition's own ball comes first */
  balls() { const c = this.comp; return c ? [c, ...BALLS.filter((x) => x !== c)] : BALLS; }
  ground() { const s = this.a.s, c = this.c, h = this.base()[0]; if (this.fx) return this.fx.ground || h.ground; if (!c) return groundFor(s.stadium, h); return c.ground ? groundFor(c.ground, h) : this.final ? FINAL[c.id] || h.ground : COMPS[c.id].ground || h.ground; }
  time() { const s = this.a.s, c = this.c; if (this.fx) return this.fx.time || s.time; if (!c) return s.time; const q = COMPS[c.id]; return c.time || q.time || (q.night || this.final ? 'night' : 'day'); }
  /** a row was moved one step */
  step(id, d) {
    const c = this.c, cyc = (L, v) => L[(L.indexOf(v) + d + L.length) % L.length]; if (!c) return false;
    if (id === 'qstage') { const n = rounds(c.id).length; c.at = (c.at + d + n) % n; } else if (id === 'qground') c.ground = cyc([null, ...CHOICE.filter((x) => x !== 'home')], c.ground); else if (id === 'qtime') c.time = cyc(WHEN, this.time()); else return false; return true;
  }
  // ---- line-up: L.f the shape, L.x the squad by number, first eleven, then the bench
  line(i) { const t = this.base()[i], L = this.a.s.lines[t.id]; return fits(t, L) ? L : { f: t.form, x: [...t.squad, ...t.bench].map((_, k) => k) }; }
  keep(i, L) { const t = this.base()[i], A = this.a.s.lines, own = L.f === t.form && L.x.every((v, k) => v === k); delete A[t.id]; if (!own) A[t.id] = L; const K = Object.keys(A); if (K.length > 40) delete A[K[0]]; this.a.keep(); }
  swap(i, a, b) { const t = this.base()[i], P = [...t.squad, ...t.bench], L = this.line(i), x = L.x.slice(); [x[a], x[b]] = [x[b], x[a]]; if (P[x[0]].pos !== 'GK') { this.msg = 'Khung thành cần một thủ môn.'; return false; } this.msg = ''; this.keep(i, { f: L.f, x }); return true; }
  /** another shape keeps the eleven and gives each man the place that suits him best */
  form(i, f) { const t = this.base()[i], P = [...t.squad, ...t.bench], L = this.line(i), n = t.squad.length, xi = bestXI(L.x.slice(0, n).map((k) => P[k]), f).xi; this.keep(i, { f, x: [...xi.map((p) => P.indexOf(p)), ...L.x.slice(n)] }); }
  auto(i) { const t = this.base()[i], P = [...t.squad, ...t.bench], L = this.line(i), xi = bestXI(P, L.f).xi.map((p) => P.indexOf(p)), rest = P.map((_, k) => k).filter((k) => !xi.includes(k)); this.keep(i, { f: L.f, x: [...xi, ...rest.sort((a, b) => (P[b].pos === 'GK') - (P[a].pos === 'GK') || ovr(P[b]) - ovr(P[a]))] }); }
  // ---- off we go
  fixture() { const c = this.c, [stage, k] = this.round; return { src: this.pair(), home: 0, comp: c.id, stage, final: k === 2, knockout: k > 0, ground: this.ground(), time: this.time(), ball: this.ball, kick: 1, duo: this.duo }; }
  /** a match of a long competition stops here first; back: where to return to */
  offer(o, back) { this.clear(); this.fx = { ...o }; this.back = back; this.a.go('ready'); }
  start() { const a = this.a, f = this.fx; if (f) { a.play({ ...f, src: this.pair(), ball: this.ball }); return; } if (this.c && a.mode !== 'train') a.play(this.fixture()); else a.start(); }
  again() { this.a.mode = this.mode; this.start(); }
  act(k, d) {
    const a = this.a, ui = a.ui, go = (x) => a.go(x); switch (k) {
      case 'kfr': this.clear(); a.tab = this.duo ? 'seats' : 'teams'; go('hub'); break;
      case 'kcup': this.clear(); this.cup = !!+d.v; if (this.cup && this.cpt === 'abroad') this.cpt = 'vn'; go('kcomp'); break;
      case 'kct': this.cpt = d.v; ui.screen = ''; go('kcomp'); break;
      case 'kc': this.pick(d.v, this.cup); loadFace(d.v); a.tab = this.duo ? 'seats' : 'teams'; go('hub'); break;
      case 'kready': this.tab = 'go'; this.sel = null; go('ready'); break;
      case 'ktab': this.tab = d.v; this.sel = null; this.msg = ''; ui.screen = ''; go('ready'); break;
      case 'kkit': this.kit(+d.i, d.v); go('ready'); break;
      case 'kball': this.setBall(d.v); a.keep(); go('ready'); break;
      case 'kwho': this.who = +d.v; this.sel = null; go('ready'); break;
      case 'kform': this.form(this.who, d.v); go('ready'); break;
      case 'kauto': this.auto(this.who); this.sel = null; go('ready'); break;
      case 'kpick': { const n = +d.k; if (this.sel === null) this.sel = n; else { if (this.sel !== n) this.swap(this.who, this.sel, n); this.sel = null; } go('ready'); break; }
      case 'kback': if (ui.screen === 'ready') { if (this.sel !== null) { this.sel = null; go('ready'); } else if (this.tab !== 'go') { this.tab = 'go'; ui.screen = ''; go('ready'); } else if (this.fx) { const b = this.back; this.clear(); a.modes.out(b); } else { a.tab = 'teams'; go('hub'); } } else if (ui.screen === 'hub' && this.c) { this.c = null; go('kcomp'); } else if (ui.screen === 'kick') a.mode === 'versus' ? a.act('x-multi') : a.goHome(); else go('kick'); break;
    }
  }
}

const TX = { home: 'Áo sân nhà', away: 'Áo sân khách' };
export const kickScreens = {
  // ------------------------------------------------ what kind of match
  kick() {
    this.colors(); const a = this.a, T = a.kick.pair(), v = a.mode === 'versus', G = ground(a.kick.ground()), t = (act, d, art, n, s) => `<button class="tile mode" data-f data-act="${act}" ${d}><img class="art" src="assets/art/${art}.svg" alt=""><span class="w">${n}</span><small>${s}</small></button>`;
    return `<section class="scr home kick">${this.top(v ? 'Chung máy' : 'Kick Off', { back: 'kback' })}<div class="fig b" data-hero="0" style="width:40%;right:0"></div><div class="tiles"><button class="tile main now" data-f data-first data-act="start"><span class="cr"><img src="${crestUrl(T[0].id)}" alt=""><i class="w">vs</i><img src="${crestUrl(T[1].id)}" alt=""></span><span class="w">Đá ngay</span><small>${esc(T[0].name)} gặp ${esc(T[1].name)}, ${G.name}</small></button>${t('kfr', '', 'local', 'Giao hữu', 'Chọn hai đội bất kỳ')}${t('kcup', 'data-v="0"', 'career', 'Trận trong giải', '21 giải, chọn vòng đấu')}${t('kcup', 'data-v="1"', 'trophy', 'Chung kết cúp', 'Đá một trận, trao cúp')}</div></section>`;
  },
  kcomp() {
    const K = this.a.kick, tabs = TABS.map(([v, n, L]) => [v, n, L.filter((k) => !K.cup || hasFinal(k))]).filter((t) => t[2].length), T = tabs.find((t) => t[0] === K.cpt) || tabs[0], L = T[2]; L.forEach(loadFace);
    return `<section class="scr">${this.top(K.cup ? 'Chung kết cúp' : 'Trận trong giải', { back: 'kback', tabs: tabs.map((t) => t.slice(0, 2)), cur: T[0], act: 'kct' })}<div class="posters p${L.length}">${L.map((k) => { const q = COMPS[k]; return `<button class="poster" style="${look(k)};background-image:linear-gradient(180deg,transparent 30%,var(--cb)),url(${bgUrl(k)})" data-f data-act="kc" data-v="${k}"><img class="pcup" src="${cupUrl(k)}" alt=""><img class="pmk" src="${markUrl(k)}" alt=""><b class="bw">${say(k, q.word).replace(/^VĐQG /, '')}</b><span>${K.cup ? q.prize : q.kind}</span><small>${K.cup ? `Chung kết tại ${ground(FINAL[k]).name}` : q.about}</small></button>`; }).join('')}</div></section>`;
  },
  // ------------------------------------------------ before the match
  ready() {
    this.colors(); const a = this.a, K = a.kick, T = a.pair(), id = K.comp, own = K.fx && K.fx.own, tabs = [['go', 'Trước trận'], ['kit', 'Áo đấu'], ...(own ? [] : [['line', 'Đội hình']]), ['ball', 'Bóng'], ...(K.fx ? [] : [['ground', 'Sân']]), ['rules', 'Thiết lập']], tab = tabs.some((t) => t[0] === K.tab) ? K.tab : (K.tab = 'go');
    const head = this.top(id ? this.bar(id) : K.duo ? 'Chung máy' : 'Giao hữu', { back: 'kback', tabs, cur: tab, act: 'ktab', right: tab === 'go' ? '' : `<button class="cta sm" data-f data-act="start">Vào trận</button>` }); return `<section class="scr rdy r-${tab}">${head}${this['r_' + tab](K, T)}</section>`;
  },
  r_go(K, T) {
    const a = this.a, G = ground(K.ground()), k = a.kits(), own = K.fx && K.fx.own, s = a.s, mi = (tab, n, v, art = '') => `<button class="mi" data-f data-act="ktab" data-v="${tab}"><span><b>${n}</b><small>${v}</small></span>${art}</button>`, w = power(T[0].squad, T[0].form);
    return `<div class="fig a" data-hero="0"></div><div class="fig b" data-hero="1"></div>${K.final && K.comp ? `<img class="rcup" src="${cupUrl(K.comp)}" alt="">` : ''}<nav class="mlist"><button class="mi main" data-f data-first data-act="start"><span><b class="w">Vào trận</b><small>${esc(K.stage || (K.duo ? 'Tối đa 4 người' : LEVELS[s.level].name))}</small></span></button>
${mi('kit', 'Áo đấu', `${TX[K.wearing(0)]}${K.clash ? ', dễ nhầm' : ''}`, `<i class="two"><img src="${shirtUrl(k[0].img)}" alt=""><img src="${shirtUrl(k[1].img)}" alt=""></i>`)}${own ? '' : mi('line', 'Đội hình', `${T[0].form}, công ${w.atk}, giữa ${w.mid}, thủ ${w.def}`)}${mi('ball', 'Bóng thi đấu', ballName(K.ball), `<img class="mb" src="${ballUrl(K.ball, 96)}" alt="">`)}${K.fx ? '' : mi('ground', 'Sân và thời tiết', `${G.name}, ${TIMES[K.time()].toLowerCase()}`)}${mi('rules', 'Thiết lập', `${s.minutes} phút mỗi hiệp, ${LEVELS[s.level].name.toLowerCase()}`)}</nav>
<div class="mvs">${T.map((x, i) => `<div class="${i ? 'mvb' : ''}"><img src="${crestUrl(x.id)}" alt=""><span class="${x.name.split(' ').some((z) => z.length > 8) ? 'w nar' : 'w'}">${esc(x.name)}</span></div>`).join('<b>vs</b>')}<p>${G.name}, ${G.city}. ${TIMES[K.time()]}.</p></div>`;
  },
  r_kit(K, T) {
    const k = this.a.kits(), one = (i) => { const on = K.wearing(i), t = T[i]; return `<div class="club kitp ${i ? 'b' : 'a'}"><header><img class="crest" src="${crestUrl(t.id)}" alt=""><div><small>${K.duo ? 'Đội ' + (i + 1) : i ? 'Đối thủ' : 'Đội của bạn'}</small><span class="w nar">${esc(t.name)}</span></div></header><div class="kbs">${['home', 'away'].map((v) => `<button class="kb ${on === v ? 'cur' : ''}" data-f ${!i && on === v ? 'data-first' : ''} data-act="kkit" data-i="${i}" data-v="${v}" aria-pressed="${on === v}"><img src="${shirtUrl(t[v].img)}" alt=""><span>${TX[v].slice(3)}</span></button>`).join('')}</div></div>`; };
    return `<div class="fig a" data-hero="0"></div><div class="fig b" data-hero="1"></div>${one(0)}${one(1)}<p class="kn ${K.clash ? 'bad' : ''}">${K.clash ? 'Hai áo khá giống nhau, trên sân sẽ khó phân biệt.' : 'Hai áo dễ phân biệt.'}</p>`;
  },
  r_line(K, T) {
    if (!K.mine(K.who)) K.who = 0; const i = K.who, t = K.base()[i], L = K.line(i), P = [...t.squad, ...t.bench], n = t.squad.length, F = FORMS[L.f], xi = L.x.slice(0, n).map((x) => P[x]), w = power(xi, L.f), sel = K.sel, sp = sel === null ? null : P[L.x[sel]];
    const node = (p, j) => { const [slot, x, z] = F[j], off = slot !== p.pos && ovr(p) - ovr(p, slot) > 3; return `<button class="node ${sel === j ? 'sel' : ''} ${off ? 'off' : ''}" data-f ${j === n - 1 ? 'data-first' : ''} data-act="kpick" data-k="${j}" style="left:${j ? 50 + z * 45 : 50}%;top:${j ? 78 - (x + .74) / 1.3 * 66 : 91}%"><b>${ovr(p, slot)}</b><span>${esc(p.name)}</span><small>${slot}</small></button>`; };
    const row = (p, j) => `<button class="pl ${sel === j ? 'sel' : ''}" data-f data-act="kpick" data-k="${j}"><b>${p.number}</b><span>${esc(p.name)}</span><small>${p.pos} ${ovr(p)}</small></button>`;
    return `<div class="body sq"><div class="board" style="--c0:${this.a.kits()[i].a}">${xi.map(node).join('')}</div><div class="col">${K.duo ? `<div class="seg">${T.map((x, j) => `<button data-f class="${j === i ? 'cur' : ''}" data-act="kwho" data-v="${j}">${esc(x.name)}</button>`).join('')}</div>` : ''}<div class="seg">${Object.keys(FORMS).map((f) => `<button data-f class="${f === L.f ? 'cur' : ''}" data-act="kform" data-v="${f}">${f}</button>`).join('')}<button class="btn hot" data-f data-act="kauto" data-key="x" data-kn="Tự xếp">Tự xếp</button></div><div class="pw3"><span>Công<b>${w.atk}</b></span><span>Giữa<b>${w.mid}</b></span><span>Thủ<b>${w.def}</b></span></div>${sp ? `<h3>${esc(sp.name)}</h3>${this.skills(sp, sel < n ? F[sel][0] : sp.pos)}<p class="note">Chọn người thứ hai để đổi chỗ.</p>` : `<p class="note">${K.msg || 'Chọn một người, rồi chọn người thứ hai để đổi chỗ.'}</p>`}<h3>Dự bị</h3>${L.x.slice(n).map((x, j) => row(P[x], n + j)).join('')}${K.fx || i ? '' : this.tacs(this.a.s.tac, 'ktac')}</div></div>`;
  },
  r_ball(K) { const cur = K.ball; return `<div class="body bl"><div class="col"><div class="balls">${K.balls().map((id) => `<button class="bb ${id === cur ? 'cur' : ''}" data-f ${id === cur ? 'data-first' : ''} data-act="kball" data-v="${id}" aria-pressed="${id === cur}"><img data-ball="${id}" alt=""><span>${esc(ballName(id))}</span></button>`).join('')}</div></div><div class="bbig"><img src="${ballUrl(cur, 420)}" alt=""><b class="w">${esc(ballName(cur))}</b><small>${K.comp === cur ? 'Bóng chính thức của giải' : COMPS[cur] ? 'Bóng của ' + COMPS[cur].name : 'Bóng của game'}</small></div></div>`; },
  r_ground(K) { const D = ground(K.ground()); return `<div class="panel opts rows">${(K.c ? ['qground', 'mow', 'tone', 'qtime', 'surface'] : ['stadium', 'mow', 'tone', 'time', 'surface']).map((x) => this.row(x)).join('').replace('data-f', 'data-f data-first')}</div><div class="ginfo"><h2>${D.name}</h2><small>${D.city} · ${D.cap.toLocaleString('vi-VN')} chỗ</small><p>${D.note}</p></div>`; },
  r_rules(K) { return `<div class="fig b" data-hero="0" style="width:34%;right:6%"></div><div class="panel opts rows">${[K.fx ? '' : K.c ? 'qstage' : 'pens', 'level', 'minutes', 'intro', 'camera', ...(K.duo ? [] : ['zoom'])].filter(Boolean).map((x) => this.row(x)).join('').replace('data-f', 'data-f data-first')}</div>`; },
  /** rows that belong to one match of a competition: [name, value] */
  qrow(id) { const K = this.a.kick, c = K.c; return { qstage: ['Vòng đấu', K.stage], qground: ['Sân vận động', c && c.ground ? ground(c.ground).name : K.final ? 'Sân chung kết' : 'Sân của giải'], qtime: ['Thời điểm', TIMES[K.time()], 3, WHEN.indexOf(K.time())] }[id]; },
  /** ball pictures take a moment each, so they come in one after another */
  fillBalls() { const L = [...this.el.querySelectorAll('img[data-ball]')], one = () => { const e = L.shift(); if (!e || !e.isConnected) return; e.src = ballUrl(e.dataset.ball); requestAnimationFrame(one); }; one(); },
};
/** the leagues and sides offered for one side of a match in a competition */
export const poolOf = (K) => { if (!K.c) return null; const P = new Set(COMPS[K.c.id].pool()); return { has: (t) => P.has(t.id), lgs: LEAGUES.filter((l) => league(l.id).some((t) => P.has(t.id))) }; };
export { ballStyle };
