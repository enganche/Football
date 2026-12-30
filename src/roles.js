// What kind of player somebody is: his role for a position, and how far his own attributes push him towards it.
// Two men in the same shirt number should not play the same way. No match state and no DOM code in here.
import { traits } from './teams.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const KIND = { GK: 'g', LB: 'f', RB: 'f', CB: 'c', CDM: 'd', CM: 'm', CAM: 'a', LM: 'w', RM: 'w', LW: 'w', RW: 'w', ST: 's' };
/** what is usual for a position next to his other attributes: pace, shooting, passing, dribbling, defending, physical. A pair in brackets is a fixed level that does not follow the club */
const USUAL = { g: [[50], [30], [62], [50], [40], [78]], f: [1, [55], -5, -5, -3, -6], c: [-11, [45], -13, -18, 2, 3], d: [-8, -11, 0, -3, -2, 1], m: [-5, -5, 3, 1, -12, -5], a: [-2, -4, 4, 2, [54], -14], w: [5, -5, -3, 3, [44], -17], s: [1, 4, -11, -1, [38], -5] };
const KEYS = ['pace', 'sho', 'pas', 'dri', 'def', 'phy'];

/**
 * Tastes, about -1 to 1, 0 is what the team would do anyway:
 *  without the ball, attacking  up higher, run in behind, late arrives late in the box, drop comes short, wide hugs the line (below 0: tucks in), roam goes where the ball is, hold stays behind it, box waits for the last pass
 *  on the ball                  drib, shoot from range, kill through balls, long, safe, cross, cut inside, shield, calm at the back
 *  defending                    press, bite into tackles, step out of the line, track back
 *  sweep is for goalkeepers, aer for balls in the air
 * w: which attributes, compared with the rest of his game, make him this kind of player. foot: 1 same side, -1 the other side. tr: skills that point the same way
 */
export const ROLES = {
  g: [
    { id: 'line', name: 'Thủ môn giữ khung', text: 'Ở sát vạch vôi, chờ bóng tới mới ra tay.', w: { phy: .8 }, base: .25, tr: ['reflex', 'spot'], m: { sweep: -.6 } },
    { id: 'sweep', name: 'Thủ môn quét', text: 'Đứng cao, lao ra dọn những đường chọc khe sau lưng hàng thủ.', w: { pace: 1 }, m: { sweep: .9, safe: .3 } },
    { id: 'feet', name: 'Thủ môn phát động', text: 'Bắt được bóng là phát thật nhanh lên cho tuyến trên.', w: { pas: 1 }, tr: ['long'], m: { sweep: .3, long: .9, calm: .6 } },
  ],
  c: [
    { id: 'stop', name: 'Trung vệ dập', text: 'Bước lên khỏi hàng thủ để tranh chấp ngay khi tiền đạo nhận bóng.', w: { phy: 1, def: .3 }, tr: ['wall', 'head'], m: { step: .9, bite: .6, press: .4, aer: .4, calm: -.4 } },
    { id: 'cover', name: 'Trung vệ thòng', text: 'Giữ khoảng cách, đọc đường bóng và bọc lót cho người đá cặp.', w: { pace: 1, def: .4 }, tr: ['engine'], m: { step: -.8, bite: -.6, track: .3 } },
    { id: 'ball', name: 'Trung vệ chuyền bóng', text: 'Bình tĩnh trước áp lực, dẫn bóng lên và phất dài chuẩn xác.', w: { pas: 1, dri: .5 }, tr: ['long'], m: { long: .7, kill: .3, drib: .4, calm: .9, bite: -.2 } },
  ],
  f: [
    { id: 'back', name: 'Hậu vệ biên phòng ngự', text: 'Ít khi dâng cao, ưu tiên khóa cầu thủ cánh của đối phương.', w: { def: 1, phy: .5 }, tr: ['wall'], m: { up: -.9, run: -.6, track: .5, press: .2, safe: .3 } },
    { id: 'wing', name: 'Hậu vệ cánh tấn công', text: 'Chồng biên liên tục, tạt nhiều, có lúc về không kịp.', w: { pace: .8, dri: .6 }, tr: ['speed', 'engine'], m: { up: .9, run: .4, cross: .7, drib: .4, wide: .4, track: -.3 } },
    { id: 'inner', name: 'Hậu vệ bó trong', text: 'Có bóng thì bước vào giữa đá như một tiền vệ.', w: { pas: 1.1 }, tr: ['long'], m: { wide: -.9, safe: .5, kill: .4, cross: -.6, calm: .5 } },
  ],
  d: [
    { id: 'anchor', name: 'Tiền vệ mỏ neo', text: 'Luôn đứng trước hai trung vệ, chặn đường chuyền vào giữa.', w: { def: 1.1 }, base: .1, m: { hold: 1, up: -.5, run: -.9, safe: .5, bite: -.2 } },
    { id: 'hunter', name: 'Tiền vệ thu hồi bóng', text: 'Lao vào mọi điểm nóng, tranh chấp quyết liệt.', w: { phy: 1, pace: .3 }, tr: ['wall', 'engine'], m: { press: .9, bite: .9, hold: .3, track: .5, safe: .2 } },
    { id: 'deep', name: 'Tiền vệ kiến thiết lùi sâu', text: 'Lùi về nhận bóng rồi phân phối dài, rộng.', w: { pas: 1, dri: .4 }, tr: ['long'], m: { drop: .7, hold: .5, kill: .6, long: .8, calm: .7, bite: -.4 } },
  ],
  m: [
    { id: 'engine', name: 'Tiền vệ con thoi', text: 'Lên về giữa hai vòng cấm không biết mệt.', w: { phy: .9, pace: .5 }, tr: ['engine'], m: { late: .4, up: .2, run: .2, track: .8, press: .5, bite: .3 } },
    { id: 'maestro', name: 'Nhạc trưởng', text: 'Tìm chỗ trống để nhận bóng, chọc khe khi có thể.', w: { pas: .9, dri: .5 }, tr: ['vision', 'long'], m: { drop: .6, roam: .5, kill: .9, long: .3, drib: .2, bite: -.4 } },
    { id: 'crash', name: 'Tiền vệ xâm nhập', text: 'Băng vào vòng cấm muộn để dứt điểm, về phòng ngự chậm.', w: { sho: 1.1, pace: .2 }, tr: ['far'], m: { late: 1, run: .5, up: .5, shoot: .6, box: .5, track: -.4, hold: -.8 } },
    { id: 'screen', name: 'Tiền vệ giữ nhịp', text: 'Ở lại phía sau bóng, chuyền chắc chân để cả đội dâng lên.', w: { def: 1 }, m: { hold: .8, safe: .7, up: -.5, run: -.8, shoot: -.4 } },
  ],
  a: [
    { id: 'ten', name: 'Số 10 cổ điển', text: 'Đứng giữa hai tuyến, sống bằng đường chuyền quyết định.', w: { pas: 1.1 }, tr: ['vision', 'fk'], m: { drop: .5, kill: 1, roam: .3, track: -.6, run: -.3 } },
    { id: 'ghost', name: 'Hộ công xâm nhập', text: 'Băng lên từ phía sau tiền đạo để ghi bàn.', w: { sho: .9, pace: .5 }, m: { run: .8, late: .9, box: .7, shoot: .3, drop: -.3 } },
    { id: 'free', name: 'Hộ công tự do', text: 'Đi khắp mặt trận tấn công, thích cầm bóng qua người.', w: { dri: 1.1 }, tr: ['drib', 'curl'], m: { roam: .9, drib: .9, shoot: .4, safe: -.3 } },
  ],
  w: [
    { id: 'flank', name: 'Cánh bám biên', text: 'Kéo giãn hàng thủ, đua tốc độ xuống đáy biên rồi tạt.', w: { pace: .9 }, foot: .7, tr: ['speed'], m: { wide: .8, cross: .9, drib: .4, run: .3, cut: -.8 } },
    { id: 'inside', name: 'Cánh bó trong', text: 'Ngoặt vào trung lộ bằng chân thuận để dứt điểm.', w: { sho: .9, dri: .2 }, foot: -.9, tr: ['curl'], m: { wide: -.8, cut: 1, shoot: .6, run: .5, box: .5, cross: -.6, track: -.4 } },
    { id: 'maker', name: 'Kiến thiết cánh', text: 'Lùi về nhận bóng, tìm đường chọc khe từ biên.', w: { pas: 1.1 }, tr: ['fk'], m: { wide: -.3, drop: .7, kill: .8, cross: .3, run: -.4 } },
    { id: 'worker', name: 'Cánh cần mẫn', text: 'Về phòng ngự đầy đủ, hỗ trợ hậu vệ biên cả trận.', w: { phy: .8, def: .8 }, m: { track: 1, press: .5, wide: .4, cross: .4, up: -.4, bite: .3, drib: -.2 } },
  ],
  s: [
    { id: 'poach', name: 'Sát thủ vòng cấm', text: 'Rình ở vạch việt vị, chỉ chờ một cú chạm cuối cùng.', w: { sho: 1, pas: -.4, dri: -.4 }, m: { box: 1, run: .6, drop: -.9, press: -.5, track: -.5, drib: -.5, shoot: -.3 } },
    { id: 'target', name: 'Trung phong cắm', text: 'Làm tường, thắng bóng bổng và giữ bóng chờ đồng đội.', w: { phy: 1.1 }, tr: ['head'], m: { aer: 1, shield: 1, box: .6, run: -.5, drop: .2, drib: -.3 } },
    { id: 'nine', name: 'Số 9 ảo', text: 'Lùi khỏi hàng thủ để nhận bóng, kéo trung vệ theo mình.', w: { pas: .9, dri: .5 }, m: { drop: 1, kill: .7, roam: .5, run: -.4, box: -.4, drib: .2 } },
    { id: 'spear', name: 'Tiền đạo khoan phá', text: 'Chạy liên tục sau lưng hàng thủ, đua tốc độ với trung vệ.', w: { pace: 1.1 }, tr: ['speed'], m: { run: 1, drib: .3, press: .3, roam: .2, drop: -.4 } },
  ],
};
const NONE = { up: 0, run: 0, late: 0, drop: 0, wide: 0, roam: 0, hold: 0, box: 0, drib: 0, shoot: 0, kill: 0, long: 0, safe: 0, cross: 0, cut: 0, shield: 0, calm: 0, press: 0, bite: 0, step: 0, track: 0, sweep: 0, aer: 0 };
/** what each skill adds to the way he plays */
const SKILL = { far: { shoot: .5 }, curl: { cut: .25, shoot: .15 }, head: { aer: .5, box: .25 }, drib: { drib: .4 }, speed: { run: .3, drib: .1 }, long: { long: .4 }, vision: { kill: .4 }, wall: { bite: .3, step: .15 }, engine: { track: .35, press: .2, late: .15 }, reflex: { sweep: -.1 } };
/** what being unusually good at something adds, whatever his role */
const GIFT = { pace: { run: .22, drib: .08 }, sho: { shoot: .2, box: .1 }, pas: { kill: .16, long: .1, cross: .12, calm: .1 }, dri: { drib: .28, calm: .06 }, def: { bite: .1, press: .06 }, phy: { aer: .25, shield: .2, bite: .1, track: .12 } };
const seedOf = (p) => { let h = 2166136261; for (const c of `${p.seed ?? ''}${p.name}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const roll = (h, k) => { let t = Math.imul(h ^ (k * 2654435761), 1597334677); t ^= t >>> 15; t = Math.imul(t, 2246822519); return ((t ^ t >>> 13) >>> 0) / 4294967296; };

/** how each attribute stands out from the rest of his own game, about -1 to 1 */
export function profile(p, pos = p.pos) {
  const U = USUAL[KIND[pos]] || USUAL.m; let n = 0, s = 0; KEYS.forEach((k, i) => { if (!U[i].length) { n++; s += p[k] - U[i]; } }); const lvl = n ? s / n : 0, o = {}; KEYS.forEach((k, i) => { o[k] = cl((p[k] - (U[i].length ? U[i][0] : lvl + U[i])) / 4.5, -1.5, 1.5); }); return o;
}
/** his role in a position: the best fit for his attributes, his strong foot and his skills */
export function roleOf(p, pos = p.pos) {
  const k = KIND[pos] || 'm', q = profile(p, pos), T = traits(p), h = seedOf(p), side = pos[0] === 'L' ? 'L' : 'R'; let best = null, bs = -99;
  ROLES[k].forEach((r, i) => { let s = (r.base || 0) + (roll(h, i + 1) - .5) * .7; for (const a in r.w) s += q[a] * r.w[a]; if (r.foot) s += (p.foot === side ? r.foot : -r.foot) * .8; for (const t of T) if (r.tr && r.tr.includes(t)) s += .55; if (s > bs) { bs = s; best = r; } }); return best;
}
/** everything the match needs to know about him: role, tastes, and how well he can back them up */
export function mindOf(p, pos = p.pos) {
  const role = roleOf(p, pos), m = { ...NONE, ...role.m }, q = profile(p, pos), h = seedOf(p); const add = (o, k) => { for (const a in o) m[a] += o[a] * k; };
  for (const k in GIFT) add(GIFT[k], q[k]); for (const t of traits(p)) if (SKILL[t]) add(SKILL[t], 1); if (KIND[pos] !== 'g') { m.drib += (roll(h, 11) - .5) * .4; m.shoot += (roll(h, 12) - .5) * .4; m.bite += (roll(h, 13) - .5) * .4; m.press += (roll(h, 14) - .5) * .3; }
  const able = (v) => cl((v - 52) / 28, .15, 1.15); for (const [t, a] of [['drib', 'dri'], ['shoot', 'sho'], ['kill', 'pas'], ['long', 'pas'], ['cross', 'pas'], ['cut', 'dri'], ['run', 'pace'], ['calm', 'pas']]) if (m[t] > 0) m[t] *= able(p.pos === 'GK' ? Math.max(76, p[a]) : p[a]); // a taste only counts as far as he can carry it out
  if (p.scale) m.aer += (p.scale - 1) * 5; for (const k in m) m[k] = cl(m[k], -1.2, 1.3); m.role = role; return m;
}
/** the men up front an opponent should be warned about, the most dangerous first */
export const danger = (T) => { const v = (p) => { const i = p.info; return Math.max(i.sho, i.dri, i.pas, i.pace) + (i.sho + i.dri + i.pas + i.pace) / 4 + p.fx * 6; }; return T.players.filter((p) => !p.off && p.k && p.fx > -.25).sort((a, b) => v(b) - v(a)); };
