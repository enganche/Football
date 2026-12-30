// Invented stadiums. Each one follows a well-known way of building a football ground; names and details are fictional, the cities are real.
// Five recall grounds that Vietnamese supporters know. The plain models at the end are dressed in the colours of the club that plays there.
import { teamById, shirt } from './teams.js';
import { INK } from './clubs.js';
import { hash, far, bright, blend } from './heraldry.js';
// Distances: d = metres outwards from the inner edge, y = height. sides: N far, S camera side, E/W behind the goals.
const T = (d, y, rows, rise, run, o = {}) => ({ d, y, rows, rise, run, ...o });
export const GROUNDS = [
  { id: 'arch', name: 'Vòm Bạc', city: 'Hà Nội', cap: 88000, note: 'Chảo ba tầng khép kín, vòm thép cao treo cả mái.', tone: 'rye', seat: ['#c3202f', '#a81627'], gap: [9, 8], r: 16,
    tiers: [T(0, 1.2, 16, .46, .84), T(15, 10.6, 5, .62, .86), T(20.5, 15.2, 18, .74, .84)], roof: { in: 11, out: 40, yi: 34, yo: 31, color: '#e9edf2', ribs: 1 }, facade: { kind: 'glass', d: 41, h: 30 }, arch: true, env: 'city' },
  { id: 'lantern', name: 'Đèn Lồng', city: 'Hội An', cap: 74000, note: 'Vỏ đệm khí hình thoi, ban đêm sáng màu đội chủ nhà.', tone: 'emerald', seat: ['#aeb6c2', '#98a1ae'], gap: [9, 8], r: 20,
    tiers: [T(0, 1.2, 15, .48, .84), T(13.6, 10, 13, .66, .84), T(25.6, 20, 13, .82, .82)], roof: { in: 9, out: 39, yi: 37, yo: 33, color: '#f4f6f8' }, facade: { kind: 'cushion', d: 39.5, h: 36, bulge: 5 }, env: 'hills' },
  { id: 'wall', name: 'Bức Tường Vàng', city: 'Biên Hòa', cap: 81000, note: 'Một khán đài đơn dốc đứng sau khung thành, tám trụ vàng.', tone: 'lime', seat: ['#f2c400', '#dfb200'], gap: [8.5, 7.5], r: 4,
    tiers: [T(0, 1.2, 44, .74, .80, { sides: 'E' }), T(0, 1.2, 17, .54, .82, { sides: 'NSW' }), T(14.8, 12.6, 20, .72, .82, { sides: 'NSW' })], roof: { in: 10, out: 38, yi: 36, yo: 38, color: '#c9ced6', ribs: 1 }, facade: { kind: 'ribs', d: 38, h: 37.6 }, pylons: '#f7d000', env: 'city' },
  { id: 'towers', name: 'Bốn Tháp', city: 'Vinh', cap: 76000, note: 'Tháp xoắn đỡ dầm thép đỏ, ba tầng khán đài thẳng đứng.', fine: true, tone: 'rye', seat: ['#3f7fc4', '#c5443a'], gap: [9, 8.5], r: 7,
    tiers: [T(0, 1.2, 14, .50, .82, { seat: '#e08a2e' }), T(12.6, 10.4, 14, .66, .80, { seat: '#3b8f57' }), T(23, 21.6, 15, .84, .78, { seat: '#3f7fc4', sides: 'NSW' })], roof: { in: 12, out: 40, yi: 41, yo: 41, color: '#d9dde2' }, facade: { kind: 'ramps', d: 39.8, h: 41 }, towers: true, env: 'city' },
  { id: 'bowl', name: 'Chảo Lớn', city: 'TP. Hồ Chí Minh', cap: 98000, note: 'Lòng chảo mở, không mái, khán đài cao nhất trong danh sách.', tone: 'emerald', seat: ['#23418f', '#a02345'], gap: [10, 9], r: 26, oval: 1,
    tiers: [T(0, .8, 24, .44, .84), T(21.5, 13.4, 15, .62, .84), T(35, 24, 22, .74, .82)], roof: null, facade: { kind: 'ribs', d: 53.4, h: 41 }, masts: true, env: 'city' },
  { id: 'oldtown', name: 'Phố Cũ', city: 'Vũng Tàu', cap: 38000, note: 'Bốn khán đài riêng, mái tôn thấp, sát đường biên.', tone: 'rye', seat: ['#a61d2e', '#e8e4da'], gap: [5.6, 5.4], r: 1.5, corners: false,
    tiers: [T(0, 1, 26, .50, .78, { sides: 'EW' }), T(0, 1, 20, .50, .78, { sides: 'NS' }), T(16, 12.4, 12, .70, .78, { sides: 'N' })], roof: { in: 3, out: 23, yi: 16.5, yo: 14.8, color: '#3f6c55', far: 6.4, posts: 1 }, facade: { kind: 'brick', d: 23.4, h: 12 }, masts: true, env: 'terrace' },
  { id: 'ring', name: 'Vành Đai Quốc Gia', city: 'Đà Lạt', cap: 60000, note: 'Sân vận động quốc gia có đường chạy, mái căng quanh chảo.', fine: true, tone: 'tropic', seat: ['#d43a30', '#f0c93a'], gap: [18, 13], r: 34, track: true,
    tiers: [T(0, 2, 17, .44, .86), T(15.6, 11.6, 19, .62, .84)], roof: { in: 5, out: 34, yi: 31, yo: 27, color: '#f2f3f0', spokes: 1 }, facade: { kind: 'ribs', d: 34.5, h: 25 }, env: 'hills' },
  { id: 'cliff', name: 'Vách Đá', city: 'Hạ Long', cap: 30000, note: 'Hai khán đài dọc biên, một đầu sân là vách đá, đầu kia là núi.', tone: 'lime', seat: ['#c9cdd3', '#b7bcc4'], gap: [10, 8], r: 1.5, corners: false,
    tiers: [T(0, 1.2, 19, .56, .80, { sides: 'NS' }), T(16.4, 13.6, 17, .74, .78, { sides: 'NS' })], roof: { in: 8, out: 31, yi: 32, yo: 34, color: '#eceff2', sides: 'NS', cables: 1 }, facade: { kind: 'ribs', d: 31, h: 33.8, sides: 'NS' }, cliff: true, env: 'hills' },
  { id: 'gold', name: 'Bình Cát', city: 'Phan Rang', cap: 80000, note: 'Vỏ đồng vàng đục lỗ tam giác, mái vải trắng căng cáp.', fine: true, tone: 'emerald', seat: ['#e9e4d6', '#c9a85a'], gap: [9.5, 8.5], r: 24,
    tiers: [T(0, 1.2, 18, .48, .84), T(16.4, 11.6, 24, .70, .82)], roof: { in: 8, out: 41, yi: 34, yo: 31, color: '#fbf8f0', spokes: 1 }, facade: { kind: 'gold', d: 42, h: 35, bulge: 7 }, env: 'desert' },
  { id: 'village', name: 'Sân Làng', city: 'Cần Thơ', cap: 2400, note: 'Một khán đài gỗ, hàng cây và con đê. Nơi mọi đội bóng bắt đầu.', tone: 'tropic', seat: ['#2f7a4a', '#266540'], gap: [6, 5.6], r: 1.5, corners: false,
    tiers: [T(0, .8, 8, .44, .80, { sides: 'N', from: -24, to: 24 })], roof: { in: -.5, out: 8.4, yi: 6.6, yo: 5.6, color: '#7d3b2c', sides: 'N', from: -24, to: 24, posts: 1 }, facade: null, masts: 'low', village: true, env: 'trees' },
  { id: 'hangday', name: 'Phố Hàng', city: 'Hà Nội', cap: 22500, note: 'Sân cũ giữa phố: ghế xanh da trời, đường chạy đỏ, nhà cao vây quanh.', tone: 'tropic', seat: ['#5fb2e6', '#f2cf3a'], gap: [18, 13], r: 30, track: true,
    tiers: [T(0, 1.6, 13, .46, .82, { sides: 'NEW' }), T(0, 1.6, 15, .46, .82, { sides: 'S', seat: '#24479c' }), T(11.6, 10.4, 10, .62, .80, { sides: 'N', from: -40, to: 40 }), T(13, 11.4, 9, .62, .80, { sides: 'S', from: -40, to: 40, seat: '#c3303a' })], roof: { in: 5, out: 23, yi: 23, yo: 20.5, color: '#d6d1c4', sides: 'S', from: -42, to: 42, ribs: 1 }, facade: { kind: 'panel', d: 12.4, h: 8.6, c: ['#e3b858', '#f6efdc', '#7a5a2a'] }, masts: true, env: 'city', close: 1 },
  { id: 'thongnhat', name: 'Hợp Nhất', city: 'TP. Hồ Chí Minh', cap: 16000, note: 'Khán đài thấp ghế xanh lá, tường đỏ, bốn cột đèn cao giữa khu phố.', tone: 'tropic', seat: ['#1f8f51', '#e9e6da'], gap: [18, 13], r: 30, track: true,
    tiers: [T(0, 1.4, 9, .48, .82), T(7.8, 6.6, 11, .56, .80, { sides: 'NS', from: -46, to: 46 })], roof: { in: 6, out: 18, yi: 18, yo: 15.4, color: '#c9453b', sides: 'N', from: -42, to: 42, posts: 1 }, facade: { kind: 'panel', d: 9.4, h: 6.8, c: ['#cf4b40', '#f4d9cf', '#8f2a24'] }, masts: 'high', env: 'terrace', close: 1 },
  { id: 'thientruong', name: 'Thành Nam', city: 'Nam Định', cap: 30000, note: 'Chảo bê tông vàng một tầng, mái giàn thép cong vút trên khán đài chính.', tone: 'tropic', seat: ['#2257b8', '#f4c81f'], gap: [18, 13], r: 34, oval: 1, track: true,
    tiers: [T(0, 1.8, 25, .52, .84)], roof: null, barrel: { from: -66, to: 66, in: 1, out: 31, y: 21, rise: 13, color: '#5a6675' }, facade: { kind: 'panel', d: 22, h: 14.6, c: ['#e8b93c', '#f7efd8', '#a8791e'] }, masts: true, env: 'terrace' },
  { id: 'pvf', name: 'Phố Hiến', city: 'Hưng Yên', cap: 60000, note: 'Tòa sân tròn giữa đồng, hai vòm thép lớn treo mái trắng đóng mở được.', fine: true, tone: 'emerald', seat: ['#f1efe6', '#f0c22e'], gap: [13.5, 14.5], r: 32, round: 3,
    tiers: [T(0, 1.2, 22, .46, .84), T(20.5, 13.6, 22, .72, .82)], roof: { in: -5, out: 43, yi: 43, yo: 31, color: '#f7f9fb', ribs: 1 }, beams: { z: -4, h: 68, span: 112, color: '#f4f6f8' }, slide: true, facade: { kind: 'fins', d: 43.5, h: 32, bulge: 3 }, env: 'fields' },
  { id: 'trongdong', name: 'Trống Đồng', city: 'Hà Nội', cap: 135000, note: 'Mặt trống đồng khổng lồ: vỏ loe khắc chim Lạc, mái là vành hoa văn quanh mặt trời.', fine: true, tone: 'emerald', seat: ['#b5282c', '#d9a441'], gap: [13.5, 14.5], r: 34, round: 2.8,
    tiers: [T(0, 1.2, 22, .46, .84), T(20, 13.2, 14, .64, .84), T(33.5, 24.6, 22, .78, .82)], roof: { in: 3, out: 56, yi: 48, yo: 45, color: '#ffffff', map: 'drum' }, facade: { kind: 'drum', d: 57, h: 45, bulge: 9 }, columns: { d: 64, h: 47, color: '#94703f' }, env: 'fields' },
];
/** plain models: the same few buildings all over the world, told apart by colours, roof, walls and what lies around them */
export const MODELS = [
  { id: 'g12', name: 'Sân tỉnh', cap: 12000, note: 'Một khán đài có mái, ba phía thấp.', tone: 'tropic', gap: [7, 6.4], r: 1.5, corners: false, walls: ['panel', 'brick'],
    tiers: [T(0, 1, 16, .52, .80, { sides: 'N' }), T(0, 1, 8, .46, .80, { sides: 'SEW' })], roof: { in: 2, out: 14.4, yi: 13, yo: 10.6, color: '#cfd4da', sides: 'N', posts: 1 }, facade: { d: 14.2, h: 9, sides: 'N' }, masts: true, env: 'trees' },
  { id: 'g18', name: 'Sân bốn khán đài', cap: 19000, note: 'Bốn khán đài mái thấp sát đường biên.', tone: 'rye', gap: [5.8, 5.4], r: 1.5, corners: false, walls: ['brick', 'panel'],
    tiers: [T(0, 1, 22, .50, .78, { sides: 'EW' }), T(0, 1, 24, .50, .78, { sides: 'NS' })], roof: { in: 4, out: 20.5, yi: 17, yo: 14.6, color: '#4b5563', posts: 1 }, facade: { d: 20.8, h: 13 }, masts: true, env: 'terrace' },
  { id: 'g22', name: 'Sân chữ nhật', cap: 23000, note: 'Một tầng liền góc, mái phẳng chạy quanh.', tone: 'rye', gap: [8, 7.4], r: 6, walls: ['panel', 'ribs', 'mesh'],
    tiers: [T(0, 1.2, 25, .52, .82)], roof: { in: 7, out: 23, yi: 20.5, yo: 21.5, color: '#e4e8ec' }, facade: { d: 23.2, h: 21 }, env: 'city' },
  { id: 'g25', name: 'Sân đường chạy', cap: 25000, note: 'Lòng chảo thấp quanh đường chạy, mái che khán đài chính.', tone: 'tropic', gap: [18, 13], r: 32, oval: 1, track: true, walls: ['panel'],
    tiers: [T(0, 1.6, 19, .48, .84)], roof: { in: 2, out: 21, yi: 19, yo: 15.4, color: '#dfe3e7', sides: 'N', from: -46, to: 46, ribs: 1 }, facade: { d: 17.4, h: 10.6 }, masts: true, env: 'hills' },
  { id: 'g28', name: 'Sân móng ngựa', cap: 28000, note: 'Ba phía hai tầng, một đầu sân để ngỏ.', tone: 'lime', gap: [8.6, 7.6], r: 12, walls: ['panel', 'ribs', 'ramps'],
    tiers: [T(0, 1.2, 15, .48, .82, { sides: 'NSW' }), T(13, 10.6, 15, .70, .80, { sides: 'NSW' }), T(0, 1, 8, .46, .82, { sides: 'E' })], roof: { in: 9, out: 27, yi: 26, yo: 24, color: '#e9ecef', sides: 'NS', cables: 0, ribs: 1 }, facade: { d: 26.4, h: 23, sides: 'NSW' }, masts: true, env: 'city' },
  { id: 'g35', name: 'Chảo một tầng', cap: 35000, note: 'Khán đài một tầng dốc đều, mái vòng khép kín.', tone: 'rye', gap: [8.6, 7.8], r: 18, walls: ['mesh', 'panel', 'cushion'],
    tiers: [T(0, 1.2, 33, .56, .82)], roof: { in: 9, out: 30, yi: 27, yo: 25, color: '#f0f2f4', spokes: 1 }, facade: { d: 30.4, h: 25, bulge: 2.4 }, env: 'trees' },
  { id: 'g48', name: 'Sân hai tầng', cap: 48000, note: 'Hai tầng khép kín, vỏ kính và lưới thép.', tone: 'emerald', fine: true, gap: [9, 8], r: 16, walls: ['glass', 'mesh', 'fins'],
    tiers: [T(0, 1.2, 20, .48, .84), T(18, 12.6, 20, .72, .82)], roof: { in: 10, out: 37, yi: 32, yo: 30, color: '#e6eaee', ribs: 1 }, facade: { d: 37.4, h: 30, bulge: 2 }, env: 'city' },
  { id: 'g50', name: 'Sân quốc gia', cap: 50000, note: 'Sân đa năng có đường chạy, hai tầng, bốn cột đèn.', tone: 'tropic', gap: [18, 13], r: 34, oval: 1, track: true, walls: ['ribs', 'panel'],
    tiers: [T(0, 1.8, 18, .46, .86), T(16.4, 11.8, 18, .64, .84)], roof: { in: 9, out: 33, yi: 28, yo: 26, color: '#eef0f2', sides: 'NS', ribs: 1 }, facade: { d: 32.6, h: 24.6 }, masts: true, env: 'city' },
  { id: 'g62', name: 'Sân ba tầng', cap: 62000, note: 'Ba tầng dựng đứng, mái căng nan hoa.', tone: 'emerald', fine: true, gap: [9, 8.4], r: 22, walls: ['fins', 'cushion', 'mesh'],
    tiers: [T(0, 1.2, 17, .46, .84), T(15.4, 10.8, 12, .64, .84), T(26.6, 19.6, 18, .80, .82)], roof: { in: 10, out: 42, yi: 38, yo: 34, color: '#f5f7f9', spokes: 1 }, facade: { d: 42.4, h: 34, bulge: 4 }, env: 'city' },
];
const LAND = { v1: ['terrace', 'hills', 'fields'], v2: ['fields', 'hills', 'trees'], eng: ['terrace', 'city', 'trees'], esp: ['city', 'hills', 'terrace'], ita: ['terrace', 'hills', 'city'], ger: ['trees', 'city', 'fields'], fra: ['trees', 'city', 'fields'], jpn: ['hills', 'city'], kor: ['hills', 'city'], ksa: ['desert'], usa: ['city', 'trees'], arg: ['city', 'terrace', 'fields'], bra: ['hills', 'city', 'trees'] };
const worn = {};
/** a ground by its id. "g22@lew": the plain model g22 as the home of club lew, with its name, colours, walls and landscape */
export function ground(id) {
  const [k, who] = String(id).split('@'), t = who && teamById(who), base = GROUNDS.find((g) => g.id === k) || MODELS.find((g) => g.id === k) || GROUNDS[0]; if (!t) return base; if (worn[id]) return worn[id];
  const h = hash(who + 'ground'), own = base.walls, K = t.home, a = shirt(K), one = bright(K.a) > .9 && far(K.b, K.a) > 160 ? K.b : K.a, two = [K.b, K.a, K.trim, '#ffffff'].find((c) => far(c, one) > 150) || '#e9ebee', cut = (t.arena || '').lastIndexOf(', '), g = { ...base, key: id, name: cut > 0 ? t.arena.slice(0, cut) : t.arena || base.name, city: cut > 0 ? t.arena.slice(cut + 2) : t.name, note: `Sân nhà của ${t.name}. ${base.note}`, seat: [one, two] };
  if (g.pylons) g.pylons = one; if (own) { const L = LAND[t.lg] || ['city', 'hills'], f = own[h % own.length], roofs = ['#eef0f2', '#59626f', blend(one, '#ffffff', .15), '#cfd4da']; g.env = L[(h >>> 3) % L.length]; g.tone = ['rye', 'emerald', 'lime', 'tropic'][t.lg === 'v1' || t.lg === 'v2' ? 3 : (h >>> 6) % 3]; g.cap = Math.round(base.cap * (.86 + (h >>> 9) % 29 / 100) / 100) * 100; g.facade = { ...base.facade, kind: f, c: [bright(one) > .8 ? blend(one, '#9aa3ad', .35) : one, two === one ? '#ffffff' : blend(two, '#ffffff', .2), blend(one, '#14181f', .45)] }; if (f !== 'mesh' && f !== 'cushion' && f !== 'fins') delete g.facade.bulge; g.roof = { ...base.roof, color: roofs[(h >>> 12) % 4] }; g.fine = (h >>> 15) % 3 === 0; }
  return worn[id] = g;
}
/** what the stadium setting goes through: the home side's own ground, the named ones, then the plain models dressed for the home side */
export const CHOICE = ['home', ...['hangday', 'thongnhat', 'thientruong', 'pvf', 'trongdong'], ...GROUNDS.map((g) => g.id).filter((k) => !/^(hangday|thongnhat|thientruong|pvf|trongdong)$/.test(k)), ...MODELS.map((g) => g.id)];
/** the ground a setting stands for when club t is at home */
export const groundFor = (v, t) => v === 'home' ? t.ground : MODELS.some((g) => g.id === v) ? v + '@' + t.id : v;
/** is this a ground we can build? (ids that arrive over the network) */
export const built = (id) => { const [k, who] = String(id).split('@'); return [...GROUNDS, ...MODELS].some((g) => g.id === k) && (!who || !!teamById(who)); };
