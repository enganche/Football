// Short modes built from the same match: daily challenge, scenarios, the shootout ladder. Pure data.
import { CORE as TEAMS, rng, ovr } from './teams.js';
/** goal: win, draw (at least) or hold (concede nothing more). start: see Match.scenario */
export const SCEN = [
  { id: 'late', name: 'Lội ngược dòng', text: 'Phút 80, bị dẫn 0 : 1. Phải thắng.', goal: 'win', start: { half: 2, min: 80, score: [0, 1], team: 0, stam: .7 }, minutes: 8 },
  { id: 'wall', name: 'Giữ thành', text: 'Phút 82, dẫn 1 : 0 nhưng chỉ còn 10 người. Không để thủng lưới.', goal: 'hold', start: { half: 2, min: 82, score: [1, 0], off: [1, 0], team: 1, stam: .55 }, minutes: 8 },
  { id: 'cold', name: 'Vào sân từ ghế dự bị', text: 'Phút 75, đang 1 : 1. Phải thắng.', goal: 'win', start: { half: 2, min: 75, score: [1, 1], team: 0, stam: .8 }, minutes: 6 },
  { id: 'nine', name: 'Chín người', text: 'Phút 78, đang 0 : 0, đội bạn còn 9 người. Không được thua.', goal: 'draw', start: { half: 2, min: 78, score: [0, 0], off: [2, 0], team: 1, stam: .6 }, minutes: 7 },
  { id: 'storm', name: 'Mười lăm phút điên rồ', text: 'Phút 75, bị dẫn 0 : 2. Ít nhất phải hòa.', goal: 'draw', start: { half: 2, min: 75, score: [0, 2], team: 0, stam: .85 }, minutes: 8 },
  { id: 'fk', name: 'Cú đá phạt cuối', text: 'Phút 88, đang 1 : 1, đá phạt cách khung thành 23 mét. Phải thắng.', goal: 'win', start: { half: 2, min: 88, score: [1, 1], team: 0, stam: .5, free: [23, 5] }, minutes: 8 },
  { id: 'extra', name: 'Hiệp phụ thứ hai', text: 'Phút 108 trận chung kết, đang 2 : 2. Phải nâng cúp, kể cả bằng luân lưu.', goal: 'win', start: { half: 4, min: 108, score: [2, 2], team: 0, stam: .4 }, minutes: 6, knockout: true },
  { id: 'spot', name: 'Năm quả phạt đền', text: 'Loạt luân lưu trước đội mạnh hơn. Phải thắng.', goal: 'win', pensOnly: true, minutes: 3, knockout: true },
];
export const dayKey = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
/** the same challenge for everybody on a given date */
export function daily(key = dayKey()) { const r = rng(key * 7 + 11); r(); r(); const s = SCEN[Math.floor(r() * SCEN.length)], a = Math.floor(r() * 16), b = (a + 1 + Math.floor(r() * 15)) % 16; return { ...s, key, me: TEAMS[a].id, op: TEAMS[b].id, level: 1 + Math.floor(r() * 2), time: ['day', 'dusk', 'night'][Math.floor(r() * 3)] }; }
/** m: finished match, me on side 0 */
export function judge(s, m) { const [A, B] = m.teams, w = m.winner(), ga = B.score - (s.start ? s.start.score[1] : 0), gf = A.score - (s.start ? s.start.score[0] : 0), ok = s.goal === 'win' ? w === 0 : s.goal === 'draw' ? w !== 1 : ga === 0 && w === 0; const P = [['Hoàn thành', ok ? 1000 : 0], ['Bàn thắng', gf * 200], ['Sút trúng đích', A.st.on * 25], ['Chuyền chính xác', Math.round(A.st.passOk / Math.max(1, A.st.pass) * 100)], ['Bàn thua', -ga * 150]].filter((x) => x[1]); return { ok, pts: Math.max(0, P.reduce((t, x) => t + x[1], 0)), rows: P }; }

/** Shootout ladder: every rung a stronger club, every fourth keeper a giant. */
const ORDER = TEAMS.slice().sort((a, b) => a.ovr - b.ovr).map((t) => t.id);
export function rung(n) { const id = ORDER[(n - 1) % 16], boss = n % 4 === 0, t = TEAMS.find((x) => x.id === id), g = { ...t.squad[0] }; g.gk = Math.min(99, 60 + n * 2.6 + (boss ? 6 : 0)); if (boss) { g.big = 1.12 + Math.min(.26, n * .012); g.name = ['Khổng Lồ', 'Bức Tường', 'Người Nhện', 'Lão Tướng'][(n / 4 - 1) % 4]; } return { id, boss, src: { ...t, squad: [g, ...t.squad.slice(1)] }, level: Math.min(4, Math.floor(n / 5)) }; }
