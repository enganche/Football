// Competitions and careers. Pure data and rules: no DOM and no rendering, so whole seasons run headless in Node.
import { COMPS, mainDraw } from './comps.js';
import { TEAMS, FORMS, STATS, D1, D2, ovr, attrs, look, origin, freeNumber, teamById } from './teams.js';
const R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, pick = (L) => L[Math.floor(R() * L.length)], sum = (L, f) => L.reduce((s, x) => s + f(x), 0);

// ------------------------------------------------------------------ line-ups and strength
/** Take a player into a slot: out of position he loses part of every attribute; form and morale move him a little. */
export function adapt(p, slot, bonus = 0) {
  const lose = slot === p.pos ? 0 : Math.max(0, ovr(p) - ovr(p, slot)) * .55, d = bonus - lose + (p.form || 0) + ((p.mor ?? 60) - 60) / 25, o = { ...p }; for (const k of [...STATS, 'gk']) o[k] = Math.round(cl(p[k] + d, 20, 99)); return o;
}
export const fit = (p) => !(p.inj > 0) && !(p.sus > 0);
export function bestXI(sq, form, eff = (p, s) => ovr(p, s) + (p.form || 0) - Math.max(0, 70 - (p.fit ?? 100)) * .25) {
  const F = FORMS[form], ok = sq.filter(fit), left = ok.length > 12 ? ok : sq.slice(), xi = Array(11).fill(null), order = [...F.keys()].sort((a, b) => cnt(left, F[a][0]) - cnt(left, F[b][0]));
  for (const i of order) { let b = -1, bs = -1e9; left.forEach((p, k) => { const s = eff(p, F[i][0]) + (p.pos === F[i][0] ? 3 : 0); if (s > bs) { bs = s; b = k; } }); if (b >= 0) xi[i] = left.splice(b, 1)[0]; }
  left.sort((a, b) => ovr(b) - ovr(a)); const g = left.findIndex((p) => p.pos === 'GK'), bn = g >= 0 ? left.splice(g, 1) : []; return { xi, bench: bn.concat(left).slice(0, 5) };
}
const cnt = (L, pos) => L.filter((p) => p.pos === pos).length;
export function power(xi, form) { const F = FORMS[form]; let a = [0, 0], m = [0, 0], d = [0, 0]; xi.forEach((p, i) => { if (!p) return; const v = ovr(p, F[i][0]) + (p.form || 0) + ((p.mor ?? 60) - 60) / 25, t = /ST|W|CAM/.test(F[i][0]) ? a : /M/.test(F[i][0]) ? m : d; t[0] += v; t[1]++; }); const q = (t) => t[1] ? t[0] / t[1] : 60; return { atk: Math.round(q(a)), mid: Math.round(q(m)), def: Math.round(q(d)), ovr: Math.round(sum(xi, (p) => p ? ovr(p, F[xi.indexOf(p)][0]) : 40) / 11) }; }
const GOALW = { ST: 6, LW: 3.4, RW: 3.4, CAM: 3, LM: 1.8, RM: 1.8, CM: 1.3, CDM: .6, LB: .4, RB: .4, CB: .6, GK: 0 }, ASW = { ST: 1.6, LW: 3, RW: 3, CAM: 3.4, LM: 2.6, RM: 2.6, CM: 2, CDM: 1, LB: 1.4, RB: 1.4, CB: .3, GK: .05 };
const wpick = (L, f) => { let t = sum(L, f) * R(); for (const x of L) { t -= f(x); if (t <= 0) return x; } return L[0]; };
const pois = (l) => { let k = 0, p = Math.exp(-l), s = p, u = R(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; };
/** Result without playing it: goals follow attack against defence, scorers follow position and finishing. */
export function simulate(A, B, o = {}) {
  const pa = power(A.xi, A.form), pb = power(B.xi, B.form), lam = (x, y, h) => 1.3 * Math.exp((x.atk * .6 + x.mid * .4 - y.def * .65 - y.mid * .35) * .055 + h), s = [pois(lam(pa, pb, o.neutral ? 0 : .13)), pois(lam(pb, pa, o.neutral ? 0 : -.05))];
  const g = [A, B].map((T, i) => Array.from({ length: s[i] }, () => { const by = wpick(T.xi.filter(Boolean), (p) => GOALW[p.pos] * (p.sho / 75) ** 3), as = R() < .7 ? wpick(T.xi.filter((p) => p && p !== by), (p) => ASW[p.pos] * (p.pas / 75) ** 3) : null; return [by.id, as && as.id, 1 + Math.floor(R() * 90)]; }));
  const r = { s, g }; if (o.ko && s[0] === s[1]) { r.et = 1; [[A, pa, pb], [B, pb, pa]].forEach(([T, x, y], i) => { for (let n = pois(lam(x, y, 0) / 3); n > 0; n--) { s[i]++; g[i].push([wpick(T.xi.filter(Boolean), (p) => GOALW[p.pos] * (p.sho / 75) ** 3).id, null, 91 + Math.floor(R() * 29)]); } }); }
  if (o.ko && s[0] === s[1]) { const w = R() < .5 + (pa.ovr - pb.ovr) * .008 ? 0 : 1, l = 2 + Math.floor(R() * 3); r.p = w ? [l, l + 1] : [l + 1, l]; } return r;
}
export const won = (r) => r.s[0] > r.s[1] ? 0 : r.s[1] > r.s[0] ? 1 : r.p ? (r.p[0] > r.p[1] ? 0 : 1) : null;

// ------------------------------------------------------------------ competitions
const shuffle = (L) => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
function robin(ids, twice) { const n = ids.length, L = shuffle(ids), out = []; for (let r = 0; r < n - 1; r++) { const m = []; for (let i = 0; i < n / 2; i++) { const a = L[i], b = L[n - 1 - i]; m.push((r + i) % 2 ? [a, b] : [b, a]); } out.push(m); L.splice(1, 0, L.pop()); } return twice ? out.concat(out.map((m) => m.map(([a, b]) => [b, a]))) : out; }
const tie = (h, a) => ({ h, a, r: null });
export const KO = (n) => n === 16 ? 'Vòng 1/8' : n === 8 ? 'Tứ kết' : n === 4 ? 'Bán kết' : 'Chung kết';
/** type: league (everybody twice), cup (straight knockout), group (groups of four, then knockout), swiss (one table, five rounds, top eight go on), season (league plus cup) */
export function newComp(type, me, ids, all, o = {}) {
  const S = { type, me, groups: [], rounds: [], ko: [], cal: [], at: 0, sc: {}, as: {}, n: type === 'group' ? ids.length / 2 : type === 'swiss' ? 8 : type === 'cup' ? ids.length : 16 }; if (o.id) S.id = o.id; ids = ids || (D2.includes(me) ? D2 : D1);
  if (type === 'league' || type === 'season') { S.groups = [ids.slice()]; S.rounds = robin(ids, !o.once).map((m) => m.map(([h, a]) => tie(h, a))); S.cal = S.rounds.map((_, i) => ['L', i]); }
  if (type === 'group') { // four pots by strength, one from each pot in every group
    const L = ids.slice().sort((a, b) => teamById(b).ovr - teamById(a).ovr), n = L.length / 4, pots = [0, 1, 2, 3].map((k) => shuffle(L.slice(k * n, (k + 1) * n))); S.groups = Array.from({ length: n }, (_, g) => pots.map((p) => p[g])); const g = S.groups.map((x) => robin(x)); S.rounds = [0, 1, 2].map((i) => g.flatMap((x) => x[i]).map(([h, a]) => tie(h, a))); S.cal = [0, 1, 2].map((i) => ['L', i]);
  }
  if (type === 'swiss') { S.groups = [ids.slice()]; S.rounds = robin(ids).slice(0, 5).map((m) => m.map(([h, a]) => tie(h, a))); S.cal = S.rounds.map((_, i) => ['L', i]); }
  if (type === 'group' || type === 'swiss') for (let k = S.n, i = 0; k > 1; k /= 2) S.cal.push(['K', i++]);
  if (type === 'cup') { const q = o.paired ? ids : shuffle(ids); S.ko = [Array.from({ length: q.length / 2 }, (_, i) => tie(q[i * 2], q[i * 2 + 1]))]; for (let k = q.length, i = 0; k > 1; k /= 2) S.cal.push(['K', i++]); }
  if (type === 'season') { const q = shuffle(all || mainDraw(me, D1, D2)), n = S.rounds.length; S.ko = [Array.from({ length: 8 }, (_, i) => tie(q[i * 2], q[i * 2 + 1]))]; for (const [at, k] of [[.857, 3], [.643, 2], [.357, 1], [.143, 0]]) S.cal.splice(Math.round(at * n), 0, ['K', k]); }
  return S;
}
/** a stand-alone tournament with its own identity; once: a league with a single match against everybody */
export const start = (id, me, once) => { const q = COMPS[id]; return newComp(q.format, me, q.field(me), undefined, { id, paired: q.paired, once }); };
/** put a continental campaign between the dates of a season */
function abroad(S, id) { S.eu = start(id, S.me); const n = S.eu.cal.length, len = S.cal.length, at = (n === 6 ? [3, 5, 8, 11, 14, 17] : [2, 4, 6, 8, 10, 13, 15, 17]).map((x) => Math.round(x * len / 18)); for (let i = n - 1; i >= 0; i--) S.cal.splice(at[i], 0, ['E', i]); }
/** dates of the season gone by, without the trips abroad */
export const wk = (S) => { let n = 0; for (let i = 0; i < S.at; i++) if (S.cal[i][0] !== 'E') n++; return n; };
export const isKo = (S, e = S.cal[S.at]) => !!e && (e[0] === 'K' || (e[0] === 'E' && S.eu.cal[e[1]][0] === 'K'));
/** all dates of a season without the trips abroad: 18 with eight clubs, 30 with fourteen */
export const weeks = (S) => S.cal.filter((e) => e[0] !== 'E').length;
/** which competition a date belongs to */
export const compAt = (S, e = S.cal[S.at], low = 0) => !e ? null : e[0] === 'E' ? S.eu.id : S.type === 'season' ? (e[0] === 'K' ? 'cup' : low ? 'second' : 'league') : S.id || S.type;
/** clubs in the first knockout round; saves from before the second division had 8 or 4 */
export const koSize = (S) => S.n || (S.type === 'group' ? 4 : 8);
const letters = (S) => S.groups.length > 2;
export const done = (S) => S.at >= S.cal.length;
export const stage = (S, e = S.cal[S.at]) => { if (!e) return ''; if (e[0] === 'E') return `${COMPS[S.eu.id].name}, ${stage(S.eu, S.eu.cal[e[1]]).toLowerCase()}`; return e[0] === 'L' ? (S.type === 'swiss' ? `Lượt ${e[1] + 1} trên 5` : S.type === 'group' ? `Vòng bảng, lượt ${e[1] + 1}` : `Vòng ${e[1] + 1}`) : KO(koSize(S) >> e[1]) + (S.type === 'season' ? ' ' + COMPS.cup.name : ''); };
export const ties = (S, e = S.cal[S.at]) => !e ? [] : e[0] === 'E' ? ties(S.eu, S.eu.cal[e[1]]) : e[0] === 'L' ? S.rounds[e[1]] : S.ko[e[1]] || [];
export const mine = (S, e = S.cal[S.at]) => ties(S, e).find((t) => t.h === S.me || t.a === S.me) || null;
export function table(S, g = 0) {
  const T = Object.fromEntries(S.groups[g].map((id) => [id, { id, P: 0, W: 0, D: 0, L: 0, F: 0, A: 0, pts: 0, last: [] }]));
  for (const m of S.rounds) for (const t of m) { if (!t.r || !T[t.h] || !T[t.a]) continue; const [x, y] = t.r.s; [[T[t.h], x, y], [T[t.a], y, x]].forEach(([q, f, a]) => { q.P++; q.F += f; q.A += a; if (f > a) { q.W++; q.pts += 3; q.last.push('T'); } else if (f === a) { q.D++; q.pts++; q.last.push('H'); } else { q.L++; q.last.push('B'); } }); }
  return Object.values(T).sort((a, b) => b.pts - a.pts || b.F - b.A - a.F + a.A || b.F - a.F || (a.id < b.id ? -1 : 1));
}
/** Finish the current date. `get(id)` gives {xi, form}; `mineRes` is my result, seen from the home side. */
export function advance(S, get, mineRes) {
  const e = S.cal[S.at]; if (!e) return []; if (e[0] === 'E') { const L = advance(S.eu, get, mineRes); S.at++; return L; } const L = ties(S, e), ko = e[0] === 'K'; for (const t of L) { t.r = mineRes && (t.h === S.me || t.a === S.me) ? mineRes : simulate(get(t.h), get(t.a), { ko, neutral: ko }); for (const g of t.r.g) for (const [by, as] of g) { if (by) S.sc[by] = (S.sc[by] || 0) + 1; if (as) S.as[as] = (S.as[as] || 0) + 1; } }
  if (ko && L.length > 1) { const w = L.map((t) => won(t.r) ? t.a : t.h), n = []; for (let i = 0; i < w.length; i += 2) n.push(tie(w[i], w[i + 1])); S.ko[e[1] + 1] = n; }
  if (S.type === 'group' && e[0] === 'L' && e[1] === 2) { const t = S.groups.map((_, g) => table(S, g)), x = (a, b) => tie(t[a][0].id, t[b][1].id); const G = t.map((_, i) => i); S.ko[0] = [...G.filter((i) => i % 2 === 0).map((i) => x(i, i + 1)), ...G.filter((i) => i % 2).map((i) => x(i, i - 1))]; } if (S.type === 'swiss' && e[0] === 'L' && e[1] === 4) { const t = table(S), x = (a, b) => tie(t[a].id, t[b].id); S.ko[0] = [x(0, 7), x(3, 4), x(1, 6), x(2, 5)]; } S.at++; return L;
}
export const cupWinner = (S) => { const f = S.ko[S.ko.length - 1]; return f && f.length === 1 && f[0].r ? (won(f[0].r) ? f[0].a : f[0].h) : null; };
/** How far a club got in the knockout: 0 none, 1 quarter-final, 2 semi-final, 3 final, 4 winner */
export const cupRun = (S, id) => { let n = 0; S.ko.forEach((L) => { if (L.some((t) => t.h === id || t.a === id)) n++; }); return Math.max(0, n ? n + 3 - Math.log2(koSize(S)) : 0) + (cupWinner(S) === id ? 1 : 0); };
export const champion = (S) => S.type === 'league' || S.type === 'season' ? (S.rounds.every((m) => m.every((t) => t.r)) ? table(S)[0].id : null) : cupWinner(S);

/** Static squads for cups and leagues outside the careers. */
const idOf = (t, i) => t.id + '-' + i;
export function staticClub(id) { const t = teamById(id); if (!t.st) t.st = { form: t.form, xi: t.squad.map((p, i) => ({ ...p, id: idOf(t, i) })), bench: t.bench.map((p, i) => ({ ...p, id: idOf(t, 11 + i) })) }; return t.st; }
export function staticName(pid) { const [c, i] = pid.split('-'), s = staticClub(c); return { club: c, p: +i < 11 ? s.xi[i] : s.bench[i - 11] }; }
export const srcOf = (id, c) => ({ ...teamById(id), form: c.form, squad: c.xi, bench: c.bench, ...(c.tac ? { tac: c.tac } : {}), ...(c.roles ? { roles: c.roles } : {}) });

// ------------------------------------------------------------------ shared career world
export const value = (p) => { const o = ovr(p), a = p.age, k = a <= 21 ? 1.35 : a <= 25 ? 1.2 : a <= 29 ? 1 : a <= 32 ? .6 : .3; return Math.max(.2, Math.round(1.19 ** (o - 63) * k * (1 + Math.max(0, p.pot - o) * .035) * 10) / 10); };
const nid = (w) => 'p' + (w.nid = (w.nid || 0) + 1);
function fresh(w, pos, lv, age, id) { const p = { id: id || nid(w), name: '', pos, ...attrs(R, pos, lv, lv, lv, 0, 10), ...look(R, pos), age, mor: 62, fit: 100, form: 0, xp: 0, seed: Math.floor(R() * 1e6) }; Object.assign(p, origin(R)); p.pot = Math.round(cl(ovr(p) + Math.max(0, 27 - age) * (.5 + R() * 1.3), ovr(p), 95)); return p; }
/** yearly wage in millions */
export const wageOf = (p) => Math.max(.1, Math.round(.12 * value({ ...p, age: Math.min(27, Math.max(p.age, 23)) }) ** .82 * 10) / 10);
const sign = (p, years) => { p.con = years; p.wage = wageOf(p); return p; };
function addClub(w, id) {
  const t = teamById(id), sq = t.squad.concat(t.bench).map((p, i) => { const age = 19 + Math.floor(R() * 14), q = { ...p, id: idOf(t, i), age, mor: 62, fit: 100, form: 0, xp: 0 }; delete q.armband; q.pot = Math.round(cl(ovr(q) + Math.max(0, 27 - age) * (.4 + R() * 1.1), ovr(q), 96)); return sign(q, 1 + Math.floor(R() * 4)); }), used = new Set(sq.map((p) => p.number));
  for (const pos of ['CB', 'CM', 'RW', 'LB']) { const p = fresh(w, pos, t.ovr - 11, 17 + Math.floor(R() * 4)); p.number = freeNumber(used, pos); sq.push(sign(p, 3)); } w.clubs[id] = { form: t.form, sq };
}
function world() { const w = { clubs: {}, nid: 0, div: {} }; for (const t of TEAMS) { addClub(w, t.id); w.div[t.id] = t.div; } return w; }
const inDiv = (c, d) => Object.keys(c.div).filter((id) => c.div[id] === d);
/** my league and cup, and the other division running beside them */
function seasons(c, first) { const d = c.div[c.club]; c.S = newComp('season', c.club, inDiv(c, d), mainDraw(c.club, inDiv(c, 0), inDiv(c, 1))); c.S2 = newComp('league', null, inDiv(c, 1 - d)); const to = first ? (d ? null : ticket(inDiv(c, 0).sort((a, b) => teamById(b).ovr - teamById(a).ovr).indexOf(c.club) + 1, 0, 0)) : c.next; c.next = null; if (to) abroad(c.S, to); }
/** a place abroad: the top three go to one cup, fourth to sixth and the cup winners to the other */
const ticket = (pos, low, cup) => !low && pos <= 3 ? 'group' : (!low && pos <= 6) || cup ? 'wave' : null;
/** what the season abroad brought: {id, run, won, prize} */
function abroadEnd(c) { const E = c.S.eu; if (!E) return null; const run = cupRun(E, c.club), won = cupWinner(E) === c.club, prize = E.id === 'group' ? 8 + run * 7 + (won ? 12 : 0) : 4 + run * 4 + (won ? 8 : 0); if (won) c.won.push([COMPS[E.id].name, c.year, E.id]); return { id: E.id, run, won, prize }; }
/** saves from before the second division, contracts and injuries */
export function upgrade(c) {
  if (!c.div) { c.div = {}; for (const id of D1) c.div[id] = 0; for (const id of D2) { addClub(c, id); c.div[id] = 1; } c.S2 = null; for (const id in c.clubs) for (const p of c.clubs[id].sq) if (!p.con) sign(p, 1 + Math.floor(R() * 4)); for (const p of c.free || []) sign(p, 3); if (c.kind === 'mgr') { c.aca = []; c.scout = 1; c.cap = Math.round(sum(c.clubs[c.club].sq, (p) => p.wage) * 1.15); } } for (const t of TEAMS) if (!(t.id in c.div)) { addClub(c, t.id); c.div[t.id] = t.div; } return c; // clubs added later join the next season; the one under way keeps its table
}
/** Table of the other division; an old save without one gets a finished season. */
function other(c) { if (!c.S2) c.S2 = newComp('league', null, inDiv(c, 1 - c.div[c.club])); while (!done(c.S2)) advance(c.S2, (id) => lineOf(c.clubs[id]), null); return table(c.S2); }
/** two down, two up */
function moves(c) { const mine = table(c.S), oth = other(c), d = c.div[c.club], top = d ? oth : mine, low = d ? mine : oth; return { down: top.slice(-2).map((r) => r.id), up: low.slice(0, 2).map((r) => r.id) }; }
const shift = (c) => { for (const id of c.sum.move.down) c.div[id] = 1; for (const id of c.sum.move.up) c.div[id] = 0; };
// original players keep only what changes; faces and names come back from the club files
const LOOK = ['name', 'skin', 'hairStyle', 'hairColor', 'beard', 'boots', 'scale', 'longSleeve', 'foot', 'seed'];
const orig = (id) => { const m = /^([a-z]{3})-(\d+)$/.exec(id); if (!m) return null; const t = teamById(m[1]); return t ? t.squad.concat(t.bench)[+m[2]] : null; };
export function pack(c) { return { ...c, clubs: Object.fromEntries(Object.entries(c.clubs).map(([id, k]) => [id, { ...k, sq: k.sq.map((p) => { if (!orig(p.id)) return p; const q = { ...p }; for (const f of LOOK) delete q[f]; return q; }) }])) }; }
export function unpack(c) { for (const id in c.clubs) c.clubs[id].sq = c.clubs[id].sq.map((p) => { const o = p.name ? null : orig(p.id); if (!o) return p; const q = {}; for (const f of LOOK) q[f] = o[f]; return { ...q, ...p }; }); return upgrade(c); }
function lineOf(c) { return { form: c.form, ...bestXI(c.sq, c.form) }; }
export const findPlayer = (w, pid) => { for (const id in w.clubs) { const p = w.clubs[id].sq.find((q) => q.id === pid); if (p) return { p, club: id }; } const p = (w.free || []).find((q) => q.id === pid); if (p) return { p, club: null }; const m = /^([a-z]{3})-\d+$/.exec(pid); return m && teamById(m[1]) && !(w.clubs || {})[m[1]] ? staticName(pid) : null; };
/** Fitness, form and growth of one club after a date. `played` maps id to a rating. */
function recover(c, played, train, ex) {
  for (const p of c.sq) { if (p.inj > 0) p.inj--; if (p.sus > 0) p.sus--; } for (const p of c.sq) { if (p.me) continue; const on = played && played[p.id]; if (!on) continue; let y = 0, rd = 0, hurt = 0; if (ex) { y = ex.yel.includes(p.id); rd = ex.red.includes(p.id); hurt = ex.inj.includes(p.id); } else { y = R() < .10; rd = R() < .004; hurt = R() < .010 + (p.fit < 55 ? .02 : 0); } if (y) { p.yc = (p.yc || 0) + 1; if (p.yc >= 4) { p.yc = 0; p.sus = 1; } } if (rd) p.sus = 2; if (hurt) p.inj = 1 + Math.floor(R() * R() * 7); }
  const G = { atk: /ST|W|CAM/, mid: /M/, def: /B|GK/ };
  for (const p of c.sq) {
    const r = played && played[p.id]; if (r) { p.fit = cl(p.fit - 26 + p.phy * .12, 25, 100); p.app = (p.app || 0) + 1; p.rs = (p.rs || 0) + r; p.form = Math.round(cl((p.form || 0) * .6 + (r - 6.6) * 1.1, -3, 3) * 10) / 10; p.mor = cl(p.mor + (r > 7 ? 3 : r < 5.8 ? -3 : 1), 5, 100); } else p.mor = cl(p.mor - (p.role === 2 ? 5 : ovr(p) > 80 ? 2 : .5), 5, 100);
    p.fit = cl(p.fit + (train === 'rest' ? 24 : 15), 25, 100); const age = p.age <= 20 ? 1.7 : p.age <= 23 ? 1.25 : p.age <= 27 ? .7 : .2, focus = train && G[train] && G[train].test(p.pos) ? 2 : train === 'rest' ? .5 : 1; p.xp += age * focus * (r ? 17 : 8) * (.7 + R() * .6); if (p.xp >= 100) { p.xp -= 100; if (ovr(p) < p.pot) grow(p, 1); }
  }
}
function grow(p, n) { const K = p.pos === 'GK' ? ['gk', 'gk', 'pas'] : /B/.test(p.pos) ? ['def', 'def', 'phy', 'pace', 'pas'] : /M/.test(p.pos) ? ['pas', 'dri', 'pas', 'def', 'pace', 'sho'] : ['sho', 'dri', 'pace', 'sho', 'pas']; const o0 = ovr(p); for (let i = 0; i < 9 && ovr(p) < o0 + n; i++) { const k = pick(K); p[k] = Math.min(97, p[k] + 1); } p.up = (p.up || 0) + ovr(p) - o0; }
function newYear(w) { // birthdays, growth, decline, retirement
  for (const id in w.clubs) { const c = w.clubs[id], used = new Set(c.sq.map((p) => p.number)); c.sq = c.sq.flatMap((p) => { if (p.me) { p.age++; p.fit = 100; p.app = p.rs = 0; return [p]; } p.age++; p.fit = 100; p.app = p.rs = 0; p.form = 0; p.up = 0; p.inj = p.sus = p.yc = 0; if (p.age > 31 && R() < .7) for (const k of ['pace', 'phy', 'dri', 'sho', 'def', 'gk']) p[k] = Math.max(35, p[k] - Math.floor(R() * 3)); else if (p.age < 25 && ovr(p) < p.pot && R() < .5) grow(p, 1); if (p.age > 35 && R() < .6) { const y = fresh(w, p.pos, teamById(id).ovr - 8 + R() * 5, 17 + Math.floor(R() * 3)); used.delete(p.number); y.number = freeNumber(used, p.pos); return [sign(y, 3)]; } return [p]; }); }
}
/** Ratings for a result that was not played on the pitch. */
function simRatings(line, res, side) { const o = {}, w = won(res), d = w === null ? 0 : w === side ? .5 : -.4; for (const p of line.xi) if (p) o[p.id] = cl(6.5 + d + (R() - .5) * 1.3 + (ovr(p) - 80) * .02, 4.5, 9.4); for (const [by, as] of res.g[side]) { if (o[by]) o[by] = Math.min(10, o[by] + .9); if (as && o[as]) o[as] = Math.min(10, o[as] + .5); } return o; }

// ------------------------------------------------------------------ manager career
export const TRAIN = { bal: 'Cân bằng', atk: 'Tấn công', mid: 'Tuyến giữa', def: 'Phòng ngự', rest: 'Hồi phục' };
const purse = (id) => { const t = teamById(id); return t.div ? Math.round(9 + Math.max(0, t.ovr - 73) * 2) : Math.round(Math.max(20, 28 + (t.ovr - 79) * 7)); };
/** prize money for a place: eight steps stretched over a table of n clubs */
const purseAt = (L, pos, n) => { const x = (pos - 1) * 7 / Math.max(1, n - 1), i = Math.floor(x); return Math.round(L[i] + ((L[i + 1] ?? L[i]) - L[i]) * (x - i)); };
export class Manager {
  static create(club) {
    const w = world(), o = teamById(club).ovr, C = { v: 1, kind: 'mgr', club, year: 1, budget: purse(club), trust: 60, train: 'bal', ...w, S: null, S2: null, aca: [], scout: 1, free: [], offers: [], news: [], hist: [], won: [], talk: {}, stats: { w: 0, d: 0, l: 0 } };
    seasons(C, 1); C.cap = Math.round(sum(C.clubs[club].sq, (p) => p.wage) * 1.15); const M = new Manager(C); M.goals(); M.market(); M.intake(); M.auto(); M.say(`Ban lãnh đạo ${teamById(club).name} chào mừng bạn. Quỹ chuyển nhượng: ${M.money(C.budget)}.`); M.event(); return M;
  }
  constructor(c) { this.c = c; } get my() { return this.c.clubs[this.c.club]; } money(v) { return v.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tr'; }
  say(t) { this.c.news.unshift(t); this.c.news.length = Math.min(12, this.c.news.length); }
  goals() { const c = this.c, low = c.div[c.club], n = inDiv(c, low).length, r = inDiv(c, low).sort((a, b) => this.strength(b) - this.strength(a)).indexOf(c.club); c.goal = { pos: low ? Math.min(Math.round(n * .62), Math.max(2, r + 1)) : Math.min(Math.round(n * .75), Math.max(1, r + 1)), cup: low ? 1 : r < 2 ? 3 : r < 5 ? 2 : 1, young: n > 8 ? 5 : 3 }; c.kids = 0; }
  strength(id) { const c = this.c.clubs[id]; if (!c) return teamById(id).ovr; return power(lineOf(c).xi, c.form).ovr; }
  line(id = this.c.club) { const c = this.c.clubs[id]; if (!c) return staticClub(id); if (id !== this.c.club) return lineOf(c); const g = (i) => c.sq.find((p) => p.id === i) || null, xi = c.xi.map(g); if (xi.includes(null)) { this.auto(); return this.line(); } return { form: c.form, xi, bench: c.bn.map(g).filter(Boolean), tac: c.tac, roles: c.roles }; }
  /** nobody injured or banned may start: the best free man for the slot steps in. Returns who had to leave. */
  repair() { const m = this.my, F = FORMS[m.form], out = []; m.xi.forEach((id, i) => { const p = m.sq.find((q) => q.id === id); if (!p || fit(p)) return; const c = m.sq.filter((q) => fit(q) && !m.xi.includes(q.id)).sort((a, b) => ovr(b, F[i][0]) - ovr(a, F[i][0]))[0]; if (!c) return; out.push([p, c]); const k = m.bn.indexOf(c.id); m.xi[i] = c.id; if (k >= 0) m.bn[k] = id; }); m.bn = m.bn.filter((id) => { const p = m.sq.find((q) => q.id === id); return p && fit(p); }); for (const q of m.sq.filter((q) => fit(q) && !m.xi.includes(q.id) && !m.bn.includes(q.id)).sort((a, b) => ovr(b) - ovr(a))) if (m.bn.length < 5) m.bn.push(q.id); return out; }
  auto() { const m = this.my, b = lineOf(m); m.xi = b.xi.map((p) => p.id); m.bn = b.bench.map((p) => p.id); }
  setForm(f) { this.my.form = f; this.auto(); }
  swap(a, b) { const m = this.my, L = [m.xi, m.bn], at = (id) => { for (const q of L) { const i = q.indexOf(id); if (i >= 0) return [q, i]; } return null; }, x = at(a), y = at(b); if (x) x[0][x[1]] = b; if (y) y[0][y[1]] = a; }
  get open() { const a = wk(this.c.S), n = weeks(this.c.S); return a < Math.round(n * .28) || (a >= Math.round(n * .5) && a < Math.round(n * .72)); }
  get wages() { return Math.round(sum(this.my.sq, (p) => p.wage) * 10) / 10; }
  // academy: four prospects twice a season, the real ceiling hidden inside a range
  intake() { const c = this.c; c.aca = Array.from({ length: 4 }, () => { const pos = pick(['GK', 'LB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST']), p = fresh(c, pos, teamById(c.club).ovr - 21 + R() * 5 + c.scout * 1.5, 15 + Math.floor(R() * 3)); p.pot = Math.round(cl(ovr(p) + 8 + R() * (13 + c.scout * 3), 62, 95)); const w = 7 - c.scout; p.rng = [Math.max(ovr(p), p.pot - Math.floor(R() * w)), Math.min(97, p.pot + 1 + Math.floor(R() * w))]; return p; }); }
  promote(id) { const c = this.c, p = c.aca.find((q) => q.id === id); if (!p) return ''; if (this.my.sq.length >= 28) return 'Đội đã đủ 28 người.'; c.aca = c.aca.filter((q) => q !== p); p.number = freeNumber(new Set(this.my.sq.map((q) => q.number)), p.pos); sign(p, 4); this.my.sq.push(p); this.say(`${p.name}, ${p.age} tuổi, lên đội một.`); return `${p.name} đã lên đội một.`; }
  get scoutCost() { return [0, 10, 22, 0][this.c.scout]; }
  upScout() { const c = this.c, k = this.scoutCost; if (!k || c.budget < k) return false; c.budget = Math.round((c.budget - k) * 10) / 10; c.scout++; return true; }
  /** new terms for a player: years, wage and signing fee */
  terms(p) { const w = Math.round(Math.max(wageOf(p), p.wage) * (p.mor < 45 ? 1.25 : 1.08) * 10) / 10; return { years: p.age > 31 ? 1 : 3, wage: w, fee: Math.round(w * .6 * 10) / 10 }; }
  renew(id) { const c = this.c, p = this.my.sq.find((q) => q.id === id), t = this.terms(p); if (p.con >= 4) return 'Hợp đồng còn dài.'; if (p.mor < 25) return `${p.name} không muốn ký tiếp lúc này.`; if (c.budget < t.fee) return 'Không đủ tiền lót tay.'; if (this.wages - p.wage + t.wage > c.cap) return 'Vượt quỹ lương.'; c.budget = Math.round((c.budget - t.fee) * 10) / 10; p.con += t.years; p.wage = t.wage; p.mor = cl(p.mor + 8, 5, 100); return `${p.name} đã gia hạn ${t.years} năm.`; }
  market() { const c = this.c, o = this.strength(c.club), pos = ['GK', 'LB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST', 'ST', 'CB', 'CM', 'LM', 'RM']; c.free = pos.map((q) => { const age = 18 + Math.floor(R() * 15), p = fresh(c, q, o - 10 + R() * 13 - (age < 21 ? 6 : 0), age); p.number = 0; p.ext = 1; return sign(p, 3); }); c.talk = {}; }
  /** players that can be approached, best first */
  targets(pos) { const c = this.c, L = c.free.map((p) => ({ p, club: null })); for (const id in c.clubs) if (id !== c.club) for (const p of c.clubs[id].sq) L.push({ p, club: id }); return L.filter((q) => !pos || q.p.pos === pos || (pos === 'W' && /[LR][WM]/.test(q.p.pos)) || (pos === 'M' && /C.*M/.test(q.p.pos)) || (pos === 'B' && /B/.test(q.p.pos))).sort((a, b) => ovr(b.p) - ovr(a.p)); }
  ask(pid) { const c = this.c, { p, club } = findPlayer(c, pid); if (!c.talk[pid]) { const key = club && lineOf(c.clubs[club]).xi.some((q) => q.id === pid); c.talk[pid] = { ask: Math.round(value(p) * (key ? 1.35 : 1.08) * (.94 + R() * .16) * 10) / 10, left: 3 }; } return c.talk[pid]; }
  bid(pid, v) { // -> {ok, text}
    const c = this.c, t = this.ask(pid), f = findPlayer(c, pid), p = f.p; if (!this.open) return { text: 'Cửa sổ chuyển nhượng đang đóng.' }; if (t.left <= 0) return { text: 'Họ đã dừng đàm phán trong kỳ này.' }; if (v > c.budget) return { text: 'Quỹ chuyển nhượng không đủ.' }; if (this.my.sq.length >= 28) return { text: 'Đội đã đủ 28 người.' }; if (this.wages + wageOf(p) > c.cap) return { text: `Vượt quỹ lương ${this.money(c.cap)} mỗi mùa.` };
    if (v < t.ask) { t.left--; if (v < t.ask * .8) return { text: t.left ? 'Mức này quá thấp, họ từ chối thẳng.' : 'Họ bực mình và rời bàn đàm phán.' }; t.ask = Math.round(Math.max(v * 1.02, t.ask * .95) * 10) / 10; return { text: t.left ? `Họ chịu hạ xuống ${this.money(t.ask)}.` : 'Hết lượt đàm phán, họ giữ người.' }; }
    c.budget = Math.round((c.budget - v) * 10) / 10; if (f.club) { c.clubs[f.club].sq = c.clubs[f.club].sq.filter((q) => q !== p); this.fill(f.club); } else c.free = c.free.filter((q) => q !== p); p.number = freeNumber(new Set(this.my.sq.map((q) => q.number)), p.pos); p.mor = 75; p.fit = 100; delete p.ext; sign(p, 3); this.my.sq.push(p); if (ovr(p) >= this.strength(c.club)) p.role = 2; this.say(`${p.name} (${p.pos}, ${ovr(p)}) gia nhập đội với giá ${this.money(v)}.`); return { ok: true, text: `${p.name} đã ký hợp đồng.` };
  }
  fill(id) { const c = this.c.clubs[id]; while (c.sq.length < 16) { const pos = pick(['CB', 'CM', 'ST', 'LB', 'RW']), p = fresh(this.c, pos, teamById(id).ovr - 7, 18 + Math.floor(R() * 5)); p.number = freeNumber(new Set(c.sq.map((q) => q.number)), pos); c.sq.push(sign(p, 3)); } if (!c.sq.some((p) => p.pos === 'GK')) { const p = fresh(this.c, 'GK', teamById(id).ovr - 5, 22); p.number = freeNumber(new Set(c.sq.map((q) => q.number)), 'GK'); c.sq.push(sign(p, 3)); } }
  offersIn() { const c = this.c; c.offers = c.offers.filter(() => R() < .7); if (!this.open) { c.offers = []; return; } for (const p of this.my.sq) { if (c.offers.some((o) => o.pid === p.id) || c.offers.length > 3) continue; if (R() < (p.list ? .5 : ovr(p) > 82 ? .035 : .012)) { const from = R() < .5 ? pick(TEAMS.filter((t) => t.id !== c.club)).id : null; c.offers.push({ pid: p.id, from, fee: Math.round(value(p) * (.86 + R() * .4) * 10) / 10 }); } } }
  sell(k, yes) { const c = this.c, o = c.offers[k], p = this.my.sq.find((q) => q.id === o.pid); c.offers.splice(k, 1); if (!yes || !p) return ''; if (this.my.sq.length <= 15) return 'Đội cần giữ ít nhất 15 người.'; if (p.pos === 'GK' && cnt(this.my.sq, 'GK') < 2) return 'Bạn cần giữ ít nhất một thủ môn.'; c.budget = Math.round((c.budget + o.fee) * 10) / 10; this.my.sq = this.my.sq.filter((q) => q !== p); delete p.list; delete p.role; if (o.from) { const t = c.clubs[o.from]; p.number = freeNumber(new Set(t.sq.map((q) => q.number)), p.pos); t.sq.push(p); if (t.sq.length > 24) t.sq.sort((a, b) => ovr(b) - ovr(a)).splice(23, 1); } if (this.my.xi.includes(p.id) || this.my.bn.includes(p.id)) this.auto(); this.say(`${p.name} rời đội, thu về ${this.money(o.fee)}.`); return `${p.name} đã chuyển đi.`; }
  // events: a question with choices, each nudging morale, board trust, fitness or money
  event() {
    const c = this.c, L = this.line().xi, s = L.slice().sort((a, b) => ovr(b) - ovr(a))[0], y = this.my.sq.filter((p) => p.age < 22 && !this.my.xi.includes(p.id))[0], next = mine(c.S), o = next && teamById(next.h === c.club ? next.a : next.h).name, low = this.my.sq.filter((p) => !this.my.xi.includes(p.id)).sort((a, b) => ovr(b) - ovr(a))[0];
    const E = [
      ['Họp báo', `Phóng viên hỏi: ${o || 'Đối thủ'} có đáng ngại không?`, [['Chúng tôi sẽ thắng', { mor: 4, trust: 1, risk: 1 }], ['Tôn trọng họ, tập trung vào mình', { mor: 1, trust: 1 }]]],
      ['Họp báo', `"${s.name} có phải cầu thủ hay nhất giải?"`, [['Không ai bằng cậu ấy', { who: s.id, one: 12, mor: -1 }], ['Đội bóng quan trọng hơn', { mor: 3, who: s.id, one: -3 }]]],
      ['Phòng thay đồ', `${low.name} muốn được đá nhiều hơn.`, [['Hứa cho ra sân', { who: low.id, one: 15, role: 2 }], ['Phải giành lấy suất', { who: low.id, one: -8, trust: 1 }]]],
      ['Ban lãnh đạo', 'Nhà tài trợ muốn đội đá một trận giao hữu xa nhà.', [['Nhận lời, thêm 6 tr', { cash: 6, fit: -9 }], ['Từ chối, giữ sức', { fit: 3, trust: -1 }]]],
      ['Khán giả', 'Hội cổ động viên xin mở cửa buổi tập.', [['Mở cửa', { mor: 5, fit: -2 }], ['Tập kín', { fit: 4, mor: -1 }]]],
      ['Y tế', 'Cả đội có dấu hiệu quá tải.', [['Giảm tải hai ngày', { fit: 9, mor: 1, xp: -10 }], ['Tập như thường', { xp: 10, fit: -4 }]]],
    ]; if (y) E.push(['Học viện', `${y.name}, ${y.age} tuổi, tập rất tốt.`, [['Kèm riêng cậu ấy', { who: y.id, one: 10, grow: 1 }], ['Để cậu ấy kiên nhẫn', { trust: 1 }]]]);
    c.ev = pick(E);
  }
  answer(i) { const c = this.c, e = c.ev[2][i][1]; c.ev = null; for (const p of this.my.sq) { if (e.mor) p.mor = cl(p.mor + e.mor, 5, 100); if (e.fit) p.fit = cl(p.fit + e.fit, 25, 100); if (e.xp) p.xp += e.xp; if (p.id === e.who) { p.mor = cl(p.mor + e.one, 5, 100); if (e.role) p.role = e.role; if (e.grow && ovr(p) < p.pot) grow(p, 1); } } if (e.trust) c.trust = cl(c.trust + e.trust, 0, 100); if (e.cash) c.budget += e.cash; c.risk = e.risk || 0; }
  fixture() { const c = this.c; while (!done(c.S)) { const t = mine(c.S); if (t) return t; this.pass(null); } return null; }
  src(id) { const l = this.line(id), F = FORMS[l.form]; return srcOf(id, { form: l.form, tac: l.tac, roles: l.roles, xi: l.xi.map((p, i) => adapt(p, F[i][0])), bench: l.bench.map((p) => adapt(p, p.pos)) }); }
  /** Close the date with my result (null: simulate it, or I am not involved). played: {id: rating}, ex: cards and injuries from the pitch */
  pass(res, played, ex) {
    const c = this.c, S = c.S, t = mine(S), line = this.line(), ko = isKo(S); if (t && !res) { res = simulate(this.line(t.h), this.line(t.a), { ko, neutral: ko }); played = simRatings(line, res, t.h === c.club ? 0 : 1); } const get = (id) => this.line(id); const other = {}; for (const id in c.clubs) if (id !== c.club) other[id] = get(id).xi; const eL = S.cal[S.at][0] === 'L', w0 = wk(S); advance(S, get, res); if (eL && c.S2 && !done(c.S2)) advance(c.S2, get, null); recover(this.my, played || null, c.train, ex); for (const p of this.my.sq) if (played && played[p.id] && p.inj > 0) this.say(`${p.name} chấn thương, nghỉ ${p.inj} trận.`); else if (played && played[p.id] && p.sus > 0) this.say(`${p.name} bị treo giò ${p.sus} trận.`); for (const [p, q] of this.repair()) this.say(`${q.name} thay ${p.name} trong đội hình.`); for (const id in other) recover(c.clubs[id], Object.fromEntries(other[id].map((p) => [p.id, 6.6])), 'bal');
    if (t) { const me = t.h === c.club ? 0 : 1, w = won(res), d = this.strength(c.club) - this.strength(me ? t.h : t.a), k = w === null ? cl(-d * .3, -2, 2) : w === me ? cl(3.5 - d * .25, 1.5, 6) : cl(-3.5 - d * .25, -6, -1.5); c.trust = cl(c.trust + k * (c.risk && w !== me ? 1.5 : 1), 0, 100); c.stats[w === null ? 'd' : w === me ? 'w' : 'l']++; if (w === me) c.budget = Math.round((c.budget + (S.cal[S.at - 1][0] === 'E' ? 1.6 : .8)) * 10) / 10; c.kids += line.xi.filter((p) => p.age < 22).length; for (const p of this.my.sq) p.mor = cl(p.mor + (w === null ? 0 : w === me ? 2 : -2), 5, 100); }
    c.risk = 0; this.offersIn(); const half = Math.round(weeks(S) * .5); if (w0 === half - 1 && wk(S) === half) { this.market(); this.intake(); this.say('Cửa sổ chuyển nhượng giữa mùa đã mở. Học viện có lứa mới.'); const n = this.my.sq.filter((p) => p.con <= 1); if (n.length) this.say(`Sắp hết hợp đồng: ${n.slice(0, 5).map((p) => p.name).join(', ')}.`); } if (!done(S) && R() < .55) this.event(); if (c.trust < 12) c.fired = true; if (done(S)) this.endYear(); return res;
  }
  endYear() { const c = this.c, S = c.S, T = table(S), pos = T.findIndex((r) => r.id === c.club) + 1, run = cupRun(S, c.club), g = c.goal, ok = [pos <= g.pos, run >= g.cup, c.kids >= g.young * 5]; const low = c.div[c.club], move = moves(c), prize = purseAt(low ? [16, 12, 9, 7, 6, 5, 4, 3] : [30, 22, 17, 13, 10, 8, 6, 5], pos, T.length) + run * 3; c.trust = cl(c.trust + (ok[0] ? 12 : -14) + (ok[1] ? 6 : -5) + (ok[2] ? 4 : 0), 0, 100); if (pos === 1) c.won.push([COMPS[low ? 'second' : 'league'].name, c.year, low ? 'second' : 'league']); if (cupWinner(S) === c.club) c.won.push([COMPS.cup.name, c.year, 'cup']); c.hist.push({ y: c.year, club: c.club, pos, run, low }); const eu = abroadEnd(c); c.next = ticket(pos, low, cupWinner(S) === c.club); c.sum = { low, move, eu, next: c.next, free: this.my.sq.filter((p) => p.con <= 1).map((p) => p.name), pos, run, ok, prize, best: Object.entries(S.sc).sort((a, b) => b[1] - a[1])[0], champ: T[0].id, cup: cupWinner(S) }; if (c.trust < 25) c.fired = true; }
  nextYear() { const c = this.c; c.budget = Math.round(c.budget + c.sum.prize + (c.sum.eu ? c.sum.eu.prize : 0) + Math.max(0, this.strength(c.club) - 70)); shift(c); c.sum = null; c.year++; for (const id in c.clubs) { const k = c.clubs[id]; if (id === c.club) { k.sq = k.sq.filter((p) => --p.con > 0); this.fill(id); } else for (const p of k.sq) if (--p.con < 1) sign(p, 3); } newYear(c); this.my.sq.forEach((p) => { delete p.role; }); seasons(c); c.cap = Math.round(Math.max(c.cap, sum(this.my.sq, (p) => p.wage) * 1.1) * (c.div[c.club] ? 1 : 1.04)); this.intake(); c.offers = []; this.goals(); this.market(); this.auto(); this.event(); this.say(`Mùa ${c.year} bắt đầu.`); }
  /** after the sack: two smaller clubs offer a job */
  jobs() { return TEAMS.filter((t) => t.id !== this.c.club && this.c.div[t.id] === this.c.div[this.c.club]).sort((a, b) => this.strength(a.id) - this.strength(b.id)).slice(0, 3); }
  take(id) { const c = this.c; c.next = null; delete this.my.xi; c.club = id; c.fired = false; c.trust = 55; c.S.me = id; c.offers = []; c.cap = Math.round(sum(this.my.sq, (p) => p.wage) * 1.15); c.talk = {}; c.budget = purse(id); if (c.sum) this.nextYear(); else { this.auto(); this.goals(); } this.say(`Bạn tiếp quản ${teamById(id).name}.`); }
}

// ------------------------------------------------------------------ player career
export const PRO_POS = { ST: ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2'], LW: ['4-3-3', '4-2-3-1'], RW: ['4-3-3', '4-2-3-1'], CAM: ['4-2-3-1'], CM: ['4-3-3', '4-4-2', '3-5-2'] };
const TASK = [['g', 1, 'Ghi 1 bàn'], ['a', 1, 'Kiến tạo 1 bàn'], ['on', 2, '2 cú sút trúng đích'], ['tk', 2, '2 lần tranh bóng thắng'], ['po', 12, '12 đường chuyền chính xác'], ['w', 1, 'Đội thắng trận'], ['r', 7.5, 'Điểm đánh giá từ 7,5']];
export class Pro {
  static create(o) { // {name, pos, club, number, look}
    const w = world(), c = { v: 1, kind: 'pro', club: o.club, year: 1, ...w, S: null, S2: null, xp: 0, lvl: 1, pts: 4, trust: 50, hist: [], won: [], log: [], tot: { app: 0, g: 0, a: 0 } }, P = (seasons(c, 1), new Pro(c)), p = { id: 'me', me: 1, name: o.name, pos: o.pos, ...attrs(R, o.pos, 69, 69, 66, 0, 4), ...o.look, foot: o.foot, scale: 1, con: 3, wage: 1, longSleeve: false, age: 18, pot: 97, mor: 70, fit: 100, form: 0, xp: 0, seed: 777, number: o.number }; P.join(p, o.club); P.tasks(); P.rival(); return P;
  }
  constructor(c) { this.c = c; } get my() { return this.c.clubs[this.c.club]; } get me() { return this.my.sq.find((p) => p.me); }
  join(p, id) { const c = this.c, t = c.clubs[id]; for (const q of t.sq) if (q.number === p.number) q.number = freeNumber(new Set(t.sq.map((x) => x.number)), q.pos); t.sq.push(p); if (!PRO_POS[p.pos].includes(t.form)) t.form = PRO_POS[p.pos][0]; c.club = id; }
  line(id = this.c.club) { const c = this.c.clubs[id]; if (!c) return staticClub(id); if (id !== this.c.club) return lineOf(c); return { form: c.form, ...bestXI(c.sq, c.form, (p, s) => p.me ? (s === p.pos ? 999 : -999) : !fit(p) ? -500 : ovr(p, s) + (p.form || 0) - Math.max(0, 70 - p.fit) * .25) }; }
  src(id) { const l = this.line(id), F = FORMS[l.form]; return srcOf(id, { form: l.form, xi: l.xi.map((p, i) => adapt(p, F[i][0])), bench: l.bench.map((p) => adapt(p, p.pos)) }); }
  slot() { return this.line().xi.findIndex((p) => p.me); }
  tasks() { const L = shuffle(TASK); this.c.task = [L[0], L[1], L[2]]; }
  rival() { const c = this.c, L = []; for (const id in c.clubs) if (id !== c.club) for (const p of c.clubs[id].sq) if (p.pos === 'ST' || p.pos === this.me.pos) L.push(p); c.rival = pick(L.sort((a, b) => ovr(b) - ovr(a)).slice(2, 9)).id; }
  fixture() { const c = this.c; while (!done(c.S)) { const t = mine(c.S); if (t) return t; this.pass(null); } return null; }
  need() { return 90 + this.c.lvl * 14; }
  /** st: my own numbers {g, a, on, tk, po, r} */
  pass(res, played, st) {
    const c = this.c, S = c.S, t = mine(S), line = this.line(), ko = isKo(S), eL = S.cal[S.at][0] === 'L'; let gain = null; if (t && !res) { res = simulate(this.line(t.h), this.line(t.a), { ko, neutral: ko }); const s = t.h === c.club ? 0 : 1; played = simRatings(line, res, s); const g = res.g[s].filter((x) => x[0] === 'me').length, a = res.g[s].filter((x) => x[1] === 'me').length; st = { g, a, on: g + Math.floor(R() * 3), tk: Math.floor(R() * 4), po: 6 + Math.floor(R() * 14), r: Math.round(played.me * 10) / 10 }; }
    const others = {}; for (const id in c.clubs) if (id !== c.club) others[id] = this.line(id).xi; advance(S, (id) => this.line(id), res); for (const id in others) recover(c.clubs[id], Object.fromEntries(others[id].map((p) => [p.id, 6.6])), 'bal'); const xp0 = this.me.xp; if (eL && c.S2 && !done(c.S2)) advance(c.S2, (id) => this.line(id), null); recover(this.my, played || null, 'bal'); this.me.xp = xp0;
    if (t) { const side = t.h === c.club ? 0 : 1; st.w = won(res) === side ? 1 : 0; const hit = c.task.map(([k, v]) => st[k] >= v), xp = Math.round(st.r * 6 + st.g * 26 + st.a * 18 + st.w * 12 + hit.filter(Boolean).length * 25); c.xp += xp; let up = 0; while (c.xp >= this.need()) { c.xp -= this.need(); c.lvl++; c.pts += 3; up++; } c.trust = cl(c.trust + (st.r - 6.5) * 4, 0, 100); c.tot.app++; c.tot.g += st.g; c.tot.a += st.a; gain = { xp, up, hit, task: c.task, st }; c.log.unshift({ o: side ? t.h : t.a, s: side ? [res.s[1], res.s[0]] : res.s, r: st.r, g: st.g, a: st.a }); c.log.length = Math.min(8, c.log.length); this.tasks(); } c.gain = gain; if (done(S)) this.endYear(); return gain;
  }
  cost(k) { const v = this.me[k]; return v >= 97 ? 0 : v >= 88 ? 3 : v >= 79 ? 2 : 1; }
  spend(k) { const n = this.cost(k); if (!n || this.c.pts < n) return false; this.c.pts -= n; this.me[k]++; return true; }
  endYear() { const c = this.c, S = c.S, T = table(S), pos = T.findIndex((r) => r.id === c.club) + 1, best = Object.entries(S.sc).sort((a, b) => b[1] - a[1])[0], rv = S.sc[c.rival] || 0, mg = S.sc.me || 0; const low = c.div[c.club]; if (pos === 1) c.won.push([COMPS[low ? 'second' : 'league'].name, c.year, low ? 'second' : 'league']); if (cupWinner(S) === c.club) c.won.push([COMPS.cup.name, c.year, 'cup']); if (best && best[0] === 'me') c.won.push(['Vua phá lưới', c.year]); c.hist.push({ y: c.year, club: c.club, pos, low, g: mg, a: S.as.me || 0 }); const lv = ovr(this.me), eu = abroadEnd(c); c.next = ticket(pos, low, cupWinner(S) === c.club); c.sum = { low, eu, next: c.next, move: moves(c), pos, g: mg, a: S.as.me || 0, best, rival: [c.rival, rv], beat: mg > rv, champ: T[0].id, cup: cupWinner(S), offers: shuffle(TEAMS.filter((t) => t.id !== c.club && t.ovr <= lv + 8 + (c.trust - 50) / 12 && t.ovr >= lv - 9)).slice(0, 3).map((t) => t.id) }; if (mg > rv) c.pts += 3; }
  nextYear(club) { const c = this.c, p = this.me; if (club && club !== c.club) { c.next = null; this.my.sq = this.my.sq.filter((q) => q !== p); this.join(p, club); c.trust = 50; } shift(c); c.sum = null; c.year++; newYear(c); seasons(c); this.tasks(); this.rival(); }
}
