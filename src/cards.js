// Card mode "Đội Hình 90": card pool, chemistry, packs, market, challenges. Pure rules, no DOM.
// Coins are earned by playing only. There is nothing to buy with real money.
import { CORE as TEAMS, FORMS, STATS, ALT, OWN, ovr, attrs, look, origin, rng, teamById } from './teams.js';
import { adapt } from './season.js';
const R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, pick = (L, r = R) => L[Math.floor(r() * L.length)];
import { FLAGS } from './flags.js';
// countries: name and flag. h, v: three stripes; x: cross; d: disc; the rest is drawn by hand. 0 to 7 have a national side, 8 to 11 only clubs
export const NATIONS = [['Anh', 'x', '#ffffff', '#ce1124'], ['Brasil', '', '#009b3a', '<path fill="#fedf00" d="M15 2.500 27 10 15 17.500 3 10z"/><circle cx="15" cy="10" r="4" fill="#002776"/>'], ['Bờ Biển Ngà', 'v', '#f77f00', '#ffffff', '#009e60'], ['Nhật Bản', 'd', '#ffffff', '#bc002d'], ['Pháp', 'v', '#0055a4', '#ffffff', '#ef4135'], ['Argentina', 'h', '#74acdf', '#ffffff', '#74acdf', '<circle cx="15" cy="10" r="2" fill="#f6b40e"/>'], ['Bồ Đào Nha', '', '#da291c', '<path fill="#046a38" d="M0 0h12v20H0z"/><circle cx="12" cy="10" r="3.600" fill="#ffe900"/><circle cx="12" cy="10" r="1.900" fill="#da291c"/>'], ['Việt Nam', '', '#da251d', '<path fill="#ffff00" d="M15 4l1.350 4.150h4.360l-3.530 2.560 1.350 4.150L15 12.300l-3.530 2.560 1.350-4.150-3.530-2.560h4.360z"/>'],
  ['Đức', 'h', '#1a1a1a', '#dd0000', '#ffce00'], ['Tây Ban Nha', '', '#c60b1e', '<path fill="#ffc400" d="M0 5h30v10H0z"/>'], ['Ý', 'v', '#009246', '#ffffff', '#ce2b37'], ['Thái Lan', '', '#ffffff', '<path fill="#a51931" d="M0 0h30v3.300H0zM0 16.700h30V20H0z"/><path fill="#2d2a4a" d="M0 6.700h30v6.600H0z"/>'],
  ...FLAGS];
export function flag(n) { const [, k, a, b, c, e = ''] = NATIONS[n], all = `<path fill="${a}" d="M0 0h30v20H0z"/>`; return `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">${k === 'h' ? `${all}<path fill="${b}" d="M0 6.670h30v6.670H0z"/><path fill="${c}" d="M0 13.330h30V20H0z"/>${e}` : k === 'v' ? `${all}<path fill="${b}" d="M10 0h10v20H10z"/><path fill="${c}" d="M20 0h10v20H20z"/>` : k === 'd' ? `${all}<circle cx="15" cy="10" r="6" fill="${b}"/>` : k === 'x' ? `${all}<path fill="${b}" d="M13 0h4v8h13v4H17v8h-4v-8H0V8h13z"/>` : all + b}</svg>`; }
export const TIER = { b: 'Đồng', s: 'Bạc', g: 'Vàng', f: 'Phong độ', i: 'Huyền thoại' };

// ------------------------------------------------------------------ pool: 24 per club, 48 in-form versions, 12 legends
export const POOL = {}; export const BASE = [];
const put = (c) => { c.o = ovr(c); c.t = c.t || (c.o >= 80 ? 'g' : c.o >= 71 ? 's' : 'b'); POOL[c.id] = c; return c; };
TEAMS.forEach((t, ti) => {
  const r = rng(ti * 311 + 7), o = rng(ti * 57 + 11), low = ['GK', 'LB', 'RB', 'CDM', 'CM', 'RW', 'ST', 'CB']; const L = t.squad.concat(t.bench).map((p) => ({ ...p })).concat(low.map((pos, i) => { const p = { name: '', pos, ...attrs(r, pos, t.ovr - 13 - i % 3 * 4, t.ovr - 13 - i % 3 * 4, t.ovr - 13 - i % 3 * 4, 0, 6), ...look(r, pos), seed: 5000 + ti * 40 + i, number: 24 + i }; return Object.assign(p, origin(o)); }));
  L.forEach((p, i) => BASE.push(put({ ...p, id: t.id + '-' + i, club: t.id, region: t.region, sheet: ti, cell: i })));
});
for (const [sd, lo, F] of [[4242, 77, (c) => c.sheet < 8], [777, 70, (c) => c.sheet > 7]]) { const r = rng(sd), G = BASE.filter((c) => F(c) && c.o >= lo).sort((a, b) => (a.seed * 7919) % 1009 - (b.seed * 7919) % 1009).slice(0, 24); for (const c of G) { const n = { ...c, id: c.id + '+', t: 'f' }; for (const k of [...STATS, 'gk']) n[k] = Math.min(98, n[k] + (n[k] > 60 ? 3 + Math.floor(r() * 3) : 1)); put(n); } }
export const LEGENDS = [['Ashcombe', 'GK', 0], ['Batumba', 'CB', 2], ['Ferrandier', 'CB', 4], ['Leovaldo', 'LB', 1], ['Hanzoki', 'RB', 3], ['Quỳnh Vũ', 'CDM', 7], ['Corvedra', 'CM', 5], ['Santozinho', 'CAM', 1], ['Mbeyani', 'LW', 2], ['Castellor', 'RW', 5], ['Hawksworth', 'ST', 0], ['Đại Long', 'ST', 7]];
LEGENDS.forEach(([name, pos, nat], i) => { const r = rng(900 + i * 17), c = { name, pos, nat, ...attrs(r, pos, 91, 91, 90, 0, 5), ...look(r, pos), id: 'ic-' + i, club: null, region: -1, seed: 7000 + i, number: [1, 4, 5, 3, 2, 6, 8, 10, 11, 7, 9, 9][i], sheet: 16, cell: i, t: 'i' }; put(c); });
export const ALL = Object.values(POOL);
/** Card in hand -> attributes including evolution */
export const live = (k) => { const c = POOL[k.id], e = k.e || 0; if (!e) return { ...c, u: k.u }; const n = { ...c, u: k.u, e }; for (const s of [...STATS, 'gk']) n[s] = Math.min(98, n[s] + e * 2); n.o = ovr(n); return n; };
export const worth = (c) => c.t === 'i' ? 42000 + (c.o - 88) * 6000 : Math.round((c.t === 'b' ? 40 + (c.o - 55) * 5 : c.t === 's' ? 130 + (c.o - 71) * 28 : 480 * 1.27 ** (c.o - 80)) * (c.t === 'f' ? 1.5 : 1) / 10) * 10;
export const price = (c) => Math.round(worth(c) * 3.4 / 50) * 50;

// ------------------------------------------------------------------ chemistry, 0 to 3 a player, 33 in all
const STEP = { club: [2, 4, 7], nat: [3, 6, 9], region: [6, 10] };
export const inPos = (c, slot) => c.pos === slot || (ALT[c.pos] || []).includes(slot);
export function chem(cards, form) {
  const F = FORMS[form], n = { club: {}, nat: {}, region: {} }; let all = 0; cards.forEach((c, i) => { if (!c || !inPos(c, F[i][0])) return; if (c.t === 'i') { n.nat[c.nat] = (n.nat[c.nat] || 0) + 2; all++; } else for (const k in n) n[k][c[k]] = (n[k][c[k]] || 0) + 1; });
  const lv = (k, v) => STEP[k].filter((x) => v >= x).length, each = cards.map((c, i) => !c || !inPos(c, F[i][0]) ? 0 : c.t === 'i' ? 3 : Math.min(3, lv('club', n.club[c.club]) + lv('nat', n.nat[c.nat]) + lv('region', n.region[c.region] + all))); return { each, total: each.reduce((a, b) => a + b, 0), n };
}
export const rating = (cards, form) => Math.round(cards.reduce((s, c, i) => s + (c ? inPos(c, FORMS[form][i][0]) ? c.o : ovr(c, FORMS[form][i][0]) : 35), 0) / 11);

// ------------------------------------------------------------------ packs. The table shown to players is the table used for drawing.
export const PACKS = {
  bac: { name: 'Gói Khởi Động', n: 4, cost: 1200, odds: [['b', 46], ['s', 44], ['g', 9.5], ['f', .5]], sure: '1 thẻ Bạc trở lên', min: ['s', 0], c: ['#8fa1b8', '#dfe7f1'] },
  vang: { name: 'Gói Vàng', n: 5, cost: 4500, odds: [['s', 74], ['g', 24], ['f', 1.8], ['i', .2]], sure: '1 thẻ Vàng trở lên', min: ['g', 0], c: ['#c9920f', '#ffe27a'] },
  sao: { name: 'Gói Ngôi Sao', n: 5, cost: 14000, odds: [['s', 38], ['g', 54], ['f', 7], ['i', 1]], sure: '1 thẻ từ 84 trở lên', min: ['g', 84], c: ['#5b2bd6', '#35dcae'] },
};
const roll = (O) => { let t = R() * 100; for (const [k, v] of O) { t -= v; if (t <= 0) return k; } return O[0][0]; };
const draw = (t, min = 0) => { const L = ALL.filter((c) => c.t === t && c.o >= min), w = L.map((c) => 1 / (1 + Math.max(0, c.o - (t === 'g' ? 80 : 60)) * (t === 'g' ? .9 : .05))); let s = w.reduce((a, b) => a + b, 0) * R(); for (let i = 0; i < L.length; i++) { s -= w[i]; if (s <= 0) return L[i]; } return L[0]; };
const RANK = 'bsgfi';

// ------------------------------------------------------------------ divisions, opponents, tasks
export const DIVS = 8, NEED = 9; export const divName = (d) => d === 1 ? 'Hạng Tinh Hoa' : 'Hạng ' + d; const divOvr = (d) => 88 - (d - 1) * 3; export const divLevel = (d) => d >= 7 ? 0 : d >= 5 ? 1 : d >= 3 ? 2 : d === 2 ? 3 : 4;
const RIV = 'Gió Mùa,Bão Biển,Ngõ Nhỏ,Tia Chớp,Phố Núi,Sóng Đêm,Đá Cuội,Mây Trắng,Sương Sớm,Tre Xanh,Đèn Dầu,Cầu Tre,Gạch Đỏ,Hàng Me,Bến Đò,Kèn Lá'.split(',');
export const TASKS = [['win', 1, 'Thắng 1 trận', 600], ['goals', 5, 'Ghi 5 bàn', 800], ['chem', 20, 'Đạt 20 ăn ý', 'bac'], ['play', 5, 'Đá 5 trận', 'vang'], ['clean', 2, 'Giữ sạch lưới 2 trận', 1500], ['swap', 2, 'Hoàn thành 2 lần đổi thẻ', 'bac'], ['win', 8, 'Thắng 8 trận', 'vang'], ['evo', 1, 'Tiến hóa xong 1 thẻ', 2500], ['goals', 30, 'Ghi 30 bàn', 'vang'], ['chem', 30, 'Đạt 30 ăn ý', 'sao'], ['up', 3, 'Thăng hạng 3 lần', 'sao'], ['win', 25, 'Thắng 25 trận', 'sao']];
export const SWAPS = [{ id: 'dong', name: 'Gom Đồng', text: '5 thẻ Đồng', n: 5, ok: (c) => c.t === 'b', give: 'bac' }, { id: 'bac', name: 'Gom Bạc', text: '8 thẻ Bạc', n: 8, ok: (c) => c.t === 's', give: 'vang' }, { id: 'clb', name: 'Chung màu áo', text: '5 thẻ cùng câu lạc bộ, từ Bạc trở lên', n: 5, same: 'club', ok: (c) => c.club && c.t !== 'b', give: 'vang' }, { id: 'qg', name: 'Đồng hương', text: '6 thẻ cùng quốc gia, từ Bạc trở lên', n: 6, same: 'nat', ok: (c) => c.t !== 'b', give: 'vang' }, { id: 'vang', name: 'Gom Vàng', text: '8 thẻ Vàng', n: 8, ok: (c) => c.t === 'g', give: 'sao' }];
export const EVO = [['play', 2, 'Đá 2 trận'], ['ga', 2, 'Ghi bàn hoặc kiến tạo 2 lần'], ['win', 3, 'Thắng 3 trận']], EVOGK = [['play', 2, 'Đá 2 trận'], ['play', 3, 'Đá thêm 3 trận'], ['win', 3, 'Thắng 3 trận']];

export class Club90 {
  static create(name) {
    const c = { v: 1, name: name || OWN.name, kit: 'own', ground: 'village', coins: 2500, n: 0, cards: [], sq: { form: '4-4-2', xi: Array(11).fill(null), bn: Array(5).fill(null) }, div: DIVS, pts: 0, cnt: { win: 0, goals: 0, play: 0, clean: 0, chem: 0, swap: 0, evo: 0, up: 0 }, done: [], bag: ['bac', 'bac'], mkt: [], opp: [], rec: [0, 0, 0] }, C = new Club90(c); const used = new Set();
    for (const f of FORMS['4-4-2'].map((q) => q[0]).concat(['GK', 'CB', 'CM', 'RW', 'ST'])) { const L = ALL.filter((x) => x.pos === f && !used.has(x.id) && x.o < 74 && x.t !== 'f'), M = L.length ? L : ALL.filter((x) => x.pos === f && !used.has(x.id) && x.t !== 'i').sort((a, b) => a.o - b.o).slice(0, 4), q = pick(M); used.add(q.id); C.add(q.id); } const star = pick(ALL.filter((x) => x.pos === 'ST' && x.t === 'g' && x.o < 85)); C.add(star.id); C.auto(); C.fresh(); return C;
  }
  constructor(c) { this.c = c; } add(id) { const k = { u: ++this.c.n, id }; this.c.cards.push(k); return k; }
  key(u) { return this.c.cards.find((k) => k.u === u) || null; } card(u) { const k = u && this.key(u); return k ? live(k) : null; }
  get xi() { return this.c.sq.xi.map((u) => this.card(u)); } get bench() { return this.c.sq.bn.map((u) => this.card(u)); }
  get used() { return new Set([...this.c.sq.xi, ...this.c.sq.bn].filter(Boolean)); } spare() { const u = this.used; return this.c.cards.filter((k) => !u.has(k.u) && !(this.c.evo && this.c.evo.u === k.u)).map(live); }
  get chem() { return chem(this.xi, this.c.sq.form); } get ovr() { return rating(this.xi, this.c.sq.form); }
  /** best rating plus chemistry; one version of a player at a time */
  auto() {
    const c = this.c, F = FORMS[c.sq.form], L = c.cards.map(live).sort((a, b) => b.o - a.o), man = (x) => x.id.replace('+', ''); const xi = Array(11).fill(null), took = new Set(), ord = [...F.keys()].sort((a, b) => L.filter((x) => inPos(x, F[a][0])).length - L.filter((x) => inPos(x, F[b][0])).length);
    for (const i of ord) { const q = L.find((x) => !took.has(man(x)) && x.pos === F[i][0]) || L.find((x) => !took.has(man(x)) && inPos(x, F[i][0])) || L.filter((x) => !took.has(man(x))).sort((a, b) => ovr(b, F[i][0]) - ovr(a, F[i][0]))[0]; if (q) { xi[i] = q; took.add(man(q)); } }
    const score = () => rating(xi, c.sq.form) * 11 + chem(xi, c.sq.form).total * 1.6; let s = score(); for (let n = 0; n < 2; n++) for (let i = 0; i < 11; i++) for (const q of L) { if (!xi[i] || took.has(man(q)) || !inPos(q, F[i][0]) || q.o < xi[i].o - 5) continue; const old = xi[i]; xi[i] = q; const t = score(); if (t > s + .01) { s = t; took.delete(man(old)); took.add(man(q)); } else xi[i] = old; }
    c.sq.xi = xi.map((x) => x && x.u); const rest = L.filter((x) => !took.has(man(x))), bn = []; for (const re of [/GK/, /B/, /M/, /W|M/, /ST|W/]) { const q = rest.find((x) => re.test(x.pos) && !bn.some((y) => man(y) === man(x))); if (q) bn.push(q); } c.sq.bn = [0, 1, 2, 3, 4].map((i) => bn[i] ? bn[i].u : null); this.mark();
  }
  mark() { this.c.cnt.chem = Math.max(this.c.cnt.chem, this.chem.total); }
  setForm(f) { const c = this.c, L = this.xi; c.sq.form = f; const F = FORMS[f], xi = Array(11).fill(null), left = L.filter(Boolean); for (const p of [0, 1, 2]) for (let i = 0; i < 11; i++) if (!xi[i]) { const k = left.findIndex((x) => p === 0 ? x.pos === F[i][0] : p === 1 ? inPos(x, F[i][0]) : (x.pos === 'GK') === (i === 0)); if (k >= 0) xi[i] = left.splice(k, 1)[0].u; } c.sq.xi = xi; this.mark(); }
  /** put a card into a slot ('x3' in the team, 'b1' on the bench); returns an error text or '' */
  place(slot, u) { const c = this.c, sq = c.sq, L = slot[0] === 'x' ? sq.xi : sq.bn, i = +slot.slice(1), man = (v) => { const k = this.key(v); return k && k.id.replace('+', ''); }, all = [[sq.xi, 'x'], [sq.bn, 'b']]; for (const [Q] of all) { const j = Q.indexOf(u); if (j >= 0) { Q[j] = L[i]; L[i] = u; this.mark(); return ''; } } for (const [Q] of all) for (let j = 0; j < Q.length; j++) if (Q[j] && man(Q[j]) === man(u) && !(Q === L && j === i)) return 'Cầu thủ này đã có một phiên bản trong đội.'; L[i] = u; this.mark(); return ''; }
  buy(k) { const p = PACKS[k]; if (this.c.coins < p.cost) return false; this.c.coins -= p.cost; this.c.bag.push(k); return true; }
  /** opens one stored pack and returns the new cards, best last */
  open(k) { const c = this.c, i = c.bag.indexOf(k); if (i < 0) return null; c.bag.splice(i, 1); const P = PACKS[k], got = Array.from({ length: P.n }, () => draw(roll(P.odds))); if (!got.some((x) => RANK.indexOf(x.t) >= RANK.indexOf(P.min[0]) && x.o >= P.min[1])) got[0] = draw(P.min[0], P.min[1]); const have = new Set(c.cards.map((q) => q.id)); return got.map((x) => { const dup = have.has(x.id); have.add(x.id); return { ...live(this.add(x.id)), dup }; }).sort((a, b) => RANK.indexOf(a.t) - RANK.indexOf(b.t) || a.o - b.o); }
  sell(u) { const c = this.card(u); if (!c || this.used.has(u) || (this.c.evo && this.c.evo.u === u)) return 0; const w = worth(c); this.c.coins += w; this.c.cards = this.c.cards.filter((k) => k.u !== u); return w; }
  dups() { const have = {}, u = this.used, L = []; for (const k of this.c.cards.slice().sort((a, b) => (u.has(b.u) - u.has(a.u)) || (b.e || 0) - (a.e || 0))) { if (have[k.id] && !u.has(k.u) && !k.e && !(this.c.evo && this.c.evo.u === k.u)) L.push(k.u); have[k.id] = 1; } return L; }
  fresh() { const c = this.c, o = this.ovr; c.mkt = []; const L = ALL.filter((x) => x.o > o - 8 && x.o < o + 12 && x.t !== 'i'); while (c.mkt.length < 8) { const x = pick(L); if (!c.mkt.some((m) => m.id === x.id)) c.mkt.push({ id: x.id, p: Math.round(price(x) * (.85 + R() * .4) / 50) * 50 }); } if (R() < .25) { const x = pick(ALL.filter((q) => q.t === 'i')); c.mkt[7] = { id: x.id, p: price(x) }; } const nm = [], kt = [], one = (v, i) => { let r; do r = this.rival(v, i); while (nm.includes(r.name) || kt.includes(r.kit) || r.kit === c.kit); nm.push(r.name); kt.push(r.kit); return r; }; c.opp = [0, 1, 2].map((i) => one(cl(o + [-4, 0, 4][i], 62, 90), i)); c.rank = one(divOvr(c.div), 3); }
  buyCard(i) { const m = this.c.mkt[i]; if (!m || m.sold || this.c.coins < m.p) return false; this.c.coins -= m.p; m.sold = 1; this.add(m.id); return true; }
  rival(o, i) { const form = pick(Object.keys(FORMS)), F = FORMS[form], used = new Set(), get = (pos) => { const L = ALL.filter((x) => x.pos === pos && !used.has(x.id.replace('+', ''))), q = (L.length ? L : ALL.filter((x) => inPos(x, pos) && !used.has(x.id.replace('+', '')))).sort((a, b) => Math.abs(a.o - o) - Math.abs(b.o - o) + (R() - .5) * 5)[0]; used.add(q.id.replace('+', '')); return q.id; }; const xi = F.map((f) => get(f[0])), bn = ['GK', 'CB', 'CM', 'LW', 'ST'].map(get); return { name: pick(RIV), kit: pick(TEAMS).id, form, xi, bn, o: Math.round(xi.reduce((s, x) => s + POOL[x].o, 0) / 11), lv: i }; }
  /** match teams */
  src() { const c = this.c, F = FORMS[c.sq.form], ch = this.chem.each, t = teamById(c.kit), used = new Set(), num = (p) => { let n = p.number || 30; while (used.has(n)) n = n % 98 + 1; used.add(n); return n; }; const xi = this.xi.map((p, i) => { const q = p || { ...POOL['hda-22'], name: 'Tập sự', u: 0 }; return { ...adapt(q, F[i][0], ch[i] - 1), number: num(q), id: q.id, u: q.u }; }); return { ...t, id: c.kit, name: c.name, short: c.name.normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 3).toUpperCase() || 'DH9', city: 'Sân nhà của bạn', form: c.sq.form, squad: xi, bench: this.bench.filter(Boolean).map((p) => ({ ...adapt(p, p.pos), number: num(p), id: p.id, u: p.u })) }; }
  static foe(r) { const F = FORMS[r.form], used = new Set(), num = (p) => { let n = p.number || 30; while (used.has(n)) n = n % 98 + 1; used.add(n); return n; }, m = (id, i) => { const p = POOL[id]; return { ...adapt(p, i < 11 ? F[i][0] : p.pos), number: num(p), id }; }; return { ...teamById(r.kit), name: r.name, short: r.name.normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 3).toUpperCase(), form: r.form, squad: r.xi.map(m), bench: r.bn.map((id) => m(id, 99)) }; }
  /** after a match. o: {mode:'rank'|'squad', gf, ga, win:1|0|-1, lv, ga by card: {u:goals+assists}, in: [u]} -> reward lines */
  finish(o) {
    const c = this.c, n = c.cnt, out = [], k = o.mode === 'rank' ? 1 + (DIVS - c.div) * .16 : [.6, 1, 1.5, 2.1][o.lv]; let coins = Math.round((o.win > 0 ? 900 : o.win === 0 ? 450 : 250) * k / 10) * 10; out.push([o.win > 0 ? 'Thắng trận' : o.win === 0 ? 'Hòa' : 'Đá hết trận', coins]); const g = Math.min(5, o.gf) * 50; if (g) { out.push(['Bàn thắng', g]); coins += g; } if (!o.ga) { out.push(['Sạch lưới', 150]); coins += 150; } c.coins += coins;
    n.play++; n.goals += o.gf; if (o.win > 0) n.win++; if (!o.ga) n.clean++; c.rec[o.win > 0 ? 0 : o.win === 0 ? 1 : 2]++; let up = false; if (o.mode === 'rank') { c.pts = Math.max(0, c.pts + (o.win > 0 ? 3 : o.win === 0 ? 1 : -1)); if (c.pts >= NEED && c.div > 1) { c.div--; c.pts = 0; n.up++; up = true; c.bag.push(c.div < 4 ? 'sao' : 'vang'); } else if (c.pts >= NEED) { c.pts = 0; c.bag.push('sao'); out.push(['Giữ hạng Tinh Hoa: Gói Ngôi Sao', 0]); } }
    let evo = null; const e = c.evo; if (e && o.in.includes(e.u)) { const card = this.card(e.u), S = card.pos === 'GK' ? EVOGK : EVO, [t, need] = S[e.s]; e.p += t === 'play' ? 1 : t === 'win' ? (o.win > 0 ? 1 : 0) : (o.by[e.u] || 0); if (e.p >= need) { const q = this.key(e.u); q.e = (q.e || 0) + 1; e.s++; e.p = 0; evo = { name: card.name, o: this.card(e.u).o, end: e.s >= 3 }; if (e.s >= 3) { c.evo = null; n.evo++; } } }
    this.fresh(); return { out, coins, up, evo };
  }
  prog(i) { const [k, n] = TASKS[i]; return Math.min(n, this.c.cnt[k]); } ready() { return TASKS.filter((t, i) => !this.c.done.includes(i) && this.prog(i) >= t[1]).length; }
  claim(i) { const t = TASKS[i]; if (this.c.done.includes(i) || this.prog(i) < t[1]) return null; this.c.done.push(i); if (typeof t[3] === 'number') this.c.coins += t[3]; else this.c.bag.push(t[3]); return t[3]; }
  /** cheapest spare cards that satisfy a swap, or the most that fit so far */
  match(s) { let L = this.spare().filter((c) => c.t !== 'i' && !c.e && s.ok(c)).sort((a, b) => worth(a) - worth(b)); if (!s.same) return L.slice(0, s.n); const G = {}; for (const c of L) (G[c[s.same]] = G[c[s.same]] || []).push(c); return Object.values(G).sort((a, b) => Math.min(s.n, b.length) - Math.min(s.n, a.length) || a.slice(0, s.n).reduce((x, c) => x + worth(c), 0) - b.slice(0, s.n).reduce((x, c) => x + worth(c), 0)).map((q) => q.slice(0, s.n))[0] || []; }
  swap(i) { const s = SWAPS[i], L = this.match(s); if (L.length < s.n) return false; const u = new Set(L.map((c) => c.u)); this.c.cards = this.c.cards.filter((k) => !u.has(k.u)); this.c.bag.push(s.give); this.c.cnt.swap++; return true; }
  canEvo(c) { return c.t !== 'i' && !c.e && c.o <= 84; } evolve(u) { if (this.c.evo || !this.canEvo(this.card(u))) return false; this.c.evo = { u, s: 0, p: 0 }; return true; }
}

// ------------------------------------------------------------------ draft: one of five for every place, then up to four knockout games
const DR = [['bac'], ['bac', 500], ['vang', 500], ['vang', 'vang', 1000], ['sao', 'vang', 3000]]; export const DRAFT_COST = 1500, draftPrize = (w) => DR[w];
export class Draft {
  static start(form) { const d = { form, xi: Array(11).fill(null), bn: Array(5).fill(null), opt: null, w: 0, lost: false, foe: null }; return new Draft(d); }
  constructor(d) { this.d = d; } get cards() { return this.d.xi.map((id) => id ? POOL[id] : null); } get full() { return this.d.xi.every(Boolean) && this.d.bn.every(Boolean); } get over() { return this.d.lost || this.d.w >= 4; }
  get chem() { return chem(this.cards, this.d.form); } get ovr() { return rating(this.cards, this.d.form); }
  options(slot) { const d = this.d, pos = slot[0] === 'x' ? FORMS[d.form][+slot.slice(1)][0] : ['GK', 'CB', 'CM', 'LW', 'ST'][+slot[1]], man = (x) => x.replace('+', ''), have = new Set([...d.xi, ...d.bn].filter(Boolean).map(man)); const L = ALL.filter((c) => (c.pos === pos || (pos !== 'GK' && inPos(c, pos) && R() < .35)) && !have.has(man(c.id))), hi = L.filter((c) => c.o >= 82), mid = L.filter((c) => c.o >= 74 && c.o < 84), out = []; while (out.length < 5) { const S = R() < .42 && hi.length ? hi : mid.length > 4 ? mid : L, c = pick(S); if (!out.some((x) => man(x) === man(c.id))) out.push(c.id); } d.opt = { slot, ids: out.sort((a, b) => POOL[b].o - POOL[a].o) }; }
  take(id) { const d = this.d, s = d.opt.slot; (s[0] === 'x' ? d.xi : d.bn)[+s.slice(1)] = id; d.opt = null; if (this.full) this.next(); }
  next() { this.d.foe = Club90.prototype.rival.call(null, [76, 80, 84, 87][this.d.w], 1); }
  src(name, kit) { const d = this.d, F = FORMS[d.form], ch = this.chem.each, used = new Set(), num = (p) => { let n = p.number || 30; while (used.has(n)) n = n % 98 + 1; used.add(n); return n; }; return { ...teamById(kit), name, short: 'DRF', form: d.form, squad: this.cards.map((p, i) => ({ ...adapt(p, F[i][0], ch[i] - 1), number: num(p), id: p.id })), bench: d.bn.map((id) => { const p = POOL[id]; return { ...adapt(p, p.pos), number: num(p), id }; }) }; }
}
/** a squad as others see it, and back again; anything unknown or malformed is refused */
export function squadCard(K) { const c = K.c, w = (u) => { const k = K.key(u); return k ? [k.id, k.e || 0] : null; }; return { n: c.name, k: c.kit, f: c.sq.form, x: c.sq.xi.map(w), b: c.sq.bn.map(w).filter(Boolean), o: K.ovr, c: K.chem.total, t: Date.now() }; }
export function readSquad(q) { try { if (!FORMS[q.f] || !Array.isArray(q.x) || q.x.length !== 11 || !teamById(String(q.k))) return null; const g = (e) => { const [id, ev] = e; if (!POOL[id]) throw 0; return live({ id, e: Math.max(0, Math.min(3, ev | 0)), u: 0 }); }, xi = q.x.map(g), bn = (q.b || []).slice(0, 5).map(g), F = FORMS[q.f], ch = chem(xi, q.f), used = new Set(), num = (p) => { let n = p.number || 30; while (used.has(n)) n = n % 98 + 1; used.add(n); return n; }, name = String(q.n || 'Đội bạn').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, 14) || 'Đội bạn'; return { name, kit: q.k, o: rating(xi, q.f), chem: ch.total, xi, src: { ...teamById(q.k), name, short: name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 3).toUpperCase() || 'BAN', form: q.f, squad: xi.map((p, i) => ({ ...adapt(p, F[i][0], ch.each[i] - 1), number: num(p) })), bench: bn.map((p) => ({ ...adapt(p, p.pos), number: num(p) })) } }; } catch { return null; } }
