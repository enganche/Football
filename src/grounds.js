// Ten invented stadiums. Each one follows a well-known way of building a football ground; names and details are fictional, the cities are real.
// Distances: d = metres outwards from the inner edge, y = height. sides: N far, S camera side, E/W behind the goals.
const T = (d, y, rows, rise, run, o = {}) => ({ d, y, rows, rise, run, ...o });
export const GROUNDS = [
  { id: 'arch', name: 'Vòm Bạc', city: 'Hà Nội', cap: 88000, note: 'Chảo ba tầng khép kín, vòm thép cao treo cả mái.', tone: 'rye', seat: ['#c3202f', '#a81627'], gap: [9, 8], r: 16,
    tiers: [T(0, 1.2, 16, .46, .84), T(15, 10.6, 5, .62, .86), T(20.5, 15.2, 18, .74, .84)], roof: { in: 11, out: 40, yi: 34, yo: 31, color: '#e9edf2', ribs: 1 }, facade: { kind: 'glass', d: 41, h: 30 }, arch: true, env: 'city' },
  { id: 'lantern', name: 'Đèn Lồng', city: 'Hội An', cap: 74000, note: 'Vỏ đệm khí hình thoi, ban đêm sáng màu đội chủ nhà.', tone: 'emerald', seat: ['#aeb6c2', '#98a1ae'], gap: [9, 8], r: 20,
    tiers: [T(0, 1.2, 15, .48, .84), T(13.6, 10, 13, .66, .84), T(25.6, 20, 13, .82, .82)], roof: { in: 9, out: 39, yi: 37, yo: 33, color: '#f4f6f8' }, facade: { kind: 'cushion', d: 39.5, h: 36, bulge: 5 }, env: 'hills' },
  { id: 'wall', name: 'Bức Tường Vàng', city: 'Nam Định', cap: 81000, note: 'Một khán đài đơn dốc đứng sau khung thành, tám trụ vàng.', tone: 'lime', seat: ['#f2c400', '#dfb200'], gap: [8.5, 7.5], r: 4,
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
];
export const ground = (id) => GROUNDS.find((g) => g.id === id) || GROUNDS[0];
