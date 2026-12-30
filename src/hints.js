// Which keys to show, and when. No drawing here: ui.js puts a short prompt beside your man and a longer list down the side of the screen.
// A row is [action, words]. "move" and "side" stand for the direction keys.
const AIM = ['move', 'chọn hướng'];
/** dead balls: what the taker can do */
export const RESTART = {
  kickoff: [['pass', 'giao bóng']], goalkick: [['pass', 'phát ngắn'], ['lob', 'phát dài']], throw: [AIM, ['pass', 'ném gần'], ['lob', 'ném xa']], corner: [AIM, ['lob', 'tạt vào'], ['pass', 'phối hợp ngắn']],
  penalty: [AIM, ['shoot', 'giữ lực rồi thả']], free: [AIM, ['shoot', 'sút'], ['lob', 'treo bóng'], ['pass', 'chuyền']],
};
export const DIVE = [['side', 'chọn hướng bay người']];
/** the whole hand, with the ball and without it */
export const LIST = [
  [['pass', 'chuyền'], ['through', 'chọc khe'], ['lob', 'tạt, chuyền dài'], ['shoot', 'sút'], ['sprint', 'chạy nhanh']],
  [['swap', 'đổi người'], ['press', 'giữ để áp sát'], ['steal', 'tranh bóng'], ['slide', 'xoạc'], ['help', 'gọi ép']],
];
/** a pad has its sticks and triggers as well */
export const PADLIST = [[...LIST[0], ['skill', 'kỹ thuật']], [...LIST[1], ['guard', 'thủ thế']]];
/** the one or two keys that matter to man p right now. att: do the keys mean attack at this moment? */
export function tips(m, T, p, att) {
  if (!p || p.off || m.phase !== 'play' || m.pens) return []; const b = m.ball, x = p.x * T.dir, near = Math.hypot(b.x - p.x, b.z - p.z);
  if (m.held) return m.held === p ? RESTART.goalkick : [];
  if (T.lock && att && m.owner && m.owner !== p) return [['pass', 'gọi bóng'], ['through', 'gọi chọc khe']];
  if (att && !m.owner && b.y > 1.25) return near > 16 ? [] : x > 34 ? [['shoot', 'đánh đầu'], ['pass', 'chuyền bằng đầu']] : [['pass', 'chuyền bằng đầu']];
  if (att) return Math.hypot(52.5 - x, p.z) < 25 && Math.abs(p.z) < 17 ? [['shoot', 'sút'], ['pass', 'chuyền']] : x > 28 && Math.abs(p.z) > 14 ? [['lob', 'tạt'], ['pass', 'chuyền']] : x < -30 ? [['pass', 'chuyền'], ['lob', 'phá bóng']] : [['pass', 'chuyền'], ['through', 'chọc khe']];
  if (T.lock) return near < 3.5 ? [['steal', 'tranh bóng'], ['slide', 'xoạc']] : [['press', 'giữ để áp sát']];
  return near < 3.5 ? [['steal', 'tranh bóng'], ['slide', 'xoạc']] : near < 12 ? [['press', 'giữ để áp sát'], ['swap', 'đổi người']] : [['swap', 'đổi người'], ['help', 'gọi ép']];
}
