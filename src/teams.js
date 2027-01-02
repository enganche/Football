// Fictional clubs and squads in real cities and countries, named the way unlicensed football games do it (city plus colour or nickname).
// No real club name, badge, sponsor or player is used.
import { LEAGUES, LEAGUE_ROWS, NAT_ROWS, MIX as FROM, SOUND, TONES } from './clubs.js';
import { hash, kitsOf } from './heraldry.js';
const SK = ['#f0c9a6', '#e3b088', '#d29a70', '#b97d54', '#96603c', '#6f442a', '#4c2e1d'];
const HC = ['#15100d', '#241812', '#3b2617', '#5a3a1f', '#8a5a2b', '#c49a55', '#7a3318'];
// img: artwork in assets/kits and assets/shirts. The colours feed the radar, the studio lights, numbers and long sleeves.
// striped and hooped shirts: the colour they read as from the stands
const MIX = { 'dma-home': '#521e7f', 'rtg-home': '#7cb096', 'tda-home': '#65202d', 'tda-away': '#cc7c87', 'cva-away': '#afd0e3', 'set-home': '#7b2d3d', 'lch-away': '#c4d5c5', 'ltr-home': '#cf5028', 'ltr-away': '#ebc0a2', 'vkg-home': '#836820', 'hjo-away': '#e9b4b8', 'cbr-home': '#4e326f', 'tor-home': '#ca6b6c', 'tor-away': '#694e26', 'sim-away': '#cad3e8', 'tem-home': '#a0cde5', 'tem-away': '#4c7992', 'tsu-away': '#e2838d', 'ryu-away': '#c7783e', 'val-home': '#868584', 'bri-home': '#7ab58e', 'gau-home': '#c3c1c8', 'gau-away': '#e1a833', 'gal-home': '#863652', 'gal-away': '#e9b1b8', 'ves-home': '#db9ba5', 'ves-away': '#c95364', 'zam-home': '#a16828', 'zam-away': '#e5d6c7', 'hos-away': '#f3c5c0', 'mer-home': '#9591ba', 'pam-home': '#b8dbef', 'pam-away': '#355ba9', 'kar-home': '#cb6e7b', 'lac-away': '#f4dfba' };
export const shirt = (k) => MIX[k.img] || k.mix || k.a;
const kit = (img, a, b, trim, num, sleeve, socks, shorts, shortsNum) => ({ img, a, b, trim, num, sleeve, socks, shorts, shortsNum });
export const REGIONS = ['Miền Bắc', 'Miền Nam'];
export const TEAMS = [
  { id: 'hda', name: 'Vũng Tàu Xanh', short: 'VTX', city: 'Vũng Tàu', arena: 'Sân Nghinh Phong, Vũng Tàu', ground: 'oldtown', region: 1, sponsor: 'NOVALIS',
    home: kit('hda-home', '#1648b8', '#0b2566', '#ff5a36', '#ffffff', '#1648b8', '#1648b8', '#ffffff', '#1648b8'), away: kit('hda-away', '#f7f3ea', '#1648b8', '#1648b8', '#1648b8', '#f7f3ea', '#f7f3ea', '#1648b8', '#ffffff'), gk: kit('hda-gk', '#35cf7a', '#0b2566', '#0b2566', '#0b2566', '#35cf7a', '#35cf7a', '#0b2566', '#ffffff'),
    form: '4-3-3', atk: 85, mid: 83, def: 81 },
  { id: 'dma', name: 'Hà Nội Tím', short: 'HNT', city: 'Hà Nội', arena: 'Sân Tản Viên, Hà Nội', ground: 'lantern', region: 0, sponsor: 'ALTARA',
    home: kit('dma-home', '#6f29ac', '#300a55', '#ffd23f', '#ffffff', '#6f29ac', '#6f29ac', '#300a55', '#ffd23f'), away: kit('dma-away', '#eef0f6', '#6f29ac', '#6f29ac', '#4f1783', '#eef0f6', '#eef0f6', '#6f29ac', '#ffffff'), gk: kit('dma-gk', '#ff8b24', '#1b1b1f', '#1b1b1f', '#1b1b1f', '#ff8b24', '#ff8b24', '#1b1b1f', '#ffffff'),
    form: '4-2-3-1', atk: 84, mid: 86, def: 80 },
  { id: 'rtg', name: 'Thông Đà Lạt', short: 'TDL', city: 'Đà Lạt', arena: 'Sân Đồi Thông, Đà Lạt', ground: 'ring', region: 1, sponsor: 'FERNWELL',
    home: kit('rtg-home', '#0f7a45', '#ffffff', '#ffffff', '#08351f', '#0f7a45', '#0f7a45', '#ffffff', '#0f7a45'), away: kit('rtg-away', '#1b1e22', '#b8f05a', '#b8f05a', '#ffffff', '#1b1e22', '#1b1e22', '#1b1e22', '#b8f05a'), gk: kit('rtg-gk', '#f7d417', '#1b1e22', '#1b1e22', '#1b1e22', '#f7d417', '#f7d417', '#1b1e22', '#ffffff'),
    form: '4-4-2', atk: 79, mid: 80, def: 84 },
  { id: 'tda', name: 'Vinh Xứ Nghệ', short: 'VXN', city: 'Vinh', arena: 'Sân Cổng Thành, Vinh', ground: 'towers', region: 0, sponsor: 'GRANIT',
    home: kit('tda-home', '#cf1530', '#17191e', '#ffffff', '#ffffff', '#17191e', '#17191e', '#17191e', '#ffffff'), away: kit('tda-away', '#fbfbf9', '#cf1530', '#17191e', '#17191e', '#fbfbf9', '#fbfbf9', '#fbfbf9', '#17191e'), gk: kit('tda-gk', '#24bfe6', '#17191e', '#17191e', '#17191e', '#24bfe6', '#24bfe6', '#24bfe6', '#17191e'),
    form: '3-5-2', atk: 82, mid: 81, def: 83 },
  { id: 'cva', name: 'Nam Định Vàng', short: 'NDV', city: 'Nam Định', arena: 'Sân Chảo Lửa, Nam Định', ground: 'wall', region: 0, sponsor: 'SOLENNE',
    home: kit('cva-home', '#f9ba0a', '#7a1f12', '#7a1f12', '#5a120a', '#f9ba0a', '#f9ba0a', '#7a1f12', '#f9ba0a'), away: kit('cva-away', '#76c3f0', '#ffffff', '#7a1f12', '#5a120a', '#ffffff', '#76c3f0', '#ffffff', '#5a120a'), gk: kit('cva-gk', '#8d949e', '#f9ba0a', '#f9ba0a', '#1b1e22', '#8d949e', '#8d949e', '#8d949e', '#1b1e22'),
    form: '4-3-3', atk: 86, mid: 82, def: 77 },
  { id: 'ctp', name: 'Hải Phòng Thép', short: 'HPT', city: 'Hải Phòng', arena: 'Sân Bến Thép, Hải Phòng', ground: 'cliff', region: 0, sponsor: 'KRONMAR',
    home: kit('ctp-home', '#11343d', '#4fe0c8', '#4fe0c8', '#ffffff', '#11343d', '#11343d', '#11343d', '#4fe0c8'), away: kit('ctp-away', '#59e6cf', '#11343d', '#11343d', '#11343d', '#59e6cf', '#59e6cf', '#11343d', '#59e6cf'), gk: kit('ctp-gk', '#f2558f', '#11343d', '#11343d', '#11343d', '#f2558f', '#f2558f', '#f2558f', '#11343d'),
    form: '4-2-3-1', atk: 80, mid: 82, def: 82 },
  { id: 'set', name: 'Sài Gòn Đỏ', short: 'SGD', city: 'TP. Hồ Chí Minh', arena: 'Sân Bến Nghé, TP. Hồ Chí Minh', ground: 'bowl', region: 1, sponsor: 'VOLTERA',
    home: kit('set-home', '#191b22', '#ff3d5a', '#ff3d5a', '#ffffff', '#191b22', '#ff3d5a', '#191b22', '#ffffff'), away: kit('set-away', '#ff3d5a', '#191b22', '#191b22', '#ffffff', '#ff3d5a', '#191b22', '#ff3d5a', '#ffffff'), gk: kit('set-gk', '#c6f03a', '#191b22', '#191b22', '#191b22', '#c6f03a', '#c6f03a', '#191b22', '#c6f03a'),
    form: '4-4-2', atk: 83, mid: 79, def: 78 },
  { id: 'skh', name: 'Sao Thăng Long', short: 'STL', city: 'Hà Nội', arena: 'Sân Khuê Văn, Hà Nội', ground: 'arch', region: 0, sponsor: 'LUMENOR',
    home: kit('skh-home', '#fcfcfa', '#c9a24a', '#16285c', '#16285c', '#fcfcfa', '#fcfcfa', '#fcfcfa', '#16285c'), away: kit('skh-away', '#14245a', '#c9a24a', '#c9a24a', '#e8c878', '#14245a', '#14245a', '#14245a', '#e8c878'), gk: kit('skh-gk', '#22a39a', '#fcfcfa', '#fcfcfa', '#ffffff', '#22a39a', '#22a39a', '#22a39a', '#ffffff'),
    form: '4-3-3', atk: 88, mid: 87, def: 85 },
  { id: 'lch', name: 'Cần Thơ Tây Đô', short: 'CTT', city: 'Cần Thơ', arena: 'Sân Ninh Kiều, Cần Thơ', ground: 'village', region: 1, sponsor: 'AGROVEN', div: 1,
    home: kit('lch-home', '#f2c230', '#0f6b3a', '#0f6b3a', '#0c4a28', '#0f6b3a', '#f2c230', '#0f6b3a', '#f2c230'), away: kit('lch-away', '#ffffff', '#0f6b3a', '#0f6b3a', '#0c4a28', '#ffffff', '#ffffff', '#ffffff', '#0f6b3a'), gk: kit('lch-gk', '#9b8cf0', '#22205a', '#22205a', '#22205a', '#9b8cf0', '#9b8cf0', '#9b8cf0', '#22205a'),
    form: '4-4-2', atk: 74, mid: 75, def: 74 },
  { id: 'hvn', name: 'Quy Nhơn Đất Võ', short: 'QNV', city: 'Quy Nhơn', arena: 'Sân Đất Võ, Quy Nhơn', ground: 'oldtown', region: 1, sponsor: 'TYGRAX', div: 1,
    home: kit('hvn-home', '#ff8a1c', '#15161a', '#15161a', '#15161a', '#ff8a1c', '#ff8a1c', '#15161a', '#ff8a1c'), away: kit('hvn-away', '#15161a', '#ff8a1c', '#ff8a1c', '#ffffff', '#15161a', '#15161a', '#15161a', '#ff8a1c'), gk: kit('hvn-gk', '#4fd3ff', '#15161a', '#15161a', '#15161a', '#4fd3ff', '#4fd3ff', '#4fd3ff', '#15161a'),
    form: '4-3-3', atk: 78, mid: 74, def: 73 },
  { id: 'cdi', name: 'Huế Cánh Diều', short: 'HCD', city: 'Huế', arena: 'Sân Bờ Hương, Huế', ground: 'ring', region: 1, sponsor: 'ZEPHYLL', div: 1,
    home: kit('cdi-home', '#7cc8f2', '#e0263c', '#e0263c', '#8d1022', '#e0263c', '#7cc8f2', '#ffffff', '#e0263c'), away: kit('cdi-away', '#e0263c', '#ffffff', '#ffffff', '#ffffff', '#e0263c', '#e0263c', '#e0263c', '#ffffff'), gk: kit('cdi-gk', '#2b2f3a', '#7cc8f2', '#7cc8f2', '#ffffff', '#2b2f3a', '#2b2f3a', '#2b2f3a', '#7cc8f2'),
    form: '4-2-3-1', atk: 75, mid: 77, def: 72 },
  { id: 'trd', name: 'Thanh Hóa Nâu', short: 'THN', city: 'Thanh Hóa', arena: 'Sân Đông Sơn, Thanh Hóa', ground: 'gold', region: 0, sponsor: 'BRONZIA', div: 1,
    home: kit('trd-home', '#6b3e17', '#d08a35', '#d08a35', '#ffe9c4', '#6b3e17', '#6b3e17', '#3c210b', '#d08a35'), away: kit('trd-away', '#0f5f63', '#d08a35', '#d08a35', '#ffe9c4', '#0f5f63', '#0f5f63', '#0f5f63', '#d08a35'), gk: kit('trd-gk', '#e8e2d4', '#3c210b', '#3c210b', '#3c210b', '#e8e2d4', '#e8e2d4', '#e8e2d4', '#3c210b'),
    form: '3-5-2', atk: 74, mid: 77, def: 76 },
  { id: 'bsa', name: 'Sa Pa Tuyết', short: 'SPT', city: 'Sa Pa', arena: 'Sân Sương Trắng, Sa Pa', ground: 'lantern', region: 0, sponsor: 'GLACIVO', div: 1,
    home: kit('bsa-home', '#cfeaf6', '#0e2f57', '#0e2f57', '#0e2f57', '#0e2f57', '#cfeaf6', '#0e2f57', '#cfeaf6'), away: kit('bsa-away', '#0e2f57', '#5fb7de', '#5fb7de', '#ffffff', '#0e2f57', '#0e2f57', '#0e2f57', '#5fb7de'), gk: kit('bsa-gk', '#ffd23f', '#0e2f57', '#0e2f57', '#0e2f57', '#ffd23f', '#ffd23f', '#ffd23f', '#0e2f57'),
    form: '4-4-2', atk: 72, mid: 73, def: 78 },
  { id: 'vru', name: 'Hạ Long Xanh', short: 'HLX', city: 'Hạ Long', arena: 'Sân Bãi Cháy, Hạ Long', ground: 'bowl', region: 0, sponsor: 'TORTUNA', div: 1,
    home: kit('vru-home', '#1f8f5c', '#0c4c5c', '#e8f7c8', '#ffffff', '#0c4c5c', '#0c4c5c', '#0c4c5c', '#e8f7c8'), away: kit('vru-away', '#e8f7c8', '#0c4c5c', '#0c4c5c', '#0c4c5c', '#e8f7c8', '#e8f7c8', '#e8f7c8', '#0c4c5c'), gk: kit('vru-gk', '#ff6fa3', '#0c4c5c', '#0c4c5c', '#0c4c5c', '#ff6fa3', '#ff6fa3', '#ff6fa3', '#0c4c5c'),
    form: '4-2-3-1', atk: 73, mid: 74, def: 77 },
  { id: 'ltr', name: 'Pleiku Phố Núi', short: 'PPN', city: 'Pleiku', arena: 'Sân Phố Núi, Pleiku', ground: 'wall', region: 1, sponsor: 'EMBRIX', div: 1,
    home: kit('ltr-home', '#a81226', '#ffb21f', '#ffb21f', '#ffffff', '#a81226', '#a81226', '#6b0a16', '#ffb21f'), away: kit('ltr-away', '#f4efe8', '#a81226', '#a81226', '#a81226', '#f4efe8', '#f4efe8', '#f4efe8', '#a81226'), gk: kit('ltr-gk', '#5a6470', '#ffb21f', '#ffb21f', '#ffffff', '#5a6470', '#5a6470', '#5a6470', '#ffb21f'),
    form: '4-3-3', atk: 79, mid: 73, def: 72 },
  { id: 'nga', name: 'Đà Nẵng Ngân Hà', short: 'DNN', city: 'Đà Nẵng', arena: 'Sân Cầu Rồng, Đà Nẵng', ground: 'towers', region: 1, sponsor: 'ORBIVAL', div: 1,
    home: kit('nga-home', '#3a1c80', '#ff7ac8', '#ff7ac8', '#ffffff', '#241056', '#3a1c80', '#241056', '#ff7ac8'), away: kit('nga-away', '#ffd3ec', '#3a1c80', '#3a1c80', '#3a1c80', '#ffd3ec', '#ffd3ec', '#3a1c80', '#ff7ac8'), gk: kit('nga-gk', '#c9f0e4', '#241056', '#241056', '#241056', '#c9f0e4', '#c9f0e4', '#c9f0e4', '#241056'),
    form: '4-3-3', atk: 77, mid: 76, def: 71 },
];
/** The club a player builds in the card mode. */
export const OWN = { id: 'own', name: 'Đội Hình 90', short: 'DH9', city: 'Sân nhà của bạn', ground: 'village', region: -1, sponsor: 'CHÍN MƯƠI',
  home: kit('own-home', '#101a15', '#c9f73f', '#c9f73f', '#ffffff', '#101a15', '#101a15', '#101a15', '#c9f73f'), away: kit('own-away', '#fbfcf7', '#7fa80f', '#101a15', '#101a15', '#fbfcf7', '#fbfcf7', '#fbfcf7', '#101a15'), gk: kit('own-gk', '#ff7a3c', '#101a15', '#101a15', '#101a15', '#ff7a3c', '#ff7a3c', '#ff7a3c', '#101a15') };
export const FORMS = {
  '4-3-3': [['GK', -1, 0], ['LB', -.62, -.74], ['CB', -.72, -.25], ['CB', -.72, .25], ['RB', -.62, .74], ['CM', -.18, -.38], ['CDM', -.36, 0], ['CM', -.18, .38], ['LW', .42, -.70], ['ST', .56, 0], ['RW', .42, .70]],
  '4-4-2': [['GK', -1, 0], ['LB', -.62, -.72], ['CB', -.72, -.24], ['CB', -.72, .24], ['RB', -.62, .72], ['LM', -.05, -.76], ['CM', -.24, -.24], ['CM', -.24, .24], ['RM', -.05, .76], ['ST', .52, -.20], ['ST', .52, .20]],
  '4-2-3-1': [['GK', -1, 0], ['LB', -.62, -.74], ['CB', -.72, -.25], ['CB', -.72, .25], ['RB', -.62, .74], ['CDM', -.36, -.26], ['CDM', -.36, .26], ['LW', .22, -.68], ['CAM', .12, 0], ['RW', .22, .68], ['ST', .56, 0]],
  '3-5-2': [['GK', -1, 0], ['CB', -.70, -.42], ['CB', -.74, 0], ['CB', -.70, .42], ['LM', -.10, -.84], ['CM', -.20, -.34], ['CDM', -.38, 0], ['CM', -.20, .34], ['RM', -.10, .84], ['ST', .52, -.20], ['ST', .52, .20]],
};
const HAIRS = ['crop', 'quiff', 'curly', 'afro', 'long', 'buzz', 'bald', 'crop', 'quiff', 'buzz'];
export const rng = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BOOT = ['#f6f6f4', '#ff4a2b', '#17181b', '#23d5ab', '#ffe14a', '#3d7bff', '#f6f6f4', '#17181b'];
const cl = (v) => Math.max(30, Math.min(97, Math.round(v)));
export const STATS = ['pace', 'sho', 'pas', 'dri', 'def', 'phy'];
export const POS = ['GK', 'LB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'];
const KIND = { GK: 'g', LB: 'f', RB: 'f', CB: 'c', CDM: 'd', CM: 'm', CAM: 'a', LM: 'w', RM: 'w', LW: 'w', RW: 'w', ST: 's' };
// how much each attribute counts for a position: pace, shooting, passing, dribbling, defending, physical
const W = { f: [.24, .02, .20, .16, .28, .10], c: [.10, .02, .12, .06, .46, .24], d: [.08, .05, .26, .14, .29, .18], m: [.10, .14, .32, .24, .10, .10], a: [.14, .20, .29, .29, .02, .06], w: [.26, .21, .17, .28, .02, .06], s: [.21, .36, .09, .20, .01, .13] };
/** Overall rating of a player in a position (his own by default). */
export function ovr(p, pos = p.pos) {
  if (pos === 'GK') return p.pos === 'GK' ? p.gk : 25; if (p.pos === 'GK') return 30; const w = W[KIND[pos]]; let v = 0; STATS.forEach((k, i) => { v += p[k] * w[i]; }); v = v * 1.06 - 3; if (pos !== p.pos) { const f = KIND[pos], g = p.pos, near = ALT[g] && ALT[g].includes(pos); v -= near ? 0 : f === KIND[g] ? 1 : 5; } return cl(v);
}
export const ALT = { LB: ['LM'], RB: ['RM'], CB: ['CDM'], CDM: ['CM', 'CB'], CM: ['CDM', 'CAM'], CAM: ['CM', 'ST'], LM: ['LW', 'LB'], RM: ['RW', 'RB'], LW: ['LM', 'ST'], RW: ['RM', 'ST'], ST: ['CAM', 'LW', 'RW'] };
/** Face, hair, boots and build. */
export function look(R, pos) {
  const sk = Math.min(6, Math.floor(Math.pow(R(), .9) * 7)), dark = sk > 3, D = KIND[pos];
  const f = R(), left = pos === 'LB' ? .9 : pos === 'LM' ? .65 : pos === 'LW' ? .45 : pos === 'RW' ? .4 : pos === 'RM' ? .3 : pos === 'RB' ? .06 : .22; return { foot: f < left ? 'L' : 'R', skin: SK[sk], hairStyle: dark ? ['buzz', 'curly', 'afro', 'crop', 'bald', 'curly', 'buzz'][Math.floor(R() * 7)] : HAIRS[Math.floor(R() * 10)], hairColor: dark ? HC[Math.floor(R() * 2)] : HC[Math.floor(R() * 7)], beard: R() < .45 ? .25 + R() * .7 : 0, boots: BOOT[Math.floor(R() * 8)], scale: (pos === 'GK' || pos === 'CB' ? 1.03 : D === 'w' || D === 'f' ? .975 : 1) + (R() - .5) * .05, longSleeve: pos === 'GK' || R() < .16 };
}
/** six faces and six builds, fixed by the seed unless chosen: tall men and heavy men at the back, light ones on the wings */
const BODY = { GK: [3, 5, 1, 2], CB: [5, 2, 3, 1, 2], FB: [0, 1, 4, 1, 2], W: [0, 4, 1, 0, 3], M: [1, 4, 0, 2, 1, 3], ST: [2, 5, 1, 3, 4, 0] };
export const faceOf = (p) => p.face ?? Math.abs((p.seed || 1) * 13 + 5) % 6, buildOf = (p) => { if (p.build !== undefined && p.build !== null) return p.build; const q = p.pos || '', L = BODY[/^(GK|CB|ST)$/.test(q) ? q : /^[LR]W?B$/.test(q) ? 'FB' : /^[LR][WM]$/.test(q) ? 'W' : q === 'CF' ? 'ST' : 'M']; return L[Math.abs(p.seed || 0) % L.length]; };
export const LOOKS = { skin: SK, hair: HC, style: ['crop', 'quiff', 'curly', 'afro', 'long', 'buzz', 'bald'], boots: BOOT.slice(0, 6) };
/** Attributes for a position, given a club's attack, midfield and defence level. */
export function attrs(R, pos, A, M, De, drop = 0, spread = 9) {
  const D = KIND[pos], S = { g: [50, 30, 62, 50, 40, 78], f: [De + 1, 55, M - 5, M - 5, De - 3, De - 6], c: [De - 11, 45, M - 13, De - 18, De + 2, De + 3], d: [M - 8, M - 11, M, M - 3, De - 2, M + 1], m: [M - 5, M - 5, M + 3, M + 1, M - 12, M - 5], a: [M - 2, A - 4, M + 4, A + 2, M - 30, M - 14], w: [A + 5, A - 5, M - 3, A + 3, 44, A - 17], s: [A + 1, A + 4, M - 11, A - 1, 38, A - 5] }[D], o = {}; STATS.forEach((k, i) => { o[k] = cl(S[i] + (R() - .5) * spread - drop); }); o.gk = cl(pos === 'GK' ? De + 2 + (R() - .5) * 5 - drop : 20); return o;
}
/** Signature skills: at most two, fixed by the player's seed and what his position asks for. */
export const TRAITS = { far: 'Sút xa', curl: 'Cứa lòng', head: 'Đánh đầu', fk: 'Đá phạt', drib: 'Rê dắt', speed: 'Bứt tốc', long: 'Chuyền dài', vision: 'Chọc khe', wall: 'Tắc bóng', engine: 'Sung sức', reflex: 'Phản xạ', spot: 'Bắt phạt đền' };
const TPOS = { g: ['reflex', 'spot', 'long'], f: ['speed', 'engine', 'wall', 'long'], c: ['wall', 'head', 'long', 'engine'], d: ['wall', 'engine', 'long', 'far'], m: ['vision', 'long', 'far', 'engine', 'fk'], a: ['vision', 'curl', 'drib', 'fk'], w: ['speed', 'drib', 'curl', 'fk'], s: ['far', 'head', 'curl', 'speed'] };
export function traits(p) { const v = p.pos === 'GK' ? p.gk : (p.sho + p.dri + p.pas + p.def + p.pace) / 5, best = p.pos === 'GK' ? v : Math.max(p.sho, p.dri, p.pas, p.def, p.pace), n = p.t === 'i' || best >= 86 ? 2 : best >= 74 ? 1 : 0; if (!n) return []; const L = TPOS[KIND[p.pos]].slice(), r = rng((p.seed || 7) * 31 + 7), o = []; r(); while (o.length < n) o.push(L.splice(Math.floor(r() * L.length), 1)[0]); return o; }
const NUM = { GK: [1], LB: [3, 15], RB: [2, 22], CB: [4, 5, 6, 13], CDM: [6, 16, 18], CM: [8, 14, 20], CAM: [10], LM: [11, 17], RM: [7, 19], LW: [11, 17], RW: [7, 23], ST: [9, 21, 10] };
export function freeNumber(used, pos) { let n = (NUM[pos] || []).find((x) => !used.has(x)); if (!n) { n = pos === 'GK' ? 12 : 24; while (used.has(n)) n++; } used.add(n); return n; }
// ---- clubs abroad and national sides. nat is the index in NATIONS (cards.js); 0 to 7 have a national side
const kx = (id, h, a, g) => ({ home: kit(id + '-home', ...h), away: kit(id + '-away', ...a), gk: kit(id + '-gk', ...g) });
export const WORLD = [
  { id: 'vkg', name: 'Dortmund Gelb', short: 'DOG', nat: 8, arena: 'Rabenpark, Dortmund', ground: 'wall', form: '4-3-3', atk: 85, mid: 84, def: 84, ...kx('vkg', ['#ffc21c', '#15161a', '#15161a', '#15161a', '#15161a', '#ffc21c', '#15161a', '#ffc21c'], ['#f5f7fb', '#15161a', '#15161a', '#15161a', '#f5f7fb', '#f5f7fb', '#f5f7fb', '#15161a'], ['#29c08a', '#15161a', '#15161a', '#15161a', '#29c08a', '#29c08a', '#29c08a', '#15161a']) },
  { id: 'hjo', name: 'Manchester Red', short: 'MRD', nat: 0, arena: 'Deer Park, Manchester', ground: 'ring', form: '4-4-2', atk: 84, mid: 83, def: 82, ...kx('hjo', ['#cf1b2b', '#ffffff', '#ffffff', '#ffffff', '#cf1b2b', '#cf1b2b', '#ffffff', '#cf1b2b'], ['#ffffff', '#cf1b2b', '#cf1b2b', '#cf1b2b', '#ffffff', '#ffffff', '#cf1b2b', '#ffffff'], ['#f08a24', '#1a1a1e', '#1a1a1e', '#1a1a1e', '#f08a24', '#f08a24', '#f08a24', '#1a1a1e']) },
  { id: 'cbr', name: 'Barcelona Azul', short: 'BAZ', nat: 9, arena: 'Estadi del Mar, Barcelona', ground: 'bowl', form: '4-3-3', atk: 87, mid: 87, def: 81, ...kx('cbr', ['#1d3f9c', '#9c1a40', '#f2c31d', '#f2c31d', '#16307f', '#16307f', '#16307f', '#f2c31d'], ['#f2c31d', '#8c1438', '#8c1438', '#5e0d26', '#f2c31d', '#f2c31d', '#8c1438', '#ffffff'], ['#24a873', '#ffffff', '#ffffff', '#ffffff', '#24a873', '#24a873', '#24a873', '#ffffff']) },
  { id: 'tor', name: 'Madrid Rojo', short: 'MRJ', nat: 9, arena: 'La Corrida, Madrid', ground: 'towers', form: '4-2-3-1', atk: 85, mid: 83, def: 87, ...kx('tor', ['#c2182c', '#f4e9d2', '#17120f', '#17120f', '#c2182c', '#17120f', '#17120f', '#ffffff'], ['#17120f', '#e8b23a', '#e8b23a', '#ffffff', '#17120f', '#17120f', '#17120f', '#e8b23a'], ['#6fc3e8', '#17120f', '#17120f', '#17120f', '#6fc3e8', '#6fc3e8', '#6fc3e8', '#17120f']) },
  { id: 'sim', name: 'London Blue', short: 'LBL', nat: 0, arena: 'Lion Road, London', ground: 'bowl', form: '4-3-3', atk: 84, mid: 84, def: 83, ...kx('sim', ['#1f52cc', '#12357f', '#12357f', '#ffffff', '#12357f', '#1f52cc', '#12357f', '#1f52cc'], ['#ffffff', '#1f52cc', '#1f52cc', '#12357f', '#ffffff', '#ffffff', '#ffffff', '#1f52cc'], ['#c9ced8', '#17120f', '#17120f', '#17120f', '#c9ced8', '#c9ced8', '#c9ced8', '#17120f']) },
  { id: 'tem', name: 'Bangkok Sky', short: 'BKS', nat: 11, arena: 'Elephant Oval, Bangkok', ground: 'village', form: '3-5-2', atk: 78, mid: 80, def: 80, ...kx('tem', ['#58b7e8', '#ffffff', '#1a1c22', '#1a1c22', '#58b7e8', '#58b7e8', '#1a1c22', '#58b7e8'], ['#1a1c22', '#58b7e8', '#58b7e8', '#ffffff', '#1a1c22', '#1a1c22', '#1a1c22', '#58b7e8'], ['#ff6f4a', '#1a1c22', '#1a1c22', '#1a1c22', '#ff6f4a', '#ff6f4a', '#ff6f4a', '#1a1c22']) },
  { id: 'tsu', name: 'Tokyo Tsuru', short: 'TKT', nat: 3, arena: 'Tsukimi Dome, Tokyo', ground: 'lantern', form: '4-2-3-1', atk: 81, mid: 83, def: 80, ...kx('tsu', ['#24266b', '#e8384f', '#e8384f', '#fdf6ea', '#24266b', '#24266b', '#fdf6ea', '#24266b'], ['#fdf6ea', '#e8384f', '#24266b', '#24266b', '#fdf6ea', '#fdf6ea', '#fdf6ea', '#e8384f'], ['#7fd36b', '#24266b', '#24266b', '#24266b', '#7fd36b', '#7fd36b', '#7fd36b', '#24266b']) },
  { id: 'ryu', name: 'Milano Rosso', short: 'MIR', nat: 10, arena: 'Arena del Drago, Milano', ground: 'arch', form: '4-4-2', atk: 83, mid: 82, def: 84, ...kx('ryu', ['#2a1318', '#b3182e', '#f2c14e', '#f2c14e', '#1c1c20', '#b3182e', '#1c1c20', '#f2c14e'], ['#f2c14e', '#1c1c20', '#1c1c20', '#1c1c20', '#f2c14e', '#f2c14e', '#1c1c20', '#f2c14e'], ['#5fd0c0', '#1c1c20', '#1c1c20', '#1c1c20', '#5fd0c0', '#5fd0c0', '#5fd0c0', '#1c1c20']) },
  { id: 'val', name: 'Torino Zebra', short: 'TOZ', nat: 10, arena: 'Stadio dei Cavalli, Torino', ground: 'oldtown', form: '4-3-3', atk: 83, mid: 84, def: 86, ...kx('val', ['#17181c', '#ffffff', '#ffffff', '#e3b23c', '#ffffff', '#ffffff', '#17181c', '#ffffff'], ['#ffffff', '#f28aa8', '#17181c', '#17181c', '#ffffff', '#ffffff', '#ffffff', '#17181c'], ['#e6d23c', '#17181c', '#17181c', '#17181c', '#e6d23c', '#e6d23c', '#e6d23c', '#17181c']) },
  { id: 'bri', name: 'Lisboa Verde', short: 'LVD', nat: 6, arena: 'Estádio do Moinho, Lisboa', ground: 'ring', form: '4-4-2', atk: 82, mid: 81, def: 80, ...kx('bri', ['#138a4e', '#fffbe9', '#0b6b3c', '#07391f', '#0b6b3c', '#0b6b3c', '#fffbe9', '#07391f'], ['#16191c', '#fffbe9', '#fffbe9', '#fffbe9', '#16191c', '#16191c', '#138a4e', '#fffbe9'], ['#26262c', '#d9e36b', '#d9e36b', '#d9e36b', '#26262c', '#26262c', '#26262c', '#d9e36b']) },
  { id: 'gau', name: 'Madrid Blanco', short: 'MBL', nat: 9, arena: 'El Cóndor, Madrid', ground: 'gold', form: '3-5-2', atk: 89, mid: 87, def: 84, ...kx('gau', ['#ffffff', '#23296b', '#f6c945', '#23296b', '#ffffff', '#ffffff', '#ffffff', '#23296b'], ['#f6c945', '#23296b', '#23296b', '#23296b', '#f6c945', '#23296b', '#23296b', '#f6c945'], ['#b04ad0', '#ffffff', '#ffffff', '#ffffff', '#b04ad0', '#b04ad0', '#b04ad0', '#ffffff']) },
  { id: 'gal', name: 'Paris Bleu', short: 'PAB', nat: 4, arena: 'Parc des Voiles, Paris', ground: 'cliff', form: '4-3-3', atk: 88, mid: 85, def: 82, ...kx('gal', ['#12234f', '#dc1f36', '#dc1f36', '#ffffff', '#12234f', '#12234f', '#ffffff', '#12234f'], ['#ffffff', '#dc1f36', '#12234f', '#12234f', '#ffffff', '#ffffff', '#12234f', '#ffffff'], ['#ff9ac0', '#0b1736', '#0b1736', '#0b1736', '#ff9ac0', '#ff9ac0', '#ff9ac0', '#0b1736']) },
];
export const NATS = [
  { id: 'ves', name: 'Anh', short: 'ANH', nat: 0, form: '4-3-3', atk: 86, mid: 86, def: 85, ground: 'wall', arena: 'Sân quốc gia Anh', ...kx('ves', ['#ffffff', '#d3162b', '#d3162b', '#1b2c63', '#ffffff', '#ffffff', '#1b2c63', '#ffffff'], ['#c8152b', '#ffffff', '#ffffff', '#ffffff', '#c8152b', '#c8152b', '#ffffff', '#c8152b'], ['#f2f24a', '#101b40', '#101b40', '#101b40', '#f2f24a', '#f2f24a', '#f2f24a', '#101b40']) },
  { id: 'cos', name: 'Brasil', short: 'BRA', nat: 1, form: '4-3-3', atk: 89, mid: 87, def: 84, ground: 'towers', arena: 'Sân quốc gia Brasil', ...kx('cos', ['#ffd23f', '#138a4b', '#138a4b', '#0b4a2a', '#ffd23f', '#ffffff', '#138a4b', '#ffd23f'], ['#138a4b', '#ffd23f', '#ffd23f', '#ffd23f', '#138a4b', '#138a4b', '#ffffff', '#138a4b'], ['#4a5564', '#ffd23f', '#ffd23f', '#ffd23f', '#4a5564', '#4a5564', '#4a5564', '#ffd23f']) },
  { id: 'zam', name: 'Bờ Biển Ngà', short: 'BBN', nat: 2, form: '4-4-2', atk: 85, mid: 81, def: 81, ground: 'bowl', arena: 'Sân quốc gia Bờ Biển Ngà', ...kx('zam', ['#e0601c', '#138a4b', '#17181b', '#ffffff', '#e0601c', '#e0601c', '#17181b', '#e0601c'], ['#ffffff', '#138a4b', '#138a4b', '#17181b', '#ffffff', '#ffffff', '#ffffff', '#138a4b'], ['#58c8f0', '#17181b', '#17181b', '#17181b', '#58c8f0', '#58c8f0', '#58c8f0', '#17181b']) },
  { id: 'hos', name: 'Nhật Bản', short: 'NHB', nat: 3, form: '4-2-3-1', atk: 82, mid: 85, def: 82, ground: 'lantern', arena: 'Sân quốc gia Nhật Bản', ...kx('hos', ['#26215e', '#ff8a7a', '#ff8a7a', '#ffffff', '#26215e', '#26215e', '#ffffff', '#26215e'], ['#ffffff', '#ff8a7a', '#26215e', '#26215e', '#ffffff', '#ffffff', '#26215e', '#ffffff'], ['#b8e04a', '#15123c', '#15123c', '#15123c', '#b8e04a', '#b8e04a', '#b8e04a', '#15123c']) },
  { id: 'mer', name: 'Pháp', short: 'PHA', nat: 4, form: '4-3-3', atk: 88, mid: 88, def: 86, ground: 'oldtown', arena: 'Sân quốc gia Pháp', ...kx('mer', ['#1d3190', '#ffffff', '#ffffff', '#ffffff', '#1d3190', '#1d3190', '#ffffff', '#1d3190'], ['#ffffff', '#1d3190', '#1d3190', '#1d3190', '#ffffff', '#ffffff', '#1d3190', '#ffffff'], ['#2f9be0', '#ffffff', '#ffffff', '#ffffff', '#2f9be0', '#2f9be0', '#2f9be0', '#ffffff']) },
  { id: 'pam', name: 'Argentina', short: 'ARG', nat: 5, form: '4-4-2', atk: 88, mid: 86, def: 84, ground: 'gold', arena: 'Sân quốc gia Argentina', ...kx('pam', ['#6cc0ee', '#ffffff', '#1d2f6f', '#1d2f6f', '#6cc0ee', '#ffffff', '#1d2f6f', '#ffffff'], ['#1d2f6f', '#6cc0ee', '#6cc0ee', '#ffffff', '#1d2f6f', '#1d2f6f', '#1d2f6f', '#6cc0ee'], ['#ffb13d', '#1d2f6f', '#1d2f6f', '#1d2f6f', '#ffb13d', '#ffb13d', '#ffb13d', '#1d2f6f']) },
  { id: 'kar', name: 'Bồ Đào Nha', short: 'BDN', nat: 6, form: '4-2-3-1', atk: 86, mid: 85, def: 84, ground: 'cliff', arena: 'Sân quốc gia Bồ Đào Nha', ...kx('kar', ['#b5122a', '#ffffff', '#ffffff', '#f0c465', '#b5122a', '#b5122a', '#ffffff', '#b5122a'], ['#f6f4ee', '#0c6b3c', '#0c6b3c', '#0c6b3c', '#f6f4ee', '#f6f4ee', '#0c6b3c', '#f6f4ee'], ['#2a9fd8', '#ffffff', '#ffffff', '#ffffff', '#2a9fd8', '#2a9fd8', '#2a9fd8', '#ffffff']) },
  { id: 'lac', name: 'Việt Nam', short: 'VIE', nat: 7, form: '4-3-3', atk: 82, mid: 83, def: 80, ground: 'arch', arena: 'Sân quốc gia Mỹ Đình, Hà Nội', ...kx('lac', ['#cf1420', '#ffd23f', '#ffd23f', '#ffffff', '#cf1420', '#cf1420', '#cf1420', '#ffd23f'], ['#ffffff', '#ffd23f', '#cf1420', '#cf1420', '#ffffff', '#ffffff', '#ffffff', '#cf1420'], ['#1f9d5c', '#ffffff', '#ffffff', '#ffffff', '#1f9d5c', '#1f9d5c', '#1f9d5c', '#ffffff']) },
];
// made-up surnames with the sound of each country, and what its people tend to look like: [skin from, skin to, hair colours]
const NAMES = [['Ash,Black,Cald,Dun,Hart,Lock,Mill,Thorn,Wake,West,Hol,Brad', 'worth,ley,ford,well,field,wood,man,by,more,croft'], ['Adil,Edi,Gil,Jair,Leo,Mar,Val,Wel,Ander,Jose,Ade,Clau', 'son,zinho,valdo,nilson,mar,ton,dinho,elson'], ['Koua,Kona,Baka,Dia,Zoko,Gba,Soua,Ama,Boka,Tia', 'dio,mba,kro,yo,ssan,goré,ra,lo,ko,bi'], ['Haya,Mori,Taka,Shi,Kuro,Ao,Nishi,Fuji,Oka,Mizu', 'moto,shima,kawa,da,hara,no,mura,zaki'], ['Bel,Mar,Du,La,Vau,Cha,Fon,Gir,Le,Pre', 'mont,lier,rand,vigne,dreau,court,tier,noir'], ['Bal,Ber,Cor,Es,Fer,Gal,Lu,Mon,Ol,Vi', 'dini,etti,maro,rano,sari,tero,vedra,zano,quera'], ['Al,Bar,Car,Fer,Gon,Lou,Mar,Pin,Ri,Tei', 'reira,valho,ceda,queira,tinho,medo,galves,veira,xeira'], ['Văn ,Minh ,Quang ,Đức ,Hữu ,Tuấn ,Công ,Xuân ,Hoàng ,Thanh ,Đình ,Ngọc ,Trọng ,Bá ,Việt ,Hồng ', 'Khôi,Kiệt,Lộc,Tín,Nhân,Phát,Trí,Bách,Khang,Thiện,Hiếu,Luân,An,Tùng,Sơn,Bình,Thắng,Đạt,Phong,Lực,Nghĩa,Quý'], ['Bach,Eisen,Falk,Grün,Hart,Kess,Lind,Rosen,Stein,Wald', 'mann,berg,hauer,ler,feld,brück,rich,meier'], ['Al,Be,Cal,Es,Gar,Lo,Mar,Or,Sal,Vi', 'varo,cedo,dera,riba,lana,mendi,quena,tega,zano'], ['Bal,Bar,Cas,Fio,Gal,Lom,Mar,Ros,Tor,Ver', 'dini,etti,ardi,elli,oni,ucci,ano,ini'], ['Thana,Kitti,Phan,Sura,Chana,Adi,Wira,Nara,Pong,Thita', 'wat,chai,pong,sak,kon,rit,phon,thep']].map((x) => x.map((y) => y.split(',')));
const TONE = [[0, 1, [2, 3, 4, 5, 6]], [1, 4, [0, 1, 2]], [4, 6, [0, 1]], [0, 2, [0, 1]], [0, 5, [0, 1, 2, 3]], [0, 3, [0, 1, 2, 3]], [0, 3, [0, 1, 2]], [0, 2, [0, 1]], [0, 1, [2, 3, 4, 5]], [0, 2, [0, 1, 2, 3]], [0, 2, [0, 1, 2]], [1, 3, [0, 1]]];
NAMES.push(...SOUND.slice(12)); TONE.push(...TONES);
const used2 = new Set();
/** a surname of country n, not used twice while there are free ones */
export function nameOf(Q, n) { const [a, b] = NAMES[n]; for (let i = 0; ; i++) { const s = a[Math.floor(Q() * a.length)] + b[Math.floor(Q() * b.length)]; if (/(.)\1\1/.test(s)) continue; if (!used2.has(s) || i > 40) { used2.add(s); return s; } } }
export function looks(R, n) { const [a, b, h] = TONE[n], sk = a + Math.floor(R() * (b - a + 1)), o = { skin: SK[sk], hairColor: HC[h[Math.floor(R() * h.length)]] }; if (sk < 4) o.hairStyle = HAIRS[Math.floor(R() * 10)]; return o; }
/** where a player of a home club comes from: more than half are Vietnamese, the rest are signings from abroad. Returns country, looks and name. */
export function origin(Q) { const nat = Q() < .56 ? 7 : [0, 1, 1, 2, 2, 3, 4, 5, 6][Math.floor(Q() * 9)], o = { nat, ...looks(Q, nat) }; if (nat === 7 || nat === 3) { o.hairStyle = ['crop', 'quiff', 'buzz', 'crop', 'quiff', 'long'][Math.floor(Q() * 6)]; if (Q() < .8) o.beard = 0; } o.name = nameOf(Q, nat); return o; }
function build(t, ti, blank) {
  t.div = t.div || 0; const R = rng(ti * 977 + 31), Q = rng(ti * 131 + 5), N = t.nat === undefined || blank ? [] : Array.from({ length: 16 }, () => nameOf(Q, t.nat)), F = FORMS[t.form], used = new Set(), bench = ['GK', 'CB', 'CM', 'LW', 'ST'];
  const mk = (pos, name, i, drop) => { const p = { number: freeNumber(used, pos), name, pos, ...attrs(R, pos, t.atk, t.mid, t.def, drop), ...look(R, pos), ...(t.nat === undefined ? {} : { nat: t.nat, ...looks(R, t.nat) }), seed: ti * 100 + i + 1 }; return t.nat === undefined && !blank ? Object.assign(p, origin(Q)) : p; };
  t.squad = F.map((f, i) => mk(f[0], N[i], i, 0)); t.bench = bench.map((b, i) => mk(b, N[11 + i], 11 + i, 5));
  t.squad[6].armband = true; t.tac = { line: [1, 1, 0, 1, 2, 0, 2, 1, 0, 2, 1, 1, 0, 0, 2, 1][ti % 16], press: [1, 1, 1, 0, 2, 1, 2, 1, 1, 2, 1, 1, 0, 1, 2, 0][ti % 16], width: [2, 1, 1, 0, 2, 1, 1, 1, 1, 2, 2, 0, 1, 1, 1, 0][ti % 16], build: [1, 0, 2, 1, 1, 1, 2, 0, 1, 2, 0, 1, 2, 1, 1, 0][ti % 16] }; t.ovr = Math.round((t.atk + t.mid + t.def) / 3); t.stars = Math.max(2.5, Math.min(5, Math.round((t.ovr - 62) / 5 * 2) / 2));
}
// ---- the wider world (clubs.js): the first 36 sides above keep their numbers, seeds and players
const FAMED = new Set('Lozano,Nakamura,Christensen,Claudinho,Robinho,Edmilson,Danilson,Anderson,Marinho,Jadson,Gilson,Fabinho,Sandro,Leandro,Ronaldo,Romero,Carvalho,Martins'.split(',')), taken = SOUND.map(() => new Set()), SOFT = new Set([3, 7, 11, 12, 36, 37, 38, 39, 40, 41, 42]);
function wide(Q, n, mine) { const [a, b] = SOUND[n]; for (let i = 0; ; i++) { const s = a[Math.floor(Q() * a.length)] + b[Math.floor(Q() * b.length)]; if (/(.)\1\1/i.test(s) || FAMED.has(s) || i < 80 && mine.has(s)) continue; if (!taken[n].has(s) || i > 25) { taken[n].add(s); mine.add(s); return s; } } }
/** a side from the tables: its squad mixes players of the country with signings, a national side only has its own */
function raise(t, ti, L) {
  const h = hash(t.id + '!'), d = [[2, 0, -2], [-2, 0, 2], [1, 1, -2], [0, 0, 0], [2, -1, -1], [-1, 2, -1], [-1, -1, 2], [0, -2, 2]][h % 8]; t.form = Object.keys(FORMS)[[0, 1, 2, 2, 0, 3, 1, 0][(h >>> 4) % 8]]; t.atk = t.s + d[0]; t.mid = t.s + d[1]; t.def = t.s + d[2]; delete t.s; const home = t.nat; if (t.div < 2) delete t.nat; build(t, ti, 1);
  const Q = rng(ti * 131 + 5), mine = new Set(), [own, out] = t.div === 3 ? [1, []] : FROM[t.lg] || [.62, [1, 1, 30, 29, 2, 5, 3, 12, 17]];
  for (const p of [...t.squad, ...t.bench]) { p.nat = Q() < own ? home : out[Math.floor(Q() * out.length)]; Object.assign(p, looks(Q, p.nat)); if (SOFT.has(p.nat)) { p.hairStyle = ['crop', 'quiff', 'buzz', 'crop', 'quiff', 'long'][Math.floor(Q() * 6)]; if (Q() < .8) p.beard = 0; } p.name = wide(Q, p.nat, mine); }
  L.push(t); return t;
}
const OLD = [...TEAMS, ...WORLD, ...NATS], NEW = [];
/** the sixteen first home clubs: they own the cards, the daily match and the ladder */
export const CORE = TEAMS.slice();
TEAMS.forEach((t, i) => build(t, i)); TEAMS.forEach((t) => { t.lg = t.div ? 'v2' : 'v1'; }); WORLD.forEach((t, i) => { t.div = 2; build(t, 16 + i); }); NATS.forEach((t, i) => { t.div = 3; t.lg = 'nat'; build(t, 28 + i); });
const SOUTH = new Set(['dni', 'sbn', 'lav', 'ntt', 'bdg']), PLAIN = [['g12', 0], ['g18', 74], ['g25', 74], ['g22', 75], ['g28', 76], ['g35', 77], ['g48', 80], ['g62', 83]];
/** no ground of its own: a plain model that suits the club's size, dressed in its colours (see grounds.js) */
const plain = (id, s, vn) => { const h = hash(id + '#'), L = PLAIN.filter(([g, m]) => s >= m && s < m + (m ? 7 : 75) && (g !== 'g25' || vn || h % 3 === 0)); return L[h % L.length][0] + '@' + id; };
for (const L of LEAGUES) { for (const id of L.old || []) WORLD.find((t) => t.id === id).lg = L.id; const home = L.id === 'v1' || L.id === 'v2'; for (const [short, name, city, arena, s, body, legs, em, g] of LEAGUE_ROWS[L.id] || []) { const id = short.toLowerCase(); NEW.push(raise({ id, name, short, city, arena: arena + ', ' + city, ground: g ? (home ? g : g + '@' + id) : plain(id, +s, home), nat: L.nat, lg: L.id, em, div: home ? +(L.id === 'v2') : 2, ...(home ? { region: SOUTH.has(id) ? 1 : 0 } : {}), s: +s, ...kitsOf(id, body, legs) }, 36 + NEW.length, home ? TEAMS : WORLD)); } }
for (const [short, name, s, body, legs, em, nat, g] of NAT_ROWS) { const id = short.toLowerCase(); NEW.push(raise({ id, name, short, arena: 'Sân quốc gia ' + name, ground: (g || (+s > 81 ? 'g62' : hash(id) % 2 ? 'g50' : 'g48')) + '@' + id, nat: +nat, lg: 'nat', em, div: 3, s: +s, ...kitsOf(id, body, legs) }, 36 + NEW.length, NATS)); }
export const D1 = TEAMS.filter((t) => !t.div).map((t) => t.id), D2 = TEAMS.filter((t) => t.div).map((t) => t.id);
/** every side that can be picked for a friendly: home clubs, foreign clubs, countries */
export const ALL = [...OLD, ...NEW];
for (const t of [...WORLD, ...NATS]) if (!t.ground.includes('@')) t.ground += '@' + t.id;
for (const [id, g] of Object.entries({ cva: 'thientruong', lac: 'mydinh', hvn: 'g18@hvn', cdi: 'g25@cdi', trd: 'g25@trd', bsa: 'g28@bsa', ltr: 'g12@ltr', lch: 'g22@lch', vru: 'g48@vru', nga: 'g35@nga', tem: 'g35@tem' })) OLD.find((t) => t.id === id).ground = g;
/** the sides of a league, strongest first; LEAGUES in clubs.js has the order for pickers */
export { LEAGUES };
export const league = (lg) => ALL.filter((t) => t.lg === lg).sort((a, b) => b.ovr - a.ovr);
export const leagueOf = (t) => LEAGUES.find((l) => l.id === t.lg);
const BY = Object.fromEntries([OWN, ...ALL].map((t) => [t.id, t]));
export const teamById = (id) => BY[id];
/** a side from outside the tables (final.js): it can be looked up, but no list or draw has it */
export const enlist = (t) => { BY[t.id] = t; };
/** who wears the armband: the man a side names itself (cap, his number), else the seventh in the shape */
export const skipper = (p) => p.T.src.cap ? p.info.number === p.T.src.cap : p.k === 6;
