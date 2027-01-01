// What the figure is told about the man it stands for: how fast and which way he moves, how he holds himself. One place, so that the picture and the checks see the same thing.
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
/** q: filled in and returned; X, Z, Y: where the figure is drawn this frame and which way it faces; b: the ball, for the eyes */
export function poseOf(q, p, b, X, Z, Y) {
  const s = Math.sqrt(p.vx * p.vx + p.vz * p.vz), root = !!(p.act && p.act.root);
  q.speed = root && p.act.type !== 'skill' ? 0 : s; q.rel = root || s <= .2 ? 0 : wrap(Math.atan2(p.vx, p.vz) - p.yaw);
  q.stance = p.stance === 'hold' ? 'idle' : p.stance; q.over = p.over; q.look = wrap(Math.atan2(b.x - p.x, b.z - p.z) - p.yaw); q.x = X; q.z = Z; q.yaw = Y; q.y = p.y; return q;
}
